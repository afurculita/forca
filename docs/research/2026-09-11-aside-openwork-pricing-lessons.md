---
surface: platform
status: proposed-strategy
date: 2026-09-11
---

# Aside and OpenWork pricing lessons

This note refines the [founder-first strategy](2026-09-11-aside-market-and-brand-strategy.md). Prices and entitlements are current public offers checked on September 11, 2026; Dunton packaging remains a proposal. No checkout, subscription, license, or public pricing was changed.

## What the competitors monetize

[Aside pricing](https://aside.com/pricing) combines included usage with product entitlements: paid research and automation capabilities, followed by a larger usage tier and organizational controls. Its Free offer already includes memory, credentials, and bring-your-own-subscription support. The annual selector advertises a 20% discount; checkout totals were not verified.

The [subscription guide](https://docs.aside.com/help/subscription) separates Aside credits from external subscriptions/API-key billing. Its Max allowance says 30× Free usage while the pricing page says 40×. Preserve the discrepancy until billing resolves it. [Ultrabrowse documentation](https://docs.aside.com/help/ultrabrowse) shows a Free-to-Pro upgrade gate. BYO inference should not be assumed to unlock every paid product entitlement.

[OpenWork pricing](https://openwork.studio/pricing) offers Free for up to five users, Team at $10/seat/month, and Enterprise at $40/user/month. Enterprise has the same advertised price for cloud and self-hosted use. It monetizes governance and professional capabilities, not only infrastructure. This supersedes the earlier research description of Enterprise as custom-priced.

OpenWork's [homepage](https://openwork.studio/) says the first five seats are free and later seats cost $10; its pricing card is less explicit about that billing boundary. The homepage also retains a custom-enterprise description. Prefer the dedicated pricing page for the current advertised Enterprise rate, but verify actual billed seats before a cost estimate. [Subscription terms](https://openwork.studio/terms/subscription) permit annual orders without publishing an annual tariff. No managed-model token rates or included inference allowance were established.

## Advertised tier snapshot from the conversation

Monthly USD prices, recorded September 11. [Aside pricing](https://aside.com/pricing):

| Tier | Price | Included offer |
| --- | --- | --- |
| Free | $0 | BYO subscription; 500 monthly credits; 3 routines; password manager; personalized memory. |
| Pro | $20/month | 3× Free usage; Ultrabrowse; unlimited routines; remote channels; cloud handoff. |
| Max | $200/month | Pro features; advertised 40× Free usage; early access. |
| Enterprise | Contact sales | Programmatic runs, administration, shared profiles/vault access, company logins, rollout support. |

[OpenWork pricing](https://openwork.studio/pricing):

| Tier | Price | Included offer |
| --- | --- | --- |
| Free | $0, up to 5 users | MIT desktop app; self-hosted platform/control plane; BYO keys; three desktop OSs; community support; excludes Enterprise features. |
| Team | $10/seat/month, up to 100 users | Marketplace, centralized model-key distribution, standard support. |
| Enterprise | $40/user/month | SSO/SAML/SCIM, analytics, desktop policies/version controls, white-labeling, web access, spend visibility, private inference, SLA support. |

OpenWork advertises volume pricing above 100 users and excludes taxes. Preserve the first-five-seat ambiguity and annual/inference unknowns above when estimating costs. These are saved historical observations, not a fresh checkout verification.

## Implications for Dunton

The previous emphasis on selling sync and backup was too narrow. A founder with many projects may pay more readily for a useful recurring outcome: checked sources, a refreshed project brief, a monitored dependency, or completed background work ready to review. Test that willingness; competitors' prices do not establish Dunton demand.

The proposed sequence is:

- **Free local core:** useful Projects of any size, capture, local organization, restoration, export, and shipped privacy/security. Allow customers to use their own supported models. A Project should never feel like a purchased slot.
- **Individual Pro:** test €15–20/month for one delivered managed-automation or continuity benefit. Define included execution, storage, concurrency, and provider costs where applicable. Avoid bundling an unbuilt suite into the first offer.
- **Team later:** charge for requested shared review, managed connections, administration, billing, and service guarantees. Validate the existing €79/up-to-five hypothesis only after collaboration demand appears; do not copy OpenWork's seat allowance mechanically.
- **Heavy usage later:** add explicit top-ups or a higher allowance after real cost and usage data justify it. A $200 competitor tier does not establish that Dunton needs one at launch.

Keep subscription access, inference billing, and hosted execution/storage costs distinct. Unlimited routine definitions must not imply unlimited paid execution. BYO keys reduce supplied-inference costs but do not eliminate orchestration, hosting, support, or subscription-integration costs.

Open source does not require free commercial services. However, OpenWork's enterprise licensing is not a template that automatically applies to Dunton's GPL-covered browser. Preserve the upstream and dependency review in ADR-0027. For a fully open local client, managed services and reliable operation are a clearer initial revenue boundary than artificial restrictions on local Project use.

The experiment should compare paid managed project work with paid sync/recovery, one offer at a time, while measuring repeat use, payment, delivery cost, and support time. Sell whichever delivered outcome earns payment; do not select the business model merely because it resembles a competitor's tier table.
