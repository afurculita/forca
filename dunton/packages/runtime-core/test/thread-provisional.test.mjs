// @story dunton/project-threads — stage 2, ADR-0024-note
// Provisional page Threads at the Runtime boundary: a page chat writes
// nothing at all, holds no remembered consent, and becomes durable only
// through one idempotent promotion that checks everything before writing.
import assert from "node:assert/strict";
import { mkdtemp, readdir, stat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { createRequest } from "../../protocol/src/runtime-protocol.js";
import { PortableProjectStore } from "../../project-store/src/portable-project-store.js";
import { RuntimeService } from "../src/runtime-service.js";

function connection(id, locality) {
  const calls = [];
  return {
    id,
    label: id === "cloud" ? "Cloud AI" : "Local",
    calls,
    locality: () => locality,
    status: async () => ({ available: true, model: `${id}-model` }),
    complete: async (input) => {
      calls.push(input);
      return { text: `${id} answer` };
    }
  };
}

async function setup() {
  const dataDirectory = await mkdtemp(path.join(os.tmpdir(), "dunton-provisional-"));
  const local = connection("local", "local");
  const cloud = connection("cloud", "cloud");
  const store = new PortableProjectStore({ dataDirectory });
  const runtime = new RuntimeService({
    projectStore: store,
    providers: { list: async () => [], get: async (id) => (id === "cloud" ? cloud : local) }
  });
  const project = await store.createProject({ name: "House", objective: "Renovate.", mode: "project" });
  const call = async (type, payload) => runtime.handle(createRequest(type, payload));
  return { dataDirectory, store, local, cloud, call, projectId: project.projectId };
}

const PAGE = { title: "Oak Mist 7 mm — rigid core LVP", url: "https://plankmfg.test/oak-mist", excerpt: "Rigid core, waterproof, 7 mm.", state: "working" };

async function snapshot(directory) {
  const entries = [];
  async function walk(current) {
    for (const entry of await readdir(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) await walk(full);
      else entries.push(`${path.relative(directory, full)}:${(await stat(full)).size}`);
    }
  }
  await walk(directory);
  return entries.sort();
}

const ask = (ctx, overrides = {}) => ctx.call("threads.ask_provisional", {
  text: "Is this waterproof?",
  history: [],
  page: PAGE,
  providerId: "local",
  tier: 0,
  ...overrides
});

test("a page chat writes nothing: no Project, Thread, consent, receipt, or audit record", async () => {
  const ctx = await setup();
  const before = await snapshot(ctx.dataDirectory);
  const answered = await ask(ctx);
  assert.equal(answered.ok, true, JSON.stringify(answered.error));
  assert.equal(answered.data.answer.text, "local answer");
  assert.ok(JSON.stringify(ctx.local.calls[0].messages).includes("Rigid core, waterproof"), "the first-send excerpt is the pending capture's context");
  const cloudOnce = await ask(ctx, { providerId: "cloud", tier: 1, consent: { decision: "allow", remember: "once" } });
  assert.equal(cloudOnce.ok, true);
  const denied = await ask(ctx, { providerId: "cloud", tier: 1, consent: { decision: "deny" } });
  assert.equal(denied.data.denied, true);
  assert.deepEqual(await snapshot(ctx.dataDirectory), before, "not a single byte of durable state changed");
});

test("a page chat holds no remembered consent: Tier 1 is confirmed per send", async () => {
  const ctx = await setup();
  assert.equal((await ask(ctx, { providerId: "cloud", tier: 1 })).error.code, "consent_required");
  assert.equal((await ask(ctx, { providerId: "cloud", tier: 1, consent: { decision: "allow", remember: "7d" } })).error.code, "consent_not_rememberable");
  assert.equal((await ask(ctx, { providerId: "cloud", tier: 0 })).error.code, "tier_mismatch");
  assert.equal(ctx.cloud.calls.length, 0);
});

test("opening a page chat carries no body: without an excerpt the model sees no source", async () => {
  const ctx = await setup();
  const { excerpt, ...metadataOnly } = PAGE;
  await ask(ctx, { page: metadataOnly });
  assert.ok(JSON.stringify(ctx.local.calls[0].messages).includes("No sources were selected"));
});

test("promotion is one idempotent, receipted operation", async () => {
  const ctx = await setup();
  const promotionKey = randomUUID();
  const turns = [
    { role: "user", text: "Is this waterproof?", tier: 0 },
    { role: "assistant", text: "Yes, rigid core is waterproof.", tier: 0 }
  ];
  const promoted = await ctx.call("threads.promote", { projectId: ctx.projectId, promotionKey, page: PAGE, turns });
  assert.equal(promoted.ok, true, JSON.stringify(promoted.error));
  assert.equal(promoted.data.thread.title, "Oak Mist 7 mm — rigid core LVP");
  assert.deepEqual(promoted.data.messages.map((message) => message.role), ["user", "assistant", "receipt"]);
  assert.match(promoted.data.messages[2].receipt.effect, /Captured 1 page and kept this page chat \(2 earlier turns\)/);

  const retried = await ctx.call("threads.promote", { projectId: ctx.projectId, promotionKey, page: PAGE, turns });
  assert.equal(retried.data.thread.threadId, promoted.data.thread.threadId, "a retry never makes a second Thread");
  assert.equal(retried.data.messages.length, 3, "a retry never repeats the filed turns");
  assert.equal((await ctx.store.getProject(ctx.projectId)).resources.length, 1, "a retry never duplicates the Resource");
  assert.equal((await ctx.store.listThreads(ctx.projectId)).length, 1);
});

test("a bound first send promotes and answers in one command, with the page as its source", async () => {
  const ctx = await setup();
  const payload = {
    projectId: ctx.projectId,
    promotionKey: randomUUID(),
    page: PAGE,
    turns: [],
    send: { clientMessageId: randomUUID(), text: "Is this waterproof?", providerId: "local", tier: 0 }
  };
  const result = await ctx.call("threads.promote", payload);
  assert.equal(result.ok, true, JSON.stringify(result.error));
  assert.deepEqual(result.data.messages.map((message) => message.role), ["receipt", "user", "assistant"]);
  assert.equal(result.data.messages[1].context.resources[0].title, PAGE.title);
  assert.ok(JSON.stringify(ctx.local.calls[0].messages).includes("Rigid core, waterproof"));

  const replay = await ctx.call("threads.promote", payload);
  assert.equal(replay.data.replayed, true);
  assert.equal(ctx.local.calls.length, 1, "a retried promotion never asks the model twice");
});

test("a promotion that fails any check writes nothing", async () => {
  const ctx = await setup();
  const before = await snapshot(ctx.dataDirectory);
  const mislabelled = await ctx.call("threads.promote", {
    projectId: ctx.projectId,
    promotionKey: randomUUID(),
    page: PAGE,
    turns: [],
    send: { clientMessageId: randomUUID(), text: "Hi", providerId: "cloud", tier: 0 }
  });
  assert.equal(mislabelled.error.code, "tier_mismatch");
  const remembered = await ctx.call("threads.promote", {
    projectId: ctx.projectId,
    promotionKey: randomUUID(),
    page: PAGE,
    turns: [],
    send: { clientMessageId: randomUUID(), text: "Hi", providerId: "cloud", tier: 1, consent: { decision: "allow", remember: "7d" } }
  });
  assert.equal(remembered.error.code, "consent_not_rememberable");
  const sensitive = await ctx.call("threads.promote", {
    projectId: ctx.projectId,
    promotionKey: randomUUID(),
    page: { ...PAGE, url: "https://accounts.google.com/signin" },
    turns: []
  });
  assert.equal(sensitive.error.code, "invalid_capture");
  const afterEvents = (await snapshot(ctx.dataDirectory)).filter((entry) => !entry.includes("events.ndjson"));
  assert.deepEqual(afterEvents, before.filter((entry) => !entry.includes("events.ndjson")), "no Resource, Thread, or message was written");
});
