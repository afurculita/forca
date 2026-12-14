---
title: Dunton — Hacker News Discussion Lens
type: charter
app: dunton
feature: hacker-news-discussion-lens
delivery_status: planned
date: 2026-08-15
surface: platform
roadmap_phase: 3a
depends_on: [site-lens-foundation, wikipedia-reading-lens]
owns_adr: []
requires_adr: [ADR-0016]
tags: [charter, site-lenses, hacker-news, discussion, navigation, provenance]
---

# Hacker News Discussion Lens

## Outcome

A person can explicitly choose **Read with Dunton** on a public Hacker News
story or comment page and get a remarkably clearer discussion experience:
readable hierarchy, durable orientation, branch controls, and direct paths
back to the original comments and linked story.

## Why and constraints

Hacker News has a strong ecosystem of clients because the hard problem is not
only summarization: it is seeing a long nested discussion clearly. Dunton must
prove visual and navigational value before it offers any argument digest.

The Lens remains a local, temporary View. A comment tree is untrusted web
content; it is never ambient Project context or automatic model input.

## In scope

- Public Hacker News item/story/comment routes through the Site Lens
  foundation's explicit active-document policy path.
- A calm, high-density discussion reader with story/article context, clear
  nesting, top-level orientation, branch collapse/expand, parent context,
  comment permalinks, source anchors, keyboard navigation, and original-return.
- Reader density options in temporary View state and optionally explicit,
  Profile-local preferences.
- Explicit Project capture and selected-source Runs as separate later actions.

## Explicit non-goals

- Sign-in/account behavior, posting, voting, flagging, replying, moderation,
  saved-item access, background feed collection, or browser automation.
- AI argument maps, summaries, author scoring, ranking manipulation, or model
  calls outside an explicit selected-source Run.
- Persistent host access, arbitrary feed rewriting, invisible filtering, or
  a general client/reader marketplace.

## Acceptance criteria

- A user can always identify the current branch, return to its parent context,
  open the original comment/story, and leave the Lens cleanly.
- Every Lens-open page stays local unless the person explicitly captures or
  starts a normal Run.
- Branch controls and density do not alter the source page or create durable
  Project state by default.
- Fixtures cover deep nesting, deleted comments, long text, no linked article,
  source links, mobile/narrow layouts, and navigation teardown.
- The first release makes no claim-level synthesis; visual and navigational
  quality are independently useful.

## Verification and handoff

Run foundation and fixture/visual checks, then complete manual public-page
verification. The next Lens scope is later media/temporal work for YouTube,
not automatic expansion to authenticated or arbitrary sites.

## Contract links

- [Site Lens foundation](../site-lens-foundation/README.md)
- [Wikipedia Reading Lens](../wikipedia-reading-lens/README.md)
- [Site Lenses architecture](../../architecture/11-site-lenses.md)
