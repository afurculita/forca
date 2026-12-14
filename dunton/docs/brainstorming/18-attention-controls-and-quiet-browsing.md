# Attention controls and quiet browsing

**Date:** 2026-08-20  
**Status:** brainstorming input; not product truth or an implementation commitment

**Disposition:** dispositioned by [RFC-0012](../rfcs/RFC-0012-attention-controls-and-quiet-browsing.md), accepted as [ADR-0030](../decisions/ADR-0030-attention-controls-and-quiet-browsing.md). The ADR controls where they differ.

## Prompt

When a person opens an entertainment or high-distraction website, should
Dunton offer wellbeing tools directly in the browser—similar to extensions
that block sites, impose time limits, or remove attention-capturing surfaces?

## Product call

Yes, but Dunton should frame the capability as **user-directed attention
control**, not as a diagnosis, parental-control system, or moral judgment about
entertainment.

Two concepts are worth exploring:

- **Attention Controls** — durable, Profile-local rules chosen by the person;
- **Quiet Mode** — a visible, time-bounded session that temporarily applies a
  chosen set of controls.

The strongest opportunity is not a bigger blacklist. It is a calm progression
from awareness to friction to a block, with the person choosing the rule and
retaining an understandable way out.

## The user job

The job is usually not “never let me visit this site.” It is one of these:

- help me notice that I am opening it automatically;
- let me use a useful part without falling into the feed;
- let me spend a chosen amount of time and then stop;
- keep it unavailable during a focus period;
- make an intentional exception without dismantling the rule; or
- show me where the time went without collecting a detailed browsing diary.

That suggests an intervention ladder rather than one binary blocker.

## Intervention ladder

### 1. Intentional pause

Before navigation, Dunton can show a quiet local hold page:

~~~text
You planned to keep YouTube to 15 minutes today.
8 minutes remain.

[Go back]  [Continue for 5 minutes]  [Allow today]
~~~

The message should be factual, brief, and non-shaming. It should identify the
rule, remaining allowance, and exact consequence of each action.

### 2. Surface-level boundaries

A person may want YouTube videos but not Shorts, or an Instagram profile but
not Reels. URL-level surface rules could pause or block known, stable routes
such as `/shorts` before navigation.

Removing recommendations, feeds, comments, trends, or autoplay inside a loaded
page is a different capability. It would require a Site Lens or equivalent
page adapter and must not be smuggled into a blocker MVP. The accepted Site
Lens contract is explicit and exact-page oriented; persistent ambient page
rewriting needs separate review.

### 3. Visit timer

A visible timer can begin only while the destination is foregrounded. At the
chosen limit, Dunton can return to the hold page or offer a small, explicit
extension. Multiple tabs must not multiply elapsed time.

### 4. Daily allowance

A person can choose a daily foreground-time budget for an origin or their own
named group. The allowance is a local aggregate, not a raw list of pages,
queries, titles, or referrers.

### 5. Scheduled block

Rules such as “weekdays, 09:00–17:00” are deterministic, understandable, and
useful without classifying page content. A rule can be strict for a Quiet Mode
session while remaining explicitly recoverable.

### 6. Focus session

Quiet Mode can apply a selected preset for a visible duration. Starting it
from a Project must say that the rule applies to the backing Profile and all of
its spaces; a Project is not a browser-data isolation boundary.

## Criteria worth supporting

Good first-party criteria are legible and local:

- an explicit origin list;
- a stable URL surface pattern;
- time of day and day of week;
- foreground duration;
- visit count, once its semantics are defined;
- a current Quiet Mode session; and
- a person-created category or group.

Criteria to avoid:

- inferred emotional state or “addiction”;
- hidden analysis of browsing history;
- Project names, page text, account identity, or private content;
- remote live classification of every URL;
- a model deciding whether a page is “productive”; and
- defaults that label entertainment as inherently bad.

## Platform examples

| Platform | Useful boundary | What Dunton should avoid |
| --- | --- | --- |
| YouTube | pause on home/Shorts, visit timer, daily allowance, direct-video exception | reading watch history or silently rewriting recommendations |
| Instagram | schedule, timer, optional Reels URL boundary | inferring whether a profile is personal or work-related |
| TikTok | block or pause the default feed during Quiet Mode | scoring individual videos |
| Facebook | schedule and visit timer | inspecting groups, messages, or account identity |
| X | pause home/explore, allow explicit status/profile links | classifying posts or political content |
| Amazon | optional spending/research session timer rather than an “entertainment” default | treating commerce as universally distracting |
| Google | normally no restriction; allow person-defined exceptions for specific surfaces | making search queries part of an attention log |

## Direct-resource exceptions

A tempting rule is “allow links opened from a Project.” That is too broad and
too implicit. A captured YouTube video or X post may be useful, but Project
membership must not silently bypass a Profile safety choice.

Safer options are:

- an explicit rule for one stable origin or URL surface;
- a one-time **Open for this task** action that names its duration; or
- an allowlist the person deliberately adds to the Attention Control.

The ordinary RoutePlan still chooses the browsing space and Profile. The
attention rule neither guesses identity nor reroutes around a block.

## Categories

Start with person-created groups such as **Social**, **Video**, or **Games**.
The name and membership remain visible and editable.

A later curated category catalogue is plausible only if it is:

- a signed, versioned local list;
- visible enough to explain why an origin matched;
- overridable by the person;
- evaluated without sending the visited URL to a classification service; and
- clearly separated from security, adult-content filtering, and child safety.

Parental control is a different product promise. A person can bypass Dunton by
using another browser, device, Profile, or uninstall path, so Attention
Controls must never claim enforcement they cannot provide.

## How AI can help

AI can help a person articulate, inspect, and revise their own intention. It
must not decide which browsing is good, productive, addictive, or permitted.

### Turn an intention into a rule draft

A person could say:

> Keep social media quiet on weekdays while I write, but let me open a direct
> link for ten minutes when I choose.

AI may draft a visible Attention Control containing:

- the proposed user-created group and candidate origins;
- weekdays and a specific time range;
- a pause or block intervention;
- a ten-minute bounded exception; and
- the Profile-wide scope and end behavior.

The person reviews every field. Browser Core saves and enforces only the
approved deterministic rule.

### Help choose the least intrusive intervention

AI can explain the difference between a pause, visit timer, daily allowance,
schedule, and strict Quiet Mode. It may recommend starting with the smallest
intervention that matches the stated goal, but the recommendation carries no
authority.

### Reflect on explicitly shared aggregates

When a person deliberately invokes analysis and previews the data being
shared, AI may interpret minimal local aggregates:

- “Your five-minute continuations usually become repeated extensions.”
- “This schedule is overridden most often on Friday evenings.”
- “You may want a direct-video exception instead of disabling the whole rule.”

The output is a suggestion, not a score or automatic rule change. No raw URL,
query, title, referrer, page content, account identity, Private activity, or
Protected Profile detail is available to the model by default.

### Prepare an intentional exception

From an explicit request such as “open the captured camera review for 15
minutes,” AI may propose a bounded exception before navigation. It cannot infer
that a Project link is work, inspect the destination to justify an exception,
or bypass a hold page on the person's behalf.

### Suggest group membership, never classify ambient browsing

AI may help organize a list the person supplies into proposed groups. It
cannot classify every visited URL through a cloud service or silently add a
new origin when the person encounters it.

### Keep the enforcement path deterministic

~~~text
person states an intention
  → AI drafts or explains a rule
  → person approves explicit fields
  → Browser Core stores and enforces the deterministic control
  → optional AI reflection uses only explicitly shared aggregates
~~~

No model call belongs on ordinary navigation, timer accounting, a hold page,
or an enforcement decision. If AI is unavailable, every approved Attention
Control continues to work.

## Privacy posture

Time budgets create sensitive history-like data even when no page text is
read. The product should therefore default to the smallest useful record:

- Profile-local rules;
- origin or user-defined group plus a time bucket;
- foreground duration and count only;
- no raw URLs, queries, titles, referrers, screenshots, or page content;
- no cloud sync in the first version;
- a separate opt-in for durable usage aggregates;
- clear reset, deletion, and export controls; and
- lock/redaction behavior inherited from Protected Profiles.

Private windows may evaluate the backing Profile's static rule but should not
write durable counters. Guest has no Profile and therefore no Profile-local
Attention Controls.

## Tone and interaction principles

- Say what the person chose, not what Dunton thinks is good for them.
- Prefer “pause,” “allowance,” and “Quiet Mode” over “detox” or “addiction.”
- Never use streak loss, shame, guilt, or manipulative countdowns.
- Show an end time whenever a temporary state is active.
- Keep overrides specific: once, five minutes, or today.
- Make a rule easy to inspect and edit outside the moment of friction.
- Treat usage charts as optional evidence, not a score.
- Label AI-generated interpretations as suggestions and show the exact inputs
  used to produce them.

## What popular tools validate

The market has two opposite but compatible product patterns:

1. **Destination control** — BlockSite, StayFocusd, StayFree, LeechBlock NG,
   Freedom, Cold Turkey, Limit, and Forest block or budget whole sites.
2. **Surface quieting** — Unhook and News Feed Eradicator remove the most
   attention-capturing parts while preserving useful destinations.

The detailed snapshot and evidence review are preserved in
[Browser attention controls and digital wellbeing](../research/2026-08-20-browser-attention-controls-and-digital-wellbeing.md).

## Recommended first cut

For the future Dunton Browser—not the current Chrome extension—explore:

- explicit origin lists;
- pause-before-opening;
- schedules;
- a foreground visit timer;
- a visible Quiet Mode with a fixed end;
- **Go back**, **Continue for 5 minutes**, and **Allow today**;
- optional, local aggregate allowances after the measurement contract exists;
- one experimental URL-level surface rule; and
- no ambient DOM modification.

The current extension should not gain broad page access or history permissions
for this idea.

## Open questions

1. Is the calmer default a dismissible pause, a timer, or no intervention
   until a person creates a rule?
2. Should **Allow today** consume the remaining allowance, suspend the rule, or
   be unavailable in strict Quiet Mode?
3. Does a timer end by closing, navigating back, or replacing the page with a
   local hold surface?
4. What foreground-time semantics remain correct across media playback,
   picture-in-picture, multiple windows, sleep, and crashes?
5. Can URL-surface rules remain reliable without becoming brittle platform
   adapters?
6. What minimum aggregate is useful without feeling like surveillance?
7. Do users prefer a few named presets or only rules they create themselves?

## Brainstorming conclusion

Dunton can improve wellbeing most credibly by helping a person keep a promise
they made to themselves. The browser's advantage is timely, local,
Profile-aware intervention before navigation—not an opaque judgment about the
content or the person.
