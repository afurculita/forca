import csv, json, re, os, sys
BASE='/Users/afurculita/Developer/dunton'
CAT=BASE+'/.work/competitors/by-category/'
FILES=['ai-chat','ai-agent','ai-memory','automation','integrations','privacy-and-blocking','developer-and-extensions']
rows=[]
for f in FILES:
    for r in csv.DictReader(open(CAT+f+'.tsv'),delimiter='\t',quoting=csv.QUOTE_NONE):
        rows.append((r['competitor'],r['name']))
Q='docs/features/README.md'
A=lambda s:'docs/decisions/ADR-'+s+'.md'
R=lambda s:'docs/rfcs/RFC-'+s+'.md'
PAR='docs/research/2026-09-11-aside-analysis-and-dunton-implications.md'
THR=A('0024-central-project-threads'); POL=A('0033-run-permission-modes'); HEL=A('0027-use-helium-as-dunton-browser-upstream')
BLK=R('0016-profile-owned-content-blocking'); SW=A('0034-browser-shape'); KNO=A('0018-project-knowledge-and-reviewable-automation')
WS=A('0013-declarative-project-workshop'); RUN='docs/product/05-runs-review-and-merge.md'; DEV=A('0029-development-sessions-and-feature-verification-runs')
PRV=A('0017-provider-conversation-resources-and-tab-views'); CTX=A('0012-profile-bound-browser-contexts-and-routing')
BND='AGENTS.md'
FE=[]
def F(id,name,cat,summary,st,ref,note,menu,rules):
    FE.append(dict(id=id,name=name,cat=cat,summary=summary,st={'h':'has','p':'planned','w':'wont','g':'gap'}[st],ref=ref,note=note,menu=menu,rules=rules))
# ---- ai-chat
F('ai-page-chat','Chat about the current page','ai-chat','Ask questions about, summarize or explain the page you are on.','p',THR+' (+ '+Q+' #4)','Page Threads over an explicitly chosen page are planned (ADR-0024 and its provisional page-Threads note).',r'ask .*(page|tab)|chat with (this )?(page|tab)',
 ['brave|Leo page chat','browseros|Chat mode','chrome|Current-tab context','comet|Sidebar assistant','comet|Ask button','dia|AI chat in URL bar','edge|Copilot in Edge','edge|Page summarization','opera|Opera AI (Ask AI)','opera|Opera AI Tab Island','ardia|AI chat and agent (deferred)','opera-neon|Neon Chat'])
F('ai-side-panel-assistant','Persistent side-panel assistant across tabs','ai-chat','A docked assistant that keeps its conversation and page context while you switch tabs.','p',Q+' #5','The Extension HUD and side panel centre the active Project Thread.',r'assistant|gemini|copilot|\bleo\b',
 ['aside|Side panel chat','chrome|Gemini side panel','claude-for-chrome|Cowork side panel','claude-for-chrome|Classic side panel','firefox|AI chatbot sidebar'])
F('ai-multi-tab-chat','Chat across several open tabs','ai-chat','Compare or summarize more than one tab in a single conversation.','p',THR,'Threads take several explicitly selected resources as context.',None,
 ['chrome|Multi-tab context','comet|Multi-tab context','dia|Chat with tabs','edge|Multi-tab reasoning','fellou|Page-context chat'])
F('ai-at-mention-context','@-mention tabs, files or history to add context','ai-chat','Type @ to attach tabs, bookmarks, history or pages to a prompt.','p',THR,'Explicit context selection is how Threads work; history and bookmarks need opt-in.',None,
 ['aside|@-mention','brave|Leo @-mentions','dia|Page attachments'])
F('ai-default-tab-sharing','Share the current tab by default','ai-chat','A setting that sends the active tab to the assistant by default.','w',BND,'Dunton never shares a tab by default; capture and context are explicit.',None,['chrome|Share current tab by default'])
F('ai-voice-conversation','Spoken conversation with the assistant','ai-chat','Talk to the assistant hands-free and hear answers.','g',None,'No voice plan exists.',r'voice',
 ['chrome|Gemini Live','comet|Voice mode','comet|Mobile voice assistant','edge|Copilot Voice'])
F('ai-voice-dictation','Dictate prompts','ai-chat','Speak into the prompt box instead of typing.','g',None,'No dictation plan exists.',None,['browseros|Voice input','openwork|Native dictation'])
F('ai-model-picker','Choose the model per chat','ai-chat','Pick which model or provider answers, with recent or pinned choices.','p',PRV,'Multi-provider choice is covered in principle by provider conversations.',None,
 ['aside|Multi-provider model picker','brave|Leo model picker','chrome|Model switcher','claude-for-chrome|All public Claude models','openwork|Model picker with pinned','firefox|Smart Window model selection'])
F('ai-byo-api-key','Bring your own API key or provider','ai-chat','Use your own keys for many model providers.','p',PRV,'Multi-provider BYO key is in principle covered by F-01 and provider conversations.',None,
 ['aside|Bring your own subscription','browseros|Bring your own LLM','openwork|Any-model support'])
F('ai-byo-subscription','Sign in with a chat subscription as the model','ai-chat','Use an existing ChatGPT, Claude or Copilot plan instead of paying per token.','g',PAR,'Subscription-as-engine is not specified (parity map #28).',None,
 ['browseros|ChatGPT Pro/Plus','openwork|Sign in with ChatGPT'])
F('ai-local-models','Run chat on local models','ai-chat','Use Ollama, LM Studio or an on-device model so prompts stay on the machine.','p',THR,'Tier-0 local answers are the first Thread tier.',None,
 ['brave|Leo Bring Your Own Model','browseros|Local models','openwork|Local models','genspark|On-device model'])
F('ai-managed-models-paid-tier','Vendor-managed models and paid tier','ai-chat','A paid or free-with-limits tier that supplies hosted models.','g',None,'Dunton has no hosted-model plan; it is local-first with BYO providers.',None,
 ['brave|Leo Premium','openwork|OpenWork Models','openwork|Auto model with usage wall'])
F('ai-image-generation','Generate images in chat','ai-chat','Create images from a text prompt.','g',PAR,'Rendering and generation scope of Threads is unspecified (parity map #29).',None,
 ['aside|Image generation','edge|Image Creator','opera|AI Image Generator'])
F('ai-math-rendering','Render math in answers','ai-chat','Equations in answers display as typeset math.','g',PAR,'Chat rendering scope is unspecified (parity map #29).',None,['brave|Leo math rendering'])
F('ai-code-execution-charts','Run code and draw charts in answers','ai-chat','The assistant runs code and returns charts or computed results.','g',None,'No code-execution tool is planned for Threads.',None,['brave|Leo code execution'])
F('ai-chat-history','Chat history and resume','ai-chat','Browse and continue past conversations.','p',THR,'Threads are durable Project records that can be resumed.',None,
 ['aside|Recent tasks and chat history','brave|Leo conversation history','browseros|Agent conversation history','firefox|Smart Window resume'])
F('ai-temporary-chat','Temporary chat that is not saved','ai-chat','Start a chat that is deleted when closed.','g',None,'Threads are recorded by design; an ephemeral mode is not planned.',None,['brave|Leo temporary chats'])
F('ai-web-search-answers','Answers with live web search and citations','ai-chat','The assistant searches the web and cites sources inline.','g',None,'Sweep cites selected resources, not open web search.',None,
 ['brave|Leo search-enhanced','firefox|Smart Window web search'])
F('ai-deep-research','Deep research with sources and reports','ai-chat','A long research task that returns a cited report.','p',Q+' #6','Sweep is a selected-resource Run that returns a cited draft.',None,
 ['comet|Deep Research','opera-neon|Neon Research','fellou|Deep Search','dia|Reports across tabs'])
F('ai-document-analysis','Analyze PDFs and office documents','ai-chat','Ask about PDFs, Google Docs or Sheets.','p',THR,'Project files can be selected as Thread context.',None,['brave|Leo documents'])
F('ai-attachments-and-screenshots','Attach images and files; capture a screen region','ai-chat','Drop images or files, or capture a region, into the chat.','p',THR,'Selected attachments are valid Thread context.',None,
 ['brave|Leo image and file attachments','claude-for-chrome|Image upload'])
F('ai-video-and-media-qa','Ask about videos and played media','ai-chat','Use video transcripts or played audio/video as context.','g',None,'No media-context plan exists.',None,
 ['brave|Leo video transcripts','chrome|Media understanding'])
F('ai-screen-vision','Assistant sees what is on screen','ai-chat','Hands-free help based on the screen, with permission.','g',None,'No screen-vision plan exists.',None,['edge|Copilot Vision'])
F('ai-multi-model-council','Several models answer together','ai-chat','Multiple models deliberate or orchestrate behind one task.','g',None,'No multi-model orchestration is planned.',None,['comet|Model Council','fellou|Multi-LLM'])
F('ai-response-speed-tuning','Fast, streaming and adaptive answers','ai-chat','Answers stream at once, tools preload, and effort adapts to question difficulty.','g',None,'Thread streaming and adaptive effort are not specified.',None,
 ['dia|Streaming first','dia|Adaptive deliberation','dia|Faster Chat starts'])
F('ai-show-reasoning','Show model reasoning','ai-chat','Optionally display the model reasoning in chat.','g',None,'Not specified for Threads.',None,['openwork|Show model reasoning'])
F('ai-study-mode','Study and learn mode with quizzes','ai-chat','Guided study sessions, quizzes and flashcards from page content.','g',None,'No study mode planned.',None,['edge|Study and Learn'])
F('ai-writing-assistant','Writing assistant where you type','ai-chat','Draft, rewrite and change tone in any text field.','g',None,'No writing assistant planned.',None,['edge|Writing assistant'])
F('ai-tabs-to-podcast','Turn tabs into a podcast','ai-chat','Generate an audio summary from open tabs.','g',None,'No audio generation planned.',None,['edge|Podcasts from tabs'])
F('ai-search-and-ask-modes','Search and Ask modes in the task box','ai-chat','Pick whether the input box searches, asks or runs a task.','p',A('0021-knowledge-aware-command-box-and-reviewed-changes'),'The later command box routes local recall, search and chat.',None,['aside|Search and Ask modes'])
F('ai-prompt-suggestions','Contextual prompt suggestions','ai-chat','Suggested prompts based on the site you are on.','g',None,'No suggestions planned.',None,['claude-for-chrome|Contextual prompt','dia|Ask on Page with tool tours'])
F('ai-dedicated-ai-window','Dedicated AI window or mode','ai-chat','An opt-in window type built around an assistant.','g',None,'Dunton uses Project Threads, not a separate AI window.',None,['firefox|Smart Window$'])
F('ai-os-assistant','OS-level assistant integration','ai-chat','The system assistant is built into the browser.','g',None,'Platform-level; no Dunton plan.',None,['safari|Siri AI'])
F('ai-mobile-browse-for-me','Mobile AI search summaries (Browse for Me)','ai-chat','Mobile app that summarizes search results.','g',None,'Mobile is out of scope and the product was shut down.',None,['arc|Arc Search mobile'])
# ---- tabs
F('tabs-ai-grouping-cleanup','AI tab grouping, tidying and commands','tabs-and-windows','The assistant groups, names, closes or organizes tabs on request.','p',A('0006-steward-and-isolated-workers'),'The Steward proposes filing and cleanup for review.',r'organi[sz]e tabs|tidy tabs|tab commands|group (similar )?tabs',
 ['brave|Leo tab organizer','arc|Arc Max AI','opera|Tab Commands','firefox|Smart Window tab grouping'])
F('tabs-duplicate-detection','Duplicate tab detection','tabs-and-windows','Detects duplicate tabs and closes them in one click.','g',None,'No plan.',r'duplicate tabs',['firefox|Smart Window duplicate'])
F('tabs-ai-close-with-undo','Assistant closes tabs with confirm and undo','tabs-and-windows','The assistant can close tabs after confirmation.','g',None,'No plan; tab actions are not Run verbs yet.',None,['firefox|Smart Window closes tabs'])
F('tabs-extension-groups-as-folders','Extension tab groups appear as folders','tabs-and-windows','Groups made by extensions show as folders in the sidebar.','g',None,'Dunton for Chrome declares tabGroups but does not use it.',None,['crest|Extension tab groups'])
# ---- AI agent
F('agent-browser-tasks','Agent completes multi-step browser tasks','ai-agent','Give a plain-language task and the agent clicks, types and navigates.','g',PAR,'No queued feature ships a general site-acting Run (parity map #1).',None,
 ['comet|Agentic tasks','chrome|Auto browse','edge|Browse with Copilot','fellou|Browser Use','fellou|Deep Action','genspark|Super Agent','claude-for-chrome|Chrome side panel agent','browseros|Agent Mode','opera|Browser Operator','opera-neon|Neon Do','openwork|Built-in browser tasks'])
F('agent-logged-in-session-access','Agent acts inside your logged-in sessions','ai-agent','The agent reuses your signed-in tabs and cookies.','w',BND,'Boundary: no ambient logged-in-tab access; Runs get only granted context.',None,['aside|Browser agent on logged-in sites','browseros|Use existing logins'])
F('agent-isolated-profile','Agent works in an isolated browsing profile','ai-agent','The agent browses in a separate profile, away from your own data.','g',None,'No isolated agent profile is planned.',None,['brave|Brave AI browsing','claude-for-chrome|Built-in browser in Cowork'])
F('agent-permission-modes','Permission modes (ask / auto / full access)','ai-agent','Choose how often the agent must ask before acting.','p',POL,'ADR-0033: Ask by default; Full access is an explicit per-Run Grant.',None,
 ['aside|Permission modes','claude-for-chrome|Permission mode'])
F('agent-folder-scopes','Task folder and action scopes','ai-agent','Choose which folders and actions a task may touch.','p',POL,'Run Grants scope local read and write.',None,['aside|Task mode with permissions'])
F('agent-approval-gates','Approval for sensitive actions','ai-agent','Payments, posts and messages wait for confirmation.','p',Q+' #3','Runtime policy and consent requires a separate approval for external writes.',None,
 ['aside|Approval prompts','claude-for-chrome|Always-ask gates'])
F('agent-hard-blocked-actions','Hard-blocked action categories','ai-agent','Some actions (purchases, account creation) are never allowed.','p',POL,'ADR-0033 sets a fixed safety floor above Full access.',None,['claude-for-chrome|Hard-blocked'])
F('agent-per-site-permissions','Per-site agent permissions','ai-agent','Allow once, always, or deny the agent per site.','p',Q+' #3','Runtime policy and consent validates scope per grant.',None,['claude-for-chrome|Per-site permissions'])
F('agent-safety-lists-and-review','Injection review and updatable safety lists','ai-agent','Each action is checked for prompt injection; shipped lists flag risky actors and amounts.','g',PAR,'Policy exists but shipped threat lists do not (parity map #18).',None,
 ['claude-for-chrome|Prompt-injection','aside|Updatable agent safety lists'])
F('agent-sandbox','Sandboxed filesystem and network for the agent','ai-agent','Agent file and network access is confined.','p',Q+' #3','Runtime validates scope and egress independently.',None,['aside|Sandboxed filesystem'])
F('agent-effort-levels','Effort levels and fast mode','ai-agent','Choose reasoning effort and model speed per task.','g',PAR,'Sweep is research only (parity map #2).',None,['aside|Reasoning effort','aside|Model speed'])
F('agent-ultrabrowse','Long-horizon proactive browsing','ai-agent','A top-effort mode for long, deep browsing jobs.','g',PAR,'No act-on-site long-horizon mode (parity map #2).',None,['aside|Ultrabrowse'])
F('agent-live-status','Live task status and progress view','ai-agent','See screenshots, steps and a dashboard of running agent sessions.','p',RUN,'Runs are reviewable with evidence.',None,
 ['aside|Live task status','brave|Leo Task UI','browseros|Cockpit'])
F('agent-audit-and-replay','Session ledger and replay','ai-agent','Searchable list of every agent session and a step-by-step replay.','p',RUN,'Run evidence and audit are part of the review surface.',None,['browseros|Audit ledger','browseros|Session replay'])
F('agent-session-resume','Resume an earlier agent session','ai-agent','Continue a past session with a new prompt.','p',THR,'Threads persist and continue.',None,['aside|Session resume'])
F('agent-interrupt-and-stop','Steer, pause, stop or archive a running agent','ai-agent','Interrupt with a new prompt, pause, stop or delete a session.','p',RUN,'Run lifecycle exists in the model; steer semantics are unspecified (parity map #3).',None,
 ['aside|Session steer','aside|Session stop','comet|Pause assistant','fellou|Real-time intervention','dia|Chat send-now'])
F('agent-queue-followups','Queue follow-up prompts while the agent runs','ai-agent','Add a next prompt that runs after the current step.','g',PAR,'Steer vs queue semantics unspecified (parity map #3).',None,['aside|Session queue','openwork|Queue follow-up'])
F('agent-child-sessions','Child sessions (subagents)','ai-agent','The agent can spawn child sessions.','g',None,'ADR-0006 has isolated Worker Runs but no nested sessions.',None,['aside|Child sessions'])
F('agent-background-runs','Agent keeps working in the background','ai-agent','Tasks run while you keep browsing, with notifications.','p',A('0006-steward-and-isolated-workers'),'Worker Runs execute in the native Runtime.',None,
 ['claude-for-chrome|Background operation','comet|Background assistants','fellou|Shadow','genspark|Autopilot','openwork|Workbot'])
F('agent-plan-review','Review and edit the plan before running','ai-agent','The agent shows a step plan you approve first.','p',RUN,'Runs return reviewable outputs; plan review fits prepare/start (ADR-0031).',None,['fellou|Plan-first'])
F('agent-human-takeover','Take over the agent browser and resume','ai-agent','Pause the agent, sign in yourself, then resume.','g',None,'No takeover flow is specified.',None,['openwork|Take over','fellou|Login and CAPTCHA'])
F('agent-captcha-solving','Agent solves CAPTCHAs','ai-agent','The agent solves Turnstile CAPTCHAs.','g',None,'Not planned.',None,['browseros|CAPTCHA'])
F('agent-file-upload-to-page','Agent uploads files and saves pages as PDF','ai-agent','Agent fills file inputs and saves pages as PDF.','g',None,'No page-acting Run yet.',None,['claude-for-chrome|File upload','browseros|Tool set'])
F('agent-form-fill-from-tabs','Suggest form data from open tabs and autofill','ai-agent','Fill a form using values from other tabs and saved autofill.','w',BND,'Boundary: never add form-value or ambient tab access.',None,['firefox|Smart Window form fill'])
F('agent-bundled-coding-agents','Bundle coding agents inside the assistant','ai-agent','Claude Code and Codex run as selectable agents in the assistant.','p',A('0008-integrate-agent-harnesses'),'ADR-0008: integrate agent harnesses rather than rebuild them.',None,['browseros|Agent switcher'])
F('agent-computer-use','Agent operates local apps (computer use)','ai-agent','The agent controls desktop apps outside the browser.','g',None,'Dunton Runs are scoped to Projects, not the whole desktop.',None,['fellou|Computer Use','openwork|Computer use'])
F('agent-local-files-workspace','Agent works on local files and folders','ai-agent','Browsing combined with reading, editing and creating files in a folder.','p',A('0022-open-project-vaults-and-external-edit-reconciliation'),'Open Project Vault and Coding Runs cover reviewed file work.',None,
 ['openwork|Agent sessions on local files','browseros|Cowork'])
F('agent-site-skills','Built-in knowledge of Gmail, Slack, Docs and similar sites','ai-agent','Short commands work because the agent knows common apps.','g',PAR,'Lenses read; site skills act (parity map #12).',None,['claude-for-chrome|Site knowledge','aside|Site skills'])
F('agent-shopping-deals','Find best deal on shopping sites','ai-agent','A button compares prices on retail pages.','g',None,'No shopping assist planned.',None,['genspark|Find Best Deal'])
F('agent-password-update','Automatic password updates','ai-agent','The assistant changes compromised passwords.','g',None,'Needs credential use; not planned.',None,['safari|Automatic password updates'])
F('agent-generated-artifacts','Agent-made sites, reports and interactive apps','ai-agent','The agent generates websites, videos, reports or interactive MCP Apps.','g',None,'No generation surface planned.',None,['opera-neon|Neon Make','openwork|MCP Apps'])
F('agent-credential-use-without-seeing','Agent signs in without seeing credentials','ai-agent','Passwords are used for sign-in but never shown to the model.','p','docs/architecture/05-permissions-security-and-egress.md','The credential.use verb contract exists; no charter implements it (parity map #16).',None,
 ['aside|Password manager (Aside Vault)','browseros|Native credentials','claude-for-chrome|1Password sign-in','openwork|Secure secret fields'])
F('agent-credential-audit-log','Credential-use audit log','privacy-and-blocking','A log of when credentials were used.','p',Q+' #3','Runtime audit is part of policy and consent.',None,['aside|Credential-use audit log'])
F('agent-skills-and-plugins','Skills, plugins and shared agent packages','ai-agent','Install or write reusable skill files and plugin bundles for the agent.','p',A('0014-forgehouse-crafts-and-profile-installs'),'Forgehouse Crafts are reusable, installable capabilities.',None,
 ['browseros|Skills','openwork|Skills','openwork|Library','openwork|Agent Plugins','claude-for-chrome|Skills, plugins','opera-neon|Neon Skills'])
# ---- memory
F('memory-passive-learning','Memory learned passively from browsing','ai-memory','The browser learns your preferences and sites from what you do.','w',BND,'Boundary: no ambient history access; memory comes from explicit capture.',None,['aside|Persistent memory','dia|Memory$','fellou|Agentic memory'])
F('memory-user-controlled','User-controlled long-term memory','ai-memory','Remembered preferences and notes you can set, read and clear.','p',KNO,'Project Knowledge is a Project-scoped derived library; nothing account-wide.',None,
 ['brave|Leo memory','edge|Copilot Memory','browseros|Long-term local memory'])
F('memory-layered-dreaming','Layered memory with background consolidation','ai-memory','Facts about people, companies and sites are promoted in a background pass.','g',PAR,'Memory is Project-scoped; nothing personal and cross-Project (parity map #9, #10).',None,['aside|Layered memory'])
F('memory-search','Search over memory','ai-memory','Semantic search over saved memory.','p',KNO,'Local indexing of Project Knowledge is accepted later-stage.',None,['aside|Memory search'])
F('memory-editable-files','Memory stored as editable files','ai-memory','Memory is plain Markdown you can read and edit.','p',A('0022-open-project-vaults-and-external-edit-reconciliation'),'The Project folder becomes an open vault of plain files.',None,['aside|Memory files'])
F('memory-cross-device-sync','Memory syncs across devices','ai-memory','Your memory follows you to other devices.','g',None,'Local-first; portable packages are the exit path, no sync plan.',None,['dia|Memory cross-device'])
F('memory-personalization-from-apps','Personalization from connected apps','ai-memory','Opt-in answers tailored from your other apps.','g',None,'No cross-app personalization planned.',None,['chrome|Personal Intelligence'])
F('memory-journeys-history-cards','Journeys: history grouped into topic cards','ai-memory','Browsing history grouped by topic with summaries to resume.','p',R('0018-transparent-observation-and-activity-log'),'RFC-0018 proposes an opt-in browsing journal; still open for review.',None,['edge|Journeys'])
F('navigation-nl-history-search','Natural-language history search','navigation-and-search','Search browsing history in plain language.','p',A('0025-profile-bookmarks-and-library'),'Library retrieval is gated behind a single content-indexing opt-in.',None,['firefox|Smart Window natural-language'])
# ---- automation
F('automation-scheduled-runs','Scheduled and recurring agent tasks','automation','Run a prompt or task at set times or intervals.','g',PAR,'No feature specifies scheduled Runs (parity map #13).',None,
 ['aside|Routines','browseros|Scheduled tasks','claude-for-chrome|Scheduled tasks','fellou|Scheduled tasks','openwork|Automations','openwork|Interval schedules'])
F('automation-calendar-triggers','Run before or after calendar meetings','automation','Trigger an automation around Google Calendar events.','g',None,'No calendar trigger planned.',None,['openwork|Calendar-triggered'])
F('automation-daily-briefing','Daily briefing','automation','A scheduled summary of calendar, inbox and links.','p','docs/product/04-reentry-brief-and-attention-inbox.md','The re-entry brief covers what changed per Project; a scheduled digest is not specified.',None,['aside|Daily briefing','comet|Daily briefing','dia|Morning Brief'])
F('automation-cloud-handoff','Hand a running task to the cloud','automation','Move a task to a cloud host.','g',PAR,'In tension with local-first (W-08).',None,['aside|Cloud handoff'])
F('automation-proactive-nudges','Nudges to schedule or connect an app','automation','The agent offers to schedule a repeat or connect an app.','g',None,'No proactive nudges planned.',None,['browseros|Schedule suggestion','browseros|Smart nudges'])
F('automation-workflow-builder','Visual workflow and custom agent builder','automation','Build repeatable automations in a graph editor or in natural language and code.','p',WS,'The Workshop makes Project-local capabilities declarative; no graph editor is chartered.',None,['browseros|Workflows','fellou|Custom agents'])
F('automation-workflow-recording','Record steps and replay as a shortcut','automation','Record what you do, then let the agent repeat it.','g',None,'No recording planned.',None,['claude-for-chrome|Workflow recording'])
F('automation-saved-prompts','Saved prompts and shortcuts','automation','Name a prompt and call it with a slash or button.','p',A('0014-forgehouse-crafts-and-profile-installs'),'Crafts cover reusable capabilities.',None,
 ['brave|Leo Skills','dia|Skills','claude-for-chrome|Shortcuts','opera-neon|Neon Cards','browseros|Custom agent prompts'])
F('automation-page-change-alerts','Watch a page and get notified of changes','automation','Alerts for price drops, restocks or other page changes.','g',None,'No watcher planned.',None,['firefox|Smart Window /watch','safari|Notify Me','safari|Website change'])
F('automation-command-chains','Command chains on a key or gesture','automation','Custom action sequences bound to a shortcut.','g',None,'No plan.',None,['vivaldi|Command Chains'])
F('automation-applescript-raycast','AppleScript and launcher integration','automation','Script windows, tabs and profiles from AppleScript or Raycast.','g',None,'No plan.',None,['ardia|AppleScript'])
F('automation-n8n','Use the browser as the browser for n8n','automation','Workflow tool drives the browser.','g',None,'No plan.',None,['browseros|n8n'])
# ---- dev
F('dev-cli-exec','CLI to run an agent task','developer-and-extensions','Start a browser agent session from the terminal.','g',PAR,'Parity map #4.',None,['aside|CLI exec'])
F('dev-cli-repl','CLI to script real tabs','developer-and-extensions','Playwright-style scripting of live tabs from a terminal.','g',PAR,'Parity map #5.',None,['aside|CLI REPL','opera-neon|opera-browser-cli','ardia|Ardia CLI'])
F('dev-cli-accounts-visibility','CLI account switching and session visibility','developer-and-extensions','Sign in, switch accounts and choose whether CLI runs show in the browser.','g',None,'No CLI exists.',None,['aside|CLI multi-account','aside|CLI session visibility'])
F('dev-skill-installer','Install browser skill into coding agents','developer-and-extensions','Adds a browser skill to Claude Code, Codex and Cursor.','g',PAR,'Parity map #7.',None,['aside|Skill install'])
F('dev-agent-browser-testing','Coding agents verify work in the browser','developer-and-extensions','Agents see, inspect, and test pages and read console, network and DOM.','p',DEV,'ADR-0029 Development Sessions and Feature Verification Runs.',None,
 ['claude-for-chrome|Claude Code integration','claude-for-chrome|Console','safari|Safari MCP','crest|Coding agents'])
F('dev-mcp-server-for-agents','Browser exposed as an MCP server','integrations','External agents drive the live browser through MCP.','g',PAR,'Bindings go Dunton to provider, not provider to browser (parity map #6).',None,
 ['aside|MCP server','browseros|BrowserOS as MCP','opera-neon|Neon MCP','openwork|OpenWork MCP','claude-for-chrome|Claude Desktop connector'])
F('dev-webmcp','WebMCP site-agent standard','developer-and-extensions','Sites expose structured actions to browser agents.','g',None,'Not planned.',None,['chrome|WebMCP'])
F('dev-remote-control-and-session-api','Remote control and hosted session API','integrations','Run sessions on another machine or read them through an API.','g',PAR,'Parity map #8; desktop-companion covers pairing only.',None,['aside|Remote control','browseros|Hosted mode'])
F('dev-search-api-mcp','Search API and MCP server for developers','developer-and-extensions','A paid search API and MCP server.','g',None,'Not planned.',None,['brave|Brave Search API'])
F('dev-chrome-extension-companion','Browser extension companion','developer-and-extensions','A Chrome Web Store extension that links to the main app.','h','docs/STATUS.md','Dunton for Chrome MVP is implemented.',None,['aside|Chrome extension companion'])
F('dev-chromium-extensions','Chrome Web Store extensions','developer-and-extensions','Install Chrome extensions.','p',HEL,'Inherited from the Chromium base once Dunton Browser exists.',r'^extensions$|manage extensions',
 ['arc|Chrome extensions','ardia|Chrome Web Store','brave|Chrome Web Store','comet|Chrome extension','crest|Chrome Web Store','dia|Chrome extensions','edge|Chrome extensions','helium|Chromium extensions','vivaldi|Extensions support','fellou|No third-party'])
F('dev-mv2-extensions','Manifest V2 extensions','developer-and-extensions','Keep Manifest V2 extensions working.','w',BLK,'RFC-0016: no MV2 restoration in the Dunton patch layer.',None,['browseros|Manifest V2'])
F('dev-firefox-addons','Firefox add-ons','developer-and-extensions','Run Firefox add-ons.','w',A('0001-use-chromium'),'ADR-0001: Chromium base.',None,['firefox|Extensions','zen|Firefox extension support'])
F('dev-safari-extensions','Safari App Store extensions','developer-and-extensions','Safari extensions with better errors and gesture forwarding.','w',A('0001-use-chromium'),'ADR-0001: Chromium base.',None,['safari|Safari Extensions','safari|Extension improvements'])
F('dev-ai-extension-generation','Describe an extension in words','developer-and-extensions','Build a custom page change from a description.','g',None,'Site Lenses are first-party only (ADR-0016).',None,['safari|Describe an Extension'])
F('dev-extension-command-shortcuts','Extension commands in menu with rebindable shortcuts','developer-and-extensions','Extension actions appear in the menu bar.','g',None,'No plan.',None,['safari|Extension command'])
F('dev-extension-store-privacy','Anonymized extension-store requests','developer-and-extensions','Store traffic is proxied so Google sees less.','p',HEL,'Helium baseline.',None,['helium|Anonymized Chrome Web Store','helium|Extension proxy'])
F('dev-devtools','Developer tools and web inspector','developer-and-extensions','DevTools with device mode, network and contrast checks.','p',HEL,'Chromium DevTools inherited.',r'developer tools|web inspector|inspect element',
 ['ardia|DevTools','firefox|DevTools','safari|Web Inspector'])
F('dev-viewport-previews','Developer toolbar and viewport previews','developer-and-extensions','Preview pages at phone, desktop and custom sizes.','g',None,'No plan.',None,['crest|Developer toolbar'])
F('dev-webcompat-reporter','Report broken sites','developer-and-extensions','Send a broken-site report with a category.','g',None,'No plan.',None,['brave|Webcompat'])
F('dev-web-platform-features','New web platform features (WebGPU etc.)','developer-and-extensions','New engine capabilities as the browser updates.','p',HEL,'Follows Chromium security rebase.',None,['firefox|WebGPU','safari|Web platform features'])
F('dev-experimental-features-page','Experimental features page','developer-and-extensions','A page to enable experimental features.','p',HEL,'chrome://flags is inherited.',None,['firefox|Firefox Labs'])
F('dev-multi-engine','Two engines with per-site rules','developer-and-extensions','Open pages in Chromium or WebKit by rule.','w',A('0001-use-chromium'),'ADR-0001: Chromium only.',None,['crest|Two engines','crest|Per-site engine'])
F('dev-site-boosts','Per-site style customization (Boosts)','ui-and-accessibility','Change colours, fonts and style of a site.','g',A('0016-site-lenses'),'Site Lenses are first-party and reversible; user-authored styling is not planned.',None,['zen|Boosts'])
F('dev-ui-mods-theming','Community mods and live CSS editing','ui-and-accessibility','Restyle the browser with mods or live CSS.','g',None,'No plan.',None,['zen|Zen Mods','zen|CSS live editing'])
F('dev-web-apps','Install sites as web apps','platform-and-distribution','Add a site as a standalone app.','p',HEL,'Chromium feature inherited.',r'install .*(app|site)',['helium|Web app installation'])
F('dev-admin-policies','Enterprise and admin policies','platform-and-distribution','Admins restrict or enable features and extensions.','g',PAR,'Enterprise features are partial (parity map #31).',None,['brave|Admin policies','edge|Enterprise policies','claude-for-chrome|Org allowlists','openwork|Agent permissions and organization','chrome|Age and admin'])
F('dev-chrome-standard-features','Standard Chrome features inherited','platform-and-distribution','Tab groups, profiles, sync, Safe Browsing, PiP, Reading mode, Widevine.','p',HEL,'Inherited from the Chromium base.',None,['chrome|Standard Chrome'])
F('dev-launch-flags','Command-line launch flags','platform-and-distribution','Open a blank window or pass flags at start.','p',HEL,'Chromium flags inherited.',None,['zen|--blank-window'])
# ---- integrations
F('integ-connected-apps','Connect third-party apps (OAuth / MCP connectors)','integrations','Connect Gmail, Slack, Notion and many other apps for the assistant.','p',THR,'Tier-2 granted tool and connector use; MCP via ADR-0008.',None,
 ['browseros|Connect Apps','dia|Connected apps','dia|Atlassian','comet|App connectors','openwork|MCP servers and connectors','genspark|MCP Store','chrome|Connected apps','fellou|Account integrations','browseros|Custom MCP'])
F('integ-workspace-mail-docs','Mail, calendar and office document access','integrations','Read or write Gmail, Calendar, Drive and Microsoft 365 for the assistant.','p',THR,'Tier-2 connector use, per grant.',None,
 ['arc|Gmail','comet|Gmail','chrome|Workspace page','edge|Copilot data sources','openwork|Google Workspace','openwork|Microsoft 365'])
F('integ-notion-slack-export','Save findings to Notion or Slack','integrations','Send results to Notion or Slack.','p',A('0020-portable-interchange-and-destination-projections'),'Destination Bindings make Notion a replaceable export.',None,['genspark|Workflow integration'])
F('integ-chat-app-control','Control and notify through Slack, Telegram, Discord','integrations','Start tasks from chat apps and get notified.','g',PAR,'Parity map #14.',None,['aside|Channels','openwork|Slack integration'])
F('integ-provider-in-sidebar','ChatGPT and Gemini in the sidebar','integrations','Provider chat sits in the browser beside the built-in assistant.','p',PRV,'Provider conversations are tab-capable Views.',None,['opera|Browser AI with ChatGPT'])
F('integ-sidebar-messengers-social','Messengers, social and Google apps in the sidebar','integrations','WhatsApp, Slack, X, Instagram and Google tools in a sidebar.','g',None,'No plan.',None,['opera|Integrated messengers','opera|Integrated social','opera|Google services'])
F('integ-agentic-commerce','Agentic commerce protocol','integrations','Open standard for agents to shop.','g',None,'No plan.',None,['chrome|Universal Commerce'])
F('integ-cashback-rewards','Rewards, tipping and cashback','integrations','Earn tokens for ads, tip creators or get cashback.','g',None,'No plan.',None,['brave|Brave Rewards','opera|Opera Cashback'])
F('integ-crypto-wallet','Built-in crypto wallet','integrations','Self-custody wallet in the browser.','g',None,'No plan.',None,['brave|Brave Wallet'])
F('integ-wallet-payments-ids','Apple Pay, card autofill and ID from Wallet','integrations','Pay and share ID documents through the system wallet.','g',None,'No plan.',None,['safari|Identity documents','safari|Apple Pay'])
F('integ-mail-client','Built-in mail client','integrations','Unified inbox inside the browser.','g',None,'No plan.',None,['vivaldi|Mail'])
F('integ-rgb-lighting','Keyboard lighting integration','integrations','Razer Chroma lighting reacts to the browser.','g',None,'Niche; no plan.',None,['vivaldi|Razer'])
F('integ-password-manager-apps','Native messaging for external password managers','integrations','1Password, Bitwarden and KeePass work through the browser.','p',HEL,'Chromium native messaging is inherited.',None,['ardia|Password manager apps'])
F('integ-link-routing','Route external links to a space by rule','spaces-and-profiles','Matching external links open in a chosen space.','p',CTX,'Profile-bound routing and RoutePlan are accepted.',None,['crest|Link Routing'])
# ---- privacy
F('priv-ad-blocking','Built-in ad blocking','privacy-and-blocking','Blocks ads using a bundled filter engine such as uBlock Origin.','p',BLK,'RFC-0016 (open): Profile-owned blocking with the Helium baseline.',r'ad ?block|shields|content block',
 ['arc|Ad blocker','ardia|Built-in uBlock','aside|Ad blocker','browseros|Ad blocking','comet|Built-in AdBlock','genspark|Built-in ad blocking','helium|Ad and tracker blocking','helium|uBlock Origin updates','opera|Ad Blocker','vivaldi|Ad Blocker','crest|Content blocking','brave|Shields (ads'])
F('priv-blocking-levels','Per-site blocking level','privacy-and-blocking','Choose standard, strict or off for each site, or ad-only mode.','p',BLK,'Policy sits at the Profile boundary.',None,
 ['brave|Aggressive','brave|Adblock Only','edge|Tracking prevention','firefox|Per-tab tracker'])
F('priv-tracker-protection','Cross-site tracker protection','privacy-and-blocking','Block trackers, cross-site cookies and bounce tracking.','p',BLK,'Inherited Helium baseline plus Profile policy.',None,
 ['firefox|Automatic tracker','firefox|Total Cookie','zen|Enhanced Tracking','zen|Stateless bounce','vivaldi|Tracker Blocker','safari|Intelligent Tracking','safari|Cross-site','helium|CNAME'])
F('priv-fingerprint-protection','Fingerprinting protection','privacy-and-blocking','Add noise or block scripts that identify your browser.','p',HEL,'Helium fingerprinting noise is part of the baseline.',None,
 ['brave|Fingerprint randomization','firefox|Fingerprint blocking','helium|Fingerprinting noise','helium|Fingerprinting protection settings','safari|Fingerprinting-script'])
F('priv-cookie-banner-hiding','Hide cookie consent banners','privacy-and-blocking','Hides or blocks cookie warnings.','p',BLK,'Filter lists in the blocking engine cover it.',None,['brave|Cookie consent','vivaldi|Hide cookie'])
F('priv-custom-filter-lists','Custom filter lists and rules','privacy-and-blocking','Add your own filter list URLs or rules.','g',None,'RFC-0016 does not specify custom lists.',None,['brave|Custom filter'])
F('priv-element-picker','Block page elements manually','privacy-and-blocking','Pick and block parts of a page.','g',None,'No plan.',None,['brave|Block Elements'])
F('priv-adblock-onboarding','Ad blocker onboarding offer','privacy-and-blocking','First-run prompt to enable ad blocking.','g',None,'RFC-0016 plans a verified first-launch answer; the prompt itself is not specified.',None,['zen|uBlock Origin onboarding'])
F('priv-https-and-warnings','HTTPS upgrade and insecure-site warnings','privacy-and-blocking','Upgrade to HTTPS and warn on unsafe connections.','p',HEL,'Inherited Chromium and Helium behaviour.',None,
 ['ardia|Insecure-site','brave|HTTPS upgrade','helium|HTTPS enforcement','safari|HTTPS upgrade'])
F('priv-phishing-malware-protection','Phishing, scareware and lookalike protection','privacy-and-blocking','Warns about phishing sites, fake alerts and lookalike addresses.','p',HEL,'Chromium Safe Browsing inherited.',None,
 ['edge|Microsoft Defender','edge|Scareware','edge|Enhanced security','safari|IDN lookalike'])
F('priv-flagged-notification-blocking','Block notifications from flagged sites','privacy-and-blocking','Auto-block notification prompts from known-bad sites.','p',HEL,'Chromium inherited.',None,['firefox|Safe Browsing notification','zen|Notification blocking'])
F('priv-built-in-vpn','Built-in VPN','privacy-and-blocking','A VPN built into or bundled with the browser.','g',None,'No plan.',r'vpn|secure network',
 ['brave|Brave VPN','edge|Edge Secure Network','firefox|Free built-in VPN','opera|Free VPN','opera|VPN Pro','vivaldi|Proton VPN'])
F('priv-tor-window','Private window over Tor','privacy-and-blocking','Private windows routed through Tor.','g',None,'No plan.',None,['brave|Private window with Tor'])
F('priv-private-window','Private window','privacy-and-blocking','A window that forgets history and cookies when closed.','p',R('0007-project-scoped-ephemeral-browsing'),'RFC-0007 accepts Project-scoped private and guest windows, gated on host proofs.',r'private (window|browsing)|incognito|inprivate',
 ['ardia|Incognito','edge|InPrivate','vivaldi|Private Window'])
F('priv-private-window-stricter-permissions','Private windows start with stricter permissions','privacy-and-blocking','Private windows inherit fewer site permissions.','p',R('0007-project-scoped-ephemeral-browsing'),'Same RFC.',None,['brave|Private windows inherit'])
F('priv-private-window-locking','Lock private windows when idle','privacy-and-blocking','Private windows lock and strip trackers.','g',None,'No plan.',None,['safari|Private Browsing locking'])
F('priv-site-permissions','Site permission prompts','privacy-and-blocking','Camera, mic, location and notification permissions per site or space.','p',HEL,'Chromium inherited; per-Space scoping follows ADR-0012.',None,['ardia|Permissions','crest|Per-Space site permissions'])
F('priv-local-network-protection','Local network access protection','privacy-and-blocking','Sites must ask before reaching the local network.','p',HEL,'Chromium inherited.',None,['firefox|Local Network'])
F('priv-password-manager','Built-in password manager and autofill','privacy-and-blocking','Save and fill passwords and cards.','p',HEL,'Chromium manager inherited by Dunton Browser; the extension never touches passwords.',r'passwords?|keychain',
 ['ardia|Passwords and autofill','comet|Password manager','crest|Crest Passwords','firefox|Password manager','safari|iCloud Keychain','aside|Password autofill'])
F('priv-passkeys','Passkeys and WebAuthn','privacy-and-blocking','Sign in with passkeys, with sites able to update providers.','p',HEL,'Chromium WebAuthn inherited.',None,['ardia|Touch ID','safari|WebAuthn'])
F('priv-local-first-storage','Local-first data and local-only processing','privacy-and-blocking','Data and sessions stay on the device by default.','h',A('0005-local-first-portable-folder'),'Portable Project store under ~/.dunton is implemented.',None,['aside|Local-first','aside|Privacy and local data','browseros|Local-only data'])
F('priv-no-telemetry-degoogled','No telemetry, de-Googled build','privacy-and-blocking','No data collection or background calls; Google resources removed.','p',HEL,'Helium baseline.',None,
 ['helium|No telemetry','helium|Crash reporting','helium|Google resources','helium|Unused AI','ardia|Google pings'])
F('priv-doh-default','DNS-over-HTTPS by default','privacy-and-blocking','Encrypted DNS enabled out of the box.','p',HEL,'Helium baseline.',None,['helium|DNS-over-HTTPS'])
F('priv-gpc','Global Privacy Control toggle','privacy-and-blocking','Send the GPC signal to sites.','p',HEL,'Helium baseline.',None,['helium|Global Privacy'])
F('priv-network-flags','Network privacy flags (proxy, QUIC, TLS)','privacy-and-blocking','Flags for proxies, QUIC v2 and TLS ClientHello splitting.','p',HEL,'Helium flags inherited.',None,['helium|TLS','helium|QUIC','helium|Ignore system proxy','helium|Proxy server'])
F('priv-lockdown-mode','macOS Lockdown Mode support','privacy-and-blocking','Works with the OS lockdown mode.','p',HEL,'Helium baseline.',None,['helium|Lockdown'])
F('priv-post-quantum-encryption','Post-quantum encryption of local data','privacy-and-blocking','Local data encrypted with a password and post-quantum keys.','g',None,'No plan.',None,['aside|Post-quantum'])
F('priv-strip-image-metadata','Strip image metadata','privacy-and-blocking','Remove EXIF data on upload or download.','g',None,'No plan.',None,['brave|Strip image'])
F('priv-history-retention','Local history retention setting','privacy-and-blocking','Choose how long history is kept.','p',R('0018-transparent-observation-and-activity-log'),'RFC-0018 Q-3 asks for configurable retention.',None,['brave|Local history retention'])
F('priv-disable-recall','Opt out of Windows Recall','privacy-and-blocking','Stop OS screen recall capturing browser windows.','g',None,'Windows only; no plan.',None,['brave|Disable Windows Recall'])
F('priv-email-aliases','Masked email aliases','privacy-and-blocking','Forwarding addresses that hide your real email.','g',None,'No plan.',None,['brave|Email Aliases'])
F('priv-cookie-clear-exemptions','Per-site exemption from clearing cookies','privacy-and-blocking','Keep cookies for chosen sites when clearing.','p',HEL,'Chromium has per-site cookie exceptions.',None,['firefox|Cookie-clear','zen|Cookie-clear'])
F('priv-privacy-dashboard','Privacy report and tracker dashboard','privacy-and-blocking','See blocked trackers per site and over time.','g',None,'No plan.',r'privacy (report|dashboard)',['safari|Privacy Report','vivaldi|Privacy dashboard'])
F('priv-popup-and-cookie-settings','Pop-up blocking and cookie settings','privacy-and-blocking','Block pop-ups and manage cookies.','p',HEL,'Chromium inherited.',None,['safari|Pop-up'])
F('priv-ai-sensitive-site-exclusions','Keep AI away from sensitive sites','privacy-and-blocking','The assistant never reads banking or other sensitive sites.','p',SW,'ADR-0034 (proposed) lets Profile policy limit AI; context is already explicit.',None,['dia|Sensitive-site'])
F('priv-ai-feature-switches','Switches to turn AI features off','privacy-and-blocking','Settings to choose or disable AI features and data access.','p',SW,'ADR-0034 (proposed): per-feature AI switches.',None,['firefox|AI Controls','firefox|Planned Smart Window','chrome|Precise location'])

# ---- match
claimed={}
unmatched=[]
for r in rows:
    key=r[0]+'|'+r[1]
    hits=[f for f in FE if any((key==p[:-1]) if p.endswith('$') else key.startswith(p) for p in f['rules'])]
    if not hits: unmatched.append(key); continue
    if len(hits)>1: print('MULTI',key,[h['id'] for h in hits])
    claimed.setdefault(hits[0]['id'],[]).append(r)
print('rows',len(rows),'unmatched',len(unmatched))
for u in unmatched: print('  UN',u)
for f in FE:
    if f['id'] not in claimed: print('EMPTY',f['id'])
out=[]
for f in FE:
    if f['id'] not in claimed: continue
    out.append(dict(id=f['id'],name=f['name'],category=f['cat'],summary=f['summary'],
      members=[dict(competitor=c,name=n) for c,n in claimed[f['id']]],
      dunton=dict(status=f['st'],ref=f['ref'],note=f['note']),menuPattern=f['menu']))
if '--write' in sys.argv and not unmatched:
    json.dump(dict(features=out),open(BASE+'/.work/competitors/catalog/ai.json','w'),indent=1,ensure_ascii=False)
    print('written',len(out))
