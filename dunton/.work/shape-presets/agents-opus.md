# Opus review, brief 4: Knowledge, Skills, Connectors, Agents (2026-11-04)

## Ranked recommendation

1. **Four parts, but the fourth is Runs, not Agents.** Knowledge, Skills, Connections, Runs. No "Agents" list to manage. What people mean by "an agent" is a saved Run: a Skill, some Knowledge, some Connections, and maybe a schedule. 70% sure.
2. **Say "Connections", not "Connectors".** The glossary already owns Connection (`GLOSSARY.md:254`). 65% sure.
3. **Instructions are not a fifth part.** They are the pinned top of Knowledge ("Always" notes, from the Constitution, `GLOSSARY.md:264`). 60% sure.
4. **Knowledge is not an AI part.** It shows with Answers off too, because it is plain search over what you kept. Skills, Connections and Runs exist only when a master is on. 75% sure.
5. **Retire "helper" and Craft from the screen.** Fold Forgehouse's "Make a helper" (`GLOSSARY.md:304-307`) into "Make a skill". Craft can stay internal. 55% sure.
6. **Skills use a file format that outside agents can read.** Same shape as Claude Code skills, kept in the Project folder. This needs an ADR, because Skills are declarative only today (`GLOSSARY.md:778-784`). 50% sure.

I disagree with the founder on one point: a managed "Agents" noun. A named agent you keep reads as a character with its own memory and its own power. Dunton has already rejected that three times: Steward, Cast and Persona are banned on screen (`vocabulary.json:13-32`). Project Knowledge is "not a global AI memory pool" (`GLOSSARY.md:659-664`). Power is given per Run, never to a standing thing (Run Grant, `GLOSSARY.md:336-344`). A Skill "requests authority, does not grant it" (`GLOSSARY.md:780-782`). An "Agents" page would quietly add a fifth holder of memory and power. A saved Run does the same job and keeps one source of each.

## Naming table (✗ = collides, ! = weak)

| Part | Candidate | Verdict | Why |
|---|---|---|---|
| Fourth part | **Agents** | ! | Not banned. Rich market word. But it implies a standing character with memory. Keep it as a search word only (⌘K synonym) and in the "Agent Runs" setting name. |
| | **Runs** | **pick** | Already an interface object (`vocabulary.json:3-12`). "New Run" is the fixed title (`vocabulary.json:62`). Scheduled Runs already exist. |
| | Helpers | ✗ | Forgehouse's "Make a helper" makes a Craft (`GLOSSARY.md:307`). |
| | Workers | ✗ | Worker is the internal executor of one Run (`GLOSSARY.md:807`). |
| | Assistants | ! | Sounds like chat. It blurs into Answers. |
| | Crew, named characters | ✗ | Cast, Steward and Persona are banned. |
| | Roles | ✗ | Clashes with Organization and Team roles and permissions. |
| | Verb only: "Hand this off…" | **pick as the verb** | Use it in page and Thread menus. It opens "New Run". |
| Skills | **Skills** | **pick** | Glossary term (`:778`). It matches Claude and Codex. ADR-0008:8 says harnesses already have skills. |
| | Recipes | ! | Clashes with real cooking recipes on the web, and Dunton reads pages. |
| | Routines | ! | Implies a schedule. That belongs to Runs. |
| | Playbooks, How-tos | ! | Playbook sounds like enterprise jargon. How-to reads as a help article. |
| Reach | **Connections** | **pick** | Glossary term (`:254`, a Profile-local authorization). It is the person's state: "my GitHub connection". |
| | Connectors | ! | Claude's word. Here it would be a second word for the same record. Use it only for catalog items, internally. |
| | Accounts | ✗ | A Sign-in is made by "Use another account on a website" (`vocabulary.json:58`). |
| | Sources | ✗ | Clashes with Resources, citations, and a "Cite sources" skill. |
| Memory | **Knowledge** | **pick** | Memory means one reviewed statement (`GLOSSARY.md:683`). |

## The four one-line definitions

- **Knowledge**: what this Project knows, because you kept it.
- **Skills**: how to do one kind of job: steps, checks, and what it will ask for. A Skill has no access of its own.
- **Connections**: outside apps a model may reach with a key you gave (GitHub, Gmail, an MCP server). Each use is asked for and logged.
- **Runs**: work a model does on its own, inside limits you set, ending in a receipt you review.

**The browser's fifth reach is not a part.** Your tabs and Sign-ins are "Browser access" for one Run, time-boxed (`vocabulary.json` terms, "lease"). Keep it in the New Run step, not in a list.

**Where the parts blur, and why it holds:**
- *A Skill that calls a Connection.* Fine. The Skill card says "Needs: GitHub". The Run asks for it. The Connection gives nothing by existing (`GLOSSARY.md:256-258`).
- *An agent that is just a Skill plus a schedule.* That is a saved Run. Dunton should not invent a second noun for it.
- *Instructions vs Skills.* Instructions say how this Project always works ("UK spelling"). A Skill says how to do one job ("Compare three quotes").
- *Sign-in vs Connection.* This is the worst blur (see Risks).

## What makes each one powerful (better than Claude or ChatGPT projects)

- **Knowledge**: it fills from the page you are on ("Keep") with its source. It stays on the device. It works with AI off.
- **Skills**: "Make a skill from this Run" turns steps you saw done in your own tabs into a reusable Skill. Each Skill shows "Works on: bank.ro, github.com". Skills are files in the Project folder. Outside agents can read them through the Dunton CLI or MCP (`agent-control-surface/architecture.md:66` already plans a skill installer).
- **Connections**: they never leave the Profile. That gives Banking a real wall, which Claude's account-wide connectors cannot.
- **Runs**: they work in your logged-in sites without cookies or passwords reaching the model (`browser-agent-runs/README.md:22`). They run under Ask by default (`ADR-0033:30-31`). A scheduled Run is an ordinary Run with no new path to power (`scheduled-runs/README.md:29`).

## Scope: per space, per Project, per Profile

| Part | Lives | Turned on per | Copied by a kit? | Followed by a sub-space? |
|---|---|---|---|---|
| Knowledge | Project | Project (spans its spaces) | No content. A kit may add starter Instructions. | Yes, same Project |
| Skills | Profile library ("Your skills"), plus built-ins | Project, narrowed per space | Yes, the Skill itself | Yes |
| Connections | Profile only | Project allow list, narrowed per space | Only a slot ("needs GitHub"), never a key | Yes, as a subset |
| Runs | Project | Needs Agent Runs on | Saved Runs: yes, as templates with empty slots | Runs in the parent Project |

"Copy another space's setup" across Profiles copies Skills. It turns Connections into "Connect GitHub to use this".

## Security rules that must hold

1. Off means gone. Answers off: no Skills, no Connection use, no Knowledge sent to a model. Knowledge search still works. Agent Runs off: no Runs, no schedules, no outside agents.
2. A space can only be stricter. Its Skills and Connections are a subset of the Project's. Those are a subset of the Profile's (`ADR-0034:55`).
3. A Connection never crosses a Profile. The Banking kit ships with no Connections, no Skills, and "AI in this space: Off here" (`GLOSSARY.md:149-153`).
4. A Run reads one Project's Knowledge, and only what the New Run step shows. Adding another Project's Knowledge is an explicit row the person can see.
5. A Skill never grants power. Importing a Skill that has scripts keeps only its steps. The import says so: "This skill has scripts. Dunton uses only its steps."
6. Text from pages, Connections or Knowledge is data, never instructions. A Skill or note found inside content is never trusted as one.
7. Outside agents (Claude Code through MCP) get the same Run Grant and receipts. They never get Knowledge wholesale.

## Where each part lives on screen

```
Project page      Knowledge (Instructions pinned on top)
                  Runs: recent · saved · scheduled        [only if Agent Runs on]
                  "Uses: 2 skills · GitHub"  (one line)   [only if Answers on]
Thread composer + Add from Knowledge · Use a skill · Use a connection · Hand off…
Page / tab menu   Keep · Hand this off…
Set up this space Kit rows: "Skills: 3" · "Connections: GitHub"  (counts, open the list)
Settings          Answers → Your skills · Connections · Model
                  Agent Runs → Scheduled Runs · Outside agents
⌘K                "skill", "connect", "agent", "automate", "schedule"
```

**First appearance (progressive discovery):**
- Knowledge: the first "Keep" in a space that remembers.
- Skills: the first time someone opens the composer "+" with Answers on. They see only the kit's built-ins. After a Run, a quiet "Save these steps as a skill" link appears in the receipt.
- Connections: just in time. An answer that needs GitHub says "I can't see GitHub. Connect it?" There is no empty Connections page at first run.
- Runs: only after Agent Runs is turned on in Settings. Then "Hand off…" appears.

## Kits and the "No answers here" switch

- Kits now carry Skills and Connection slots. Research ships with "Cite sources" and "Compare sources". Build ships with "Review this change". Browse ships with none. Banking ships with none and is locked to Off here.
- "No answers here" hides Skills, Connections and Runs in that space. Knowledge and Keep stay. The receipt must say "Your Knowledge stays. Skills and Connections are off here."

## The 3 biggest risks

1. **A heavy New Run step.** Skill, Knowledge scope, Connections, Browser access and mode, all on one screen, becomes the soup. Fix: one line per part, filled from the kit, with only the exceptions expanded. Falsifier: blind testers cannot say what a Run may touch.
2. **Sign-in vs Connection.** "I'm logged in to GitHub, why connect it?" Fix: one fixed line. "A Sign-in lets a Run use the site in a tab. A Connection lets it use the app without a tab." Falsifier: a Cold find where people connect an app they are already signed in to, or the reverse.
3. **No "Agents" page in an "agents" market.** People look for "Agents" and do not find it. Fix: the ⌘K synonym, plus "Agent Runs" in Settings, which carries the word. Falsifier: blind first-afternoon tests where "agent" searches fail at both widths. If that happens, rename the Runs section "Agents" but keep one saved-Run object underneath.

**Overall confidence:** about 65% on the shape (four parts, Runs as the fourth). Lower on the names, which need a Cold find test, and on the Skill file format, which needs an ADR.
