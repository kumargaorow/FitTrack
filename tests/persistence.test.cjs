'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {execFileSync} = require('node:child_process');
const Data = require('../data.js');
const root = path.resolve(__dirname, '..');
const appSource = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const dataSource = fs.readFileSync(path.join(root, 'data.js'), 'utf8');
const NOW = Date.parse('2026-12-02T20:00:00Z'); // 01:30 on Dec 3 in India.
const copy = x => JSON.parse(JSON.stringify(x));
class FixedDate extends Date {
  constructor(...args) { super(...(args.length ? args : [NOW])); }
  static now() { return NOW; }
}
const plans = vm.runInNewContext('(' + appSource.match(/^const P=(.+);$/m)[1] + ')');
const data = Data.create(plans);
// Derive fixtures from the actual original source, including its initial state and set counts.
const v1Source = execFileSync('git', ['show','main:app.js'], {cwd:root, encoding:'utf8'});
const v1 = vm.runInNewContext(v1Source.split('let state;')[0] + ';({plans,initial})', {Date:FixedDate});
function fixture() {
  const state = copy(v1.initial());
  const sets = v1.plans.C.ex.map(e => Array.from({length:e[1]}, () => ({kg:'',reps:'',done:false})));
  sets[0][0] = {kg:'25',reps:'10',done:true};
  state.sessions = [{id:'v1-session',plan:'C',start:NOW-3600000,time:NOW-1800000,date:'2026-12-02',minutes:30,sets:copy(sets)}];
  state.draft = {plan:'C',start:NOW-600000,sets:copy(sets)};
  state.food = [{id:'food-1',date:'2026-12-02',name:'Paneer',protein:18,cal:265}];
  state.body = [{date:'2026-12-01',weight:74.5,waist:85}];
  state.photos = [{id:'photo-1',date:'2026-12-01',pose:'Front',src:'data:image/jpeg;base64,/9j/2Q=='}];
  state.goal = 140;
  return state;
}
class Storage {
  constructor(entries = {}) { this.map = new Map(Object.entries(entries)); this.writes = 0; this.fail = null; this.failRead = false; }
  getItem(key) { if(this.failRead) throw new Error('Access denied'); return this.map.get(key) ?? null; }
  setItem(key, value) { if(this.fail) { const e = new Error('Simulated failure'); e.name=this.fail; throw e; } this.map.set(key,value); this.writes++; }
  state() { return JSON.parse(this.getItem('fittrack-v2')); }
}
function active() {
  const state = data.blank(new FixedDate());
  state.draft = data.createDraft('A', data.builtin('A'), {id:'session-1',now:NOW-600000});
  state.draft.sets[0][0] = {kg:'20',reps:'8',done:true};
  return state;
}
function custom() {
  const state = data.blank(new FixedDate());
  state.templates.Short = [data.fromTuple(plans.A.ex[0]),data.fromTuple(plans.A.ex[1])];
  state.draft = data.createDraft('template:Short',data.templateDefinition('Short',state.templates.Short),{id:'custom-1',now:NOW-600000});
  state.draft.sets[0][0] = {kg:'30',reps:'8',done:true};
  return state;
}
test('1. V1 migration preserves every collection, preferences, labels and incomplete sets', () => {
  const original=fixture(), raw=JSON.stringify(original), store=new Storage({'fittrack-v1':raw});
  const result=data.load(store);assert.equal(result.ok,true);
  const s=result.state;
  assert.deepEqual(s.sessions[0].sets,original.sessions[0].sets);
  assert.deepEqual(s.food,original.food);assert.deepEqual(s.photos,original.photos);
  assert.deepEqual(s.body.map(({id,...r})=>r),original.body);
  assert.equal(s.goal,140);assert.equal(s.draft.start,original.draft.start);
  assert.deepEqual(s.draft.skipped,[]);assert.equal(s.draft.current,0);assert.ok(s.draft.id);
  assert.equal(s.sessions[0].definition.ex[2].name,'Reverse lunge (per leg)');
  assert.equal(s.sessions[0].definition.ex[5].name,'Plank (seconds)');
  assert.equal(store.getItem('fittrack-v1'),raw);
});
test('2. Repeated migration is idempotent and generated identifiers are deterministic', () => {
  const original=fixture();delete original.sessions[0].id;
  const store=new Storage({'fittrack-v1':JSON.stringify(original)}), first=data.load(store).state;
  const encoded=store.getItem('fittrack-v2'), writes=store.writes;
  assert.deepEqual(data.load(store).state,first);assert.equal(store.writes,writes);
  assert.equal(store.getItem('fittrack-v2'),encoded);
  assert.equal(data.normalize(original).draft.id,first.draft.id);
  assert.equal(data.normalize(original).sessions[0].id,first.sessions[0].id);
  assert.equal(first.sessions.length,1);
});
test('3. Custom templates and their session definitions persist across reload', () => {
  const s=custom(),store=new Storage();assert.equal(data.persist(store,s).ok,true);
  const restored=data.load(store).state;
  assert.equal(restored.templates.Short[0].id,s.templates.Short[0].id);
  assert.deepEqual(restored.draft.definition,s.draft.definition);
  assert.equal(restored.draft.plan,'template:Short');
});
test('4. Replacement persists a new snapshot without mutating A-E or prior snapshots', () => {
  const s=active(), before=JSON.stringify(plans), original=s.draft.definition;
  s.draft.sets[0][0].done=false;
  s.draft=data.replaceExercise(s.draft,0,data.fromTuple(plans.C.ex[1]));
  const store=new Storage();data.persist(store,s);
  assert.equal(data.load(store).state.draft.definition.ex[0].name,'Machine chest press');
  assert.equal(original.ex[0].name,'Flat bench press');assert.equal(JSON.stringify(plans),before);
  assert.equal(s.draft.sets[0][0].kg,'');assert.ok(Object.isFrozen(s.draft.definition.ex[0]));
});
test('5. Resume retains stable session ID, position, values and skipped exercises', () => {
  const s=custom();s.draft.current=1;s.draft.skipped=[{exercise:0,reason:'Equipment busy'}];
  const store=new Storage();data.persist(store,s);
  assert.deepEqual(data.load(store).state.draft,s.draft);
});
test('6. Missing legacy custom definitions preserve all sets with safe placeholders', () => {
  const raw=fixture();raw.version=2;raw.draft.plan='Xlost';raw.sessions[0].plan='Xlost';
  const s=data.normalize(raw);
  assert.equal(s.draft.definition.ex.length,raw.draft.sets.length);
  assert.deepEqual(s.sessions[0].sets,raw.sessions[0].sets);
  assert.match(s.draft.definition.ex[0].name,/Unknown exercise/);
  assert.deepEqual({...data.recoveryTimes(s)},{});
});
test('7. Finish persists history and clears the draft atomically with the original ID', () => {
  const s=active(),store=new Storage();data.persist(store,s);
  const result=data.finish(store,s,NOW);assert.equal(result.ok,true);
  assert.equal(result.state.draft,null);assert.equal(store.state().draft,null);
  assert.equal(store.state().sessions[0].id,'session-1');assert.equal(store.state().sessions[0].volume,160);
  assert.ok(store.state().sessions[0].definition.ex[0].id);
  assert.equal(s.draft.id,'session-1'); // The proposed write never mutated its input.
});
test('8. Persistence reports quota and other LocalStorage exceptions explicitly', () => {
  const store=new Storage();store.fail='QuotaExceededError';
  assert.match(data.persist(store,active()).error,/storage is full/);
  store.fail='SecurityError';assert.match(data.persist(store,active()).error,/unavailable/);
  store.failRead=true;assert.equal(data.load(store).state,null);
});
test('9. Failed finish retains the draft and unsaved edits; retry succeeds', () => {
  const s=active(),store=new Storage();data.persist(store,s);const previous=store.getItem('fittrack-v2');
  s.draft.sets[0][0].kg='42';store.fail='QuotaExceededError';
  const result=data.finish(store,s,NOW);assert.equal(result.ok,false);assert.equal(result.state,s);
  assert.equal(result.state.draft.sets[0][0].kg,'42');assert.equal(store.getItem('fittrack-v2'),previous);
  store.fail=null;assert.equal(data.finish(store,s,NOW).state.sessions[0].sets[0][0].kg,'42');
});
test('10. Repeated finish with the same session ID cannot append duplicate history', () => {
  const s=active(),store=new Storage(), first=data.finish(store,s,NOW).state;
  assert.equal(data.finish(store,first,NOW).state.sessions.length,1);
  const replay={...first,draft:s.draft};
  assert.equal(data.finish(store,replay,NOW).state.sessions.length,1);
  assert.equal(store.state().sessions[0].id,'session-1');
});
test('11. Valid V1 backup restore preserves dates and normalizes draft properties', () => {
  const store=new Storage(), current=active(), backup=fixture();
  const result=data.restore(store,current,JSON.stringify(backup));assert.equal(result.ok,true);
  assert.equal(result.state.sessions[0].date,'2026-12-02');assert.equal(result.state.draft.current,0);
  assert.deepEqual(result.state.draft.skipped,[]);assert.equal(result.state.goal,140);
});
test('12. V2 backup restore retains templates, replacements and history after reload', () => {
  const s=custom();s.draft.sets[0][0].done=false;
  s.draft=data.replaceExercise(s.draft,0,data.fromTuple(plans.C.ex[1]));s.draft.sets[0][0]={kg:'10',reps:'12',done:true};
  const history=data.finish(new Storage(),s,NOW).state;
  history.draft=data.createDraft('A',data.builtin('A'),{id:'next',now:NOW});
  const store=new Storage();assert.equal(data.restore(store,active(),JSON.stringify(history)).ok,true);
  const result=data.load(store).state;
  assert.equal(result.sessions[0].definition.ex[0].name,'Machine chest press');
  assert.equal(result.draft.id,'next');assert.equal(result.templates.Short.length,2);
});
test('13. Invalid backups are rejected before writing or replacing current data', () => {
  const current=active(),store=new Storage();data.persist(store,current);const raw=store.getItem('fittrack-v2');
  const invalid=['{',null,[],{version:99}, {...fixture(),food:[{date:'2026-12-02',name:'x',protein:'18'}]}, {...fixture(),body:[{date:'2026-13-02',weight:70}]}, {...fixture(),settings:{rest:'90'}}, {...fixture(),templates:{bad:[null]}}, {...fixture(),photos:[{date:'2026-12-02',pose:'Front',src:'javascript:bad'}]}, {...fixture(),sessions:[{plan:'A',sets:[[null]],date:'2026-12-02'}]}];
  for(const backup of invalid){const r=data.restore(store,current,backup);assert.equal(r.ok,false);assert.equal(r.state,current);assert.equal(store.getItem('fittrack-v2'),raw)}
});
test('14. Template deletion persists independently of drafts and historical definitions', () => {
  const s=custom(),store=new Storage(), done=data.finish(store,s,NOW).state;
  done.draft=s.draft;
  const result=data.deleteTemplate(store,done,'Short');assert.equal(result.ok,true);
  const reload=data.load(store).state;
  assert.equal(reload.templates.Short,undefined);assert.equal(reload.sessions[0].definition.ex[0].name,'Flat bench press');
  assert.equal(reload.draft.definition.name,'Short');
});
test('15. History and active snapshots are independent of future template changes', () => {
  const s=custom(),store=new Storage(), completed=data.finish(store,s,NOW).state;
  const original=JSON.stringify(completed.sessions[0]);
  completed.templates.Short[0].name='Changed template';
  assert.equal(JSON.stringify(completed.sessions[0]),original);
  assert.equal(s.draft.definition.ex[0].name,'Flat bench press');
  assert.throws(()=>{completed.sessions[0].definition.ex[0].name='Mutate history'},TypeError);
});
test('16. Local date before 05:30 in India is Dec 3; historical dates stay unchanged', () => {
  const output=execFileSync(process.execPath,['-e',"const D=require('./data.js');process.stdout.write(D.localDate(new Date('2026-12-02T20:00:00Z')))"],{cwd:root,encoding:'utf8',env:{...process.env,TZ:'Asia/Kolkata'}});
  assert.equal(output,'2026-12-03');assert.equal(data.normalize(fixture()).sessions[0].date,'2026-12-02');
});
test('17. Recovery counts only valid completed sets of the snapshotted exercises', () => {
  const s=data.normalize(fixture());const times=data.recoveryTimes(s);
  assert.equal(times.Back,NOW-1800000);assert.equal(times.Chest,undefined);assert.equal(times.Legs,undefined);
  s.sessions[0].sets[0][0].done=false;assert.deepEqual({...data.recoveryTimes(s)},{});
  s.sessions.push({time:NOW,sets:[]});assert.doesNotThrow(()=>data.recoveryTimes(s));
});
test('Failed restore keeps current memory and stored bytes; deletion failure is retryable', () => {
  const current=custom(),store=new Storage();data.persist(store,current);const raw=store.getItem('fittrack-v2');store.fail='QuotaExceededError';
  const result=data.restore(store,current,fixture());assert.equal(result.ok,false);assert.equal(result.state,current);
  assert.equal(store.getItem('fittrack-v2'),raw);
  const deletion=data.deleteTemplate(store,current,'Short');assert.equal(deletion.ok,false);assert.equal(deletion.state,current);
  store.fail=null;assert.equal(data.deleteTemplate(store,current,'Short').ok,true);
});
test('Migration failure does not overwrite malformed data or silently reset valid V1 records', () => {
  const raw=JSON.stringify(fixture()),store=new Storage({'fittrack-v1':raw,'fittrack-v2':'{broken'});
  assert.equal(data.load(store).state,null);assert.equal(store.writes,0);assert.equal(store.getItem('fittrack-v2'),'{broken');
  store.map.delete('fittrack-v2');store.fail='QuotaExceededError';
  const result=data.load(store);assert.equal(result.ok,false);assert.equal(result.state.sessions.length,1);
  assert.equal(store.getItem('fittrack-v1'),raw);assert.equal(store.getItem('fittrack-v2'),null);
});
test('Optional defaults preserve empty measurements, preferences and duplicate legacy records', () => {
  const raw=fixture();raw.body=[];raw.preferences={units:'kg'};raw.settings={sound:false};raw.sessions.push(copy(raw.sessions[0]));
  const normalized=data.normalize(raw);assert.deepEqual(normalized.body,[]);assert.deepEqual(normalized.preferences,raw.preferences);
  assert.equal(normalized.settings.sound,false);assert.equal(normalized.settings.rest,90);
  assert.equal(normalized.sessions.length,2);assert.notEqual(normalized.sessions[0].id,normalized.sessions[1].id);
  assert.deepEqual(data.normalize(normalized),normalized);
});
test('Completed exercises cannot silently be replaced and attributed to a different movement', () => {
  assert.throws(()=>data.replaceExercise(active().draft,0,data.fromTuple(plans.C.ex[1])),/Uncheck/);
});
test('Previous performance follows saved exercise IDs and never reattributes replaced sets', () => {
  const s=active(),store=new Storage(),finished=data.finish(store,s,NOW).state;
  const originalId=s.draft.definition.ex[0].id,replacement=data.fromTuple(plans.C.ex[1]);
  assert.equal(data.last(finished,originalId)[0].kg,'20');
  assert.deepEqual(data.last(finished,replacement.id),[]);
  assert.equal(data.finish(store,{...finished,draft:data.createDraft('A',data.builtin('A'),{id:'empty',now:NOW})},NOW).ok,false);
});

// Execute the actual browser scripts against a tiny DOM/storage adapter. No browser or server.
function app(store=new Storage()) {
  const nodes=new Map(),listeners={},prompts=[],confirmations=[];let confirmation=true,serial=0;
  const node=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',hidden:true,files:[],setAttribute(k,v){this[k]=v},click(){}});return nodes.get(id)};
  const context={Date:FixedDate,console,Blob,localStorage:store,navigator:{},crypto:{randomUUID:()=>`test-${++serial}`},
    document:{querySelector:node,addEventListener:(type,fn)=>(listeners[type]??=[]).push(fn),createElement:()=>({click(){}})},
    confirm:message=>{confirmations.push(message);return confirmation},prompt:()=>prompts.shift()??null,
    setTimeout:()=>1,clearTimeout:()=>{},setInterval:()=>1,clearInterval:()=>{},URL:{createObjectURL:()=> 'blob:test',revokeObjectURL:()=>{}}};
  vm.createContext(context);vm.runInContext(dataSource,context);vm.runInContext(appSource,context);
  async function click(dataset){const button={dataset};for(const handler of listeners.click)await handler({target:{closest:()=>button}})}
  function input(f,value,i=0,j=0){for(const handler of listeners.input)handler({target:{dataset:{f,i:String(i),j:String(j)},type:f==='done'?'checkbox':'number',checked:value,value}})}
  return {node,click,input,prompts,confirmations,confirm:answer=>{confirmation=answer},store};
}
test('App integration: custom workout reload, direct Workout resume, and replacement', async () => {
  const store=new Storage(),ui=app(store);ui.prompts.push('Short','Flat bench press,Lat pulldown');
  await ui.click({a:'newTemplate'});await ui.click({a:'useTemplate',t:'Short'});
  ui.prompts.push('Machine chest press');await ui.click({a:'editExercise'});
  await ui.click({a:'nextExercise'});
  const reloaded=app(store);assert.match(reloaded.node('#app').innerHTML,/Short/);
  await reloaded.click({tab:'Workout'});assert.match(reloaded.node('#app').innerHTML,/Lat pulldown/);
  await reloaded.click({a:'prevExercise'});assert.match(reloaded.node('#app').innerHTML,/Machine chest press/);
});
test('App integration: quota error is visible, draft survives, retry finishes exactly once', async () => {
  const s=custom();s.draft.current=1;const store=new Storage({'fittrack-v2':JSON.stringify(s)}),ui=app(store);
  await ui.click({a:'openWorkout'});store.fail='QuotaExceededError';
  ui.input('kg','99',0);await ui.click({a:'nextExercise'});
  assert.equal(ui.node('#notice').hidden,false);assert.equal(ui.node('#notice').role,'alert');assert.equal(ui.node('#retrySave').hidden,false);
  assert.match(ui.node('#noticeText').textContent,/storage is full/);assert.ok(store.state().draft);
  store.fail=null;ui.node('#retrySave').onclick();
  assert.equal(store.state().draft,null);assert.equal(store.state().sessions.length,1);assert.equal(store.state().sessions[0].sets[0][0].kg,'99');
  ui.node('#retrySave').onclick();assert.equal(store.state().sessions.length,1);
});
test('App integration: template deletion confirms once, cancellation and failed deletion preserve data', async () => {
  const s=custom(),store=new Storage({'fittrack-v2':JSON.stringify(s)}),ui=app(store);
  ui.confirm(false);await ui.click({a:'deleteTemplate',t:'Short'});assert.equal(ui.confirmations.length,1);assert.ok(store.state().templates.Short);
  ui.confirm(true);store.fail='QuotaExceededError';await ui.click({a:'deleteTemplate',t:'Short'});assert.ok(store.state().templates.Short);
  store.fail=null;ui.node('#retrySave').onclick();assert.equal(store.state().templates.Short,undefined);
  assert.equal(ui.confirmations.length,2);assert.ok(store.state().draft.definition);
});
test('App integration: V1 skip and missing-definition home/recovery render safely', async () => {
  const raw=fixture(),store=new Storage({'fittrack-v1':JSON.stringify(raw)}),ui=app(store);
  await ui.click({a:'openWorkout'});await ui.click({a:'skip'});assert.equal(store.state().draft.skipped.length,1);
  raw.version=2;raw.draft.plan='Xlost';raw.sessions[0].plan='Xlost';
  const unknown=app(new Storage({'fittrack-v2':JSON.stringify(raw)}));
  assert.match(unknown.node('#app').innerHTML,/definition unavailable/);await unknown.click({a:'openWorkout'});
  assert.match(unknown.node('#app').innerHTML,/Unknown exercise/);
});
test('App integration: backup validation rejects nested corruption without confirmation or overwrite', async () => {
  const store=new Storage(),ui=app(store);const raw=store.getItem('fittrack-v2');ui.node('#backup').onclick();
  ui.node('#import').files=[{text:async()=>JSON.stringify({...fixture(),sessions:[{plan:'A',sets:'bad'}]})}];
  await ui.node('#restore').onclick();assert.equal(store.getItem('fittrack-v2'),raw);assert.equal(ui.confirmations.length,0);
  assert.match(ui.node('#noticeText').textContent,/Invalid FitTrack backup/);
  ui.node('#import').files=[{text:async()=>JSON.stringify(fixture())}];await ui.node('#restore').onclick();
  assert.equal(store.state().sessions.length,1);assert.equal(ui.confirmations.length,1);
});
test('App integration: invalid stored state is blocked without deleting either storage key', () => {
  const store=new Storage({'fittrack-v2':'bad','fittrack-v1':JSON.stringify(fixture())});const ui=app(store);
  assert.match(ui.node('#app').innerHTML,/Stored data needs attention/);assert.equal(store.writes,0);
  assert.equal(ui.node('#notice').hidden,false);assert.equal(store.getItem('fittrack-v2'),'bad');
});
test('App integration: discard retains its retry action and draft across successive failures', async () => {
  const store=new Storage({'fittrack-v2':JSON.stringify(active())}),ui=app(store);
  await ui.click({a:'openWorkout'});store.fail='QuotaExceededError';await ui.click({a:'cancel'});
  ui.node('#retrySave').onclick();assert.equal(ui.node('#retrySave').hidden,false);assert.ok(store.state().draft);
  store.fail=null;ui.node('#retrySave').onclick();assert.equal(store.state().draft,null);
});
test('App integration: storage access can recover without resetting existing records', () => {
  const store=new Storage({'fittrack-v1':JSON.stringify(fixture())});store.failRead=true;
  const ui=app(store);assert.equal(store.writes,0);
  store.failRead=false;ui.node('#retrySave').onclick();assert.equal(store.state().sessions.length,1);
  assert.match(ui.node('#app').innerHTML,/Resume workout/);assert.equal(ui.node('#notice').hidden,true);
});
test('Offline shell includes data layer and accessible retry controls', () => {
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  assert.ok(html.indexOf('src="data.js"')<html.indexOf('src="app.js"'));
  for(const id of ['notice','noticeText','retrySave','dismissNotice'])assert.ok(html.includes(`id="${id}"`));
  assert.match(html,/aria-live="polite"/);
  const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');assert.match(sw,/'\.\/data.js'/);
});
