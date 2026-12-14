// The competitor tracker's rules: what counts as "new since the last check", which evidence wins
// in the parity table, how Claude's answers may change the catalog, and that the committed data
// stays consistent. Network and browsers are not touched here; `npm run competitors` does that.
import test from "node:test";
import assert from "node:assert/strict";
import { loadCompetitors, loadFeatures, validateData } from "../competitors/catalog.mjs";
import { diffCompetitor, diffMenus, mergeSnapshot, recordable, versionIn, versionsMatch } from "../competitors/changes.mjs";
import { applyExtraction, itemsForExtraction } from "../competitors/extract.mjs";
import { parseFeed, parsePage } from "../competitors/feeds.mjs";
import { buildMatrix, cellState } from "../competitors/parity.mjs";
import { loadProbes } from "../competitors/probe.mjs";

const sparkle = `<?xml version="1.0"?><rss xmlns:sparkle="http://www.andymatuschak.org/xml-namespaces/sparkle"><channel>
<item><title>Version 1.53.0</title><pubDate>Tue, 14 Oct 2026 10:00:00 +0000</pubDate>
  <description><![CDATA[<h2>New</h2><ul><li>Split View for two tabs</li></ul>]]></description>
  <enclosure url="https://x/1.53.zip" sparkle:version="88001" sparkle:shortVersionString="1.53.0"/></item>
<item><title>Version 1.54.2</title><pubDate>Wed, 22 Oct 2026 10:00:00 +0000</pubDate>
  <sparkle:shortVersionString>1.54.2 (89247)</sparkle:shortVersionString><description>Fixes &amp; polish</description></item>
</channel></rss>`;

const githubAtom = `<feed xmlns="http://www.w3.org/2005/Atom"><entry><id>tag:github.com,2008:Repository/1/1.23.4b</id>
<updated>2026-10-20T08:00:00Z</updated><link rel="alternate" type="text/html" href="https://github.com/zen-browser/desktop/releases/tag/1.23.4b"/>
<title>Release 1.23.4b</title><content type="html">&lt;p&gt;Added &lt;b&gt;tab folders&lt;/b&gt;&lt;/p&gt;</content></entry></feed>`;

test("feeds: Sparkle items come newest first with their version, whatever order the publisher used", () => {
  const entries = parseFeed(sparkle);
  assert.deepEqual(entries.map((entry) => entry.version), ["1.54.2 (89247)", "1.53.0"]);
  assert.match(entries[1].text, /Split View for two tabs/);
  assert.equal(entries[0].text, "Fixes & polish");
});

test("feeds: a GitHub releases Atom entry keeps its stable id, link and decoded HTML text", () => {
  const [entry] = parseFeed(githubAtom);
  assert.equal(entry.id, "tag:github.com,2008:Repository/1/1.23.4b");
  assert.equal(entry.link, "https://github.com/zen-browser/desktop/releases/tag/1.23.4b");
  assert.equal(entry.text, "Added tab folders");
});

test("feeds: page lines get the same id on every run, so an unchanged changelog reports nothing", () => {
  const html = "<nav>Home</nav><h2>October</h2><p>Comet can now run background assistants for you.</p><script>var noise=1</script>";
  const first = parsePage(html, "https://example.com/changelog");
  assert.deepEqual(first.map((entry) => entry.text), ["Comet can now run background assistants for you."]);
  assert.deepEqual(parsePage(html, "https://example.com/changelog"), first);
});

test("versions: build suffixes and vendor prefixes do not read as updates", () => {
  assert.equal(versionIn("1.170.0 (89123)"), "1.170.0");
  assert.equal(versionIn("v1.98.62 (Chromium 156.0.8078.73)"), "1.98.62");
  assert.ok(versionsMatch("152.1.94.119", "1.94.119"), "Brave prefixes its Chromium major");
  assert.ok(!versionsMatch("152.1.94.119", "1.98.62"), "a newer Brave release is an update");
});

const collected = (ids, installed = "1.0") => ({ installed, latest: null, errors: [], sources: { "rss:https://feed": ids.map((id) => ({ id, title: id, text: id })) } });

test("changes: the first check of a source is a baseline, so years of old notes are not reported as news", () => {
  const changes = diffCompetitor(undefined, collected(["a", "b"]));
  assert.deepEqual(changes.newEntries, []);
  assert.deepEqual(changes.baselineSources, ["rss:https://feed"]);
});

test("changes: only entries unseen last time are new, and an entry that flickers off the feed is not reported twice", () => {
  const first = mergeSnapshot(undefined, collected(["a", "b"]), "2026-10-21");
  const second = diffCompetitor(first, collected(["c", "a"], "1.1"));
  assert.deepEqual(second.newEntries.map((entry) => entry.id), ["c"]);
  assert.deepEqual(second.installed, { from: "1.0", to: "1.1" });
  const merged = mergeSnapshot(first, collected(["c", "a"]), "2026-10-28");
  assert.deepEqual(diffCompetitor(merged, collected(["b"])).newEntries, [], "b dropped off and came back: still seen");
});

test("changes: when extraction could not run, new entries stay unseen so the next run extracts them", () => {
  const snapshot = mergeSnapshot(undefined, collected(["a"]), "2026-10-21");
  const next = collected(["b", "a"]);
  const changes = diffCompetitor(snapshot, next);
  const kept = mergeSnapshot(snapshot, recordable(next, changes, false), "2026-10-28");
  assert.deepEqual(diffCompetitor(kept, next).newEntries.map((entry) => entry.id), ["b"]);
  const done = mergeSnapshot(snapshot, recordable(next, changes, true), "2026-10-28");
  assert.deepEqual(diffCompetitor(done, next).newEntries, []);
});

test("changes: menu-bar diffs list added and removed items, and the first read is only a baseline", () => {
  assert.deepEqual(diffMenus(null, ["File > New Tab"]), { added: [], removed: [], baseline: true });
  assert.deepEqual(diffMenus(["File > New Tab", "View > Old"], ["File > New Tab", "View > Split View"]), { added: ["View > Split View"], removed: ["View > Old"], baseline: false });
});

test("extraction: one changelog page becomes one item for Claude, feed entries stay separate", () => {
  const items = itemsForExtraction([
    { source: "page:https://p", id: "1", link: "https://p", text: "Line one about a feature" },
    { source: "page:https://p", id: "2", link: "https://p", text: "Line two about a feature" },
    { source: "rss:https://f", id: "e1", title: "1.2", link: "https://f/1.2", version: "1.2", date: null, text: "Notes" },
  ]);
  assert.equal(items.length, 2);
  assert.equal(items.find((item) => item.itemId === "page:https://p").text, "Line one about a feature\nLine two about a feature");
});

test("extraction: Claude may only touch catalog features; invented ids are reported, removals mark the claim deprecated", () => {
  const features = { features: [{ id: "split-view", competitors: {} }, { id: "boosts", competitors: { arc: { claim: "ga", sources: [] } } }] };
  const proposals = { proposals: [] };
  const items = [{ itemId: "e1", link: "https://notes/1.2", version: "1.2" }];
  const result = { items: [{ itemId: "e1", matches: [{ featureId: "split-view", change: "added", evidence: "Split View" }, { featureId: "boosts", change: "removed", evidence: "Boosts retired" }, { featureId: "made-up", change: "added", evidence: "x" }], proposals: [{ name: "Tab tidying", category: "tabs-and-windows", summary: "Groups tabs.", evidence: "tidy" }] }] };
  const outcome = applyExtraction({ features, proposals, competitorId: "arc", items, result, date: "2026-10-28" });
  assert.deepEqual(features.features[0].competitors.arc, { claim: "ga", sources: ["https://notes/1.2"], since: "1.2", lastNoted: "2026-10-28" });
  assert.equal(features.features[1].competitors.arc.claim, "deprecated");
  assert.deepEqual(outcome.unknown, ["made-up"]);
  assert.equal(proposals.proposals[0].id, "2026-10-28-arc-1", "proposals wait for review; they never enter the catalog directly");
});

test("parity: a real use beats a menu item, which beats a vendor claim; a failed probe contradicts a claim", () => {
  const claim = { claim: "ga" };
  assert.equal(cellState(claim, { result: "pass" }), "verified");
  assert.equal(cellState(undefined, { result: "present" }), "in-ui");
  assert.equal(cellState(claim, { result: "absent" }), "claimed", "missing from menus is not proof of absence");
  assert.equal(cellState(claim, { result: "fail" }), "contradicted");
  assert.equal(cellState(claim, { result: "error" }), "claimed", "a broken run says nothing about the feature");
  assert.equal(cellState({ claim: "announced" }, undefined), "announced");
});

test("parity: gaps are ranked by who has them, tier 1 counting most, and Dunton itself never counts", () => {
  const competitors = [{ id: "dunton", self: true, tier: 0 }, { id: "aside", tier: 1 }, { id: "zen", tier: 2 }, { id: "fellou", tier: 3 }];
  const features = { features: [{ id: "x", dunton: { status: "gap" }, competitors: { aside: { claim: "ga" }, fellou: { claim: "ga" }, zen: { claim: "announced" } } }] };
  const snapshot = { competitors: { dunton: { probes: { x: { result: "pass" } } } } };
  const [row] = buildMatrix({ competitors, features, snapshot });
  assert.equal(row.score, 4);
  assert.deepEqual(row.holders, ["aside", "fellou"]);
  assert.equal(row.duntonProbe, "pass");
});

test("data: validation catches the mistakes that would silently drop features from the parity table", () => {
  const competitors = [{ id: "arc" }];
  const features = { features: [{ id: "Bad Id", category: "tabs", dunton: { status: "maybe" }, menuPattern: "(", competitors: { nobody: { claim: "ga" } } }] };
  const problems = validateData({ competitors, features, probeFeatureIds: ["ghost"] });
  for (const expected of [/kebab-case/, /unknown category/, /dunton.status/, /menuPattern/, /unknown competitor nobody/, /probe targets unknown feature ghost/]) {
    assert.ok(problems.some((problem) => expected.test(problem)), `expected a problem matching ${expected}`);
  }
});

test("data: the committed competitor list, catalog and probes agree", async () => {
  const probes = await loadProbes();
  assert.deepEqual(validateData({ competitors: loadCompetitors(), features: loadFeatures(), probeFeatureIds: probes.flatMap((probe) => probe.features) }), []);
  for (const probe of probes) assert.ok(["page", "cli"].includes(probe.kind) && typeof probe.run === "function", `${probe.file} is a runnable probe`);
});
