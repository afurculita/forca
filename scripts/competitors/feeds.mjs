// Reads competitor update sources (Sparkle appcasts, RSS, Atom, plain changelog pages)
// into one entry shape: { id, title, link, date, version, text }.
// Parsing is deliberately small and regex-based: the repo is build-free and these feeds are flat.
import { createHash } from "node:crypto";

const userAgent = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0 Safari/537.36";

export async function fetchText(url) {
  let lastError;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(url, { headers: { "user-agent": userAgent }, redirect: "follow", signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return { text: await response.text(), finalUrl: response.url };
    } catch (error) {
      lastError = error;
    }
  }
  throw new Error(`${url}: ${lastError.message}`);
}

const entities = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function decodeEntities(text) {
  return text
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, decimal) => String.fromCodePoint(Number(decimal)))
    .replace(/&([a-z]+);/gi, (match, name) => entities[name.toLowerCase()] ?? match);
}

export function htmlToText(html) {
  return decodeEntities(
    html
      .replace(/<(script|style|noscript|svg|template)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr|\/section|\/article|li|h[1-6])\b[^>]*>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  )
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
}

// Inner text of the first <name>…</name>; CDATA is unwrapped, otherwise entities are decoded.
function tag(block, name) {
  const match = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i"));
  if (!match) return null;
  const inner = match[1].trim();
  const cdata = inner.match(/^<!\[CDATA\[([\s\S]*?)\]\]>$/);
  return cdata ? cdata[1] : decodeEntities(inner);
}

function attribute(block, tagName, attributeName) {
  const element = block.match(new RegExp(`<${tagName}\\b[^>]*>`, "i"))?.[0];
  return element?.match(new RegExp(`\\s${attributeName}="([^"]*)"`, "i"))?.[1] ?? null;
}

function isoDate(raw) {
  if (!raw) return null;
  const time = Date.parse(raw);
  return Number.isNaN(time) ? null : new Date(time).toISOString();
}

export function parseFeed(xml) {
  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>|<entry[\s>][\s\S]*?<\/entry>/gi) ?? [];
  const entries = blocks.map((block) => {
    const title = htmlToText(tag(block, "title") ?? "");
    const link = attribute(block, "link", "href") ?? tag(block, "link");
    const version =
      tag(block, "sparkle:shortVersionString") ??
      attribute(block, "enclosure", "sparkle:shortVersionString") ??
      tag(block, "sparkle:version") ??
      attribute(block, "enclosure", "sparkle:version");
    const body = tag(block, "content:encoded") ?? tag(block, "description") ?? tag(block, "content") ?? tag(block, "summary") ?? "";
    const releaseNotesLink = tag(block, "sparkle:releaseNotesLink");
    return {
      id: tag(block, "guid") ?? tag(block, "id") ?? link ?? `${title}|${version}`,
      title,
      link: link ?? releaseNotesLink,
      date: isoDate(tag(block, "pubDate") ?? tag(block, "updated") ?? tag(block, "published")),
      version,
      text: htmlToText(body),
    };
  });
  // Newest first, whatever order the publisher used.
  return entries.sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
}

// A changelog page has no entries, so each meaningful text line becomes one, keyed by its hash.
// Short lines are navigation and button noise.
export function parsePage(html, finalUrl) {
  const lines = [...new Set(htmlToText(html).split("\n").filter((line) => line.length >= 25))];
  return lines.slice(0, 600).map((line) => ({
    id: createHash("sha1").update(line).digest("hex").slice(0, 16),
    title: line.slice(0, 100),
    link: finalUrl,
    date: null,
    version: null,
    text: line,
  }));
}

export function sourceKey(source) {
  return `${source.type}:${source.url}`;
}

// One source from competitors.json → entries, filtered by its optional `match` / `exclude` title regexes.
export async function readSource(source) {
  const { text, finalUrl } = await fetchText(source.url);
  let entries = source.type === "page" ? parsePage(text, finalUrl) : parseFeed(text);
  if (source.match) entries = entries.filter((entry) => new RegExp(source.match, "i").test(entry.title));
  if (source.exclude) entries = entries.filter((entry) => !new RegExp(source.exclude, "i").test(entry.title));
  return entries;
}
