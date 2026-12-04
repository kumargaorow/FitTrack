'use strict';if(false){
const plans={A:{name:'Full body · Chest focus',groups:['Chest','Back','Legs','Shoulders','Arms'],ex:[['Flat bench press',3,6,10],['Lat pulldown',3,8,12],['Leg press',3,10,12],['Dumbbell shoulder press',2,8,12],['Leg curl',2,10,15],['Triceps pushdown',2,10,15]]},B:{name:'Full body · Leg focus',groups:['Chest','Back','Legs','Shoulders','Arms'],ex:[['Hack squat',3,8,10],['Seated cable row',3,8,12],['Incline dumbbell press',3,8,12],['Romanian deadlift',2,8,10],['Lateral raise',2,12,15],['Biceps curl',2,10,15]]},C:{name:'Full body · Back focus',groups:['Chest','Back','Legs','Shoulders','Arms','Core'],ex:[['Chest-supported row',3,8,12],['Machine chest press',3,8,12],['Reverse lunge (per leg)',3,8,10],['Seated leg curl',2,10,15],['Cable lateral raise',2,12,15],['Plank (seconds)',2,30,45]]},D:{name:'Optional · Upper accessories',groups:['Chest','Shoulders','Arms'],ex:[['Pec deck',2,12,15],['Lateral raise',2,12,15],['Reverse pec deck',2,12,15],['Dumbbell biceps curl',2,10,12],['Rope triceps pushdown',2,10,12]]},E:{name:'Optional · Lower accessories',groups:['Legs','Core'],ex:[['Leg extension',2,12,15],['Seated leg curl',2,12,15],['Standing calf raise',3,12,20],['Cable crunch',2,12,15],['Side plank (seconds per side)',2,20,40]]}};
const meals={nonveg:[['Pre-gym','Banana + water',1],['Breakfast','2 whole eggs + 2 whites, 200 g curd, roti',28],['Lunch','150 g cooked chicken, rice, vegetables',46],['Snack','250 ml milk + 30 g roasted chana',14],['Dinner','100 g paneer, dal, 2 rotis',35]],veg:[['Pre-gym','Banana + water',1],['Breakfast','150 g low-fat paneer + 2 rotis',33],['Snack','250 g high-protein curd (8 g/100 g)',20],['Lunch','25–30 g dry soya, dal, rice',26],['Snack','250 ml milk + 30 g roasted chana',14],['Dinner','150 g low-fat paneer, 2 rotis, vegetables',38]]};
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function day(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const initial=()=>({sessions:[],food:[],body:[{date:day(),weight:74.5}],photos:[],draft:null,goal:130});
let state;try{state=JSON.parse(localStorage.getItem('fittrack-v1'))||initial()}catch{state=initial()};let tab='Home',selected='A',timerEnd=0,timerId;
function save(){try{localStorage.setItem('fittrack-v1',JSON.stringify(state));return true}catch(e){alert('Device storage is full or unavailable. Export a backup and remove some photos.');return false}}
const tabs=[['Home','⌂'],['Workout','▤'],['Diet','◉'],['Body','↗'],['Photos','▧']];
function next(){const last=state.sessions.find(s=>'ABC'.includes(s.plan));return last?{A:'B',B:'C',C:'A'}[last.plan]:'A'}
function elapsed(g){let s=state.sessions.find(s=>plans[s.plan]?.groups.includes(g));return s?(Date.now()-s.time)/3600000:Infinity}
function recovery(){return ['Chest','Back','Legs','Shoulders','Arms','Core'].map(g=>{let h=elapsed(g);return `<div class="row spread" style="margin:10px 0"><span>${g}</span><span class="tag ${h<48?'warn':''}">${h===Infinity?'No log yet':h>=48?'48h+ since training':Math.max(0,Math.floor(h))+'h since training'}</span></div>`}).join('')}
function weekCount(){let d=new Date();d.setDate(d.getDate()-((d.getDay()+6)%7));d.setHours(0,0,0,0);return state.sessions.filter(s=>s.time>=+d).length}
function total(){return state.food.filter(f=>f.date===day()).reduce((a,f)=>a+f.protein,0)}
function render(){ $('#nav').innerHTML=tabs.map(([t,i])=>`<button data-tab="${t}" class="${t===tab?'active':''}"><b>${i}</b>${t}</button>`).join('');$('#app').innerHTML=({Home:home,Workout:workout,Diet:diet,Body:body,Photos:photos}[tab])(); if(tab==='Body')draw();if(tab==='Workout')tick() }
function home(){let n=next(),recent=plans[n].groups.some(g=>elapsed(g)<48);return `<section class="hero"><small>${esc(day())} · YOUR NEXT SESSION</small><h2 style="margin-top:8px">Workout ${n}</h2><p>${plans[n].name}</p><p class="muted">${recent?'Some muscles were trained within 48 hours. Consider rest, walking or a lighter session.':'Check soreness and energy before lifting.'}</p><button class="primary" data-action="startnext">${state.draft?'Resume workout':'Open workout'}</button></section><div class="grid"><section><small>THIS WEEK</small><div class="metric">${weekCount()}</div>sessions · aim 3–5</section><section><small>LATEST WEIGHT</small><div class="metric">${esc(state.body[0]?.weight??74.5)}</div>kg</section><section><small>TODAY'S PROTEIN</small><div class="metric">${Math.round(total())}g</div>of ${state.goal} g<div class="bar"><i style="width:${Math.min(100,total()/state.goal*100)}%"></i></div></section><section><small>SESSION TARGET</small><div class="metric">60</div>minutes</section></div><section><h2>Recovery guide</h2>${recovery()}<small>Estimated from logged sessions, not a medical readiness measure. Allow about 48 hours between hard sessions for the same muscles.</small></section><section><h2>Weekly strategy</h2><p>Rotate A → B → C, ideally with rest days between. Add D or E only when recovered; if the week is busy, skip optional sessions. Never reset the rotation on Monday.</p><p>Warm up 5–8 min; lift 45–50 min; finish with easy cardio if time allows.</p></section>`}
function begin(p){if(state.draft&& !confirm('Replace the unfinished workout?'))return;state.draft={plan:p,start:Date.now(),sets:plans[p].ex.map(e=>Array.from({length:e[1]},()=>({kg:'',reps:'',done:false})))};save();render()}
function lastSets(name){for(let s of state.sessions){let i=plans[s.plan]?.ex.findIndex(e=>e[0]===name);if(i>=0){let a=s.sets[i].filter(x=>x.done);if(a.length)return a}}return []}
function workout(){let d=state.draft;return `<section><h2>Choose session</h2><div class="row">${Object.entries(plans).map(([k,p])=>`<button data-action="select" data-p="${k}" class="${selected===k?'primary':''}">${k}</button>`).join('')}</div><p>${plans[selected].name}</p><button data-action="begin" class="primary">Start ${selected}</button></section>${d?`<section><div class="row spread"><h2>Workout ${d.plan}</h2><span class="tag">In progress</span></div><p>Enter weight in kg (total load for barbell, per dumbbell for DB). For timed holds enter seconds in reps and leave kg blank.</p><div class="row"><button data-action="timer" data-sec="90">90s rest</button><button data-action="timer" data-sec="150">150s rest</button><strong id="timer">Ready</strong></div>${plans[d.plan].ex.map((e,i)=>{let last=lastSets(e[0]);return `<div class="exercise"><h3>${esc(e[0])}</h3><small>${e[1]} sets × ${e[2]}–${e[3]} ${e[0].includes('seconds')?'sec':'reps'}</small><p class="muted">${last.length?'Last: '+last.map(x=>esc(x.kg||'BW')+' × '+esc(x.reps)).join(' · '):'First log — start light'}</p>${last.length===e[1]&&last.every(x=>Number(x.reps)>=e[3])?'<p class="tag">If form was good and 1–3 reps remained, consider a small load increase.</p>':''}${d.sets[i].map((s,j)=>`<div class="set"><input aria-label="Mark set ${j+1} complete" type="checkbox" data-field="done" data-i="${i}" data-j="${j}" ${s.done?'checked':''}><input aria-label="Set ${j+1} kg" type="number" min="0" step="0.25" placeholder="kg" data-field="kg" data-i="${i}" data-j="${j}" value="${esc(s.kg)}"><input aria-label="Set ${j+1} reps" type="number" min="1" step="1" placeholder="reps/sec" data-field="reps" data-i="${i}" data-j="${j}" value="${esc(s.reps)}"></div>`).join('')}<small>Check completed sets only.</small></div>`}).join('')}<div class="row"><button class="primary" data-action="finish">Finish & save</button><button class="danger" data-action="cancel">Discard</button></div></section>`:''}<section><h2>Workout history</h2>${state.sessions.length?state.sessions.map(s=>`<details><summary>${esc(s.date)} · Workout ${s.plan} · ${s.minutes} min</summary>${plans[s.plan].ex.map((e,i)=>`<p>${esc(e[0])}: ${s.sets[i].filter(x=>x.done).map(x=>esc(x.kg||'BW')+' × '+esc(x.reps)).join(', ')||'Skipped'}</p>`).join('')}<button class="danger" data-action="deleteSession" data-id="${s.id}">Delete</button></details>`).join(''):'<p class="muted">No completed sessions yet.</p>'}</section>`}
function diet(){let veg=[2,4,6].includes(new Date().getDay());return `<section class="hero"><h2>${veg?'Vegetarian':'Non-vegetarian'} day</h2><p>Non-veg: Sun, Mon, Wed, Fri. Veg: Tue, Thu, Sat.</p><div class="metric">${Math.round(total())} / ${state.goal} g</div><div class="bar"><i style="width:${Math.min(100,total()/state.goal*100)}%"></i></div><p>Daily protein target: 120–140 g. Spread portions across meals.</p></section><section><h2>Today's suggested meals</h2>${meals[veg?'veg':'nonveg'].map((m,i)=>`<div class="exercise"><h3>${m[0]}</h3><p>${m[1]}</p><div class="row spread"><small>Approx. ${m[2]} g protein</small><button data-action="meal" data-i="${i}" data-kind="${veg?'veg':'nonveg'}">Log meal</button></div></div>`).join('')}<p class="muted">Estimates depend on product and portion. Ordinary curd has less protein than high-protein curd. Keep soya small if gas worsens; substitute tolerated dairy, tofu or other protein.</p></section><section><h2>Log custom food</h2><form id="foodForm"><label>Food<input required name="name" maxlength="100" placeholder="e.g. chicken 100 g"></label><div class="grid"><label>Protein (g)<input required name="protein" type="number" min="0" max="300" step="0.1"></label><label>Calories (optional)<input name="cal" type="number" min="0" max="5000"></label></div><button class="primary">Add food</button></form></section><section><h2>Food history</h2>${state.food.length?state.food.map(f=>`<div class="exercise"><div class="row spread"><strong>${esc(f.name)}</strong><button class="danger" data-action="deleteFood" data-id="${f.id}">Delete</button></div><small>${esc(f.date)} · ${f.protein} g protein${f.cal==null?'':' · '+f.cal+' kcal'}</small></div>`).join(''):'No food logged.'}</section>`}
function body(){return `<section><h2>Body progress</h2><div class="metric">${esc(state.body[0]?.weight??74.5)} kg</div><canvas id="chart" width="640" height="220" aria-label="Weight history chart"></canvas><small>Measure under similar conditions. Focus on strength and waist trends, not daily fluctuations.</small></section><section><h2>Add measurements</h2><form id="bodyForm"><div class="grid">${[['weight','Weight (kg)'],['waist','Waist (cm)'],['chest','Chest (cm)'],['arms','Arm (cm)'],['thigh','Thigh (cm)']].map(([n,l])=>`<label>${l}<input name="${n}" type="number" step="0.1" min="1" max="400" ${n==='weight'?'required':''}></label>`).join('')}<label>Date<input name="date" type="date" value="${day()}" required></label></div><button class="primary">Save measurements</button></form></section><section><h2>Measurement history</h2>${state.body.map(b=>`<div class="exercise"><strong>${esc(b.date)} · ${b.weight} kg</strong><p>${['waist','chest','arms','thigh'].filter(k=>b[k]).map(k=>k+': '+b[k]+' cm').join(' · ')}</p><button class="danger" data-action="deleteBody" data-id="${esc(b.id||'initial')}">Delete</button></div>`).join('')}</section>`}
function draw(){let c=$('#chart');if(!c)return;let ctx=c.getContext('2d'),arr=[...state.body].sort((a,b)=>a.date.localeCompare(b.date)).map(b=>b.weight);ctx.clearRect(0,0,640,220);if(!arr.length)return;let lo=Math.min(...arr)-1,hi=Math.max(...arr)+1;ctx.font='18px sans-serif';ctx.fillStyle='#61738a';ctx.fillText(hi.toFixed(1)+' kg',8,22);ctx.fillText(lo.toFixed(1)+' kg',8,208);ctx.strokeStyle='#2458c6';ctx.lineWidth=4;ctx.beginPath();arr.forEach((v,i)=>{let x=85+(arr.length===1?250:i*530/(arr.length-1)),y=190-(v-lo)/(hi-lo)*170;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.stroke();arr.forEach((v,i)=>{let x=85+(arr.length===1?250:i*530/(arr.length-1)),y=190-(v-lo)/(hi-lo)*170;ctx.fillStyle='#2458c6';ctx.beginPath();ctx.arc(x,y,6,0,Math.PI*2);ctx.fill()})}
function photos(){return `<section><h2>Progress photos</h2><p>Take a photo every 2–4 weeks in the same lighting and pose. Images stay in this browser's storage; backups include them. Not encrypted by the app.</p><label>Choose or take a photo<input id="photoInput" type="file" accept="image/*"></label><label>Pose<select id="pose"><option>Front</option><option>Side</option><option>Back</option></select></label><button class="primary" data-action="addPhoto">Save photo</button><small style="display:block;margin-top:8px">Photos are compressed to fit local storage. Export backups regularly.</small></section><div class="grid">${state.photos.map(p=>`<section><img class="photo" alt="${esc(p.pose)} progress photo" src="${esc(p.src)}"><p>${esc(p.date)} · ${esc(p.pose)}</p><button class="danger" data-action="deletePhoto" data-id="${p.id}">Delete</button></section>`).join('')}</div>`}
const id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,9);
function tick(){let t=$('#timer');if(t){let n=Math.max(0,Math.ceil((timerEnd-Date.now())/1000));t.textContent=n?Math.floor(n/60)+':'+String(n%60).padStart(2,'0'):'Ready'}}
document.addEventListener('click',async e=>{let b=e.target.closest('button');if(!b)return;if(b.dataset.tab){tab=b.dataset.tab;render();return}let a=b.dataset.action;if(!a)return;let d=state.draft;switch(a){case 'startnext':selected=d?.plan||next();tab='Workout';render();break;case 'select':selected=b.dataset.p;render();break;case 'begin':begin(selected);break;case 'timer':timerEnd=Date.now()+Number(b.dataset.sec)*1000;clearInterval(timerId);timerId=setInterval(tick,250);tick();break;case 'cancel':if(confirm('Discard unfinished session?')){state.draft=null;save();render()}break;case 'finish':{let completed=d.sets.flat().filter(s=>s.done);if(!completed.length||completed.some(s=>!Number.isFinite(Number(s.reps))||Number(s.reps)<=0||Number(s.kg)<0)){alert('Mark at least one completed set and enter valid reps/time.');return}state.sessions.unshift({...d,id:id(),date:day(),time:Date.now(),minutes:Math.max(1,Math.round((Date.now()-d.start)/60000))});state.draft=null;save();render();break}case 'meal':{let m=meals[b.dataset.kind][Number(b.dataset.i)];state.food.unshift({id:id(),date:day(),name:m[1],protein:m[2],cal:null});save();render();break}case 'addPhoto':{let f=$('#photoInput').files[0],pose=$('#pose').value;if(!f){alert('Choose a photo first.');return}try{let img=new Image(),url=URL.createObjectURL(f);await new Promise((res,rej)=>{img.onload=res;img.onerror=rej;img.src=url});let scale=Math.min(1,720/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);state.photos.unshift({id:id(),date:day(),pose,src:c.toDataURL('image/jpeg',.7)});if(!save())state.photos.shift();render()}catch{alert('Could not read this photo. Try a JPEG or PNG.')}break}default:if(a.startsWith('delete')&&confirm('Delete this record?')){let key={deleteSession:'sessions',deleteFood:'food',deleteBody:'body',deletePhoto:'photos'}[a];if(key){state[key]=state[key].filter(x=>(x.id||'initial')!==b.dataset.id);save();render()}}}});
document.addEventListener('input',e=>{let x=e.target;if(x.dataset.field&&state.draft){state.draft.sets[Number(x.dataset.i)][Number(x.dataset.j)][x.dataset.field]=x.type==='checkbox'?x.checked:x.value;save()}});
document.addEventListener('submit',e=>{e.preventDefault();let f=Object.fromEntries(new FormData(e.target));if(e.target.id==='foodForm')state.food.unshift({id:id(),date:day(),name:f.name,protein:Number(f.protein),cal:f.cal?Number(f.cal):null});else if(e.target.id==='bodyForm'){let r={id:id(),date:f.date};for(let k of ['weight','waist','chest','arms','thigh'])if(f[k])r[k]=Number(f[k]);state.body.unshift(r);state.body.sort((a,b)=>b.date.localeCompare(a.date))}save();render()});
$('#backup').onclick=()=>{$('#app').innerHTML=`<section><h2>Data & backup</h2><p>All data is stored locally on this device. Export a JSON backup before clearing Safari data, changing devices or reinstalling. Backup files include your photos and measurements; keep them private.</p><button class="primary" id="export">Export backup</button><label>Restore backup (replaces current data)<input id="import" type="file" accept="application/json,.json"></label><button id="restore">Restore</button><p><button id="back">Back</button></p></section>`;$('#export').onclick=()=>{let u=URL.createObjectURL(new Blob([JSON.stringify(state)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='FitTrack-backup-'+day()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};$('#restore').onclick=async()=>{let f=$('#import').files[0];if(!f)return;try{let v=JSON.parse(await f.text());if(!['sessions','food','body','photos'].every(k=>Array.isArray(v[k]))||!Number.isFinite(v.goal)||v.goal<=0||v.sessions.some(s=>!plans[s.plan]||!Array.isArray(s.sets))||v.photos.some(p=>!/^data:image\/jpeg;base64,/.test(p.src)))throw Error();if(!confirm('Replace all current records?'))return;let old=state;state=v;if(!save())state=old;render()}catch{alert('Invalid FitTrack backup.')}};$('#back').onclick=render};
render();if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(console.warn);}

// FitTrack V2 implementation is loaded below the preserved V1 source.
(function(){
'use strict';
const P={A:{name:'Full body · Chest focus',groups:['Chest','Back','Legs','Shoulders','Arms'],ex:[['Flat bench press','Chest','Barbell',3,6,10,90],['Lat pulldown','Back','Cable',3,8,12,90],['Leg press','Legs','Machine',3,10,12,120],['Dumbbell shoulder press','Shoulders','Dumbbells',3,8,12,90],['Leg curl','Legs','Machine',3,10,15,60],['Triceps pushdown','Arms','Cable',3,10,15,60]]},B:{name:'Full body · Leg focus',groups:['Chest','Back','Legs','Shoulders','Arms'],ex:[['Hack squat','Legs','Machine',3,8,10,120],['Seated cable row','Back','Cable',3,8,12,90],['Incline dumbbell press','Chest','Dumbbells',3,8,12,90],['Romanian deadlift','Legs','Barbell',3,8,10,120],['Lateral raise','Shoulders','Dumbbells',3,12,15,60],['Biceps curl','Arms','Dumbbells',3,10,15,60]]},C:{name:'Full body · Back focus',groups:['Chest','Back','Legs','Shoulders','Arms','Core'],ex:[['Chest-supported row','Back','Dumbbells',3,8,12,90],['Machine chest press','Chest','Machine',3,8,12,90],['Reverse lunge','Legs','Dumbbells',3,8,10,90],['Seated leg curl','Legs','Machine',3,10,15,60],['Cable lateral raise','Shoulders','Cable',3,12,15,60],['Plank','Core','Bodyweight',3,30,45,60]]},D:{name:'Optional · Upper accessories',groups:['Chest','Shoulders','Arms'],ex:[['Pec deck','Chest','Machine',3,12,15,60],['Lateral raise','Shoulders','Dumbbells',3,12,15,60],['Reverse pec deck','Shoulders','Machine',3,12,15,60],['Dumbbell biceps curl','Arms','Dumbbells',3,10,12,60],['Rope triceps pushdown','Arms','Cable',3,10,12,60]]},E:{name:'Optional · Lower accessories',groups:['Legs','Core'],ex:[['Leg extension','Legs','Machine',3,12,15,60],['Seated leg curl','Legs','Machine',3,12,15,60],['Standing calf raise','Legs','Machine',3,12,20,60],['Cable crunch','Core','Cable',3,12,15,60],['Side plank','Core','Bodyweight',3,20,40,60]]}};
const foodLib=[['Chicken breast','Non-veg','31','165','100 g cooked'],['Eggs','Non-veg','13','143','100 g raw'],['Fish','Non-veg','22','130','100 g cooked'],['Whey protein','Vegetarian','24','120','30 g scoop'],['Paneer','Vegetarian','18','265','100 g raw'],['Soya chunks','Vegetarian','52','345','100 g dry'],['Curd','Vegetarian','4','60','100 g'],['Milk','Vegetarian','3.3','61','100 ml'],['Dal','Vegetarian','7','115','100 g cooked'],['Roasted chana','Vegetarian','20','360','100 g'],['Rice','Vegetarian','2.7','130','100 g cooked'],['Roti','Vegetarian','8','250','100 g']]; 
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])), uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2,8), date=FitTrackData.localDate;
const data=FitTrackData.create(P);
// Presentation helpers: local inline icons and read-only views of existing records.
const iconPaths={
 Home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
 Workout:'<path d="M3 8v8m4-11v14M7 12h10m0-7v14m4-11v8"/>',
 Diet:'<path d="M5 3v7m3-7v7M5 7h3m-1.5 3v11M18 3c-3 4-3 9 0 9h2V3h-2zm2 9v9"/>',
 Body:'<path d="M4 18V6m0 12h16M7 14l4-4 4 2 5-7"/>',
 Photos:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8" cy="9" r="1.5"/><path d="m4 18 5-5 4 3 4-5 4 5"/>',
 More:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
 Clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 Arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
 Check:'<path d="m5 12 4 4L19 6"/>',
 Trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6m4-6v6"/>',
 Backup:'<path d="M12 16V3m-4 4 4-4 4 4M4 14v6h16v-6"/>',
 Library:'<path d="M4 4h6a2 2 0 0 1 2 2v15a3 3 0 0 0-3-2H4zm16 0h-6a2 2 0 0 0-2 2v15a3 3 0 0 1 3-2h5z"/>'
};
function icon(name){return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+(iconPaths[name]||iconPaths.Workout)+'</svg>'}
function pageHeading(title,subtitle=''){return `<div class="page-heading"><div><p class="eyebrow">YOUR FITTRACK</p><h2>${esc(title)}</h2>${subtitle?`<p>${esc(subtitle)}</p>`:''}</div></div>`}
function emptyState(title,description,symbol='Workout'){return `<div class="empty">${icon(symbol)}<strong>${esc(title)}</strong><p>${esc(description)}</p></div>`}
function latestMeasurements(){return [...S.body].sort((a,b)=>b.date.localeCompare(a.date))}
function estimateText(workout,label='target sets'){const x=data.workoutEstimate(workout,S.settings);return `${x.sets} ${label} &middot; estimated ${x.minMinutes}-${x.maxMinutes} min`}
function elapsedText(){return Math.floor(Math.max(0,Date.now()-(S.draft?.start??Date.now()))/60000)+' min elapsed'}
let elapsedTimeout=null;
function refreshElapsed(){
  if(elapsedTimeout!==null){clearTimeout(elapsedTimeout);elapsedTimeout=null}
  if(tab!=='Workout'||!S?.draft||document.visibilityState==='hidden')return;
  const node=$('#workoutElapsed');if(node)node.textContent=elapsedText();
  elapsedTimeout=setTimeout(refreshElapsed,30000);
}
document.addEventListener('visibilitychange',refreshElapsed);
globalThis.addEventListener?.('pageshow',refreshElapsed);
globalThis.addEventListener?.('pagehide',()=>{if(elapsedTimeout!==null)clearTimeout(elapsedTimeout);elapsedTimeout=null});

// Accessing window.localStorage itself can throw in restricted browser contexts.
const storage={getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value)};
function migrate(){return data.load(storage)}
const loaded=migrate();
let S=loaded.state, tab='Home', plan='A', current=S?.draft?.current||0, timerLoop=null, expiryBlocked=null, audioContext=null;
let retryAction=null, lastFinishedId=null, previewProgramId=null;
let exerciseFilters={query:'',muscle:'',equipment:''};
function toast(message,error=false,retry=null){
  // Keep persistence failures visible until a successful retry or explicit dismissal.
  if(retryAction&&!error)return;
  const box=$('#notice'), text=$('#noticeText'), button=$('#retrySave');
  box.hidden=false;text.textContent=message;box.setAttribute('role',error?'alert':'status');
  retryAction=retry;button.hidden=!retry;
}
function saved(){retryAction=null;$('#notice').hidden=true;$('#retrySave').hidden=true}
function save(){
  if(!S)return false;
  const candidate={...S,timer:data.normalizeTimer(S.timer,S.draft)};
  const result=data.persist(storage,candidate);
  if(result.ok){S=candidate;saved();syncTimer()}else toast(result.error,true,()=>save());
  return result.ok;
}
function commit(candidate,retry){
  const result=data.persist(storage,candidate);
  if(!result.ok){toast(result.error,true,retry);return false}
  S=candidate;saved();render();return true;
}
function workoutPlan(d){
  const def=d?.definition||data.builtin(d?.plan);
  return {name:def?.name||'Workout definition unavailable',ex:(def?.ex||[]).map(e=>[e.name,e.muscle,e.equipment,e.sets,e.min,e.max,e.rest])};
}
function last(id){return data.last(S,id)}
function nextPlan(){const x=S.sessions.find(s=>['A','B','C'].includes(s.plan));return x?({A:'B',B:'C',C:'A'}[x.plan]||'A'):'A'}
function weekly(){let d=new Date();d.setDate(d.getDate()-((d.getDay()+6)%7));d.setHours(0,0,0,0);return S.sessions.filter(x=>x.time>=+d).length}
function volume(s){return (s.sets||[]).flat().filter(x=>x.done).reduce((a,x)=>a+(Number(x.kg)||0)*(Number(x.reps)||0),0)}
function recovery(){
 const times=data.recoveryTimes(S);
 return '<div class="recovery-grid">'+['Chest','Back','Legs','Shoulders','Arms','Core'].map(g=>{
   const time=times[g],hours=time===undefined?null:Math.max(0,Math.floor((Date.now()-time)/36e5));
   return `<div class="recovery-item"><strong>${g}</strong><span class="tag ${hours===null?'neutral':hours<48?'warn':''}">${hours===null?'No log yet':hours<48?'Recently trained &middot; '+hours+'h':'Ready estimate &middot; '+hours+'h'}</span></div>`;
 }).join('')+'</div>';
}
function nav(){
 $('#nav').innerHTML=['Home','Workout','Diet','Body','Photos','More'].map(name=>`<button type="button" data-tab="${name}" aria-label="${name}" aria-current="${(tab==='Programs'||tab==='Library'||tab==='Analytics'?'More':tab)===name?'page':'false'}" class="${(tab==='Programs'||tab==='Library'||tab==='Analytics'?'More':tab)===name?'active':''}">${icon(name)}<span>${name}</span></button>`).join('');
}
function render(){if(!S){$('#nav').innerHTML='';$('#app').innerHTML='<section><h2>Stored data needs attention</h2><p>No records have been replaced. Use Backup to export stored data or restore a compatible backup.</p></section>';return}nav();const views={Home:home,Workout:workout,Diet:diet,Body:body,Photos:photos,More:more,History:historyView,Programs:trainingPrograms,Library:library,Analytics:analyticsView};$('#app').innerHTML=views[tab]();if(tab==='Body')draw();syncTimer();refreshElapsed()}
function home(){
 const recommendation=data.programRecommendation(S),activeProgram=recommendation.program,target=recommendation.session,d=S.draft,today=S.food.filter(x=>x.date===date()),protein=today.reduce((a,x)=>a+Number(x.protein||0),0),weight=latestMeasurements()[0],recent=S.sessions[0];
 return pageHeading('Make time for you.',new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'}))+
 `<section class="hero"><div class="section-heading"><span class="tag neutral">${esc(activeProgram.name)}</span><button data-a="programs">Change Program</button></div><p class="eyebrow">${d?'PICK UP WHERE YOU LEFT OFF':'YOUR NEXT SESSION'}</p><div class="hero-title"><span class="workout-letter" aria-hidden="true">${d?'GO':activeProgram.id==='full-body'?target.id:'GO'}</span><div><h2>${d?'Your workout is waiting':activeProgram.id==='full-body'?'Workout '+target.id:target.name}</h2><p>${esc(d?workoutPlan(d).name:target.definition.name)}</p></div></div><p class="muted">${d?'Your saved sets and rest timer are ready to resume.':esc(recommendation.reason)}</p><button class="primary" data-a="openWorkout">${d?'Resume workout':'Start workout'} ${icon('Arrow')}</button><p class="settings-note">${recommendation.progress.completed.length}/${activeProgram.rotation.length} sessions completed in rotation ${recommendation.progress.cycle+1}. Target: ${esc(target.groups.join(', '))}. Rotation continues across weeks.</p><p class="settings-note">${estimateText(d||target.definition,d?'sets in this workout':'target sets')}</p></section>
 <div class="grid stats-grid">
 <section class="stat-card">${icon('Workout')}<small>THIS WEEK</small><div class="metric">${weekly()} <small>sessions</small></div><small>Weekly target: 3-5</small></section>
 <section class="stat-card">${icon('Body')}<small>LATEST WEIGHT</small><div class="metric">${weight?esc(weight.weight)+' <small>kg</small>':'&mdash;'}</div><small>${weight?esc(weight.date):'No measurement yet'}</small></section>
 <section class="stat-card">${icon('Diet')}<small>TODAY'S PROTEIN</small><div class="metric">${Math.round(protein)}<small> / ${esc(S.goal)} g</small></div><div class="bar" role="progressbar" aria-label="Daily protein" aria-valuemin="0" aria-valuemax="${S.goal}" aria-valuenow="${Math.min(S.goal,protein)}"><i style="width:${Math.min(100,protein/S.goal*100)}%"></i></div></section>
 <section class="stat-card">${icon('Check')}<small>YOUR CONSISTENCY</small><div class="metric">${S.sessions.length}</div><small>Saved workouts</small></section></div>
 <section><div class="section-heading"><h2>Recovery overview</h2><span class="tag neutral">Estimate</span></div><p class="muted">A guide to planning your next session.</p>${recovery()}<p class="settings-note">Based on valid completed sets and elapsed time. This is not a medical or physiological measurement.</p></section>
 <section><div class="section-heading"><h2>Last time you trained</h2><button data-a="history">View history</button></div>${recent?`<p class="eyebrow">${esc(recent.date)}${recent.partial?' &middot; Partial workout':''}</p><h3>${esc(recent.definition.name)}</h3>${workoutSummary(recent)}`:emptyState('Your first session starts here','Completed workouts will appear here. Every session counts.')}</section>
 <section><h2>A flexible week</h2><p class="muted">${esc(activeProgram.notes||'Train on the days you can attend. Your next incomplete session stays available until completed.')}</p><p class="muted">Aim for approximately 60 minutes, including a warm-up. Longer sessions can be saved as partial workouts without losing entered sets.</p></section>`;
}
function setRows(i){
  const d=S.draft,e=d.definition.ex[i],disabled=data.exerciseStatus(d,i)==='Skipped'?'disabled':'',unit=e.mode==='timed'?'Seconds':e.unilateral?'Repetitions per side':'Repetitions';
  return d.sets[i].map((x,j)=>`<div class="set workout-set ${x.done?'is-complete':''}">
    <label class="set-check"><span>Set ${j+1}</span><input type="checkbox" aria-label="Set ${j+1} complete" data-f="done" data-i="${i}" data-j="${j}" ${x.done?'checked':''} ${disabled}></label>
    <label>Weight (kg)<input aria-label="Set ${j+1} weight in kilograms; blank for bodyweight" type="number" min="0" step="any" inputmode="decimal" placeholder="BW" data-f="kg" data-i="${i}" data-j="${j}" value="${esc(x.kg)}" ${disabled}></label>
    <details class="rir"><summary>Effort (optional)</summary><label>Repetitions in reserve<select aria-label="Set ${j+1} repetitions in reserve" data-f="rir" data-i="${i}" data-j="${j}" ${disabled}>${[['','Not recorded'],['0','0: No additional repetitions'],['1','1: One additional repetition'],['2','2: Two additional repetitions'],['3','3+: Three or more repetitions']].map(([v,label])=>`<option value="${v}" ${String(x.rir??'')===v?'selected':''}>${label}</option>`).join('')}</select></label></details>
    <label>${unit}<input aria-label="Set ${j+1} ${unit.toLowerCase()}" type="number" min="1" step="1" inputmode="numeric" data-f="reps" data-i="${i}" data-j="${j}" value="${esc(x.reps)}" ${disabled}></label>
    <button class="danger remove-set" aria-label="Remove set ${j+1}" data-a="removeSet" data-i="${i}" data-j="${j}" ${disabled||d.sets[i].length===1?'disabled':''}>${icon('Trash')}<span class="sr-only">Remove</span></button>
  </div>`).join('');
}
function progressText(d){const s=data.summary(d);return `${s.completedExercises}/${s.totalExercises} exercises completed; ${s.skippedExercises} skipped; ${s.sets}/${s.totalSets} sets completed`}
function exerciseList(d){return d.definition.ex.map((e,i)=>`<button data-a="reviewExercise" data-i="${i}" aria-current="${i===d.current?'step':'false'}">${i+1}. ${esc(e.name)} <small>${data.exerciseStatus(d,i)}</small></button>`).join('')}
function updateWorkoutProgress(){
  if(!S.draft||tab!=='Workout')return;
  const p=$('#workoutProgress'),status=$('#exerciseStatus'),list=$('#exerciseList');
  if(p)p.textContent=progressText(S.draft);
  if(status){status.textContent=data.exerciseStatus(S.draft,current);status.setAttribute('data-state',data.exerciseStatus(S.draft,current))}
  const bar=$('#exerciseProgress');if(bar)bar.value=data.summary(S.draft).completedExercises;
  if(list)list.innerHTML=exerciseList(S.draft);
  const rest=$('#restPanel');if(rest)rest.innerHTML=timerCard();
}
function workout(){
  const d=S.draft;if(!P[plan])plan='A';
  if(!d)return programWorkoutPicker();
  current=d.current||0;const e=d.definition.ex[current],prev=data.exercisePerformance(S,e).latest?.sets||[],status=data.exerciseStatus(d,current),skipped=status==='Skipped',unit=e.mode==='timed'?'seconds':e.unilateral?'reps per side':'reps';
  return `<section class="workout-overview"><div class="workout-meta"><span class="eyebrow">ACTIVE SESSION</span><span class="elapsed">${icon('Clock')}<span id="workoutElapsed">${elapsedText()}</span></span></div><div class="row spread"><h2>${esc(d.definition.name)}</h2><button data-a="history">View history</button></div>
    <p id="workoutProgress" role="status">${progressText(d)}</p><progress id="exerciseProgress" class="exercise-progress" aria-label="Completed exercises" max="${d.sets.length}" value="${data.summary(d).completedExercises}"></progress>
    <p id="workoutEstimate" class="settings-note">${estimateText(d,'sets in this workout')}</p><details><summary>Review exercises</summary><div id="exerciseList" class="exercise-list">${exerciseList(d)}</div></details>
    </section><section><p class="eyebrow">EXERCISE ${current+1} OF ${d.definition.ex.length}</p>
    <div class="row spread"><h2 class="exercise-heading">${esc(e.name)}</h2><span id="exerciseStatus" class="tag" data-state="${status}">${status}</span></div>
    <div class="exercise-meta"><span class="tag neutral">${esc(e.muscle)}</span><span class="tag neutral">${esc(e.equipment)}</span></div><p><strong>${e.sets} recommended sets</strong> &middot; ${e.min}-${e.max} ${unit} per set</p>
    <p class="measurement-note">${esc(data.measurementNote(e))}</p>
    <p class="muted">Leave weight blank or enter 0 for bodyweight. ${e.mode==='timed'?'Record hold duration in whole seconds.':'Record whole repetitions.'}</p>
    ${prev.length?'<p class="previous-performance">Previous: '+prev.map(x=>esc(x.kg||'BW')+' &times; '+esc(x.reps)+' '+unit).join(' &middot; ')+'</p>':'<p class="muted">No previous record. Choose a manageable starting load.</p>'}
    ${skipped?'<p>Skipped: '+esc(d.skipped.find(s=>s.exercise===current)?.reason)+'. Any completed sets are retained.</p>':''}
    ${performanceHint(e)}
    ${techniqueCard(e)}
    <button data-a="library">Browse exercise library</button>
    ${setRows(current)}<div class="row"><button data-a="addSet" ${skipped?'disabled':''}>+ Add set</button><button data-a="editExercise" ${skipped?'disabled':''}>Replace exercise</button></div>
    <p class="muted">Changes save automatically. Editing a completed exercise makes it pending until saved as complete again.</p>
    <div class="workout-actions"><button class="primary" data-a="completeExercise" ${skipped?'disabled':''}>Save &amp; Complete Exercise</button>
    ${skipped?'<button data-a="undoSkip">Undo skip</button>':'<button data-a="skip">Skip exercise</button>'}</div></section>
    <div id="restPanel">${timerCard()}</div>
    <section class="workout-footer"><div class="row spread"><button data-a="prevExercise" ${current===0?'disabled':''}>Previous Exercise</button><button data-a="nextExercise" ${current===d.definition.ex.length-1?'disabled':''}>Next Exercise / review</button></div>
    <div class="workout-actions"><button class="primary" data-a="finishWorkout">Finish Workout</button><button class="danger" data-a="cancel">Discard workout</button></div></section>`;
}
function timerCard(){
  const t=data.normalizeTimer(S.timer,S.draft), active=t&&!['ready','skipped'].includes(t.status);
  const type=data.exerciseType(S.draft.definition.ex[current]);
  const controls=`<div class="rest-controls"><button class="primary" data-a="rest">Rest</button><button data-a="toggleRestAlerts" aria-pressed="${!!S.settings.restAlerts}">Alerts: ${S.settings.restAlerts?'on':'off'}</button></div>`;
  if(!active)return `<section class="timer-card"><h3>Rest${t?' - '+(t.status==='ready'?'Ready':'Skipped'):''}</h3><p>${data.restDuration(S,current)} seconds (${esc(type)})</p>${controls}</section>`;
  const d=S.draft,e=d.definition.ex[t.exerciseIndex],next=data.upcoming(d,t.exerciseIndex),nextEx=d.definition.ex[next.exerciseIndex],prior=next.setIndex===null?null:last(nextEx.id)[next.setIndex];
  const label=next.kind==='finish'?'Review and finish workout':next.kind==='completeExercise'?'Save & Complete '+nextEx.name:nextEx.name+' - set '+(next.setIndex+1);
  return `<section class="timer-card" aria-label="Rest timer"><h3>Rest: ${esc(e.name)}</h3>
    <p>${t.setIndex===null?'Exercise rest':'Completed set '+(t.setIndex+1)} &middot; ${d.sets[t.exerciseIndex].filter(s=>!s.done).length} sets remaining</p>
    <p class="timer-upcoming">Next: ${esc(label)}</p>${prior?`<p>Previous: ${esc(prior.kg||'BW')} &times; ${esc(prior.reps)} ${nextEx.mode==='timed'?'seconds':nextEx.unilateral?'reps per side':'reps'}</p>`:''}
    <p id="timerStatus" role="status" data-state="${t.status}">${t.status}</p><div class="timer" id="timer" role="timer" aria-live="off">${data.formatTimer(data.remaining(t))}</div>
    <progress id="timerProgress" max="${t.duration}" value="${Math.min(t.duration,data.remaining(t))}" aria-label="Rest time remaining"></progress>
    <div class="rest-controls"><button class="primary" data-a="ready">Ready</button><button id="timerPause" data-a="timerPause" ${t.status==='expired'?'disabled':''}>${t.status==='paused'?'Resume':'Pause'}</button><button data-a="addTime" data-s="15">+15 seconds</button><button data-a="addTime" data-s="30">+30 seconds</button><button data-a="skipRest">Skip Rest</button></div>
    <p>Set remaining rest duration</p><div class="rest-controls timer-durations">${[60,90,120,180].map(n=>`<button data-a="timerDuration" data-s="${n}">${n}s</button>`).join('')}</div>${controls}</section>`;
}
function begin(definition=null,code=plan){
  if(S.draft&&!confirm('Replace the unfinished workout?'))return;
  const draft=data.createDraft(code,definition||data.builtin(code),{last:id=>data.last(S,id)});
  // Replacing an existing draft must not discard it on a failed write.
  if(S.draft){if(!commit({...S,draft,timer:null},()=>begin(definition,code)))return}else{S.draft=draft;S.timer=null;save()}
  current=0;tab='Workout';render();
}
function workoutSummary(s){
 const x=data.summary(s);
 return `<div class="workout-summary"><h3>Workout summary</h3><div class="summary-metrics"><div>${x.minutes} min &middot; duration</div><div>${x.completedExercises}/${x.totalExercises} completed exercises</div><div>${x.sets} completed sets</div><div>${x.repetitions} repetitions</div><div>${Math.round(x.volume*100)/100} kg lifting volume</div><div>${x.seconds} hold seconds</div></div><p>${x.skippedExercises} skipped exercises</p><p>Muscles trained: ${x.muscles.map(esc).join(', ')||'None recorded'}</p></div>`;
}
function history(rows=S.sessions){
  return rows.length?rows.map(s=>`<details class="history-session" ${s.id===lastFinishedId?'open':''}><summary><span class="history-date">${esc(s.date)}</span> ${esc(s.definition.name)}${s.partial?' (partial)':''}</summary>${s.id===lastFinishedId?'<p class="tag">Workout saved &middot; Session complete</p>':''}${workoutSummary(s)}
    ${s.definition.ex.map((e,i)=>`<div class="exercise"><h3>${esc(e.name)} <small>${data.exerciseStatus(s,i)}</small></h3><p class="settings-note">${esc(data.measurementNote(e))}</p>
    ${s.skipped.some(x=>x.exercise===i)?'<p>Skip reason: '+esc(s.skipped.find(x=>x.exercise===i).reason)+'</p>':''}
    <div class="history-table"><table><caption>${esc(e.name)} &middot; set details</caption><thead><tr><th scope="col">Set</th><th scope="col">Weight</th><th scope="col">${e.mode==='timed'?'Seconds':'Repetitions'}</th><th scope="col">Status</th></tr></thead><tbody>
    ${s.sets[i].map((x,j)=>`<tr><td>${j+1}</td><td>${x.kg===''||Number(x.kg)===0?'Bodyweight':esc(x.kg)+' kg'}</td><td>${esc(x.reps)||'Not entered'}${e.unilateral?' per side':''}</td><td>${x.done?(data.setError(x,e,true)?'Invalid legacy set':'Completed'):'Not completed'}</td></tr>`).join('')||'<tr><td colspan="4">No sets recorded</td></tr>'}
    </tbody></table></div></div>`).join('')}
    <button class="danger" data-a="deleteSession" data-id="${esc(s.id)}">Delete</button></details>`).join(''):emptyState('No completed sessions yet.','Save a workout to see your exercises, sets and training summary here.');
}
function historyView(){return pageHeading('Workout history','Your work, one session at a time.')+'<section><div class="section-heading"><h2>Saved sessions</h2><button data-a="openWorkout">'+(S.draft?'Resume workout':'Workouts')+'</button></div>'+history()+'</section>'}
function customTemplates(){return '<section><div class="section-heading"><h2>Custom workouts</h2><button data-a="newTemplate">Create template</button></div><p class="muted">Build your own session from the existing exercise library.</p><div class="record-list">'+(Object.keys(S.templates).map(k=>'<div class="exercise row spread"><span><strong>'+esc(k)+'</strong><br><small>'+S.templates[k].length+' exercises</small></span><button data-a="useTemplate" data-t="'+esc(k)+'" aria-label="Use '+esc(k)+'">Use</button><button class="danger" data-a="deleteTemplate" data-t="'+esc(k)+'" aria-label="Delete template '+esc(k)+'">Delete</button></div>').join('')||emptyState('Make it your own','Create a template from your favorite library exercises.','Library'))+'</div></section>'}
function diet(){
 const veg=[2,4,6].includes(new Date().getDay()),today=S.food.filter(x=>x.date===date()),protein=today.reduce((a,x)=>a+Number(x.protein||0),0),cal=today.reduce((a,x)=>a+Number(x.cal||0),0),foods=foodLib.filter(x=>!veg||x[1]==='Vegetarian');
 return pageHeading('Fuel your training',date())+`<section class="hero"><span class="tag ${veg?'':'neutral'}">${veg?'Vegetarian':'Non-vegetarian'} day</span><p class="eyebrow" style="margin-top:16px">DAILY PROTEIN</p><div class="metric">${Math.round(protein)} <small>/ ${esc(S.goal)} g</small></div><div class="bar" role="progressbar" aria-label="Daily protein" aria-valuemin="0" aria-valuemax="${S.goal}" aria-valuenow="${Math.min(S.goal,protein)}"><i style="width:${Math.min(100,protein/S.goal*100)}%"></i></div><p>${Math.round(cal)} kcal logged today</p><p class="settings-note">Calories include entered values only. Non-veg: Sun, Mon, Wed, Fri &middot; Veg: Tue, Thu, Sat.</p></section>
 <section><h2>Ideas from your food library</h2><p class="muted">Options for today, using the same approximate portions. Choose what fits your meals.</p>${foodRows(foods.slice(0,3))}</section>
 <section><h2>Food library</h2><label for="foodSearch">Search foods</label><input id="foodSearch" type="search" placeholder="Search chicken, paneer, dal" aria-controls="foodResults"><div id="foodResults">${foodRows(foods)}</div></section>
 <section><h2>Quick custom log</h2><form id="foodForm"><label>Food<input name="name" required placeholder="e.g. homemade meal" autocomplete="off"></label><div class="grid"><label>Protein (g)<input name="protein" required type="number" min="0" step=".1" inputmode="decimal"></label><label>Calories (optional)<input name="cal" type="number" min="0" inputmode="numeric"></label></div><button class="primary">Log food</button></form><p class="settings-note">Nutrition values are approximate. Library portions specify raw or cooked weights.</p></section>
 <section><h2>Today's food log</h2><div class="record-list">${today.map(x=>`<div class="exercise row spread"><span><strong>${esc(x.name)}</strong><br><small>${esc(x.protein)}g protein &middot; ${x.cal==null?'Calories not entered':esc(x.cal)+' kcal'}</small></span><button class="danger" data-a="deleteFood" data-id="${esc(x.id)}" aria-label="Delete food ${esc(x.name)}">Delete</button></div>`).join('')||emptyState('Nothing logged today.','Choose a library item or add your meal above.','Diet')}</div></section>`;
}
function foodRows(a){return a.length?a.map(x=>'<div class="row spread food-card"><span><strong>'+esc(x[0])+'</strong><small>'+esc(x[4])+'</small><small>'+esc(x[2])+'g protein &middot; '+esc(x[3])+' kcal</small></span><button data-a="logFood" data-name="'+esc(x[0])+'" data-p="'+esc(x[2])+'" data-c="'+esc(x[3])+'" aria-label="Log '+esc(x[0])+'">Log</button></div>').join(''):emptyState('No foods found','Try a different search term.','Diet')}
function body(){
 const records=latestMeasurements(),latest=records[0],first=records[records.length-1],change=records.length>1?Math.round((Number(latest.weight)-Number(first.weight))*100)/100:null;
 return pageHeading('Your body, over time','Small changes. A longer perspective.')+`<section><p class="eyebrow">LATEST WEIGHT</p><div class="metric">${latest?esc(latest.weight)+' <small>kg</small>':'&mdash;'}</div><p class="muted">${latest?esc(latest.date):'No measurement yet'}</p><p>${change===null?'Log at least two measurements to see weight change.':(change>0?'+':'')+change+' kg since '+esc(first.date)}</p><canvas id="chart" class="chart" width="640" height="220" role="img" aria-label="Recorded weight trend; values are listed in measurement history below.">Recorded values are available in measurement history.</canvas>${latest?'':emptyState('Start with a measurement','Your saved weights will appear in the trend above.','Body')}<p class="settings-note">Trend, not a verdict. Measure under similar conditions.</p></section>
 <section><h2>Add measurements</h2><form id="bodyForm"><div class="grid">${[['weight','Weight kg'],['waist','Waist cm'],['chest','Chest cm'],['arms','Arm cm'],['thigh','Thigh cm']].map(x=>`<label>${x[1]}${x[0]==='weight'?'':' (optional)'}<input name="${x[0]}" type="number" min="1" step=".1" inputmode="decimal" ${x[0]==='weight'?'required':''}></label>`).join('')}</div><label>Date<input name="date" type="date" value="${date()}" required></label><button class="primary">Save measurements</button></form></section>
 <section><h2>Measurement history</h2><div class="record-list">${records.map(x=>`<div class="exercise row spread"><span><strong>${esc(x.weight)} kg</strong><br><small>${esc(x.date)}</small><br><small>${['waist','chest','arms','thigh'].filter(k=>x[k]).map(k=>k+': '+esc(x[k])+' cm').join(' &middot; ')}</small></span><button class="danger" data-a="deleteBody" data-id="${esc(x.id||'initial')}" aria-label="Delete measurement from ${esc(x.date)}">Delete</button></div>`).join('')||emptyState('No measurements yet','Add your first entry above.','Body')}</div></section>`;
}
function draw(){const c=$('#chart');if(!c)return;const a=[...S.body].sort((x,y)=>x.date.localeCompare(y.date)).filter(x=>x.weight).map(x=>Number(x.weight)),ctx=c.getContext('2d');ctx.clearRect(0,0,640,220);if(!a.length)return;let lo=Math.min(...a)-1,hi=Math.max(...a)+1;ctx.strokeStyle='#1769e0';ctx.lineWidth=4;ctx.beginPath();a.forEach((v,i)=>{let x=30+(a.length===1?290:i*580/(a.length-1)),y=190-(v-lo)/(hi-lo)*160;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.stroke()}
function photos(){return pageHeading('A picture of your progress','Private to this device. Yours to look back on.')+`<section><h2>Add a progress photo</h2><p class="muted">Front, side or back. Use similar lighting and distance each time.</p><div class="upload-card"><label for="photoInput">Choose photo</label><input id="photoInput" type="file" accept="image/*"><label for="pose">Photo category</label><select id="pose"><option>Front</option><option>Side</option><option>Back</option></select></div><button class="primary" data-a="addPhoto">Save photo</button><p class="settings-note">Photos are compressed and stored locally, not uploaded. They are not encrypted by the app. Include them in your private backups.</p></section><div class="section-heading"><h2>Your photo history</h2><span class="tag neutral">${S.photos.length} photos</span></div>${S.photos.length?'<div class="grid photo-grid">'+S.photos.map(p=>`<section class="photo-card"><img class="photo" src="${esc(p.src)}" alt="${esc(p.pose)} progress photo from ${esc(p.date)}" loading="lazy" decoding="async"><div class="photo-caption"><strong>${esc(p.pose)}</strong><small>${esc(p.date)}</small></div><button class="danger" data-a="deletePhoto" data-id="${esc(p.id)}" aria-label="Delete ${esc(p.pose)} photo from ${esc(p.date)}">Delete photo</button></section>`).join('')+'</div>':emptyState('Your progress, in pictures','Add a front, side or back photo to begin your private timeline.','Photos')}`}

function mediaFallback(){return '<div class="animation-placeholder">'+icon('Workout')+'<span>No verified demonstration available. Instructional fallback below.</span></div>'}
function localMediaPath(path){return /^assets\/exercises\/[a-z0-9_/-]+\.(?:webp|png|jpg|mp4|webm)$/i.test(path||'')}
function permittedMedia(media){return !!(media&&media.status==='verified'&&media.source&&media.license&&(['image','video'].includes(media.kind)?localMediaPath(media.path):media.kind==='positions'&&Array.isArray(media.positions)&&media.positions.length===2&&media.positions.every(p=>localMediaPath(p.path)&&/\.(?:webp|png|jpg)$/i.test(p.path))))}
function externalDemonstration(g){
 const e=g?.external;if(e?.status!=='verified'||!/^https:\/\/(?:www\.)?(?:youtube\.com|muscleandstrength\.com)\//.test(e.url||''))return '';
 return `<p class="external-demonstration"><a href="${esc(e.url)}" target="_blank" rel="noopener noreferrer">Watch ${esc(g.name)} instruction on ${esc(e.publisher)}</a><small>Internet required. Opens the original video page; written instructions remain available offline.</small></p>`;
}
function demonstrationMedia(g){
 const m=g?.media;if(!permittedMedia(m))return mediaFallback()+externalDemonstration(g);
 const positions=m.kind==='positions';
 const element=m.kind==='video'?`<video data-exercise-media preload="none" controls playsinline loop width="640" height="360" aria-label="${esc(g.name)} demonstration" hidden></video>`:`<img data-exercise-media loading="lazy" decoding="async" width="640" height="360" alt="${esc(g.name)} ${positions?'starting position':'static demonstration'}" hidden>`;
 const credit=m.licenseUrl&&/^https:\/\/creativecommons\.org\//.test(m.licenseUrl)?`<a href="${esc(m.licenseUrl)}" target="_blank" rel="noopener noreferrer">${esc(m.license)}</a>`:esc(m.license);
 return `<div class="demo-media" data-guide="${esc(g.id)}"><div class="media-frame">${element}<p class="demo-status" role="status"><span class="animation-placeholder">Media not loaded. Select Load demonstration.</span></p></div><button data-a="loadDemo">Load demonstration</button>${positions?'<p data-position-label role="status">Starting position</p><div class="row"><button data-a="demoPosition" data-position="0" aria-pressed="true">Starting position</button><button data-a="demoPosition" data-position="1" aria-pressed="false">Finishing position</button></div>':''}<small>Loading is optional. Video playback uses native Play/Pause controls; reduced motion never auto-plays. Complete local files may be cached after loading, subject to browser storage.</small><p class="settings-note">${esc(m.creator||'Creator not specified')} &middot; ${credit}${/^https:\/\/wger\.de\//.test(m.source||'')?` &middot; <a href="${esc(m.source)}" target="_blank" rel="noopener noreferrer">Original source</a> &middot; Unmodified`:''}</p></div>`;
}
function techniqueCard(e){
 const g=data.exerciseGuide(e);
 if(!g)return `<details class="demonstration"><summary>Technique &amp; demonstration: ${esc(e.name)}</summary>${mediaFallback()}<p>No matched, reviewed movement guidance for this saved exercise and equipment. Confirm setup and technique with a qualified trainer before lifting.</p><p>Use a controllable load and stop for pain. Your saved exercise and set records are unchanged.</p></details>`;
 const alternatives=g.alternatives.map(id=>data.exercises().find(x=>x.id===id)).filter(Boolean);
 return `<details class="demonstration" data-exercise-guide="${esc(g.id)}"><summary>Technique &amp; demonstration: ${esc(e.name)}</summary>${demonstrationMedia(g)}
 <dl class="technique-list"><dt>Primary muscles</dt><dd>${esc(g.primary)}</dd><dt>Secondary muscles</dt><dd>${esc(g.secondary)}</dd><dt>Equipment</dt><dd>${esc(g.equipment)}</dd><dt>Starting position</dt><dd>${esc(g.start)}</dd><dt>Execution</dt><dd>${esc(g.execution)}</dd><dt>Breathing</dt><dd>${esc(g.breathing)}</dd><dt>Common mistakes</dt><dd>${esc(g.mistakes)}</dd><dt>Safety</dt><dd>${esc(g.safety)}</dd><dt>Recommended rest</dt><dd>${g.rest} seconds (${esc(g.type)}). Your saved rest preferences still apply.</dd></dl>
 <div class="technique-alternatives"><strong>Alternative movements</strong><p class="settings-note">Similar training options, not identical loads or equipment. Use Replace exercise to change your active session.</p>${g.alternativeNote?`<p class="settings-note">${esc(g.alternativeNote)}</p>`:''}<div class="row">${alternatives.map(x=>`<button data-a="viewAlternative" data-exercise="${esc(x.id)}">${esc(x.name)}</button>`).join('')}</div></div><p class="settings-note">${permittedMedia(g.media)?'Movement-matched demonstration; qualified form review remains pending.':'Instructional fallback, not a verified visual demonstration. Qualified form review remains pending.'}</p></details>`;
}
function exerciseResults(){
 const query=exerciseFilters.query.trim().toLowerCase();
 const rows=data.exercises().filter(e=>{
   const g=data.exerciseGuide(e),haystack=[e.name,e.muscle,e.equipment,g?.primary,g?.secondary].join(' ').toLowerCase();
   return (!query||haystack.includes(query)||e.id===data.equivalentId(FitTrackData.exerciseId(query)))&&(!exerciseFilters.muscle||e.muscle===exerciseFilters.muscle)&&(!exerciseFilters.equipment||e.equipment===exerciseFilters.equipment);
 });
 return `<p id="exerciseCount" role="status">${rows.length} exercises found</p>`+(rows.length?rows.map(e=>`<article class="library-exercise"><div class="section-heading"><h3>${esc(e.name)}</h3><span class="tag neutral">${esc(e.muscle)}</span></div><p class="muted">${esc(e.equipment)} &middot; ${e.rest}s recommended rest</p>${techniqueCard(e)}<p class="settings-note">${esc(data.measurementNote(e))}</p><button data-a="addLibraryExercise" data-exercise="${esc(e.id)}" aria-label="Add ${esc(e.name)} to a custom template">Add to custom template</button></article>`).join(''):emptyState('No matching exercises','Try a different name, muscle group or equipment filter.','Library'));
}
function library(){
 const list=data.exercises(),guides=list.map(e=>data.exerciseGuide(e)),animations=guides.filter(g=>permittedMedia(g.media)&&g.media.kind==='video').length,staticCount=guides.filter(g=>permittedMedia(g.media)&&g.media.kind!=='video').length,externalCount=guides.filter(g=>!permittedMedia(g.media)&&externalDemonstration(g)).length,muscles=[...new Set(list.map(e=>e.muscle))].sort(),equipment=[...new Set(list.map(e=>e.equipment))].sort();
 const options=(items,value)=>items.map(x=>`<option value="${esc(x)}" ${value===x?'selected':''}>${esc(x)}</option>`).join('');
 return pageHeading('Exercise Library','33 registered movements. Offline technique, honest media coverage.')+`<section><div class="section-heading"><h2>Find your exercise</h2><button data-a="openWorkout">${S.draft?'Resume workout':'Workouts'}</button></div><p class="settings-note">${animations} verified animations and ${staticCount} static demonstrations. ${externalCount} external instructional links; ${list.length-animations-staticCount-externalCount} written-only fallbacks. All movements retain offline instructions; form review remains pending.</p><label for="exerciseSearch">Search exercises<input id="exerciseSearch" type="search" value="${esc(exerciseFilters.query)}" placeholder="Name or target muscle" aria-controls="exerciseResults"></label><div class="grid"><label for="exerciseMuscle">Muscle group<select id="exerciseMuscle" aria-controls="exerciseResults"><option value="">All muscle groups</option>${options(muscles,exerciseFilters.muscle)}</select></label><label for="exerciseEquipment">Equipment<select id="exerciseEquipment" aria-controls="exerciseResults"><option value="">All equipment</option>${options(equipment,exerciseFilters.equipment)}</select></label></div><button data-a="clearExerciseFilters">Clear filters</button></section><section id="exerciseResults" aria-label="Exercise results">${exerciseResults()}</section>`;
}
function addLibraryExercise(id,name){
 const e=data.exercises().find(e=>e.id===id);if(!e){toast('Exercise unavailable.',true);return false}
 if(name===undefined)name=prompt('Custom template name (existing or new)');if(!name?.trim())return false;
 const rows=Object.prototype.hasOwnProperty.call(S.templates,name)?S.templates[name]:[];
 if(rows.some(x=>data.equivalentId(x.id)===id)){toast('This movement is already in that template.');return false}
 const candidate={...S,templates:{...S.templates,[name]:[...rows,{...e}]}};
 if(!commit(candidate,()=>addLibraryExercise(id,name)))return false;
 toast('Exercise added to custom template.');return true;
}
function loadDemonstration(button){
 const block=button.closest?.('.demo-media'),g=data.exerciseGuide(block?.dataset.guide),node=block?.querySelector?.('[data-exercise-media]');
 if(!node||!permittedMedia(g?.media))return;
 const status=block.querySelector('.demo-status');if(status)status.textContent='Loading demonstration. Set logging remains available.';
 node.hidden=false;node.setAttribute('src','./'+(g.media.kind==='positions'?g.media.positions[0].path:g.media.path));
 if(g.media.kind==='video'&&typeof fetch==='function')fetch('./'+g.media.path).catch(()=>{});
 if(g.media.kind==='video')node.load?.();button.hidden=true;
}
function switchDemonstrationPosition(button){
 const block=button.closest?.('.demo-media'),g=data.exerciseGuide(block?.dataset.guide),index=Number(button.dataset.position);
 if(!permittedMedia(g?.media)||g.media.kind!=='positions'||![0,1].includes(index))return;
 const node=block.querySelector('[data-exercise-media]');if(!node)return;
 node.hidden=false;node.setAttribute('src','./'+g.media.positions[index].path);node.setAttribute('alt',g.name+' '+(index?'finishing':'starting')+' position');
 const label=block.querySelector('[data-position-label]');if(label)label.textContent=index?'Finishing position':'Starting position';
 for(const b of block.querySelectorAll?.('[data-a="demoPosition"]')||[])b.setAttribute('aria-pressed',String(Number(b.dataset.position)===index));
 const load=block.querySelector('[data-a="loadDemo"]');if(load)load.hidden=true;
 const status=block.querySelector('.demo-status');if(status){status.hidden=false;status.textContent='Loading position photograph. Written instructions remain available.'}
}
function mediaEvent(event){
 const node=event.target;if(!node?.hasAttribute?.('data-exercise-media'))return;
 const block=node.closest?.('.demo-media');if(!block)return;
 if(event.type==='error'){block.innerHTML=mediaFallback()+'<p role="status">Demonstration could not load. Technique instructions and set logging remain available.</p>';return}
 const status=block.querySelector?.('.demo-status');if(status)status.hidden=true;
}
document.addEventListener('error',mediaEvent,true);
document.addEventListener('load',mediaEvent,true);
document.addEventListener('loadeddata',mediaEvent,true);
function filterExercises(target){
 const key={exerciseSearch:'query',exerciseMuscle:'muscle',exerciseEquipment:'equipment'}[target.id];if(!key)return false;
 exerciseFilters[key]=target.value;const results=$('#exerciseResults');if(results)results.innerHTML=exerciseResults();return true;
}
document.addEventListener('change',e=>filterExercises(e.target));
function programWorkoutPicker(){
 const rec=data.programRecommendation(S),p=rec.program;
 return pageHeading('Your training',p.name)+`<section><div class="section-heading"><h2>Next recommended session</h2><button data-a="programs">Change Program</button></div><h3>${esc(rec.session.name)}</h3><p>${esc(rec.session.groups.join(', '))}</p><p class="muted">${esc(rec.reason)}</p><button class="primary" data-a="startProgramSession" data-program="${p.id}" data-session="${rec.session.id}">Start ${esc(rec.session.name)}</button><p class="settings-note">${estimateText(rec.session.definition)}. ${rec.progress.completed.length}/${p.rotation.length} completed in rotation ${rec.progress.cycle+1}. Partial workouts retain sets but do not advance this rotation.</p></section>`+
 (p.id==='full-body'?'<section><h2>Choose your session</h2><div class="choice">'+Object.keys(P).map(k=>'<button data-a="choosePlan" data-p="'+k+'" aria-pressed="'+(plan===k)+'" class="'+(plan===k?'active':'')+'">'+k+'</button>').join('')+'</div><p>'+P[plan]?.name+'</p><p class="settings-note">'+estimateText(data.builtin(plan))+'</p><button class="primary" data-a="begin">Start Workout '+plan+'</button></section>':`<section><h2>Choose a different session</h2><div class="program-session-list">${p.sessions.map(session=>`<div class="food-card"><div class="section-heading"><h3>${esc(session.name)}</h3><span class="tag ${rec.progress.completed.includes(session.id)?'':'neutral'}">${rec.progress.completed.includes(session.id)?'Completed this rotation':'Available'}</span></div><p class="muted">${esc(session.groups.join(', '))} &middot; ${estimateText(session.definition)}</p><button data-a="startProgramSession" data-program="${p.id}" data-session="${session.id}">Start ${esc(session.name)}</button></div>`).join('')}</div></section>`)+customTemplates()+'<section><h2>Workout history</h2>'+history()+'</section>';
}
function trainingPrograms(){
 const selected=data.selectedProgram(S),preview=data.programs().find(p=>p.id===previewProgramId)||selected;
 return pageHeading('Training Programs','Choose a split that fits the days you can train.')+`<section><h2>Your active program</h2><p><strong>${esc(selected.name)}</strong></p><p class="muted">${S.draft?'An active workout is protected. Program changes apply to future sessions only.':'Preview any program, then activate it when ready.'}</p><div class="program-choices" role="group" aria-label="Training program previews">${data.programs().map(p=>`<button data-a="previewProgram" data-program="${p.id}" aria-controls="programPreview" aria-pressed="${p.id===preview.id}"><strong>${esc(p.name)}</strong><small>${esc(p.frequency)}${p.id===selected.id?' &middot; Active':''}</small></button>`).join('')}</div></section>
 <section id="programPreview" aria-label="${esc(preview.name)} preview"><p class="eyebrow">PROGRAM PREVIEW</p><h2>${esc(preview.name)}</h2><p>${esc(preview.frequency)}</p><p class="tag neutral">${preview.sessions.reduce((sum,session)=>sum+data.workoutEstimate(session.definition,S.settings).sets,0)} default working sets across all sessions</p><p class="muted">${esc(preview.notes||'Complete the sessions in rotation, on the days you attend. No Monday reset.')}</p><div class="row"><button class="primary" data-a="activateProgram" data-program="${preview.id}" ${preview.id===selected.id?'disabled':''}>${preview.id===selected.id?'Active program':'Activate '+esc(preview.name)}</button><button data-a="openWorkout">${S.draft?'Resume workout':'Go to workouts'}</button></div>
 <p class="settings-note">Estimates include warm-up, set time, transitions and configured rest; actual duration varies. Each program remembers its own progress. Switching does not copy credits between different splits or discard completed work. Recovery estimates use actual checked sets.</p>
 ${preview.sessions.map((session,index)=>`<details class="history-session"><summary>Day ${index+1}: ${esc(session.name)}${preview.id==='full-body'&&index>2?' (optional)':''}<small class="history-date">${esc(session.groups.join(', '))} &middot; ${estimateText(session.definition)}</small></summary><ol class="program-exercises">${session.definition.ex.map(e=>`<li><strong>${esc(e.name)}</strong><span>${e.sets} sets &times; ${e.min}-${e.max} ${e.mode==='timed'?'seconds':e.unilateral?'reps per side':'reps'}</span><small>${esc(data.measurementNote(e))}</small></li>`).join('')}</ol></details>`).join('')}</section>`;
}
function activateProgram(id){
 const result=data.selectProgram(storage,S,id);
 if(!result.ok){toast(result.error,true,result.validation?null:()=>activateProgram(id));return false}
 S=result.state;plan='A';saved();render();toast('Training program saved'+(S.draft?'. Your active workout is unchanged.':'.'));return true;
}
function startProgramSession(id,key){
 const result=data.beginProgram(storage,S,id,key);
 if(!result.ok){toast(result.error,true,result.validation?null:()=>startProgramSession(id,key));return false}
 S=result.state;current=0;plan=id==='full-body'?key:'A';tab='Workout';saved();render();return true;
}

let analyticsKey='',analyticsRange='all',calendarYear=new Date().getFullYear(),calendarMonth=new Date().getMonth(),calendarDate='';
function analyticsExercises(){const choices=new Map();for(const e of [...data.exercises(),...S.sessions.flatMap(s=>s.definition?.ex||[])])choices.set(data.measurementKey(e),e);return [...choices.values()]}
function selectedAnalyticsExercise(){const choices=analyticsExercises();return choices.find(e=>data.measurementKey(e)===analyticsKey)||choices[0]}
function performanceHint(e){
 const p=data.exercisePerformance(S,e),r=data.recommendation(S,e);
 return `<aside class="performance-hint" aria-label="Exercise progression"><strong>Personal best</strong><p>${p.records.weight===null?'No comparable working-weight record.':esc(p.records.weight)+' kg recorded working weight.'}${p.records.duration!==null?' Longest hold: '+p.records.duration+' seconds.':''}</p><p>${esc(r.message)}${r.action==='increase'?' Suggested: '+r.weight+' kg.':r.seconds?' Suggested: '+r.seconds+' seconds.':''}</p><small>${esc(data.measurementNote(e))}${/machine|cable/i.test(e.equipment)?' Machine/cable values are recorded resistance; compare on the same device and settings.':''} Suggestions never change your entries.</small></aside>`;
}
function progressChart(rows,field,label){
 if(!rows.length)return `<p>${esc(label)}: No comparable records in this date range.</p>`;
 const values=rows.map(r=>r[field]),max=Math.max(1,...values),times=rows.map(r=>Date.parse(r.date+'T12:00:00Z')),lo=Math.min(...times),span=Math.max(86400000,Math.max(...times)-lo);
 const points=values.map((v,i)=>`${30+(times[i]-lo)/span*540},${155-v/max*120}`).join(' ');
 return `<figure class="strength-chart"><figcaption>${esc(label)}</figcaption><svg viewBox="0 0 600 190" role="img" aria-label="${esc(label)} over saved workout dates"><title>${esc(label)}</title><desc>${rows.length} saved sessions. Values listed in the accessible table below.</desc><path d="M30 25V155H580" fill="none" stroke="currentColor"/><polyline points="${points}" fill="none" stroke="#2563eb" stroke-width="3"/>${values.map((v,i)=>`<circle cx="${30+(times[i]-lo)/span*540}" cy="${155-v/max*120}" r="4" fill="#2563eb"><title>${esc(rows[i].date)}: ${v}</title></circle>`).join('')}<text x="30" y="180">${esc(rows[0].date)}</text><text x="450" y="180">${esc(rows.at(-1).date)}</text><text x="30" y="20">Max ${Math.round(max*100)/100}</text></svg></figure>`;
}
function analyticsView(){
 const e=selectedAnalyticsExercise(),p=data.exercisePerformance(S,e),rows=data.rangeRows(p.rows,analyticsRange),w=data.weeklyAnalytics(S),calendar=data.workoutCalendar(S,calendarYear,calendarMonth),monthLabel=new Date(calendarYear,calendarMonth,1,12).toLocaleDateString(undefined,{month:'long',year:'numeric'}),recommend=data.recommendation(S,e);
 const weeklyVolume=Object.values(w.volumes).map(x=>`<li>${esc(x.name)}: ${Math.round(x.value*100)/100} recorded kg x reps (${esc(data.measurementNote(x.exercise))})</li>`).join('');
 return pageHeading('Progress & analytics','Saved work only. Recommendations are optional.')+`<section><h2>Weekly overview</h2><p>${w.start} to ${w.end}</p><p>${w.sessions} completed sessions / ${esc(w.target)} weekly target; ${w.partialSessions} partial sessions.</p><button data-a="weeklyTarget">Set weekly target</button><div class="summary-metrics"><div>${w.sets} completed working sets</div><div>${w.repetitions} recorded repetitions</div><div>${w.seconds} hold seconds</div><div>${w.minutes} recorded minutes</div></div><h3>Comparable lifting volume by movement and convention</h3><ul>${weeklyVolume||'<li>No recorded weighted volume this week.</li>'}</ul><h3>Direct muscle training</h3><p>Primary muscles only; secondary involvement is not credited as direct sets. Legacy records use their saved muscle group.</p><ul>${Object.entries(w.muscles).map(([name,m])=>`<li>${esc(name)}: ${m.sets} direct sets, ${m.sessions} sessions</li>`).join('')||'<li>No completed work this week.</li>'}</ul></section>
 <section><h2>Strength progression &amp; personal records</h2><label for="analyticsExercise">Exercise and measurement convention<select id="analyticsExercise">${analyticsExercises().map(x=>`<option value="${esc(data.measurementKey(x))}" ${data.measurementKey(x)===data.measurementKey(e)?'selected':''}>${esc(x.name)} &middot; ${esc(x.equipment)}; ${esc(data.measurementNote(x))}</option>`).join('')}</select></label><label for="analyticsRange">Date range<select id="analyticsRange">${[['4w','Last 4 weeks'],['12w','Last 12 weeks'],['6m','Last 6 months'],['all','All time']].map(([value,label])=>`<option value="${value}" ${analyticsRange===value?'selected':''}>${label}</option>`).join('')}</select></label>
 <p>${p.sessions} saved sessions containing valid completed sets. Last performed: ${esc(p.lastDate||'Not recorded')}.</p>${performanceHint(e)}<button data-a="weightIncrement">Configure available weight increment</button><p>${p.records.volume===null?'No weighted session-volume record.':'Best comparable session volume: '+p.records.volume+' recorded kg x reps.'} No estimated one-repetition maximum is calculated.</p><ul>${Object.entries(p.records.repsByWeight).map(([kg,reps])=>`<li>Best at ${esc(kg)} kg: ${reps} repetitions per set${e.unilateral?' per side':''}</li>`).join('')}</ul>
 <p>${p.comparison?'Compared with previous session with the same convention and set count: '+p.comparison.weight+' kg maximum working load, '+p.comparison.repetitions+' repetitions, '+p.comparison.volume+' recorded kg x reps, '+p.comparison.duration+' hold seconds.':'No previous session with a comparable set count.'}</p>
 ${e.mode==='timed'?progressChart(rows,'duration','Longest hold (seconds)'):progressChart(rows,'weight','Highest working weight (recorded kg)')+progressChart(rows,'repetitions','Completed repetitions per session')+progressChart(rows,'volume','Session volume (recorded kg x reps)')}
 <h3>Individual completed set history</h3>${rows.length?`<div class="history-table"><table><caption>${esc(e.name)} completed sets</caption><thead><tr><th scope="col">Date</th><th scope="col">Workout</th><th scope="col">Sets: recorded kg x ${e.mode==='timed'?'seconds':'reps'}; RIR</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.date)}</td><td>${esc(r.name)}${r.partial?' (partial)':''}</td><td>${r.sets.map(x=>esc(x.kg||'BW')+' x '+esc(x.reps)+'; RIR '+(x.rir===undefined||x.rir===null||x.rir===''?'not recorded':esc(x.rir===3||x.rir==='3'?'3+':x.rir))).join(' &middot; ')}</td></tr>`).join('')}</tbody></table></div>`:'<p>No comparable records in this date range.</p>'}</section>
 <section><h2>Workout calendar</h2><div class="row"><button data-a="calendarMonth" data-step="-1" aria-label="Previous month">Previous month</button><h3>${esc(monthLabel)}</h3><button data-a="calendarMonth" data-step="1" aria-label="Next month">Next month</button></div><p>Unlogged days are not assumed to be rest days or missed workouts.</p><div class="workout-calendar">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(x=>'<span aria-hidden="true">'+x+'</span>').join('')}${Array.from({length:(new Date(calendarYear,calendarMonth,1,12).getDay()+6)%7},()=>'<span aria-hidden="true"></span>').join('')}${calendar.map(day=>`<button data-a="calendarDate" data-date="${day.date}" aria-pressed="${calendarDate===day.date}" aria-label="${day.date}: ${day.sessions.length} saved workouts${day.rest?', recorded rest day':''}">${Number(day.date.slice(-2))}<small>${day.sessions.length?day.sessions.length+' workout(s)':day.rest?'Recorded rest':'No log'}</small></button>`).join('')}</div>${calendarDate?`<h3>${esc(calendarDate)}</h3>${S.sessions.filter(s=>s.date===calendarDate).map(s=>`<p>${esc(s.definition.name)} &middot; Program: ${esc(data.programs().find(p=>p.id===s.programId)?.name||s.programId||'Legacy/custom')} &middot; Target muscles: ${esc((s.definition.groups||s.definition.ex.map(e=>e.muscle)).join(', '))}</p>`).join('')}${history(S.sessions.filter(s=>s.date===calendarDate))}`:''}</section>`;
}
function analyticsFilter(target){
 if(target.id==='analyticsExercise'){analyticsKey=target.value;render();return true}
 if(target.id==='analyticsRange'){analyticsRange=['4w','12w','6m','all'].includes(target.value)?target.value:'all';render();return true}return false;
}
function configureAnalytics(kind){
 const e=selectedAnalyticsExercise(),raw=prompt(kind==='increment'?'Available equipment increase in kg (per dumbbell for dumbbells).':'Weekly completed workout target (1?14).');if(raw===null)return;
 const value=Number(raw);if(!raw.trim()||!Number.isFinite(value)||value<=0||(kind==='increment'?value>1000:!Number.isInteger(value)||value>14)){toast('Enter a valid positive '+(kind==='increment'?'weight increment.':'whole-number target from 1 to 14.'),true);return}
 const settings=kind==='increment'?{...S.settings,increments:{...S.settings.increments,[data.measurementKey(e)]:value}}:{...S.settings,weeklyTarget:value};
 const apply=()=>{if(commit({...S,settings},apply))render()};apply();
}
document.addEventListener('change',event=>{analyticsFilter(event.target)});
function more(){return '<p class="settings-note">FitTrack V2.0.0</p>'+pageHeading('Make FitTrack yours','Your workouts, preferences and private backups.')+`<section><h2>Your tools</h2><div class="settings-links"><button data-a="programs">${icon('Workout')}Training Programs</button><button data-a="library">${icon('Library')}Exercise library</button><button data-a="analytics">${icon('Body')}Progress &amp; analytics</button><button data-a="templates">${icon('Workout')}Custom workouts</button><button data-a="history">${icon('Clock')}Full history</button><button data-a="backup">${icon('Backup')}Backup &amp; restore</button></div></section><section><h2>Rest defaults by exercise type</h2><p class="muted">Choose the starting rest duration for each type. You can adjust an active rest from your workout.</p>`+['compound','isolation','core'].map(type=>'<div class="rest-preference"><h3>'+type+'</h3><div class="choice" role="group" aria-label="'+type+' rest duration">'+[60,90,120,180].map(x=>'<button data-a="setRest" data-type="'+type+'" data-s="'+x+'" aria-pressed="'+((S.settings.restByType?.[type]??{compound:120,isolation:90,core:60}[type])===x)+'">'+x+'s</button>').join('')+'</div></div>').join('')+`</section><section><h2>Sound &amp; vibration</h2><button data-a="toggleRestAlerts" aria-pressed="${!!S.settings.restAlerts}">Rest alerts: ${S.settings.restAlerts?'on':'off'}</button><p class="settings-note">Sound and vibration depend on device support and permission. Background alerts are not guaranteed, especially on iPhone.</p></section><section><h2>Your data stays yours</h2><p class="muted">FitTrack does not upload fitness data. Local storage can be cleared by iOS. Export a private backup regularly, including your photos and unfinished workout.</p><p class="settings-note">Recovery is an estimate from completed sets, not a physiological measurement. Your flexible A-E workout rotation is unchanged.</p></section>`}

function clearTimerLoop(){if(timerLoop!==null){clearInterval(timerLoop);timerLoop=null}}
function prepareAudio(){
  if(!S?.settings.restAlerts)return;
  try{const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;if(Audio&&!audioContext)audioContext=new Audio();audioContext?.resume?.()?.catch?.(()=>{})}catch{}
}
function beep(){
  if(!S?.settings.restAlerts)return;
  try{navigator.vibrate?.([150,80,150])}catch{}
  try{if(!audioContext||audioContext.state==='suspended')return;const o=audioContext.createOscillator(),g=audioContext.createGain();g.gain.value=.08;o.connect(g);g.connect(audioContext.destination);o.onended=()=>{o.disconnect();g.disconnect()};o.start();o.stop(audioContext.currentTime+.15)}catch{}
}
function timerTick(){
  const t=S?.timer;if(!t||t.sessionId!==S.draft?.id)return;
  const left=data.remaining(t),clock=$('#timer'),status=$('#timerStatus'),progress=$('#timerProgress');
  if(clock)clock.textContent=data.formatTimer(left);
  if(progress){progress.max=t.duration;progress.value=Math.min(t.duration,left)}
  if(status){status.textContent=t.status==='running'&&left===0?'Expired':t.status;status.setAttribute('data-state',left===0&&t.status==='running'?'expired':t.status)}
  if(t.status==='running'&&left===0||t.status==='expired'&&!t.alerted){
    clearTimerLoop();
    if(expiryBlocked===t.id)return;
    const result=data.timerAction(storage,S,'expire');
    if(!result.ok){expiryBlocked=t.id;toast(result.error,true,()=>{expiryBlocked=null;saved();syncTimer()});return}
    const shouldAlert=!t.alerted;S=result.state;
    const pause=$('#timerPause');if(pause)pause.disabled=true;
    if(shouldAlert)beep();
    toast('Rest complete - tap Ready when set up');
  }
}
function syncTimer(){
  const t=S?.timer,valid=t&&t.sessionId===S.draft?.id;
  if(!valid||t.status!=='running'||document.visibilityState==='hidden'||expiryBlocked===t.id)clearTimerLoop();
  timerTick();
  if(valid&&S.timer?.status==='running'&&data.remaining(S.timer)>0&&document.visibilityState!=='hidden'&&expiryBlocked!==t.id&&timerLoop===null)timerLoop=setInterval(timerTick,250);
}
function changeTimer(action,options={}){
  prepareAudio();const result=data.timerAction(storage,S,action,options);
  if(!result.ok){toast(result.error,true,result.validation?null:()=>changeTimer(action,options));return false}
  S=result.state;expiryBlocked=null;current=S.draft?.current||0;
  if(action==='ready'||action==='skip')tab='Workout';
  saved();render();return true;
}
function restSetting(type,seconds){
  if(!['compound','isolation','core'].includes(type)||![60,90,120,180].includes(seconds))return;
  commit({...S,settings:{...S.settings,restByType:{...S.settings.restByType,[type]:seconds}}},()=>restSetting(type,seconds));
}
function toggleRestAlerts(){if(commit({...S,settings:{...S.settings,restAlerts:!S.settings.restAlerts}},toggleRestAlerts))prepareAudio()}
document.addEventListener('visibilitychange',syncTimer);
globalThis.addEventListener?.('pageshow',syncTimer);
globalThis.addEventListener?.('pagehide',clearTimerLoop);
function editSet(i,j,field,value){
  prepareAudio();const result=data.saveSet(storage,S,i,j,field,value);
  if(result.validation){toast(result.error,true,retryAction);return false}
  if(result.ok){S=result.state;expiryBlocked=null;saved()}
  else{S={...S,draft:result.unsavedDraft};toast(result.error,true,()=>editSet(i,j,field,value))}
  if(field==='done')render();else{updateWorkoutProgress();syncTimer()}
  return true;
}
function applyWorkoutResult(result,retry){
  if(!result.ok){toast(result.error,true,result.validation?null:retry);return false}
  S=result.state;current=S.draft?.current||0;saved();render();return true;
}
function editDraft(change,refresh=true){
  try{S.draft=change(S.draft);save();if(refresh)render();else updateWorkoutProgress();return true}
  catch(error){toast(error.message,true,retryAction);return false}
}
function completeCurrent(index=current){return applyWorkoutResult(data.completeExercise(storage,S,index),()=>completeCurrent(index))}
function removeCurrentSet(index,setIndex){return applyWorkoutResult(data.removeSavedSet(storage,S,index,setIndex),()=>removeCurrentSet(index,setIndex))}
function goExercise(index){return applyWorkoutResult(data.navigateExercise(storage,S,index),()=>goExercise(index))}
function skipCurrent(index=current,undo=false,reason='Skipped'){return applyWorkoutResult(data.skipExercise(storage,S,index,reason,undo),()=>skipCurrent(index,undo,reason))}
function finish(allowPartial=false){
  const id=S.draft?.id,before=S;
  let result=data.finishWorkout(storage,S,{allowPartial});
  if(result.needsConfirmation){if(!confirm(result.error+' Completed sets will be retained.'))return false;return finish(true)}
  if(!result.ok){toast(result.error,true,result.validation?null:()=>finish(allowPartial));return false}
  S=result.state;current=0;lastFinishedId=id||lastFinishedId;tab='History';saved();const records=data.newRecords(before,S,id);toast('Workout saved'+(records.length?' ? New personal record: '+records.map(x=>x.name+' ('+x.types.join(', ')+')').join('; '):''));render();return true;
}
function discardWorkout(){return commit({...S,draft:null,timer:null},discardWorkout)}
function removeTemplate(name){
  const result=data.deleteTemplate(storage,S,name);
  if(!result.ok){toast(result.error,true,()=>removeTemplate(name));return false}
  S=result.state;saved();render();return true;
}
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.tab){if(!S)return;tab=b.dataset.tab;if(tab==='Workout')current=S.draft?.current||0;render();return}const a=b.dataset.a;if(!S)return;const d=S.draft;switch(a){case'analytics':tab='Analytics';render();break;case'weightIncrement':configureAnalytics('increment');break;case'weeklyTarget':configureAnalytics('target');break;case'calendarMonth':{const next=new Date(calendarYear,calendarMonth+Number(b.dataset.step),1,12);if(next.getFullYear()>=1900&&next.getFullYear()<=9999){calendarYear=next.getFullYear();calendarMonth=next.getMonth();calendarDate='';render()}break}case'calendarDate':calendarDate=b.dataset.date;render();break;case'demoPosition':switchDemonstrationPosition(b);break;case'loadDemo':loadDemonstration(b);break;case'addLibraryExercise':addLibraryExercise(b.dataset.exercise);break;case'viewAlternative':{const x=data.exercises().find(x=>x.id===b.dataset.exercise);if(x){exerciseFilters={query:x.name,muscle:'',equipment:''};tab='Library';render()}break}case'clearExerciseFilters':exerciseFilters={query:'',muscle:'',equipment:''};render();break;case'programs':previewProgramId=data.selectedProgram(S).id;tab='Programs';render();break;case'previewProgram':previewProgramId=b.dataset.program;tab='Programs';render();break;case'activateProgram':activateProgram(b.dataset.program);break;case'startProgramSession':startProgramSession(b.dataset.program,b.dataset.session);break;case'backup':$('#backup').onclick();break;case'openWorkout':plan=d?.plan||nextPlan();tab='Workout';current=d?.current||0;render();break;case'choosePlan':plan=b.dataset.p;render();break;case'begin':startProgramSession('full-body',plan);break;case'addSet':editDraft(d=>data.addSet(d,current,last(d.definition.ex[current].id)));break;case'removeSet':removeCurrentSet(+b.dataset.i,+b.dataset.j);break;case'nextExercise':if(current===d.definition.ex.length-1)finish();else goExercise(current+1);break;case'completeExercise':completeCurrent();break;case'finishWorkout':finish();break;case'reviewExercise':goExercise(+b.dataset.i);break;case'prevExercise':if(current)goExercise(current-1);break;case'skip':skipCurrent(current,false,prompt('Optional reason for skipping? Completed sets will be retained.')||'Skipped');break;case'undoSkip':skipCurrent(current,true);break;case'cancel':if(confirm('Discard unfinished workout?'))discardWorkout();break;case'deleteTemplate':if(confirm('Delete this template?'))removeTemplate(b.dataset.t);break;case'rest':changeTimer('start');break;case'timerPause':changeTimer(S.timer?.status==='paused'?'resume':'pause');break;case'addTime':changeTimer('add',{seconds:+b.dataset.s});break;case'timerDuration':changeTimer('duration',{seconds:+b.dataset.s});break;case'skipRest':changeTimer('skip');break;case'ready':changeTimer('ready');break;case'setRest':restSetting(b.dataset.type,+b.dataset.s);break;case'toggleRestAlerts':toggleRestAlerts();break;case'logFood':S.food.unshift({id:uid(),date:date(),name:b.dataset.name,protein:+b.dataset.p,cal:+b.dataset.c});save();render();break;case'addPhoto':await addProgressPhoto();break;case'library':tab='Library';render();break;case'templates':toast('Create templates from the Workout screen');tab='Workout';render();break;case'history':tab='History';render();break;default:{const k={deleteSession:'sessions',deleteFood:'food',deleteBody:'body',deletePhoto:'photos'}[a];if(k&&confirm('Delete this record?')){const remove=()=>commit({...S,[k]:S[k].filter(x=>x.id!==b.dataset.id)},remove);remove()}}}});
document.addEventListener('input',e=>{
  const x=e.target;
  if(filterExercises(x))return;
  if(x.id==='foodSearch'){const q=x.value.toLowerCase();$('#foodResults').innerHTML=foodRows(foodLib.filter(f=>f.join(' ').toLowerCase().includes(q)));return}
  if(x.dataset.f&&S?.draft){
    const i=+x.dataset.i,j=+x.dataset.j,f=x.dataset.f,previous=S.draft.sets[i]?.[j];
    if(x.validity?.badInput){toast('Enter a valid number.',true,retryAction);x.value=previous?.[f]??'';return}
    const value=x.type==='checkbox'?x.checked:x.value;
    if(!editSet(i,j,f,value)){if(f==='done')x.checked=previous?.done;else x.value=previous?.[f]??'';return}
    if(f!=='done'&&previous?.done&&!S.draft.sets[i][j].done)render();
  }
});
document.addEventListener('submit',e=>{e.preventDefault();if(!S)return;let f=Object.fromEntries(new FormData(e.target));if(e.target.id==='foodForm')S.food.unshift({id:uid(),date:date(),name:f.name,protein:+f.protein,cal:f.cal?+f.cal:null});if(e.target.id==='bodyForm'){let r={id:uid(),date:f.date};['weight','waist','chest','arms','thigh'].forEach(k=>{if(f[k])r[k]=+f[k]});S.body.unshift(r);S.body.sort((a,b)=>b.date.localeCompare(a.date))}save();render()});
async function addProgressPhoto(){
 const file=$('#photoInput')?.files[0];if(!file){toast('Choose a photo first',true);return}
 let url;
 try{
  const img=new Image();url=URL.createObjectURL(file);
  await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=url});
  if(!img.width||!img.height)throw Error('Empty image');
  const scale=Math.min(1,720/Math.max(img.width,img.height)),canvas=document.createElement('canvas');canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);
  canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);const src=canvas.toDataURL('image/jpeg',.7);
  S.photos.unshift({id:uid(),date:date(),pose:$('#pose').value,src});if(save())render();
 }catch{toast('Could not read this photo. Choose a supported JPEG or PNG image and try again.',true)}
 finally{if(url)URL.revokeObjectURL(url)}
}
function restoreBackup(candidate){
  const result=data.restore(storage,S,candidate);
  if(!result.ok){toast(result.error,true,()=>restoreBackup(candidate));return false}
  S=result.state;current=S.draft?.current||0;plan='A';tab='Home';saved();toast('Backup restored');render();return true;
}
$('#backup').onclick=()=>{
  $('#app').innerHTML=pageHeading('Backup & restore','A private copy of your training, ready when you need it.')+'<section><h2>Data & backup</h2><p>Exports include photos, templates, workout definitions and unsaved edits. Restore accepts compatible V1/V2 backups and replaces current records only after validation and successful storage.</p><button class="primary" id="export">Export backup</button><label>Restore JSON backup<input id="import" type="file" accept="application/json,.json"></label><button id="restore">Restore</button><button class="ghost" id="back">Back</button></section>';
  $('#export').onclick=()=>{
    try{
      const content=S?JSON.stringify(S):JSON.stringify({storedV2:storage.getItem('fittrack-v2'),storedV1:storage.getItem('fittrack-v1')});
      const a=document.createElement('a'),url=URL.createObjectURL(new Blob([content],{type:'application/json'}));a.href=url;a.download='FitTrack-'+(S?'backup-':'raw-recovery-')+date()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    }catch{toast('Cannot read stored data for export. Existing storage has not been changed.',true)}
  };
  $('#restore').onclick=async()=>{
    const file=$('#import').files[0];if(!file){toast('Choose a backup file first.',true);return}
    let candidate;
    try{candidate=data.normalize(JSON.parse(await file.text()))}catch(error){toast('Invalid FitTrack backup: '+error.message,true);return}
    if(confirm('Replace current data with this backup?'))restoreBackup(candidate);
  };
  $('#back').onclick=render;
};
$('#retrySave').onclick=()=>{const retry=retryAction;if(retry)retry()};
$('#dismissNotice').onclick=()=>{saved()};
render();
function retryLoad(){
  if(S){save();render();return}
  const result=migrate();S=result.state;current=S?.draft?.current||0;render();
  if(result.ok)saved();else toast(result.error,true,retryLoad);
}
if(!loaded.ok)toast(loaded.error,true,retryLoad);
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
document.addEventListener('click',e=>{
  const b=e.target.closest('button'),a=b?.dataset.a;if(!S)return;
  if(a==='newTemplate'){
    const name=prompt('Template name');if(!name?.trim())return;
    const picks=prompt('Exercises, comma separated','Flat bench press,Lat pulldown,Leg press'),all=data.exercises(),rows=(picks||'').split(',').map(x=>x.trim()).map(n=>all.find(x=>x.id===data.equivalentId(FitTrackData.exerciseId(n)))).filter(Boolean);
    if(!rows.length){toast('No matching library exercises');return}
    S.templates={...S.templates,[name]:rows.map(e=>({...e}))};save();render();
  }
  if(a==='editExercise'&&S.draft){
    if(data.exerciseStatus(S.draft,current)==='Skipped'){toast('Undo skipping before replacing this exercise.',true);return}
    const p=workoutPlan(S.draft),choices=data.exercises().filter(x=>p.ex[current][1]==='Unknown'||x.muscle===p.ex[current][1]);
    const name=prompt('Replace exercise (entered values for this exercise will be cleared): '+choices.map(x=>x.name).join(', '),p.ex[current][0]);
    const found=choices.find(x=>x.id===data.equivalentId(FitTrackData.exerciseId(String(name||''))));
    if(found){try{S.draft=data.replaceExercise(S.draft,current,found);save();render()}catch(error){toast(error.message,true)}}
  }
  if(a==='useTemplate'){
    const name=b.dataset.t;if(!Object.prototype.hasOwnProperty.call(S.templates,name))return;
    begin(data.templateDefinition(name,S.templates[name]),'template:'+name);
  }
});
})();
