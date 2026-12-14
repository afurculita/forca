---
page: 05-working-set-restore
section: project-continuity
status: current-design
phase: 1
---

# 05 — Working Set restore

## Purpose

Let a person return to a Project and explicitly reopen a chosen saved Working
Set. Restoration creates new browser tabs from durable Resource records; it
does not resurrect old tab processes, browser session state, credentials, or
form values.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | A user opens a Project after restart, chooses **Resume**, or selects a Working Set from Project Home/side panel. |
| Visible content | Project objective/re-entry summary; Working Set names and safe Resource counts; selected set; target-window choice when necessary; restoration progress; per-Resource outcome; final summary. |
| Allowed actions | Select/deselect a saved set; choose the current/new window when offered; start restore; stop future opens; retry only failed safe URLs; return to Project without restoring. |
| Preserved data | Resource records, provenance, and Working Set membership stay unchanged. Restoration never deletes a Resource because an URL now fails, redirects, or cannot be opened. |
| Durable owner | Runtime returns canonical Project/Working Set records; extension performs the explicit tab-opening presentation operation and reports outcomes. No restored browser state becomes canonical Project data. |
| Recovery / next state | `no sets → capture or return`; `set selected → restore`; `partial result → summary/retry failed safe URLs`; `blocked/unsupported URL → preserved Resource with reason`; `complete/canceled → Project re-entry state`. |
| Focus / accessibility | The re-entry heading receives focus; set rows use checkbox/list semantics and announce count; progress is politely announced; completion focuses the result summary; Escape stops future tab opens and returns to the prior selection. |

## Required states

- **Re-entry ready** — Project context is loaded from the Runtime and explains
  that saved Resources survive closed tabs.
- **No Working Set / empty set** — do not offer a misleading restore action;
  route to capture or let the person continue browsing the Project.
- **Selection ready** — selected membership and count are explicit. A restore
  never opens all Project Resources just because they exist.
- **Restore pending** — show a bounded count and a visible **Stop** action.
  No additional tabs are opened after a user cancel, although already-opened
  tabs remain theirs to close.
- **Complete** — receipt reports opened, skipped, and failed counts plus the
  destination window. It does not promise identical browser session recovery.
- **Partial / failed** — retain the Working Set and each Resource; name safe
  retry candidates and unsupported/blocked targets. Never silently remove or
  rewrite a URL based on a live redirect.
- **Runtime unavailable** — show a connection recovery route and leave the
  last confirmed Project presentation clearly marked stale until reloaded.

## Boundaries

Restore is not tab-session recovery, background navigation, automatic tab
grouping, profile routing, or a BrowserHost feature. It does not request broad
site access or read restored pages. The person remains in control of which
Resources are opened and where.

## Contract links

- [state contract](state-contract.md)
- [Project continuity charter](../../features/project-continuity-loop/README.md)
- [Chrome MVP](../../product/08-dunton-for-chrome-mvp.md)

## Claude Design prompt

> Design the "Restore Working Set" checklist for the Dunton for Chrome side
> panel (≈320px wide). Content: a card titled "Restore Working Set" with a
> close (×) control; a one-line hint ("Everything is preselected. Untick what
> you don't need — Dunton opens only what you confirm, as background tabs.");
> a scrollable checklist of up to 30 rows, each a checkbox + page title +
> muted URL, all preselected — the URL shown is exactly the sanitized URL
> Dunton will open; a primary "Open selected pages" action. States: hidden by
> default; an empty Working Set never shows the card (a notice explains
> nothing is saved yet); a Working Set whose saved pages are all blocked by
> Dunton's URL policy also never shows the card, with a *different* notice
> naming that state — the two must not look alike; when only some pages are
> blocked, the checklist still opens with the rest plus a warning line
> counting the withheld pages ("2 of this Working Set's saved pages can't be
> reopened…") — a shorter list is always explained; confirming with nothing
> selected completes as a quiet no-op; an open failure keeps the card visible
> with an error notice for retry; if the window's bound Project changes while
> the card is open, confirming shows "This window's Project changed. Press
> Restore Working Set again." and closes the card. Match the existing panel:
> warm paper palette, IBM Plex Sans, quiet borders, checkbox list identical
> in rhythm to the capture tab chooser. The current functional build uses the
> `.tab-list`/`.tab-choice` pattern — restyle freely; behavior and states
> above are fixed by US-12.
