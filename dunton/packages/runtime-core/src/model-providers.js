import { readFile } from "node:fs/promises";
import path from "node:path";
import { ProtocolError } from "../../protocol/src/runtime-protocol.js";

/**
 * Model provider connections for Project Threads (ADR-0024).
 *
 * Locality is decided here, by the Runtime, from the connection itself — never
 * from a host label. A provider is local only when it is an Ollama daemon on a
 * loopback address serving a model that runs on this device. Ollama's
 * `:cloud` models are proxied to a remote service by the local daemon, so
 * they are cloud egress even though the URL is localhost.
 *
 * The built-in local connection is always present. Cloud connections exist
 * only when the person declares them in `<data dir>/providers.json`; an API
 * key is read from the named environment variable, never stored in a Project.
 */

const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "[::1]", "::1"]);
const CLOUD_MODEL_PATTERN = /(?:^|[:-])cloud$/i;
const PROVIDER_ID_PATTERN = /^[a-z0-9][a-z0-9_.:-]{0,63}$/;
const DEFAULT_OLLAMA_URL = "http://127.0.0.1:11434";
const PROBE_TIMEOUT_MS = 2_000;
const COMPLETION_TIMEOUT_MS = 180_000;

export const LOCAL_PROVIDER_ID = "ollama-local";

export function classifyLocality({ kind, baseUrl, model }) {
  if (kind !== "ollama") return "cloud";
  let host;
  try {
    host = new URL(baseUrl).hostname.toLowerCase();
  } catch {
    return "cloud";
  }
  if (!LOOPBACK_HOSTS.has(host)) return "cloud";
  if (model && CLOUD_MODEL_PATTERN.test(model)) return "cloud";
  return "local";
}

export class ProviderRegistry {
  constructor({ env = process.env, dataDirectory, fetchImpl = globalThis.fetch, configs } = {}) {
    this.env = env;
    this.fetch = fetchImpl;
    this.configPath = dataDirectory ? path.join(dataDirectory, "providers.json") : null;
    this.staticConfigs = configs;
  }

  async list() {
    const connections = await this.connections();
    return Promise.all(connections.map(async (connection) => {
      const status = await connection.status();
      return {
        providerId: connection.id,
        label: connection.label,
        kind: connection.kind,
        model: status.model ?? connection.model ?? null,
        locality: connection.locality(status.model),
        available: status.available,
        ...(status.reason ? { reason: status.reason } : {})
      };
    }));
  }

  async get(providerId) {
    const connection = (await this.connections()).find((candidate) => candidate.id === providerId);
    if (!connection) {
      throw new ProtocolError("provider_unknown", "That model provider is not connected to this Runtime.");
    }
    return connection;
  }

  async connections() {
    const local = new OllamaConnection({
      id: LOCAL_PROVIDER_ID,
      label: "Local model (Ollama)",
      baseUrl: this.env.DUNTON_OLLAMA_URL || DEFAULT_OLLAMA_URL,
      model: this.env.DUNTON_LOCAL_MODEL || null,
      fetchImpl: this.fetch
    });
    const declared = (await this.readConfigs()).map((config) => this.fromConfig(config)).filter(Boolean);
    return [local, ...declared.filter((connection) => connection.id !== LOCAL_PROVIDER_ID)];
  }

  async readConfigs() {
    if (this.staticConfigs) return this.staticConfigs;
    if (!this.configPath) return [];
    try {
      const parsed = JSON.parse(await readFile(this.configPath, "utf8"));
      return Array.isArray(parsed?.providers) ? parsed.providers : [];
    } catch (error) {
      if (error?.code === "ENOENT") return [];
      throw new ProtocolError("provider_config_invalid", "providers.json in the Dunton data folder is not valid JSON.");
    }
  }

  fromConfig(config) {
    if (!config || typeof config !== "object" || !PROVIDER_ID_PATTERN.test(config.id ?? "")) return null;
    if (typeof config.model !== "string" || !config.model) return null;
    const label = typeof config.label === "string" && config.label ? config.label.slice(0, 80) : config.id;
    if (config.kind === "ollama") {
      return new OllamaConnection({
        id: config.id,
        label,
        baseUrl: config.baseUrl || DEFAULT_OLLAMA_URL,
        model: config.model,
        fetchImpl: this.fetch
      });
    }
    if (config.kind === "openai_compatible" && typeof config.baseUrl === "string") {
      return new OpenAiCompatibleConnection({
        id: config.id,
        label,
        baseUrl: config.baseUrl,
        model: config.model,
        apiKey: config.apiKeyEnv ? this.env[config.apiKeyEnv] : undefined,
        apiKeyEnv: config.apiKeyEnv,
        fetchImpl: this.fetch
      });
    }
    return null;
  }
}

class OllamaConnection {
  constructor({ id, label, baseUrl, model, fetchImpl }) {
    this.id = id;
    this.label = label;
    this.kind = "ollama";
    this.baseUrl = baseUrl.replace(/\/+$/, "");
    this.model = model;
    this.fetch = fetchImpl;
  }

  locality(model = this.model) {
    return classifyLocality({ kind: this.kind, baseUrl: this.baseUrl, model });
  }

  async status() {
    let tags;
    try {
      const response = await this.fetch(`${this.baseUrl}/api/tags`, { signal: AbortSignal.timeout(PROBE_TIMEOUT_MS) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      tags = await response.json();
    } catch {
      return { available: false, model: this.model, reason: "Ollama is not running on this device." };
    }
    const models = Array.isArray(tags?.models) ? tags.models : [];
    if (this.model) {
      const present = models.some((candidate) => candidate.name === this.model || candidate.model === this.model);
      return present
        ? { available: true, model: this.model }
        : { available: false, model: this.model, reason: `The model ${this.model} is not installed in Ollama.` };
    }
    // Auto-pick for the built-in local connection: a chat model that runs on
    // this device. A cloud-proxied model is never picked for Tier 0.
    const picked = models.find((candidate) => isChatModel(candidate) && !CLOUD_MODEL_PATTERN.test(candidate.name));
    return picked
      ? { available: true, model: picked.name }
      : { available: false, model: null, reason: "No local chat model is installed in Ollama." };
  }

  async complete({ messages, model, tools }) {
    const response = await this.fetch(`${this.baseUrl}/api/chat`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ model, messages, stream: false, ...(tools?.length ? { tools } : {}) }),
      signal: AbortSignal.timeout(COMPLETION_TIMEOUT_MS)
    });
    if (!response.ok) throw new Error(`Ollama answered HTTP ${response.status}.`);
    const data = await response.json();
    return { text: stripThinking(data?.message?.content ?? ""), toolCalls: readToolCalls(data?.message?.tool_calls) };
  }
}

class OpenAiCompatibleConnection {
  constructor({ id, label, baseUrl, model, apiKey, apiKeyEnv, fetchImpl }) {
    this.id = id;
    this.label = label;
    this.kind = "openai_compatible";
    this.baseUrl = baseUrl.replace(/\/+$/, "");
    this.model = model;
    this.apiKey = apiKey;
    this.apiKeyEnv = apiKeyEnv;
    this.fetch = fetchImpl;
  }

  locality() {
    return "cloud";
  }

  async status() {
    if (this.apiKeyEnv && !this.apiKey) {
      return { available: false, model: this.model, reason: `Set ${this.apiKeyEnv} for the Dunton Runtime to use this provider.` };
    }
    return { available: true, model: this.model };
  }

  async complete({ messages, model, tools }) {
    const response = await this.fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(this.apiKey ? { authorization: `Bearer ${this.apiKey}` } : {})
      },
      body: JSON.stringify({ model, messages, ...(tools?.length ? { tools } : {}) }),
      signal: AbortSignal.timeout(COMPLETION_TIMEOUT_MS)
    });
    if (!response.ok) throw new Error(`${this.label} answered HTTP ${response.status}.`);
    const data = await response.json();
    const message = data?.choices?.[0]?.message;
    return { text: stripThinking(message?.content ?? ""), toolCalls: readToolCalls(message?.tool_calls) };
  }
}

/**
 * Normalises provider tool calls to `{ name, arguments }`. These are only
 * proposals: nothing runs until the person grants each one.
 */
function readToolCalls(calls) {
  if (!Array.isArray(calls)) return [];
  return calls.slice(0, 4).map((call) => {
    const fn = call?.function ?? {};
    let args = fn.arguments ?? {};
    if (typeof args === "string") {
      try {
        args = JSON.parse(args);
      } catch {
        args = {};
      }
    }
    return { name: typeof fn.name === "string" ? fn.name : "", arguments: args && typeof args === "object" && !Array.isArray(args) ? args : {} };
  }).filter((call) => call.name);
}

function isChatModel(model) {
  const capabilities = Array.isArray(model?.capabilities) ? model.capabilities : null;
  if (capabilities) return capabilities.includes("completion");
  return !/embed/i.test(model?.name ?? "");
}

function stripThinking(text) {
  return String(text).replace(/<think>[\s\S]*?<\/think>/g, "").trim();
}
