// Astra · bounded local files. Opening, finding and comparing never select Run context.
(() => {
  const E=DuntonKit.esc,C=t=>`<span data-heft="content">${E(t)}</span>`;
  const B=(act,label,primary=false)=>`<button type="button" class="dk-btn ${primary?'dk-primary':'dk-quiet'}" data-act="${E(act)}">${E(label)}</button>`;
  const A=(...b)=>`<div class="pg-actions">${b.join('')}</div>`;
  const models=new Map();
  const states={rest:'Browse Project files',unavailable:'Files unavailable','read-only':'Read-only location','no-root':'No watched folder',locations:'Choose one location',folder:'Browse one folder',search:'Literal text search',glob:'Relative-path pattern',preview:'Bounded text preview',image:'Bounded image preview',compare:'Compare revisions','unsupported-pdf':'PDF preview unavailable','unsupported-notebook':'Notebook preview unavailable','unsupported-office':'Office preview unavailable','unsupported-archive':'Archive preview unavailable','unsupported-binary':'Binary preview unavailable','unsupported-encoding':'Encoding unsupported','unsupported-large':'Text exceeds preview cap',watching:'Watching · clean','watch-approval':'Approve bounded watch',applied:'Known file revision applied',discovered:'New file discovered','adopt-approval':'Adopt one note',semantic:'Accepted decision edit',protected:'Protected field edit',conflict:'Difficult · concurrent changes',merge:'Prepare a merged proposal','merge-review':'Review merged proposal','merge-approval':'Confirm merged proposal','stale-base':'Accepted revision changed',moved:'File may have moved','folder-moved':'Project folder moved',missing:'File missing',duplicate:'Duplicate identity',invalid:'Outside selected folder','unsupported-reconcile':'Unsupported reconciliation','editor-unavailable':'Editor unavailable',editors:'Choose an installed editor','new-note':'New note','note-approval':'Confirm note','review-approval':'Confirm decision change',reviewed:'Reviewed receipt',paused:'Watching paused',receipt:'Inspect receipt',recovery:'Choose recovery',confirmation:'Confirm exact recovery',handoff:'Native handoff',pending:'Awaiting Runtime receipt',external:'Left external'};
  states['decision-comparison']='Compare decision proposal';
  const dialogs=['watch-approval','adopt-approval','merge-approval','note-approval','review-approval','confirmation'];
  Dunton.view({id:'26-vault',variant:'g',name:'The next useful sentence',familiar:'new',states:Object.entries(states).map(([id,label])=>({id,label})),quietState:'rest',taskState:'conflict',slot:{default:'page',...Object.fromEntries(dialogs.map(id=>[id,'dialog']))},layouts: ['strip','vtabs','onerow','sidebar'],settings:[],shared:['astra.project-ops.css'],keys:['Escape'],
    mount(ctx){
      if(!models.has(ctx.contextIds))models.set(ctx.contextIds,{state:'rest',location:'Project folder',folder:'',path:'Halden/notes/liveness.md',q:'liveness',mode:'text',merged:null,note:'',history:[],recovery:'Restore file',pending:'',handoff:'',editor:'',selected:null});
      const m=models.get(ctx.contextIds);
      let rendered=false;
      const v=()=>ctx.data.vault,project=()=>ctx.data.projects.find(p=>p.id==='halden');
      const entries=()=>v().listing.filter(f=>f.path.startsWith('Halden/'));
      const rel=p=>p.replace(/^Halden\//,'');
      const relative=()=>rel(m.path);
      const goto=(state,remember=true)=>{if(remember)m.history.push({state:m.state,focus:document.activeElement?.dataset?.act,scroll:ctx.root.scrollTop});ctx.go('26-vault',{variant:'g',state});};
      const back=()=>{const p=m.history.pop();if(!p)return ctx.go('26-vault',{variant:'g',state:'rest'});ctx.go('26-vault',{variant:'g',state:p.state});requestAnimationFrame(()=>{const root=document.querySelector('[data-view="26-vault"][data-variant="g"]');[...(root?.querySelectorAll('[data-act]')??[])].find(b=>b.dataset.act===p.focus)?.focus();if(root)root.scrollTop=p.scroll;});};
      const row=(act,label)=>`<li>${B(act,label)}</li>`;
      const locpath=path=>`<p>${E(m.location)} / ${E(rel(path))}</p>`;
      const fileList=files=>`<ul class="pg-list" aria-label="Files in ${E(m.location)}">${files.map(f=>row(`file:${f.path}`,`${rel(f.path)} · ${f.kind}`)).join('')}</ul>`;
      const previewBody=path=>v().bodies[path]??'';
      const native=(what)=>{m.handoff=what;goto('handoff');};
      const pending=text=>{m.pending=text;goto('pending');};
      const unsupported={ 'unsupported-pdf':['research/KYC requirements v2.pdf','PDF','2.4 MB','PDF preview is not supported.'], 'unsupported-notebook':['selected notebook','Notebook','Size unavailable','Notebook preview is not supported.'], 'unsupported-office':['selected office document','Office document','Size unavailable','Office preview is not supported.'], 'unsupported-archive':['selected archive','Archive','Size unavailable','Archives cannot be previewed here.'], 'unsupported-binary':['flows/onboarding-v3.fig','Binary','18 MB','Binary preview is not supported.'], 'unsupported-encoding':['copy/consent-screen-copy.md','Text','4 KB','The text encoding is not supported.'], 'unsupported-large':['selected text file','Text','Above the Runtime preview cap','The file exceeds the permitted preview size.'] };
      const render=()=>{const s=m.state;let body='';
        if(s==='rest'||s==='folder'){
          const folders=[...new Set(entries().map(f=>rel(f.path).split('/')[0]))];
          body=`<p>${E(m.location)} · source revision unavailable.</p>${A(B('locations','Choose location'),B('search','Find in folder'))}`;
          if(m.location!=='Project folder')body+='<p>This attached location has no available listing. Project files are not substituted for it.</p>';
          else if(s==='rest')body+=`<ul class="pg-list" aria-label="Project folders">${folders.map(f=>row(`folder:${f}`,`${f}/`)).join('')}</ul>`;
          else body+=fileList(entries().filter(f=>rel(f.path).startsWith(m.folder+'/')));
          body+=A(B('show-folder','Open project folder'));
        }
        if(s==='unavailable')body=`<p>Project files are unavailable on this device. Your Project is kept.</p>${A(B('inspect-project','Inspect Project'),B('export','Export portable Project'))}`;
        if(s==='read-only')body=`<p>Reference files are read-only.</p>${A(B('show-folder','Show folder'), B('browse-readonly','Browse files',true))}`;
        if(s==='no-root')body=`<p>No folder is watched for this Project.</p>${A(B('rest','Browse Project files'),B('watch-approval','Watch a folder in this Project',true))}`;
        if(s==='locations')body=`<p>Browse one named location. Search stays inside it.</p>${A(B('location-code','Code Environment attachment'), B('location-reference','Reference files · read-only'), B('location-project','Project folder',true))}`;
        if(s==='search'||s==='glob'){
          const query=m.q.trim().toLowerCase();
          const safe=!query.includes('..')&&!query.startsWith('/')&&!query.includes('~');
          const escaped=query.replace(/[.+^${}()|[\]\\]/g,'\\$&').replace(/\*/g,'.*').replace(/\?/g,'.');
          const hits=safe&&m.location==='Project folder'?entries().filter(f=>m.mode==='glob'?new RegExp('^'+escaped+'$','i').test(rel(f.path)):(rel(f.path)+' '+previewBody(f.path)).toLowerCase().includes(query)):[];
          body=`<form class="pg-search"><label class="pg-field">Find in ${E(m.location)}<input name="q" value="${E(m.q)}" autocomplete="off"></label><div class="pg-choice" role="group" aria-label="Search kind"><label><input type="radio" name="mode" value="text" ${m.mode==='text'?'checked':''}>Text</label><label><input type="radio" name="mode" value="glob" ${m.mode==='glob'?'checked':''}>File pattern</label></div>${B('find','Find',true)}</form>${safe?(hits.length?fileList(hits):'<p>No matching files in this location.</p>'):'<p>Use a relative path inside this location.</p>'}`;
        }
        if(s==='preview')body=`${locpath(m.path)}<p>UTF-8 text · bounded preview.</p><div class="pg-file-body">${previewBody(m.path)?E(previewBody(m.path)):'This file has no readable text preview.'}</div>${A(B('compare','Compare revisions'),...(m.location==='Project folder'?[B('open-editor','Open in editor')]:[]))}`;
        if(s==='image')body=`<p>${E(m.location)} / flows/welcome-screen.png · PNG, 1.2 MB.</p><p>The bounded image is unavailable. The file has not been decoded.</p>${A(B('show-file','Show file'),B('open-editor','Open in editor'))}`;
        if(s==='compare')body=m.path===v().conflict.path?`${locpath(m.path)}<p>Exact revision identifiers are unavailable.</p><dl class="pg-facts"><dt>Before</dt><dd>${E(v().conflict.base)}</dd><dt>After</dt><dd>${E(v().conflict.mine)}</dd></dl>${A(B('open-editor','Open in editor'))}`:`${locpath(m.path)}<p>The previous accepted version is unavailable. No other file is used for this comparison.</p>${A(B('preview','Return to file'))}`;
        if(unsupported[s]){const[path,type,size,reason]=unsupported[s];body=`<p>${E(m.location)} / ${E(path)} · ${E(type)}, ${E(size)}.</p><p>${E(reason)}</p>${path.startsWith('selected ')?'<p>The exact file and its size are unavailable. Return to the selected location.</p>':A(B('show-file','Show file'),B('open-editor','Open in editor'))}`;}
        if(s==='watching')body=`<p>Project folder: watching notes/. No changes to review.</p><p>Note bodies are editable. Accepted decisions and protected Project records need review.</p>${A(B('open-editor','Open in editor'),B('pause','Pause watching'),B('new-note','New note',true))}`;
        if(s==='watch-approval')body=`<p>Watch notes/ inside the Project folder?</p><p>Read local changes to note files only. Known note bodies may update after base and hash checks. Semantic and protected edits stay pending review.</p>${A(B('back','Cancel'),B('watch','Watch notes/',true))}`;
        if(s==='applied')body=`<p>An update from a local file was reported for ${E(relative())}.</p><p>The content receipt is unavailable. The accepted version remains until validation is confirmed.</p>${A(B('file-receipt','View file receipt'))}`;
        if(s==='discovered')body=`<p>${C(v().new[0])} is outside Project Knowledge.</p>${A(B('preview-new','Preview file'), B('external','Leave external'), B('adopt-approval','Adopt as note',true))}`;
        if(s==='adopt-approval')body=`<p>Adopt ${C(v().new[0])} as one Project note?</p><p>Text becomes a note Resource. It creates no accepted decisions, tasks, instructions or permissions.</p>${A(B('back','Cancel'),B('adopt','Adopt note',true))}`;
        if(s==='semantic')body=`<p>Local edit proposes changing an accepted decision.</p>${locpath(v().decisionEdit.path)}<p>The exact base revision is unavailable. Accepted version stays.</p>${A(B('decision-compare','Compare proposal'), B('reject','Reject'), B('defer','Decide later'), B('review-approval','Review change',true))}`;
        if(s==='decision-comparison')body=`${locpath(v().decisionEdit.path)}<dl class="pg-facts"><dt>Accepted</dt><dd>${E(v().decisionEdit.before)}</dd><dt>External proposal</dt><dd>${E(v().decisionEdit.after)}</dd></dl>${A(B('reject','Reject'), B('defer','Decide later'), B('review-approval','Review change',true))}`;
        if(s==='protected')body=`<p>A local file proposes changing a protected Project field. The accepted version stays.</p><p>Policy, permissions and destination data require their dedicated review.</p>${A(B('inspect-project','Open Project review'),B('reject','Reject'),B('defer','Decide later'))}`;
        if(s==='conflict')body=`<p>${E(rel(v().conflict.path))} changed in Dunton and your editor. The accepted base text is shown below.</p><dl class="pg-facts"><dt>Base</dt><dd>${E(v().conflict.base)}</dd><dt>Dunton</dt><dd>${E(v().conflict.mine)}</dd><dt>External file</dt><dd>${E(v().conflict.theirs)}</dd></dl>${A(B('restore','Review restoration'), B('defer','Decide later'), B('merge','Prepare merged version',true))}`;
        if(s==='merge')body=`<p>Prepare a proposal for ${E(rel(v().conflict.path))}. The accepted version stays.</p><label class="pg-field">Merged proposal<textarea name="merged" rows="5">${E(m.merged??v().conflict.mine)}</textarea></label>${A(B('merge-review','Compare with accepted version',true))}`;
        if(s==='merge-review')body=`<p>${E(rel(v().conflict.path))} · current accepted text.</p><dl class="pg-facts"><dt>Accepted</dt><dd>${E(v().conflict.mine)}</dd><dt>Your proposal</dt><dd>${E(m.merged??v().conflict.mine)}</dd></dl>${A(B('merge','Edit proposal'),B('merge-approval','Review merge',true))}`;
        if(s==='merge-approval')body=`<p>Save your merged proposal for ${E(rel(v().conflict.path))}?</p><p>The exact base revision must be verified before saving.</p>${A(B('back','Cancel'),B('save-merge','Save merged version',true))}`;
        if(s==='stale-base')body=`<p>The accepted revision changed after this comparison. Your proposal is kept.</p>${A(B('merge-review','Review a new comparison',true))}`;
        if(s==='moved')body=`<p>${E(relative())} may have moved. Nothing relinked.</p><p>The accepted mapping remains until relative path, stable identity and hash agree.</p>${A(B('compare','Compare identity'), B('external','Leave external'), B('relink','Review relink',true))}`;
        if(s==='folder-moved')body=`<p>Project folder moved. The accepted Project is kept.</p>${A(B('locate-folder','Locate Project folder',true))}`;
        if(s==='missing')body=`<p>${C(v().missing[0])} is missing on disk. Accepted version kept.</p>${A(B('locate-file','Locate file'), B('recovery','More recovery options'), B('restore','Review restoration',true))}`;
        if(s==='duplicate')body=`<p>The selected file duplicates a known note. Neither changed.</p>${A(B('compare','Compare files'), B('external','Leave external'), B('copy-new','Adopt as a new note',true))}`;
        if(s==='invalid')body=`<p>${E(relative())} points outside the selected folder. Not read.</p>${A(B('repair-link','Repair file link'),B('external','Leave external'))}`;
        if(s==='unsupported-reconcile')body=`<p>${E(relative())} has an unsupported encoding. Not applied.</p>${A(B('open-editor','Open in editor'),B('external','Leave external'))}`;
        if(s==='editor-unavailable')body=`<p>The selected editor is unavailable. Your files are unchanged.</p>${A(B('show-folder','Show project folder'), B('editors','Choose installed editor',true))}`;
        if(s==='editors')body=`<p>No supported editor has been confirmed on this device.</p>${A(B('show-folder','Show project folder'),B('rest','Return to files'))}`;
        if(s==='new-note')body=`<p>Create one note inside Project folder / notes/.</p><label class="pg-field">Note name<input name="note" value="${E(m.note)}" placeholder="Meeting notes.md"></label>${A(B('note-approval','Review new note',true))}`;
        if(s==='note-approval')body=`<p>Create notes/${E(m.note||'Untitled.md')}?</p><p>Only a Markdown note is created. Existing files are never replaced.</p>${A(B('back','Cancel'),B('create-note','Create note',true))}`;
        if(s==='review-approval')body=`<p>Accept the decision change in ${E(rel(v().decisionEdit.path))}?</p><p>Source: external local file. Revision validation is required before acceptance.</p><p>${E(v().decisionEdit.after)}</p>${A(B('back','Cancel'),B('accept-decision','Accept decision change',true))}`;
        if(s==='reviewed')body=`<p>A reviewed decision change was reported. Its receipt details are unavailable.</p><p>No revision or approval identifier is inferred.</p>${A(B('receipt','Inspect receipt'))}`;
        if(s==='paused')body=`<p>Watching notes/ paused on this device. Pending changes kept.</p>${A(B('semantic','Review pending changes'), B('reopen','Reopen watched folder',true))}`;
        if(s==='receipt')body=`<p>${E(relative())} · Project folder.</p><dl class="pg-facts"><dt>Attribution</dt><dd>External local file · local watch</dd><dt>Content revision</dt><dd>Confirmation details unavailable</dd><dt>Base and current hashes</dt><dd>Receipt details are unavailable; no hash is inferred.</dd><dt>Semantic changes</dt><dd>Require a separate reviewed change receipt</dd></dl>${A(B('rest','Return to files'))}`;
        if(s==='recovery')body=`<p>Choose what happens to ${E(relative())}. Nothing changes until reviewed.</p>${A(B('detach','Detach mapping'),B('archive','Archive note'),B('delete','Delete note'))}`;
        if(s==='confirmation')body=`<p>${E(m.recovery)}: ${E(relative())} in Project folder?</p><p>${m.recovery==='Delete note'?'Deletes this note after base verification. Source bytes remain available for recovery.':m.recovery==='Detach mapping'?'Stops linking this file to its Project record. The accepted record remains.':m.recovery==='Archive note'?'Archives this note in the Project. The local source file remains.':m.recovery==='Relink file'?'Only the exact identity-matched relative file mapping changes.':m.recovery==='Copy as new note'?'Creates a separate note identity. The existing note stays.':'Restores the last accepted revision to this exact file. Conflicting bytes are kept for recovery.'}</p>${A(B('back','Cancel'),B('confirm-recovery',m.recovery,true))}`;
        if(s==='handoff')body=`<p>${E(m.handoff)}</p><p>Waiting for the native file service. Your Project is unchanged.</p>${A(B('rest','Return to files'),B('editor-unavailable','Handoff unavailable'))}`;
        if(s==='pending')body=`<p>${E(m.pending||'Waiting for the Project service to confirm the exact change.')}</p><p>The accepted revision stays active until its receipt is confirmed.</p>${A(B('receipt','Inspect receipt details'),B('rest','Return to files'))}`;
        if(s==='external')body=`<p>The file remains external. No Project record changed.</p>${A(B('rest','Return to files'))}`;
        ctx.root.setAttribute('aria-label',states[s]);
        ctx.root.innerHTML=`<section class="pg pg-vault">${dialogs.includes(s)?'':B('back','Back')}<h1 tabindex="-1">${C(project().name)}</h1><h2 tabindex="-1">${E(states[s])}</h2>${body}</section>`;
        [...ctx.root.querySelectorAll('.pg-list button')].forEach((b,i)=>b.tabIndex=i===0?0:-1);
      };
      ctx.root.addEventListener('keydown',e=>{if(e.key!=='Tab'||!(dialogs.includes(m.state)))return;const items=[...ctx.root.querySelectorAll('button:not([disabled]),input:not([disabled]),textarea,select,[tabindex="0"]')],first=items[0],last=items.at(-1),active=document.activeElement;if(!first)return;if(e.shiftKey&&(active===first||!items.includes(active))){e.preventDefault();last.focus();}else if(!e.shiftKey&&(active===last||!items.includes(active))){e.preventDefault();first.focus();}}, {signal:ctx.signal});
      ctx.root.addEventListener('input',e=>{if(['q','merged','note'].includes(e.target.name))m[e.target.name]=e.target.value;}, {signal:ctx.signal});
      ctx.root.addEventListener('change',e=>{if(e.target.name==='mode'){m.mode=e.target.value;goto(m.mode==='glob'?'glob':'search');}}, {signal:ctx.signal});
      ctx.root.addEventListener('submit',e=>{e.preventDefault();render();ctx.root.querySelector('[name=q]')?.focus();}, {signal:ctx.signal});
      ctx.root.addEventListener('keydown',e=>{const list=e.target.closest('.pg-list');if(!list)return;const rows=[...list.querySelectorAll('button')],i=rows.indexOf(e.target);let n;if(e.key==='ArrowDown')n=(i+1)%rows.length;if(e.key==='ArrowUp')n=(i+rows.length-1)%rows.length;if(e.key==='Home')n=0;if(e.key==='End')n=rows.length-1;if(n!==undefined){e.preventDefault();rows.forEach((b,j)=>b.tabIndex=j===n?0:-1);rows[n]?.focus();}}, {signal:ctx.signal});
      ctx.root.addEventListener('click',e=>{const act=e.target.closest('[data-act]')?.dataset.act;if(!act)return;
        if(act==='back')return back();
        if(act.startsWith('folder:')){m.folder=act.slice(7);return goto('folder');}
        if(act.startsWith('file:')){m.path=act.slice(5);return goto('preview');}
        if(act==='find'){render();ctx.root.querySelector('[name=q]')?.focus();return;}
        if(act==='location-project'){m.location='Project folder';return goto('rest');}
        if(act==='location-reference'||act==='browse-readonly'){m.location='Reference files';return goto('rest');}
        if(act==='location-code'){m.location='Code Environment attachment';return goto('unavailable');}
        if(act==='open-editor')return native(`Open ${m.location} / ${relative()} in the selected editor.`);
        if(act==='show-folder')return native(`Reveal ${m.location}.`);
        if(act==='show-file')return native(`Reveal ${m.location} / ${relative()}.`);
        if(act==='inspect-project')return ctx.go('17-workbench',{});
        if(act==='export')return ctx.go('25-export-sync',{variant:'g',state:'portable'});
        if(act==='watch')return pending('Read/watch access for Project folder / notes/ awaits its exact confirmation.');
        if(act==='pause'){ctx.announce('Watching notes/ paused on this device. Pending changes kept.');return goto('paused');}
        if(act==='reopen')return pending('Rescan requested for the same Project folder / notes/. Pending semantic changes remain uncommitted.');
        if(act==='preview-new'){m.path=v().new[0];return goto('preview');}
        if(act==='adopt')return pending('Registering one external Markdown file as a note Resource. No accepted knowledge is inferred from its prose.');
        if(act==='decision-compare'){m.path=v().decisionEdit.path;return goto('decision-comparison');}
        if(act==='accept-decision')return pending('The decision Change Set is awaiting revision and source checks.');
        if(act==='reject'||act==='defer')return pending(act==='reject'?'Rejection recorded as a pending disposition. The accepted version stays.':'Decision deferred. The accepted version and pending proposal are kept.');
        if(act==='save-merge')return pending('The merged proposal is awaiting a fresh accepted-base comparison.');
        if(act==='file-receipt')return goto('receipt');
        if(act==='note-approval'){if(!m.note.trim()||/[\/\\]|\.\./.test(m.note)){ctx.announce('Enter one note name inside notes/.');ctx.root.querySelector('[name=note]')?.focus();return;}if(!m.note.toLowerCase().endsWith('.md'))m.note+='.md';return goto('note-approval');}
        if(act==='create-note')return pending(`Creating notes/${m.note||'Untitled.md'} only if the filename is unused.`);
        if(['restore','relink','detach','archive','delete','copy-new'].includes(act)){m.recovery={restore:'Restore file',relink:'Relink file',detach:'Detach mapping',archive:'Archive note',delete:'Delete note','copy-new':'Copy as new note'}[act];return goto('confirmation');}
        if(act==='confirm-recovery')return pending(`${m.recovery} requested for ${relative()}. Identity and base verification must finish first.`);
        if(['locate-folder','locate-file','repair-link'].includes(act))return native(`${{ 'locate-folder':'Locate the canonical Project folder', 'locate-file':'Locate the missing file inside the selected location','repair-link':'Repair the file link inside the selected location'}[act]}. No replacement is accepted automatically.`);
        if(states[act])return goto(act);
      }, {signal:ctx.signal});
      return {setState(s){if(rendered&&m.state===s)return;rendered=true;m.state=s;if(s==='glob'){m.mode='glob';if(m.q==='liveness')m.q='notes/*.md';}if(['conflict','merge','merge-review','merge-approval'].includes(s))m.path=v().conflict.path;if(['semantic','decision-comparison','review-approval','reviewed'].includes(s))m.path=v().decisionEdit.path;if(s==='missing')m.path=v().missing[0];if(['discovered','adopt-approval'].includes(s))m.path=v().new[0];if(s==='image')m.path='Halden/flows/welcome-screen.png';if(unsupported[s])m.path='Halden/'+unsupported[s][0];render();ctx.root.querySelector('h2')?.focus();},update(){const el=ctx.root.contains(document.activeElement)?document.activeElement:null,act=el?.dataset?.act,name=el?.name,value=el?.value,start=el?.selectionStart,end=el?.selectionEnd,scroll=ctx.root.scrollTop;render();const n=act?[...ctx.root.querySelectorAll('[data-act]')].find(x=>x.dataset.act===act):name?[...ctx.root.querySelectorAll('[name]')].find(x=>x.name===name&&(x.type!=='radio'||x.value===value)):null;n?.focus();if(typeof start==='number')n?.setSelectionRange?.(start,end);ctx.root.scrollTop=scroll;},unmount(){ctx.root.removeAttribute('aria-label');},onKey(key){if(key==='Escape'&&dialogs.includes(m.state)){back();return true;}return false;}};
    }
  });
})();
