import csv, json, re, os, collections
BASE='/Users/afurculita/Developer/dunton'
IN=BASE+'/.work/competitors/by-category/'
FILES={'T':'tabs-and-windows','S':'spaces-and-profiles','N':'navigation-and-search','U':'ui-and-accessibility','B':'notes-and-library','H':'sharing-and-collaboration','R':'reading-and-capture','M':'media-and-drm','Y':'sync-and-portability','P':'platform-and-distribution'}
rows={}
for k,f in FILES.items():
    with open(IN+f+'.tsv',newline='') as fh:
        for i,r in enumerate(csv.DictReader(fh,delimiter='\t'),1):
            rows[f'{k}{i}']=(r['competitor'],r['name'])
D='docs/'
HEL=D+'features/helium-browser-foundation/README.md'
GLANCE=D+'features/glance/README.md'
ADR26=D+'decisions/ADR-0026-browser-local-direct-search-bangs.md'
ADR25=D+'decisions/ADR-0025-profile-bookmarks-and-library.md'
CTX=D+'product/09-browser-contexts-and-routing.md'
PERS=D+'features/profile-local-personas/README.md'
ADR21=D+'decisions/ADR-0021-knowledge-aware-command-box-and-reviewed-changes.md'
ADR18=D+'decisions/ADR-0018-project-knowledge-and-reviewable-automation.md'
HUD=D+'features/extension-hud/README.md'
CONT=D+'features/project-continuity-loop/README.md'
THR=D+'features/project-threads/README.md'
DRM=D+'rfcs/RFC-0017-consent-gated-widevine-drm.md'
KD=D+'features/knowledge-domains/README.md'
COMP=D+'features/project-composition/README.md'
EPH=D+'features/ephemeral-browsing/README.md'
ADR27=D+'decisions/ADR-0027-use-helium-as-dunton-browser-upstream.md'
ADR34=D+'decisions/ADR-0034-browser-shape.md'
ADR14=D+'decisions/ADR-0014-forgehouse-crafts-and-profile-installs.md'
ADR22=D+'decisions/ADR-0022-open-project-vaults-and-external-edit-reconciliation.md'
SYNC=D+'architecture/06-events-sync-and-branching.md'
STATUS=D+'STATUS.md'
BOUND='AGENTS.md'
RUNS=D+'features/browser-agent-runs/README.md'
PARITY=D+'research/2026-09-11-aside-analysis-and-dunton-implications.md'
RFC16=D+'rfcs/RFC-0016-profile-owned-content-blocking.md'
PORT=D+'features/portable-interchange/README.md'
INH='Dunton Browser inherits this ordinary browser behavior from Chromium/Helium and the charter lists it in the baseline suite; the Chrome extension relies on Chrome.'
F=[]
def f(id,name,cat,summary,st,ref,note,menu,members):
    F.append(dict(id=id,name=name,category=cat,summary=summary,st=st,ref=ref,note=note,menu=menu,m=members.split()))
G=lambda n:('gap',None,n)
def P(ref,n): return ('planned',ref,n)
def I(): return ('planned',HEL,INH)
def Z(*a):
    return a
TW='tabs-and-windows';SP='spaces-and-profiles';NS='navigation-and-search';UI='ui-and-accessibility';NL='notes-and-library';SC='sharing-and-collaboration';RC='reading-and-capture';MD='media-and-drm';SY='sync-and-portability';PD='platform-and-distribution'
def add(id,name,cat,summary,s,menu,members):
    f(id,name,cat,summary,s[0],s[1],s[2],menu,members)
# ---- tabs
add('vertical-tabs','Vertical tabs',TW,'Show open tabs as a list down the side of the window instead of a strip on top.',P(HEL,'Listed as covered by the Helium browser foundation in the Aside parity map (row 22); not in the extension.'),'vertical tabs','T1 T10 T27 T29 T37 T59 T64 T69 T82 T99')
add('top-tab-strip-layout','Tabs on top layout',TW,'Choose the classic horizontal tab strip at the top of the window.',I(),None,'T11 U30')
add('scrollable-tab-strip','Scrollable tab strip',TW,'The tab strip scrolls instead of shrinking tabs when many are open.',G('Nothing in the Dunton docs plans a custom tab strip.'),None,'T30')
add('pinned-tabs','Pinned tabs and favorites',TW,'Pin tabs so they stay in a fixed place and survive restarts.',I(),'^(un)?pin tab','T2 T12 T51 T52 T53 T68')
add('shared-essentials-tabs','Shared Essentials tabs',TW,'A set of always-visible pinned tabs shared across all Spaces.',G('Dunton has no plan for tabs shared across Projects or Spaces.'),None,'T95')
add('pinned-tabs-per-space','Pinned tabs per Space',TW,'Each Space keeps its own separate set of pinned tabs.',G('Dunton Projects hold resources, but per-Space pinned tabs are not specified.'),None,'T96')
add('pinned-tab-home-url','Reset pinned tab to its home URL',TW,'A pinned or saved tab can be edited and returned to its original URL.',G('Not specified in any Dunton doc.'),None,'T44 T48 T97 T98')
add('collapse-pinned-tabs','Collapse pinned tabs',TW,'Collapse the pinned section of the sidebar with one click.',G('Not specified; depends on a sidebar tab UI Dunton does not have.'),None,'T105')
add('tab-auto-archive','Auto-archive and clean up tabs',TW,'Old or untouched tabs are archived automatically and can be recovered later.',G('Dunton Steward may propose cleanup, but no charter covers tab auto-archive.'),None,'T3 T15 T49')
add('clear-unpinned-tabs','Close all unpinned tabs',TW,'One button closes every tab that is not pinned.',G('Not specified in any Dunton doc.'),None,'T57 T106')
add('tab-folders','Tab folders',TW,'Organize tabs in nestable folders.',G('Dunton groups work by Project and Working Set, not by tab folders.'),None,'T4 T100 T103')
add('live-folders','Live folders',TW,'Folders that fill themselves from a feed such as GitHub pull requests or RSS.',G('No Dunton doc plans auto-populating folders.'),None,'T9 T55 T101 T102')
add('split-view','Split view',TW,'Show two or more tabs side by side in one window.',P(HEL,'The Aside parity map (row 22) lists split views under the Helium browser foundation.'),'split ?(view|screen)|tab tiling','T5 T14 T28 T38 T46 T50 T61 T66 T70 T71 T79 T81 T90 T114 T115 T116 T117')
add('tab-rename','Rename tabs',TW,'Give a tab a custom name.',G('Not specified in any Dunton doc.'),None,'T6 T18 T104')
add('custom-tab-icons','Custom tab icons and emoji',TW,'Pick an emoji or icon for a tab or folder.',G('Not specified in any Dunton doc.'),None,'T84 U79 U80')
add('mini-link-window','Mini window for quick links',TW,'Open a small separate window for one link, such as one opened from another app.',G('Dunton plans safe link routing and Glance, but not a mini window.'),None,'T7 T21 T43')
add('link-peek-preview','Peek link preview (Glance)',TW,'Preview a link in an overlay on top of the current page and keep or close it.',P(GLANCE,'Glance is a Dunton Browser feature charter.'),None,'T8 T22 T47 T112 T113')
add('tab-groups','Tab groups',TW,'Group tabs under a name and colour.',I(),'(new |add .* to )?(new )?tab group','T13 T31 T54 T65 T72 T86')
add('tab-stacks','Two-level tab stacks',TW,'Stack tabs into groups that contain further stacks.',G('Not specified in any Dunton doc.'),None,'T88')
add('ai-tab-grouping','AI tab grouping',TW,'A model suggests which open tabs belong together and names the groups.',G('The Steward proposes filing, but no charter covers AI tab grouping.'),None,'T39 T58 T63 T80 T85')
add('agent-tab-groups','Agent tabs separate from user tabs',TW,'An AI agent works in its own labelled tab group so the user can tell its tabs apart.',P(RUNS,'Browser agent runs charter covers isolated agent work.'),None,'T25 T36 T40')
add('close-duplicate-tabs','Close duplicate tabs',TW,'Close every tab that shows the same page as another.',G('Not specified in any Dunton doc.'),'close duplicate','T32')
add('tab-search','Tab search',TW,'Search and jump to any open tab.',I(),'search tabs','T16 T33 T60 T83 N28')
add('tab-hover-cards','Tab hover cards',TW,'Hovering a tab shows its title, URL and a preview.',I(),None,'T34')
add('active-tab-overflow-indicator','Selected tab overflow indicator',TW,'Show the active tab icon when it has scrolled out of view.',G('Not specified in any Dunton doc.'),None,'T56')
add('mru-tab-switching','Most-recently-used tab switching',TW,'Ctrl+Tab cycles tabs in the order you last used them.',I(),None,'T73 T109')
add('close-to-last-used-tab','Close to last-used tab',TW,'Closing a tab focuses the tab you used before it.',G('Not specified in any Dunton doc.'),None,'T107')
add('multi-select-tabs','Multi-select tabs',TW,'Select several tabs and act on them together.',I(),None,'T17 T45')
add('reopen-closed-tabs','Reopen closed tabs and windows',TW,'Bring back recently closed tabs or windows.',I(),'reopen (last )?closed (tab|window)|recently closed','T19 T94')
add('merge-windows','Merge all windows',TW,'Move every tab into one window.',I(),'merge all windows','T20')
add('shared-windows','Shared windows across Spaces',TW,'Several Mac windows show the same Spaces and sidebar.',G('Dunton ties each window to one Browser Context; shared windows are not planned.'),None,'T42')
add('window-sync','Window sync',TW,'Open windows keep their tabs in sync with each other.',G('Not specified in any Dunton doc.'),None,'T111')
add('tab-sleeping','Tab sleeping and memory saver',TW,'Idle tabs are unloaded or frozen to save memory and battery.',I(),None,'T23 T62 T67 T74 T89 S33')
add('lazy-restored-tabs','Lazy-loaded restored tabs',TW,'Restored tabs load only when you open them.',I(),None,'T75')
add('quit-guard','Warn before quitting with many tabs',TW,'Ask for confirmation before quitting with many tabs or active downloads.',G('Not specified in any Dunton doc.'),None,'T24')
add('web-apps','Install sites as web apps',TW,'Install a site as an app with its own window or Dock icon.',G('Not specified in any Dunton doc.'),'add to dock|install (page|site) as app|create shortcut','T35 P37 P51 P55')
add('mute-tab','Mute tab or site',TW,'Silence a noisy tab from its menu.',I(),'mute (this )?(tab|site)','T76')
add('copy-page-url','Copy page or tab URL',TW,'Copy the URL of a page or of selected tabs with one click.',G('Not specified in any Dunton doc.'),None,'T77 H11 N43')
add('back-to-opener','Back returns to opener tab',TW,'Pressing back in a tab opened from a link returns to or closes into the opener tab.',G('Not specified in any Dunton doc.'),None,'T78 T110')
add('tab-tools','Tab tools menu',TW,'A button or menu that collects tab-management actions.',G('Not specified in any Dunton doc.'),None,'T87 T92')
add('follower-tab','Follower tab',TW,'A tab that follows the content of another tab.',G('Not specified in any Dunton doc.'),None,'T91')
add('session-save-restore','Save and restore sessions',TW,'Save open tabs as a named session and restore it later.',P(CONT,'Project continuity loop restores a chosen Working Set across restart.'),None,'T93')
add('standard-tabs','Standard tabs and new tab',TW,'Normal multi-tab browsing with keyboard switching.',('has',STATUS,'Dunton for Chrome runs inside Chrome, which provides normal tabs.'),None,'T26')
add('duplicate-tab','Duplicate tab',TW,'Make a copy of the current tab.',I(),'duplicate tab','T108')
# ---- spaces
add('spaces-workspaces','Spaces / workspaces',SP,'Group tabs by purpose or project into named areas you can switch between.',P(CTX,'Named browsing spaces are specified in product/09; Projects generalize Arc-style Spaces.'),None,'S1 S5 S14 S18 S21 S23 S25')
add('space-switching','Switch between Spaces',SP,'Switch Space by shortcut, swipe, or menu, and reorder Spaces.',P(CTX,'Instant Project switching is part of the accepted direction.'),'^spaces$|(next|previous) space','S15 S27 S28 S29')
add('space-creation','Create a new Space quickly',SP,'A shortcut and faster flow for creating a Space.',G('Not specified in any Dunton doc.'),None,'S30 S31')
add('space-appearance','Space themes, icons and banners',SP,'Give each Space its own name, icon, colour or banner.',G('Not specified in any Dunton doc.'),None,'S26 U23')
add('space-link-routing','Route links to a Space',SP,'Links and domains open automatically in a chosen Space.',P(CTX,'RoutePlan and safe link handoff are accepted in ADR-0012.'),None,'S2 S34 S35')
add('space-launch-cli','Launch into a Space from the command line',SP,'A command-line option opens the browser in a chosen Space.',G('Not specified in any Dunton doc.'),None,'S36')
add('per-window-space-restore','Restore each window\'s Space',SP,'Session restore remembers which Space each window used.',P(CTX,'Identity-stable Windows are specified in product/09.'),None,'S32')
add('profiles','Browser profiles',SP,'Separate logins, history, extensions and settings per profile.',P(CTX,'Profile is a core Dunton primitive (ADR-0004, ADR-0012); the Chrome extension uses Chrome Profiles.'),'^profiles?$','S3 S7 S12 S17 S19 S22 S24')
add('profile-switch-shortcuts','Profile switch shortcuts',SP,'Switch profile with keyboard shortcuts or swipes.',G('Not specified in any Dunton doc.'),None,'S4')
add('profile-shared-data','Share data between profiles',SP,'Optionally share some data across profiles.',G('Dunton keeps Profiles as isolation boundaries; sharing is not planned.'),None,'S6')
add('containers','Containers (isolated logins)',SP,'Keep cookies and logins isolated between groups of tabs in one window.',P(PERS,'Profile-local Personas cover simultaneous site accounts (RFC-0009).'),None,'S10 S20 S37')
add('disposable-sessions','Disposable and private Spaces',SP,'Open a throwaway window or Space with temporary storage and no history.',P(EPH,'Private and Guest windows are specified in RFC-0007.'),'new private (window|tab)|private window|new incognito','T41 S16 S11')
add('agent-profile-routing','Profile routing of agent sessions',SP,'Choose which profile or account an agent session uses, across windows.',P(CTX,'Parity map row 23 lists profile-bound routing as covered on paper.'),None,'S8 S13')
add('cli-default-profile','Default profile for CLI',SP,'Set which profile command-line tools use by default.',G('Not specified in any Dunton doc.'),None,'S9')
# ---- navigation
add('command-bar','Command bar / palette',NS,'One box to search tabs, history, bookmarks and run browser commands.',P(ADR21,'The command box is a knowledge-aware intent surface (ADR-0021), later stage.'),'command (bar|palette)|quick commands','N1 N3 N19 N38 N40 N41 U58')
add('instant-links','Instant links from search',NS,'Search results open straight as links.',G('Not specified in any Dunton doc.'),None,'N2')
add('bangs','Bangs (search shortcuts)',NS,'Type !trigger and a query to search a specific site directly.',P(ADR26,'Dunton Bangs are accepted in ADR-0026, later stage.'),None,'N4 N30')
add('search-engine-choice','Search engine choice',NS,'Pick the default engine and add custom engines, per Space or private window.',I(),None,'N5 N20 N31 N32')
add('ai-search-in-address-bar','AI answers from the address bar',NS,'Ask an AI answer engine straight from the address bar.',P(ADR21,'Model-backed chat from the command box becomes a visible Thread (ADR-0021).'),None,'N10 N15 N18 N23')
add('independent-search-index','Own search index',NS,'A privacy-first search engine run by the browser maker.',G('Dunton is not planning a search service.'),None,'N12')
add('news-feed','News feed on start page',NS,'A personal news feed on the new tab page.',G('Not specified in any Dunton doc.'),None,'N13 R25')
add('nl-history-search','Natural-language history search',NS,'Ask in plain words to find something you visited.',G('Dunton avoids ambient browser-history access; only Project-bound recall is planned.'),None,'N14 N16')
add('nl-browser-commands','Natural-language browser commands',NS,'Tell the browser in plain words to manage tabs.',P(ADR21,'Exact human changes through the command box get Runtime receipts.'),None,'N17')
add('address-suggestions','Address bar suggestions and autocomplete',NS,'Suggest history, open tabs, bookmarks and sites as you type.',I(),None,'N6 N27 N42')
add('host-only-url-bar','Host-only URL bar',NS,'Show only the host in the address bar, full URL on hover.',G('Not specified in any Dunton doc.'),None,'N7')
add('find-in-page','Find in page',NS,'Search text on the current page.',I(),'^find( in page)?$','N8')
add('bookmarks','Bookmarks',NL,'Save pages and keep them in a bookmark bar or manager.',P(ADR25,'Profile-local bookmarks with a Library sidecar are accepted in ADR-0025, later stage.'),'^bookmarks$','N9 B3 B13 B15 B18 B28')
add('address-bar-calculator','Address bar calculator',NS,'Type a sum in the address bar and see the result.',G('Not specified in any Dunton doc.'),None,'N11 N26 N39')
add('unit-converter','Unit and currency converter',NS,'Convert units, currencies and time zones from the address bar.',G('Not specified in any Dunton doc.'),None,'N33')
add('os-image-search','Image search from desktop',NS,'A desktop search bar that searches by images.',G('Not specified in any Dunton doc.'),None,'N24')
add('local-http-addresses','Local addresses over http',NS,'Local network addresses open over plain http.',G('Not specified in any Dunton doc.'),None,'N22')
add('address-bar-actions','Address bar quick actions',NS,'Type a word like mute or translate to run an action.',G('Not specified; the command box is the closest planned surface.'),None,'N25')
add('visual-search','Visual search',NS,'Search with an image of something on the page.',G('Not specified in any Dunton doc.'),None,'N29')
add('start-page','Start page and speed dials',NS,'A customizable new tab page with favorites, wallpapers or effects.',G('Dunton\'s New Tab shows Project re-entry, not speed dials or wallpapers.'),None,'N34 U68 U5 U42')
add('mouse-gestures','Mouse gestures',NS,'Run browser actions by moving the mouse in a pattern.',G('Not specified in any Dunton doc.'),None,'N35')
add('keyboard-shortcuts','Rebindable keyboard shortcuts',UI,'Change the keyboard shortcut of any browser action.',G('Not specified in any Dunton doc.'),None,'N36 U8 U16 U24 U52 U91 U57')
add('spatial-navigation','Spatial navigation',NS,'Move around a page with arrow keys only.',G('Not specified in any Dunton doc.'),None,'N37')
add('link-hover-preview','Link hover preview',NS,'Hover a link to see where it leads.',G('Not specified; Glance is a click-driven preview.'),None,'N21')
# ---- ui
add('site-customization','Site customization (Boosts)',UI,'Change a site\'s look with custom CSS or JavaScript.',G('Site Lenses are read-only, source-anchored adapters (ADR-0016), not user CSS or JS.'),None,'U1')
add('auto-hide-ui','Auto-hide sidebar and toolbars',UI,'Hide the sidebar and bars until the pointer reaches the edge.',G('Not specified in any Dunton doc.'),None,'U2 U75 U83 U84 U85 U82 U49')
add('compact-ui-density','Compact UI density',UI,'Make the browser interface denser.',G('Not specified in any Dunton doc.'),None,'U14 U40')
add('frameless-mode','Frameless mode',UI,'Hide window frame and native window buttons for focused browsing.',G('Not specified in any Dunton doc.'),None,'U46 U47')
add('fullscreen-modes','Immersive fullscreen',UI,'macOS immersive full screen and Globe-F shortcut.',G('Not specified in any Dunton doc.'),'enter full screen|exit full screen','U48 U93')
add('page-zoom','Page zoom',UI,'Zoom pages in and out with presets and an indicator.',I(),'zoom (in|out)|actual size','U3 U43 U51 U77')
add('themes','Themes and wallpapers',UI,'Change browser colours, gradients, wallpapers and sounds.',G('Not specified in any Dunton doc.'),None,'U4 U54 U63 U64 U72 U73 U88 U94')
add('ai-theme-generator','AI theme generator',UI,'Describe a theme and a model builds it.',G('Not specified in any Dunton doc.'),None,'U33')
add('light-dark-appearance','Light and dark appearance',UI,'Follow the system light/dark setting or choose manually.',G('Not specified in any Dunton doc.'),None,'U7 U78')
add('native-macos-look','Native macOS look (Liquid Glass)',UI,'Use native macOS materials and design language.',G('Not specified in any Dunton doc.'),None,'U6 U56 U67 U92')
add('squircle-ui','Squircle UI refresh',UI,'Rounded squircle interface styling.',G('Not specified in any Dunton doc.'),None,'U89')
add('settings-page','Redesigned settings',UI,'Everyday settings up front, advanced behind.',G('Not specified in any Dunton doc.'),None,'U9 U41')
add('toolbar-customization','Toolbar customization',UI,'Add, remove or hide toolbar items and page actions.',G('Not specified in any Dunton doc.'),None,'U15 U18 U69 U71 U50')
add('layout-presets','Layout presets',UI,'Choose a ready-made arrangement of tabs, sidebar and toolbar.',G('Not specified in any Dunton doc.'),None,'U45 U74 U26')
add('accessibility-settings','Accessibility settings',UI,'A dedicated page for accessibility options.',I(),None,'U17')
add('onboarding','Onboarding and setup flow',UI,'A guided first-run or Getting Started experience.',G('Not specified in any Dunton doc beyond installer pairing.'),None,'U19 U25 U27 P45')
add('assistant-quick-access','Quick access to the assistant',"ai-chat",'Open the AI assistant from the menu bar or a keyboard shortcut.',P(HUD,'The extension HUD is user-summoned and sits fourth in the delivery queue.'),None,'U20 U21')
add('chat-sounds','Chat chimes',UI,'Sound cues for chat and brief events.',G('Not specified in any Dunton doc.'),None,'U28')
add('transition-polish','Smoother sidebar and split transitions',UI,'Less layout jump when the sidebar or split view changes.',G('Not specified in any Dunton doc.'),None,'U29')
add('external-dialog-shortcuts','Shortcuts in external app dialogs',UI,'Keyboard shortcuts keep working in dialogs from other apps.',G('Not specified in any Dunton doc.'),None,'U31')
add('assistant-mode-merged','Assistant mode folded into the browser',"ai-chat",'The AI mode is part of the browser instead of a separate mode.',P(ADR34,'Browser Shape (proposed) sets an Interface level plus per-feature AI switches.'),None,'U32')
add('read-aloud','Read aloud',UI,'Listen to web pages, PDFs and documents.',G('Not specified in any Dunton doc.'),None,'U34')
add('site-permissions-panel','Site permissions panel',"privacy-and-blocking",'One place to see and change a site\'s permissions and info.',G('Dunton\'s consent model covers Runs, not a per-site info panel.'),None,'U35 U87')
add('sidebar-web-panels','Sidebar apps and web panels',UI,'Pin any site or tool in a sidebar next to the page.',G('Dunton\'s own side panel exists, but user-added web panels are not planned.'),None,'B21 U37 U39')
add('spatial-interface','Spatial (Z-axis) interface',UI,'A concept interface that arranges work along a depth axis.',G('Not specified in any Dunton doc.'),None,'U38')
add('promo-nags-suppressed','Promotional nags suppressed',UI,'Remove vendor promotions and nags from the browser.',P(ADR27,'Endpoint cleanup and rebrand are part of the Helium fork plan (ADR-0027).'),None,'U44')
add('force-paste','Force paste',UI,'Paste into fields that block pasting.',G('Not specified in any Dunton doc.'),None,'U53')
add('context-menu-declutter','Simplified context menu',UI,'Remove clutter and vendor items from the context menu.',G('Not specified in any Dunton doc.'),None,'U55 U90')
add('computer-view-popout','Pop-out computer view and floating browser',"ai-agent",'Move the agent\'s computer view and browser into floating windows.',G('Not specified in any Dunton doc.'),None,'U59')
add('window-restore','Window size and position restore',UI,'Reopen the window where and how large it was.',G('Not specified in any Dunton doc.'),None,'U61')
add('ui-localization','Translated interface',UI,'The app interface is available in several languages.',G('Not specified in any Dunton doc.'),None,'U62')
add('chinese-text-conversion','Simplified/Traditional Chinese conversion',UI,'Convert selected Chinese text between scripts.',G('Not specified in any Dunton doc.'),None,'U66')
add('narrow-window-adaptation','Narrow-window UI adaptation',UI,'The interface adapts to narrow window widths.',G('Not specified in any Dunton doc.'),None,'U76')
add('tab-close-button-hover','Close buttons on hover',UI,'Tab close buttons appear on hover with separators.',G('Not specified in any Dunton doc.'),None,'U81')
add('window-drag-from-page','Drag window from page top',UI,'Move the window by dragging empty space at the top of the page.',G('Not specified in any Dunton doc.'),None,'U86')
add('swipe-navigation','Swipe navigation',UI,'Two-finger swipe goes back and forward.',G('Not specified in any Dunton doc.'),None,'U10')
add('math-rendering-chat','Math rendering in chat',"ai-chat",'Chat answers render TeX math.',G('Parity map row 29: rendering scope is unspecified.'),None,'U11')
add('diagram-zoom','Diagram zoom and pan in chat',"ai-chat",'Zoom, pan and full-screen Mermaid diagrams in chat.',G('Not specified in any Dunton doc.'),None,'U60')
add('stuck-task-troubleshooting','Stuck-task troubleshooting',"ai-agent",'Help for tasks that are waiting or stuck.',G('Not specified in any Dunton doc.'),None,'U12')
add('video-translation','Real-time video translation',RC,'Translate video audio live (retired by its maker).',G('Not specified in any Dunton doc.'),None,'U36')
# ---- notes
add('notes-pad','Notes',NL,'Jot notes from the browser sidebar or search bar.',P(ADR18,'Project Knowledge includes direct capture and note intake (ADR-0018), later stage.'),None,'B2 B20 B24')
add('web-collections','Collections and boards',NL,'Collect pages, screenshots and links into a board.',('has',STATUS,'Explicit web-resource capture into a Project is part of the shipped Chrome MVP; drawing boards are not.'),None,'B1 B12 H14')
add('project-workspaces','Projects / task workspaces',NL,'Group sites, files, chats and instructions into one working unit.',('has',STATUS,'The portable Project store and Project Home are implemented and tested.'),None,'B7 B14')
add('local-files-agent','Agent access to local files',NL,'The agent can work with files on your computer.',P(ADR22,'Native Project-file inspection and the Open Project Vault are accepted later-stage (ADR-0022).'),None,'B8')
add('file-upload-panel','Quick file upload panel',NL,'Pick files to upload from a side panel.',G('Not specified in any Dunton doc.'),None,'B16')
add('history-page','History page',NL,'Browse and clear browsing history.',G('Dunton Browser will inherit Chromium history, but no doc says so.'),'^history$|show (all )?history','B4')
add('history-statistics','History with visual statistics',NL,'History view with charts.',G('Not specified in any Dunton doc.'),None,'B25')
add('downloads','Downloads manager',NL,'Download panel with progress, pause and resume.',I(),'^downloads?$|show downloads','B5 B11 B19')
add('library','Library',NL,'One place for downloads, media, files and chats.',P(ADR25,'The Profile Library sidecar is accepted in ADR-0025, later stage.'),None,'B6 B26 B27')
add('reading-list','Reading list',NL,'Save pages to read later.',G('Not specified in any Dunton doc.'),'reading list','B9 B17')
add('attach-bookmarks-to-chat','Attach bookmarks to chat',"ai-chat",'Attach bookmarks to an AI conversation as context.',P(THR,'Project Threads converse over explicitly selected context.'),None,'B10')
add('dashboard','Dashboard',NL,'A control centre with mail, calendar and notes.',G('Not specified in any Dunton doc.'),None,'B22')
add('calendar','Built-in calendar',"integrations",'A private calendar inside the browser.',G('Not specified in any Dunton doc.'),None,'B23')
# ---- sharing
add('clean-link-copy','Clean link copy',SC,'Copy a link with tracking parameters removed.',G('Not specified in any Dunton doc.'),None,'H1')
add('native-share-sheet','Native share sheet',SC,'Share pages or tabs through the macOS share picker.',G('Not specified in any Dunton doc.'),'^share$','H2 H9')
add('enterprise-seats-sso','Teams, seats, SSO and roles',SC,'Invite teammates, set roles and sign in with SSO.',P(KD,'Organization and Team Knowledge Domains are accepted later-stage (ADR-0019); parity row 31 is partial.'),None,'H3 H7 H12')
add('video-calls','Built-in video calls',SC,'Private video calls inside the browser.',G('Not specified in any Dunton doc.'),None,'H4')
add('paid-publisher-access','Paid publisher content access',SC,'A subscription that unlocks publisher content.',G('Not specified in any Dunton doc.'),None,'H5')
add('send-to-device','Send tab or file to another device',SC,'Send links, files and notes between your devices.',G('Not specified in any Dunton doc.'),None,'H8 Y14 Y27')
add('qr-code-share','QR code sharing',SC,'Generate a QR code for a tab.',G('Not specified in any Dunton doc.'),None,'H10')
add('skills-marketplace-sharing','Share skills and connectors with a team',"ai-agent",'Publish skills and plugins to a team marketplace.',P(ADR14,'Forgehouse Crafts are reusable and installable (ADR-0014), very late.'),None,'H13')
add('ios-share-extension','iOS share extension',SC,'Open links in the browser from the iOS share sheet.',G('Not specified in any Dunton doc.'),None,'H6')
add('report-site-issue','Report a website issue',SC,'Report a broken site from the page menu.',G('Not specified in any Dunton doc.'),None,'H15')
add('shareable-space-links','Shareable links for Spaces',SC,'Share a Space, folder or split view with a link.',P(COMP,'Project Shares are accepted later-stage (ADR-0015).'),None,'H16')
# ---- reading
add('translate-page','Page translation',RC,'Translate a whole web page, often on-device.',G('Not specified in any Dunton doc.'),'^translate( to .*| this page)?$','U13 U22 U65 U70 R1 R9 R10 R18 R22 R26 R32')
add('selected-text-popover','Selected-text popover',RC,'Search popover for selected text.',G('Not specified in any Dunton doc.'),None,'R2')
add('region-select-for-ai','Lasso region select',RC,'Select a page region to send to the agent.',G('Parity map row 21: partial, not specified.'),None,'R3')
add('reader-mode','Reader mode',RC,'A distraction-free view of an article.',G('Only site-specific Lenses (Wikipedia, Hacker News) are planned, not a generic reader.'),'reader (mode|view)|show reader|speedreader|immersive reader','R4 R11 R13 R28')
add('declutter-pages','Declutter pages',RC,'Remove clutter and noise from web pages.',G('Not specified in any Dunton doc.'),None,'R23')
add('wayback-integration','Wayback Machine integration',RC,'Offer an archived copy on 404 pages.',G('Not specified in any Dunton doc.'),None,'R5')
add('image-transform-ai','AI image editing on the page',"ai-chat",'Edit page images by prompt.',G('Not specified in any Dunton doc.'),None,'R6')
add('page-summarization','Summarize page or video',"ai-chat",'Condense a page or video into a summary.',P(THR,'A Project Thread over selected context, and the Sweep research Run, cover summaries.'),None,'R7 R20')
add('save-page-archive','Save page as archive',RC,'Save a full page as MHTML or web archive.',G('Capture stores a resource, but no full-page archive format is specified.'),'save as|save page','R8')
add('slide-decks','Decks from context',"ai-chat",'Turn context into slide decks.',G('Not specified in any Dunton doc.'),None,'R12')
add('multimodal-output','Reports with charts, slides and files',"ai-chat",'The agent produces reports, charts, slides, spreadsheets or code.',G('Not specified in any Dunton doc.'),None,'R15')
add('structured-extraction','Structured data extraction',"ai-agent",'Extract structured data from pages and dropped files.',G('Not specified in any Dunton doc.'),None,'R16')
add('ai-link-preview','AI link preview',RC,'Preview a link with an on-device AI summary.',G('Not specified; Glance previews without AI summary.'),None,'R17')
add('pdf-viewer-editor','PDF viewer and editor',RC,'Read, annotate, sign, merge and summarize PDFs.',G('Chromium PDF viewing is not documented as inherited, and editing is not planned.'),None,'R14 R19 R31')
add('screenshot-capture','Screenshot and page capture',RC,'Capture a full page or area as an image.',G('Explicit capture exists for resources, but screenshots are not specified.'),'screenshot|capture','R21 R24 R30')
add('rss-feed-reader','RSS feed reader',RC,'Read RSS feeds inside the browser.',G('Not specified in any Dunton doc.'),None,'R29')
add('live-text','Live Text and Visual Look Up',RC,'Copy or translate text in images and look up objects.',G('Not specified in any Dunton doc.'),None,'R27')
# ---- media
add('picture-in-picture','Picture-in-Picture / video pop-out',MD,'Watch a video in a floating window above other windows.',I(),'picture.in.picture|pop.?out video|video popout','M1 M8 M12 M18 M20')
add('media-controls','Media controls and mini player',MD,'Control playing media from the sidebar or a mini player.',I(),None,'M2 M19')
add('cast','Cast',MD,'Cast a tab or video to another screen.',G('Not specified in any Dunton doc.'),'cast','M3')
add('proprietary-codecs','H.264 and AAC codecs',MD,'Play proprietary video and audio formats.',I(),None,'M4')
add('drm-playback','DRM playback',MD,'Play protected streaming video such as Netflix.',P(DRM,'RFC-0017 (proposed) sets a consent-gated Widevine posture.'),None,'M5 M6 M9')
add('playlist','Playlist',MD,'Save video and audio from pages into a playlist.',G('Not specified in any Dunton doc.'),None,'M7')
add('jpeg-xl','JPEG XL images',MD,'Support the JPEG XL image format.',G('Not specified in any Dunton doc.'),None,'M10')
add('hardware-av1','Hardware AV1 decoding',MD,'Use hardware to decode AV1 video and calls.',I(),None,'M11 M22')
add('lucid-mode','Lucid Mode',MD,'One-click video and image enhancement.',G('Not specified in any Dunton doc.'),None,'M13')
add('volume-booster','Volume booster',MD,'Raise tab volume up to five times.',G('Not specified in any Dunton doc.'),None,'M14')
add('sidebar-music-player','Music player in sidebar',MD,'Play Spotify, Deezer and podcasts from the sidebar.',G('Not specified in any Dunton doc.'),None,'M15')
add('multi-display-genlock','Multi-display video sync',MD,'Keep video in sync across several displays.',G('Not specified in any Dunton doc.'),None,'M16')
add('hdr-video','HDR video',MD,'Play 4K and HDR video.',I(),None,'M17 M21')
# ---- sync
add('browser-data-sync','Sync across devices',SY,'Sync tabs, bookmarks, settings and more between your devices.',P(SYNC,'Events, sync and branching is a spec; optional encrypted sync is listed in the Helium charter.'),None,'Y7 Y10 Y13 Y19 Y20 Y28 Y32')
add('e2e-encrypted-sync','End-to-end encrypted sync',SY,'Sync that only you can decrypt.',P(SYNC,'Sync architecture is specified, not built; encryption design is open.'),None,'Y1 Y5 Y23 Y31')
add('tabs-from-other-devices','Tabs from other devices',SY,'See and open tabs from your other devices, with Handoff.',G('Not specified in any Dunton doc.'),None,'Y3 Y29')
add('tab-sync-scope','Choose what tab data syncs',SY,'Sync only pinned tabs, or also normal tabs.',G('Not specified in any Dunton doc.'),None,'Y33 Y34')
add('import-browser-data','Import from other browsers',SY,'Bring bookmarks, history, passwords and Spaces from another browser.',P(PARITY,'Parity map row 24 expects the Helium/Chromium importer; to be verified on macOS.'),'^import( and export)?\\b|^import$','Y2 Y4 Y8 Y9 Y11 Y12 Y22')
add('password-manager','Password manager',SY,'Store and fill logins and show saved credentials.',('wont',BOUND,'Dunton never reads passwords or credentials; secrets stay behind the credential.use verb.'),None,'Y6 Y16 Y18 Y30')
add('passkeys','Passkeys',SY,'Passwordless sign-in.',G('Not specified in any Dunton doc.'),None,'Y15')
add('autofill','Autofill of documents and addresses',SY,'Autofill extra data types such as passports and licenses.',('wont',BOUND,'Dunton adds no form-value access to the extension; the browser autofill stays the host\'s.'),None,'Y17')
add('profile-backups','Local profile backups',SY,'Back up a profile locally and restore it.',P(HEL,'Data durability and backup tests are part of the Helium charter exit gates.'),None,'Y21 Y35')
add('import-ai-chats','Import AI chats and sessions',SY,'Import Claude conversations and Claude Code sessions.',G('Provider conversations are bound as Resources, but chat import is not planned.'),None,'Y24')
add('migrate-from-cowork','Migrate from another agent app',SY,'Bring skills and settings from another agent app.',G('Not specified in any Dunton doc.'),None,'Y25')
add('remote-cloud-sessions','Remote and cloud sessions',SY,'Run agent sessions in cloud sandboxes or on a remote host.',G('Parity map row 15: cloud handoff is in tension with local-first.'),None,'Y26')
# ---- platform
add('arc-novelty','Call Arc',PD,'A novelty feature for fun.',G('Not specified in any Dunton doc.'),None,'P1')
add('chromium-security-updates','Chromium security updates',PD,'Track Chromium and ship security fixes quickly.',P(HEL,'A security-rebase pipeline with a 24-hour emergency target is in the Helium charter.'),None,'P2 P31 P44')
add('product-lifecycle','Product maintenance and discontinuation',PD,'Public status of a product in maintenance or being retired.',G('Not specified in any Dunton doc.'),None,'P3 P5')
add('desktop-os-support','Windows and Linux builds',PD,'Run on Windows and Linux as well as macOS.',P(HEL,'The Helium charter adds Linux and Windows only after macOS is stable.'),None,'P4 P34 P40 P43 P46 P48 P59')
add('macos-native-app','macOS native app',PD,'A Mac app for Apple Silicon and older macOS versions.',P(ADR27,'The first Dunton Browser target is a pinned macOS Apple Silicon derivative.'),None,'P14 P33 P54')
add('mobile-apps','Mobile and tablet apps',PD,'Apps for iPhone, iPad, Android or Chromebook.',G('Not specified in any Dunton doc.'),None,'P17 P19 P20 P25 P27')
add('web-notifications','Web notifications',PD,'Sites can show notifications.',G('Not specified in any Dunton doc.'),None,'P6 P30')
add('default-browser','Default browser',PD,'Set the app as the default browser.',P(CTX,'Safe link handoff in a default-browser role is part of product/09.'),None,'P7 P23 P53')
add('launch-at-login','Launch at login',PD,'Start the app when you log in.',G('Not specified in any Dunton doc.'),None,'P38 P58')
add('auto-update','Automatic updates',PD,'Quiet updates with release notes.',P(HEL,'Dunton owns the updater, keys, feed and rollback (Helium charter).'),None,'P8 P12 P24 P35 P42')
add('distribution-packaging','DMG and Homebrew distribution',PD,'Install through a signed DMG or Homebrew.',P(HEL,'Signed, notarized alpha packaging is in the Helium charter.'),None,'P9 P28')
add('enterprise-policy','Enterprise policy and MDM',PD,'Managed-browser policies and enterprise support cycles.',G('Not specified in any Dunton doc.'),None,'P10 P39 P57')
add('open-source-licence','Open source licence',PD,'Publish the source under an open licence.',P(ADR27,'GPL source release is part of the Helium fork plan (ADR-0027).'),None,'P11 P18 P29')
add('beta-channel','Early access and beta channel',PD,'Try upcoming features before general release.',G('Not specified in any Dunton doc.'),None,'P13 P50')
add('pricing-plans','Pricing, plans and subscriptions',PD,'Free and paid tiers, credits and in-app plan management.',G('No pricing model is documented.'),None,'P15 P26 P32 P36 P41')
add('minimal-build-variant','Minimal paid build',PD,'A paid minimalist build with only core protections.',G('Not specified in any Dunton doc.'),None,'P16')
add('regional-gating','Regional and language gating',PD,'Features limited to some countries and languages.',G('Not specified in any Dunton doc.'),None,'P21')
add('chrome-only-support','Chrome-only support',PD,'Works only on Google Chrome among Chromium browsers.',('has',STATUS,'Dunton for Chrome ships as an MV3 extension; other Chromium hosts need per-browser validation.'),None,'P22')
add('battery-performance','Battery saver and performance',PD,'Extend laptop battery life and load faster.',I(),None,'P49 P52')
add('self-hosting','Self-hosting the control plane',PD,'Host the team control plane and web app yourself.',G('Not specified in any Dunton doc.'),None,'P47')
add('arcade-game','Built-in game',PD,'A built-in arcade game.',G('Not specified in any Dunton doc.'),None,'P56')

# ---- build
ids=[x['id'] for x in F]; assert len(ids)==len(set(ids)),[i for i in ids if ids.count(i)>1]
cats='tabs-and-windows spaces-and-profiles navigation-and-search ai-chat ai-agent ai-memory automation privacy-and-blocking media-and-drm reading-and-capture sync-and-portability developer-and-extensions notes-and-library sharing-and-collaboration platform-and-distribution ui-and-accessibility integrations'.split()
seen=collections.Counter(); out=[]
for x in F:
    assert x['category'] in cats,x['id']
    for k in x['m']: seen[k]+=1
    if x['menu']: re.compile(x['menu'],re.I)
    if x['ref']:
        assert os.path.exists(BASE+'/'+x['ref']),x['ref']
    out.append(dict(id=x['id'],name=x['name'],category=x['category'],summary=x['summary'],
      members=[dict(competitor=rows[k][0],name=rows[k][1]) for k in x['m']],
      dunton=dict(status=x['st'],ref=x['ref'],note=x['note']),menuPattern=x['menu']))
missing=[k for k in rows if seen[k]!=1]; print('rows',len(rows),'not exactly once:',[(k,seen[k],rows.get(k)) for k in missing],[k for k in seen if k not in rows])
json.dump({'features':out},open(BASE+'/.work/competitors/catalog/shell.json','w'),indent=1,ensure_ascii=False)
print(len(out)); print(collections.Counter(o['category'] for o in out)); print(collections.Counter(o['dunton']['status'] for o in out))
