# Naming round, 2026-10-28: Persona and the reading view

Six blind namers (3 Fable, 3 Astra, different lenses), then four blind cold readers (2 Fable, 2 Astra:
a 34-year-old Chrome-only nurse, a 52-year-old Firefox/Edge shop owner, a 68-year-old Chrome user, a blind
screen-reader user) who saw only screen text, no definitions. Files: `fable-*.md`, `astra-{1,2,3}.md`,
`cold-*.md`, `cold-astra-{1,2}.md`. Brief: `../../briefs/naming.md`, `../../briefs/naming-cold.md`.

## Namers' picks

| | Fable | Astra |
| --- | --- | --- |
| Persona | Sign-in · Account · Login | Sign-ins · Sign-in · Sign-in set |
| Reading view | Reader · Reader · Reader mode | Reading mode ×3 |

## Cold readers (4)

| Persona | Fastest | Surprised passwords/history are shared | Expected more privacy |
| --- | --- | --- | --- |
| Account | 4/4 | 4/4 | 0/4 |
| Sign-in | 0/4 | 1/4 | 0/4 |
| Login | 0/4 | 1/4 | 0/4 |
| Sign-in set | 0/4 (slowest) | 3/4 | 0/4 |

| Reading view | Fastest | Expects read-aloud | Expects whole browser |
| --- | --- | --- | --- |
| Reader mode | 2/4 | 0/4 | 0/4 |
| Reader | 1/4 | 2/4 | 0/4 |
| Reading mode | 1/4 | 1/4 unsure | 2/4 yes or unsure |

## Persona itself (founder asked; separate test, same four reader personas)

| Name | Stopped to think | Surprised passwords/history are shared | Expected more privacy |
| --- | --- | --- | --- |
| Persona | 4/4 ("a theatre or marketing word") | 4/4 ("would feel like a trick") | 0/4 |

Files: `persona-*.md`. Brief: `../../briefs/naming-cold-persona.md`.

## Feature revisit (founder: "Revisit the feature")

Three blind consultants (`revisit-{fable,opus,astra}.md`). Fable and Opus: keep RFC-0009 (sign-ins only), call it
**Sign-in**, and send life-area names (Work, Personal, Home, Family, …) to a Profile with one line on the
creating screen. Both found the first cold test biased: its examples, Work and Personal, name people, and a
separate person is what a Profile is for; RFC-0009's own examples are Admin · Customer A · Viewer.

Opus's falsifier: re-run the cold test with job labels; if readers still expect separate history, drop the
feature for fast Profiles. Result (same four reader personas, `jobs-*.md`, brief `naming-cold-jobs.md`):

| With Admin / Client A | Stopped to think | Surprised passwords/history shared | Expected more privacy |
| --- | --- | --- | --- |
| Sign-in | 0/4 | 1/4 | 0/4 |
| Persona | 4/4 | 3/4 | 3/4 ("a disguise", "hiding who you are") |

The falsifier did not fire: with honest examples, Sign-in reads right for 3 of 4 at first sight.

## Decisions

- Reading view: **Reader mode** (founder, 2026-10-28).
- Persona: **Sign-in**, with creation split (founder, 2026-10-28). Creating asks one question: *Keep work and
  personal separate* makes a Profile; *Use another account on a website* makes a Sign-in. The feature's
  boundary stays RFC-0009's (sign-ins only). Recorded in RFC-0009 (amendment) and GLOSSARY § Persona.

## What it means

- **Account** is understood instantly but misleads every reader: they expect its own passwords and data,
  as Chrome's account switch gives. **Sign-in** and **Login** are honest for 3 of 4; Login also means
  "saved passwords" in Firefox and Chrome settings.
- No name carries "passwords and history stay shared". Whichever name wins, the screen that creates one says
  it once in words.
- **Reader mode** is the only reading-view name with no read-aloud and no whole-browser misreading.
- Test flaw: the plural was written "X's" and read as a typo in every version; it affects all equally.
