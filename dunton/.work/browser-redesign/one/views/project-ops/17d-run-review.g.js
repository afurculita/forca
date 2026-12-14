// Astra g · The next useful sentence. Run output is always issued by core.
(() => {
  const ID = '17d-run-review', esc = DuntonKit.esc;
  const sessions = new Map(); // A dialog changes slots and remounts the view; keep its proposal intact.
  const labels = {
    rest:'Scoped composer', handoff:'Command handoff', sources:'Choose captured sources', payload:'Inspect payload',
    permitted:'Payload permitted', 'egress-denied':'Payload denied', 'shared-reference':'Select an exact publication',
    grant:'Review Run permission', 'grant-denied':'Permission denied', queued:'Queued', running:'Running',
    reconnecting:'Reconnecting', 'reconnecting-r415':'Reconnect the live Runtime Run', attention:'Needs attention',
    canceled:'Canceled', revoked:'Revoked', expired:'Expired', failed:'Malformed output', validating:'Validation pending',
    result:'Cited result', citation:'Captured finding reference', knowledge:'Knowledge Change Set', 'edit-proposal':'Edit proposed finding',
    'save-confirm':'Confirm local write', 'write-pending':'Awaiting local receipt', receipt:'Run receipt',
    coding:'Coding review', evidence:'Validation evidence', 'stale-base':'Code base changed', 'attachment-unavailable':'Attachment unavailable',
    'merge-confirm':'Confirm merge', 'discard-confirm':'Confirm discard', 'merge-pending':'Awaiting merge receipt',
    'browser-request':'Browser action request', 'browser-denied':'Browser access denied', 'browser-expired':'Browser access expired',
    'browser-revoked':'Browser access revoked', permission:'Recorded permission', retry:'New bounded Run proposal',
  };
  const dialogs = new Set(['save-confirm','merge-confirm','discard-confirm']);
  const codeStates = new Set(['coding','evidence','stale-base','attachment-unavailable','merge-confirm','discard-confirm','merge-pending']);
  const draftStates = new Set(['rest','handoff','sources','payload','permitted','egress-denied','shared-reference','grant','grant-denied','retry']);
  const btn = (act, text, primary = false) => `<button type="button" class="dk-btn ${primary ? 'dk-primary' : 'dk-quiet'}" data-act="${act}">${esc(text)}</button>`;
  const content = text => `<span data-heft="content">${esc(text)}</span>`;
  const actions = (...items) => `<div class="pg-actions">${items.join('')}</div>`;
  const p = text => `<p>${esc(text)}</p>`;
  const facts = rows => `<dl class="pg-facts">${rows.map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`;

  Dunton.view({
    id:ID, variant:'g', name:'The next useful sentence', familiar:'new',
    states:Object.entries(labels).map(([id,label])=>({id,label})), quietState:'rest', taskState:'result',
    // No needsAI guard: the core guard advertises the disabled feature. Gate the exact feature below instead.
    slot:{ default:'page', 'save-confirm':'dialog', 'merge-confirm':'dialog', 'discard-confirm':'dialog' },
    layouts: ['strip','vtabs','onerow','sidebar'], settings:['ai.acts'], keys:['Escape'], shared:['astra.project-ops.css'],
    mount(ctx) {
      const key = ctx.contextIds;
      let m = sessions.get(key);
      if (!m) {
        m = { question:ctx.data.runs.find(r=>r.id==='r-412')?.title ?? '', selected:[1,2], tray:[1,2], history:[],
          publication:null, proposal:ctx.data.knowledge.find(k=>k.kind==='proposal')?.title ?? '', state:'rest', record:'r-412', fresh:false, revision:0, grantRevision:null };
        sessions.set(key,m);
      }
      const resources = () => run()?.project==='halden'?ctx.data.knowledge.map((item,index)=>({ ...item,index })).filter(item=>[1,2,3,5].includes(item.index)):[];
      const selected = () => resources().filter(item=>m.selected.includes(item.index));
      const options = () => {
        const ex=ctx.settings.explain('ai.acts');
        const names=['Runs',ctx.ai.on('scheduled')?'schedules':null,ctx.ai.on('outside')?'outside agents':null].filter(Boolean).join(', ');
        const menu=[{heading:`${names}: ${ex.text}`}];
        if (ctx.project?.id===project()?.id) menu.push({label:'Turn off Runs for this Project',note:`This Project only · ${ctx.settings.explain('ai.acts',{scope:'project'}).source}`,setting:'ai.acts',scope:'project'});
        menu.push({label:`Turn off Runs for ${ctx.profile.name}`,note:`All Projects using ${ctx.profile.name} · ${ctx.settings.explain('ai.acts',{scope:'profile'}).source}`,setting:'ai.acts',scope:'profile'});
        ctx.openMenu(menu,{ at:ctx.root.querySelector('[data-act="options"]'),label:'Run options',onPick:item=>{
          ctx.settings.set('ai.acts',false,{scope:item.scope,silent:true});
          ctx.announce('The setting is off. Any stop confirmation remains in Project activity.');
          ctx.go('03-home');
        }});
      };
      const run = () => ctx.data.runs.find(r=>r.id===m.record);
      const project = () => ctx.data.projects.find(x=>x.id===run()?.project);
      // These records are requested in R-project-ops-g-1. Unknown authority is never fabricated.
      const detail = () => ctx.data.projectOps?.runs?.[run()?.id];
      const scope = () => {
        if (run()?.kind==='coding') return p(detail()?.visibility ?? 'The exact code Root and frozen base are unavailable. No merge can be approved.');
        if (!draftStates.has(m.state)) return p(detail()?.visibility ?? `This Run selected ${run()?.sources ?? 0} items. Its exact frozen selection and permission record are unavailable.`);
        const names=m.publication ? ` Including ${m.publication.title} v${m.publication.v} from ${m.publication.domain}.` : '';
        return p(`This Run sees: this Project + ${selected().length+(m.publication?1:0)} items you picked.${names} Nothing else from other Projects or libraries.`)+p('Project context: name and objective only.');
      };
      const invalidate = () => { m.grantRevision=null; m.revision++; };
      const remember = () => ({state:m.state,record:m.record,scroll:ctx.root.scrollTop,action:document.activeElement?.dataset?.act});
      const go = state => { m.history.push(remember()); m.navigating=state;ctx.go(ID,{variant:'g',state}); };
      const back = () => {
        const previous=m.history.pop();
        if (!previous) { ctx.go('03-home'); return; }
        m.returnTo=previous;m.record=previous.record;m.navigating=previous.state;ctx.go(ID,{variant:'g',state:previous.state});
      };
      const sourceList = (tray=false) => `<ul class="pg-list">${resources().filter(x=>tray||m.selected.includes(x.index)).map(x=>`<li>${tray?`<label><input type="checkbox" data-source="${x.index}" ${m.tray.includes(x.index)?'checked':''}> `:''}${content(x.title)}${tray?'</label>':''}<span class="pg-meta" data-text="meta">${esc(x.meta)}</span></li>`).join('')}</ul>`;
      const header = () => dialogs.has(m.state)?`<h2 tabindex="-1">${esc(labels[m.state])}</h2>`:`<h1 tabindex="-1">${content(project()?.name ?? '')}</h1><h2 tabindex="-1">${esc(labels[m.state])}</h2><div class="pg-actions">${btn('back','Back')}<button type="button" class="dk-btn dk-quiet" data-act="options" data-setting-entry="ai.acts" aria-haspopup="menu">Run options</button></div>`;
      const canStart = () => {
        const d=detail(), names=selected().map(x=>x.title).sort();
        return !!(d?.payload && d?.executor && d?.limit && d?.read && d?.write && d?.egress && d?.credentials && d?.browser && d?.baseRevision && d?.question===m.question && JSON.stringify(d?.selection?.slice().sort())===JSON.stringify(names) && !m.publication);
      };
      const frozen = () => `<p>${content(run()?.title ?? '')} · ${content(run()?.id ?? '')}</p>${scope()}${detail()?facts([
        ['Executor',detail().executor],['Limit',detail().limit],['May read',detail().read],['May change',detail().write],
        ['Send to',detail().egress],['Credentials',detail().credentials],['Browser',detail().browser],
      ].filter(([,v])=>v!=null)):p('Execution and external writes require a valid recorded permission.')} ${actions(btn('permission','Inspect permission'))}`;
      const body = () => {
        const s=m.state, d=detail();
        if ((s==='rest'||s==='handoff'||s==='retry')&&run()?.project!=='halden') return p('This is a new bounded proposal. The originating selection and current base must be loaded before review.')+`<p>${content(run()?.title ?? '')}</p>`+scope()+p('The exact source snapshot is unavailable. No items from another Project have been substituted.')+actions(btn('permission','Inspect previous permission'));
        if (s==='rest'||s==='handoff'||s==='retry') return (s==='retry'?p('This is a new bounded proposal. The previous Run remains unchanged; a fresh base and permission are required.'):s==='handoff'?p('Your question and selected items are ready. Nothing sent.'):'')+
          `<p data-heft="content">${esc(project()?.objective ?? '')}</p>${scope()}<label class="pg-field">What should this Run do?<textarea data-question>${esc(m.question)}</textarea></label>`+
          `<p>${selected().length+(m.publication?1:0)} selected items</p>${sourceList()}${m.publication?p(`${m.publication.title} v${m.publication.v} · ${m.publication.domain}`):''}`+
          actions(btn('sources','Choose sources'),btn('grant','Review permission',true));
        if (s==='sources') return p('Select captured Project Knowledge for this Run. The current tab is not read.')+sourceList(true)+actions(btn('payload','Inspect what will be sent'), btn('shared-reference','Choose a published version'), btn('use-sources',`Use these ${m.tray.length} items`,true));
        if (s==='shared-reference') {
          const domain=ctx.data.domains[0], rule=domain.rules[0], version=rule.versions.at(-1);
          return p('Only the exact version you select is added. A whole library is never included.')+`<label class="pg-field"><input type="checkbox" data-publication ${m.pickPublication?'checked':''}> ${content(rule.title)} · v${version.v} · ${content(domain.name)}</label><p>Published ${esc(version.at)}. A valid Project Knowledge Link is required before sending.</p>`+actions(btn('add-publication','Add selection'),btn('back','Cancel'));
        }
        if (s==='payload') return scope()+sourceList()+`<h3>Project context</h3><p>${content(project()?.name ?? '')}</p><p>${content(project()?.objective ?? '')}</p>`+p('Exact source bytes, recipient and policy validation are not available. Nothing has been sent.')+actions(btn('back','Return to review'));
        if (s==='permitted') return p('Selected items passed the payload guard. Final permission is still required.')+scope()+actions(btn('payload','Read exact payload'),btn('grant','Review permission'));
        if (s==='egress-denied') return p('A selected client document cannot leave this Mac. No Run started.')+sourceList()+actions(btn('sources','Remove the restricted source'));
        if (s==='grant') {
          const ready = canStart();
          return scope()+sourceList()+facts([['Read','Selected items; Project name and objective'],['Changes','Proposals only'],['Execute',d?.executor ?? 'Executor and model not available'],['Limit',d?.limit ?? 'Cost and expiry not available'],['Send to',d?.egress ?? 'Recipient and exact payload not available'],['Credentials',d?.credentials ?? 'None requested'],['Browser','None'],['External writes','None']])+
            (ready?'':p('Permission cannot be approved until the missing facts are available. Your draft is kept.'))+
            actions(btn('payload','Inspect payload'),btn('grant-denied','Cancel'),...(ready?[btn('start','Start Run',true)]:[]));
        }
        if (s==='grant-denied') return p('Permission denied. No Run started. Draft kept.')+actions(btn('rest','Edit proposal'));
        const statuses={queued:'Queued. Permission recorded; execution has not started.',running:'Reading selected sources. Work continues only within the recorded permission.',reconnecting:'Reconnecting to the same live Run. Last confirmed work is preserved.','reconnecting-r415':'Reconnecting to the same live Run. Last confirmed: 3 of 5 sources read.',attention:'Waiting for your decision. Nothing further sent.',canceled:'Stopped at your request. Confirmed work is kept.',revoked:'Permission withdrawn. Confirmed output is kept.',expired:'Permission expired. Confirmed output is kept.',failed:'Output could not be validated. No changes saved.',validating:'Checking the returned result. No changes saved.'};
        if (statuses[s]) return frozen()+p(statuses[s])+actions(...(['queued','running','reconnecting','reconnecting-r415'].includes(s)?[btn('stop','Stop')]:s==='attention'?[btn('permission','Review need')]:['revoked','expired','failed'].includes(s)?[btn('retry','Review new Run'),btn('receipt','View receipt')]:[btn('receipt',s==='validating'?'View progress':'View receipt')]));
        if (s==='result') return frozen()+p('Returned result: three findings and one proposed change. Its validation record is unavailable.')+'<div data-output></div>'+actions(btn('cite-1','Source for finding 1'),btn('cite-2','Source for finding 2'),btn('cite-3','Source for finding 3'))+p('Unsupported statements cannot be saved as source-backed findings.')+actions(btn('knowledge','Review proposed change'),btn('receipt','View receipt'));
        if (s==='citation') {
          const source=m.citation===2||m.citation===3?ctx.data.knowledgeStates.find(x=>x.id==='ks-3'):ctx.data.knowledge[1];
          return `<h3>Captured finding</h3><p>${content(source.title)}</p><p>${content(source.meta)}</p>`+p('Original captured source bytes are unavailable. This saved finding is a summary; the Run output is not the source.')+actions(btn('back','Return to the finding'));
        }
        if (s==='knowledge') return frozen()+p('Accepted text stays active until you confirm a change.')+'<div data-output></div>'+actions(btn('save-confirm','Accept proposal'),btn('edit-proposal','Edit proposal'),btn('reject','Reject'),btn('defer','Decide later'));
        if (s==='edit-proposal') return `<label class="pg-field">Proposed finding<textarea data-proposal>${esc(m.proposal)}</textarea></label>`+p('This edits the proposal only. The accepted version stays active.')+actions(btn('save-confirm','Review edited proposal'),btn('back','Cancel'));
        if (s==='save-confirm') return p(`Save this finding to ${project()?.name ?? 'this Project'}?`)+p(m.proposal)+p(d?.baseRevision?`Current accepted revision: ${d.baseRevision}. A Runtime receipt confirms the write.`:'Accepted base revision is unavailable. No change can be saved.')+actions(btn('back','Cancel'),...(d?.baseRevision?[btn('write','Save finding',true)]:[]));
        if (s==='write-pending'||s==='merge-pending') return p('Your decision is waiting for Runtime confirmation. The accepted Project is unchanged until a receipt arrives.')+actions(btn('receipt','Inspect receipt'),btn('back','Return to review'));
        if (s==='permission') return frozenPermission();
        if (s==='receipt') return `<p>${content(run()?.title ?? '')} · ${content(run()?.id ?? '')}</p>`+(d?.receipt?facts(Object.entries(d.receipt)):p('The exact Run receipt is unavailable. Completion, cost and local writes cannot be confirmed from the output alone.'))+actions(btn('back','Return to Run'));
        if (codeStates.has(s)) {
          const r=run();
          if (s==='merge-confirm'||s==='discard-confirm') return p(s==='merge-confirm'?'Merge this exact Change Set?':'Discard this Run’s proposed code changes?')+facts([['Run',r.id],['Branch',d?.branch ?? 'Unavailable'],['Base',d?.baseRevision ?? 'Unavailable'],['Target',d?.target ?? 'Unavailable']])+p('An exact, validated comparison and receipt are required.')+actions(btn('back','Cancel'),...(d?.baseRevision&&d?.target&&d?.branch?[btn('merge-pending',s==='merge-confirm'?'Confirm merge':'Discard changes',true)]:[]));
          if (s==='evidence') return `<p>${content(r.title)} · ${content(r.id)}</p>`+facts(r.checks.map(x=>[x.name,x.result]))+p('Check results are executor-reported. Runtime validation and the exact diff are not available.')+actions(btn('back','Return to code review'));
          if (s==='stale-base') return frozen()+p('The target branch changed. Review a fresh comparison; the previous approval is invalid.')+actions(btn('coding','Review a new comparison'));
          if (s==='attachment-unavailable') return frozen()+p('The Code Environment attachment is unavailable. Changes are kept; no other Root will be substituted.')+actions(btn('repair-attachment','Repair attachment'),btn('receipt','Inspect receipt'));
          return frozen()+facts([['Code Environment',d?.environment ?? 'Attachment details unavailable'],['Root',d?.root ?? 'Unavailable'],['Frozen base',d?.baseRevision ?? 'Unavailable'],['Branch / target',d?.branch&&d?.target?`${d.branch} → ${d.target}`:'Unavailable'],['Changes',`${r.diff.added} lines added; ${r.diff.removed} removed`]])+`<ul class="pg-list">${r.files.map(f=>`<li>${content(f)}</li>`).join('')}</ul>`+p('The exact unified diff is unavailable. Review cannot authorize a merge yet.')+actions(btn('evidence','Inspect evidence'),btn('validate','Validate'),btn('merge-confirm','Review merge'),btn('discard-confirm','Discard changes'));
        }
        if (s==='browser-request') return frozen()+p('This Run asks to read two selected pages using Studio sign-ins. Browser access needs its own permission.')+actions(btn('access','Review request'));
        if (s.startsWith('browser-')) return frozen()+p(`Browser access ${s==='browser-denied'?'denied':s==='browser-expired'?'expired':'withdrawn'}. Selected-source work is preserved; human sign-ins remain inaccessible.`)+actions(btn('receipt','View receipt'),btn('access','Review new request'));
        return '';
      };
      const frozenPermission = () => `<p>${content(run()?.title ?? '')} · ${content(run()?.id ?? '')}</p>`+scope()+(detail()?facts(Object.entries(detail()).filter(([,v])=>typeof v==='string')):p('The immutable permission record is unavailable. No additional access can be inferred.'))+actions(btn('back','Return to Run'));
      let firstRender=true;
      const draw = (focus=false) => {
        if (!ctx.ai.on('runs')) { ctx.root.replaceChildren(); return; }
        const active=document.activeElement, focusKey=active&&ctx.root.contains(active)?active.dataset.act:null;
        const selection=active?.matches('[data-question],[data-proposal]')?{field:active.hasAttribute('data-question')?'data-question':'data-proposal',start:active.selectionStart,end:active.selectionEnd}:null;
        const scroll=ctx.root.scrollTop;
        ctx.root.setAttribute('aria-label',labels[m.state]);
        ctx.root.innerHTML=`<section class="pg pg-run" data-ai-feature="runs">${header()}${body()}</section>`;
        const out=ctx.root.querySelector('[data-output]');
        if (out) {
          const all=ctx.data.runOutputs['r-412'];
          const blocks=m.state==='result'?all:[all[3]];
          out.append(ctx.contentRegion('run-output',{blocks}));
        }
        if (selection) { const field=ctx.root.querySelector(`[${selection.field}]`); field?.focus(); field?.setSelectionRange(selection.start,selection.end); }
        else if (focus) ctx.root.querySelector('h2')?.focus();
        else if (focusKey) [...ctx.root.querySelectorAll('[data-act]')].find(x=>x.dataset.act===focusKey)?.focus();
        ctx.root.scrollTop=focus?0:scroll;
        if (m.returnTo) { const t=m.returnTo; m.returnTo=null; [...ctx.root.querySelectorAll('[data-act]')].find(x=>x.dataset.act===t.action)?.focus(); ctx.root.scrollTop=t.scroll; }
      };
      ctx.root.addEventListener('input',e=>{
        if(e.target.hasAttribute('data-question')) {m.question=e.target.value;invalidate();}
        if(e.target.hasAttribute('data-proposal')) m.proposal=e.target.value;
      },{signal:ctx.signal});
      ctx.root.addEventListener('keydown',e=>{
        if(e.key!=='Tab'||!dialogs.has(m.state))return;
        const items=[...ctx.root.querySelectorAll('button:not([disabled]),input:not([disabled]),textarea,select,[tabindex="0"]')];
        const first=items[0],last=items.at(-1),at=document.activeElement;
        if(!first)return;
        if(e.shiftKey&&(at===first||!items.includes(at))){e.preventDefault();last.focus();}
        else if(!e.shiftKey&&(at===last||!items.includes(at))){e.preventDefault();first.focus();}
      },{signal:ctx.signal});
      ctx.root.addEventListener('change',e=>{
        if(e.target.hasAttribute('data-source')) {
          const i=Number(e.target.dataset.source); m.tray=e.target.checked?[...new Set([...m.tray,i])]:m.tray.filter(x=>x!==i);
          const b=ctx.root.querySelector('[data-act="use-sources"]'); if(b)b.textContent=`Use these ${m.tray.length} items`;
        }
        if(e.target.hasAttribute('data-publication'))m.pickPublication=e.target.checked;
      },{signal:ctx.signal});
      ctx.root.addEventListener('click',e=>{
        const b=e.target.closest('[data-act]');if(!b)return; const act=b.dataset.act;
        if(act==='back')return back(); if(act==='options')return options();
        if(act.startsWith('cite-')){m.citation=Number(act.slice(5));return go('citation');}
        if(act==='sources')m.tray=[...m.selected];
        if(act==='payload'&&m.state==='sources'){m.selected=[...m.tray];invalidate();}
        if(act==='use-sources'){m.selected=[...m.tray];invalidate();return go('rest');}
        if(act==='add-publication'){
          if(m.pickPublication){const dom=ctx.data.domains[0],r=dom.rules[0];m.publication={domain:dom.name,title:r.title,v:r.versions.at(-1).v};invalidate();}
          return go('rest');
        }
        if(act==='start'){if(!canStart())return; m.grantRevision=m.revision;return go('queued');}
        if(act==='stop'){ctx.announce('Stop requested. Waiting for confirmation.');ctx.toast('Stop requested. Confirmed work is kept.');return go('attention');}
        if(act==='write')return go('write-pending');
        if(act==='reject'||act==='defer'){m.disposition=act;return go('write-pending');}
        if(act==='access')return ctx.go('51-lease-grant');
        if(act==='validate'){ctx.toast('Validation requested for this exact Run. No result confirmed.');return go('evidence');}
        if(act==='repair-attachment'){ctx.toast('The original attachment is still unavailable. Changes are kept.');return;}
        if(act==='retry'){m.fresh=true;m.question=run()?.title ?? '';invalidate();}
        if(labels[act])return go(act);
      },{signal:ctx.signal});
      return {
        setState(state){
          const changed=m.state!==state;
          if(!firstRender&&!changed)return;
          if(codeStates.has(state))m.record='r-418';
          else if(state==='reconnecting-r415')m.record='r-415';
          else if(!m.navigating&&changed)m.record='r-412';
          m.navigating=null;m.state=state;
          if(state==='sources'&&changed)m.tray=[...m.selected];
          draw(firstRender||changed||dialogs.has(state));firstRender=false;
          if(!ctx.ai.on('runs'))queueMicrotask(()=>{if(!ctx.signal.aborted)ctx.go('03-home');});
        },
        update(){if(!ctx.ai.on('runs')){ctx.root.replaceChildren();ctx.go('03-home');return;}draw();},
        unmount(){ctx.root.removeAttribute('aria-label');},
        onKey(combo){if(combo==='Escape'&&dialogs.has(m.state)){back();return true;}return false;},
      };
    },
  });
})();
