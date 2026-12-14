---
surface: platform
status: proposed-strategy
date: 2026-09-11
---

# Aside market and brand strategy

## Decision frame

This note recommends how Dunton can enter the market with a solo, revenue-funded founder. Those constraints are confirmed. The beachhead, prices, and experiments are proposals, not accepted decisions or market facts.

Dunton should retain the full product destination in [DUNTON.md](../DUNTON.md): a project-native browser and extension with portable Projects, knowledge, memory, resources, bounded Runs, explicit identity boundaries, and replaceable providers. Full feature parity with Aside is not a launch gate. Much of Dunton Browser and its agent system remains specified rather than shipped, so marketing must describe only behavior available in the tested build.

## Strategic recommendation

Lead with **technical founders carrying at least three concurrent projects**. They switch among coding, research, decisions, operations, and small personal work; many also work inside a small team. Dunton must first be valuable to one person managing projects of different sizes. A code repository, formal task plan, or teammate must not be required.

The proposed category is **a browser built around your projects**. The lead promise is:

> **Pick up any project. Keep moving.**

“Open” must be concrete: a local, inspectable Project; documented formats and boundaries; replaceable providers; and the ability to export work. It must not imply that every Dunton component is already published or that open source guarantees safety.

The core job is continuity across many projects: create or capture one with little ceremony; group its pages, files, notes, decisions, and AI work; see what deserves attention; switch away and restore the working set; search it later; then archive, reopen, or export it. After a weekend, the founder should know where a project stands and what to do next without reconstructing it from tabs, chat history, local folders, and notes. Agent capability supports this outcome; it is not the category.

This supersedes this note's earlier studio-first proposal in response to the latest founder steering. It also narrows the 2026-08-20 research recommendation of a research-heavy small team and its €10–15 Pro / €20–35 seat hypotheses. That prior work remains provenance, while this note proposes a founder-first validation sequence. This is proposed direction, not an accepted ADR.

## Why this beachhead

The founder is the first design partner because the problem is present daily. Five real Projects can expose whether Dunton reduces reconstruction and upkeep. Dogfooding improves the product but cannot establish outside demand or willingness to pay. Next, test comparable founders outside the founder's immediate colleagues.

The rhythm is **build for yourself, validate with peers, expand with your team**. Team handoff is earned when users ask to share a Project or review packet. It should not force browser migration, multiplayer, or a paid workspace for every Project.

Other plausible segments are weaker first targets:

| Segment | Pain | Ability to test | First-market weakness |
| --- | --- | --- | --- |
| Technical founders with 3+ projects | Strong mixed-work continuity | Immediate dogfood, then peer test | Recommended; outside willingness to pay unknown |
| Coding-only users | Strong repository context | Fast | Crowded coding-agent market; too narrow for Dunton's model |
| Research-heavy knowledge workers | Strong source continuity | Fast | Useful adjacent segment; uneven project and payment patterns |
| Small cross-functional teams | Strong continuity and handoff | Medium | Expansion path; authentication and coordination can arrive early |

This is still a hypothesis. Existing Chrome, Slack, Notion, Google Docs, AI chats, and local folders may be “good enough.” Re-entry pain does not establish willingness to pay. The experiment must compare Dunton with each founder's actual baseline, not merely with Aside.

## Competitive truth

Aside's [homepage](https://aside.com/) presents it as “The most intelligent AI assistant, but it’s a browser,” and promises an agent that works across logged-in accounts. It already offers Projects, project memory, local files, BYOK and subscriptions, local models, approvals, recurring agents, CLI/MCP, and enterprise capabilities; see the [verified capability inventory](2026-09-11-aside-verification-addendum.md). Dunton cannot differentiate by listing those nouns.

Aside's public funnel moves from frustration to demonstrated capability and trust, then download. Its [technical post](https://aside.com/blog/how-we-built-the-sota-browser-agent-that-outperforms-fable) reports a vendor-run browser-agent benchmark and says the browser will not be open-sourced. The result was not independently replicated here. Dunton should not answer with an unsupported superlative.

Aside's [pricing](https://aside.com/pricing) publicly lists Free with 500 credits and three routines, Pro at $20 per month, and Max at $200. Per-workflow credit cost is unclear from the reviewed material. Its [YC profile](https://www.ycombinator.com/companies/aside) lists a team of five and three founders. Its budget is unknown; the founders' prior company history is not Aside revenue.

Role pages for [developers](https://aside.com/blog/developers), [researchers](https://aside.com/blog/researchers), and [operations](https://aside.com/blog/operations) show outputs and use cases but no strong longitudinal customer evidence reviewed here. Dunton can publish consented outcomes over weeks. This does not show that Aside lacks retention, safety, or success.

Aside's homepage privacy language is broader than the data flows described in its [privacy policy](https://aside.com/policy/privacy), including hosted-model egress. Dunton's opportunity is to state exact boundaries at each action: what stays local, what is sent to a chosen provider, and what a teammate receives. This should be a factual product behavior, not an accusation.

The broad substitutes matter more than a feature duel. Gemini in Chrome uses open tabs ([Chrome Help](https://support.google.com/chrome/answer/16283624)); Claude has project knowledge ([Claude Projects](https://support.anthropic.com/en/articles/9517075-what-are-projects)); OpenWork runs agents on local folders ([repository](https://github.com/different-ai/openwork)); and Obsidian provides local vaults ([pricing](https://obsidian.md/pricing)). Dunton must beat the existing bundle.

## Brand and campaign direction

The brand should make moving among long-lived and lightweight work feel welcoming rather than administrative. Give each Project a colorful, stable identity so people recognize where they are and what they are resuming. Emphasize self-efficacy: calm focus, visible momentum, and the joy of finding the thread again. Keep sources, decisions, permissions, errors, and later handoffs precise. Avoid black-box agent imagery, glowing mystery, technical diagrams as hero art, and claims such as “autonomous,” “most intelligent,” “all your context,” or automatic global recollection. This applies the bright personality and calm working surface in [BRAND.md](../BRAND.md); it does not change that canon.

A future campaign concept, once its behavior exists, is:

**Hero:** Pick up any project. Keep moving.

**Subhead:** Dunton keeps each project's pages, files, decisions, and AI work together, so you can return knowing where you are and what comes next.

**CTA:** Open a Project

Until that complete claim is demonstrable, the CTA should be **Join the founder pilot** or **Take part in the research**, only when such a program is available. Do not claim shared review, local search, AI synthesis, identity isolation, or export until the tested build performs it.

The proposed demo follows a founder switching among a product launch, a research decision, and a small personal task. On Monday, the founder reopens the launch and can see its relevant files, sources, status, and next action. Later, the founder exports or invites a teammate, asks an agent to prepare a draft, and replaces the provider without losing canonical Project state. Each recorded step must be real in the current build or visibly labelled as a prototype. Project context and login identity must remain distinct: a Project groups work; a Profile supplies an identity boundary.

## Open-source and commercial posture

Recommendation: open the browser/local client and the Project specification, protocol, and validators; sell managed project automation, execution capacity, and independent hosted backup, sync, sharing, review, and team operations. The [pricing comparison](2026-09-11-aside-openwork-pricing-lessons.md) widens the earlier storage-focused offer: users may pay for useful work and governed capabilities as well as hosting. Do not build that entire service surface before a paid workflow is validated.

Helium is already the accepted upstream under [ADR-0027](../decisions/ADR-0027-use-helium-as-dunton-browser-upstream.md). Its [core](https://github.com/imputnet/helium) and [macOS packaging](https://github.com/imputnet/helium-macos) carry obligations that must be traced per component and release. GPL-covered derivative distribution requires corresponding source; the [GNU GPL FAQ](https://www.gnu.org/licenses/gpl-faq.en.html#MereAggregation) also shows why aggregation and derivative boundaries require specific analysis. Mixed dependencies need an exact licensing review before release. Dunton cannot relicense others' GPL code, infer “v3 only” versus “or later” from a generic example, or assume IPC automatically creates a separate work. No repository publication or license choice is made by this note.

Open source permits commercial forks. Defensibility must come from trustworthy continuity, Project history, distribution, signed builds, and chosen services. Protect trademarks, signing keys, service credentials, and operational secrets; never treat user data as moat. Do not assume unpaid maintainers or automatic security.

Distinct precedents include [Brave](https://github.com/brave/brave-browser), an open browser with service revenue, and [Bitwarden Teams](https://bitwarden.com/products/business/), paid collaboration around an open product. Obsidian sells adjacent sync and publishing but is not an open-source precedent. These are business shapes, not license equivalents.

## One 90-day commercial experiment

Begin with a useful free open-source local core, including local Projects, export, and the shipped privacy and security behavior. Do not paywall local Project count. The first recurring offer to test is **€15 per month per individual**, with €20 as an alternative price experiment, for a delivered benefit such as managed recurring Project checks, background work with a defined budget, or backup/recovery/sync. These are alternative tests, not a promise to bundle every feature. Use the customer's own AI provider by default and disclose model charges separately. A paid product plan and model billing are separate choices; never imply unlimited compute from unlimited saved routines. See the [pricing lessons](2026-09-11-aside-openwork-pricing-lessons.md).

If recurring functionality is not yet delivered, the only paid offer should instead be an optional **€75 six-week founder concierge prototype pilot**. Label it as a service, not SaaS. Run one offer at a time so payment evidence has a clear meaning.

Across the 90-day window:

1. Use Dunton for five real founder Projects spanning large and small work. Measure the actual baseline time to reconstruct status and next action, manual maintenance, and whether each Project advances weekly.
2. Recruit ten comparable founders outside the immediate team. At least five must activate two real Projects and return to one after 72 hours.
3. Test whether a returning user can identify relevant evidence, current state, and one clear next action within two minutes, compared with baseline.
4. Require external use to repeat weekly for four weeks. A one-time successful setup is insufficient.
5. Require at least three outside founders to pay for the benefit actually delivered. Dogfooding success does not count toward this payment gate.
6. Test team expansion only after users independently ask to share, invite, or review. **€79 per team per month for up to five people** remains a later hypothesis, not the initial offer.

At €15, 20 paid individuals equal €300 monthly recurring revenue, 100 equal €1,500, and 500 equal €7,500 gross revenue, not founder income. VAT treatment, taxes, payment fees, infrastructure, inference, support, founder time, and open-source release obligations must be accounted for. The low contract value requires nearly self-serve use. Cap the €75 offer at five pilots with two founder-hours of setup/support per participant in total; additional observation is a research expense, not an ongoing service promise. At 500 users, even 15 minutes of support per user per week would consume 125 hours weekly. Scalable support must be measured in minutes per user per month.

If 20 qualified peer trials yield fewer than three paying founders, rethink the paid benefit before expanding toward parity. This does not invalidate the long-term product or prove the free tool has no value. Also redesign if users cannot retrieve evidence and a next action, use Dunton only as bookmarks, spend too much time maintaining Projects, or value depends on promised agents or collaboration that do not exist.

Distribution should be founder-led and narrow: honest development logs showing real projects interrupted and resumed; concrete demos in targeted founder and builder communities; executable or sample Project packs; and later voluntary referrals through portable artifacts. A public repository should include a useful sample Project and one-command import when real. GitHub stars, broad traffic, and download totals are not success metrics. The main internal metric is real founder Projects advanced through successful weekly re-entry; the external metrics are four-week repeat use and paid conversion.

## Risks and falsifiers

- **Administration exceeds continuity value.** Project upkeep becomes another task manager. Falsifier: creating and maintaining Projects costs as much time as re-entry saves.
- **Existing tools are sufficient.** Founders resume effectively from browser history, notes, chats, and folders. Falsifier: Dunton does not materially improve the observed baseline.
- **Team expansion forces platform work.** Authentication, network sync, or access control arrives before independent users request collaboration. Response: preserve individual value and portable asynchronous handoff; do not begin an enterprise platform.
- **Competitors copy the presentation.** A re-entry brief is easy to imitate. Response: build proof, durable open Project history, reliable reconstruction, and distribution; do not call the feature a moat.
- **The full browser overwhelms a solo founder.** Chromium security, packaging, updates, and support can consume the company. Falsifier: the extension and portable packet cannot validate demand without browser completion.
- **Open-source operations exceed capacity.** Release obligations, issue load, and supply-chain work outpace revenue. Response: publish deliberately after exact license review and maintain a bounded supported surface.

The near-term decision is therefore small: prove first that the founder can keep five varied Projects resumable with little ceremony, then that comparable founders repeat the behavior and pay for a delivered continuity benefit. Team handoff is the next earned expansion. Everything broader remains destination, not launch condition.
