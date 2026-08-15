# Problems with current browser workspaces

## 0. Desktop agent workspaces fragment orientation

Founder observation: ChatGPT Desktop, Claude App, and OpenWork offer powerful
conversations, Projects, and local or agentic workflows, but moving among their
separate workspaces can feel like crossing application silos rather than
navigating one coherent working environment. People can lose track of which
Project owns a conversation, what local context and permissions are in scope,
and what an agent has completed.

Dunton should preserve familiar browser navigation while making the Project the
durable unit that carries this information together.

## 1. They represent collection, not intent

A set of tabs does not encode the objective, constraints, status, definition of done, or unresolved decisions. An agent cannot reliably move a workspace forward if the workspace has no model of progress.

## 2. Tabs are abused as memory

Users keep tabs open because closing them feels like losing them. This produces huge, noisy workspaces. Dunton should preserve the resource independently from its open view.

## 3. Identity, Project, window, and execution are conflated

A work identity can serve many Projects. A Project can have multiple windows and devices. A Run is temporary. Current browser abstractions often collapse these into one “workspace.”

## 4. Organization is manual labor

Users route, name, group, deduplicate, pin, reopen, and clean up tabs. These are low-risk activities suitable for deterministic rules and a quiet Steward.

## 5. Causality is lost

Flat tab lists cannot explain why a page was opened, which source supports a decision, what an agent used, or how an artifact was generated.

## 6. There is no lifecycle

Real work transitions through Inbox, Active, Waiting, Review, Done, and Archived. Browser workspaces mostly exist or disappear.

## 7. Context retrieval is crude

AI either receives all open tabs or requires manual attachment. A Project needs a durable store and a smaller context selected for each interaction or Run.

## 8. There is no persistent executor

When the browser closes, work usually stops. A Project Runtime should monitor conditions, execute bounded automations, and prepare a return brief without keeping visible tabs open.

## 9. Agents do not branch

Browser agents often act directly in the human’s live browser state. Agent tabs mix with user tabs, parallel agents collide, and actions are difficult to review or reverse.

## 10. Re-entry is poor

After several days, users inspect tabs manually to reconstruct intent and progress. Dunton should show a brief covering goal, last action, changes, blockers, completed Runs, open decisions, and the best next step.

## 11. Portability is absent

Browser state is commonly locked into sync databases, profiles, or provider conversations. Users cannot inspect or move a complete Project between browsers and agents.

## 12. Local files remain second-class

Browsers generally treat files as downloads, uploads, or isolated tabs. Modern Projects require a live bridge between web context and local repositories, documents, data, and generated artifacts.

## 13. Permissions are too broad

“Read and change data on all websites” or “access this folder” hides several distinct capabilities. Dunton must separate reading, writing, execution, credential use, external submission, and cloud egress.

## 14. Attention is application-centric

Notifications arrive by application rather than by Project. Dunton should aggregate only events requiring attention into a Project-oriented inbox.

## 15. Successful workflows are not reusable

Repeated research or implementation methods remain buried in prompts. Dunton should offer to convert repeated successful Runs into portable Skills and deterministic automations.
