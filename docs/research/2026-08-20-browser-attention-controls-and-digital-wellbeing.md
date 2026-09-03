---
title: Browser Attention Controls and Digital Wellbeing
type: strategic-research-note
app: dunton
status: graduated-to-adr-0030
completed: 2026-08-20
tags: [research, browser, attention, wellbeing, blocking, privacy]
---

# Browser Attention Controls and Digital Wellbeing

## Executive call

There is a mature market for browser-based attention tools, but it does not
converge on one mechanism. The most adopted products combine some subset of
site blocking, schedules, allowances, strict sessions, usage feedback, and
selective removal of feeds or recommendations.

For Dunton, the evidence supports a local, user-authored **Attention Controls**
layer and a temporary **Quiet Mode**. It does not support default blocking of
“entertainment,” medical claims, or an opaque productivity classifier.

The highest-confidence first interventions are:

- a short, dismissible pause before a chosen destination;
- deterministic schedules;
- visible foreground-time limits; and
- escalating strictness selected by the person.

DOM-level feed removal is popular, especially on YouTube, but it crosses
Dunton's accepted Site Lens boundary and should remain a separately reviewed
later experiment.

This note is research and product input. It does **not** amend
[DUNTON.md](../DUNTON.md), accepted ADRs, the DPPS, delivery order, or an
implementation contract.

## Method and limits

This is a directional market snapshot completed on 2026-08-20. Chrome Web
Store installation bands are rounded, can change without notice, and do not
measure active use, retention, satisfaction, or cross-browser reach. Cold
Turkey's count comes from a third-party extension tracker because its primary
product spans desktop applications and browser extensions.

“Most popular” below means the largest visible Chrome installation bands among
well-known tools found in this review. It is not a universal ranking of every
wellbeing or parental-control product.

## Popular products

| Product | Visible Chrome installs | Primary pattern | Notable capability |
| --- | ---: | --- | --- |
| [BlockSite](https://chromewebstore.google.com/detail/blocksite-block-websites/eiimnmioipafcokbfikbljfdeojpcgbh) | 1,000,000+ | destination blocker | lists, schedules, daily limits, categories, redirects, password protection |
| [Unhook](https://chromewebstore.google.com/detail/unhook-remove-youtube-rec/khncfooichmfjbepaaaebmommgaepoid) | 1,000,000+ | surface quieting | hides YouTube recommendations, Shorts, comments, related videos, and autoplay surfaces |
| [Forest](https://chromewebstore.google.com/detail/forest-stay-focused-be-pr/kjacjjdnoddnpbbcjilcajfhhbdhkpgk) | 800,000+ | gamified focus | grows a virtual tree while chosen distracting sites remain unavailable |
| [StayFocusd](https://chromewebstore.google.com/detail/stayfocusd-%E2%80%93-website-bloc/laankejkbhbdhmipfmgcngdelahlfoji) | 700,000+ | allowance and strict block | daily budgets, schedules, strict mode, and blocking of selected page components |
| [News Feed Eradicator](https://chromewebstore.google.com/detail/news-feed-eradicator/fjcldmjmjhkklehbacihaiopjklihlgg) | 200,000+ | surface quieting | replaces major social feeds with a quotation while leaving other functions available |
| [StayFree](https://chromewebstore.google.com/detail/stayfree-website-blocker/elfaihghhjjoknimpccccmkioofjjfkf) | 200,000+ | usage insight and block | limits, analytics, schedules, and cross-device/app positioning |
| [Cold Turkey](https://getcoldturkey.com/) | about 200,000 | desktop-backed strict block | locks blocks across sites and applications; count from [Extension Auditor](https://extensionauditor.com/scan/cold-turkey-blocker-pganeibhckoanndahmnfggfoeofncnii) |
| [LeechBlock NG](https://chromewebstore.google.com/detail/leechblock-ng/blaaajhemilngeeffpbfkdjjoefldkok) | 100,000+ | configurable schedule and budget | multiple block sets, time periods, allowances, delays, and overrides |
| [BlockerX](https://chromewebstore.google.com/detail/porn-adult-blocker-block/jkkfeklkdokfnlfodkdafododleokdoa) | 100,000+ | explicit-content/accountability block | adult-content filtering and accountability; adjacent market, not a direct Dunton model |
| [Limit](https://chromewebstore.google.com/detail/limit-set-limits-for-dist/blcdfhbibkkjpfdddnmnmhfgjlicebba) | 60,000+ | simple daily allowance | minutes-per-day limits for selected sites |
| [Freedom](https://chromewebstore.google.com/detail/freedom-website-blocker-f/abdkjmofmjelgafcdffaimhgdgpagmop) | 50,000+ | cross-device focus sessions | scheduled sessions and synchronized blocks across devices and applications |

### What adoption appears to validate

BlockSite and Unhook both exceed one million visible installs while taking
opposite approaches. BlockSite controls entry to a destination; Unhook
preserves YouTube but removes attention-capturing surfaces. This is evidence
that “block the place” and “quiet the place” solve different, legitimate jobs.

The next cluster—Forest, StayFocusd, StayFree, Cold Turkey, LeechBlock, and
Limit—shows recurring demand for:

- schedules;
- daily or per-session allowances;
- progressively stricter enforcement;
- a temporary focus session;
- understandable exceptions; and
- some feedback about use.

Gamification and cross-device enforcement are differentiators, not necessary
parts of the core job.

## Intervention taxonomy

| Intervention | User promise | Benefit | Main risk |
| --- | --- | --- | --- |
| Hard block | “Do not let me enter during this period.” | strong boundary, simple mental model | frustration, bypass, false security |
| Schedule | “Keep this unavailable at known times.” | deterministic and low-maintenance | time-zone and exception complexity |
| Allowance | “Let me use this for N minutes.” | supports moderation rather than abstinence | requires sensitive usage measurement |
| Intentional pause | “Make me reconsider an automatic opening.” | low coercion, minimal data | too easy to habituate or dismiss |
| Surface quieting | “Keep the useful tool, remove the feed.” | preserves direct use | brittle DOM access and permission expansion |
| Focus session | “Apply my chosen boundary until a visible end.” | bounded and contextual | “strict” promises are hard to enforce completely |
| Usage insight | “Show me enough evidence to adjust my choices.” | supports reflection | can become surveillance or shame |
| Gamification/accountability | “Add stakes or social commitment.” | motivating for some people | manipulative tone, privacy, dependency |
| Category filtering | “Apply one rule to a maintained class.” | reduces setup work | opaque errors, remote URL disclosure, parental-control expectations |

## What intervention research says

### Friction can work, but the choice architecture matters

A six-week field experiment of the one sec app found that adding a brief
friction intervention reduced actual openings of selected apps by 57%. The
authors report that the option to dismiss the opening had the strongest
effect; the delay added a secondary effect, while a deliberation message by
itself was ineffective.

Source: [Mindless smartphone use: The role of friction and deliberation in
limiting habitual app use](https://pmc.ncbi.nlm.nih.gov/articles/PMC9974409/).

**Dunton implication:** a pause should offer a real alternative such as **Go
back**, not merely show a motivational sentence or force a theatrical wait.

### Self-defined reminders can reduce use without proving broad wellbeing gains

A randomized controlled trial of the Wellspent app reported that self-defined,
full-screen reminders reduced use of participants' most problematic app by
about 29 minutes per day. The intervention did not significantly improve every
broader wellbeing outcome.

Source: [Wellspent randomized controlled trial](https://pubmed.ncbi.nlm.nih.gov/41950504/).

**Dunton implication:** make the person define the target and rule, measure
behavioral outcomes separately from subjective wellbeing, and avoid claiming
that less time automatically produces better mental health.

### Simple strategies have mixed effects

Research comparing screen-time reduction strategies found immediate effects
for grayscale and more gradual effects for time goals, without immediate
improvements across wellbeing and academic measures. A separate seven-day
restriction trial also reported mixed outcomes.

Sources: [Digital strategies for screen time
reduction](https://pubmed.ncbi.nlm.nih.gov/36577008/) and [seven-day smartphone
restriction trial](https://pubmed.ncbi.nlm.nih.gov/34938826/).

**Dunton implication:** provide tools and honest feedback, not a universal
promise. Evaluate each mechanism and its side effects.

## Privacy findings

Browser extensions often need broad access to implement their value. Store
disclosures in this snapshot illustrate the trade:

- BlockSite declares handling web history;
- StayFocusd declares web history, user activity, and website content;
- StayFree declares several data categories including web history, activity,
  and website content;
- LeechBlock NG and News Feed Eradicator declare no data collection in their
  store privacy sections.

These are developer disclosures, not an independent audit. They still show a
meaningful Dunton opportunity: a first-party browser can implement navigation
gates and foreground counters locally without giving a third-party extension
standing access to browsing behavior.

That advantage disappears if Dunton stores raw URLs, queries, titles,
referrers, or page content. Time budgets should be treated as sensitive
history-like data even when aggregated.

## Category blockers are a separate promise

BlockSite and products in the parental-control or explicit-content category
show demand for maintained category lists. They also create expectations that
a browser-only attention feature cannot reliably satisfy:

- coverage of newly created domains;
- resistance to uninstalling or using another browser/device;
- administrator or guardian authority;
- content-level classification within mixed-use platforms; and
- high-stakes blocking accuracy.

Dunton should begin with user-created groups. A curated catalogue can be
explored later as a visible, signed, locally evaluated list. Child safety,
adult-content filtering, enterprise policy, and accountability should remain
separate product and threat-model discussions.

## Fit with Dunton

The durable policy belongs to a Profile because a Profile is the identity and
browser-data boundary. Named browsing spaces organize work but do not isolate
browser data. Project membership cannot silently bypass or redefine a
Profile-wide attention rule.

The correct browser sequence is:

~~~text
destination
  → Stage 0 navigation-hazard checks
  → Browser Core resolves one RoutePlan and Profile/context
  → Profile-local Attention Gate
  → navigate unchanged or show a local hold page
~~~

The gate may allow, pause, or block the already-resolved destination. It must
not change the RoutePlan, select an identity, divert to Guest, inspect page
content, or capture activity into a Project.

Guest has no Profile policy. Private may evaluate the backing Profile's static
policy but must not persist usage counters. A Protected Profile's rule details
and aggregates inherit its lock/redaction posture.

## Role of AI

AI can make attention tools easier to configure and understand, but it should
not decide whether a destination or person is “productive.” The useful split
is proposal versus authority:

| AI may propose or explain | Browser Core must decide or enforce |
| --- | --- |
| a rule draft from a person-stated intention | exact stored target, condition, intervention, and exception |
| the difference between pause, timer, allowance, schedule, and Quiet Mode | RoutePlan, context, Profile scope, safety, timing, and hold behavior |
| a small experiment and expected trade-off | whether and when an approved deterministic rule matches |
| an interpretation of explicitly shared aggregate data | collection, retention, deletion, locking, and access to the aggregate |
| candidate membership for a user-supplied group | final group membership and future matches |
| a bounded exception requested before navigation | whether the approved exception is valid and unexpired |

A useful analysis flow would be:

~~~text
person selects an aggregate summary
  → Dunton previews the exact fields and egress
  → bounded model invocation produces a reflection
  → person accepts, edits, or discards a proposed rule change
  → Browser Core validates any approved deterministic rule
~~~

This keeps AI away from ordinary navigation and enforcement. It also prevents
model unavailability, nondeterminism, or prompt injection from disabling or
relaxing a control.

### High-value AI jobs

- Translate natural language into a complete, editable rule draft.
- Explain Profile-wide scope across named spaces before confirmation.
- Recommend the least intrusive mechanism that matches the stated goal.
- Find repeated override patterns in minimal aggregates the person explicitly
  selects.
- Suggest a time-bounded experiment and later compare its behavioral result.
- Draft a direct-resource exception from an explicit request without treating
  Project membership as proof of productive intent.
- Help organize a supplied origin list into user-defined groups.

### AI anti-patterns

- inferring addiction, emotion, intent, or mental-health state;
- generating a productivity or virtue score;
- silently changing, suspending, or adding a rule;
- reading raw history, page content, queries, messages, or account identity;
- cloud-classifying each visited URL;
- making an enforcement decision from a model classification;
- invoking a model from the hold page to persuade the person; or
- using Project context to grant an automatic exception.

The product claim should therefore be **AI helps you express and review your
own boundaries**, not **AI knows what is good for you**.

## Recommended product direction

Explore a future Dunton Browser capability with:

1. person-created origin groups;
2. deterministic schedules;
3. a calm pre-navigation pause;
4. a foreground visit timer;
5. a visible, time-bounded Quiet Mode;
6. specific overrides such as once, five minutes, or today;
7. optional Profile-local aggregate allowances after a measurement contract;
8. no cloud sync or remote URL classification in the first version; and
9. no current-extension permission expansion.

An AI rule-drafting assistant can be researched alongside this direction, but
it remains optional and outside the navigation and enforcement path. Aggregate
reflection follows only after the usage contract, explicit invocation, input
preview, and applicable egress review exist.

Treat DOM-level surface removal as a later Site Lens exploration. A URL-level
rule for a stable route such as a Shorts surface can be tested earlier because
it does not require reading or rewriting the loaded page.

## Research agenda

- Compare no intervention, factual pause, five-minute allowance, and scheduled
  block for chosen origins.
- Measure successful intentional exits, immediate override rate, repeated
  override habituation, rule deletion, and task abandonment.
- Interview separately for entertainment, social connection, news, shopping,
  and research; “distraction” is contextual.
- Test whether people understand that a Profile-wide rule applies across named
  spaces.
- Test timer semantics for video playback, picture-in-picture, background
  audio, multiple tabs, sleep, and browser crashes.
- Determine the smallest aggregate that users find helpful and non-invasive.
- Evaluate URL-surface rules against platform change before committing to
  maintained adapters.

## Conclusion

Popular tools and intervention research support giving people timely,
graduated control over destinations they choose. Dunton's meaningful advantage
would be a legible Profile-local policy enforced by Browser Core with minimal
data—not a more judgmental blacklist or an ambient view of everything a person
does online.
