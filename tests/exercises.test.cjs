'use strict';
// DOM adapters and synthetic media exercise failure paths, not real form or rights verification.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'app.js'),'utf8'),dataSource=fs.readFileSync(path.join(root,'data.js'),'utf8');
const Data=require('../data.js'),plans=vm.runInNewContext('('+source.match(/^const P=(.+);$/m)[1]+')'),data=Data.create(plans),NOW=Date.parse('2026-12-04T06:00:00Z');
const copy=x=>JSON.parse(JSON.stringify(x));
class Storage{
 constructor(s){this.value=JSON.stringify(s);this.fail=false;this.writes=0}
 getItem(k){return k==='fittrack-v2'?this.value:null}
 setItem(k,v){assert.equal(k,'fittrack-v2');if(this.fail){const e=new Error('quota');e.name='QuotaExceededError';throw e}this.value=v;this.writes++}
 state(){return JSON.parse(this.value)}
}
function state(){const s=data.blank(new Date(NOW));s.draft=data.createProgramDraft(s,'bodybuilding-5','chest',{id:'active',now:NOW-600000});s.timer=data.startTimer(s,0,null,NOW);return s}
function app(initial=state(),fixture=null){
 const store=new Storage(initial),nodes=new Map(),listeners={},prompts=[];let serial=0;
 class Clock extends Date{constructor(...a){super(...(a.length?a:[NOW]))}static now(){return NOW}}
 const node=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',hidden:true,files:[],setAttribute(k,v){this[k]=v}});return nodes.get(id)};
 const ctx={Date:Clock,console,Blob,localStorage:store,navigator:{},crypto:{randomUUID:()=> 'id-'+(++serial)},document:{querySelector:node,addEventListener:(k,f)=>(listeners[k]??=[]).push(f),createElement:()=>({click(){}})},setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,clearInterval(){},confirm:()=>true,prompt:()=>prompts.shift()??null,URL:{createObjectURL:()=>'',revokeObjectURL(){}}};
 vm.createContext(ctx);vm.runInContext(dataSource,ctx);
 // Test-only fake approval. No such media is registered or shipped by the application.
 if(fixture){const create=ctx.FitTrackData.create;ctx.FitTrackData.create=p=>{const d=create(p),guide=d.exerciseGuide;d.exerciseGuide=raw=>{const g=guide(raw);return g?{...g,media:fixture}:null};return d}}
 vm.runInContext(source,ctx);
 return {store,node,prompts,html:()=>node('#app').innerHTML,async click(dataset,button=null){for(const f of listeners.click)await f({target:{closest:()=>button||{dataset}}})},
 field(f,value,i=0,j=0){for(const fn of listeners.input)fn({target:{dataset:{f,i:String(i),j:String(j)},type:f==='done'?'checkbox':'number',value,checked:value,validity:{badInput:false}}})},
 filter(id,value,type='input'){for(const fn of listeners[type]||[])fn({target:{id,value,dataset:{}}})},
 event(type,target){for(const fn of listeners[type]||[])fn({type,target})}};
}
test('All built-in exercises, aliases, replacements and template-library movements resolve to one of 33 guides',()=>{
 const entries=data.exercises();assert.equal(entries.length,33);assert.equal(new Set(entries.map(e=>e.id)).size,33);
 for(const p of data.programs())for(const session of p.sessions)for(const e of session.definition.ex){const g=data.exerciseGuide(e);assert.ok(g,e.name);assert.equal(g.id,data.equivalentId(e.id));assert.equal(e.sets,3)}
 for(const e of entries)assert.ok(data.exerciseGuide(e));assert.equal(data.exerciseGuide(data.builtin('D').ex[3]).id,Data.exerciseId('Biceps curl'));
});
test('Canonical IDs and A-E snapshots are unchanged by guidance lookup',()=>{
 for(const code of ['A','B','C','D','E']){const d=data.builtin(code),before=JSON.stringify(d);for(const e of d.ex){assert.equal(e.id,Data.exerciseId(e.name));data.exerciseGuide(e)}assert.equal(JSON.stringify(d),before)}
 assert.equal(data.equivalentId(Data.exerciseId('Flat Barbell Bench Press')),Data.exerciseId('Flat bench press'));
});
test('Every guide has distinct setup/execution, breathing, mistakes, safety, equipment, muscles, rest and registered alternatives',()=>{
 const starts=new Set(),executions=new Set();
 for(const e of data.exercises()){
   const g=data.exerciseGuide(e);for(const key of ['primary','secondary','start','execution','breathing','mistakes','safety','equipment'])assert.ok(typeof g[key]==='string'&&g[key].length>3,e.name+' '+key);
   starts.add(g.start);executions.add(g.execution);assert.equal(g.rest,e.rest);assert.ok(g.alternatives.length||g.alternativeNote);for(const id of g.alternatives)assert.ok(data.exercises().some(x=>x.id===id));
 }
 assert.equal(starts.size,33);assert.equal(executions.size,33);
});
test('Actual coverage is two verified local videos and every registered file exists',()=>{
 let media=0;for(const e of data.exercises()){const m=data.exerciseGuide(e).media;if(m.path){media++;assert.ok(fs.existsSync(path.join(root,m.path)));assert.equal(m.status,'verified');assert.ok(m.license&&m.source)}else{assert.equal(m.kind,'none');assert.equal(m.status,'missing');assert.equal(m.source,null);assert.equal(m.license,null)}}
 assert.equal(media,2); // Intentional Phase 5C coverage update; fallback assertions remain for unmapped entries.
});
test('Asset inventory lists every canonical ID and records actual coverage, source decisions, license and manual review',()=>{
 const md=fs.readFileSync(path.join(root,'EXERCISE_ASSETS.md'),'utf8');for(const e of data.exercises())assert.ok(md.includes('`'+e.id+'`'));
 assert.match(md,/33/);assert.match(md,/2\/33/);assert.match(md,/4,652,794 bytes/);assert.match(md,/license: N\/A/);assert.match(md,/qualified trainer/i);assert.match(md,/RepDB/);assert.match(md,/wger/);
});
test('Workout instructions match the movement and never force demonstration viewing before logging',async()=>{
 const ui=app();await ui.click({a:'openWorkout'});const html=ui.html();assert.match(html,/eyes under the bar/);assert.match(html,/Bouncing the bar/);assert.match(html,/rack safeties/);assert.match(html,/120 seconds/);
 assert.match(html,/<video data-exercise-media/);assert.match(html,/data-f="kg"/);assert.match(html,/data-a="completeExercise"/);assert.doesNotMatch(html,/<video[^>]*\ssrc=|<video[^>]*autoplay/);
 ui.field('reps','8');ui.field('done',true);assert.equal(ui.store.state().draft.sets[0][0].done,true);
});
test('Unknown custom movements and mismatched equipment use a safe unmatched fallback',async()=>{
 const s=state(),def=copy(s.draft.definition);def.ex[0]={...def.ex[0],name:'Unfamiliar exercise',id:'custom-unknown'};s.draft={...s.draft,definition:def};s.timer=null;
 const ui=app(s);await ui.click({a:'openWorkout'});assert.match(ui.html(),/No matched, reviewed movement guidance/);assert.doesNotMatch(ui.html(),/eyes under the bar/);
 assert.equal(data.exerciseGuide({...data.exercises()[0],equipment:'Dumbbells'}),null);
});
test('A failed media event replaces only the media panel and cannot block set saving',async()=>{
 const ui=app();await ui.click({a:'openWorkout'});const block={innerHTML:'media'},target={hasAttribute:k=>k==='data-exercise-media',closest:()=>block};
 ui.event('error',target);assert.match(block.innerHTML,/Demonstration could not load/);assert.match(block.innerHTML,/Instructional fallback/);
 ui.field('reps','10');ui.field('kg','20');ui.field('done',true);assert.equal(ui.store.state().draft.sets[0][0].done,true);assert.equal(ui.store.state().draft.sets[0][0].kg,'20');
});
test('Synthetic reviewed video markup is opt-in, lazy, native-controlled and does not autoplay',async()=>{
 const ui=app(state(),{kind:'video',path:'assets/exercises/fixture.webm',status:'verified',source:'test fixture only',license:'test-only',creator:'test'});await ui.click({a:'openWorkout'});
 assert.match(ui.html(),/<video[^>]*preload="none" controls playsinline loop/);assert.doesNotMatch(ui.html(),/<video[^>]*\ssrc=|<video[^>]*autoplay/);assert.match(ui.html(),/Load demonstration/);
 const status={textContent:''},media={setAttribute(k,v){this[k]=v},load(){this.loaded=true}},block={dataset:{guide:Data.exerciseId('Flat bench press')},querySelector:q=>q==='.demo-status'?status:media},button={dataset:{a:'loadDemo'},closest:()=>block};
 await ui.click(button.dataset,button);assert.equal(media.src,'./assets/exercises/fixture.webm');assert.equal(media.loaded,true);assert.equal(button.hidden,true);assert.match(status.textContent,/Loading/);
});
test('Synthetic static previews are lazy and unapproved or remote paths cannot render media',async()=>{
 const approved={kind:'image',path:'assets/exercises/fixture.webp',status:'verified',source:'test fixture',license:'test-only'};
 const ui=app(state(),approved);await ui.click({a:'openWorkout'});assert.match(ui.html(),/loading="lazy" decoding="async" width="640" height="360"/);
 for(const media of [{...approved,status:'unverified'},{...approved,license:null},{...approved,path:'https://example.com/no.webp'},{...approved,path:'assets/exercises/../unsafe.webp'}]){
   const bad=app(state(),media);await bad.click({a:'openWorkout'});assert.doesNotMatch(bad.html(),/<img data-exercise-media/);assert.match(bad.html(),/No verified demonstration/);
 }
});
test('Exercise replacement displays the correct guidance and canonical ID',async()=>{
 const ui=app();await ui.click({a:'openWorkout'});ui.prompts.push('Incline Dumbbell Press');await ui.click({a:'editExercise'});
 assert.match(ui.html(),/modest bench incline/);assert.match(ui.html(),/data-exercise-guide="exercise-incline%20dumbbell%20press"/);assert.doesNotMatch(ui.html(),/eyes under the bar/);
});
test('Library search and muscle filters combine without saving or losing input state',async()=>{
 const ui=app();await ui.click({a:'library'});const before=ui.store.value;assert.match(ui.html(),/id="exerciseSearch"/);assert.match(ui.html(),/33 exercises found/);
 ui.filter('exerciseSearch','curl');ui.filter('exerciseMuscle','Arms','change');const html=ui.node('#exerciseResults').innerHTML;
 assert.match(html,/Biceps curl/);assert.match(html,/Hammer Curl/);assert.doesNotMatch(html,/Seated leg curl/);assert.equal(ui.store.value,before);
 ui.filter('exerciseSearch','<unknown>');assert.match(ui.node('#exerciseResults').innerHTML,/No matching exercises/);
});
test('Equipment filter narrows the library to the specified equipment',async()=>{
 const ui=app();await ui.click({a:'library'});ui.filter('exerciseEquipment','EZ-Bar','change');const html=ui.node('#exerciseResults').innerHTML;
 assert.match(html,/1 exercises found/);assert.match(html,/EZ-Bar Biceps Curl/);assert.doesNotMatch(html,/Add Hammer Curl/);
 await ui.click({a:'clearExerciseFilters'});assert.match(ui.html(),/33 exercises found/);
});
test('Imported/custom names and persisted filter text are escaped in the DOM',async()=>{
 const s=state(),def=copy(s.draft.definition);def.ex[0].name='<img src=x onerror=bad>';s.draft={...s.draft,definition:def};s.timer=null;
 const ui=app(s);await ui.click({a:'openWorkout'});assert.match(ui.html(),/&lt;img src=x onerror=bad&gt;/);assert.doesNotMatch(ui.html(),/<img src=x/);
 await ui.click({a:'library'});ui.filter('exerciseSearch','" onfocus="bad');await ui.click({a:'library'});assert.match(ui.html(),/value="&quot; onfocus=&quot;bad"/);assert.doesNotMatch(ui.html(),/value="" onfocus=/);
});
test('Library navigation and viewing alternatives preserve the active draft, rest timer and history',async()=>{
 const ui=app(),before=ui.store.value,writes=ui.store.writes;await ui.click({a:'library'});await ui.click({a:'viewAlternative',exercise:Data.exerciseId('Pec deck')});
 assert.match(ui.html(),/Pec deck/);assert.equal(ui.store.value,before);assert.equal(ui.store.writes,writes);await ui.click({a:'openWorkout'});assert.equal(ui.store.value,before);
});
test('Add from library uses existing custom templates and transactional retry without modifying the draft',async()=>{
 const s=state();s.templates.Existing=[{...data.exercises()[0],sets:2}];const ui=app(s),draft=JSON.stringify(ui.store.state().draft);await ui.click({a:'library'});
 ui.prompts.push('Existing');ui.store.fail=true;await ui.click({a:'addLibraryExercise',exercise:Data.exerciseId('Hammer Curl')});assert.equal(ui.store.state().templates.Existing.length,1);assert.equal(ui.node('#notice').role,'alert');
 ui.store.fail=false;ui.node('#retrySave').onclick();assert.equal(ui.store.state().templates.Existing.length,2);assert.equal(ui.store.state().templates.Existing[0].sets,2);assert.equal(JSON.stringify(ui.store.state().draft),draft);
 ui.prompts.push('Existing');await ui.click({a:'addLibraryExercise',exercise:Data.exerciseId('Hammer Curl')});assert.equal(ui.store.state().templates.Existing.length,2);
});
test('Reduced-motion and reserved-aspect layout are present without autoplay dependencies',()=>{
 const css=fs.readFileSync(path.join(root,'style.css'),'utf8');assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/\.media-frame\{aspect-ratio:16\/9/);assert.doesNotMatch(source,/<video[^>]*autoplay/);
});
test('Guidance lookup and backup restoration do not add instructions/media fields to fitness records',()=>{
 let s=state();s.draft.sets[0][0]={kg:'20',reps:'8',done:true};s=data.finishWorkout(new Storage(s),s,{allowPartial:true,now:NOW}).state;
 const before=JSON.stringify(s.sessions);for(const e of data.exercises())data.exerciseGuide(e);
 const restored=data.restore(new Storage(state()),state(),JSON.stringify(s));assert.equal(restored.ok,true);assert.equal(JSON.stringify(restored.state.sessions),before);assert.equal(restored.state.sessions[0].definition.ex[0].media,undefined);assert.equal(restored.state.sessions[0].definition.ex[0].start,undefined);
});

function worker({offline=false,cacheFail=false}={}){
 const handlers={},stores=new Map(),deleted=[],network=[],installed=[];
 const caches={async open(name){if(cacheFail)throw Error('quota');if(!stores.has(name))stores.set(name,new Map());const map=stores.get(name);return {async addAll(files){installed.push(...files)},async match(r){return map.get(r.url||r)},async put(r,v){map.set(r.url||r,v)},async keys(){return [...map.keys()]},async delete(r){return map.delete(r.url||r)}}},async keys(){return [...stores.keys()]},async delete(k){deleted.push(k);return stores.delete(k)},async match(r){for(const map of stores.values()){const hit=map.get(r.url||r);if(hit)return hit.clone()}return undefined}};
 const self={location:{href:'https://test.example/FitTrack/sw.js',origin:'https://test.example'},clients:{claim:async()=>{}},skipWaiting:async()=>{},addEventListener:(k,f)=>handlers[k]=f};
 const context={self,caches,URL,Response,fetch:async r=>{network.push(r.url||r);if(offline)throw Error('offline');return new Response('abc',{status:200,headers:{'content-length':'3','content-type':'video/webm'}})}};
 vm.runInNewContext(fs.readFileSync(path.join(root,'sw.js'),'utf8'),context);
 async function request(path,headers={}){let result;const waits=[];handlers.fetch({request:new Request('https://test.example/FitTrack/'+path,{headers}),respondWith:p=>{result=p},waitUntil:p=>waits.push(p)});const response=await result;await Promise.all(waits);return response}
 return {handlers,stores,network,installed,request};
}
test('Offline shell installation never includes exercise media or large optional downloads',async()=>{
 const w=worker();let pending;w.handlers.install({waitUntil:p=>{pending=p}});await pending;assert.equal(w.installed.length,8);assert.ok(w.installed.includes('./data.js'));assert.ok(w.installed.every(p=>!p.includes('assets/exercises')));
});
test('Optional local media uses a separate bounded cache and failed retrieval returns a safe error',async()=>{
 const w=worker();for(let i=0;i<21;i++)assert.equal((await w.request('assets/exercises/test-'+i+'.webm')).status,200);
 assert.equal(w.stores.get('fittrack-exercise-media-v1').size,20);assert.equal((await w.request('assets/exercises/test-20.webm')).status,200);assert.equal(w.network.length,21);
 const failed=worker({offline:true});assert.equal((await failed.request('assets/exercises/missing.webm')).type,'error');
});
test('Media-cache failure and range requests do not break retrieval or require LocalStorage',async()=>{
 const w=worker({cacheFail:true});assert.equal((await w.request('assets/exercises/test.webm')).status,200);
 const range=worker();assert.equal((await range.request('assets/exercises/test.webm',{range:'bytes=0-1'})).status,200);assert.equal(range.stores.size,0);
});


test('Rejected Phase 5B candidates are not shipped or mapped as verified demonstrations',()=>{
 const rejected=['dumbbell-lateral-raise','incline-dumbbell-curl','seated-cable-row','lat-pull-down','straight-arm-lat-pull-down','leg-press','machine-hack-squat','seated-leg-curl','standing-machine-calf-raise'];
 for(const slug of rejected){
   assert.equal(fs.existsSync(path.join(root,'assets/exercises',slug+'.mp4')),false);
   for(const e of data.exercises())assert.notEqual(data.exerciseGuide(e).media.path,'assets/exercises/'+slug+'.mp4');
 }
 const md=fs.readFileSync(path.join(root,'EXERCISE_ASSETS.md'),'utf8');
 assert.match(md,/Phase 5B verification attempt/);assert.match(md,/0e1efb1e514794582ff3d55122826f0aacc2c1d7/);assert.match(md,/No real-asset offline playback claim/);
});


test('Actual MP4s match canonical movement mappings, provenance sizes, hashes and valid MP4 boxes',()=>{
 const crypto=require('node:crypto'),provenance=JSON.parse(fs.readFileSync(path.join(root,'assets/exercises/provenance.json'),'utf8'));
 assert.equal(provenance.length,2);
 for(const r of provenance){
  const g=data.exerciseGuide(Data.exerciseId(r.exercise)),m=g.media,b=fs.readFileSync(path.join(root,m.path));
  assert.equal(m.path,r.path);assert.equal(m.creator,'Goulart');assert.equal(m.license,'CC BY-SA 4.0');assert.equal(b.length,m.bytes);assert.ok(b.length<4*1024*1024);
  assert.equal(crypto.createHash('sha256').update(b).digest('hex'),m.sha256);assert.equal(b.toString('ascii',4,8),'ftyp');assert.ok(b.includes(Buffer.from('moov')));assert.ok(b.includes(Buffer.from('mdat')));assert.ok(b.includes(Buffer.from('avc1')));
  assert.match(m.source,/^https:\/\/wger.de\/media\/exercise-video\//);assert.match(m.licenseUrl,/creativecommons.org\/licenses\/by-sa\/4.0/);
 }
});
test('Photo pairs switch with explicit position labels without modifying draft or timer',async()=>{
 const ui=app(state(),{kind:'positions',status:'verified',source:'test fixture',license:'test-only',positions:[{path:'assets/exercises/start.jpg'},{path:'assets/exercises/finish.jpg'}]});
 await ui.click({a:'openWorkout'});assert.match(ui.html(),/Starting position/);assert.match(ui.html(),/Finishing position/);assert.match(ui.html(),/aria-pressed="true"/);assert.doesNotMatch(ui.html(),/<video/);
 const before=ui.store.value,media={setAttribute(k,v){this[k]=v}},label={},load={},status={},buttons=[0,1].map(i=>({dataset:{position:String(i)},setAttribute(k,v){this[k]=v}}));
 const block={dataset:{guide:Data.exerciseId('Flat bench press')},querySelector:q=>q==='[data-exercise-media]'?media:q==='[data-position-label]'?label:q==='[data-a="loadDemo"]'?load:status,querySelectorAll:()=>buttons};
 const button={dataset:{a:'demoPosition',position:'1'},closest:()=>block};await ui.click(button.dataset,button);
 assert.equal(media.src,'./assets/exercises/finish.jpg');assert.equal(label.textContent,'Finishing position');assert.equal(buttons[1]['aria-pressed'],'true');assert.equal(buttons[0]['aria-pressed'],'false');assert.equal(ui.store.value,before);
 button.dataset.position='0';await ui.click(button.dataset,button);assert.equal(media.src,'./assets/exercises/start.jpg');assert.equal(label.textContent,'Starting position');assert.equal(ui.store.value,before);
});
test('Incomplete or unsafe photo pairs retain the written fallback',async()=>{
 for(const positions of [[{path:'assets/exercises/start.jpg'}],[{path:'assets/exercises/start.jpg'},{path:'https://example.com/end.jpg'}]]){
 const ui=app(state(),{kind:'positions',status:'verified',source:'fixture',license:'test',positions});await ui.click({a:'openWorkout'});assert.match(ui.html(),/No verified demonstration/);assert.doesNotMatch(ui.html(),/data-a="demoPosition"/);
 }
});
test('External original-page links are escaped, internet-labelled and preserve active state',async()=>{
 const ui=app(),before=ui.store.value;await ui.click({a:'library'});
 assert.match(ui.html(),/https:\/\/www.youtube.com\/watch\?v=pSHjTRCQxIw/);assert.match(ui.html(),/Internet required/);assert.match(ui.html(),/target="_blank" rel="noopener noreferrer"/);assert.doesNotMatch(ui.html(),/<iframe/);assert.equal(ui.store.value,before);
 const guides=data.exercises().map(e=>data.exerciseGuide(e));assert.equal(guides.filter(g=>g.external).length,3);assert.equal(guides.filter(g=>g.media.kind==='none'&&!g.external).length,28);
 assert.match(ui.html(),/2 verified animations and 0 static demonstrations/);assert.match(ui.html(),/3 external instructional links; 28 written-only fallbacks/);
});
test('Cached local video serves byte ranges offline and invalid ranges safely',async()=>{
 const w=worker({offline:true}),bytes=fs.readFileSync(path.join(root,'assets/exercises/bench-press.mp4')),url='https://test.example/FitTrack/assets/exercises/bench-press.mp4';
 w.stores.set('fittrack-exercise-media-v1',new Map([[url,new Response(bytes,{headers:{'content-type':'video/mp4','content-length':String(bytes.length)}})]]));
 for(const [range,start,end] of [['bytes=0-31',0,31],['bytes=-16',bytes.length-16,bytes.length-1],['bytes=32-',32,bytes.length-1]]){
  const res=await w.request('assets/exercises/bench-press.mp4',{range});assert.equal(res.status,206);assert.equal(res.headers.get('content-range'),`bytes ${start}-${end}/${bytes.length}`);assert.deepEqual(Buffer.from(await res.arrayBuffer()),bytes.subarray(start,end+1));
 }
 for(const range of ['bytes=999999999-','bytes=2-1','bytes=0-1,3-4'])assert.equal((await w.request('assets/exercises/bench-press.mp4',{range})).status,416);
 assert.equal(w.network.length,0);
});
