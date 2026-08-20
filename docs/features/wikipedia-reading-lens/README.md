---
title: Dunton — Wikipedia Reading Lens
type: charter
app: dunton
feature: wikipedia-reading-lens
delivery_status: planned
date: 2026-08-15
surface: platform
roadmap_phase: 3a
depends_on: [site-lens-foundation]
owns_adr: []
requires_adr: [ADR-0016]
tags: [charter, site-lenses, wikipedia, reader, accessibility, provenance]
---

# Wikipedia Reading Lens

## Outcome

A person can explicitly choose **Read with Dunton** on a supported public
Wikipedia article and receive a calm, beautiful, source-anchored reading view.
They can always return to the original article, follow an anchor back to its
source section or citation, and separately choose whether to capture it into a
Project.

## In scope

- Public, non-authenticated mainspace article routes on supported
  `*.wikipedia.org` origins.
- A reversible local reader: readable typography and density, focused article
  hierarchy, clear table of contents/progress, infobox and citation navigation,
  media treatment, and source anchors.
- Explicit access through the Site Lens foundation's `browser.read_visible`
  receipt and route policy.
- Local **Return to original**, navigation/close teardown, and accessible
  keyboard/narrow-viewport behavior.
- Existing explicit capture as a separate action; captured Resources retain
  normal provenance and untrusted-web-content handling.

## Explicit non-goals

- Automatic activation, redirects, persistent all-Wikipedia permission, or a
  replacement for Wikipedia editing/history/community surfaces.
- Talk, User, Special, edit, history, login, preference, upload, or
  query-driven administrative routes.
- AI Q&A, model-generated timelines, cloud egress, language comparison that
  fetches new content, advertising, tracking, or account actions.
- Reproducing Wikiwand's branding, implementation, or business model.

## Acceptance criteria

- The Lens opens only after an explicit action on an allowed article route.
- Opening it causes no Resource capture, Project write, model request, network
  request, or retained page data.
- Article hierarchy, source anchors, and the original-return path remain
  usable with keyboard and narrow layouts.
- Unsupported/sensitive routes fail closed and leave no injected treatment.
- Fixtures cover representative article structures, language variants, missing
  infoboxes, deep contents, citations, and navigation teardown.

## Verification and handoff

Run foundation coverage plus manual Chrome testing on public articles. Measure
reader activation, return-to-original use, anchor resolution, and visual
regression failures using opt-in/minimal product diagnostics only. Do not use
those measurements as browsing telemetry or page-content collection.

## Contract links

- [Site Lens foundation](../site-lens-foundation/README.md)
- [Site Lenses architecture](../../architecture/11-site-lenses.md)
- [Chrome MVP](../../product/08-dunton-for-chrome-mvp.md)
