import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import ts from "typescript";
import {
  assertBrowserState,
  assertBrowserStateTransition,
  BrowserContractError,
  isExecutableRoutePlan,
  isNamedBrowsingSpace,
  isProjectBrowsingSpace,
  resolveBrowserRoute,
  summarizeNamedBrowsingSpaces,
  type BrowserContextSummary,
  type BrowserState,
} from "../src/index.ts";

const contexts: BrowserContextSummary[] = [
  { id: "ctx-general", kind: "profile-backed", profileId: "prf-work", projectId: null, leaseId: null, persistent: true, availability: "available" },
  { id: "ctx-client", kind: "profile-backed", profileId: "prf-work", projectId: "prj-client", leaseId: null, persistent: true, availability: "available" },
  { id: "ctx-personal", kind: "profile-backed", profileId: "prf-personal", projectId: "prj-personal", leaseId: null, persistent: true, availability: "available" },
  { id: "ctx-private", kind: "profile-backed", profileId: "prf-work", projectId: "prj-client", leaseId: null, persistent: false, availability: "available" },
];

function browserState(overrides: Partial<BrowserState> = {}): BrowserState {
  return {
    activeWindowId: "win-client",
    profiles: [
      { id: "prf-work", name: "Work", icon: null },
      { id: "prf-personal", name: "Personal", icon: null },
    ],
    contexts,
    windows: [{ id: "win-client", contextId: "ctx-client", presentation: "normal", activeTabId: "tab-client" }],
    tabs: [{ id: "tab-client", windowId: "win-client", contextId: "ctx-client", kind: "web", resourceId: null, url: "https://client.example/", title: "Client" }],
    splits: [],
    routePlan: null,
    ...overrides,
  };
}

function compileFinalPublicConsumer(): readonly ts.Diagnostic[] {
  const virtualFile = path.resolve("packages/browser-contracts/final-public-consumer.ts");
  const compilerOptions: ts.CompilerOptions = {
    allowImportingTsExtensions: true,
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext,
    noEmit: true,
    skipLibCheck: true,
    strict: true,
    target: ts.ScriptTarget.ES2022,
    types: [],
  };
  const source = `
    import type {
      BrowserCommand,
      BrowserCommandResult,
      BrowserEvent,
      BrowserHost,
      BrowserRouteIntent,
      BrowserState,
    } from "./src/index.ts";

    const finalIntent: BrowserRouteIntent = {
      projectId: "prj-client",
      targetContextId: "ctx-client",
      placement: "normal",
    };
    const finalState: BrowserState = {
      activeWindowId: "win-client",
      profiles: [{ id: "prf-work", name: "Work", icon: null }],
      contexts: [{ id: "ctx-client", kind: "profile-backed", profileId: "prf-work", projectId: "prj-client", leaseId: null, persistent: true, availability: "available" }],
      windows: [{ id: "win-client", contextId: "ctx-client", presentation: "normal", activeTabId: "tab-client" }],
      tabs: [{ id: "tab-client", windowId: "win-client", contextId: "ctx-client", kind: "web", resourceId: null, url: "https://client.example/", title: "Client" }],
      splits: [],
      routePlan: null,
    };
    type RequiredFinalBrowserState = Required<Pick<BrowserState,
      "activeWindowId" | "profiles" | "contexts" | "windows" | "tabs" | "splits" | "routePlan"
    >>;
    const requiredFinalState: RequiredFinalBrowserState = finalState;

    type FinalBrowserHost = {
      getState(): Promise<BrowserState>;
      execute(command: BrowserCommand): Promise<BrowserCommandResult>;
      subscribe(listener: (event: BrowserEvent) => void): () => void;
    };
    declare const exportedHost: BrowserHost;
    const finalHost: FinalBrowserHost = exportedHost;
    declare const expectedHost: FinalBrowserHost;
    const publicHost: BrowserHost = expectedHost;
    const stateFromHost: Promise<BrowserState> = exportedHost.getState();
    declare const command: BrowserCommand;
    const commandResult: Promise<BrowserCommandResult> = exportedHost.execute(command);
    const unsubscribe: () => void = exportedHost.subscribe((_event) => {});

    const staleStateProfile: BrowserState = {
      ...finalState,
      // @ts-expect-error Final BrowserState removed activeProfile.
      activeProfile: { id: "prf-work", name: "Work", icon: null },
    };
    const staleStateProject: BrowserState = {
      ...finalState,
      // @ts-expect-error Final BrowserState removed activeProjectId.
      activeProjectId: "prj-client",
    };
    const staleStateContext: BrowserState = {
      ...finalState,
      // @ts-expect-error Final BrowserState removed activeContextId.
      activeContextId: "ctx-client",
    };
    const staleIntentProfile: BrowserRouteIntent = {
      ...finalIntent,
      // @ts-expect-error Final BrowserRouteIntent removed profileId.
      profileId: "prf-work",
    };
    const staleIntentContext: BrowserRouteIntent = {
      ...finalIntent,
      // @ts-expect-error Final BrowserRouteIntent removed contextId.
      contextId: "ctx-client",
    };
    void requiredFinalState;
    void finalHost;
    void publicHost;
    void stateFromHost;
    void commandResult;
    void unsubscribe;
    void staleStateProfile;
    void staleStateProject;
    void staleStateContext;
    void staleIntentProfile;
    void staleIntentContext;
  `;
  const defaultHost = ts.createCompilerHost(compilerOptions);
  const isVirtual = (fileName: string) => path.resolve(fileName) === virtualFile;
  const host: ts.CompilerHost = {
    ...defaultHost,
    fileExists: (fileName) => isVirtual(fileName) || defaultHost.fileExists(fileName),
    readFile: (fileName) => isVirtual(fileName) ? source : defaultHost.readFile(fileName),
    getSourceFile: (fileName, languageVersion, onError, shouldCreateNewSourceFile) => (
      isVirtual(fileName)
        ? ts.createSourceFile(fileName, source, languageVersion, true)
        : defaultHost.getSourceFile(fileName, languageVersion, onError, shouldCreateNewSourceFile)
    ),
  };
  return ts.getPreEmitDiagnostics(ts.createProgram([virtualFile], compilerOptions, host));
}

test("final BrowserHost consumer type-checks only final state and route-intent shapes", () => {
  const diagnostics = compileFinalPublicConsumer();
  assert.equal(diagnostics.length, 0, ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCanonicalFileName: (fileName) => fileName,
    getCurrentDirectory: () => process.cwd(),
    getNewLine: () => "\n",
  }));
});

// @story dunton/helium-browser-foundation/US-10
test("only persistent Profile-backed contexts are named spaces", () => {
  assert.equal(isNamedBrowsingSpace(contexts[0]), true);
  assert.equal(isProjectBrowsingSpace(contexts[1]), true);
  assert.equal(isProjectBrowsingSpace(contexts[0]), false);
  assert.equal(isNamedBrowsingSpace(contexts[3]), false);
});

// @story dunton/helium-browser-foundation/US-10
test("summaries name backing Profiles and disclose same-Profile sharing", () => {
  assert.deepEqual(summarizeNamedBrowsingSpaces(
    contexts,
    [{ id: "prf-work", name: "Work", icon: null }, { id: "prf-personal", name: "Personal", icon: null }],
    { "ctx-general": "General", "ctx-client": "Client", "ctx-personal": "Personal research" },
  ), [
    { contextId: "ctx-general", name: "General", projectId: null, profile: { id: "prf-work", name: "Work", icon: null }, sharesProfileStateWithContextIds: ["ctx-client"] },
    { contextId: "ctx-client", name: "Client", projectId: "prj-client", profile: { id: "prf-work", name: "Work", icon: null }, sharesProfileStateWithContextIds: ["ctx-general"] },
    { contextId: "ctx-personal", name: "Personal research", projectId: "prj-personal", profile: { id: "prf-personal", name: "Personal", icon: null }, sharesProfileStateWithContextIds: [] },
  ]);
});

// @story dunton/helium-browser-foundation/US-11
test("rejects a tab whose context differs from its Window", () => {
  assert.throws(() => assertBrowserState(browserState({
    windows: [{ id: "win-client", contextId: "ctx-client", presentation: "normal", activeTabId: null }],
    tabs: [{ id: "tab-personal", windowId: "win-client", contextId: "ctx-personal", kind: "web", resourceId: null, url: "https://personal.example/", title: "Personal" }],
  })), (error) => error instanceof BrowserContractError && error.code === "mixed_window_context");
  assert.throws(() => assertBrowserState(browserState({
    windows: [{ id: "win-client", contextId: "ctx-missing", presentation: "normal", activeTabId: null }],
    tabs: [{ id: "tab-orphan", windowId: "win-missing", contextId: "ctx-client", kind: "web", resourceId: null, url: "https://client.example/", title: "Client" }],
  })), (error) => error instanceof BrowserContractError && error.code === "missing_window_context");
});

// @story dunton/helium-browser-foundation/US-11
test("rejects a context change for a surviving Window", () => {
  const next = browserState({
    windows: [{ id: "win-client", contextId: "ctx-personal", presentation: "normal", activeTabId: null }],
    tabs: [],
  });
  assert.throws(() => assertBrowserStateTransition(browserState(), next),
    (error) => error instanceof BrowserContractError && error.code === "window_context_changed");
});

// @story dunton/helium-browser-foundation/US-11
test("rejects an active tab owned by another Window and context", () => {
  assert.throws(() => assertBrowserState(browserState({
    windows: [
      { id: "win-client", contextId: "ctx-client", presentation: "normal", activeTabId: "tab-personal" },
      { id: "win-personal", contextId: "ctx-personal", presentation: "normal", activeTabId: "tab-personal" },
    ],
    tabs: [
      { id: "tab-client", windowId: "win-client", contextId: "ctx-client", kind: "web", resourceId: null, url: "https://client.example/", title: "Client" },
      { id: "tab-personal", windowId: "win-personal", contextId: "ctx-personal", kind: "web", resourceId: null, url: "https://personal.example/", title: "Personal" },
    ],
  })), (error) => error instanceof BrowserContractError && error.code === "active_tab_context_mismatch");
});

// @story dunton/helium-browser-foundation/US-11
test("rejects a fabricated active tab identifier", () => {
  assert.throws(() => assertBrowserState(browserState({
    windows: [{ id: "win-client", contextId: "ctx-client", presentation: "normal", activeTabId: "tab-fabricated" }],
  })), (error) => error instanceof BrowserContractError && error.code === "missing_active_tab");
});

// @story dunton/helium-browser-foundation/US-11
test("rejects a tabless Window bound to a nonpersistent Profile context", () => {
  assert.throws(() => assertBrowserState(browserState({
    activeWindowId: "win-private",
    windows: [{ id: "win-private", contextId: "ctx-private", presentation: "normal", activeTabId: null }],
    tabs: [],
  })), (error) => error instanceof BrowserContractError && error.code === "invalid_window_context");
});

// @story dunton/helium-browser-foundation/US-11
test("rejects a tabless Window bound to a disposable context", () => {
  const disposable: BrowserContextSummary = {
    id: "ctx-disposable", kind: "disposable", profileId: null, projectId: null,
    leaseId: null, persistent: false, availability: "available",
  };
  assert.throws(() => assertBrowserState(browserState({
    activeWindowId: "win-disposable",
    contexts: [...contexts, disposable],
    windows: [{ id: "win-disposable", contextId: "ctx-disposable", presentation: "normal", activeTabId: null }],
    tabs: [],
  })), (error) => error instanceof BrowserContractError && error.code === "invalid_window_context");
});

// @story dunton/helium-browser-foundation/US-11
test("rejects a tabless Window bound to a restricted context", () => {
  const restricted: BrowserContextSummary = {
    id: "ctx-restricted", kind: "restricted", profileId: "prf-work", projectId: "prj-client",
    leaseId: "lease-run", persistent: false, availability: "available",
  };
  assert.throws(() => assertBrowserState(browserState({
    activeWindowId: "win-restricted",
    contexts: [...contexts, restricted],
    windows: [{ id: "win-restricted", contextId: "ctx-restricted", presentation: "normal", activeTabId: null }],
    tabs: [],
  })), (error) => error instanceof BrowserContractError && error.code === "invalid_window_context");
});

// @story dunton/helium-browser-foundation/US-11
test("rejects a split containing a tab from another space", () => {
  assert.throws(() => assertBrowserState(browserState({
    windows: [
      { id: "win-client", contextId: "ctx-client", presentation: "normal", activeTabId: "tab-client" },
      { id: "win-personal", contextId: "ctx-personal", presentation: "normal", activeTabId: "tab-personal" },
    ],
    tabs: [
      { id: "tab-client", windowId: "win-client", contextId: "ctx-client", kind: "web", resourceId: null, url: "https://client.example/", title: "Client" },
      { id: "tab-personal", windowId: "win-personal", contextId: "ctx-personal", kind: "web", resourceId: null, url: "https://personal.example/", title: "Personal" },
    ],
    splits: [{ id: "split-client", windowId: "win-client", contextId: "ctx-client", paneTabIds: ["tab-client", "tab-personal"] }],
    routePlan: {
      id: "route-private",
      contextId: "ctx-private",
      placement: "normal",
      resolutionTier: 1,
      rationale: "An invalid route must not hide split validation.",
      state: "resolved",
      authority: "browser-core",
    },
  })), (error) => error instanceof BrowserContractError && error.code === "mixed_split_context");
});

// @story dunton/helium-browser-foundation/US-11
test("rejects a split that repeats the same tab in both panes", () => {
  assert.throws(() => assertBrowserState(browserState({
    splits: [{ id: "split-client", windowId: "win-client", contextId: "ctx-client", paneTabIds: ["tab-client", "tab-client"] }],
  })), (error) => error instanceof BrowserContractError && error.code === "duplicate_split_pane");
});

// @story dunton/helium-browser-foundation/US-12
test("keeps tiers 1, 3, and 4 ahead of every lower-priority candidate", () => {
  const cases = [
    {
      name: "tier 1 exact target beats tiers 3 through 6 when the saved rule agrees",
      input: {
        planId: "route-tier-1",
        explicitTargetContextId: "ctx-client",
        originRuleTargetContextId: "ctx-client",
        sourceContextId: "ctx-general",
        projectResumeContextId: "ctx-personal",
        generalContextId: "ctx-general",
        semanticSuggestionContextId: "ctx-personal",
      },
      expectedContextId: "ctx-client",
      expectedTier: 1,
    },
    {
      name: "tier 3 source inheritance beats tiers 4 through 6",
      input: {
        planId: "route-tier-3",
        sourceContextId: "ctx-client",
        projectResumeContextId: "ctx-personal",
        generalContextId: "ctx-general",
        semanticSuggestionContextId: "ctx-personal",
      },
      expectedContextId: "ctx-client",
      expectedTier: 3,
    },
    {
      name: "tier 4 Project resume beats tiers 5 and 6",
      input: {
        planId: "route-tier-4",
        projectResumeContextId: "ctx-client",
        generalContextId: "ctx-general",
        semanticSuggestionContextId: "ctx-personal",
      },
      expectedContextId: "ctx-client",
      expectedTier: 4,
    },
  ];
  for (const { name, input, expectedContextId, expectedTier } of cases) {
    const plan = resolveBrowserRoute(contexts, input);
    assert.deepEqual(
      [plan.contextId, plan.resolutionTier, plan.state, plan.authority],
      [expectedContextId, expectedTier, "resolved", "browser-core"],
      name,
    );
  }
});

// @story dunton/helium-browser-foundation/US-12
test("uses the first routing signal in ADR-0012 order", () => {
  assert.deepEqual(resolveBrowserRoute(contexts, {
    planId: "route-1",
    originRuleTargetContextId: "ctx-client",
    sourceContextId: "ctx-personal",
    projectResumeContextId: "ctx-personal",
    generalContextId: "ctx-general",
    semanticSuggestionContextId: "ctx-personal",
  }), {
    id: "route-1", contextId: "ctx-client", placement: "normal", resolutionTier: 2,
    rationale: "Saved origin-to-space rule selected the destination space.", state: "resolved", authority: "browser-core",
  });
});

// @story dunton/helium-browser-foundation/US-12
test("makes explicit-target versus saved-rule disagreement non-executable", () => {
  const plan = resolveBrowserRoute(contexts, {
    planId: "route-conflict", explicitTargetContextId: "ctx-personal", originRuleTargetContextId: "ctx-client",
  });
  assert.deepEqual([plan.state, plan.contextId, plan.resolutionTier, isExecutableRoutePlan(plan, contexts)], ["conflict", null, 7, false]);
});

// @story dunton/helium-browser-foundation/US-12
test("does not fall through from an invalid higher-priority target", () => {
  const plan = resolveBrowserRoute(contexts, {
    planId: "route-private", explicitTargetContextId: "ctx-private", generalContextId: "ctx-general",
  });
  assert.deepEqual([plan.state, plan.contextId, plan.resolutionTier], ["deferred", null, 7]);
});

// @story dunton/helium-browser-foundation/US-12
test("only a resolved plan with one named destination is executable", () => {
  const resolved = resolveBrowserRoute(contexts, {
    planId: "route-general", generalContextId: "ctx-general", semanticSuggestionContextId: "ctx-client",
  });
  const suggested = resolveBrowserRoute(contexts, { planId: "route-suggested", semanticSuggestionContextId: "ctx-client" });
  assert.deepEqual([isExecutableRoutePlan(resolved, contexts), resolved.contextId, resolved.resolutionTier], [true, "ctx-general", 5]);
  assert.deepEqual([isExecutableRoutePlan(suggested, contexts), suggested.contextId, suggested.state], [false, null, "suggested"]);
});

// @story dunton/helium-browser-foundation/US-12
test("rejects a resolved state RoutePlan whose named context is unavailable", () => {
  const unavailableContexts = contexts.map((context) => (
    context.id === "ctx-client" ? { ...context, availability: "unavailable" as const } : context
  ));
  const routePlan = {
    id: "route-unavailable",
    contextId: "ctx-client",
    placement: "normal" as const,
    resolutionTier: 2 as const,
    rationale: "Saved origin-to-space rule selected the destination space.",
    state: "resolved" as const,
    authority: "browser-core" as const,
  };
  assert.equal(isExecutableRoutePlan(routePlan, unavailableContexts), false);
  assert.throws(() => assertBrowserState(browserState({
    activeWindowId: null,
    contexts: unavailableContexts,
    windows: [],
    tabs: [],
    routePlan,
  })),
    (error) => error instanceof BrowserContractError && error.code === "invalid_resolved_route_context");
});

// @story dunton/helium-browser-foundation/US-12
test("rejects a resolved RoutePlan not owned by Browser Core", () => {
  const plan = {
    id: "route-runtime-owned",
    contextId: "ctx-client",
    placement: "normal" as const,
    resolutionTier: 2 as const,
    rationale: "A non-Browser-Core producer claimed a destination.",
    state: "resolved" as const,
    authority: "both" as const,
  };
  assert.equal(isExecutableRoutePlan(plan, contexts), false);
});
