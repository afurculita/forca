import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ProtocolError } from "../../protocol/src/runtime-protocol.js";

/**
 * MCP Connections for Project Threads (ADR-0024, ADR-0031 P5 vocabulary).
 *
 * A Connection is declared on this device in `<data dir>/connections.json` —
 * never inside a Project folder, because a portable Project may come from
 * someone else and must not be able to name a command this Runtime runs. A
 * Project uses a Connection only through a Binding, and each tool call needs
 * its own Run Grant plus Binding Use Grant (ThreadService).
 *
 * The client speaks MCP over stdio (newline-delimited JSON-RPC 2.0), one
 * short-lived server process per operation. The server receives only PATH,
 * HOME, and the env the person declared — never the Runtime's own secrets,
 * such as provider API keys.
 */

const CONNECTION_ID_PATTERN = /^[a-z0-9][a-z0-9_.-]{0,63}$/;
const MCP_PROTOCOL_VERSION = "2025-06-18";
const OPERATION_TIMEOUT_MS = 30_000;
const MAX_TOOLS = 32;
const MAX_TOOL_RESULT_CHARS = 8_000;

export class ConnectionRegistry {
  constructor({ dataDirectory, configs, env = process.env } = {}) {
    this.configPath = dataDirectory ? path.join(dataDirectory, "connections.json") : null;
    this.staticConfigs = configs;
    this.env = env;
  }

  async list() {
    return (await this.readConfigs()).map(connectionFromConfig).filter(Boolean);
  }

  async get(connectionId) {
    const connection = (await this.list()).find((candidate) => candidate.id === connectionId);
    if (!connection) throw new ProtocolError("connection_unknown", "That connection is not declared on this device.");
    return connection;
  }

  async readConfigs() {
    if (this.staticConfigs) return this.staticConfigs;
    if (!this.configPath) return [];
    try {
      const parsed = JSON.parse(await readFile(this.configPath, "utf8"));
      return Array.isArray(parsed?.connections) ? parsed.connections : [];
    } catch (error) {
      if (error?.code === "ENOENT") return [];
      throw new ProtocolError("connection_config_invalid", "connections.json in the Dunton data folder is not valid JSON.");
    }
  }

  /** Starts the server and returns its bounded tool inventory. */
  async listTools(connection) {
    return withSession(connection, this.env, async (session) => {
      const result = await session.request("tools/list", {});
      const tools = Array.isArray(result?.tools) ? result.tools : [];
      return tools.slice(0, MAX_TOOLS).filter((tool) => typeof tool?.name === "string").map((tool) => ({
        name: tool.name.slice(0, 64),
        description: typeof tool.description === "string" ? tool.description.slice(0, 500) : "",
        input_schema: tool.inputSchema && typeof tool.inputSchema === "object" ? tool.inputSchema : { type: "object" }
      }));
    });
  }

  async callTool(connection, name, args) {
    return withSession(connection, this.env, async (session) => {
      const result = await session.request("tools/call", { name, arguments: args });
      const text = (Array.isArray(result?.content) ? result.content : [])
        .map((part) => (part?.type === "text" && typeof part.text === "string" ? part.text : `[${part?.type ?? "unknown"} content omitted]`))
        .join("\n")
        .trim();
      return {
        isError: result?.isError === true,
        text: text.length > MAX_TOOL_RESULT_CHARS ? `${text.slice(0, MAX_TOOL_RESULT_CHARS)}\n[Result shortened by Dunton.]` : text || "(The tool returned no text.)"
      };
    });
  }
}

function connectionFromConfig(config) {
  if (!config || typeof config !== "object" || !CONNECTION_ID_PATTERN.test(config.id ?? "")) return null;
  if (config.kind !== "mcp_stdio" || typeof config.command !== "string" || !config.command) return null;
  const args = Array.isArray(config.args) ? config.args.filter((arg) => typeof arg === "string") : [];
  const env = config.env && typeof config.env === "object"
    ? Object.fromEntries(Object.entries(config.env).filter(([, value]) => typeof value === "string"))
    : {};
  return {
    id: config.id,
    label: typeof config.label === "string" && config.label ? config.label.slice(0, 80) : config.id,
    kind: "mcp_stdio",
    command: config.command,
    args,
    env
  };
}

async function withSession(connection, runtimeEnv, action) {
  const child = spawn(connection.command, connection.args, {
    stdio: ["pipe", "pipe", "ignore"],
    env: { PATH: runtimeEnv.PATH ?? "", HOME: runtimeEnv.HOME ?? "", ...connection.env }
  });
  const session = createSession(child);
  try {
    await session.request("initialize", {
      protocolVersion: MCP_PROTOCOL_VERSION,
      capabilities: {},
      clientInfo: { name: "dunton-runtime", version: "0.1.0" }
    });
    session.notify("notifications/initialized");
    return await action(session);
  } catch (error) {
    if (error instanceof ProtocolError) throw error;
    throw new ProtocolError("connection_failed", `${connection.label} did not respond: ${error.message}`);
  } finally {
    child.stdin.end();
    child.kill();
  }
}

function createSession(child) {
  let buffer = "";
  let nextId = 1;
  const pending = new Map();
  const failAll = (error) => {
    for (const { reject, timer } of pending.values()) {
      clearTimeout(timer);
      reject(error);
    }
    pending.clear();
  };
  child.on("error", (error) => failAll(error));
  child.on("exit", () => failAll(new Error("the server exited")));
  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (chunk) => {
    buffer += chunk;
    let newline;
    while ((newline = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (!line) continue;
      let message;
      try {
        message = JSON.parse(line);
      } catch {
        continue;
      }
      const waiting = pending.get(message?.id);
      if (!waiting) continue;
      pending.delete(message.id);
      clearTimeout(waiting.timer);
      if (message.error) waiting.reject(new Error(String(message.error.message ?? "tool error").slice(0, 300)));
      else waiting.resolve(message.result);
    }
  });
  return {
    request(method, params) {
      const id = nextId++;
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          pending.delete(id);
          reject(new Error(`${method} timed out`));
        }, OPERATION_TIMEOUT_MS);
        pending.set(id, { resolve, reject, timer });
        child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id, method, params })}\n`);
      });
    },
    notify(method) {
      child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", method })}\n`);
    }
  };
}
