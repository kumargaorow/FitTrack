'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const Data=require('../data.js');
const root=path.resolve(__dirname,'..');
const source=fs.readFileSync(path.join(root,'app.js'),'utf8'),dataSource=fs.readFileSync(path.join(root,'data.js'),'utf8');
const plans=vm.runInNewContext('('+source.match(/^const P=(.+);$/m)[1]+')');
const data=Data.create(plans),NOW=Date.parse('2026-12-03T06:00:00Z');
class Storage {
  constructor(state){this.value=state?JSON.stringify(state):null;this.fail=false;this.writes=0}
  getItem(key){return key==='fittrack-v2'?this.value:null}
  setItem(key,value){assert.equal(key,'fittrack-v2');if(this.fail){const e=new Error('quota');e.name='QuotaExceededError';throw e}this.value=value;this.writes++}
  state(){return JSON.parse(this.value)}
}
function state(){
  const s=data.blank(new Date(NOW));
  const rows=[{name:'Bench press',muscle:'Chest',sets:2},{name:'Biceps curl',muscle:'Arms',sets:1},{name:'Plank',muscle:'Core',sets:1,mode:'timed'}];
  s.draft=data.createDraft('custom',data.templateDefinition('Mixed',rows),{id:'session-one',now:NOW-600000});
  return s;
}
function running(seconds=120){const s=state();s.timer=data.startTimer(s,0,null,NOW,'manual',seconds);return s}
function action(s,name,options={},now=NOW){const r=data.timerAction(new Storage(s),s,name,options,now);assert.equal(r.ok,true,r.error);return r.state}
function completeSet(s,i=0,j=0,now=NOW){s={...s,draft:data.updateSet(s.draft,i,j,'reps','8')};const r=data.saveSet(new Storage(s),s,i,j,'done',true,now);assert.equal(r.ok,true,r.error);return r.state}

test('Formatting clamps zero and correctly renders 0, 59, 60, 90 and 120 seconds',()=>{
  for(const [seconds,label] of [[0,'0:00'],[59,'0:59'],[60,'1:00'],[90,'1:30'],[120,'2:00'],[-2,'0:00']])assert.equal(data.formatTimer(seconds*1000),label);
  assert.equal(data.formatTimer(59001),'1:00');
});
test('Start persists timestamps, session, exercise, set association and upcoming work',()=>{
  const s=action(state(),'start');assert.equal(s.timer.status,'running');assert.equal(s.timer.sessionId,s.draft.id);
  assert.equal(s.timer.exerciseId,s.draft.definition.ex[0].id);assert.equal(s.timer.exerciseIndex,0);assert.equal(s.timer.setIndex,null);
  assert.equal(s.timer.startedAt,NOW);assert.equal(s.timer.deadline,NOW+120000);assert.equal(s.timer.pausedRemaining,0);
  assert.deepEqual(s.timer.upcoming,{kind:'set',exerciseIndex:0,setIndex:0});
});
test('Countdown uses timestamps, including background inactivity and overdue deadlines',()=>{
  const t=running().timer;assert.equal(data.remaining(t,NOW+15000),105000);
  assert.equal(data.remaining(t,NOW+119900),100);assert.equal(data.remaining(t,NOW+3600000),0);
});
test('Expiry is persisted at zero and never mutates completed sets',()=>{
  const s=completeSet(state()),before=JSON.stringify(s.draft.sets),expired=action(s,'expire',{},NOW+120000);
  assert.equal(expired.timer.status,'expired');assert.equal(expired.timer.alerted,true);assert.equal(data.remaining(expired.timer,NOW+900000),0);
  assert.equal(JSON.stringify(expired.draft.sets),before);
});
test('Pause freezes remaining duration and resume creates a new deadline',()=>{
  let s=action(running(),'pause',{},NOW+30000);assert.equal(s.timer.pausedRemaining,90000);assert.equal(data.remaining(s.timer,NOW+3600000),90000);
  s=action(s,'resume',{},NOW+3600000);assert.equal(s.timer.deadline,NOW+3690000);assert.equal(s.timer.status,'running');
});
test('Extending running and paused timers preserves their respective states',()=>{
  let s=action(running(),'add',{seconds:15},NOW+20000);assert.equal(s.timer.deadline,NOW+135000);
  s=action(s,'pause',{},NOW+30000);s=action(s,'add',{seconds:30},NOW+90000);
  assert.equal(s.timer.status,'paused');assert.equal(s.timer.pausedRemaining,135000);
});
test('Extending an expired or overdue timer restarts from the current timestamp',()=>{
  let s=action(running(),'expire',{},NOW+200000);s=action(s,'add',{seconds:15},NOW+400000);
  assert.equal(s.timer.status,'running');assert.equal(s.timer.deadline,NOW+415000);assert.equal(s.timer.alerted,false);
  assert.equal(action(running(),'add',{seconds:30},NOW+400000).timer.deadline,NOW+430000);
});
test('All duration choices reset remaining time and keep paused timers paused',()=>{
  for(const seconds of [60,90,120,180]){
    const s=action(running(),'duration',{seconds},NOW+10000);assert.equal(s.timer.deadline,NOW+10000+seconds*1000);
    const p=action(action(running(),'pause',{},NOW+5000),'duration',{seconds},NOW+90000);
    assert.equal(p.timer.status,'paused');assert.equal(p.timer.pausedRemaining,seconds*1000);
  }
  for(const seconds of [0,-1,NaN,Infinity,1.5,86401])assert.equal(data.timerAction(new Storage(),running(),'duration',{seconds},NOW).validation,true);
});
test('Defaults are compound 120, isolation 90, core 60; type preferences customize them',()=>{
  const s=state();assert.deepEqual([0,1,2].map(i=>data.restDuration(s,i)),[120,90,60]);
  s.settings.restByType={compound:180,isolation:60,core:90};assert.deepEqual([0,1,2].map(i=>data.restDuration(s,i)),[180,60,90]);
});
test('Ready and Skip stop rest without completing or bypassing an unfinished exercise',()=>{
  for(const control of ['ready','skip']){
    const s=completeSet(state());s.draft.current=2;const before=JSON.stringify(s.draft.sets),next=action(s,control);
    assert.equal(next.draft.current,0);assert.equal(next.timer.status,control==='ready'?'ready':'skipped');
    assert.equal(data.remaining(next.timer),0);assert.equal(JSON.stringify(next.draft.sets),before);assert.deepEqual(next.draft.completedExercises,[]);
    assert.deepEqual(next.timer.upcoming,{kind:'set',exerciseIndex:0,setIndex:1});
  }
});
test('Final set Ready points to Save & Complete, then to the next exercise after saving',()=>{
  let s=completeSet(completeSet(state()),0,1);assert.equal(data.upcoming(s.draft,0).kind,'completeExercise');
  s=action(s,'ready');assert.equal(s.draft.current,0);
  s=data.completeExercise(new Storage(),s,0,NOW+1000).state;
  assert.deepEqual(s.timer.upcoming,{kind:'set',exerciseIndex:1,setIndex:0});assert.equal(s.timer.status,'ready');
  assert.equal(action(s,'ready').draft.current,1);
});
test('Successful set completion and automatic rest are one atomic storage write',()=>{
  const s=state();s.draft=data.updateSet(s.draft,0,0,'reps','10');const store=new Storage(s);
  const result=data.saveSet(store,s,0,0,'done',true,NOW);assert.equal(result.ok,true);assert.equal(store.writes,1);
  assert.equal(store.state().draft.sets[0][0].done,true);assert.equal(store.state().timer.setIndex,0);
});
test('Invalid set completion never persists or starts a timer',()=>{
  const s=state(),store=new Storage(s),r=data.saveSet(store,s,0,0,'done',true,NOW);
  assert.equal(r.validation,true);assert.equal(r.state,s);assert.equal(r.state.timer,null);assert.equal(store.writes,0);
});
test('Failed set saving preserves the previous timer; unsaved values can be retried',()=>{
  const s=running();s.draft=data.updateSet(s.draft,0,0,'reps','10');const store=new Storage(s),before=store.value;store.fail=true;
  const r=data.saveSet(store,s,0,0,'done',true,NOW+1000);assert.equal(r.ok,false);assert.equal(r.state,s);assert.equal(store.value,before);
  assert.equal(r.unsavedDraft.sets[0][0].done,true);store.fail=false;
  const retry=data.saveSet(store,{...s,draft:r.unsavedDraft},0,0,'done',true,NOW+2000);
  assert.equal(retry.ok,true);assert.equal(retry.state.timer.startedAt,NOW+2000);
});
test('Completing the final set then exercise does not duplicate or reset rest',()=>{
  let s=completeSet(completeSet(state()),0,1);const id=s.timer.id,deadline=s.timer.deadline;
  s=data.completeExercise(new Storage(),s,0,NOW+10000).state;assert.equal(s.timer.id,id);assert.equal(s.timer.deadline,deadline);
  s=data.completeExercise(new Storage(),s,0,NOW+20000).state;assert.equal(s.timer.id,id);
});
test('Exercise completion starts rest when no set timer was present',()=>{
  const s=state();s.draft.sets[0]=s.draft.sets[0].map(()=>({kg:20,reps:10,done:true}));
  const r=data.completeExercise(new Storage(),s,0,NOW);assert.equal(r.ok,true);assert.equal(r.state.timer.trigger,'exercise');assert.equal(r.state.timer.exerciseIndex,0);
  const store=new Storage(s);store.fail=true;assert.equal(data.completeExercise(store,s,0,NOW).state.timer,null);
});
test('Reload and backup round-trip running and paused timers with unchanged deadlines',()=>{
  for(const s of [running(),action(running(),'pause',{},NOW+25000)]){
    const restored=data.load(new Storage(s));assert.equal(restored.ok,true);assert.deepEqual(restored.state.timer,s.timer);
    assert.deepEqual(data.restore(new Storage(),state(),JSON.stringify(s)).state.timer,s.timer);
  }
});
test('Timer transitions preserve state and storage on quota failure',()=>{
  for(const [s,name,options,now] of [[state(),'start',{},NOW],[running(),'pause',{},NOW+1000],[action(running(),'pause'),'resume',{},NOW],
    [running(),'duration',{seconds:60},NOW],[running(),'add',{seconds:30},NOW],[running(),'ready',{},NOW],[running(),'skip',{},NOW],[running(),'expire',{},NOW+130000]]){
    const store=new Storage(s),before=store.value;store.fail=true;const r=data.timerAction(store,s,name,options,now);
    assert.equal(r.ok,false);assert.equal(r.state,s);assert.equal(store.value,before);
  }
});
test('Finish clears the live timer only after successfully saving history',()=>{
  const s=completeSet(state()),store=new Storage(s);store.fail=true;
  assert.equal(data.finishWorkout(store,s,{allowPartial:true,now:NOW}).state,s);store.fail=false;
  const result=data.finishWorkout(store,s,{allowPartial:true,now:NOW});assert.equal(result.state.timer,null);assert.equal(result.state.draft,null);
  assert.equal(result.state.sessions[0].timer,undefined);
});
test('Stale session IDs and missing definitions cannot leak timer state into another workout',()=>{
  const s=running();s.draft={...s.draft,id:'another'};assert.equal(data.normalize(s).timer,null);
  const missing=running();delete missing.draft.definition;assert.equal(data.normalize(missing).timer,null);
  assert.equal(data.normalize({...running(),draft:null}).timer,null);
});
test('Reviewing another exercise does not change rest context; skipping clears its timer',()=>{
  const s=completeSet(state());const viewed=data.navigateExercise(new Storage(),s,2).state;
  assert.equal(viewed.timer.exerciseIndex,0);assert.equal(viewed.timer.upcoming.setIndex,1);
  assert.equal(data.skipExercise(new Storage(),viewed,0).state.timer,null);
});
test('Replacing an unchecked exercise invalidates its old timer context',()=>{
  const s=running();s.draft=data.replaceExercise(s.draft,0,{name:'Push up',muscle:'Chest',sets:2});
  assert.equal(data.normalizeTimer(s.timer,s.draft),null);
});
test('Upcoming information skips skipped exercises and ends at workout review',()=>{
  let s=completeSet(completeSet(state()),0,1);s=data.completeExercise(new Storage(),s,0,NOW).state;
  s=data.skipExercise(new Storage(),s,1).state;assert.equal(s.timer.upcoming.exerciseIndex,2);
  s=completeSet(s,2);s=data.completeExercise(new Storage(),s,2,NOW).state;
  assert.equal(s.timer.upcoming.kind,'finish');
});
test('Missing timer fields in old V1/V2 backups normalize safely without losing records',()=>{
  for(const version of [1,2]){
    const s=state();s.version=version;delete s.timer;
    const store=new Storage(),r=data.restore(store,state(),s);assert.equal(r.ok,true);assert.equal(r.state.timer,null);
    assert.equal(r.state.draft.id,s.draft.id);assert.deepEqual(data.normalize(r.state),r.state);
  }
  const s=running();delete s.timer.alerted;delete s.timer.pausedRemaining;delete s.timer.upcoming;
  assert.equal(data.normalize(s).timer.alerted,false);assert.equal(data.normalize(s).timer.pausedRemaining,0);
});
test('Corrupt timer backups and preferences are rejected without overwriting valid data',()=>{
  for(const mutate of [s=>s.timer.deadline='bad',s=>s.timer.status='bad',s=>s.timer.duration=Infinity,s=>s.settings.restByType={core:-1},s=>s.settings.restAlerts='yes']){
    const good=running(),bad=running(),store=new Storage(good),before=store.value;mutate(bad);
    const r=data.restore(store,good,bad);assert.equal(r.ok,false);assert.equal(r.state,good);assert.equal(store.value,before);
  }
});

// Real application event handlers with a manually advanced clock, DOM adapter and interval registry.
function app(store=new Storage(state()),{now=NOW,alerts=false,brokenAPIs=false}={}){
  let clock=now,sequence=0,intervalSequence=0,maxIntervals=0,sounds=0,vibrations=0;
  const intervals=new Map(),nodes=new Map(),listeners={},windowListeners={};
  class MockDate extends Date{constructor(...args){super(...(args.length?args:[clock]))}static now(){return clock}}
  const node=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',hidden:true,files:[],setAttribute(k,v){this[k]=v},click(){}});return nodes.get(id)};
  const document={visibilityState:'visible',querySelector:node,addEventListener:(k,f)=>(listeners[k]??=[]).push(f),createElement:()=>({click(){}})};
  class Audio{constructor(){if(brokenAPIs)throw Error('unavailable');this.state='running';this.currentTime=0;this.destination={}}resume(){return Promise.resolve()}createOscillator(){return {connect(){},disconnect(){},start(){sounds++},stop(){}}}createGain(){return {gain:{},connect(){},disconnect(){}}}}
  const context={Date:MockDate,console,Blob,document,localStorage:store,navigator:alerts?{vibrate(){if(brokenAPIs)throw Error('denied');vibrations++}}:{},
    ...(alerts?{AudioContext:Audio}:{}),crypto:{randomUUID:()=> 'generated-'+(++sequence)},confirm:()=>true,prompt:()=>null,
    addEventListener:(k,f)=>(windowListeners[k]??=[]).push(f),setTimeout:()=>1,clearTimeout(){},
    setInterval(fn){const id=++intervalSequence;intervals.set(id,fn);maxIntervals=Math.max(maxIntervals,intervals.size);return id},clearInterval:id=>intervals.delete(id),
    URL:{createObjectURL:()=> 'blob:test',revokeObjectURL(){}}};
  vm.createContext(context);vm.runInContext(dataSource,context);vm.runInContext(source,context);
  async function click(dataset){for(const fn of listeners.click)await fn({target:{closest:()=>({dataset})}})}
  function input(f,value,i=0,j=0){for(const fn of listeners.input)fn({target:{dataset:{f,i:String(i),j:String(j)},type:f==='done'?'checkbox':'number',value,checked:value,validity:{badInput:false}}})}
  function dispatch(type){for(const fn of [...(listeners[type]||[]),...(windowListeners[type]||[])])fn()}
  return {node,click,input,store,document,dispatch,advance(ms){clock+=ms},tick(){for(const fn of [...intervals.values()])fn()},
    stats:()=>({intervals:intervals.size,maxIntervals,sounds,vibrations})};
}
test('UI automatic rest waits for valid durable set completion, including retry after quota failure',async()=>{
  const ui=app();await ui.click({a:'openWorkout'});ui.input('done',true);assert.equal(ui.store.state().timer,null);assert.equal(ui.stats().intervals,0);
  ui.input('reps','8');ui.store.fail=true;ui.input('done',true);assert.equal(ui.store.state().timer,null);assert.equal(ui.stats().intervals,0);
  assert.match(ui.node('#noticeText').textContent,/storage is full/);ui.store.fail=false;ui.node('#retrySave').onclick();
  assert.equal(ui.store.state().timer.status,'running');assert.equal(ui.stats().intervals,1);
});
test('UI Ready, Skip, Pause, Resume and duration controls persist and clean intervals',async()=>{
  const ui=app();await ui.click({a:'openWorkout'});await ui.click({a:'rest'});assert.equal(ui.stats().intervals,1);
  ui.advance(30000);await ui.click({a:'timerPause'});assert.equal(ui.store.state().timer.pausedRemaining,90000);assert.equal(ui.stats().intervals,0);
  ui.advance(60000);await ui.click({a:'timerPause'});assert.equal(ui.stats().intervals,1);
  await ui.click({a:'timerDuration',s:'60'});assert.equal(ui.node('#timer').textContent,'1:00');
  await ui.click({a:'addTime',s:'15'});assert.equal(ui.node('#timer').textContent,'1:15');
  await ui.click({a:'ready'});assert.equal(ui.store.state().timer.status,'ready');assert.equal(ui.stats().intervals,0);assert.equal(ui.store.state().draft.current,0);
  await ui.click({a:'rest'});await ui.click({a:'skipRest'});assert.equal(ui.store.state().timer.status,'skipped');assert.equal(ui.stats().intervals,0);
});
test('UI background suspension and pageshow reconcile deadlines without background ticks',async()=>{
  const ui=app();await ui.click({a:'rest'});ui.document.visibilityState='hidden';ui.dispatch('visibilitychange');assert.equal(ui.stats().intervals,0);
  ui.advance(60000);ui.document.visibilityState='visible';ui.dispatch('visibilitychange');assert.equal(ui.node('#timer').textContent,'1:00');assert.equal(ui.stats().intervals,1);
  ui.dispatch('pagehide');assert.equal(ui.stats().intervals,0);ui.advance(3600000);ui.dispatch('pageshow');
  assert.equal(ui.store.state().timer.status,'expired');assert.equal(ui.node('#timer').textContent,'0:00');assert.equal(ui.stats().intervals,0);
});
test('UI reload restores running, paused and expired timers',async()=>{
  for(const [s,time,status,label] of [[running(),NOW+60000,'running','1:00'],[action(running(),'pause',{},NOW+30000),NOW+999000,'paused','1:30'],[running(),NOW+999000,'expired','0:00']]){
    const ui=app(new Storage(s),{now:time});await ui.click({a:'openWorkout'});
    assert.equal(ui.store.state().timer.status,status);assert.equal(ui.node('#timer').textContent,label);assert.equal(ui.stats().intervals,status==='running'?1:0);
  }
});
test('UI one interval survives tabs, history and repeated renders, with no duplicate final-set rest',async()=>{
  const ui=app();await ui.click({a:'openWorkout'});
  for(let j=0;j<2;j++){ui.input('reps','8',0,j);ui.input('done',true,0,j)}
  const timer=ui.store.state().timer;await ui.click({a:'completeExercise'});assert.equal(ui.store.state().timer.id,timer.id);
  for(const dataset of [{a:'history'},{tab:'More'},{tab:'Home'},{a:'openWorkout'}])await ui.click(dataset);
  assert.equal(ui.store.state().timer.deadline,timer.deadline);assert.equal(ui.stats().intervals,1);assert.equal(ui.stats().maxIntervals,1);
});
test('UI completion sound/vibration fire once per expiry and can be disabled',async()=>{
  const ui=app(undefined,{alerts:true});await ui.click({a:'toggleRestAlerts'});await ui.click({a:'rest'});
  ui.advance(120000);ui.tick();ui.dispatch('pageshow');ui.dispatch('visibilitychange');ui.tick();
  assert.equal(ui.stats().sounds,1);assert.equal(ui.stats().vibrations,1);
  const reload=app(ui.store,{now:NOW+120000,alerts:true});reload.dispatch('pageshow');assert.equal(reload.stats().vibrations,0);
  await ui.click({a:'addTime',s:'15'});ui.advance(15000);ui.tick();assert.equal(ui.stats().sounds,2);
  await ui.click({a:'toggleRestAlerts'});await ui.click({a:'rest'});ui.advance(120000);ui.tick();assert.equal(ui.stats().sounds,2);
});
test('Unavailable or denied audio/vibration APIs never prevent expiry or Ready',async()=>{
  for(const options of [{},{alerts:true,brokenAPIs:true}]){
    const ui=app(undefined,options);await ui.click({a:'toggleRestAlerts'});await ui.click({a:'rest'});ui.advance(120000);ui.tick();
    assert.equal(ui.store.state().timer.status,'expired');await ui.click({a:'ready'});assert.equal(ui.store.state().timer.status,'ready');
  }
});
test('Expiry save failure stops retry loops, retains timer, and alerts only after retry succeeds',async()=>{
  const ui=app(undefined,{alerts:true});await ui.click({a:'toggleRestAlerts'});await ui.click({a:'rest'});const before=ui.store.value;
  ui.store.fail=true;ui.advance(120000);ui.tick();assert.equal(ui.store.value,before);assert.equal(ui.stats().sounds,0);assert.equal(ui.stats().intervals,0);
  ui.store.fail=false;ui.node('#retrySave').onclick();assert.equal(ui.store.state().timer.status,'expired');assert.equal(ui.stats().sounds,1);
  assert.equal(ui.node('#retrySave').hidden,true);assert.match(ui.node('#noticeText').textContent,/Rest complete/);
});
test('Finish and discard clear intervals only on successful persistence; a new workout has no stale timer',async()=>{
  for(const end of ['finishWorkout','cancel']){
    const ui=app();ui.input('reps','8');ui.input('done',true);const timer=ui.store.state().timer;
    ui.store.fail=true;await ui.click({a:end});assert.equal(ui.store.state().timer.id,timer.id);assert.equal(ui.stats().intervals,1);
    ui.store.fail=false;ui.node('#retrySave').onclick();assert.equal(ui.store.state().draft,null);assert.equal(ui.store.state().timer,null);assert.equal(ui.stats().intervals,0);
    await ui.click({a:'begin'});assert.equal(ui.store.state().timer,null);assert.equal(ui.stats().intervals,0);
  }
});
test('UI rest card uses associated exercise despite review navigation and shows saved previous performance',async()=>{
  const s=completeSet(state()),finished=data.finish(new Storage(),s,NOW).state;
  finished.draft=data.createDraft('custom',s.draft.definition,{id:'next',now:NOW});finished.timer=data.startTimer(finished,0,null,NOW);
  const ui=app(new Storage(finished));await ui.click({a:'openWorkout'});await ui.click({a:'reviewExercise',i:'2'});
  const html=ui.node('#app').innerHTML;assert.match(html,/Rest: Bench press/);assert.match(html,/Next: Bench press - set 1/);assert.match(html,/Previous: BW &times; 8 reps/);
});
test('UI rest preferences and alert choice survive reload',async()=>{
  const ui=app();await ui.click({a:'setRest',type:'compound',s:'180'});await ui.click({a:'toggleRestAlerts'});
  const reloaded=app(ui.store);await reloaded.click({a:'rest'});assert.equal(ui.store.state().timer.duration,180000);assert.equal(ui.store.state().settings.restAlerts,true);
});
test('Removing sets adjusts the rest association or clears only the removed source',()=>{
  let s=completeSet(completeSet(state()),0,1);s.draft=data.addSet(s.draft,0);
  const id=s.timer.id,deadline=s.timer.deadline;
  const after=data.removeSavedSet(new Storage(),s,0,0).state;
  assert.equal(after.timer.setIndex,0);assert.equal(after.timer.id,id);assert.equal(after.timer.deadline,deadline);
  assert.equal(after.timer.upcoming.setIndex,1);
  assert.equal(data.removeSavedSet(new Storage(),after,0,0).state.timer,null);
  assert.equal(data.removeSavedSet(new Storage(),s,0,2).state.timer.setIndex,1);
});
test('Failed set removal retains all sets and timer association until retry',()=>{
  const s=completeSet(completeSet(state()),0,1),store=new Storage(s),before=store.value;store.fail=true;
  const r=data.removeSavedSet(store,s,0,0);assert.equal(r.ok,false);assert.equal(r.state,s);assert.equal(store.value,before);
  store.fail=false;const retry=data.removeSavedSet(store,s,0,0);assert.equal(retry.ok,true);assert.equal(retry.state.timer.setIndex,0);
});
test('UI removing the rest source cleans its interval, with retry on failure',async()=>{
  const ui=app();await ui.click({a:'openWorkout'});ui.input('reps','8');ui.input('done',true);
  ui.store.fail=true;await ui.click({a:'removeSet',i:'0',j:'0'});assert.equal(ui.stats().intervals,1);assert.equal(ui.store.state().draft.sets[0].length,2);
  ui.store.fail=false;ui.node('#retrySave').onclick();assert.equal(ui.stats().intervals,0);assert.equal(ui.store.state().timer,null);
});
test('Editing a completed exercise immediately refreshes upcoming information without completing it',async()=>{
  let s=completeSet(completeSet(state()),0,1);s=data.completeExercise(new Storage(),s,0,NOW).state;
  const ui=app(new Storage(s));await ui.click({a:'openWorkout'});await ui.click({a:'reviewExercise',i:'0'});
  ui.input('kg','25');assert.match(ui.node('#restPanel').innerHTML,/Next: Save &amp; Complete Bench press/);
  assert.deepEqual(ui.store.state().draft.completedExercises,[]);
});
