'use strict';
// Renderer/handler checks, not a browser layout or accessibility certification.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const Data=require('../data.js');
const root=path.resolve(__dirname,'..');
const source=fs.readFileSync(path.join(root,'app.js'),'utf8');
const dataSource=fs.readFileSync(path.join(root,'data.js'),'utf8');
const plans=vm.runInNewContext('('+source.match(/^const P=(.+);$/m)[1]+')');
const data=Data.create(plans),NOW=Date.parse('2026-12-03T06:00:00Z');
class Storage{
 constructor(state){this.value=JSON.stringify(state);this.fail=false;this.writes=0}
 getItem(key){return key==='fittrack-v2'?this.value:null}
 setItem(key,value){assert.equal(key,'fittrack-v2');if(this.fail){const e=new Error('quota');e.name='QuotaExceededError';throw e}this.value=value;this.writes++}
 state(){return JSON.parse(this.value)}
}
function state(){const s=data.blank(new Date(NOW));s.body=[];return s}
function active(){const s=state();s.draft=data.createDraft('A',data.builtin('A'),{id:'session-one',now:NOW-600000});return s}
function performed(){const s=active();s.draft.sets[0][0]={kg:'20',reps:'8',done:true};return s}
function app(input=state(),initialTime=NOW){
 let now=initialTime,sequence=0;const store=new Storage(input),nodes=new Map(),listeners={},windowListeners={},timeouts=new Map(),intervals=new Map();
 class Clock extends Date{constructor(...args){super(...(args.length?args:[now]))}static now(){return now}}
 const node=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',hidden:true,files:[],setAttribute(k,v){this[k]=v},getContext:()=>({clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){}})});return nodes.get(id)};
 const document={visibilityState:'visible',querySelector:node,addEventListener:(k,f)=>(listeners[k]??=[]).push(f),createElement:()=>({click(){}})};
 const context={Date:Clock,console,Blob,localStorage:store,document,navigator:{},crypto:{randomUUID:()=> 'id-'+(++sequence)},confirm:()=>true,prompt:()=>null,
 addEventListener:(k,f)=>(windowListeners[k]??=[]).push(f),setTimeout(fn){const id=++sequence;timeouts.set(id,fn);return id},clearTimeout:id=>timeouts.delete(id),
 setInterval(fn){const id=++sequence;intervals.set(id,fn);return id},clearInterval:id=>intervals.delete(id),URL:{createObjectURL:()=> 'blob:test',revokeObjectURL(){}}};
 vm.createContext(context);vm.runInContext(dataSource,context);vm.runInContext(source,context);
 async function click(dataset){for(const fn of listeners.click)await fn({target:{closest:()=>({dataset})}})}
 function inputField(f,value,i=0,j=0){const target={dataset:{f,i:String(i),j:String(j)},type:f==='done'?'checkbox':'number',value,checked:value,validity:{badInput:false}};for(const fn of listeners.input)fn({target});return target}
 function dispatch(type){for(const fn of [...(listeners[type]||[]),...(windowListeners[type]||[])])fn()}
 return {store,node,document,click,input:inputField,dispatch,html:()=>node('#app').innerHTML,advance:ms=>{now+=ms},tick(){for(const fn of [...intervals.values()])fn()},
 runTimeouts(){for(const [id,fn] of [...timeouts]){timeouts.delete(id);fn()}},timeoutCount:()=>timeouts.size};
}
test('Navigation has six labeled local SVG controls and announces the active page',async()=>{
 const ui=app();let nav=ui.node('#nav').innerHTML;
 for(const name of ['Home','Workout','Diet','Body','Photos','More'])assert.match(nav,new RegExp('data-tab="'+name+'" aria-label="'+name+'"'));
 assert.equal((nav.match(/<svg /g)||[]).length,6);assert.match(nav,/data-tab="Home"[^>]*aria-current="page"/);
 await ui.click({tab:'Diet'});nav=ui.node('#nav').innerHTML;assert.match(nav,/data-tab="Diet"[^>]*aria-current="page"/);
 assert.equal((nav.match(/aria-current="page"/g)||[]).length,1);
});
test('Dashboard uses saved history, daily foods and latest dated weight without writing on navigation',async()=>{
 const s=data.finish({setItem(){}},performed(),NOW).state;
 s.body=[{id:'older',date:'2026-12-01',weight:75},{id:'newer',date:'2026-12-03',weight:74}];
 s.food=[{id:'food',date:'2026-12-03',name:'Dal',protein:12,cal:100},{id:'old',date:'2026-12-02',name:'Egg',protein:6,cal:80}];
 const ui=app(s),before=ui.store.value,writes=ui.store.writes;
 assert.match(ui.html(),/74 <small>kg/);assert.match(ui.html(),/>12<small> \/ 130 g/);assert.match(ui.html(),/Workout B/);
 assert.match(ui.html(),/Weekly target: 3-5/);assert.match(ui.html(),/160 kg lifting volume/);assert.match(ui.html(),/Last time you trained/);
 await ui.click({tab:'Home'});assert.equal(ui.store.value,before);assert.equal(ui.store.writes,writes);
});
test('Empty dashboard contains real zero values and recovery unknown states, without fabricated weight',()=>{
 const ui=app();assert.match(ui.html(),/Your first session starts here/);assert.match(ui.html(),/No measurement yet/);
 assert.equal((ui.html().match(/No log yet/g)||[]).length,6);assert.doesNotMatch(ui.html(),/74\.5/);
 assert.match(ui.html(),/aria-valuenow="0"/);
});
test('Workout keeps accessible set inputs, completed styling and every action selector',async()=>{
 const ui=app(performed());await ui.click({a:'openWorkout'});const html=ui.html();
 assert.match(html,/id="workoutElapsed">10 min elapsed/);assert.match(html,/EXERCISE 1 OF 6/);assert.match(html,/class="set workout-set is-complete"/);
 assert.match(html,/aria-label="Set 1 complete"/);assert.match(html,/inputmode="decimal"[^>]*data-f="kg"/);assert.match(html,/inputmode="numeric"[^>]*data-f="reps"/);
 assert.match(html,/aria-label="Remove set 1"/);assert.match(html,/id="exerciseProgress"[^>]*max="6" value="0"/);
 for(const a of ['addSet','removeSet','editExercise','completeExercise','prevExercise','nextExercise','skip','finishWorkout'])assert.match(html,new RegExp('data-a="'+a+'"'));
 assert.match(html,/class="animation-placeholder"/);assert.doesNotMatch(html,/<iframe|\.gif["']/i);
});
test('Elapsed presentation refreshes with the mock clock and stops offscreen without changing records',async()=>{
 const ui=app(active());await ui.click({a:'openWorkout'});const raw=ui.store.value;
 assert.equal(ui.timeoutCount(),1);ui.advance(60000);ui.runTimeouts();assert.equal(ui.node('#workoutElapsed').textContent,'11 min elapsed');assert.equal(ui.timeoutCount(),1);
 ui.document.visibilityState='hidden';ui.dispatch('visibilitychange');assert.equal(ui.timeoutCount(),0);
 ui.advance(60000);ui.document.visibilityState='visible';ui.dispatch('visibilitychange');assert.equal(ui.node('#workoutElapsed').textContent,'12 min elapsed');
 await ui.click({a:'history'});assert.equal(ui.timeoutCount(),0);assert.equal(ui.store.value,raw);
});
test('Timed set fields announce seconds and imported exercise names are escaped',async()=>{
 const s=state();s.draft=data.createDraft('C',data.builtin('C'),{id:'timed',now:NOW});s.draft.current=5;
 const ui=app(s);await ui.click({a:'openWorkout'});assert.match(ui.html(),/aria-label="Set 1 seconds"/);assert.match(ui.html(),/Record hold duration in whole seconds/);
 const bad=active();bad.draft.definition=JSON.parse(JSON.stringify(bad.draft.definition));bad.draft.definition.name='<script>alert(1)</script>';bad.draft.definition.ex[0].name='" onfocus="bad';
 const imported=app(bad);await imported.click({a:'openWorkout'});assert.match(imported.html(),/&lt;script&gt;/);assert.match(imported.html(),/&quot; onfocus=&quot;bad/);assert.doesNotMatch(imported.html(),/<script>| name="" onfocus=/);
});
test('Timer presentation distinguishes running, paused and expired while retaining controls and session',async()=>{
 const ui=app(active());await ui.click({a:'openWorkout'});await ui.click({a:'rest'});const id=ui.store.state().timer.id;
 assert.match(ui.html(),/role="status" data-state="running"/);assert.match(ui.html(),/id="timerProgress"/);assert.match(ui.html(),/class="timer-upcoming"/);
 for(const a of ['ready','rest','timerPause','addTime','skipRest','timerDuration'])assert.match(ui.html(),new RegExp('data-a="'+a+'"'));
 await ui.click({a:'timerPause'});assert.match(ui.html(),/data-state="paused"/);assert.match(ui.html(),/>Resume<\/button>/);
 await ui.click({a:'timerPause'});ui.advance(120000);ui.tick();assert.equal(ui.node('#timerStatus')['data-state'],'expired');assert.equal(ui.node('#timer').textContent,'0:00');assert.equal(ui.store.state().timer.id,id);
});
test('Validation and persistence messages remain accessible, visible and retryable',async()=>{
 const ui=app(active());await ui.click({a:'openWorkout'});ui.input('done',true);
 assert.equal(ui.node('#notice').role,'alert');assert.equal(ui.node('#notice').hidden,false);assert.match(ui.node('#noticeText').textContent,/Enter repetitions/);
 ui.store.fail=true;ui.input('reps','8');assert.match(ui.node('#noticeText').textContent,/storage is full/);assert.equal(ui.node('#retrySave').hidden,false);
 ui.store.fail=false;ui.node('#retrySave').onclick();assert.equal(ui.store.state().draft.sets[0][0].reps,'8');assert.equal(ui.node('#notice').hidden,true);
});
test('Diet preserves day preferences and computes visible totals from existing food records',async()=>{
 const s=state();s.food=[{id:'a',name:'Dal',protein:12,cal:100,date:'2026-12-03'},{id:'b',name:'Curd',protein:8,date:'2026-12-03'}];
 const ui=app(s);await ui.click({tab:'Diet'});assert.match(ui.html(),/Vegetarian day/);assert.match(ui.html(),/100 kcal logged today/);assert.match(ui.html(),/20 <small>\/ 130 g/);
 assert.match(ui.html(),/<label for="foodSearch">Search foods/);assert.match(ui.html(),/Calories not entered/);assert.match(ui.html(),/aria-label="Delete food Dal"/);
 const fri=app(state(),NOW+86400000);await fri.click({tab:'Diet'});assert.match(fri.html(),/Non-vegetarian day/);
});
test('Measurement screen shows actual chronological change and chart text alternative',async()=>{
 const s=state();s.body=[{id:'new',date:'2026-12-03',weight:74,waist:80},{id:'old',date:'2026-11-01',weight:76}];
 const ui=app(s);await ui.click({tab:'Body'});assert.match(ui.html(),/-2 kg since 2026-11-01/);assert.match(ui.html(),/role="img" aria-label="Recorded weight trend/);
 for(const name of ['weight','waist','chest','arms','thigh'])assert.match(ui.html(),new RegExp('name="'+name+'"[^>]*inputmode="decimal"'));
 const empty=app();await empty.click({tab:'Body'});assert.match(empty.html(),/No measurements yet/);assert.doesNotMatch(empty.html(),/74\.5/);
});
test('Photos show existing local images, descriptive alt text and categories without upload dependencies',async()=>{
 const s=state();s.photos=[{id:'p',date:'2026-12-03',pose:'Front',src:'data:image/png;base64,AAAA'}];
 const ui=app(s);await ui.click({tab:'Photos'});assert.match(ui.html(),/alt="Front progress photo from 2026-12-03"/);assert.match(ui.html(),/loading="lazy"/);
 assert.match(ui.html(),/for="photoInput"/);assert.match(ui.html(),/for="pose"/);assert.match(ui.html(),/aria-label="Delete Front photo/);
 assert.doesNotMatch(ui.html(),/https?:\/\//);const empty=app();await empty.click({tab:'Photos'});assert.match(empty.html(),/Your progress, in pictures/);
});
test('History has readable summaries, table headings and escaped imported names',async()=>{
 const s=data.finish({setItem(){}},performed(),NOW).state;s.sessions[0].definition=JSON.parse(JSON.stringify(s.sessions[0].definition));s.sessions[0].definition.name='<img src=x onerror=bad>';
 const ui=app(s);await ui.click({a:'history'});assert.match(ui.html(),/class="history-session"/);assert.match(ui.html(),/<caption>/);assert.match(ui.html(),/<th scope="col">Weight/);
 assert.match(ui.html(),/160 kg lifting volume/);assert.match(ui.html(),/Muscles trained: Chest/);assert.match(ui.html(),/&lt;img/);assert.doesNotMatch(ui.html(),/<img src=x/);
});
test('Navigation, settings and backup tools keep the active session and timer intact',async()=>{
 const s=active();s.timer=data.startTimer(s,0,null,NOW);const ui=app(s),before=ui.store.value,writes=ui.store.writes;
 for(const tab of ['Diet','Body','Photos','More','Workout','Home'])await ui.click({tab});assert.equal(ui.store.value,before);
 await ui.click({tab:'More'});assert.match(ui.html(),/role="group" aria-label="compound rest duration"/);assert.match(ui.html(),/aria-pressed="false">Rest alerts: off/);
 await ui.click({a:'backup'});assert.match(ui.html(),/id="export"/);assert.match(ui.html(),/id="import"/);assert.equal(ui.store.value,before);assert.equal(ui.store.writes,writes);
 ui.node('#back').onclick();assert.match(ui.html(),/Make FitTrack yours/);
});
test('Custom templates render escaped labels with existing use and delete actions',async()=>{
 const s=state();s.templates['<b>My workout</b>']=[data.fromTuple(plans.A.ex[0])];const ui=app(s);await ui.click({tab:'Workout'});
 assert.match(ui.html(),/&lt;b&gt;My workout&lt;\/b&gt;/);assert.match(ui.html(),/data-a="useTemplate"/);assert.match(ui.html(),/aria-label="Delete template &lt;b&gt;/);assert.doesNotMatch(ui.html(),/<b>My workout/);
});
test('Shell and stylesheet declare safe areas, keyboard accommodation and reduced-motion support',()=>{
 const shell=fs.readFileSync(path.join(root,'index.html'),'utf8'),css=fs.readFileSync(path.join(root,'style.css'),'utf8');
 assert.match(shell,/href="#app">Skip to content/);assert.match(shell,/nav id="nav" aria-label="Main navigation"/);assert.match(shell,/aria-live="polite"/);
 assert.match(css,/--touch:44px/);assert.match(css,/env\(safe-area-inset-bottom\)/);assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/main input:focus,main select:focus/);
 assert.match(css,/@media\(max-width:359px\)/);assert.match(css,/:focus-visible/);assert.doesNotMatch(css,/@import|url\(https?:/i);
});
test('Offline cache includes every local shell asset and uses the Phase 4 version',()=>{
 const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');assert.match(sw,/fittrack-v2-phase4-1/);
 for(const file of ['index.html','style.css','app.js','data.js','manifest.webmanifest','icon-192.png','icon-512.png'])assert.ok(sw.includes("'./"+file+"'"));
 assert.doesNotMatch(source,/https?:\/\/[^'" ]+\.(?:woff|css|svg)/i);
});
