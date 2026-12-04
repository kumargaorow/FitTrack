'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const Data=require('../data.js'),root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'app.js'),'utf8'),dataSource=fs.readFileSync(path.join(root,'data.js'),'utf8');
const plans=vm.runInNewContext('('+source.match(/^const P=(.+);$/m)[1]+')'),data=Data.create(plans),NOW=Date.parse('2026-12-04T06:00:00Z'),DAY=86400000;
const copy=x=>JSON.parse(JSON.stringify(x)),byId=id=>data.programs().find(p=>p.id===id),exercise=name=>data.exercises().find(e=>e.id===data.equivalentId(Data.exerciseId(name)));
class Storage{
 constructor(s){this.value=s?JSON.stringify(s):null;this.v1=null;this.fail=false;this.writes=0}
 getItem(k){return k==='fittrack-v1'?this.v1:this.value}
 setItem(k,v){assert.equal(k,'fittrack-v2');if(this.fail){const e=new Error('quota');e.name='QuotaExceededError';throw e}this.value=v;this.writes++}
 state(){return JSON.parse(this.value)}
}
function blank(){return data.blank(new Date(NOW))}
let serial=0;
function started(s=blank(),id='bodybuilding-5',key='chest',now=NOW){const r=data.beginProgram(new Storage(),s,id,key,{id:'session-'+(++serial),now});assert.equal(r.ok,true,r.error);return r.state}
function checked(s){return {...s,draft:{...s.draft,completedExercises:s.draft.sets.map((_,i)=>i),sets:s.draft.sets.map((a,i)=>a.map(()=>({kg:s.draft.definition.ex[i].mode==='timed'?'':'10',reps:s.draft.definition.ex[i].mode==='timed'?'30':'10',done:true})))}}}
function finished(s,id,key,now=NOW){const r=data.finishWorkout(new Storage(),checked(started(s,id,key,now-600000)),{now});assert.equal(r.ok,true,r.error);return r.state}
function specs(id,key,expected){
 const ex=byId(id).sessions.find(s=>s.id===key).definition.ex;
 assert.deepEqual(ex.map(e=>[e.id,e.sets,e.min,e.max]),expected.map(([name,...target])=>[exercise(name).id,...target]));
}
test('All four immutable programs have the required sessions and frequencies',()=>{
 assert.equal(data.programs().length,4);
 for(const [id,count]of [['bodybuilding-5',5],['ppl-3',3],['combined-4',4],['full-body',5]]){const p=byId(id);assert.equal(p.sessions.length,count);assert.ok(p.frequency);assert.ok(Object.isFrozen(p.sessions[0].definition));}
 assert.deepEqual(byId('full-body').rotation,['A','B','C']);assert.match(byId('bodybuilding-5').notes,/Thu Rest.*Sun Rest/);
});
test('Five-day chest and back prescriptions match the supplied plan exactly',()=>{
 specs('bodybuilding-5','chest',[['Flat Barbell Bench Press',3,8,10],['Incline Dumbbell Press',3,8,12],['Pec Deck',3,12,15],['High-to-Low Cable Fly',3,12,15]]);
 specs('bodybuilding-5','back',[['Lat Pulldown',3,8,12],['Seated Cable Row',3,10,12],['Single-Arm Dumbbell Row',3,10,12],['Straight-Arm Pulldown',3,12,15]]);
});
test('Five-day legs, shoulders/abs and arms prescriptions match exactly',()=>{
 specs('bodybuilding-5','legs',[['Leg Press',3,10,12],['Romanian Deadlift',3,8,12],['Leg Extension',3,12,15],['Seated Leg Curl',3,10,15],['Standing Calf Raise',3,12,20]]);
 specs('bodybuilding-5','shoulders-abs',[['Dumbbell Shoulder Press',3,8,12],['Dumbbell Lateral Raise',3,12,15],['Reverse Pec Deck',3,12,15],['Cable Face Pull',3,12,15],['Plank',3,30,45],['Cable Crunch',3,12,15]]);
 specs('bodybuilding-5','arms',[['EZ-Bar Biceps Curl',3,8,12],['Incline Dumbbell Curl',3,10,12],['Hammer Curl',3,12,15],['Rope Triceps Pushdown',3,10,12],['Overhead Cable Triceps Extension',3,10,15]]);
});
test('Three-day PPL prescriptions match exactly, including timed core work',()=>{
 specs('ppl-3','push',[['Flat Bench Press',3,8,10],['Incline Dumbbell Press',3,8,12],['Dumbbell Shoulder Press',3,8,12],['Lateral Raise',3,12,15],['Rope Triceps Pushdown',3,10,15]]);
 specs('ppl-3','pull',[['Lat Pulldown',3,8,12],['Seated Cable Row',3,8,12],['Chest-Supported Row',3,10,12],['Reverse Pec Deck',3,12,15],['Biceps Curl',3,10,12],['Hammer Curl',3,12,15]]);
 specs('ppl-3','legs-core',[['Leg Press',3,10,12],['Romanian Deadlift',3,8,12],['Leg Extension',3,12,15],['Seated Leg Curl',3,10,15],['Standing Calf Raise',3,12,20],['Plank',3,30,45]]);
});
test('Four-day prescriptions match and share the specified leg/shoulder targets',()=>{
 specs('combined-4','chest-triceps',[['Flat Bench Press',3,8,10],['Incline Dumbbell Press',3,8,12],['Pec Deck',3,12,15],['Rope Triceps Pushdown',3,10,15],['Overhead Cable Triceps Extension',3,10,15]]);
 specs('combined-4','back-biceps',[['Lat Pulldown',3,8,12],['Seated Cable Row',3,8,12],['Single-Arm Dumbbell Row',3,10,12],['EZ-Bar Biceps Curl',3,10,12],['Hammer Curl',3,12,15]]);
 for(const key of ['legs','shoulders-abs'])assert.deepEqual(byId('combined-4').sessions.find(s=>s.id===key).definition.ex,byId('bodybuilding-5').sessions.find(s=>s.id===key).definition.ex);
});
test('Fresh first-run defaults to five-day; existing V1/V2 without preferences stay full-body',()=>{
 const store=new Storage(),fresh=data.load(store);assert.equal(fresh.state.training.selectedProgram,'bodybuilding-5');const writes=store.writes;data.load(store);assert.equal(store.writes,writes);
 for(const version of [1,2]){const old=blank();old.version=version;delete old.training;const r=data.normalize(old);assert.equal(r.training.selectedProgram,'full-body');assert.equal(r.sessions.length,0);}
 const v1=new Storage();v1.v1=JSON.stringify({...blank(),version:1,training:undefined});const original=v1.v1;data.load(v1);assert.equal(v1.v1,original);
});
test('Program activation persists and reload restores the selected program',()=>{
 const s=blank(),store=new Storage(s),r=data.selectProgram(store,s,'bodybuilding-5');assert.equal(r.ok,true);assert.equal(data.selectedProgram(r.state).id,'bodybuilding-5');
 assert.equal(data.load(store).state.training.selectedProgram,'bodybuilding-5');assert.equal(s.training.selectedProgram,'full-body');
});
test('Each program retains independent progress when switching between three and five days',()=>{
 let s=finished(blank(),'bodybuilding-5','chest');s=data.selectProgram(new Storage(),s,'ppl-3').state;s=finished(s,'ppl-3','push');
 assert.deepEqual(s.training.progress['bodybuilding-5'].completed,['chest']);assert.deepEqual(s.training.progress['ppl-3'].completed,['push']);
 s=data.selectProgram(new Storage(),s,'bodybuilding-5').state;assert.deepEqual(s.training.progress['bodybuilding-5'].completed,['chest']);assert.equal(s.sessions.length,2);
});
test('Rotation completes a cycle without a Monday reset; missed days do not erase progress',()=>{
 let s=blank();for(const [i,key]of ['chest','back','legs','shoulders-abs'].entries())s=finished(s,'bodybuilding-5',key,NOW+i*7*DAY);
 assert.equal(s.training.progress['bodybuilding-5'].completed.length,4);
 const rec=data.programRecommendation(s,'bodybuilding-5',NOW+90*DAY);assert.equal(rec.session.id,'arms');assert.equal(rec.progress.cycle,0);
 s=finished(s,'bodybuilding-5','arms',NOW+91*DAY);assert.equal(s.training.progress['bodybuilding-5'].cycle,1);assert.deepEqual(s.training.progress['bodybuilding-5'].completed,[]);
 assert.equal(data.programRecommendation(s,'bodybuilding-5',NOW+95*DAY).session.id,'chest');
});
test('Manual out-of-order sessions retain every remaining day and repeated finish cannot duplicate credit',()=>{
 let s=started(blank(),'bodybuilding-5','legs'),d=checked(s).draft;s=checked(s);
 s=data.finishWorkout(new Storage(),s,{now:NOW}).state;const before=copy(s.training);
 const replay=data.finishWorkout(new Storage(),{...s,draft:d},{now:NOW+1000}).state;
 assert.deepEqual(replay.training,before);assert.equal(replay.sessions.length,1);assert.deepEqual(s.training.progress['bodybuilding-5'].completed,['legs']);
 s=finished(s,'bodybuilding-5','chest',NOW+3*DAY);assert.deepEqual(s.training.progress['bodybuilding-5'].completed,['legs','chest']);
});
test('Partial and empty program workouts do not advance rotation; discard does not credit work',()=>{
 let s=started();const store=new Storage(s);assert.equal(data.finishWorkout(store,s).validation,true);assert.deepEqual(s.training.progress['bodybuilding-5'].completed,[]);
 s.draft.sets[0][0]={kg:'20',reps:'10',done:true};s=data.finishWorkout(store,s,{allowPartial:true,now:NOW}).state;
 assert.equal(s.sessions.length,1);assert.equal(s.sessions[0].partial,true);assert.deepEqual(s.training.progress['bodybuilding-5'].completed,[]);
});
test('Changing programs leaves the active snapshot, set data and timer untouched',()=>{
 const s=started(),store=new Storage(s);s.timer=data.startTimer(s,0,null,NOW);const before=JSON.stringify({draft:s.draft,timer:s.timer});
 const r=data.selectProgram(store,s,'ppl-3');assert.equal(r.ok,true);assert.equal(JSON.stringify({draft:r.state.draft,timer:r.state.timer}),before);
 assert.equal(data.beginProgram(store,r.state,'ppl-3','push').validation,true);assert.equal(r.state.draft.id,s.draft.id);
 const done=data.finishWorkout(store,checked(r.state),{now:NOW}).state;assert.deepEqual(done.training.progress['bodybuilding-5'].completed,['chest']);assert.deepEqual(done.training.progress['ppl-3'].completed,[]);
});
test('Stable canonical identities prevent equivalent movement duplicates and preserve old IDs',()=>{
 const list=data.exercises();assert.equal(new Set(list.map(e=>e.id)).size,list.length);
 assert.equal(exercise('Flat Barbell Bench Press').id,data.builtin('A').ex[0].id);
 assert.equal(exercise('Dumbbell Lateral Raise').id,exercise('Lateral Raise').id);
 assert.equal(data.equivalentId(Data.exerciseId('Dumbbell biceps curl')),exercise('Biceps Curl').id);
 const ids=new Set();for(const p of data.programs())for(const session of p.sessions)for(const e of session.definition.ex)ids.add(data.equivalentId(e.id));
 assert.ok([...ids].every(id=>list.some(e=>e.id===id)));
});
test('Previous performance reuses stable movement IDs across programs and legacy aliases',()=>{
 let s=finished(blank(),'bodybuilding-5','chest');s=started(s,'ppl-3','push');assert.deepEqual(s.draft.sets[0][0],{kg:'10',reps:'10',done:false});
 const legacy=blank();legacy.draft=data.createDraft('D',data.builtin('D'),{id:'legacy',now:NOW});legacy.draft.sets[3][0]={kg:'12',reps:'11',done:true};
 const done=data.finish(new Storage(),legacy,NOW).state;assert.equal(data.last(done,exercise('Biceps Curl').id)[0].kg,'12');
});
test('Registry provides muscles, equipment, explicit type, rest and measurement metadata for every movement',()=>{
 for(const e of data.exercises()){assert.ok(e.id&&e.name&&e.equipment);assert.ok(e.primaryMuscles.length);assert.ok(Array.isArray(e.secondaryMuscles));assert.equal(e.rest,{compound:120,isolation:90,core:60}[e.type]);assert.ok(['weighted','bodyweight','timed'].includes(e.mode));assert.ok(e.weightBasis);assert.ok(e.repsBasis);}
 const s=started(blank(),'bodybuilding-5','back');assert.equal(data.restDuration(s,3),90);assert.equal(data.restDuration(s,0),120);
});
test('Unilateral records use per-side reps and per-dumbbell load with no volume doubling',()=>{
 let s=started(blank(),'bodybuilding-5','back');const e=s.draft.definition.ex[2];assert.equal(e.unilateral,true);assert.equal(e.repsBasis,'per-side');assert.equal(e.weightBasis,'per-dumbbell');
 s.draft=data.updateSet(s.draft,2,0,'kg','20');s.draft=data.updateSet(s.draft,2,0,'reps','10');s.draft=data.updateSet(s.draft,2,0,'done',true);
 assert.equal(data.summary(s.draft,NOW).volume,200);assert.equal(data.summary(s.draft,NOW).repetitions,10);assert.match(data.measurementNote(e),/per side.*both sides/);
});
test('Timed and bodyweight exercises use existing validation and exclude holds from lifting volume',()=>{
 const s=started(blank(),'bodybuilding-5','shoulders-abs');s.draft.sets[4][0]={kg:'',reps:'40',done:true};
 assert.equal(s.draft.definition.ex[4].mode,'timed');assert.equal(data.summary(s.draft,NOW).seconds,40);assert.equal(data.summary(s.draft,NOW).volume,0);assert.equal(data.restDuration(s,4),60);
 const bw={name:'Push up',equipment:'Bodyweight',muscle:'Chest',sets:1};const replaced=data.replaceExercise(started().draft,0,bw);assert.equal(replaced.definition.ex[0].mode,'bodyweight');
});
test('History snapshots and original A-E catalog remain independent from program changes',()=>{
 const before=JSON.stringify(plans);let s=finished(blank(),'bodybuilding-5','chest');const history=JSON.stringify(s.sessions);
 s=data.selectProgram(new Storage(),s,'combined-4').state;assert.equal(JSON.stringify(s.sessions),history);assert.equal(JSON.stringify(plans),before);
 for(const key of ['A','B','C','D','E'])assert.deepEqual(byId('full-body').sessions.find(x=>x.id===key).definition,data.builtin(key));
 assert.throws(()=>{s.sessions[0].definition.ex[0].sets=99},TypeError);
});
test('Recovery recommendations use actual completed primary-muscle sets and retain fatigued rotation days',()=>{
 let s=started(blank(),'bodybuilding-5','chest');s.draft.sets[0][0]={kg:'20',reps:'10',done:true};s=data.finishWorkout(new Storage(),s,{allowPartial:true,now:NOW}).state;
 const r=data.programRecommendation(s,'bodybuilding-5',NOW+1000);assert.equal(r.session.id,'back');assert.equal(r.reordered,true);assert.equal(r.ready,true);assert.deepEqual(r.progress.completed,[]);
 assert.equal(data.programRecommendation(s,'bodybuilding-5',NOW+3*DAY).session.id,'chest');
 const noSets=blank();noSets.draft=data.createProgramDraft(noSets,'bodybuilding-5','chest',{id:'empty',now:NOW});assert.equal(data.programRecommendation(noSets,'bodybuilding-5',NOW).session.id,'chest');
});
test('All recently trained candidates recommend rest without hiding manual session selection',()=>{
 const s=blank();for(const p of ['A','C']){const d=data.createDraft(p,data.builtin(p),{id:p,now:NOW-60000});d.sets=d.sets.map(a=>a.map(()=>({kg:'10',reps:'10',done:true})));s.sessions.push({...d,date:'2026-12-04',time:NOW})}
 const r=data.programRecommendation(s,'bodybuilding-5',NOW+1000);assert.equal(r.ready,false);assert.match(r.reason,/Consider rest/);assert.equal(r.session.id,'chest');
});
test('Reload and backup/restore retain programs, independent progress, templates and active timer',()=>{
 let s=finished(blank(),'bodybuilding-5','chest');s=data.selectProgram(new Storage(),s,'ppl-3').state;s=started(s,'ppl-3','pull');s.timer=data.startTimer(s,0,null,NOW);s.templates.Mine=[exercise('Hammer Curl')];
 const store=new Storage(s),loaded=data.load(store);assert.equal(loaded.ok,true);assert.deepEqual(loaded.state.training,s.training);assert.deepEqual(loaded.state.draft,s.draft);
 const restored=data.restore(new Storage(),blank(),JSON.stringify(s));assert.equal(restored.ok,true);assert.deepEqual(restored.state.timer,s.timer);assert.deepEqual(copy(restored.state.templates),copy(s.templates));assert.deepEqual(restored.state.training,s.training);
 const writes=store.writes;data.load(store);assert.equal(store.writes,writes);
});
test('Invalid program backup structures reject without changing stored or in-memory data',()=>{
 for(const corrupt of [s=>s.training.selectedProgram='unknown',s=>s.training.progress['ppl-3'].completed=['bad'],s=>s.training.progress['ppl-3'].cursor=9,s=>s.training.progress['ppl-3'].creditedSessionIds=['x','x'],s=>s.training.progress['ppl-3'].cycle=-1,s=>s.draft.programSessionId='invalid',s=>s.draft.definition.ex[0].weightBasis='double']){
   const s=started(),bad=copy(s),store=new Storage(s),raw=store.value;corrupt(bad);const r=data.restore(store,s,bad);assert.equal(r.ok,false);assert.equal(r.state,s);assert.equal(store.value,raw);
 }
});
test('Program activation, start and finish storage failures preserve state and allow retry',()=>{
 let s=blank(),store=new Storage(s);store.fail=true;let r=data.selectProgram(store,s,'bodybuilding-5');assert.equal(r.ok,false);assert.equal(r.state,s);
 r=data.beginProgram(store,s,'bodybuilding-5','chest');assert.equal(r.ok,false);assert.equal(r.state,s);store.fail=false;
 r=data.beginProgram(store,s,'bodybuilding-5','chest',{now:NOW});assert.equal(r.ok,true);s=checked(r.state);store.fail=true;const before=store.value;
 r=data.finishWorkout(store,s,{now:NOW});assert.equal(r.ok,false);assert.equal(r.state,s);assert.equal(store.value,before);assert.deepEqual(s.training.progress['bodybuilding-5'].completed,[]);
 store.fail=false;r=data.finishWorkout(store,s,{now:NOW});assert.deepEqual(r.state.training.progress['bodybuilding-5'].completed,['chest']);
});
test('Legacy migration seeds full-body progress idempotently without changing historical records',()=>{
 const s=finished(blank(),'full-body','A');delete s.training;const history=JSON.stringify(s.sessions),n=data.normalize(s);
 assert.equal(n.training.selectedProgram,'full-body');assert.deepEqual(n.training.progress['full-body'].completed,['A']);assert.equal(JSON.stringify(n.sessions),history);assert.deepEqual(data.normalize(n),n);
 const optional=finished(n,'full-body','D');assert.deepEqual(optional.training.progress['full-body'].completed,['A']);
});

function app(initial){
 const store=new Storage(initial),nodes=new Map(),listeners={},prompts=[];let serial=0;
 class Clock extends Date{constructor(...a){super(...(a.length?a:[NOW]))}static now(){return NOW}}
 const node=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',hidden:true,files:[],setAttribute(k,v){this[k]=v}});return nodes.get(id)};
 const ctx={Date:Clock,console,Blob,navigator:{},localStorage:store,crypto:{randomUUID:()=> 'ui-'+(++serial)},document:{querySelector:node,addEventListener:(k,f)=>(listeners[k]??=[]).push(f),createElement:()=>({click(){}})},confirm:()=>true,prompt:()=>prompts.shift()??null,setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,clearInterval(){},URL:{createObjectURL:()=>'',revokeObjectURL(){}}};
 vm.createContext(ctx);vm.runInContext(dataSource,ctx);vm.runInContext(source,ctx);
 return {store,node,prompts,html:()=>node('#app').innerHTML,async click(dataset){for(const f of listeners.click)await f({target:{closest:()=>({dataset})}})}};
}
test('New-user dashboard renders five-day program, target, rotation, weekly count and Change Program',async()=>{
 const ui=app();assert.match(ui.html(),/Five-Day Bodybuilding Split/);assert.match(ui.html(),/<h2>Chest<\/h2>/);assert.match(ui.html(),/0\/5 sessions completed/);assert.match(ui.html(),/THIS WEEK/);assert.match(ui.html(),/Change Program/);
 await ui.click({a:'openWorkout'});assert.match(ui.html(),/Next recommended session/);assert.match(ui.html(),/data-session="chest"/);
});
test('Program previews are accessible and do not activate a program until explicitly saved',async()=>{
 const ui=app();await ui.click({a:'programs'});const before=ui.store.value;
 assert.match(ui.html(),/role="group" aria-label="Training program previews"/);assert.equal((ui.html().match(/aria-controls="programPreview"/g)||[]).length,4);
 await ui.click({a:'previewProgram',program:'ppl-3'});assert.equal(ui.store.value,before);assert.match(ui.html(),/aria-label="Three-Day Push\/Pull\/Legs preview"/);assert.match(ui.html(),/Activate Three-Day Push\/Pull\/Legs/);
 await ui.click({a:'activateProgram',program:'ppl-3'});assert.equal(ui.store.state().training.selectedProgram,'ppl-3');assert.match(ui.node('#noticeText').textContent,/Training program saved/);
});
test('UI program activation failure never reports success and retry persists the intended choice',async()=>{
 const ui=app();await ui.click({a:'programs'});await ui.click({a:'previewProgram',program:'combined-4'});ui.store.fail=true;
 await ui.click({a:'activateProgram',program:'combined-4'});assert.equal(ui.store.state().training.selectedProgram,'bodybuilding-5');assert.match(ui.node('#noticeText').textContent,/storage is full/);assert.equal(ui.node('#notice').role,'alert');
 ui.store.fail=false;ui.node('#retrySave').onclick();assert.equal(ui.store.state().training.selectedProgram,'combined-4');
});
test('UI program changes protect an active workout and Resume returns to its saved session',async()=>{
 const s=started();s.timer=data.startTimer(s,0,null,NOW);const ui=app(s),before=JSON.stringify(ui.store.state().draft),timer=JSON.stringify(ui.store.state().timer);
 await ui.click({a:'programs'});await ui.click({a:'activateProgram',program:'ppl-3'});assert.equal(JSON.stringify(ui.store.state().draft),before);assert.equal(JSON.stringify(ui.store.state().timer),timer);
 await ui.click({a:'startProgramSession',program:'ppl-3',session:'push'});assert.match(ui.node('#noticeText').textContent,/Finish or discard/);
 await ui.click({a:'openWorkout'});assert.match(ui.html(),/Flat bench press/);assert.equal(ui.store.state().draft.programId,'bodybuilding-5');
});
test('UI starts manually chosen days and supports shared-library templates and replacements',async()=>{
 const ui=app();await ui.click({a:'startProgramSession',program:'bodybuilding-5',session:'back'});assert.equal(ui.store.state().draft.programSessionId,'back');assert.match(ui.html(),/Weight: kg total load/);
 ui.prompts.push('Single-Arm Dumbbell Row');await ui.click({a:'editExercise'});assert.equal(ui.store.state().draft.definition.ex[0].id,exercise('Single-Arm Dumbbell Row').id);assert.match(ui.html(),/Repetitions: per side/);
 ui.prompts.push('My new split','Hammer Curl,Flat Barbell Bench Press');await ui.click({a:'newTemplate'});assert.equal(ui.store.state().templates['My new split'].length,2);assert.equal(ui.store.state().templates['My new split'][1].id,exercise('Flat Bench Press').id);
});
test('Offline version changes without adding external dependencies or changing existing asset paths',()=>{
 const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');assert.match(sw,/fittrack-v2-phase4-1-programs-1/);assert.ok(sw.includes("'./data.js'"));assert.ok(sw.includes("'./app.js'"));
});
// Phase 4B preference revision: three default working sets, without migrating saved sets.
test('Every exercise in every built-in session initializes exactly three working sets',()=>{
 for(const p of data.programs())for(const session of p.sessions){
   const draft=data.createProgramDraft(blank(),p.id,session.id,{id:p.id+session.id,now:NOW});
   assert.ok(session.definition.ex.every(e=>e.sets===3),p.id+' '+session.id);
   assert.ok(draft.sets.every(a=>a.length===3));assert.ok(draft.sets.flat().every(s=>!s.done));
 }
 for(const p of Object.values(plans))assert.ok(p.ex.every(e=>e[3]===3));
});
test('Revised five-day totals are 12, 12, 15, 18 and 15, adding up to 72',()=>{
 const totals=byId('bodybuilding-5').sessions.map(s=>data.workoutEstimate(s.definition).sets);
 assert.deepEqual(totals,[12,12,15,18,15]);assert.equal(totals.reduce((a,b)=>a+b,0),72);
 assert.deepEqual(byId('ppl-3').sessions.map(s=>data.workoutEstimate(s.definition).sets),[15,18,18]);
 assert.deepEqual(byId('combined-4').sessions.map(s=>data.workoutEstimate(s.definition).sets),[15,15,15,18]);
 assert.deepEqual(byId('full-body').sessions.map(s=>data.workoutEstimate(s.definition).sets),[18,18,18,15,15]);
});
test('A-E names, IDs, repetition ranges, durations and rest settings survive the set-count revision',()=>{
 const legacy=vm.runInNewContext('('+source.match(/^const plans=(.+);$/m)[1]+')');
 const rests={A:[90,90,120,90,60,60],B:[120,90,90,120,60,60],C:[90,90,90,60,60,60],D:[60,60,60,60,60],E:[60,60,60,60,60]};
 for(const code of Object.keys(rests))data.builtin(code).ex.forEach((e,i)=>{
   assert.equal(e.id,Data.exerciseId(legacy[code].ex[i][0]));assert.equal(e.min,legacy[code].ex[i][2]);assert.equal(e.max,legacy[code].ex[i][3]);assert.equal(e.rest,rests[code][i]);assert.equal(e.sets,3);
 });
});
function oldTwoSetState(){
 const s=blank(),definition=copy(byId('bodybuilding-5').sessions[0].definition);
 definition.ex.forEach(e=>{e.sets=2});
 const history={...data.createDraft('program:bodybuilding-5:chest',definition,{id:'saved-two-sets',now:NOW-2*DAY}),programId:'bodybuilding-5',programSessionId:'chest'};
 s.draft=history;const done=data.finishWorkout(new Storage(),checked(s),{now:NOW-DAY}).state;
 done.draft={...data.createDraft('program:bodybuilding-5:chest',definition,{id:'active-two-sets',now:NOW-600000}),programId:'bodybuilding-5',programSessionId:'chest'};
 done.draft.sets[0][0]={kg:'25',reps:'9',done:true};done.draft.current=1;
 done.timer=data.startTimer(done,0,0,NOW);
 done.templates.CustomTwo=[{...exercise('Hammer Curl'),sets:2}];return done;
}
test('Old two-set active snapshots, performed sets, history, timer and custom templates survive reload and restore unchanged',()=>{
 const s=oldTwoSetState(),saved=JSON.stringify({draft:s.draft,sessions:s.sessions,timer:s.timer,templates:s.templates}),store=new Storage(s);
 for(const result of [data.load(store),data.restore(new Storage(),blank(),JSON.stringify(s))]){
   assert.equal(result.ok,true);const n=result.state;
   assert.equal(JSON.stringify({draft:n.draft,sessions:n.sessions,timer:n.timer,templates:n.templates}),saved);
   assert.ok(n.draft.sets.every(a=>a.length===2));assert.ok(n.draft.definition.ex.every(e=>e.sets===2));assert.equal(n.templates.CustomTwo[0].sets,2);
 }
});
test('Missing legacy definition recovery keeps the recorded two-set targets and values',()=>{
 const s=blank();s.draft=data.createDraft('A',data.builtin('A'),{id:'legacy-two',now:NOW});
 s.draft.sets=s.draft.sets.map(a=>a.slice(0,2));s.draft.sets[0][0]={kg:'30',reps:'8',done:true};delete s.draft.definition;
 const original=copy(s.draft.sets),n=data.normalize(s);
 assert.deepEqual(n.draft.sets,original);assert.ok(n.draft.definition.ex.every(e=>e.sets===2));assert.ok(data.builtin('A').ex.every(e=>e.sets===3));
});
test('Previous two-set performance prefills new three-set sessions without fabricating an extra record',()=>{
 const s=oldTwoSetState(),history=JSON.stringify(s.sessions);s.draft=null;s.timer=null;
 const d=data.createProgramDraft(s,'ppl-3','push',{id:'new-three',now:NOW});
 assert.equal(d.sets[0].length,3);assert.deepEqual(d.sets[0].slice(0,2),[{kg:'10',reps:'10',done:false},{kg:'10',reps:'10',done:false}]);
 assert.deepEqual(d.sets[0][2],{kg:'',reps:'',done:false});assert.equal(JSON.stringify(s.sessions),history);
 const custom=data.createDraft('template:CustomTwo',data.templateDefinition('CustomTwo',s.templates.CustomTwo),{id:'custom',now:NOW});assert.equal(custom.sets[0].length,2);
});
test('Manual Add/Remove Set remains available and customized counts persist without being reset to three',()=>{
 let s=started(),d=data.removeSet(s.draft,0,2);assert.equal(d.sets[0].length,2);
 d=data.addSet(d,0);d=data.addSet(d,0);assert.equal(d.sets[0].length,4);s={...s,draft:d};
 const n=data.load(new Storage(s));assert.equal(n.ok,true);assert.equal(n.state.draft.sets[0].length,4);
 assert.equal(data.summary(n.state.draft,NOW).totalSets,13);
});
test('Duration estimates follow effective rest, actual customized counts and unilateral/timed targets without mutating records',()=>{
 const def=byId('bodybuilding-5').sessions[0].definition,old={definition:def,sets:def.ex.map(()=>[{},{}])},before=JSON.stringify(old);
 const two=data.workoutEstimate(old),three=data.workoutEstimate(def),longer=data.workoutEstimate(def,{restByType:{compound:180,isolation:180}});
 assert.equal(two.sets,8);assert.equal(three.sets,12);assert.ok(three.maxMinutes>two.maxMinutes);assert.ok(longer.maxMinutes>three.maxMinutes);assert.equal(JSON.stringify(old),before);
 const timed=data.templateDefinition('Hold',[{...exercise('Plank'),sets:3,min:30,max:45}]);
 assert.deepEqual(data.workoutEstimate(timed),{sets:3,minMinutes:10,maxMinutes:15});
 const unilateral=data.templateDefinition('Row',[{...exercise('Single-Arm Dumbbell Row'),sets:3}]);assert.ok(data.workoutEstimate(unilateral).maxMinutes>=15);
});
test('Previews, new-session progress and duration estimates show three-set defaults and update after manual edits',async()=>{
 const ui=app();await ui.click({a:'programs'});assert.match(ui.html(),/72 default working sets/);assert.match(ui.html(),/12 target sets &middot; estimated \d+-\d+ min/);assert.doesNotMatch(ui.html(),/>2 sets &times;/);
 await ui.click({a:'startProgramSession',program:'bodybuilding-5',session:'chest'});assert.match(ui.html(),/0\/12 sets completed/);assert.match(ui.html(),/12 sets in this workout &middot; estimated/);
 await ui.click({a:'removeSet',i:'0',j:'2'});assert.match(ui.html(),/0\/11 sets completed/);assert.match(ui.html(),/11 sets in this workout &middot; estimated/);
 await ui.click({a:'addSet'});assert.match(ui.html(),/0\/12 sets completed/);
});
test('Resuming an old two-set draft shows its own counts rather than changing it to the new defaults',async()=>{
 const s=oldTwoSetState(),ui=app(s),before=JSON.stringify(ui.store.state().draft);await ui.click({a:'openWorkout'});
 assert.match(ui.html(),/1\/8 sets completed/);assert.match(ui.html(),/8 sets in this workout/);assert.match(ui.html(),/2 recommended sets/);assert.equal(JSON.stringify(ui.store.state().draft),before);
});
