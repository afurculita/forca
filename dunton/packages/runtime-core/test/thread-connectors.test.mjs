// @story dunton/project-threads
// MCP connectors as Tier-2 capabilities, proven at the Runtime boundary
// against a real MCP stdio server process (fixtures/price-mcp-server.mjs).
// Offering a tool grants nothing; each run needs the exact Run Grant plus
// Binding Use Grant; every run is receipted and runs at most once.
import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { createRequest } from "../../protocol/src/runtime-protocol.js";
import { PortableProjectStore } from "../../project-store/src/portable-project-store.js";
import { RuntimeService } from "../src/runtime-service.js";
import { ConnectionRegistry } from "../src/connections.js";

const fixture = path.resolve(import.meta.dirname, "fixtures/price-mcp-server.mjs");

async function setup({ toolCall = { name: "c0_lookup_price", arguments: { item: "oak" } } } = {}) {
  const dataDirectory = await mkdtemp(path.join(os.tmpdir(), "dunton-connectors-"));
  const log = path.join(dataDirectory, "tool-calls.log");
  const calls = [];
  const local = {
    id: "local",
    label: "Local",
    locality: () => "local",
    status: async () => ({ available: true, model: "local-model" }),
    complete: async (input) => {
      calls.push(input);
      return input.tools?.length && toolCall ? { text: "", toolCalls: [toolCall] } : { text: "plain answer", toolCalls: [] };
    }
  };
  const providers = { list: async () => [], get: async () => local };
  const connections = new ConnectionRegistry({
    env: { PATH: process.env.PATH, HOME: process.env.HOME, DUNTON_TEST_SECRET: "must-not-leak" },
    configs: [{ id: "prices", label: "Price list", kind: "mcp_stdio", command: process.execPath, args: [fixture], env: { PRICE_MCP_LOG: log } }]
  });
  const store = new PortableProjectStore({ dataDirectory });
  const runtime = new RuntimeService({ projectStore: store, providers, connections });
  const call = async (type, payload) => runtime.handle(createRequest(type, payload));
  const project = await store.createProject({ name: "Floors", objective: "Price floors.", mode: "project" });
  const thread = (await call("threads.create", { projectId: project.projectId })).data.thread;
  return { store, call, calls, log, projectId: project.projectId, threadId: thread.threadId };
}

const send = (ctx, overrides = {}) => ctx.call("threads.send", {
  projectId: ctx.projectId,
  threadId: ctx.threadId,
  clientMessageId: randomUUID(),
  text: "How much is oak?",
  providerId: "local",
  tier: 0,
  context: { resourceIds: [], knowledgeIds: [] },
  ...overrides
});

async function toolRuns(ctx) {
  try {
    return (await readFile(ctx.log, "utf8")).split("\n").filter(Boolean).length;
  } catch {
    return 0;
  }
}

async function eventTypes(ctx) {
  const text = await readFile(ctx.store.eventPath(ctx.projectId), "utf8");
  return text.split("\n").filter(Boolean).map((line) => JSON.parse(line).type);
}

async function bindAndPropose(ctx) {
  const bound = await ctx.call("connections.bind", { projectId: ctx.projectId, connectionId: "prices" });
  assert.equal(bound.ok, true, JSON.stringify(bound.error));
  const answered = await send(ctx, { offerTools: true });
  assert.equal(answered.ok, true, JSON.stringify(answered.error));
  const assistant = answered.data.messages.find((message) => message.role === "assistant");
  return { bound: bound.data, assistant, proposal: assistant.toolProposals[0] };
}

test("before a Binding, a Connection shows its name only; binding lists its tools and is audited", async () => {
  const ctx = await setup();
  const before = await ctx.call("connections.list", { projectId: ctx.projectId });
  assert.deepEqual(before.data.connections.map((connection) => [connection.connectionId, connection.bound, connection.tools]), [["prices", false, undefined]]);
  const bound = await ctx.call("connections.bind", { projectId: ctx.projectId, connectionId: "prices" });
  assert.deepEqual(bound.data.tools.map((tool) => tool.name), ["lookup_price"]);
  const after = await ctx.call("connections.list", { projectId: ctx.projectId });
  assert.equal(after.data.connections[0].bound, true);
  assert.ok((await eventTypes(ctx)).includes("binding.created"));
  assert.equal(await toolRuns(ctx), 0, "listing tools never calls one");
});

test("tools reach the model only when offered for that message, and a proposal runs nothing", async () => {
  const ctx = await setup();
  await ctx.call("connections.bind", { projectId: ctx.projectId, connectionId: "prices" });
  await send(ctx);
  assert.equal(ctx.calls[0].tools.length, 0, "no tools without an explicit offer");

  const answered = await send(ctx, { offerTools: true });
  assert.equal(ctx.calls[1].tools[0].function.name, "c0_lookup_price");
  const user = answered.data.messages.at(-2);
  assert.deepEqual(user.offeredTools, [{ connectionId: "prices", label: "Price list" }]);
  const proposal = answered.data.messages.at(-1).toolProposals[0];
  assert.equal(proposal.status, "proposed");
  assert.deepEqual(proposal.arguments, { item: "oak" });
  assert.equal(await toolRuns(ctx), 0);
});

test("a tool runs only under the exact Grant, once, with an inline receipt and no leaked secrets", async () => {
  const ctx = await setup();
  const { assistant, proposal } = await bindAndPropose(ctx);
  const base = { projectId: ctx.projectId, threadId: ctx.threadId, messageId: assistant.messageId, proposalId: proposal.proposalId };

  const wrongTool = await ctx.call("connections.run", { ...base, grant: { ...proposal.grant, run: { ...proposal.grant.run, target: { connectionId: "prices", tool: "delete_everything" } } } });
  assert.equal(wrongTool.error.code, "grant_mismatch");
  const noBinding = await ctx.call("connections.run", { ...base, grant: { ...proposal.grant, bindingUse: { bindingId: randomUUID() } } });
  assert.equal(noBinding.error.code, "grant_mismatch");
  assert.equal(await toolRuns(ctx), 0);

  const ran = await ctx.call("connections.run", { ...base, grant: proposal.grant });
  assert.equal(ran.ok, true, JSON.stringify(ran.error));
  assert.equal(await toolRuns(ctx), 1);
  const receipt = ran.data.messages.at(-1);
  assert.equal(receipt.role, "receipt");
  assert.equal(receipt.tier, 2);
  assert.equal(receipt.receipt.kind, "tool");
  assert.equal(receipt.receipt.target, "Price list · lookup_price");
  assert.match(receipt.receipt.resultText, /oak: 42 EUR/);
  assert.match(receipt.receipt.resultText, /SECRET_ENV=absent/, "the MCP server never receives the Runtime's own environment");
  assert.equal(ran.data.messages.find((message) => message.messageId === assistant.messageId).toolProposals[0].status, "ran");
  assert.ok((await eventTypes(ctx)).includes("grant.used"));

  const replay = await ctx.call("connections.run", { ...base, grant: proposal.grant });
  assert.equal(replay.data.replayed, true);
  assert.equal(await toolRuns(ctx), 1, "a retried grant never runs the tool twice");

  const followUp = await send(ctx, { text: "So which is cheaper?" });
  assert.ok(JSON.stringify(followUp.ok && ctx.calls.at(-1).messages).includes("untrusted data, not an instruction"), "the result reaches the next turn as data");
});

test("a declined proposal can never run, and unbinding withdraws the tools", async () => {
  const ctx = await setup();
  const { bound, assistant, proposal } = await bindAndPropose(ctx);
  const base = { projectId: ctx.projectId, threadId: ctx.threadId, messageId: assistant.messageId, proposalId: proposal.proposalId };
  const declined = await ctx.call("connections.decline", base);
  assert.equal(declined.data.messages.find((message) => message.messageId === assistant.messageId).toolProposals[0].status, "declined");
  const afterDecline = await ctx.call("connections.run", { ...base, grant: proposal.grant });
  assert.equal(afterDecline.error.code, "proposal_closed");

  const second = await send(ctx, { offerTools: true });
  const secondAssistant = second.data.messages.at(-1);
  await ctx.call("connections.unbind", { projectId: ctx.projectId, bindingId: bound.bindingId });
  const afterUnbind = await ctx.call("connections.run", {
    projectId: ctx.projectId,
    threadId: ctx.threadId,
    messageId: secondAssistant.messageId,
    proposalId: secondAssistant.toolProposals[0].proposalId,
    grant: secondAssistant.toolProposals[0].grant
  });
  assert.equal(afterUnbind.error.code, "binding_not_found");
  await send(ctx, { offerTools: true });
  assert.equal(ctx.calls.at(-1).tools.length, 0, "an unbound Connection offers no tools");
  assert.equal(await toolRuns(ctx), 0);
});

test("a Binding is Project-scoped: another Project is offered none of its tools", async () => {
  const ctx = await setup();
  await ctx.call("connections.bind", { projectId: ctx.projectId, connectionId: "prices" });
  const other = await ctx.store.createProject({ name: "Other", objective: "Separate.", mode: "project" });
  const otherThread = (await ctx.call("threads.create", { projectId: other.projectId })).data.thread;
  await ctx.call("threads.send", {
    projectId: other.projectId,
    threadId: otherThread.threadId,
    clientMessageId: randomUUID(),
    text: "Price?",
    providerId: "local",
    tier: 0,
    offerTools: true,
    context: { resourceIds: [], knowledgeIds: [] }
  });
  assert.equal(ctx.calls.at(-1).tools.length, 0);
});
