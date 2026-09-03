---
issue: 04-route-profile-backed-spaces.md
write_paths:
  - apps/dunton/package.json
  - apps/dunton/packages/browser-contracts/src/index.ts
  - apps/dunton/packages/browser-contracts/test/space-routing.test.ts
exclusive_resources: []
---

# Route Profile-backed Spaces Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development (recommended) or executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the browser-local contract truthfully model Profile-backed named spaces, immutable Window containment, and deterministic one-context RoutePlans for US-10 through US-12.

**Architecture:** Keep this slice inside `browser-contracts`. Browser Core remains authoritative for Profiles, Browser Contexts, Windows, and routing; `projectId` is only a local association, and no Profile/space/Window/route state enters Runtime or DPPS. Pure validators form the conformance seam a later Helium adapter must invoke.

**Tech Stack:** TypeScript, Node 22 type stripping, `node:test`, `node:assert/strict`.

**Solution category:** Clean & elegant — directly implement ADR-0012's accepted discriminated contracts and seven-tier resolver without a wire version or host workaround.

---

## Claim summary

- Modify `apps/dunton/packages/browser-contracts/src/index.ts`: discriminated Context/Window/RoutePlan contract plus pure conformance helpers.
- Create `apps/dunton/packages/browser-contracts/test/space-routing.test.ts`: US-10/11/12 contract tests plus an in-memory TypeScript consumer of the final public BrowserHost contract.
- Modify `apps/dunton/package.json`: include the new suite in the canonical `npm test` gate.
- Exclusive resources: none.
- Template sync: not applicable; this shared package has no application-template counterpart.

## Fixed boundaries

- A named space is a persistent Profile-backed Browser Context identified by `contextId`; never add `spaceId` or a fifth DPPS primitive.
- Space summaries are browser-local chrome data. They name their backing Profile and list same-Profile spaces; they are not Project/Runtime context.
- Every Window owns one immutable `contextId` that resolves to an available named space even when tabless; every child and active tab must exist in that Window and Context.
- Every split names its Window, exact Context, and two pane tabs; both panes must belong to that Window and Context.
- Only Browser-Core-owned `state: "resolved"` plans whose destination exists as an available named Context are executable.
- Resolution order is exact target, origin rule, source inheritance, Project resume/default, General fallback, semantic suggestion, then ask/defer. An exact target disagreeing with a saved rule is a conflict.
- Real Helium proof and stable protocol-major decisions remain outside this issue.

### Task 1: Fail closed unless the legacy BrowserHost prerequisite is ready and compatible

**Files:**
- Read: `apps/dunton/docs/decisions/ADR-0031-dunton-protocol-architecture.md`
- Read: `apps/dunton/packages/browser-contracts/src/index.ts`

- [ ] **Step 1: Run the executable legacy RED/pass type-conformance preflight**

Run from `apps/dunton/`:

```bash
node --input-type=module <<'NODE'
import { readFile } from "node:fs/promises";
import path from "node:path";
import ts from "typescript";

try {
  const decision = await readFile(
    "docs/decisions/ADR-0031-dunton-protocol-architecture.md",
    "utf8",
  );
  if (!/\|\s*\*\*P4\*\*\s*\|[^\n]*\|\s*\*\*Deferred\*\*\s*\|/.test(decision)) {
    throw new Error("ADR-0031 no longer explicitly defers the BrowserHost wire-major decision");
  }

  const virtualFile = path.resolve(
    "packages/browser-contracts/browser-host-preflight.ts",
  );
  const compilerOptions = {
    allowImportingTsExtensions: true,
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext,
    noEmit: true,
    skipLibCheck: true,
    strict: true,
    target: ts.ScriptTarget.ES2022,
    types: [],
  };

  function compileVirtualConsumer(source) {
    const defaultHost = ts.createCompilerHost(compilerOptions);
    const isVirtual = (fileName) => path.resolve(fileName) === virtualFile;
    const host = {
      ...defaultHost,
      fileExists: (fileName) => isVirtual(fileName) || defaultHost.fileExists(fileName),
      readFile: (fileName) => isVirtual(fileName) ? source : defaultHost.readFile(fileName),
      getSourceFile: (fileName, languageVersion, onError, shouldCreateNewSourceFile) => (
        isVirtual(fileName)
          ? ts.createSourceFile(fileName, source, languageVersion, true)
          : defaultHost.getSourceFile(
              fileName,
              languageVersion,
              onError,
              shouldCreateNewSourceFile,
            )
      ),
    };
    const program = ts.createProgram([virtualFile], compilerOptions, host);
    return ts.getPreEmitDiagnostics(program);
  }

  const imports = `
    import type {
      BrowserCommand,
      BrowserCommandResult,
      BrowserContextSummary,
      BrowserEvent,
      BrowserHost,
      BrowserProfileSummary,
      BrowserRouteIntent,
      BrowserRoutePlan,
      BrowserTabSummary,
    } from "./src/index.ts";
  `;

  const redDiagnostics = compileVirtualConsumer(`${imports}
    declare const host: BrowserHost;
    const impossibleGetState: () => Promise<never> = host.getState;
    void impossibleGetState;
  `);
  if (redDiagnostics.length === 0) {
    throw new Error("type preflight negative control unexpectedly compiled");
  }
  process.stdout.write("RED type preflight: incompatible BrowserHost consumer rejected.\n");

  const passDiagnostics = compileVirtualConsumer(`${imports}
    type ExpectedBrowserHost = {
      getState(): Promise<{
        activeProfile: BrowserProfileSummary | null;
        activeProjectId: string | null;
        activeContextId: string | null;
        contexts: BrowserContextSummary[];
        tabs: BrowserTabSummary[];
        routePlan: BrowserRoutePlan | null;
      }>;
      execute(command: BrowserCommand): Promise<BrowserCommandResult>;
      subscribe(listener: (event: BrowserEvent) => void): () => void;
    };

    declare const exportedHost: BrowserHost;
    const requiredHost: ExpectedBrowserHost = exportedHost;
    declare const expectedHost: ExpectedBrowserHost;
    const publicHost: BrowserHost = expectedHost;

    declare const intent: BrowserRouteIntent;
    const profileId: string | undefined = intent.profileId;
    const contextId: string | undefined = intent.contextId;
    void requiredHost;
    void publicHost;
    void profileId;
    void contextId;
  `);
  if (passDiagnostics.length > 0) {
    throw new Error(ts.formatDiagnosticsWithColorAndContext(passDiagnostics, {
      getCanonicalFileName: (fileName) => fileName,
      getCurrentDirectory: () => process.cwd(),
      getNewLine: () => "\n",
    }));
  }
  process.stdout.write("PASS type preflight: exported BrowserHost contract conforms; P4 wire major remains deferred.\n");
} catch (error) {
  process.stderr.write(`BLOCKED BrowserHost prerequisite: ${error.message}\n`);
  process.exit(42);
}
NODE
```

Expected now: exit `0` with exactly the `RED type preflight...` and `PASS type preflight...` lines. The RED negative control proves TypeScript rejects an incompatible consumer. The PASS consumer imports the real exports, obtains state through `BrowserHost.getState`, checks the three BrowserHost methods bidirectionally, and requires the legacy state/route-intent members this migration maps. Missing exports, incompatible signatures, disconnected stale declarations, or comments produce compiler diagnostics and exit `42` as `BLOCKED BrowserHost prerequisite: <diagnostics>`. Only ADR-0031's explicit P4 wire-major deferral is checked as text. The virtual consumer exists only in compiler memory, so the preflight writes no file; on `42`, stop without editing any claimed file and do not replace or adapt around the public contract. This is a prerequisite compatibility check, not the final public-shape consumer: Task 2 adds that separate post-implementation test and Task 3's GREEN and full gates must run it against the final types.

### Task 2: Add the failing US-10/11/12 conformance suite

**Files:**
- Create: `apps/dunton/packages/browser-contracts/test/space-routing.test.ts`
- Test: `apps/dunton/packages/browser-contracts/test/space-routing.test.ts`

- [ ] **Step 1: Create this complete test file**

```ts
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
    getNewLine: () => "\\n",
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
  assert.throws(() => assertBrowserState(browserState({ tabs: [
    { id: "tab-personal", windowId: "win-client", contextId: "ctx-personal", kind: "web", resourceId: null, url: "https://personal.example/", title: "Personal" },
  ] })), (error) => error instanceof BrowserContractError && error.code === "mixed_window_context");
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
  assert.throws(() => assertBrowserState(browserState({ contexts: unavailableContexts, routePlan })),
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
```

- [ ] **Step 2: Run RED**

Run from `apps/dunton/`:

```bash
node --experimental-strip-types --test packages/browser-contracts/test/space-routing.test.ts
```

Expected: exit `1`; module loading reports the new contract/helper exports are missing from `src/index.ts`.

### Task 3: Implement the accepted browser-local contract

**Files:**
- Modify: `apps/dunton/package.json`
- Modify: `apps/dunton/packages/browser-contracts/src/index.ts`
- Test: `apps/dunton/packages/browser-contracts/test/space-routing.test.ts`

- [ ] **Step 1: Replace the loose Context shapes**

Keep the existing `BrowserContextKind`, `BrowserPlacement`, `BrowserAuthority`, `BrowserRouteState`, `BrowserViewKind`, and `BrowserProfileSummary`, then replace `BrowserContextSummary` with exactly:

```ts
export type BrowserContextAvailability = "available" | "unavailable";

export type BrowserContextSummary =
  | { id: string; kind: "profile-backed"; profileId: string; projectId: string | null; leaseId: null; persistent: true; availability: BrowserContextAvailability }
  | { id: string; kind: "profile-backed"; profileId: string; projectId: string | null; leaseId: null; persistent: false; availability: BrowserContextAvailability }
  | { id: string; kind: "disposable"; profileId: null; projectId: string | null; leaseId: null; persistent: false; availability: BrowserContextAvailability }
  | { id: string; kind: "restricted"; profileId: string; projectId: string | null; leaseId: string; persistent: false; availability: BrowserContextAvailability };

export type NamedBrowsingSpace = Extract<BrowserContextSummary, { kind: "profile-backed"; persistent: true }>;
export type ProjectBrowsingSpace = NamedBrowsingSpace & { projectId: string };
export type GeneralBrowsingSpace = NamedBrowsingSpace & { projectId: null };
export type AvailableNamedBrowsingSpace = NamedBrowsingSpace & { availability: "available" };

export function isNamedBrowsingSpace(context: BrowserContextSummary): context is NamedBrowsingSpace {
  return context.kind === "profile-backed" && context.persistent === true;
}

export function isProjectBrowsingSpace(context: BrowserContextSummary): context is ProjectBrowsingSpace {
  return isNamedBrowsingSpace(context) && context.projectId !== null;
}

export function isAvailableNamedBrowsingSpace(context: BrowserContextSummary): context is AvailableNamedBrowsingSpace {
  return isNamedBrowsingSpace(context) && context.availability === "available";
}

export interface BrowserNamedSpaceSummary {
  contextId: string;
  name: string;
  projectId: string | null;
  /** Browser-chrome display data only; never Project or DPPS state. */
  profile: BrowserProfileSummary;
  sharesProfileStateWithContextIds: string[];
}
```

- [ ] **Step 2: Replace the Window, tab, route, state, and activation shapes**

```ts
export interface BrowserWindowSummary {
  id: string;
  contextId: string; // immutable for this Window's lifetime
  presentation: "normal" | "window-glance";
  activeTabId: string | null;
}

export interface BrowserTabSummary {
  id: string;
  windowId: string;
  contextId: string; // must equal parent Window contextId
  kind: BrowserViewKind;
  resourceId: string | null;
  url: string;
  title: string;
}

/** Smallest split read model: two existing tab Views in one Window/Context. */
export interface BrowserSplitSummary {
  id: string;
  windowId: string;
  contextId: string;
  paneTabIds: readonly [string, string];
}

export interface BrowserRouteIntent {
  projectId?: string;
  targetContextId?: string;
  placement?: BrowserPlacement;
}

interface BrowserRoutePlanBase {
  id: string;
  placement: BrowserPlacement;
  resolutionTier: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  rationale: string;
  authority: BrowserAuthority;
}
export interface BrowserResolvedRoutePlan extends BrowserRoutePlanBase { contextId: string; state: "resolved" }
export interface BrowserUnresolvedRoutePlan extends BrowserRoutePlanBase { contextId: null; state: Exclude<BrowserRouteState, "resolved"> }
export type BrowserRoutePlan = BrowserResolvedRoutePlan | BrowserUnresolvedRoutePlan;

export interface BrowserState {
  activeWindowId: string | null;
  profiles: BrowserProfileSummary[]; // browser chrome only
  contexts: BrowserContextSummary[];
  windows: BrowserWindowSummary[];
  tabs: BrowserTabSummary[];
  splits: BrowserSplitSummary[];
  routePlan: BrowserRoutePlan | null;
}

export type BrowserProjectActivationTarget =
  | { kind: "explicit-space"; contextId: string }
  | { kind: "resume-last-active-space" };
```

Update only the `project.activate` command variant to require `target: BrowserProjectActivationTarget`. Keep the other command/result/event/host variants, but make their route references use the new `BrowserRoutePlan`. Remove obsolete `activeProfile`, `activeProjectId`, `activeContextId`, tab `projectId`, tab `active`, route `profileId`, route `projectId`, and route-intent `profileId` fields.

- [ ] **Step 3: Add exact errors, space summaries, and Window validators**

```ts
export class BrowserContractError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "BrowserContractError";
  }
}

function uniqueById<T extends { id: string }>(items: readonly T[], code: string): Map<string, T> {
  const result = new Map<string, T>();
  for (const item of items) {
    if (result.has(item.id)) throw new BrowserContractError(code, `Duplicate browser-local id ${item.id}.`);
    result.set(item.id, item);
  }
  return result;
}

export function summarizeNamedBrowsingSpaces(
  contexts: readonly BrowserContextSummary[],
  profiles: readonly BrowserProfileSummary[],
  namesByContextId: Readonly<Record<string, string>>,
): BrowserNamedSpaceSummary[] {
  const profileById = uniqueById(profiles, "duplicate_profile_id");
  const spaces = contexts.filter(isNamedBrowsingSpace);
  return spaces.map((space) => {
    const profile = profileById.get(space.profileId);
    if (!profile) throw new BrowserContractError("missing_space_profile", `Named space ${space.id} references missing Profile ${space.profileId}.`);
    const name = namesByContextId[space.id]?.trim();
    if (!name) throw new BrowserContractError("missing_space_name", `Named space ${space.id} needs a visible name.`);
    return {
      contextId: space.id,
      name,
      projectId: space.projectId,
      profile,
      sharesProfileStateWithContextIds: spaces.filter((candidate) => candidate.id !== space.id && candidate.profileId === space.profileId).map((candidate) => candidate.id),
    };
  });
}

export function assertBrowserState(state: BrowserState): void {
  const contextById = uniqueById(state.contexts, "duplicate_context_id");
  const windowById = uniqueById(state.windows, "duplicate_window_id");
  const tabById = uniqueById(state.tabs, "duplicate_tab_id");
  uniqueById(state.splits, "duplicate_split_id");
  if (state.activeWindowId !== null && !windowById.has(state.activeWindowId)) {
    throw new BrowserContractError("missing_active_window", `Active Window ${state.activeWindowId} does not exist.`);
  }
  for (const window of state.windows) {
    const context = contextById.get(window.contextId);
    if (!context) throw new BrowserContractError("missing_window_context", `Window ${window.id} references missing Context ${window.contextId}.`);
    if (!isAvailableNamedBrowsingSpace(context)) {
      throw new BrowserContractError("invalid_window_context", `Window ${window.id} must reference an available named browsing space.`);
    }
    if (window.activeTabId !== null) {
      const activeTab = tabById.get(window.activeTabId);
      if (!activeTab) throw new BrowserContractError("missing_active_tab", `Window ${window.id} references missing active tab ${window.activeTabId}.`);
      if (activeTab.windowId !== window.id || activeTab.contextId !== window.contextId) {
        throw new BrowserContractError("active_tab_context_mismatch", `Window ${window.id} active tab is not in that Window's named Context.`);
      }
    }
  }
  for (const tab of state.tabs) {
    const window = windowById.get(tab.windowId);
    if (!window) throw new BrowserContractError("missing_tab_window", `Tab ${tab.id} references missing Window ${tab.windowId}.`);
    if (tab.contextId !== window.contextId) throw new BrowserContractError("mixed_window_context", `Tab ${tab.id} Context differs from Window ${window.id} Context.`);
  }
  for (const split of state.splits) {
    const window = windowById.get(split.windowId);
    if (!window) throw new BrowserContractError("missing_split_window", `Split ${split.id} references missing Window ${split.windowId}.`);
    if (split.contextId !== window.contextId) throw new BrowserContractError("mixed_split_context", `Split ${split.id} Context differs from Window ${window.id} Context.`);
    if (split.paneTabIds[0] === split.paneTabIds[1]) {
      throw new BrowserContractError("duplicate_split_pane", `Split ${split.id} must reference two distinct pane tabs.`);
    }
    for (const tabId of split.paneTabIds) {
      const tab = tabById.get(tabId);
      if (!tab) throw new BrowserContractError("missing_split_tab", `Split ${split.id} references missing tab ${tabId}.`);
      if (tab.windowId !== split.windowId || tab.contextId !== split.contextId) {
        throw new BrowserContractError("mixed_split_context", `Split ${split.id} contains tab ${tab.id} from another Window or Context.`);
      }
    }
  }
  if (state.routePlan?.state === "resolved" && !isExecutableRoutePlan(state.routePlan, state.contexts)) {
    throw new BrowserContractError("invalid_resolved_route_context", `Resolved RoutePlan ${state.routePlan.id} does not target an available named Context.`);
  }
}

export function assertBrowserStateTransition(previous: BrowserState, next: BrowserState): void {
  assertBrowserState(previous);
  assertBrowserState(next);
  const nextWindowById = new Map(next.windows.map((window) => [window.id, window]));
  for (const previousWindow of previous.windows) {
    const nextWindow = nextWindowById.get(previousWindow.id);
    if (nextWindow && nextWindow.contextId !== previousWindow.contextId) {
      throw new BrowserContractError("window_context_changed", `Window ${previousWindow.id} changed Context.`);
    }
  }
}
```

- [ ] **Step 4: Add the deterministic route resolver and executable gate**

```ts
export interface BrowserRouteResolutionInput {
  planId: string;
  placement?: BrowserPlacement;
  explicitTargetContextId?: string;
  originRuleTargetContextId?: string;
  sourceContextId?: string;
  projectResumeContextId?: string;
  generalContextId?: string;
  semanticSuggestionContextId?: string;
}

export function resolveBrowserRoute(contexts: readonly BrowserContextSummary[], input: BrowserRouteResolutionInput): BrowserRoutePlan {
  const base = { id: input.planId, placement: input.placement ?? "normal", authority: "browser-core" as const };
  if (input.explicitTargetContextId && input.originRuleTargetContextId && input.explicitTargetContextId !== input.originRuleTargetContextId) {
    return { ...base, contextId: null, resolutionTier: 7, rationale: "The explicit destination conflicts with the saved origin-to-space rule.", state: "conflict" };
  }
  const candidates = [
    [input.explicitTargetContextId, 1, "Explicit named-space selection chose the destination space."],
    [input.originRuleTargetContextId, 2, "Saved origin-to-space rule selected the destination space."],
    [input.sourceContextId, 3, "The navigation inherited its source View's space."],
    [input.projectResumeContextId, 4, "The visible Project resume/default selected the destination space."],
    [input.generalContextId, 5, "Unruled external navigation selected the Profile's General space."],
  ] as const;
  const candidate = candidates.find(([contextId]) => contextId !== undefined);
  if (candidate) {
    const [contextId, resolutionTier, rationale] = candidate;
    if (contextId === undefined) throw new Error("Route candidate invariant failed.");
    const context = contexts.find((item) => item.id === contextId);
    if (!context || !isAvailableNamedBrowsingSpace(context)) {
      return { ...base, contextId: null, resolutionTier: 7, rationale: "The highest-priority destination is not an available named space; ask before navigation.", state: "deferred" };
    }
    return { ...base, contextId, resolutionTier, rationale, state: "resolved" };
  }
  const suggestion = contexts.find((context) => context.id === input.semanticSuggestionContextId);
  if (suggestion && isAvailableNamedBrowsingSpace(suggestion)) {
    return { ...base, contextId: null, resolutionTier: 6, rationale: "A semantic signal suggested a named space; person selection is required.", state: "suggested" };
  }
  return { ...base, contextId: null, resolutionTier: 7, rationale: "No deterministic named-space destination is available; ask before navigation.", state: "deferred" };
}

export function isExecutableRoutePlan(
  plan: BrowserRoutePlan,
  contexts: readonly BrowserContextSummary[],
): plan is BrowserResolvedRoutePlan {
  if (plan.state !== "resolved" || plan.contextId === null || plan.authority !== "browser-core") return false;
  const destination = contexts.find((context) => context.id === plan.contextId);
  return destination !== undefined && isAvailableNamedBrowsingSpace(destination);
}
```

- [ ] **Step 5: Wire the suite into the canonical root test command**

In `apps/dunton/package.json`, replace only the existing `test` script value with:

```json
"test": "node --experimental-strip-types --test scripts/test/feature-contract.test.mjs scripts/test/validate-dpps.test.mjs packages/browser-contracts/test/space-routing.test.ts packages/protocol/test/runtime-protocol.test.mjs packages/project-store/test/portable-project-store.test.mjs packages/runtime-core/test/runtime-service.test.mjs packages/workshop-core/test/workshop-blueprint.test.mjs packages/installer/test/extension-identity.test.mjs packages/installer/test/native-host-installer.test.mjs apps/extension/test/sidepanel-restore.test.mjs apps/extension/test/sidepanel-durability.test.mjs"
```

Do not change package metadata, add a dependency, or reorder any pre-existing test path.

- [ ] **Step 6: Run GREEN**

Run from `apps/dunton/`:

```bash
node --experimental-strip-types --test packages/browser-contracts/test/space-routing.test.ts
```

Expected: exit `0`; nineteen tests pass, zero fail, zero skip. This includes the table-driven seven-tier ordering check: tiers 1, 3, and 4 each carry every lower-priority deterministic candidate plus a semantic suggestion, while the retained tier-2, tier-5, tier-6, tier-7, conflict, and invalid-high-priority cases cover the remaining ordering and fail-closed paths. It also includes `final BrowserHost consumer type-checks only final state and route-intent shapes`, which compiles an in-memory post-implementation TypeScript consumer that imports and exercises the final `BrowserHost`, `BrowserState`, and `BrowserRouteIntent` shapes. It requires the final State fields `activeWindowId`, `profiles`, `contexts`, `windows`, `tabs`, `splits`, and `routePlan`, and makes stale State `activeProfile`/`activeProjectId`/`activeContextId` and stale RouteIntent `profileId`/`contextId` members compile failures. Node may print its experimental type-stripping warning.

- [ ] **Step 7: Run full proportional gates**

Run from `apps/dunton/`:

```bash
npm run check && npm test
```

Expected: exit `0`; output contains `Dunton MVP static checks passed.`, includes all nineteen `space-routing.test.ts` subtests including the table-driven seven-tier ordering and final in-memory BrowserHost consumer compiler checks, and the complete root suite reports zero failures and zero skipped tests. This is the final gate for that final-shape consumer; it must compile the final exported `BrowserHost`, `BrowserState`, and `BrowserRouteIntent`, not the legacy preflight shapes. Do not run DPPS validation, Runtime selftest, or extension sync: no DPPS, Runtime, Native Messaging, installer, extension, or shared Runtime protocol path changes.

- [ ] **Step 8: Verify the claim and hand off**

Run from workspace root:

```bash
git diff --check -- apps/dunton/package.json apps/dunton/packages/browser-contracts/src/index.ts apps/dunton/packages/browser-contracts/test/space-routing.test.ts
git status --short -- apps/dunton/package.json apps/dunton/packages/browser-contracts/src/index.ts apps/dunton/packages/browser-contracts/test/space-routing.test.ts
```

Expected: diff check exits `0`; status shows only the claimed modified `package.json`, modified `index.ts`, and new test file. Report all three paths, focused nineteen-test evidence including table-driven seven-tier ordering and the final in-memory BrowserHost consumer compiler check, canonical full-gate evidence that includes the new suite, and `exclusive_resources: []`. Do not stage or commit; L3.commit owns the shared index.

## Self-review

- US-10: guards and summaries prove backing Profile visibility and same-Profile sharing.
- US-11: tab, active-view, split, snapshot, and transition validators prove one available named Context per Window for life, including tabless Windows, reject invalid Window contexts and mixed-space panes, and reject duplicate pane references.
- US-12: table-driven cases prove tiers 1 through 6 keep their lower-priority candidates behind them; conflict and invalid-target cases prove tier-7/no-fallthrough behavior; resolver and state validation prove one Browser-Core-owned executable destination that exists and is available.
- No `spaceId`, DPPS write, Runtime call, raw Chromium object, cookie, credential, Profile storage handle, or DevTools/CDP handle is introduced.
