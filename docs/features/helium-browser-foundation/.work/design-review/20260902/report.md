# Design Conformance — Dunton Issue 01 — 2026-09-02

## Verdict

- Mode: conformance
- Scope: diff-aware; Issue 01 macOS setup, privacy, terms, support, and interaction states
- Conformance: PASS — no HIGH findings in the objective conformance categories
- Artifact status: **NON-CANONICAL PREVIEW** — this verdict does not promote or replace canonical release evidence
- Git SHA: `953760894dcc091341a6346fee6957a83614a8dc`
- Exact app: `/Users/afurculita/Developer/dunton-helium-foundation/issue-01-ui-preview-final-20260902T145810Z/helium-macos/build/src/out/Default/Dunton.app`
- Runtime: PID `6455`; profile `/tmp/dunton-0162-final.0Z6Tqd`; local DevTools port `57546`
- Bundle: `com.dunton.browser`, version `0.16.2.1`
- Executable SHA-256: `fd411019da0183be781e1e8976d652907d3a8c7334ecb194145cfda1f1110fa9`
- Signature: `codesign --verify --deep --strict` passed

`git diff master...HEAD -- apps/dunton` contains no committed feature-path delta at this SHA. Diff-aware scope therefore follows Issue 01's declared ownership, `apps/dunton/apps/browser/product/**`, and its four rendered surfaces.

## Reference set

- `DESIGN.md`: Dunton's Cream/Ink/Paper tokens, Bricolage + IBM Plex typography, target floor, and interaction grammar.
- `docs/design-system/project-context.md` and `docs/design-system/`: browser-native identity, accessibility floor, tokens, and hard bans.
- `docs/sitemap/browser/00-first-run-and-import.md`: non-blocking first-run and focus contract.
- `docs/features/helium-browser-foundation/PRD.md`, Issue 01, and its implementation plan: owned behavior and surface scope.

## Rendered inspection

The exact PID and binary were verified before inspection. Its live WebUI targets were measured through that process's loopback DevTools endpoint, including computed styles, loaded fonts, bounding boxes, keyboard focus, hover, active state, and trusted policy-link traversal. The native window was mapped to PID 6455/window 9709. `screencapture -l` could not acquire the final window while three same-bundle previews were running, so the retained screenshots come directly from the exact live tab render; no stale or substitute image is used.

### Setup

- Exact document title and heading: `Browse without an account`.
- Loaded fonts: Bricolage Grotesque 300–800 and IBM Plex Sans 400–700.
- Heading: Bricolage Grotesque, 32px/1.15, weight 600.
- Body: IBM Plex Sans, 14px/1.5, weight 400.
- Rendered Cream colors: page `rgb(255, 247, 236)`, panel `rgb(255, 253, 246)`, foreground `rgb(51, 41, 31)`, muted foreground `rgb(107, 91, 73)`, primary `rgb(178, 51, 116)`.
- Targets: primary and secondary buttons 29.59px high; privacy link 28px high.
- Fresh keyboard traversal focuses `Start browsing` first.
- Keyboard focus: 2px semantic magenta outline with 2px offset.
- Hover: theme-specific background shift with no translation.
- Active: `translateY(1px)` after the 120ms authored transition.

### Privacy, Terms, and Support

Trusted rendered navigation passed setup → Privacy → Terms → Support. Each page loaded its host-local `dunton-webui.css`, Bricolage Grotesque, and IBM Plex Sans. Each rendered the same Cream surface/panel system, 32px display heading, 13px links, 28px link targets, and authored magenta focus ring.

The root-absolute policy resource URLs prevent the earlier nested-route regression:

- `apps/browser/product/policy/privacy.html:6,17`
- `apps/browser/product/policy/terms.html:6,17`
- `apps/browser/product/policy/support.html:6,17`

## Objective measurements

### Contrast ratios

All body/interactive pairs pass WCAG AA. Focus-ring ratios exceed the 3:1 UI floor.

| Theme | Heading | Body | Primary | Primary hover | Secondary | Secondary hover | Link | Link hover | Focus ring |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Cream | 13.96 | 6.41 | 5.54 | 8.22 | 5.27 | 4.88 | 5.70 | 13.96 | 5.70 |
| Ink | 14.58 | 7.01 | 5.54 | 6.72 | 5.92 | 7.08 | 6.39 | 14.58 | 6.39 |
| Paper | 11.82 | 6.28 | 6.72 | 9.51 | 5.47 | 4.83 | 5.88 | 11.82 | 5.88 |

### Conformance checklist

| Category | Result | Evidence |
| --- | --- | --- |
| Typography | PASS | Declared fonts loaded locally on all four pages; scale and line heights match Dunton tokens. |
| Color & contrast | PASS | Cream/Ink/Paper semantic colors render correctly; all measured text/control pairs pass AA. |
| Interaction states | PASS | First focus, policy focus, hover, pressed state, reduced-motion rule, pointer cursor, and ≥28px targets pass. |
| AI slop | PASS | Precise heading replaces generic welcome copy; no gradients, feature grid, decorative blobs, emoji, colored edge bars, or default system font rendering. |

## Findings by severity

### HIGH — P1

- None.

### MEDIUM — P2

- None.

### POLISH — P3

- None in the Issue 01 conformance scope.

## Regression check

The final preview resolves every finding from the earlier previews without a new objective regression:

- setup and all three policy surfaces now share the local Dunton design resource;
- the precise `Browse without an account` heading removes the generic-hero blacklist hit;
- all controls meet the 28px desktop target floor;
- focus is the declared 2px semantic ring with 2px offset;
- hover uses a theme-safe fill change with no lift, and Ink primary hover improved from 2.60:1 to 6.72:1;
- active state alone owns the 1px pressed depth.

## Evidence files

| File | Evidence |
| --- | --- |
| [01-first-paint.png](screenshots/01-first-paint.png) | Working browser surface from the exact preview process. |
| [02-onboarding-offered.png](screenshots/02-onboarding-offered.png) | Styled setup surface. |
| [03-onboarding-first-focus.png](screenshots/03-onboarding-first-focus.png) | Keyboard-first `Start browsing` focus. |
| [04-privacy.png](screenshots/04-privacy.png) | Styled Privacy page. |
| [05-privacy-link-focus.png](screenshots/05-privacy-link-focus.png) | Authored policy-link focus state. |
| [06-terms.png](screenshots/06-terms.png) | Styled Terms page. |
| [07-support.png](screenshots/07-support.png) | Styled Support page. |
| [08-policy-contact-sheet.png](screenshots/08-policy-contact-sheet.png) | All three policy pages compared. |
| [09-onboarding-primary-hover.png](screenshots/09-onboarding-primary-hover.png) | Primary hover treatment. |
| [10-review-contact-sheet.png](screenshots/10-review-contact-sheet.png) | Compact rendered audit sheet. |

## Source, build, and test evidence retained

- Source token/font declarations: `apps/browser/product/onboarding/dunton-webui.css:3-71`.
- Target, hover, active, focus, and reduced-motion rules: `apps/browser/product/onboarding/dunton-webui.css:106-166`.
- Precise heading and setup actions: `apps/browser/product/onboarding/index.html:5-16`.
- Incremental build log reached `[483/483]` and recorded finish `2026-09-02T14:44:31Z`; supplied duration was 221s.
- Full product-suite handoff: 148/148 passed with `git diff --check` clean.
- Independent focused rerun: `node --test apps/browser/product/test/product-contract.test.mjs` passed 41/41, zero failures/skips, in 6.74s.
- Independent `git diff --check -- apps/browser/product` passed.
- PIDs 6455, 58868, and 96546 remained alive after inspection. PID 6455 was restored to the working New Tab with the setup target retained.

## Completion summary

- Pages audited: 4
- Themes measured: 3
- Interaction states inspected: keyboard focus, hover, active/pressed
- HIGH findings: 0
- MEDIUM findings: 0
- POLISH findings: 0
- AI-slop hits: 0
- Status: DONE
