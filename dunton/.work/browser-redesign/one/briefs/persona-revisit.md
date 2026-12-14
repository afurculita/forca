# Revisit Persona (RFC-0009): what should it separate?

The founder wants this feature questioned before it is named. You work blind; other consultants answer the same
question separately.

## Context

Repo: `~/Developer/dunton`. In Dunton:

- A **Profile** isolates everything: its own cookies, saved passwords, history, bookmarks, extensions, settings.
- A **space** organises windows inside one Profile.
- A **Persona** (RFC-0009, accepted, not scheduled) is a second set of site sign-ins inside one Profile: its own
  cookies and site storage, so two Google accounts can be open side by side. History, bookmarks, saved passwords,
  extensions and settings stay shared with the Profile.

Read (by grep or offset; never whole when long):

- `docs/GLOSSARY.md` § Persona and § Cast.
- The RFC numbered 0009 in `docs/rfcs/` (its decision, rationale and boundaries).
- `.work/browser-redesign/one/review/naming/RESULT.md`: cold tests. 8 of 8 blind readers who saw
  "Open as Work" / "Open as Personal" with the words Account or Persona expected Work to keep its own passwords
  and history. They read Work and Personal as two separate people, like Chrome's profile switcher.

## Question

What should this feature separate, so that what a person expects from "Open as Work" is what they get, without
it becoming a second Profile or a second way to do what a Profile already does?

Consider at least:

- **A.** Keep it as RFC-0009 says (sign-ins only), and name it so nobody expects more.
- **B.** Also separate history (and with it recently closed tabs and downloads).
- **C.** Also separate saved passwords.
- **D.** Drop it; make Profiles fast to create and switch instead.
- **E.** Anything better you see.

For each: what the person gains; what it costs (build, Heft, confusion with Profile and space); the privacy
truth (what an employer, a site, or someone at the screen can still see); the precedent (Firefox Containers,
Chrome profiles, Edge workspaces, Safari profiles, Arc spaces and profiles); and what it does to the
Profile-safety rules in the RFC.

## Output (at most 60 lines)

Your recommendation first, in two sentences. Then the options, briefly. Then the name that fits your
recommendation (one or two everyday words, shown in "Open as …" and in a Settings list), and the one
sentence the creating screen must say. No files written, no git.
