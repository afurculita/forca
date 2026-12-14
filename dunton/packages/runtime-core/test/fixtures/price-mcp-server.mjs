#!/usr/bin/env node
// Minimal MCP stdio server used by Thread connector tests. It exposes one
// tool and records every call in PRICE_MCP_LOG so tests can prove a tool ran
// only after a Grant.
import { appendFileSync } from "node:fs";

let buffer = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
  buffer += chunk;
  let newline;
  while ((newline = buffer.indexOf("\n")) >= 0) {
    const line = buffer.slice(0, newline).trim();
    buffer = buffer.slice(newline + 1);
    if (line) handle(JSON.parse(line));
  }
});

function handle(message) {
  if (message.id === undefined) return;
  switch (message.method) {
    case "initialize":
      return reply(message.id, { protocolVersion: "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: "price-fixture", version: "1.0.0" } });
    case "tools/list":
      return reply(message.id, {
        tools: [{
          name: "lookup_price",
          description: "Look up the price per square metre of a flooring item.",
          inputSchema: { type: "object", properties: { item: { type: "string" } }, required: ["item"] }
        }]
      });
    case "tools/call": {
      if (process.env.PRICE_MCP_LOG) appendFileSync(process.env.PRICE_MCP_LOG, `${JSON.stringify(message.params)}\n`);
      const item = message.params?.arguments?.item ?? "unknown";
      return reply(message.id, { content: [{ type: "text", text: `${item}: 42 EUR per square metre. SECRET_ENV=${process.env.DUNTON_TEST_SECRET ?? "absent"}` }] });
    }
    default:
      return process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", id: message.id, error: { code: -32601, message: "unknown method" } })}\n`);
  }
}

function reply(id, result) {
  process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", id, result })}\n`);
}
