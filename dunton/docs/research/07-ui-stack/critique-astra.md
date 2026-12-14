**Fable survives provisionally as the lower-risk starting point. Opus remains a credible Mac challenger. Neither recommendation is ready to adopt as written.**

Both overstate what existing browsers prove. Both understate the cost of native product UI. Both leave important parts of “AI off means gone” unresolved.

For **Opus**, the strongest objections are:

- **Its decisive build-speed advantage is unproved.**  
  Claim: “a Swift framework rebuilds in seconds; a Chromium change rebuilds and relinks a 250 MB framework.”

  Chromium explicitly supports component builds to shorten incremental builds and avoid the large final link. Opus compares a separately built Swift framework against an unnecessarily expensive Chromium development configuration. That can manufacture the advantage that decides its matrix.

  Compare agent throughput using practical development builds for both candidates. Measure shipping performance separately. Chromium warns against benchmarking component builds. Opus’s own sensitivity analysis says improving Views’ buildability score nearly erases its lead. [Chromium build guidance](https://github.com/chromium/chromium/blob/main/docs/mac_build_instructions.md), [GN configuration](https://www.chromium.org/developers/gn-build-configuration/).

- **Its embedding precedent does not prove its proposed arrangement.**  
  Claim: “AppKit surfaces hosted in Helium’s own Mac window.” Supporting evidence: “Hosting Chromium’s page `NSView` in AppKit ships today in Crest and Dia.”

  These reverse which toolkit owns the surrounding interface. A Swift shell hosting Chromium does not establish that arbitrary AppKit surfaces behave correctly inside Chromium’s existing Views window.

  `NativeViewHostMac` supports attaching an `NSView`. Its implementation also contains child-widget restrictions and unimplemented clipping methods. That establishes a useful integration primitive. It does not establish Dunton’s focus, popup, clipping, accessibility and window-lifecycle behaviour. The perfect maturity and accessibility scores are premature. [NativeViewHostMac implementation](https://raw.githubusercontent.com/chromium/chromium/main/ui/views/controls/native/native_view_host_mac.mm).

- **“Fastest Mac toolkit” is unsupported.**  
  Dia’s move from SwiftUI to AppKit supports AppKit over Dia’s previous implementation. It does not compare AppKit with Views for Dunton. Giving both candidates perfect performance scores hides the most important unknown.

- **“Shells draw only” understates the duplicated work.**  
  Generated protocol types do not share text editing, selection, focus, virtualization, drag-and-drop, accessibility, layout or UI tests. Those are substantial parts of this product.

  “Medium, delayed until Windows” moves the second desktop implementation into the future. It does not make it cheap. Sharing Swift view models with iOS also needs reconciliation with the promise that product logic remains in shared JS.

**Opus’s verdict:** keep AppKit in the comparison, but withdraw its claimed lead until the build and hosting advantages are measured. Its biggest risk is maintaining two desktop presentations plus the AppKit–Views integration, with one founder responsible for diagnosing failures.

For **Fable**, the strongest objections are:

- **“Meets the golden rule by construction” is false confidence.**  
  Avoiding another renderer process follows from the design. Meeting 60 MB, 50 ms and one-frame latency does not.

  Chromium’s own Mac glass implementation documents a telling counterexample: a fully transparent window background can cause continuous invalidation and high CPU use. Chromium applies a workaround. Views does not make expensive integration mistakes impossible. [Chromium Mac window implementation](https://raw.githubusercontent.com/chromium/chromium/main/chrome/browser/ui/views/frame/browser_native_widget_mac.mm).

- **The “small” glass bridge is an estimate.**  
  Chromium’s cited implementation places glass behind the browser frame. That does not prove clipped floating controls above live page content, with correct sampling, hit testing and animation.

  Fable acknowledges these risks later. It should carry them into the recommendation and scores instead of treating the bridge as nearly finished infrastructure. [Same implementation](https://raw.githubusercontent.com/chromium/chromium/main/chrome/browser/ui/views/frame/browser_native_widget_mac.mm).

- **“A11y and IME for free” confuses infrastructure with finished behaviour.**  
  Views supplies platform plumbing. Dunton still owns control semantics, labels, focus order, keyboard paths and dynamic announcements. Chromium’s guidance explicitly requires work from authors of new controls and panes.

  A working Chrome toolbar does not certify a virtualized Resource library or a streaming Thread. [Chromium accessibility guidance](https://www.chromium.org/developers/accessibility/views-accessibility/).

- **Its matrix suppresses its own claimed AppKit advantage.**  
  Views plus the Mac bridge gets native feel **4/5**. AppKit on Mac plus the same Views implementation elsewhere also gets **4/5**. Yet Fable calls AppKit “Best Mac feel.”

  The founder’s second priority therefore contributes nothing to that comparison. Raising AppKit by one native-feel point reduces Fable’s winning margin from 0.23 to 0.08. The remaining distinction rests on other unmeasured judgments.

  “Most Mac users accept” Chrome is also unsupported user evidence. Acceptance of Chrome does not establish acceptance of Dunton’s proposed experience.

- **Its failure rule trades away the brief.**  
  Claim: “If neither passes the budgets, the budgets are wrong, not the toolkits.”

  Two failed prototypes could mean poor implementations, bad measurement, costly features or unsuitable integration. They cannot prove the requirements wrong. Any budget revision needs evidence and a separate founder decision.

**Fable’s verdict:** Views is the stronger default candidate because it preserves the existing desktop host and avoids another complete desktop presentation. Its biggest risk is discovering that Dunton’s rich content, editing and native behaviour require extensive custom controls and bridges, consuming the expected maintenance savings.

Several factual corrections apply to **both reports**:

- **Qt was dismissed using a misquoted warning.**  
  Opus: “foreign-window embedding ‘untested’.” Fable: “Qt calls foreign windows ‘untested’.”

  Qt explicitly documents foreign-window embedding. The warning concerns manipulating or observing the underlying native window beyond reparenting. Qt’s own Quick example shows native views, including web views, with overlay windows and stacking support.

  This does not prove Helium compatibility, especially on Wayland. It does invalidate the blanket dismissal. Qt deserves a reserve position with explicit hosting risks. [QWindow documentation](https://doc.qt.io/qt-6/qwindow.html#fromWinId), [Qt Quick embedding](https://www.qt.io/blog/window-embedding-in-qt-quick).

- **“One renderer process per surface” is wrong.**  
  Current Chromium source explicitly describes a shared renderer for Top Chrome WebUIs. A surface does not necessarily imply a separate process.

  This correction does not reopen WebUI under the founder’s native-surface requirement. It removes an exaggerated technical justification. [Chromium process selection](https://raw.githubusercontent.com/chromium/chromium/main/chrome/browser/chrome_content_browser_client.cc).

- **A Rust core does not require a Rust UI.**  
  Fable: “Rust would be right only if the UI were Rust.” Opus makes the same restriction.

  Mozilla shares Rust components across native mobile applications through language bindings. Keeping Dunton’s JS initially can be sensible. The justification is avoiding an unnecessary rewrite, not a technical dependence on the UI language. [Mozilla application-services](https://github.com/mozilla/application-services).

- **WebKit is a practical iOS choice, not the only permitted engine everywhere.**  
  Fable’s “It is the only engine” ignores Apple’s regional alternative-engine entitlements. Conversely, those entitlements alone do not disprove the reports’ claim about what browsers currently ship. Separate policy, observed products and Dunton’s recommendation. [Apple’s alternative-engine requirements](https://developer.apple.com/support/alternative-browser-engines/).

The most consequential missing evidence concerns the architecture shared by both recommendations.

**First, a dynamic library does not settle “AI off means gone.”** Apple documents circumstances where `dlclose` cannot actually unload a library. Cold-start absence and removal after use are different engineering problems. Neither report specifies complete teardown of callbacks, tasks, objects and dependencies. [Apple developer support](https://developer.apple.com/forums/thread/806035).

The preserved Runtime also eagerly imports provider and Thread code today. See [runtime-service.js](/Users/afurculita/Developer/dunton/packages/runtime-core/src/runtime-service.js:9) and [the Runtime entry point](/Users/afurculita/Developer/dunton/apps/runtime/bin/dunton-runtime-host.mjs:4). Checking for a mapped native agent library can miss loaded AI JavaScript.

There is a further scope conflict. ADR-0034 resolves switches per Profile and space. One process-global library cannot be unmapped for an AI-off banking Profile while an AI-on research Profile uses it. Both reports need to distinguish global all-off residency from per-space refusal of AI activity. They cannot silently weaken either promise.

**Second, native computer use needs more than a grant check.** Both place accessibility-tree processing in privileged C++. Chromium warns that AX data can contain falsified IDs, coordinates and strings. It recommends sandboxing new consumers and using a sandbox or memory-safe language for complex processing.

A thin native broker is reasonable. That does not establish that compaction, redaction, snapshot comparison and target tracking all belong in privileged C++. The security exception to the golden rule matters here. [Chromium AX security guidance](https://chromium.googlesource.com/chromium/src/+/refs/heads/main/docs/security/ax-tree-security-guidelines.md).

Fable’s denied-action tests are stronger than Opus’s timing tests. Neither fully specifies target lifetime or revalidation between steps of a batch. The first action can navigate. A grant can be revoked before the second.

**Third, the iOS sharing estimate is unsupported.** Fable says “About 4,300 lines … so this costs days.”

The [domain package](/Users/afurculita/Developer/dunton/packages/domain/README.md:3) is still a future home for portable logic. The [Project store](/Users/afurculita/Developer/dunton/packages/project-store/src/portable-project-store.js:1) depends on Node filesystem operations, crypto and process-based locking. JavaScriptCore does not supply those host behaviours.

The missing proof is storage durability, suspension, recovery, cancellation and capability differences on iOS. Line count does not price that work.

**Fourth, DRM playback is only part of the second-engine cost.** A WebKit pane also needs Profile-isolated storage, routing, permissions, recovery and a clear agent-access policy. Chromium extensions do not carry over. Successful playback in Crest does not certify Dunton’s services, resolution or account flows.

Opus correctly says a DRM failure should remove that claim rather than disqualify the UI stack. Fable’s “every gate must pass” rule can reject a toolkit for an unrelated streaming-service failure.

Where the recommendations disagree:

| Question | Which argument survives? |
|---|---|
| Default desktop foundation | **Fable.** Keeping Views has the smaller initial integration and duplication burden. |
| Best Mac-native experience | **Opus’s direction.** AppKit deserves a real advantage here. Its magnitude remains unmeasured. |
| Agent development speed | **Neither.** A fair incremental-build comparison is missing. |
| Computer-use verification | **Fable.** It includes denial cases. Both still need stronger target and lifecycle contracts. |
| Failure of a shared DRM component | **Opus.** That failure should not choose the UI toolkit. |

The next comparison needs fewer unrelated ambitions and better representative work:

- Use one real Project workflow in both candidates. Include Runtime disconnection and recovery.
- Include a rich Thread or review surface. Sidebars and command boxes under-test text selection, links, code blocks and accessibility.
- Measure release latency, memory and energy separately from development throughput. Include system compositor costs.
- Test a bounded hybrid: Views for the desktop structure, with selected AppKit controls where native behaviour matters. Price that before choosing an entire second desktop presentation.
- Keep Qt as a reserve candidate. Require actual Helium hosting evidence before promoting it.
- Separate toolkit selection from the shared AI lifecycle and DRM investigations.

**The single biggest overall risk is underestimating ownership cost.** Both reports make native product UI sound like a thin drawing layer. Dunton needs substantial interactive surfaces, platform behaviour, accessibility and recovery. The winning stack is the one that lets one founder maintain those while keeping Chromium current—not the one with the most confident matrix.

Primary sources checked, also linked above:

- [Chromium Mac build instructions](https://github.com/chromium/chromium/blob/main/docs/mac_build_instructions.md)
- [Chromium GN build configuration](https://www.chromium.org/developers/gn-build-configuration/)
- [NativeViewHostMac implementation](https://raw.githubusercontent.com/chromium/chromium/main/ui/views/controls/native/native_view_host_mac.mm)
- [Chromium Mac frame and glass implementation](https://raw.githubusercontent.com/chromium/chromium/main/chrome/browser/ui/views/frame/browser_native_widget_mac.mm)
- [Chromium Views accessibility](https://www.chromium.org/developers/accessibility/views-accessibility/)
- [Chromium renderer-process selection](https://raw.githubusercontent.com/chromium/chromium/main/chrome/browser/chrome_content_browser_client.cc)
- [Chromium accessibility-tree security](https://chromium.googlesource.com/chromium/src/+/refs/heads/main/docs/security/ax-tree-security-guidelines.md)
- [Qt foreign-window API](https://doc.qt.io/qt-6/qwindow.html#fromWinId) and [Quick embedding examples](https://www.qt.io/blog/window-embedding-in-qt-quick)
- [Mozilla shared Rust components](https://github.com/mozilla/application-services)
- [Apple library-unloading limitations](https://developer.apple.com/forums/thread/806035)
- [Apple alternative browser engines](https://developer.apple.com/support/alternative-browser-engines/)