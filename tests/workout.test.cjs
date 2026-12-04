'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const Data=require('../data.js');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'app.js'),'utf8'),dataSource=fs.readFileSync(path.join(root,'data.js'),'utf8');
const plans=vm.runInNewContext('('+source.match(/^const P=(.+);$/m)[1]+')');
const data=Data.create(plans),NOW=Date.parse('2026-12-03T06:00:00Z');
class FixedDate extends Date{constructor(...args){super(...(args.length?args:[NOW]))}static now(){return NOW}}
class Storage{
  constructor(state){this.value=state?JSON.stringify(state):null;this.fail=false;this.writes=0}
  getItem(key){return key==='fittrack-v2'?this.value:null}
  setItem(key,value){assert.equal(key,'fittrack-v2');if(this.fail){const e=new Error('quota');e.name='QuotaExceededError';throw e}this.value=value;this.writes++}
  state(){return JSON.parse(this.value)}
}
function state(){
  const s=data.blank(new FixedDate());
  const rows=[{...data.fromTuple(plans.A.ex[0]),sets:2},{...data.fromTuple(plans.C.ex[5]),sets:1}];
  s.templates.Mixed=rows;
  s.draft=data.createDraft('template:Mixed',data.templateDefinition('Mixed',rows),{id:'workout-1',now:NOW-600000});
  return s;
}
function checked(s,i=0){
  s.draft.sets[i].forEach((_,j)=>{
    s.draft=data.updateSet(s.draft,i,j,'kg',i===0?'20':'');
    s.draft=data.updateSet(s.draft,i,j,'reps',i===0?'8':'45');
    s.draft=data.updateSet(s.draft,i,j,'done',true);
  });return s;
}
test('Set add/remove preserves neighbors, maintains one set, and validates indexes',()=>{
  const s=state(),d=s.draft;
  let changed=data.addSet(d,0,[{},{},{kg:'25',reps:'10',done:true}]);
  assert.deepEqual(changed.sets[0][2],{kg:'25',reps:'10',done:false});assert.equal(d.sets[0].length,2);
  changed=data.removeSet(changed,0,1);assert.equal(changed.sets[0][1].kg,'25');
  changed=data.removeSet(changed,0,0);assert.throws(()=>data.removeSet(changed,0,0),/at least one/);
  assert.throws(()=>data.removeSet(d,0,99),/unavailable/);assert.throws(()=>data.updateSet(d,0,0,'other',1),/Invalid/);
});
test('Weight/repetition validation rejects negatives, non-finite values, zero and fractional counts',()=>{
  const d=state().draft;
  for(const [field,value] of [['kg','-1'],['kg',Infinity],['kg','abc'],['reps','0'],['reps','1.5'],['reps',NaN],['reps',' '],['done','yes']])assert.throws(()=>data.updateSet(d,0,0,field,value));
  const changed=data.updateSet(d,0,0,'kg','12.75');assert.equal(changed.sets[0][0].kg,'12.75');
  assert.equal(data.updateSet(changed,0,0,'kg','').sets[0][0].kg,'');
  assert.throws(()=>data.updateSet(d,0,0,'done',true),/Enter repetitions/);
});
test('Blank/zero weight supports bodyweight; timed exercises require whole seconds',()=>{
  let d=state().draft;assert.equal(d.definition.ex[1].mode,'timed');
  d=data.updateSet(d,1,0,'reps','30');d=data.updateSet(d,1,0,'done',true);
  assert.equal(d.sets[1][0].done,true);assert.throws(()=>data.updateSet(d,1,0,'reps','.5'),/Seconds/);
  const def=data.templateDefinition('BW',[{name:'Push up',equipment:'Bodyweight',muscle:'Chest',sets:1}]);
  assert.equal(def.ex[0].mode,'bodyweight');
  let bw=data.createDraft('BW',def,{id:'bw',now:NOW});bw=data.updateSet(bw,0,0,'kg','0');bw=data.updateSet(bw,0,0,'reps','12');bw=data.updateSet(bw,0,0,'done',true);
  assert.equal(data.summary(bw,NOW).volume,0);assert.equal(data.summary(bw,NOW).repetitions,12);
});
test('Previous valid performance prefills new workouts without marking sets complete',()=>{
  const s=checked(state()),store=new Storage();const finished=data.finish(store,s,NOW).state;
  const next=data.createDraft(s.draft.plan,s.draft.definition,{id:'workout-2',now:NOW,last:id=>data.last(finished,id)});
  assert.deepEqual(next.sets[0][0],{kg:'20',reps:'8',done:false});assert.deepEqual(next.completedExercises,[]);
  finished.sessions[0].sets[0][0].reps='-3';assert.equal(data.last(finished,next.definition.ex[0].id).length,1);
});
test('Completing an exercise requires all sets and persists status before advancing',()=>{
  const s=state(),store=new Storage(s);let result=data.completeExercise(store,s,0);
  assert.equal(result.ok,false);assert.equal(result.validation,true);assert.equal(store.writes,0);
  checked(s);result=data.completeExercise(store,s,0);
  assert.equal(result.ok,true);assert.equal(result.state.draft.current,1);assert.deepEqual(result.state.draft.completedExercises,[0]);
  assert.equal(data.exerciseStatus(result.state.draft,0),'Completed');assert.equal(s.draft.current,0);
});
test('Failed exercise completion preserves position and draft; retry saves exactly once',()=>{
  const s=checked(state()),store=new Storage(s),raw=store.value;store.fail=true;
  const result=data.completeExercise(store,s,0);assert.equal(result.ok,false);assert.equal(result.state,s);
  assert.equal(s.draft.current,0);assert.deepEqual(s.draft.completedExercises,[]);assert.equal(store.value,raw);
  store.fail=false;const next=data.completeExercise(store,s,0).state;
  assert.equal(next.draft.current,1);assert.deepEqual(data.completeExercise(store,next,0).state.draft.completedExercises,[0]);
});
test('Completed exercises remain reviewable; edits, set changes and clearing values reopen them',()=>{
  const store=new Storage();let s=data.completeExercise(store,checked(state()),0).state;
  s=data.navigateExercise(store,s,0).state;assert.equal(data.exerciseStatus(s.draft,0),'Completed');
  const changed=data.updateSet(s.draft,0,0,'kg','22.5');assert.equal(data.exerciseStatus(changed,0),'Pending');assert.equal(changed.sets[0][0].done,true);
  assert.equal(data.exerciseStatus(data.addSet(s.draft,0),0),'Pending');
  assert.equal(data.exerciseStatus(data.removeSet(s.draft,0,1),0),'Pending');
  const cleared=data.updateSet(s.draft,0,0,'reps','');assert.equal(cleared.sets[0][0].done,false);
});
test('Skip and undo skip are durable, retain entered work, and never duplicate skip entries',()=>{
  const store=new Storage();let s=checked(state());
  s=data.skipExercise(store,s,0,'Busy').state;s=data.skipExercise(store,s,0,'Still busy').state;
  assert.equal(s.draft.skipped.length,1);assert.equal(data.exerciseStatus(s.draft,0),'Skipped');assert.equal(s.draft.sets[0][0].done,true);
  assert.throws(()=>data.updateSet(s.draft,0,0,'kg','5'),/Undo/);
  s=data.load(store).state;s=data.skipExercise(store,s,0,'',true).state;
  assert.equal(data.exerciseStatus(s.draft,0),'Pending');assert.equal(s.draft.current,0);assert.equal(s.draft.sets[0][0].kg,'20');
});
test('Skip, undo, and review navigation do not move or mutate state on quota failure',()=>{
  let s=state(),store=new Storage(s);store.fail=true;
  for(const r of [data.navigateExercise(store,s,1),data.skipExercise(store,s,0)]){assert.equal(r.ok,false);assert.equal(r.state,s)}
  store.fail=false;s=data.skipExercise(store,s,0).state;store.fail=true;
  assert.equal(data.skipExercise(store,s,0,'',true).state,s);assert.equal(data.exerciseStatus(s.draft,0),'Skipped');
});
test('Exercise completion, custom definition, resume index and skipped work survive reload and restore',()=>{
  const store=new Storage();let s=data.completeExercise(store,checked(state()),0).state;
  s=data.skipExercise(store,s,1,'Rest day').state;
  const restored=data.load(store).state;assert.deepEqual(restored.draft,s.draft);
  const imported=data.restore(new Storage(),state(),JSON.stringify(s));assert.equal(imported.ok,true);assert.deepEqual(imported.state.draft,s.draft);
  const corrupt=JSON.parse(JSON.stringify(s));corrupt.draft.completedExercises=[1];
  assert.equal(data.restore(store,s,corrupt).ok,false);
});
test('Finish rejects empty workouts and requires explicit permission for partial workouts',()=>{
  const store=new Storage(),empty=state();assert.equal(data.finishWorkout(store,empty).validation,true);assert.equal(store.writes,0);
  const s=checked(state());const warning=data.finishWorkout(store,s,{now:NOW});assert.equal(warning.needsConfirmation,true);assert.equal(store.writes,0);
  const result=data.finishWorkout(store,s,{allowPartial:true,now:NOW});assert.equal(result.ok,true);assert.equal(result.state.sessions[0].partial,true);assert.equal(result.state.draft,null);
});
test('A fully completed workout finishes without partial confirmation and has accurate summary',()=>{
  const store=new Storage();let s=checked(checked(state()),1);
  s=data.completeExercise(store,s,0).state;s=data.completeExercise(store,s,1).state;
  const result=data.finishWorkout(store,s,{now:NOW});assert.equal(result.ok,true);const record=result.state.sessions[0];
  assert.equal(record.partial,false);
  assert.deepEqual(data.summary(record),{minutes:10,completedExercises:2,skippedExercises:0,totalExercises:2,sets:3,totalSets:3,repetitions:16,seconds:45,volume:320,muscles:['Chest','Core']});
});
test('Weighted holds do not inflate repetitions or lifting volume',()=>{
  const s=checked(state(),1);s.draft=data.updateSet(s.draft,1,0,'kg','10');
  const stats=data.summary(s.draft,NOW);assert.equal(stats.seconds,45);assert.equal(stats.repetitions,0);assert.equal(stats.volume,0);assert.deepEqual(stats.muscles,['Core']);
});
test('Partial finish failure keeps edits and draft; repeated retry cannot duplicate records',()=>{
  const s=checked(state()),store=new Storage(s);store.fail=true;
  assert.equal(data.finishWorkout(store,s,{allowPartial:true,now:NOW}).state,s);
  store.fail=false;const result=data.finishWorkout(store,s,{allowPartial:true,now:NOW});
  assert.equal(data.finishWorkout(store,result.state,{now:NOW}).state.sessions.length,1);
  assert.equal(data.finishWorkout(store,{...result.state,draft:s.draft},{allowPartial:true,now:NOW}).state.sessions.length,1);
});
test('Progress counts completion, skips and performed sets separately, without counting unchecked sets',()=>{
  const s=checked(state());s.draft.skipped=[{exercise:1,reason:'Skip'}];
  const stats=data.summary(s.draft,NOW);assert.equal(stats.completedExercises,0);assert.equal(stats.skippedExercises,1);assert.equal(stats.sets,2);assert.equal(stats.totalSets,3);assert.deepEqual(stats.muscles,['Chest']);
});

// Actual app event handlers, with deterministic storage and DOM adapters; no browser automation.
function app(store=new Storage(state())){
  const nodes=new Map(),listeners={},prompts=[],confirmations=[];let answer=true;
  const node=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',hidden:true,files:[],setAttribute(k,v){this[k]=v},click(){}});return nodes.get(id)};
  const context={Date:FixedDate,console,Blob,localStorage:store,navigator:{},crypto:{randomUUID:()=> 'generated-id'},
    document:{querySelector:node,addEventListener:(type,fn)=>(listeners[type]??=[]).push(fn),createElement:()=>({click(){}})},
    confirm:message=>{confirmations.push(message);return answer},prompt:()=>prompts.shift()??null,
    setTimeout:()=>1,clearTimeout:()=>{},setInterval:()=>1,clearInterval:()=>{},URL:{createObjectURL:()=> 'blob:test',revokeObjectURL:()=>{}}};
  vm.createContext(context);vm.runInContext(dataSource,context);vm.runInContext(source,context);
  async function click(dataset){const button={dataset};for(const fn of listeners.click)await fn({target:{closest:()=>button}})}
  function input(f,value,i=0,j=0,badInput=false){const target={dataset:{f,i:String(i),j:String(j)},type:f==='done'?'checkbox':'number',value,checked:value,validity:{badInput}};for(const fn of listeners.input)fn({target});return target}
  return {node,click,input,store,prompts,confirmations,confirm:value=>{answer=value}};
}
test('UI exposes explicit completion/finish, correct units, status, and set controls',async()=>{
  const ui=app();await ui.click({a:'openWorkout'});const html=ui.node('#app').innerHTML;
  assert.match(html,/Save &amp; Complete Exercise/);assert.match(html,/Finish Workout/);assert.match(html,/Repetitions/);assert.match(html,/Pending/);assert.match(html,/data-a="removeSet"/);
  await ui.click({a:'reviewExercise',i:'1'});assert.match(ui.node('#app').innerHTML,/Seconds/);
});
test('UI auto-saves every accepted input and set change; rejected inputs do not change stored values',async()=>{
  const ui=app();await ui.click({a:'openWorkout'});const before=ui.store.writes;
  ui.input('kg','25');assert.equal(ui.store.state().draft.sets[0][0].kg,'25');ui.input('reps','10');ui.input('done',true);
  await ui.click({a:'addSet'});assert.equal(ui.store.state().draft.sets[0].length,3);
  await ui.click({a:'removeSet',i:'0',j:'2'});assert.equal(ui.store.state().draft.sets[0].length,2);assert.equal(ui.store.writes,before+5);
  const raw=ui.store.value,x=ui.input('kg','-1');assert.equal(ui.store.value,raw);assert.equal(x.value,'25');assert.equal(ui.node('#notice').role,'alert');
  ui.input('reps','',0,0,true);assert.equal(ui.store.value,raw);
});
test('UI completion validation and quota failures do not advance; successful retry persists completion',async()=>{
  const ui=app();await ui.click({a:'openWorkout'});await ui.click({a:'completeExercise'});assert.equal(ui.store.state().draft.current,0);
  for(let j=0;j<2;j++){ui.input('reps','8',0,j);ui.input('done',true,0,j)}
  ui.store.fail=true;await ui.click({a:'completeExercise'});assert.match(ui.node('#noticeText').textContent,/storage is full/);assert.equal(ui.store.state().draft.current,0);
  ui.store.fail=false;ui.node('#retrySave').onclick();assert.equal(ui.store.state().draft.current,1);assert.deepEqual(ui.store.state().draft.completedExercises,[0]);
  const reloaded=app(ui.store);await reloaded.click({a:'openWorkout'});assert.match(reloaded.node('#app').innerHTML,/Plank/);
});
test('UI editing a completed exercise refreshes status and completion totals',async()=>{
  const store=new Storage();data.completeExercise(store,checked(state()),0);const ui=app(store);
  await ui.click({a:'reviewExercise',i:'0'});await ui.click({a:'openWorkout'});ui.input('kg','21');
  assert.deepEqual(store.state().draft.completedExercises,[]);assert.equal(ui.node('#exerciseStatus').textContent,'Pending');assert.match(ui.node('#workoutProgress').textContent,/0\/2 exercises/);
});
test('UI undo skip preserves work and does not finish the last exercise automatically',async()=>{
  const ui=app();await ui.click({a:'openWorkout'});ui.prompts.push('Busy');await ui.click({a:'skip'});
  await ui.click({a:'reviewExercise',i:'0'});assert.match(ui.node('#app').innerHTML,/Undo skip/);await ui.click({a:'undoSkip'});assert.equal(ui.store.state().draft.skipped.length,0);
  await ui.click({a:'reviewExercise',i:'1'});await ui.click({a:'skip'});assert.ok(ui.store.state().draft);assert.equal(ui.store.state().sessions.length,0);
});
test('UI partial finish cancellation preserves the draft, confirmation saves and displays summary',async()=>{
  const ui=app(new Storage(checked(state())));await ui.click({a:'openWorkout'});ui.confirm(false);
  await ui.click({a:'finishWorkout'});assert.ok(ui.store.state().draft);assert.equal(ui.store.state().sessions.length,0);assert.match(ui.confirmations[0],/partial workout/);
  ui.confirm(true);await ui.click({a:'finishWorkout'});assert.equal(ui.store.state().draft,null);assert.match(ui.node('#app').innerHTML,/Workout summary/);assert.match(ui.node('#app').innerHTML,/320 kg lifting volume/);assert.match(ui.node('#app').innerHTML,/20 kg/);
});
test('UI history is accessible mid-workout without changing the draft, and resume retains position',async()=>{
  const s=checked(state()),store=new Storage(),finished=data.finish(store,s,NOW).state;
  finished.draft=data.createDraft(s.draft.plan,s.draft.definition,{id:'second',now:NOW});finished.draft.current=1;data.persist(store,finished);
  const ui=app(store);await ui.click({a:'openWorkout'});const before=JSON.stringify(store.state().draft);
  await ui.click({a:'history'});assert.match(ui.node('#app').innerHTML,/Flat bench press/);assert.match(ui.node('#app').innerHTML,/Bodyweight/);assert.match(ui.node('#app').innerHTML,/Not completed/);assert.equal(JSON.stringify(store.state().draft),before);
  await ui.click({a:'openWorkout'});assert.equal(store.state().draft.current,1);assert.match(ui.node('#app').innerHTML,/EXERCISE 2 OF 2/);
});
test('UI autosave quota failure retains the latest edits in memory for retry',async()=>{
  const ui=app();await ui.click({a:'openWorkout'});ui.store.fail=true;ui.input('kg','42');ui.input('reps','12');
  assert.equal(ui.store.state().draft.sets[0][0].kg,'');ui.store.fail=false;ui.node('#retrySave').onclick();
  assert.equal(ui.store.state().draft.sets[0][0].kg,'42');assert.equal(ui.store.state().draft.sets[0][0].reps,'12');
});
test('UI fully completed workout finishes without confirmation and history escapes imported names',async()=>{
  const store=new Storage();let s=checked(checked(state()),1);s=data.completeExercise(store,s,0).state;s=data.completeExercise(store,s,1).state;
  const ui=app(store);await ui.click({a:'finishWorkout'});assert.equal(ui.confirmations.length,0);assert.equal(store.state().sessions[0].partial,false);
  const raw=store.state();raw.sessions[0].definition.ex[0].name='<img src=x onerror=alert(1)>';data.persist(store,raw);
  const loaded=app(store);await loaded.click({a:'history'});assert.match(loaded.node('#app').innerHTML,/&lt;img/);assert.doesNotMatch(loaded.node('#app').innerHTML,/<img src=x/);
});
