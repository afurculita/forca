// Dunton demo data — the three real contexts (House / Interviews / Product work). Never lorem.
window.HUD_DATA={
engine:'Codex',project:'House',brief:'Kitchen Flooring',hotkey:'⌘⇧S',
sources:[
{id:'s1',title:'Rigid Core LVP — Oak Mist 7 mm',origin:'plankmfg.com',size:'54 KB',icon:'file-text'},
{id:'s2',title:'Engineered oak — Coastal collection',origin:'oakandplank.com',size:'61 KB',icon:'file-text'},
{id:'s3',title:'Underfloor heating with rigid core?',origin:'flooringforum.com',size:'112 KB',icon:'globe'},
{id:'s4',title:'Wear layer guide — what 20 mil means',origin:'flooringsupply.com',size:'48 KB',icon:'file-text'},
{id:'s5',title:'Oak Mist LVP — $3.84/sq ft',origin:'floorsdirect.com',size:'39 KB',icon:'globe',removable:true},
{id:'s6',title:'Oak Mist LVP — $4.12/sq ft',origin:'bigboxretail.com',size:'44 KB',icon:'globe',removable:true},
{id:'s7',title:'Oak Mist LVP — $3.10/sq ft (clearance)',origin:'clearancefloors.com',size:'36 KB',icon:'globe'},
{id:'s8',title:'Installation guide — floating click-lock (PDF)',origin:'plankmfg.com',size:'2.1 MB',icon:'file-text'},
{id:'s9',title:'LVP vs engineered oak in kitchens — 2026 roundup',origin:'housereviews.com',size:'88 KB',icon:'globe'},
{id:'s10',title:'Moisture ratings compared',origin:'flooringsupply.com',size:'41 KB',icon:'file-text'}],
suggestion:'2 retailer tabs list the same product — toss the dupes?',
stages:[{id:'read',label:'read'},{id:'syn',label:'synthesize'},{id:'cite',label:'cite'}],
runNotes:['reading 3 of 8 · flooringforum.com','reading 7 of 8 · housereviews.com','synthesizing · price comparison','citing · 8 sources → 11 quotes'],
summary:'Rigid-core LVP is the stronger kitchen fit: comparable look to the engineered oak shortlist, better moisture ratings, and $1.90–2.60/sq ft cheaper across listings. The open risk is underfloor-heating compatibility, which no manufacturer page addresses for the shortlisted lines.',
claims:[
{id:'c1',status:'supported',claim:'LVP lands at $3.10–4.12/sq ft across the three retailer listings; engineered oak starts at $5.70.',citations:[5,7,2]},
{id:'c2',status:'supported',claim:'Both shortlisted LVP lines carry a 20 mil wear layer — the residential-plus rating.',citations:[1,4]},
{id:'c3',status:'unverified',claim:'Underfloor heating compatibility is unverified: the forum thread predates the 2025 spec revision.',citations:[3]}],
quotes:[
{id:'q1',quote:'Rigid core rates a residential wear layer of 20 mil or higher.',cite:{index:4,title:'Wear layer guide',origin:'flooringsupply.com'}},
{id:'q2',quote:'Click-lock floating installation is rated over radiant systems up to 27 °C surface temperature.',cite:{index:8,title:'Installation guide',origin:'plankmfg.com'}}],
openQuestions:['Underfloor heating compatibility for Oak Mist 7 mm — 27 °C limit vs our system spec.','Clearance listing ($3.10) — verify stock for 42 m².'],
diff:{target:'Brief · Kitchen Flooring — Summary',summary:'+8 sources',lines:[
{kind:'ctx',text:'Comparing LVP and engineered oak for the kitchen.'},
{kind:'del',text:'No pricing gathered yet.'},
{kind:'add',text:'LVP lands at $3.10–4.12/sq ft across three retailers; oak starts at $5.70.'},
{kind:'add',text:'Open: underfloor heating compatibility (2 questions).'}]},
writes:[{icon:'plus',text:'8 sources with 11 quotes'},{icon:'pencil',text:'Summary — 1 paragraph'},{icon:'plus',text:'2 open questions'}],
receipt:{counts:'8 sources · 1 summary · 2 open questions',brief:'Kitchen Flooring',time:'21:42 · notion.so/kitchen-flooring'},
interviews:{project:'Interviews',brief:'Acme interview prep — infra questions round 2',chip:'These sources look like Interviews / Acme prep — switch?'},
productWork:{project:'Product work',brief:'SDK evaluation',resume:'Resume: SDK comparison · concluded "benchmark bias" · 2 days ago'}
};
