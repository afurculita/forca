# Brief 4 — Fable review: Knowledge, Skills, Connections, Runs (2026-11-04)

Read: brief 4, `remember-synthesis.md`, `GLOSSARY.md`, ADR-0034, ADR-0033, ADR-0018, `DUNTON.md`, `scheduled-runs/README.md`, `agent-control-surface/README.md`, `kit/vocabulary.json`.

## 1. Ranked recommendation

1. **Four parts, but the fourth is Runs, not Agents.** Knowledge, Skills, Connections, Runs. There is no durable "agent" object in Dunton. The things a person keeps are a Skill and a schedule; the thing a person watches is a Run. "Agent" would be a third noun with no record behind it. 70% sure.
2. **Instructions, Permissions, Schedules and Models are not parts.** Instructions = the first note in Knowledge (ADR-0018:47 already accepts a user-authored instruction as Memory; `DUNTON.md:220` lists "project instructions" as Project content). Permissions = a choice on each Run (ADR-0033:30, Ask or Full access). Schedules = Runs that start on their own (scheduled-runs README). Models = one row under Answers in Profile Settings. 70%.
3. **Home is the Project page, not "Set up this space…".** The brief-3 leaning already keeps per-space menus to one verb. Skills, Connections and Runs are Project matters; a space is a view. Rooms appear by the reveal rule (ADR-0034:183). 65%.
4. **A kit carries Skills by name and Connection *needs* by name. Never a Connection. Never Agent Runs.** 80%.
5. **The verb for handing work to a model is "Run" / "Hand this off…", not "Ask an agent".** 65%.

## 2. Naming table

| Part | Pick | Rejected, and the collision |
| --- | --- | --- |
| Who does the work | **Runs** (object in `vocabulary.json`; `GLOSSARY.md:760`); schedules shown as **Scheduled Runs** | **Agents**: collides with the *Agent Runs* master (`GLOSSARY.md:142`, a permission word) and with "outside agents" in agent-control-surface (Claude Code driving Dunton). **Workers**: glossary internal, one per Run (`:807`). **Helpers / Assistants**: no record behind them; "Answers" is already the assistant. **Crew**: a sibling of banned *Cast* (`:503`). **Roles**: collides with Sign-in job names ("Admin, Client A"). **Named characters**: the ban on Persona/Steward/Cast says character names stay off screen. |
| How a job is done | **Skills** (`GLOSSARY.md:778`; the SKILL.md a person imports from Claude or Claude Code keeps its name) | **Routines**: reads as a schedule, collides with Scheduled Runs. **Recipes**: plain, but loses the import word. **Playbooks**: means many steps; sounds corporate. **How-tos**: reads as help text, not something a model runs. Mild collision to note: the "skill installer" in agent-control-surface writes Dunton skills *into other tools*; same word, other direction. |
| What it can reach | **Connections** (`GLOSSARY.md:254`, exact) | **Connectors**: Claude's word, implies a plug-in catalog; incoming MCP is out of scope (agent-control-surface README). **Accounts**: collides with the browser sync account and with Sign-ins. **Sources**: collides with Knowledge sources and Source Anchor (`:556`). |
| What it knows | **Knowledge** (brief-3 leaning; `GLOSSARY.md:659`) | Memory = one reviewed statement (`:683`). |

## 3. One line each, as a person feels it

- **Knowledge** — what this Project remembers: only what you kept.
- **Skills** — how a job is done, in steps you can read before it runs.
- **Connections** — which of your accounts a Run may use, beyond the pages you open yourself.
- **Runs** — the work a model is doing or did, each with a receipt; a Scheduled Run starts by itself.

Where they blur, and the rule that unblurs them:

- *A Skill that uses a Connection.* The Skill requests; it never grants (`:778-783`). The Run Grant plus a Binding Use Grant grant it (`:336-346`). Turning a Skill on in a Project gives it nothing.
- *An "agent" that is a Skill plus a schedule.* Exactly. That is a Scheduled Run with a Skill. This is why there is no Agent noun.
- *Instructions vs Skills.* An instruction is a sentence ("Always cite"). A Skill has steps and inputs. Instructions live in Knowledge; a Skill with no steps is refused.
- *Knowledge vs Connections.* A Connection is reach, not content. What a Run reads through GitHub enters Knowledge only when captured (ADR-0018:45-47).
- *A logged-in tab vs a Connection.* Never the same thing (`DUNTON.md:340`). A tab needs a Browser Lease, shown as "has access to 2 of your tabs until 15:35" with End access (`vocabulary.json` terms.lease).

## 4. Why each one beats a Claude or ChatGPT project

- **Knowledge** cites the page you saw, with a Source Anchor, kept on your disk inside one Profile.
- **Skills** can name page steps on sites you are signed in to. Because a Skill declares its capabilities up front, Ask mode becomes one consent screen, not twenty. Skills travel in kits.
- **Connections** are already there: the browser holds the sign-in. The Connect screen offers "Use my open tab for this Run" first; an API token second. Banking is its own Profile, so no Connection crosses.
- **Runs** act on exact tabs you can see, with access you can end, and a receipt after.

Composition: a Scheduled Run = one Skill + this Project's Knowledge + the Connections you grant + a time + Ask mode (scheduled-runs README: Full access needs an ADR-0033 revision).

Scope:

| Part | Lives per | Shared how |
| --- | --- | --- |
| Knowledge | Project | A sub-space that follows its parent follows the Project, so Knowledge follows. |
| Skills | Profile library (built-in, yours, imported); each Project picks which are on | Kits list Skills by name. Copying a space setup copies the Skill list. |
| Connections | Profile only | Never copied, never in a kit, never cross Profile. |
| Runs, Scheduled Runs | Project | Not shared. The Agent Runs master is per Profile. |

Nothing is global. The Profile is the limit (ADR-0034:55).

## 5. Where each lives on screen

**Profile Settings** — Answers; Agent Runs; **Skills** (library list, Import, New); **Connections** (accounts, Connect, End access); Models under Answers.

**Project page** — rooms in this order; a room appears only when its switch and a fact call for it (ADR-0034:183):
1. Knowledge, with Instructions as the first note. Always, once the space remembers.
2. Skills — "On here: Cite sources, Summarise page". Appears when Answers is on.
3. Connections — "This Project may use: GitHub". Appears when a Skill or Thread asks for one, or the Profile has one.
4. Runs — live, scheduled, past. Appears when Agent Runs is on.

**Composer "+"** — Add page or file · Use a Skill · Use a Connection · Search Knowledge. Only rows whose switch is on.

**⌘K** — every Skill by name ("Run Cite sources"), "Schedule…", "Connect GitHub…". Synonyms: agent, assistant, automate → the Run rows.

**Space label menu** — unchanged: "Remember this work…". No Skills, no Connections, no Runs there.

**First run** — nothing. Week 1 with Answers on: a page Thread header says "Using Japan trip Knowledge"; the composer "+" shows three built-in Skills. Connections appear the first time a Skill says "needs GitHub · Connect…". Runs appear only after Agent Runs is turned on in Settings and the person first picks "Hand this off…" on a Thread or Skill.

## 6. Kits and "No answers here"

Kits change: a kit = switch set + Skill names + Connection needs. Research kit: Cite sources, Compare sources, needs nothing. Build kit: Summarise diff, needs GitHub (prompts to connect, never connects). Banking kit: no Skills; own Profile. A kit never sets Agent Runs (`GLOSSARY.md:142`: Settings only).

"No answers here" stays one row. Off in a Project means its Skills room, Connections room, Runs room and the composer rows vanish there (ADR-0034:66 off means gone; `:55` stricter only). Scheduled Runs in that Project stop before the next firing (`:81`).

## 7. Security rules that must hold

1. A Connection is Profile-local (`:254`). A kit, a copied space setup, a shared Skill, and a sub-space carry its *name* at most.
2. A Skill requests authority; a Run Grant and a Binding Use Grant give it, per Run (`:336-355`). Enabling a Skill grants nothing.
3. A Run reads one Project's Knowledge through its Run Context (`:768`). Never another Project's. A Knowledge Domain only through an explicit read-only Link (`:412`).
4. A signed-in tab is never an implicit Connection (`DUNTON.md:340`). Tab use is a Browser Lease, visible, with End access.
5. Scheduled Runs run in Ask mode; nobody present → blocked, attention item (scheduled-runs README). A firing never accepts Knowledge on its own (ADR-0018).
6. Page text is never an instruction (`DUNTON.md:178`). A Skill fetched from a page is a proposal until the person reads and accepts it.
7. Agent Runs off → Runs room, schedules, and every "Run this" verb gone. Answers off → Skills and the Project Connections room gone too. Profile Connections stay in Settings for non-AI use (export, mirror, `DUNTON.md:342`).

## 8. Three biggest risks

1. **People look for "my agents" and do not find Runs.** Falsifier: a Cold find for "schedule an agent" fails. Fix: ⌘K synonyms first; if it still fails, name the Scheduled Runs list "Helpers" and keep Runs for the record.
2. **Skills become a dumping ground for instructions.** People write "always be brief" as a Skill. Fix: Instructions is the first note in Knowledge; a Skill needs at least one step; the New Skill screen asks "Is this a rule or a job?".
3. **"Needs GitHub" pushes people to hand over tokens when a tab would do.** Fix: the Connect screen offers the open tab for this Run first, with its lease, and the token path second with what it can reach.

Falsifier for the whole shape: a reason a person must *keep* a model with its own standing memory across Projects (a true resident). Then "Agents" is a real object, and it needs a glossary entry that is not Steward.
