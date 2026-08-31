---
title: Watching Netflix in Dunton Without a Widevine License — Options
type: strategic-research-note
app: dunton
status: design-input
completed: 2026-08-30
tags: [research, drm, widevine, netflix, vmp, helium, licensing]
---

# Watching Netflix in Dunton without a Widevine license — options

## Executive call

The premise needs correcting first: **the Widevine CDM license charges no
fee.** "Not paying" is already the default. The real barrier is Google's
**approval**, which for independent browsers is slow-to-never — a
documented indie developer was denied by silence after four months, others
waited over a year with no published criteria. So the honest question is
"how does Dunton show Netflix without depending on Google's discretionary
approval," not "how does Dunton avoid a bill."

The answer splits hard by platform, for a reason that is not obvious:

- **On Linux, there is a real, working no-license path** — the ChromeOS
  aarch64 Widevine CDM plus a ChromeOS user-agent. Netflix exempts
  Linux/ChromeOS from VMP and serves 720p (L3). This is proven in the wild
  (Asahi Linux on Apple Silicon, Raspberry Pi).
- **On macOS, that path does not port, and there is no clean no-license
  route.** The workaround depends on loading the ChromeOS CDM, which is a
  Linux **ELF** binary; macOS's loader (`dyld`) only loads **Mach-O**, so
  Dunton-on-macOS physically cannot load it. The only CDM it can load is
  the macOS Mach-O one — which reports macOS — which triggers Netflix's
  VMP requirement — which needs the license. This is exactly the round 05
  E100/1044 wall.

Recommendation: **do not promise Netflix on macOS Dunton without the
license.** Ship an honest **external-handoff** (open DRM content in Safari
or the Netflix app) as the macOS answer now; **apply for the free license**
early as the only real macOS fix (accepting it may never come); and treat
the **ChromeOS-CDM + UA path as a genuine Linux-Dunton differentiator**
for later. Reject DRM circumvention (dumped/leaked CDMs) outright — legal
and revocation risk, and not something this project will build.

## The reframe: free of fee, gated by approval

Google's Widevine terms state no fee is assessed for use of the CDM;
Chromium browsers obtain it free via the component updater. What is gated
is *authenticity approval*: Google must "bless" a browser build before it
can ship DRM to production, and must issue the VMP certificates that
Windows/macOS services require. The indie experience of that gate:

- Application is free to submit; there is no published timeline or criteria
  (contrast PlayReady's stated ~22-day schedule).
- A documented indie browser developer's application was **denied by
  silence** after four months; the developer's conclusion was that a small
  browser effectively cannot obtain DRM playback independently.
- Third-party "certified Widevine implementation partners" (castLabs and
  similar) exist precisely because the direct path is closed to most —
  but those are paid intermediaries, mostly SDK/Electron-oriented, which
  defeats the "no cost" goal and does not fit a Chromium fork.

So "avoid paying" is the wrong frame. The license is free; **Google's
approval is the scarce resource**, and Dunton should assume it may never
arrive.

**Brave did not pay a fee — and "just get the license like Brave" misreads
why Brave succeeded.** Google's terms assess no fee, so Brave, Vivaldi, and
Opera pay nothing per license or per user. Brave went through the *same*
opaque agreement process the denied indie developers did (the record notes
Brave "faced similar delays in communication"). What cleared the gate was
not money and not a cleverer application — it was **corporate credibility**:
Brave is a funded company with millions of users and a real legal
counterparty, so Google eventually blessed its build and issued VMP certs.
A new indie browser lacks exactly that asset, so it faces the *harder*
version of what Brave went through and a real chance of the silent no.
Dunton's approval odds are therefore a function of its standing as a
product/company at application time — not of budget, and not fully within
its control. (The public record confirms the fee-free policy and that
Brave uses the standard agreement; the private terms of Brave's specific
contract are not disclosed, and this note does not assume them.)

## Why macOS and Linux differ (the load-time constraint)

VMP (Verified Media Path) is the browser-integrity signature layer Netflix
and similar require **on Windows and macOS**. Linux has no VMP — the OS
does not provide the chipset-level DRM fencing those platforms do — so
Netflix instead serves Linux/ChromeOS a capped 720p (L3) tier *without*
VMP. That is the entire basis of the no-license Linux path.

The community mechanism (David Buchanan, Asahi Linux; Raspberry Pi
packaging):

1. Use the **ChromeOS aarch64 Widevine CDM** pulled from ChromeOS recovery
   images (not the desktop CDM).
2. Present a **ChromeOS user-agent** — "Netflix will refuse to work at all
   unless you have a ChromeOS useragent."
3. Netflix serves 720p L3, no VMP, no license. 1080p is reachable with
   further UA manipulation; 4K never (needs L1/hardware).

Why this does not port to macOS Dunton:

- The ChromeOS CDM is a **Linux ELF `.so`**. macOS's `dyld` loads only
  **Mach-O**. A macOS process cannot `dlopen` an ELF library at all — this
  is an OS-level constraint, not a signing or configuration issue.
- The only CDM a macOS Dunton can load is the **macOS Mach-O CDM** (round
  05 proved it loads once the helper is signed Brave-style). But that CDM
  identifies as macOS, and the license exchange carries the real platform,
  so Netflix applies its macOS VMP rule and rejects (E100/1044).
- UA-spoofing to ChromeOS *on macOS* is worth one cheap test but is
  expected to fail: the User-Agent is an HTTP/JS signal, whereas VMP
  enforcement keys off the Widevine client/platform reported through EME,
  which the macOS CDM still reports truthfully. Spoofing the UA without
  being able to swap the CDM is unlikely to move Netflix's VMP decision.

Net: the no-license workaround is a **Linux capability**, and Dunton
inherits it only on a Linux build, not on the macOS-first target.

## Options

| Option | What it is | Cost | Works on | Verdict |
| --- | --- | --- | --- | --- |
| **A — Apply for the free license** | Submit for Widevine CDM agreement + VMP certs once Dunton is a named product | $0 fee (Brave paid none either); engineering for VMP signing; **approval gates on company/product credibility and may never come** | macOS + Linux, if granted | The only clean macOS fix; unreliable for an indie. Apply early, depend on nothing. |
| **B — ChromeOS CDM + UA spoof** | Load ChromeOS aarch64 CDM, present ChromeOS UA; Netflix serves 720p no-VMP | $0; ELF CDM sourcing + UA logic | **Linux Dunton only** (ELF unloadable on macOS) | Real differentiator on Linux; **impossible on macOS**. ToS gray area (spoofing). |
| **C — Third-party Widevine partner** | castLabs / certified provider fronts the license | **Paid**; SDK/Electron-oriented | either | Defeats the no-cost goal; poor fit for a Chromium fork. Rejected. |
| **D — External handoff** | Detect DRM content; offer to open in Safari (FairPlay) or the Netflix app | $0; small UX | macOS + Linux | Honest, works today, zero license. The pragmatic macOS answer now. |
| **✗ Circumvention** | Dumped/leaked L3 CDMs, provisioning-cert extraction, MITM key capture (yt-dlp-style) | — | — | **Ruled out.** DMCA §1201 / EU circumvention exposure, ToS violation, Google revokes leaked certs. Dunton will not build this. |

## Recommendation

1. **macOS now: Option D (external handoff).** When Dunton detects a
   VMP-gated service it cannot serve, offer a one-click "Open in Safari"
   (FairPlay plays Netflix natively) or "Open in Netflix app." This turns a
   broken page into a deliberate, honest handoff and costs nothing. It is
   the daily-driver answer that does not over-promise.
2. **macOS real fix: Option A (apply, early, expect nothing).** Once Dunton
   is a named, distributable product, submit the Widevine application and
   build the VMP-signing pipeline so a grant is immediately usable. Do not
   put "plays Netflix on macOS" on any roadmap that a grant gates — the
   indie denial pattern means it may never land.
3. **Linux later: Option B as a differentiator.** When Dunton ships a Linux
   build, the ChromeOS-CDM + UA path gives no-license 720p Netflix — a
   genuine advantage worth a feature, wrapped in RFC-0017's consent gate
   and an honest 720p/ToS disclosure.
4. **Cross-cutting: keep RFC-0017's consent architecture** for whichever
   CDM path is used, and **never claim Netflix support the current build
   cannot deliver** (the Orion lesson; round 05's E100 makes an over-claim
   fail in front of the first user who tries).

One cheap experiment remains worth running before closing the macOS
question: swap Dunton/Helium's UA to the ChromeOS string with the macOS
CDM loaded and retry Netflix. Expected to fail (per the load-time
reasoning), but it is a five-minute test that would either confirm the wall
or surface a surprising UA-only path.

## Sources

- [Widevine overview / providers](https://developers.google.com/widevine/drm/overview),
  [Third-party providers](https://www.widevine.com/solutions/widevine-providers)
  — no fee; third-party certified partners exist.
- [Samuel Maddock, "The End of Indie Web Browsers"](https://blog.samuelmaddock.com/posts/the-end-of-indie-web-browsers/)
  — indie Widevine application denied by silence after four months; no
  known independent workaround.
- [David Buchanan, "The Quest for Netflix on Asahi Linux"](https://www.da.vidbuchanan.co.uk/blog/netflix-on-asahi.html)
  — ChromeOS aarch64 CDM + ChromeOS UA → 720p L3, no VMP, on ARM Linux.
- [Vivaldi: Widevine CDM for EME/DRM](https://help.vivaldi.com/desktop/media/widevinecdm-eme-drm-netflix-amazon-spotify/),
  [XBMC VMP wiki](https://github.com/xbmc/inputstream.adaptive/wiki/Verified-Media-Path-%28VMP%29),
  [HBO Max/Linux VMP](https://slashdot.org/story/20/08/26/1923213/hbo-max-cranks-up-the-widevine-drm-leaves-linux-users-in-the-cold)
  — VMP is a Windows/macOS gate; Linux is served the capped tier without it.
- Round 05 [findings](05-widevine-cdm-spike/findings.md) — the macOS
  E100/1044 VMP wall, first-hand.

## Disposition

Design input feeding [RFC-0017](../rfcs/RFC-0017-consent-gated-widevine-drm.md):
adds the platform-split analysis and Option D (external handoff) as the
macOS interim, and Option B (ChromeOS-CDM + UA) as a Linux-only capability.
No new product decision beyond RFC-0017's open review; the circumvention
row is a standing boundary, not a choice. The one open experiment (macOS
UA-spoof test) attaches to round 05 as a final leg.
