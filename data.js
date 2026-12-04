/* Shared by the browser and dependency-free Node tests. No DOM or storage side effects. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FitTrackData = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const KEY = 'fittrack-v2';
  const clone = value => JSON.parse(JSON.stringify(value));
  const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
  const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  function check(condition, message) { if (!condition) throw new Error(message); }
  function text(value, label) { check(typeof value === 'string' && value.trim().length > 0, 'Invalid ' + label); return value; }
  function number(value, label, min = 0) { check(typeof value === 'number' && Number.isFinite(value) && value >= min, 'Invalid ' + label); return value; }
  function integer(value, label, min = 0) { number(value, label, min); check(Number.isSafeInteger(value), 'Invalid ' + label); return value; }
  function calendar(value) {
    text(value, 'date');
    check(/^\d{4}-\d{2}-\d{2}$/.test(value), 'Invalid date');
    const parsed = new Date(value + 'T12:00:00Z');
    check(Number.isFinite(+parsed) && parsed.toISOString().slice(0, 10) === value, 'Invalid date');
    return value;
  }
  function localDate(d = new Date()) {
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  }
  function freeze(value) {
    if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); }
    return value;
  }
  function hash(value) {
    let h = 2166136261;
    for (const c of JSON.stringify(value)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return (h >>> 0).toString(36);
  }
  const canonicalName = name => name.replace(/ \((?:per leg|seconds|seconds per side)\)$/, '').toLowerCase();
  const exerciseId = name => 'exercise-' + encodeURIComponent(canonicalName(name));
  const uid = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
  function storageError(error) {
    return error?.name === 'QuotaExceededError' || error?.name === 'NS_ERROR_DOM_QUOTA_REACHED'
      ? 'Device storage is full. Export a backup, free storage, then retry. Keep this page open to retain unsaved changes.'
      : 'Device storage is unavailable. Keep this page open, export a backup, and retry when storage is available.';
  }
  function persist(storage, state) {
    try { storage.setItem(KEY, JSON.stringify(state)); return {ok: true}; }
    catch (error) { return {ok: false, error: storageError(error)}; }
  }
  function create(plans) {
    // Retain the shipped A–E catalog; session edits never mutate it.
    const catalog = freeze(clone(plans));
    function exercise(raw) {
      check(object(raw), 'Invalid exercise');
      const e = {...raw, name: text(raw.name, 'exercise name')};
      e.id = raw.id === undefined ? exerciseId(e.name) : text(raw.id, 'exercise ID');
      e.muscle = raw.muscle === undefined ? 'Unknown' : text(raw.muscle, 'muscle');
      e.equipment = raw.equipment === undefined ? 'Unknown' : text(raw.equipment, 'equipment');
      e.sets = integer(raw.sets === undefined ? 1 : raw.sets, 'set count', 1);
      check(e.sets <= 1000, 'Too many sets');
      e.min = number(raw.min === undefined ? 1 : raw.min, 'minimum repetitions', 1);
      e.max = number(raw.max === undefined ? e.min : raw.max, 'maximum repetitions', e.min);
      e.rest = number(raw.rest === undefined ? 90 : raw.rest, 'rest duration', 1);
      e.mode = raw.mode === undefined ? (/^(?:side )?plank$/.test(canonicalName(e.name)) ? 'timed' : e.equipment === 'Bodyweight' ? 'bodyweight' : 'weighted') : raw.mode;
      check(['weighted','bodyweight','timed'].includes(e.mode), 'Invalid exercise mode');
      if(raw.type!==undefined)check(['compound','isolation','core'].includes(raw.type),'Invalid exercise type');
      if(raw.weightBasis!==undefined)check(['per-dumbbell','total','bodyweight'].includes(raw.weightBasis),'Invalid weight basis');
      if(raw.repsBasis!==undefined)check(['per-side','total','seconds'].includes(raw.repsBasis),'Invalid repetition basis');
      if(raw.unilateral!==undefined)check(typeof raw.unilateral==='boolean','Invalid unilateral flag');
      for(const key of ['primaryMuscles','secondaryMuscles'])if(raw[key]!==undefined)check(Array.isArray(raw[key])&&raw[key].every(x=>typeof x==='string'&&x.trim()),'Invalid '+key);
      return e;
    }
    function fromTuple(e) { return exercise({name:e[0], muscle:e[1], equipment:e[2], sets:e[3], min:e[4], max:e[5], rest:e[6]}); }
    function snapshot(raw) {
      check(object(raw) && Array.isArray(raw.ex) && raw.ex.length > 0, 'Invalid workout definition');
      return freeze({...raw, id:text(raw.id, 'definition ID'), name:text(raw.name, 'workout name'), ex:raw.ex.map(exercise)});
    }
    function builtin(code, legacy = false) {
      const p = own(catalog, code) ? catalog[code] : null;
      if (!p) return null;
      const ex = p.ex.map(fromTuple);
      // Exact V1 labels from main; canonical IDs keep previous-performance lookup compatible.
      if (legacy && code === 'C') { ex[2].name = 'Reverse lunge (per leg)'; ex[5].name = 'Plank (seconds)'; }
      if (legacy && code === 'E') ex[4].name = 'Side plank (seconds per side)';
      return snapshot({id:code, name:p.name, ex});
    }
    function templateDefinition(name, rows) {
      return snapshot({id:'template:' + name, name, ex:rows});
    }
    function blank(now = new Date()) {
      return {version:2, schemaVersion:1, sessions:[], food:[], body:[{id:'initial', date:localDate(now), weight:74.5}], photos:[], draft:null, timer:null, goal:130, templates:{}, settings:{rest:90}, training:initialTraining()};
    }
    function normalize(raw) {
      check(object(raw), 'Backup must be an object');
      check(raw.version === undefined || raw.version === 1 || raw.version === 2, 'Unsupported backup version');
      check(raw.schemaVersion === undefined || raw.schemaVersion === 1, 'Unsupported data schema');
      for (const key of ['sessions','food','body','photos']) check(Array.isArray(raw[key]), 'Invalid ' + key);
      const v = clone(raw), legacy = v.version !== 2;
      const n = {...v, version:2, schemaVersion:1};
      n.goal = number(v.goal === undefined ? 130 : v.goal, 'protein goal', 1);
      check(v.settings === undefined || object(v.settings), 'Invalid settings');
      n.settings = {...v.settings, rest:number(v.settings?.rest === undefined ? 90 : v.settings.rest, 'rest preference', 1)};
      if (v.settings?.restAlerts !== undefined) check(typeof v.settings.restAlerts === 'boolean', 'Invalid rest alerts preference');
      if (v.settings?.restByType !== undefined) {
        check(object(v.settings.restByType), 'Invalid rest defaults');
        for (const [type, seconds] of Object.entries(v.settings.restByType)) {
          check(['compound','isolation','core'].includes(type), 'Invalid exercise type');
          restSeconds(seconds);
        }
      }
      if(v.settings?.increments!==undefined){check(object(v.settings.increments),'Invalid weight increments');for(const value of Object.values(v.settings.increments))check(typeof value==='number'&&Number.isFinite(value)&&value>0&&value<=1000,'Invalid weight increment')}
      if(v.settings?.weeklyTarget!==undefined){integer(v.settings.weeklyTarget,'weekly target',1);check(v.settings.weeklyTarget<=14,'Invalid weekly target')}
      check(v.templates === undefined || object(v.templates), 'Invalid templates');
      n.templates = Object.create(null);
      for (const [name, rows] of Object.entries(v.templates || {})) {
        text(name, 'template name');
        check(Array.isArray(rows) && rows.length > 0, 'Invalid template exercises');
        n.templates[name] = rows.map(exercise);
      }
      function recordId(r, prefix, i, used) {
        let id = r.id === undefined ? 'legacy-' + prefix + '-' + i + '-' + hash(r) : text(r.id, 'record ID');
        // Preserve duplicate legacy records instead of dropping them during migration.
        if (used?.has(id)) { const original = id; let suffix = 1; while (used.has(id)) id = original + '-duplicate-' + suffix++; }
        used?.add(id);
        return id;
      }
      function workout(r, i, draft = false, used) {
        check(object(r) && Array.isArray(r.sets), 'Invalid workout sets');
        const w = {...r, id:recordId(r, draft ? 'draft' : 'session', i, used), plan:text(r.plan, 'plan')};
        w.sets = r.sets.map(a => {
          check(Array.isArray(a), 'Invalid exercise sets');
          return a.map(s => {
            check(object(s), 'Invalid set');
            const out = {...s};
            for (const key of ['kg','reps']) {
              out[key] = s[key] === undefined ? '' : s[key];
              check((typeof out[key] === 'string' || typeof out[key] === 'number') && Number.isFinite(Number(out[key])), 'Invalid set ' + key);
            }
            check(s.done === undefined || typeof s.done === 'boolean', 'Invalid completion flag');
            out.done = s.done === undefined ? false : s.done;
            check(s.rir===undefined||s.rir===null||s.rir===''||['0','1','2','3',0,1,2,3].includes(s.rir),'Invalid RIR');
            return out;
          });
        });
        if (r.definition !== undefined) {
          w.definition = snapshot(r.definition);
          check(w.definition.ex.length === w.sets.length, 'Workout definition/set mismatch');
        } else {
          const known = builtin(w.plan, legacy);
          const ex = known ? clone(known.ex) : [];
          // Recover old targets from recorded set rows, never from revised new-workout defaults.
          ex.forEach((e,index)=>{if(w.sets[index]?.length)e.sets=w.sets[index].length});
          const count = Math.max(1, ex.length, w.sets.length);
          while (ex.length < count) ex.push(exercise({id:'unknown:' + w.id + ':' + ex.length, name:'Unknown exercise ' + (ex.length + 1), muscle:'Unknown', sets:Math.max(1, w.sets[ex.length]?.length || 1)}));
          while (w.sets.length < count) w.sets.push([]);
          w.definition = snapshot({id:w.plan, name:known?.name || 'Recovered workout (definition unavailable)', ex});
        }
        const timestamp = (value, label) => { number(value, label); check(value <= 8640000000000000, 'Invalid timestamp'); return value; };
        if (r.time !== undefined) timestamp(r.time, 'session time');
        if (r.start !== undefined) timestamp(r.start, 'start time');
        w.start = r.start === undefined ? (r.time || 0) : r.start;
        if (!draft) { w.time = r.time === undefined ? w.start : r.time; calendar(r.date); }
        else if (r.date !== undefined) calendar(r.date);
        if (r.minutes !== undefined) number(r.minutes, 'duration');
        if (r.volume !== undefined) number(r.volume, 'volume');
        w.current = Math.min(integer(r.current === undefined ? 0 : r.current, 'exercise position'), w.definition.ex.length - 1);
        check(r.skipped === undefined || Array.isArray(r.skipped), 'Invalid skipped exercises');
        w.skipped = (r.skipped || []).map(s => { check(object(s), 'Invalid skipped exercise'); integer(s.exercise, 'skipped index'); check(s.exercise < w.sets.length, 'Invalid skipped index'); text(s.reason, 'skip reason'); return {...s}; });
        if (r.completedExercises !== undefined) {
          check(Array.isArray(r.completedExercises), 'Invalid completed exercises');
          w.completedExercises = r.completedExercises.map(i => {
            integer(i, 'completed exercise');
            check(i < w.sets.length && !w.skipped.some(s => s.exercise === i), 'Invalid completed exercise');
            check(w.sets[i].length > 0 && w.sets[i].every(s => s.done && !setError(s, w.definition.ex[i], true)), 'Invalid completed exercise sets');
            return i;
          });
          check(new Set(w.completedExercises).size === w.completedExercises.length, 'Duplicate completed exercise');
        }
        if (r.partial !== undefined) check(typeof r.partial === 'boolean', 'Invalid partial workout flag');
        if (r.programId !== undefined || r.programSessionId !== undefined) {
          check(own(programCatalog,r.programId),'Unknown workout program');
          check(programCatalog[r.programId].sessions.some(s=>s.id===r.programSessionId),'Invalid program session');
        }
        return w;
      }
      const sessionIds = new Set();
      n.sessions = v.sessions.map((r, i) => workout(r, i, false, sessionIds));
      n.draft = v.draft == null ? null : workout(v.draft, 0, true);
      n.timer = normalizeTimer(v.timer, n.draft);
      function records(key, validate) {
        const used = new Set();
        return v[key].map((r, i) => { check(object(r), 'Invalid ' + key + ' record'); calendar(r.date); validate(r); return {...r, id:recordId(r, key, i, used)}; });
      }
      n.food = records('food', r => { text(r.name, 'food name'); number(r.protein, 'protein'); if (r.cal != null) number(r.cal, 'calories'); });
      n.body = records('body', r => { number(r.weight, 'weight', 0.01); for (const k of ['waist','chest','arms','thigh']) if (r[k] !== undefined) number(r[k], k, 0.01); });
      n.photos = records('photos', r => { text(r.pose, 'photo pose'); check(typeof r.src === 'string' && /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(r.src), 'Invalid photo data'); });
      n.training = normalizeTraining(v.training,n.sessions);
      return n;
    }
    function load(storage) {
      let state;
      try {
        const v2 = storage.getItem(KEY);
        const raw = v2 === null ? storage.getItem('fittrack-v1') : v2;
        state = raw === null ? {...blank(),training:initialTraining('bodybuilding-5')} : normalize(JSON.parse(raw));
        const encoded = JSON.stringify(state);
        if (v2 === encoded) return {ok:true, state};
      } catch (error) {
        return {ok:false, state:null, error:'Stored data could not be loaded. It has not been replaced. Export the stored data or restore a valid backup. ' + error.message};
      }
      return {...persist(storage, state), state};
    }
    function createDraft(code, definition = builtin(code), options = {}) {
      check(definition, 'Workout definition unavailable');
      const def = snapshot(clone(definition));
      const lookup = options.last || (() => []);
      return {id:options.id || uid(), plan:code, start:options.now === undefined ? Date.now() : options.now, current:0, skipped:[], completedExercises:[], definition:def,
        sets:def.ex.map(e => Array.from({length:e.sets}, (_, i) => {
          const set={kg:lookup(e.id)[i]?.kg ?? '', reps:lookup(e.id)[i]?.reps ?? '', done:false};
          return setError(set,e) ? {kg:'',reps:'',done:false} : set;
        }))};
    }
    function replaceExercise(draft, index, replacement) {
      check(draft && draft.definition.ex[index], 'Exercise unavailable');
      // Never silently relabel already-entered performance as another exercise.
      check(!draft.sets[index].some(s => s.done), 'Uncheck completed sets before replacing this exercise.');
      const def = clone(draft.definition), e = exercise(replacement);
      def.ex[index] = e;
      const sets = draft.sets.slice();
      sets[index] = Array.from({length:e.sets}, () => ({kg:'', reps:'', done:false}));
      return {...draft, definition:snapshot(def), sets, completedExercises:(draft.completedExercises || []).filter(i => i !== index), skipped:draft.skipped.filter(s => s.exercise !== index)};
    }
    function setError(set, exercise, complete = false) {
      if(set.rir!==undefined&&set.rir!==null&&set.rir!==''&&!['0','1','2','3',0,1,2,3].includes(set.rir))return 'Choose an optional RIR value from 0, 1, 2 or 3+.';
      for (const field of ['kg','reps']) {
        const value = set[field];
        if (value === '') { if (complete && field === 'reps') return exercise.mode === 'timed' ? 'Enter seconds before completing this set.' : 'Enter repetitions before completing this set.'; continue; }
        if (!['string','number'].includes(typeof value) || String(value).trim() === '' || !Number.isFinite(Number(value)) || Number(value) < 0) return 'Enter a finite, non-negative weight and a positive whole-number count.';
        if (field === 'kg' && Number(value) > Number.MAX_SAFE_INTEGER) return 'Weight is too large.';
        if (field === 'reps' && (!Number.isSafeInteger(Number(value)) || Number(value) < 1)) return exercise.mode === 'timed' ? 'Seconds must be a positive whole number.' : 'Repetitions must be a positive whole number.';
      }
      if (complete && exercise.mode!=='timed' && Number(set.kg || 0) * Number(set.reps) > Number.MAX_SAFE_INTEGER) return 'Set volume is too large.';
      return null;
    }
    function editable(draft, index) {
      check(draft && Number.isInteger(index) && draft.definition.ex[index], 'Exercise unavailable');
      check(!draft.skipped.some(s => s.exercise === index), 'Undo skipping before editing this exercise.');
    }
    function changed(draft, index, sets) {
      return {...draft, sets, completedExercises:(draft.completedExercises || []).filter(i => i !== index)};
    }
    function updateSet(draft, index, setIndex, field, value) {
      editable(draft, index);
      check(Number.isInteger(setIndex) && draft.sets[index][setIndex], 'Set unavailable');
      check(['kg','reps','done','rir'].includes(field), 'Invalid set field');
      if (field === 'done') check(typeof value === 'boolean', 'Invalid completion flag');
      const set = {...draft.sets[index][setIndex], [field]:value}, ex = draft.definition.ex[index];
      const error = setError(set, ex, field === 'done' && value);
      check(!error, error);
      if (set.done && setError(set, ex, true)) set.done = false;
      const sets = draft.sets.map(a => a.slice());sets[index][setIndex] = set;
      return changed(draft, index, sets);
    }
    function addSet(draft, index, previous = []) {
      editable(draft, index);check(draft.sets[index].length < 1000, 'Maximum 1000 sets per exercise.');
      const prior = previous[draft.sets[index].length], set = {kg:prior?.kg ?? '', reps:prior?.reps ?? '', done:false};
      if (setError(set,draft.definition.ex[index])) { set.kg='';set.reps=''; }
      const sets = draft.sets.map(a => a.slice());sets[index].push(set);
      return changed(draft, index, sets);
    }
    function removeSet(draft, index, setIndex) {
      editable(draft, index);check(draft.sets[index].length > 1, 'Keep at least one set.');
      check(Number.isInteger(setIndex) && draft.sets[index][setIndex], 'Set unavailable');
      const sets = draft.sets.map(a => a.slice());sets[index].splice(setIndex,1);
      return changed(draft, index, sets);
    }
    function exerciseStatus(workout, index) {
      if (workout.skipped?.some(s => s.exercise === index)) return 'Skipped';
      const sets = workout.sets[index] || [], valid = sets.length > 0 && sets.every(s => s.done && !setError(s,workout.definition.ex[index],true));
      if (valid && (workout.completedExercises?.includes(index) || (workout.completedExercises === undefined && workout.time !== undefined))) return 'Completed';
      return 'Pending';
    }
    function removeSavedSet(storage, state, index, setIndex) {
      try {
        const draft=removeSet(state.draft,index,setIndex);
        let timer=state.timer;
        if(timer?.exerciseIndex===index && timer.setIndex!==null) {
          // Indexes shift on removal: never attribute rest to a different set.
          timer=timer.setIndex===setIndex?null:{...timer,setIndex:timer.setIndex>setIndex?timer.setIndex-1:timer.setIndex};
        }
        return saveDraft(storage,state,draft,timer);
      } catch(error) { return {ok:false,state,error:error.message,validation:true}; }
    }
    function saveDraft(storage, state, draft, timer = state.timer) {
      const candidate = {...state,draft,timer:normalizeTimer(timer,draft)}, result = persist(storage,candidate);
      return {...result,state:result.ok ? candidate : state};
    }
    function completeExercise(storage, state, index, now = Date.now()) {
      const d = state.draft;
      try {
        editable(d,index);
        check(d.sets[index].length > 0 && d.sets[index].every(s => s.done), 'Complete every set or remove unused sets before saving this exercise.');
        for (const s of d.sets[index]) { const error=setError(s,d.definition.ex[index],true);check(!error,error); }
        const draft = {...d,completedExercises:[...new Set([...(d.completedExercises || []),index])],current:Math.min(index+1,d.sets.length-1)};
        // Keep the last set's rest (including Ready/Skipped) instead of starting it twice.
        const handled = state.timer?.sessionId === d.id && state.timer.exerciseIndex === index &&
          state.timer.exerciseId === d.definition.ex[index].id;
        const timer = handled || exerciseStatus(d,index) === 'Completed' ? state.timer : startTimer({...state,draft},index,null,now,'exercise');
        return saveDraft(storage,state,draft,timer);
      } catch(error) { return {ok:false,state,error:error.message,validation:true}; }
    }
    function navigateExercise(storage, state, index) {
      if (!state.draft || !Number.isInteger(index) || !state.draft.definition.ex[index]) return {ok:false,state,error:'Exercise unavailable.',validation:true};
      return saveDraft(storage,state,{...state.draft,current:index});
    }
    function skipExercise(storage, state, index, reason = 'Skipped', undo = false) {
      const d=state.draft;
      if (!d || !Number.isInteger(index) || !d.definition.ex[index]) return {ok:false,state,error:'Exercise unavailable.',validation:true};
      const skipped=d.skipped.filter(s=>s.exercise!==index);
      if (!undo) skipped.push({exercise:index,reason:typeof reason==='string' && reason.trim() ? reason : 'Skipped'});
      return saveDraft(storage,state,{...d,skipped,completedExercises:(d.completedExercises || []).filter(i=>i!==index),current:undo ? index : Math.min(index+1,d.sets.length-1)});
    }
    function summary(workout, now = Date.now()) {
      const result={minutes:workout.minutes ?? Math.max(1,Math.round(((workout.time || now)-(workout.start || now))/60000)),completedExercises:0,skippedExercises:0,totalExercises:workout.sets.length,sets:0,totalSets:workout.sets.flat().length,repetitions:0,seconds:0,volume:0,muscles:[]};
      workout.definition.ex.forEach((ex,i)=>{
        const status=exerciseStatus(workout,i);
        if(status==='Completed')result.completedExercises++;
        if(status==='Skipped')result.skippedExercises++;
        for(const s of workout.sets[i] || []) {
          if(!s.done || setError(s,ex,true))continue;
          result.sets++;
          if(ex.mode==='timed')result.seconds+=Number(s.reps);
          else {result.repetitions+=Number(s.reps);result.volume+=Number(s.kg || 0)*Number(s.reps);}
          if(ex.muscle!=='Unknown'&&!result.muscles.includes(ex.muscle))result.muscles.push(ex.muscle);
        }
      });
      return result;
    }
    function finishWorkout(storage, state, {allowPartial=false,now=Date.now()} = {}) {
      if(!state.draft)return {ok:true,state};
      const stats=summary(state.draft,now);
      if(!stats.sets)return {ok:false,state,error:'Complete at least one valid set before finishing.',validation:true};
      if(stats.completedExercises<stats.totalExercises&&!allowPartial)return {ok:false,state,needsConfirmation:true,error:'Some exercises are unfinished or skipped. Save a partial workout?'};
      return finish(storage,state,now);
    }
    function last(state, id) {
      for (const s of state.sessions) {
        const i = s.definition?.ex.findIndex(e => equivalentId(e.id) === equivalentId(id));
        const sets = i >= 0 ? s.sets[i]?.filter(x => x.done && !setError(x,s.definition.ex[i],true)) : null;
        if (sets?.length) return sets;
      }
      return [];
    }
    function recoveryTimes(state) {
      const times = Object.create(null);
      for (const s of state.sessions) {
        if (!Number.isFinite(s.time) || s.time <= 0) continue;
        s.definition?.ex.forEach((e, i) => {
          if (!e.muscle || e.muscle === 'Unknown' || !s.sets[i]?.some(x => x.done && !setError(x,e,true))) return;
          times[e.muscle] = Math.max(times[e.muscle] || 0, s.time);
        });
      }
      return times;
    }
    function finish(storage, state, now = Date.now()) {
      if (!state.draft) return {ok:true, state};
      const d = state.draft, completed = d.sets.flat().filter(s => s.done);
      if (!completed.length || d.sets.some((sets,i)=>sets.some(s=>s.done&&setError(s,d.definition.ex[i],true)))) return {ok:false, state, error:'Complete at least one set with valid repetitions and weight.',validation:true};
      const stats=summary(d,now);
      const record = {...clone(d), definition:snapshot(d.definition), date:localDate(new Date(now)), time:now, minutes:stats.minutes, volume:stats.volume, partial:stats.completedExercises<stats.totalExercises};
      const candidate = {...state, sessions:[record, ...state.sessions.filter(s => s.id !== d.id)], draft:null, timer:null};
      candidate.training = creditWorkout(normalizeTraining(state.training,state.sessions),record);
      const result = persist(storage, candidate);
      return {...result, state:result.ok ? candidate : state};
    }
    function restore(storage, current, input) {
      let candidate;
      try { candidate = normalize(typeof input === 'string' ? JSON.parse(input) : input); }
      catch (error) { return {ok:false, state:current, error:'Invalid FitTrack backup: ' + error.message}; }
      const result = persist(storage, candidate);
      return {...result, state:result.ok ? candidate : current};
    }
    function deleteTemplate(storage, state, name) {
      const templates = {...state.templates};
      delete templates[name];
      const candidate = {...state, templates}, result = persist(storage, candidate);
      return {...result, state:result.ok ? candidate : state};
    }
    // Timer values are milliseconds, except user-facing duration choices (seconds).
    // Only a single top-level timer exists; history never inherits live timer state.
    function restSeconds(value) { integer(value,'rest duration',1); check(value <= 86400,'Rest cannot exceed 24 hours.'); return value; }
    function exerciseType(e) {
      if (['compound','isolation','core'].includes(e.type)) return e.type;
      if (/core/i.test(e.muscle) || /plank|crunch|dead bug/i.test(e.name)) return 'core';
      return /press|squat|deadlift|lunge|pulldown|row|push.up|pull.up/i.test(e.name) ? 'compound' : 'isolation';
    }
    function restDuration(state, index) {
      const type=exerciseType(state.draft.definition.ex[index]);
      return state.settings.restByType?.[type] ?? {compound:120,isolation:90,core:60}[type];
    }
    function remaining(timer, now = Date.now()) {
      if (!timer) return 0;
      return Math.max(0,timer.status === 'paused' ? timer.pausedRemaining : timer.status === 'running' ? timer.deadline-now : 0);
    }
    function formatTimer(milliseconds) {
      const seconds=Math.max(0,Math.ceil(milliseconds/1000));
      return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
    }
    function upcoming(draft, index) {
      // Ready can return to an unfinished exercise, but cannot complete or skip it.
      let target=index;
      if (exerciseStatus(draft,index)!=='Pending') {
        const order=draft.definition.ex.map((_,i)=>i);
        target=[...order.slice(index+1),...order.slice(0,index)].find(i=>exerciseStatus(draft,i)==='Pending');
      }
      if (target === undefined) return {kind:'finish',exerciseIndex:index,setIndex:null};
      const setIndex=draft.sets[target].findIndex(s=>!s.done);
      return {kind:setIndex<0?'completeExercise':'set',exerciseIndex:target,setIndex:setIndex<0?null:setIndex};
    }
    function normalizeTimer(raw, draft) {
      if (raw == null || !draft) return null;
      check(object(raw),'Invalid timer');
      // A stale timer must never prevent recovery of an otherwise valid workout.
      if (raw.sessionId !== draft.id || draft.definition.ex[raw.exerciseIndex]?.id !== raw.exerciseId || draft.skipped.some(s=>s.exercise===raw.exerciseIndex)) return null;
      if (raw.setIndex != null && !draft.sets[raw.exerciseIndex]?.[raw.setIndex]?.done) return null;
      text(raw.id,'timer ID');integer(raw.exerciseIndex,'timer exercise');
      if(raw.setIndex != null)integer(raw.setIndex,'timer set');
      check(['running','paused','expired','ready','skipped'].includes(raw.status),'Invalid timer status');
      number(raw.startedAt,'timer start');number(raw.deadline,'timer deadline');
      number(raw.duration,'timer duration',1);check(raw.duration<=86400000,'Invalid timer duration');
      number(raw.pausedRemaining ?? 0,'paused duration');check((raw.pausedRemaining ?? 0)<=86400000,'Invalid paused duration');
      check(raw.alerted === undefined || typeof raw.alerted==='boolean','Invalid timer alert');
      return {...raw,setIndex:raw.setIndex ?? null,pausedRemaining:raw.pausedRemaining ?? 0,alerted:raw.alerted ?? false,upcoming:upcoming(draft,raw.exerciseIndex)};
    }
    function startTimer(state, index, setIndex = null, now = Date.now(), trigger = 'manual', seconds = restDuration(state,index)) {
      editable(state.draft,index);restSeconds(seconds);
      if(setIndex !== null)check(state.draft.sets[index]?.[setIndex]?.done,'Complete the set before resting.');
      return {id:uid(),sessionId:state.draft.id,exerciseId:state.draft.definition.ex[index].id,exerciseIndex:index,setIndex,
        status:'running',trigger,startedAt:now,deadline:now+seconds*1000,pausedRemaining:0,duration:seconds*1000,alerted:false,
        upcoming:upcoming(state.draft,index)};
    }
    function saveSet(storage, state, index, setIndex, field, value, now = Date.now()) {
      let draft;
      try {
        draft=updateSet(state.draft,index,setIndex,field,value);
        const candidate={...state,draft};
        const timer=field==='done' && value ? startTimer(candidate,index,setIndex,now,'set') : normalizeTimer(state.timer,draft);
        const result=saveDraft(storage,state,draft,timer);
        // The UI can keep unsaved inputs in memory, without starting an unsaved timer.
        return {...result,unsavedDraft:result.ok?undefined:draft};
      } catch(error) { return {ok:false,state,error:error.message,validation:true}; }
    }
    function timerAction(storage, state, action, options = {}, now = Date.now()) {
      try {
        let timer=normalizeTimer(state.timer,state.draft), draft=state.draft;
        if(action==='start')timer=startTimer(state,options.index ?? draft.current,null,now);
        else {
          check(timer,'No active rest timer.');timer={...timer};
          const left=remaining(timer,now);
          switch(action) {
            case 'pause': check(timer.status==='running' && left>0,'Timer is not running.');timer.status='paused';timer.pausedRemaining=left;break;
            case 'resume': check(timer.status==='paused','Timer is not paused.');timer.status='running';timer.deadline=now+left;timer.pausedRemaining=0;break;
            case 'add':
            case 'duration': {
              check(['running','paused','expired'].includes(timer.status),'Start a new rest first.');
              const seconds=restSeconds(options.seconds), duration=action==='add'?left+seconds*1000:seconds*1000;
              check(duration<=86400000,'Rest cannot exceed 24 hours.');
              timer.duration=action==='add'?Math.max(timer.duration,duration):duration;
              if(timer.status==='paused')timer.pausedRemaining=duration;
              else {timer.status='running';timer.deadline=now+duration;}
              timer.alerted=false;break;
            }
            case 'expire':
              check((timer.status==='running' && left===0) || timer.status==='expired','Timer has not expired.');
              timer.status='expired';timer.pausedRemaining=0;timer.alerted=true;break;
            case 'ready':
            case 'skip':
              timer.status=action==='ready'?'ready':'skipped';timer.pausedRemaining=0;
              draft={...draft,current:timer.upcoming.exerciseIndex};break;
            default: throw new Error('Unknown timer action.');
          }
        }
        return saveDraft(storage,state,draft,timer);
      } catch(error) { return {ok:false,state,error:error.message,validation:true}; }
    }
    // One registered movement can have different set prescriptions across programs.
    // Reuse the original IDs; aliases are resolved at lookup, never by rewriting history.
    const aliases = {
      'flat barbell bench press':'Flat bench press', 'flat bench press':'Flat bench press',
      'dumbbell lateral raise':'Lateral raise', 'dumbbell biceps curl':'Biceps curl',
      'single-arm dumbbell row':'Single-arm dumbbell row'
    };
    function canonicalExerciseName(name) { return own(aliases,canonicalName(name))?aliases[canonicalName(name)]:name.replace(/ \((?:per leg|seconds|seconds per side)\)$/,''); }
    function equivalentId(id) {
      if(typeof id!=='string'||!id.startsWith('exercise-'))return id;
      try{return exerciseId(canonicalExerciseName(decodeURIComponent(id.slice(9))))}catch{return id}
    }
    const registry = Object.create(null);
    function register(name,muscle,equipment,type,secondary=[],unilateral=false) {
      name=canonicalExerciseName(name);
      const id=exerciseId(name),mode=type==='core'&&/plank/i.test(name)?'timed':equipment==='Bodyweight'?'bodyweight':'weighted';
      if(!own(registry,id))registry[id]=exercise({id,name,muscle,primaryMuscles:[muscle],secondaryMuscles:secondary,equipment,type,
        rest:{compound:120,isolation:90,core:60}[type],mode,sets:3,min:mode==='timed'?30:type==='isolation'?12:8,max:mode==='timed'?45:type==='isolation'?15:12,
        weightBasis:mode==='timed'||mode==='bodyweight'?'bodyweight':equipment==='Dumbbells'?'per-dumbbell':'total',
        repsBasis:mode==='timed'?'seconds':unilateral?'per-side':'total',unilateral});
      return id;
    }
    // The existing A-E tuple catalog remains byte-for-byte independent of this registry.
    for(const p of Object.values(catalog))for(const tuple of p.ex){
      const e=fromTuple(tuple);register(e.name,e.muscle,e.equipment,exerciseType(e),[],/lunge/i.test(e.name));
    }
    const additions=[
      ['Flat bench press','Chest','Barbell','compound',['Shoulders','Arms']],
      ['Incline dumbbell press','Chest','Dumbbells','compound',['Shoulders','Arms']],
      ['Pec deck','Chest','Machine','isolation',[]],
      ['High-to-Low Cable Fly','Chest','Cable','isolation',[]],
      ['Lat pulldown','Back','Cable','compound',['Arms']],
      ['Seated cable row','Back','Cable','compound',['Arms']],
      ['Single-arm dumbbell row','Back','Dumbbells','compound',['Arms'],true],
      ['Straight-Arm Pulldown','Back','Cable','isolation',[]],
      ['Leg press','Legs','Machine','compound',[]],
      ['Romanian deadlift','Legs','Barbell','compound',['Back']],
      ['Leg extension','Legs','Machine','isolation',[]],
      ['Seated leg curl','Legs','Machine','isolation',[]],
      ['Standing calf raise','Legs','Machine','isolation',[]],
      ['Dumbbell shoulder press','Shoulders','Dumbbells','compound',['Arms']],
      ['Lateral raise','Shoulders','Dumbbells','isolation',[]],
      ['Reverse pec deck','Shoulders','Machine','isolation',['Back']],
      ['Cable Face Pull','Shoulders','Cable','isolation',['Back']],
      ['Plank','Core','Bodyweight','core',[]],
      ['Cable crunch','Core','Cable','core',[]],
      ['EZ-Bar Biceps Curl','Arms','EZ-Bar','isolation',[]],
      ['Incline Dumbbell Curl','Arms','Dumbbells','isolation',[]],
      ['Hammer Curl','Arms','Dumbbells','isolation',[]],
      ['Rope triceps pushdown','Arms','Cable','isolation',[]],
      ['Overhead Cable Triceps Extension','Arms','Cable','isolation',[]],
      ['Chest-supported row','Back','Dumbbells','compound',['Arms']],
      ['Biceps curl','Arms','Dumbbells','isolation',[]]
    ];
    for(const args of additions){
      const id=register(...args);
      // Add metadata omitted by legacy tuples; never change the legacy definition.
      registry[id]={...registry[id],secondaryMuscles:args[4],type:args[3],rest:{compound:120,isolation:90,core:60}[args[3]]};
    }
    freeze(registry);
    function prescription(name,sets,min,max) {
      const e=registry[exerciseId(canonicalExerciseName(name))];check(e,'Unregistered exercise '+name);
      return {...e,sets,min,max};
    }
    const rows=items=>items.map(a=>prescription(...a));
    const chest=rows([['Flat bench press',3,8,10],['Incline dumbbell press',3,8,12],['Pec deck',3,12,15],['High-to-Low Cable Fly',3,12,15]]);
    const back=rows([['Lat pulldown',3,8,12],['Seated cable row',3,10,12],['Single-arm dumbbell row',3,10,12],['Straight-Arm Pulldown',3,12,15]]);
    const legs=rows([['Leg press',3,10,12],['Romanian deadlift',3,8,12],['Leg extension',3,12,15],['Seated leg curl',3,10,15],['Standing calf raise',3,12,20]]);
    const shoulders=rows([['Dumbbell shoulder press',3,8,12],['Lateral raise',3,12,15],['Reverse pec deck',3,12,15],['Cable Face Pull',3,12,15],['Plank',3,30,45],['Cable crunch',3,12,15]]);
    const arms=rows([['EZ-Bar Biceps Curl',3,8,12],['Incline Dumbbell Curl',3,10,12],['Hammer Curl',3,12,15],['Rope triceps pushdown',3,10,12],['Overhead Cable Triceps Extension',3,10,15]]);
    function program(id,name,frequency,days,notes='') {
      const sessions=days.map(([key,title,ex])=>({id:key,name:title,groups:[...new Set(ex.map(e=>e.muscle))],definition:snapshot({id:'program:'+id+':'+key,name:title,ex})}));
      return {id,name,frequency,notes,sessions,rotation:sessions.map(s=>s.id)};
    }
    const programCatalog=freeze({
      'bodybuilding-5':program('bodybuilding-5','Five-Day Bodybuilding Split','5 sessions per rotation',[
        ['chest','Chest',chest],['back','Back',back],['legs','Legs',legs],['shoulders-abs','Shoulders and Abs',shoulders],['arms','Biceps and Triceps',arms]
      ],'Suggested week: Mon Chest, Tue Back, Wed Legs, Thu Rest, Fri Shoulders and Abs, Sat Biceps and Triceps, Sun Rest. Days are flexible.'),
      'ppl-3':program('ppl-3','Three-Day Push/Pull/Legs','3 sessions per rotation',[
        ['push','Push',rows([['Flat bench press',3,8,10],['Incline dumbbell press',3,8,12],['Dumbbell shoulder press',3,8,12],['Lateral raise',3,12,15],['Rope triceps pushdown',3,10,15]])],
        ['pull','Pull',rows([['Lat pulldown',3,8,12],['Seated cable row',3,8,12],['Chest-supported row',3,10,12],['Reverse pec deck',3,12,15],['Biceps curl',3,10,12],['Hammer Curl',3,12,15]])],
        ['legs-core','Legs and Core',[...legs,prescription('Plank',3,30,45)]]
      ]),
      'combined-4':program('combined-4','Four-Day Combined Muscle Split','4 sessions per rotation',[
        ['chest-triceps','Chest and Triceps',rows([['Flat bench press',3,8,10],['Incline dumbbell press',3,8,12],['Pec deck',3,12,15],['Rope triceps pushdown',3,10,15],['Overhead Cable Triceps Extension',3,10,15]])],
        ['back-biceps','Back and Biceps',rows([['Lat pulldown',3,8,12],['Seated cable row',3,8,12],['Single-arm dumbbell row',3,10,12],['EZ-Bar Biceps Curl',3,10,12],['Hammer Curl',3,12,15]])],
        ['legs','Legs',legs],['shoulders-abs','Shoulders and Abs',shoulders]
      ]),
      'full-body':{id:'full-body',name:'Existing Flexible Full-Body A-E',frequency:'3-5 sessions per week',notes:'Rotate A, B, C with optional D/E. Optional days do not advance the A-C rotation.',rotation:['A','B','C'],
        sessions:Object.keys(catalog).map(id=>({id,name:'Workout '+id+' - '+catalog[id].name,groups:catalog[id].groups,definition:builtin(id)}))}
    });
    function programs(){return Object.values(programCatalog)}
    function exercises(){return Object.values(registry)}
    function progressDefault(){return {cycle:0,cursor:0,completed:[],creditedSessionIds:[]}}
    function initialTraining(selectedProgram='full-body') {
      return {selectedProgram,progress:Object.fromEntries(Object.keys(programCatalog).map(id=>[id,progressDefault()]))};
    }
    function creditWorkout(training,record) {
      const legacy=record.programId===undefined && ['A','B','C','D','E'].includes(record.plan);
      const id=legacy?'full-body':record.programId,key=legacy?record.plan:record.programSessionId,p=programCatalog[id];
      if(!p||!p.rotation?.includes(key))return training;
      const stats=summary(record);
      if((!legacy&&(record.partial||stats.completedExercises!==stats.totalExercises))||!stats.sets)return training;
      const prior=training.progress[id];
      if(prior.creditedSessionIds.includes(record.id))return training;
      let completed=[...new Set([...prior.completed,key])],cycle=prior.cycle;
      if(completed.length===p.rotation.length){completed=[];cycle++}
      const start=(p.rotation.indexOf(key)+1)%p.rotation.length;
      const cursor=Array.from({length:p.rotation.length},(_,i)=>(start+i)%p.rotation.length).find(i=>!completed.includes(p.rotation[i]))??0;
      return {...training,progress:{...training.progress,[id]:{cycle,cursor,completed,creditedSessionIds:[...prior.creditedSessionIds,record.id]}}};
    }
    function normalizeTraining(raw,sessions=[]) {
      if(raw==null){let t=initialTraining();for(const s of [...sessions].sort((a,b)=>a.time-b.time))t=creditWorkout(t,s);return t}
      check(object(raw)&&own(programCatalog,raw.selectedProgram),'Invalid selected training program');
      check(raw.progress===undefined||object(raw.progress),'Invalid program progress');
      let training=initialTraining(raw.selectedProgram);
      for(const record of [...sessions].sort((a,b)=>a.time-b.time))training=creditWorkout(training,record);
      for(const [id,p] of Object.entries(raw.progress||{})){
        check(own(programCatalog,id)&&object(p),'Invalid program rotation');
        const rotation=programCatalog[id].rotation;
        const cycle=integer(p.cycle??0,'rotation cycle'),cursor=integer(p.cursor??0,'rotation cursor');check(cursor<rotation.length,'Invalid rotation cursor');
        const completed=p.completed??[],credited=p.creditedSessionIds??[];
        check(Array.isArray(completed)&&completed.every(k=>rotation.includes(k))&&new Set(completed).size===completed.length&&completed.length<rotation.length,'Invalid completed program sessions');
        check(Array.isArray(credited)&&credited.every(k=>typeof k==='string'&&k.length)&&new Set(credited).size===credited.length,'Invalid program credits');
        training.progress[id]={cycle,cursor,completed:[...completed],creditedSessionIds:[...credited]};
      }
      return training;
    }
    function selectedProgram(state){return programCatalog[state.training?.selectedProgram||'full-body']}
    function selectProgram(storage,state,id) {
      if(!own(programCatalog,id))return {ok:false,state,error:'Training program unavailable.',validation:true};
      const training={...normalizeTraining(state.training,state.sessions),selectedProgram:id};
      const candidate={...state,training},result=persist(storage,candidate);
      return {...result,state:result.ok?candidate:state};
    }
    function programRecommendation(state,id=selectedProgram(state).id,now=Date.now()) {
      const p=programCatalog[id];check(p,'Training program unavailable');
      const progress=normalizeTraining(state.training,state.sessions).progress[id],times=recoveryTimes(state);
      const pending=p.rotation.filter(key=>!progress.completed.includes(key));
      const ordered=Array.from({length:p.rotation.length},(_,i)=>p.rotation[(progress.cursor+i)%p.rotation.length]).filter(key=>pending.includes(key));
      const candidates=ordered.map(key=>p.sessions.find(s=>s.id===key));
      const ready=session=>session.groups.every(g=>times[g]===undefined||now-times[g]>=48*3600000);
      const session=candidates.find(ready)||candidates[0];
      return {program:p,session,progress,ready:ready(session),reordered:session.id!==candidates[0].id,
        reason:ready(session)?session.id!==candidates[0].id?'A less recently trained session is suggested. Unfinished days remain in this rotation.':'Next incomplete session in your rotation.':'These muscles were trained within 48 hours. Consider rest; manual selection remains available.'};
    }
    function createProgramDraft(state,id,key,options={}) {
      check(!state.draft,'Finish or discard the active workout before starting another session.');
      const p=programCatalog[id],session=p?.sessions.find(s=>s.id===key);check(session,'Program session unavailable');
      const code=id==='full-body'?key:'program:'+id+':'+key;
      return {...createDraft(code,session.definition,{...options,last:options.last||((exerciseId)=>last(state,exerciseId))}),programId:id,programSessionId:key};
    }
    function beginProgram(storage,state,id,key,options={}) {
      try{const draft=createProgramDraft(state,id,key,options),candidate={...state,draft,timer:null},result=persist(storage,candidate);return {...result,state:result.ok?candidate:state}}
      catch(error){return {ok:false,state,error:error.message,validation:true}}
    }
    function measurementNote(e) {
      const known=registry[equivalentId(e.id)],meta=e.weightBasis?e:known||e;
      const basis=meta.weightBasis||(e.mode==='bodyweight'||e.mode==='timed'?'bodyweight':e.equipment==='Dumbbells'?'per-dumbbell':'total');
      const load=basis==='per-dumbbell'?'Weight: kg per dumbbell.':basis==='bodyweight'?'Weight: blank or 0 for bodyweight.':'Weight: kg total load (including the bar for barbells).';
      return load+' '+(meta.repsBasis==='per-side'?'Repetitions: per side; perform both sides, then mark this set complete.':e.mode==='timed'?'Count: seconds.':'Repetitions: one count per complete repetition.')+' Volume uses entered kg x count once; no automatic doubling for two dumbbells or two sides. Timed holds add no lifting volume.';
    }
    // A planning range, independent of recorded elapsed duration and volume.
    // Includes 8 minutes warm-up, one minute per exercise transition, effective rest
    // after each set except the final set, and 30-60 seconds per repetition-based set.
    function workoutEstimate(workout, settings = {}) {
      const definition=workout.definition||workout;
      let sets=0,low=8*60+Math.max(0,definition.ex.length-1)*60,high=low,rest=0,lastRest=0;
      definition.ex.forEach((e,i)=>{
        const count=workout.sets?.[i]?.length??e.sets,seconds=restDuration({settings,draft:{definition}},i);
        sets+=count;
        if(e.mode==='timed'){low+=count*e.min;high+=count*e.max}
        else {const sides=e.unilateral?2:1;low+=count*30*sides;high+=count*60*sides}
        rest+=count*seconds;if(count)lastRest=seconds;
      });
      rest=Math.max(0,rest-lastRest);
      return {sets,minMinutes:Math.max(5,Math.floor((low+rest)/300)*5),maxMinutes:Math.max(5,Math.ceil((high+rest)/300)*5)};
    }
    // Original concise guidance, separate from immutable saved workout definitions.
    // No third-party media is approved yet; do not infer media permission from a code license.
    const guidanceRows = [
      ['Flat bench press','Chest','Triceps, front shoulders','Lie on a flat bench with eyes under the bar, feet planted and shoulder blades supported. Use a closed grip just wider than shoulders.','Unrack with control; lower the bar to a comfortable point on the lower chest, then press up without lifting your hips.','Inhale while lowering; exhale through the press while keeping the trunk braced.','Bouncing the bar, flaring elbows widely, lifting hips or folding wrists back.','Set rack safeties or use a competent spotter; do not attempt a rep you cannot control.',['Machine chest press','Incline dumbbell press']],
      ['Lat pulldown','Lats','Biceps, upper back','Adjust the thigh pad snugly; grip the overhead bar with hands a little wider than shoulders and sit tall.','Draw elbows down to bring the bar toward the upper chest; return overhead smoothly without leaning far back.','Exhale on the pull; inhale as the bar rises.','Pulling behind the neck, swinging the torso or jerking the bar.','Keep the bar in front of the head and use a pain-free shoulder range.',['Seated cable row','Chest-supported row']],
      ['Leg press','Quadriceps, glutes','Hamstrings','Adjust the machine so your back and pelvis stay supported; place feet securely on the platform about hip-to-shoulder width.','Release the safety as instructed; bend knees within your supported range, then press away while keeping knees aligned with toes.','Inhale during the descent; exhale as you press.','Letting the pelvis curl off the pad, knees collapsing inward or snapping knees straight.','Know how to use the machine safety stops; do not lower beyond the point where your pelvis remains supported.',['Hack squat','Leg extension']],
      ['Dumbbell shoulder press','Shoulders','Triceps','Sit on a supported upright bench with feet planted; hold dumbbells beside your shoulders with forearms near vertical.','Press upward in a comfortable arc, then lower to your starting range without arching the lower back.','Exhale as you press; inhale as you lower.','Overarching, shrugging through a painful range or bouncing the weights.','Use a load you can bring into and out of position safely; do not force overhead range.',['Machine chest press','Lateral raise']],
      ['Leg curl','Hamstrings','Calves','Follow the machine placard: align knees with its pivot and place the ankle pad above the heels. Support the torso in the designed position.','Flex the knees to curl the pad toward you; lower slowly while keeping hips supported.','Exhale as you curl; inhale as you extend.','Lifting hips, using momentum or placing the pad on the heels.','This legacy name does not identify seated versus lying equipment. Confirm the machine setup with gym staff.',['Seated leg curl','Romanian deadlift']],
      ['Triceps pushdown','Triceps','Forearms','Attach a straight bar to a high cable; stand balanced with elbows near the ribs and wrists neutral.','Extend the elbows to lower the bar; return until the forearms rise without letting the upper arms swing.','Exhale while extending; inhale on return.','Rocking bodyweight onto the bar, moving shoulders or bending wrists.','Start light, secure the cable attachment and avoid slamming the weight stack.',['Rope triceps pushdown','Overhead Cable Triceps Extension']],
      ['Hack squat','Quadriceps, glutes','Hamstrings','Set the machine pads against your shoulders and back; place feet securely on the platform and locate the safety handles.','Release the stops; lower under control with knees following toes, then drive the platform away without bouncing.','Inhale as you descend; exhale through the ascent.','Lifting heels, knees caving in or forcing depth by rounding the pelvis.','Learn the specific machine release and stops before loading; keep your back supported.',['Leg press','Reverse lunge']],
      ['Seated cable row','Lats, upper back','Biceps, rear shoulders','Sit at a low cable with feet braced, knees soft and spine comfortably tall; grasp the row handle.','Pull the handle toward the lower ribs by driving elbows back; return with control without rounding or rocking.','Exhale on the row; inhale as the arms lengthen.','Jerking with the lower back, shrugging or yanking shoulders far behind the trunk.','Keep a stable trunk and stop the reach before the spine rounds.',['Chest-supported row','Single-arm dumbbell row']],
      ['Incline dumbbell press','Upper chest','Triceps, front shoulders','Set a modest bench incline, plant feet and bring the dumbbells beside the upper chest with wrists stacked.','Press up over the chest; lower smoothly with elbows comfortably below the hands rather than flared wide.','Exhale while pressing; inhale while lowering.','Using a near-vertical bench, bouncing at the bottom or colliding the dumbbells.','Choose a load you can position safely; get assistance with heavy setup rather than throwing weights.',['Flat bench press','Machine chest press']],
      ['Romanian deadlift','Hamstrings, glutes','Spinal erectors, upper back','Stand hip-width with the bar close to the thighs, knees softly bent and trunk braced.','Push hips backward as the bar travels close to the legs; stop at hamstring tension while keeping a stable spine, then stand tall.','Inhale and brace before lowering; exhale as you return to standing.','Rounding the back, squatting the bar down, reaching for the floor or leaning backward at the top.','Depth depends on your hip range; lower only while maintaining control and spinal position.',['Seated leg curl','Leg curl']],
      ['Lateral raise','Side shoulders','Upper traps','Stand balanced with a dumbbell beside each thigh, soft elbows and neutral wrists.','Raise the arms out to the sides to a comfortable height around shoulder level; lower without swinging.','Exhale as you raise; inhale as you lower.','Shrugging, throwing the weights or turning thumbs sharply downward.','Use light weights and a shoulder-friendly arm path; stop before pain.',['Cable lateral raise','Dumbbell shoulder press']],
      ['Biceps curl','Biceps','Forearms','Stand tall with dumbbells beside your hips, palms forward and elbows near your sides.','Curl without moving the upper arms forward; lower to a comfortable straight-arm position.','Exhale as you curl; inhale as you lower.','Swinging the trunk, curling wrists or shifting elbows to lift a heavier load.','Keep wrists neutral and use a controlled elbow range without locking forcefully.',['EZ-Bar Biceps Curl','Hammer Curl']],
      ['Chest-supported row','Upper back, lats','Biceps, rear shoulders','Lie chest-down on an incline bench with feet stable and dumbbells hanging below the shoulders.','Pull elbows back toward the ribs while keeping the chest supported; lower the weights slowly.','Exhale on the row; inhale on the lowering phase.','Lifting the chest off the pad, shrugging or thrusting the head forward.','Set the bench angle and weight path so the dumbbells clear the frame and floor.',['Seated cable row','Single-arm dumbbell row']],
      ['Machine chest press','Chest','Triceps, front shoulders','Adjust the seat so handles align near mid-chest; keep the back supported and feet flat.','Press the handles forward without shrugging; return to a comfortable chest stretch under control.','Exhale as you press; inhale as the handles return.','Overreaching shoulders, lifting the back or letting the stack crash.','Adjust the starting range and seat before loading; do not force a deep shoulder stretch.',['Flat bench press','Incline dumbbell press']],
      ['Reverse lunge','Quadriceps, glutes','Hamstrings, core','Stand tall with dumbbells at your sides and space behind you; start without weights if balance is uncertain.','Step one foot back and lower both knees within control; push through the front foot to return. Complete the prescribed reps per side.','Inhale while stepping down; exhale while returning.','Stepping onto a tightrope line, front knee collapsing inward or pushing off a bouncing rear knee.','Keep a stable hip-width base; use support or reduce depth if balance limits control.',['Leg press','Hack squat']],
      ['Seated leg curl','Hamstrings','Calves','Set the seat and thigh restraint so knees align with the pivot and the lower pad rests above the heels.','Curl the lower legs down and back while thighs stay secured; extend slowly to the starting range.','Exhale as you curl; inhale as you return.','Lifting the hips, loosening the thigh restraint or jerking the stack.','Secure both pads and avoid an uncomfortable forced knee extension.',['Leg curl','Romanian deadlift']],
      ['Cable lateral raise','Side shoulders','Upper traps','Stand side-on to a low pulley with a single handle in the far hand, elbow softly bent and torso stable.','Raise the arm away from the body to a comfortable shoulder-height range, then return slowly. Train both sides.','Exhale during the raise; inhale while returning.','Leaning to launch the handle, shrugging or bending the elbow into a row.','Keep the cable path clear of your feet and use a light controllable load.',['Lateral raise','Dumbbell shoulder press']],
      ['Plank','Abdominals','Glutes, shoulder stabilizers','Place forearms under shoulders and extend the legs, balancing on forearms and toes with head in line with the trunk.','Brace gently and hold a straight supported body line for the prescribed seconds; end the hold when alignment fails.','Breathe continuously with small controlled breaths; do not hold your breath for the entire hold.','Sagging the lower back, lifting hips high or craning the neck.','Use a shorter hold or knees-down version if you cannot maintain alignment; stop for back or shoulder pain.',['Side plank','Cable crunch']],
      ['Pec deck','Chest','Front shoulders','Adjust the seat so elbows or handles line up with the chest; keep your back against the pad with elbows softly bent.','Bring the machine arms together in front of the chest; return slowly without forcing the shoulders backward.','Exhale as you bring the arms together; inhale on return.','Shrugging, overextending behind the torso or moving the elbows aggressively.','Use the machine adjustment to limit the stretch to a comfortable shoulder range.',['High-to-Low Cable Fly','Machine chest press']],
      ['Reverse pec deck','Rear shoulders','Upper back','Face the pad of the reverse-fly machine; adjust handles near shoulder height and support the chest.','Open the arms out to the sides with a slight elbow bend, then bring the handles back slowly.','Exhale as you open; inhale as you return.','Arching off the pad, shrugging or turning the motion into a heavy row.','Set the machine in its reverse-fly configuration and avoid forcing the arms far behind you.',['Cable Face Pull','Chest-supported row']],
      ['Rope triceps pushdown','Triceps','Forearms','Attach a rope to a high pulley; stand balanced with elbows beside the ribs and hands holding the rope ends.','Extend the elbows, separating rope ends slightly near the thighs; return without moving the upper arms.','Exhale while extending; inhale on the return.','Leaning heavily on the rope, flaring elbows or rolling shoulders forward.','Secure the rope attachment and avoid snapping the elbows or slamming the stack.',['Triceps pushdown','Overhead Cable Triceps Extension']],
      ['Leg extension','Quadriceps','None specified','Adjust the seat so knees align with the pivot, back supported and shin pad just above the ankles.','Extend the knees smoothly to a comfortable range, pause briefly, then lower under control.','Exhale as you extend; inhale as you lower.','Kicking the pad, lifting hips or using momentum from the trunk.','Use a comfortable load and range; stop for knee pain rather than forcing lockout.',['Leg press','Hack squat']],
      ['Standing calf raise','Calves','Foot stabilizers','Stand on the machine platform with the balls of the feet supported and heels able to lower; set the pads and hold the handles.','Raise heels smoothly, then lower to a comfortable stretch while keeping knees soft and torso stable.','Exhale as you rise; inhale as you lower.','Bouncing through the bottom, rolling ankles outward or bending knees to drive the load.','Keep secure foot contact and know how to re-engage machine stops before dismounting.',[],'Try an unloaded calf raise while holding a stable support; ask a trainer about a seated calf machine if available.'],
      ['Cable crunch','Abdominals','Hip stabilizers','Kneel facing a high cable with rope ends near the sides of the head; brace and keep hips relatively still.','Flex the trunk to bring ribs toward the pelvis without pulling with the arms; return slowly without overextending.','Exhale as you crunch; inhale on return.','Hinging only at the hips, pulling on the neck or dragging the rope down with the arms.','Start light and keep the rope clear of the neck; use a pain-free spinal range.',['Plank','Side plank']],
      ['Side plank','Obliques','Glutes, shoulder stabilizers','Lie on one side with the supporting elbow under the shoulder and legs extended, or knees bent for a shorter lever.','Lift the hips into a straight body line and hold; lower with control and repeat on the other side.','Breathe steadily throughout each hold.','Letting hips sag, twisting the chest toward the floor or loading the neck.','Use the knees-down option for balance or shoulder control; stop for shoulder pain.',['Plank','Cable crunch']],
      ['High-to-Low Cable Fly','Chest','Front shoulders','Set both pulleys above shoulder height; hold single handles and step into a stable staggered stance with soft elbows.','Sweep hands downward and inward toward the lower chest/upper abdomen; return along the same arc slowly.','Exhale as the handles meet; inhale as the arms open.','Straightening and bending elbows like a press, overstretching or leaning to move the stack.','Use a light load, secure both attachments and avoid forcing the shoulder behind the torso.',['Pec deck','Machine chest press']],
      ['Single-arm dumbbell row','Lats, upper back','Biceps, core','Support one hand and knee on a stable flat bench, with the other foot planted and a dumbbell hanging under the free shoulder.','Row toward the hip without twisting the trunk; lower slowly. Perform the target repetitions on each side before checking the set.','Exhale on the row; inhale as you lower.','Rotating the torso, shrugging or jerking the weight with the lower back.','Keep the bench stable, trunk supported and wrist neutral; choose a load you can lower smoothly.',['Chest-supported row','Seated cable row']],
      ['Straight-Arm Pulldown','Lats','Triceps, core','Face a high pulley with a straight bar, step back slightly and hinge a little at the hips; keep elbows softly bent.','Sweep the bar toward the thighs by moving at the shoulders; return overhead within a comfortable range without bending into a triceps press.','Exhale as you pull down; inhale as the bar rises.','Changing elbow angle markedly, arching the lower back or using a heavy body swing.','Use a light load and avoid forcing the overhead stretch.',['Lat pulldown','Seated cable row']],
      ['Cable Face Pull','Rear shoulders, upper back','Shoulder external rotators','Set a rope pulley around face height; stand balanced holding both rope ends with arms extended.','Pull toward the face while separating the hands and drawing elbows outward; return slowly with the torso still.','Exhale as you pull; inhale on return.','Leaning backward for momentum, shrugging or forcing the wrists behind the shoulders.','Start light and use a comfortable shoulder rotation; keep the rope clear of the eyes.',['Reverse pec deck','Chest-supported row']],
      ['EZ-Bar Biceps Curl','Biceps','Forearms','Stand tall holding the angled grips of an EZ-bar with a comfortable underhand grip and elbows near the sides.','Curl the bar by bending the elbows; lower slowly without swinging the torso or rolling wrists.','Exhale while curling; inhale while lowering.','Thrusting hips, lifting elbows forward or bending wrists back.','Use the grip angle that feels comfortable for wrists and elbows; do not force a straight-arm lockout.',['Biceps curl','Hammer Curl']],
      ['Incline Dumbbell Curl','Biceps','Forearms','Sit back on an incline bench with shoulders supported and dumbbells hanging beside the body, palms forward.','Curl without swinging the upper arms forward; lower only through a comfortable elbow and shoulder range.','Exhale while curling; inhale while lowering.','Lifting shoulders off the bench, swinging elbows or forcing a deep shoulder stretch.','Use a modest incline and lighter weights than a standing curl if needed; stop for front-shoulder pain.',['Biceps curl','Hammer Curl']],
      ['Hammer Curl','Biceps, brachialis','Forearms','Stand tall with dumbbells at the sides, palms facing inward and elbows close to the torso.','Curl with a neutral grip; lower under control without rotating the wrists or swinging the trunk.','Exhale during the curl; inhale during the lowering phase.','Swinging, bending wrists or pushing the elbows far forward.','Choose a load that allows a controlled lowering phase without elbow discomfort.',['Biceps curl','EZ-Bar Biceps Curl']],
      ['Overhead Cable Triceps Extension','Triceps','Shoulder stabilizers','Attach a rope to a high cable, face away and step into a stable split stance; bring hands above/behind the head with elbows comfortably bent.','Extend elbows forward/up along their comfortable line while keeping upper arms steady; return with control.','Exhale while extending; inhale while bending the elbows.','Arching the back, flaring elbows abruptly or moving the shoulders to drive the load.','Use a light load and a comfortable overhead position; if setup strains the shoulders, use a pushdown instead.',['Rope triceps pushdown','Triceps pushdown']]
    ];
    const mediaCatalog=Object.fromEntries(Object.entries({"Flat bench press": {"exercise": "Flat bench press", "path": "assets/exercises/bench-press.mp4", "source": "https://wger.de/media/exercise-video/73/636fc5a2-b156-4de7-9c1a-6f9ff8a74ccb.MP4", "metadata": "https://wger.de/api/v2/video/83/", "creator": "Goulart", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/", "bytes": 602310, "sha256": "435b5e31a4d338ab7928d7481d78702a1d0acfadc6130e25e5ecca4c0257f49a", "duration": "8.94", "width": 640, "height": 352, "changes": "None; byte-for-byte original", "verification": "Chromium decoded; movement/equipment reviewed at sampled frames; trainer review pending", "date": "2026-12-04", "kind": "video", "status": "verified", "offline": true}, "Dumbbell shoulder press": {"exercise": "Dumbbell shoulder press", "path": "assets/exercises/dumbbell-shoulder-press.mp4", "source": "https://wger.de/media/exercise-video/567/f8d771f9-492f-4743-a45d-747a3ef735ae.mp4", "metadata": "https://wger.de/api/v2/video/114/", "creator": "Goulart", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/", "bytes": 4050484, "sha256": "7d2b32e5e503464a39334ba4ab3a46cad2dc534499fdfecde36960ed65c5ca20", "duration": "6.47", "width": 1920, "height": 1080, "changes": "None; byte-for-byte original", "verification": "Chromium decoded; movement/equipment reviewed at sampled frames; trainer review pending", "date": "2026-12-04", "kind": "video", "status": "verified", "offline": true}}).map(([name,value])=>[exerciseId(canonicalExerciseName(name)),value]));
    const externalCatalog=Object.fromEntries(Object.entries({"Incline dumbbell press": {"url": "https://www.muscleandstrength.com/exercises/incline-dumbbell-bench-press.html", "publisher": "Muscle & Strength", "title": "Incline Dumbbell Bench Press video guide"}, "Leg extension": {"url": "https://www.muscleandstrength.com/exercises/leg-extension.html", "publisher": "Muscle & Strength", "title": "Leg Extension video guide"}, "Plank": {"url": "https://www.youtube.com/watch?v=pSHjTRCQxIw", "publisher": "ScottHermanFitness", "title": "How To: Plank"}}).map(([name,value])=>[exerciseId(canonicalExerciseName(name)),{...value,status:"verified",verifiedOn:"2026-12-04"}]));
    const guidance=freeze(Object.fromEntries(guidanceRows.map(([name,primary,secondary,start,execution,breathing,mistakes,safety,alternatives,alternativeNote])=>[
      exerciseId(canonicalExerciseName(name)),{primary,secondary,start,execution,breathing,mistakes,safety,
        alternatives:alternatives.map(n=>exerciseId(canonicalExerciseName(n))),alternativeNote:alternativeNote||null,
        media:mediaCatalog[exerciseId(canonicalExerciseName(name))]||{kind:'none',path:null,source:null,creator:null,license:null,status:'missing',offline:false},
        external:externalCatalog[exerciseId(canonicalExerciseName(name))]||null,
        verification:'Original instructional fallback; qualified form review pending.'}
    ])));
    function exerciseGuide(raw) {
      const id=equivalentId(typeof raw==='string'?raw:raw?.id),e=registry[id];
      if(!e||!guidance[id]||(typeof raw==='object'&&(raw.equipment!==e.equipment||equivalentId(exerciseId(raw.name))!==id)))return null;
      return {...guidance[id],id,name:e.name,equipment:e.equipment,rest:e.rest,type:e.type};
    }

    // Analytics are read-only projections. No imported record is backfilled or rewritten.
    function measurementKey(e){
      const basis=e.weightBasis||(e.mode==='bodyweight'?'bodyweight':/dumbbell/i.test(e.equipment||'')?'per-dumbbell':'total');
      const reps=e.repsBasis||(e.mode==='timed'?'seconds':e.unilateral||/per (?:leg|side)/i.test(e.name||'')?'per-side':'total');
      const variant=equivalentId(exerciseId(canonicalExerciseName(e.name||'')));
      return JSON.stringify([equivalentId(e.id),variant,String(e.equipment||'Unknown').toLowerCase(),e.mode||'weighted',basis,reps]);
    }
    function validWork(set,e){
      return !!(object(set)&&set.done===true&&['kg','reps'].every(k=>set[k]===undefined||['string','number'].includes(typeof set[k]))&&!setError({...set,kg:set.kg??'',reps:set.reps??''},e,true));
    }
    function performance(state,id,reference=null){
      const rows=[],seen=new Set();
      for(const session of state.sessions||[]){
        if(!session||seen.has(session.id)||!Array.isArray(session.definition?.ex)||!Array.isArray(session.sets))continue;
        try{calendar(session.date)}catch{continue}seen.add(session.id);
        const groups=new Map();
        session.definition.ex.forEach((e,i)=>{
          if(!e||equivalentId(e.id)!==equivalentId(id)||session.skipped?.some(x=>x.exercise===i)||reference&&measurementKey(e)!==measurementKey(reference))return;
          const sets=(session.sets[i]||[]).filter(x=>validWork(x,e));if(!sets.length)return;
          const key=measurementKey(e),row=groups.get(key)||{sessionId:session.id,date:session.date,time:Number.isFinite(session.time)?session.time:0,name:session.definition.name,program:session.programId||session.program?.id||'Legacy/custom',exercise:e,key,sets:[],partial:!!session.partial};
          row.sets.push(...sets.map(x=>({...x})));groups.set(key,row);
        });
        for(const row of groups.values()){
          row.weight=Math.max(...row.sets.map(x=>Number(x.kg||0)));
          row.repetitions=row.exercise.mode==='timed'?0:row.sets.reduce((a,x)=>a+Number(x.reps),0);
          row.duration=row.exercise.mode==='timed'?Math.max(...row.sets.map(x=>Number(x.reps))):0;
          row.volume=row.exercise.mode==='timed'?0:row.sets.reduce((a,x)=>a+Number(x.kg||0)*Number(x.reps),0);
          if(Number.isSafeInteger(Math.ceil(row.volume)))rows.push(row);
        }
      }
      return rows.sort((a,b)=>a.date.localeCompare(b.date)||a.time-b.time||String(a.sessionId).localeCompare(String(b.sessionId)));
    }
    function personalRecords(rows){
      const result={weight:null,volume:null,duration:null,repsByWeight:Object.create(null)};
      for(const r of rows){
        if(r.exercise.mode==='timed'){result.duration=Math.max(result.duration||0,r.duration);continue}
        if(r.weight>0){result.weight=Math.max(result.weight||0,r.weight);result.volume=Math.max(result.volume||0,r.volume)}
        for(const set of r.sets){const kg=String(Number(set.kg||0));result.repsByWeight[kg]=Math.max(result.repsByWeight[kg]||0,Number(set.reps))}
      }return result;
    }
    function exercisePerformance(state,e){
      const rows=performance(state,e.id,e),latest=rows.at(-1),previous=rows.at(-2);
      const comparable=latest&&previous&&latest.sets.length===previous.sets.length;
      return {rows,lastDate:latest?.date||null,latest,previous,sessions:rows.length,records:personalRecords(rows),comparison:comparable?{volume:latest.volume-previous.volume,repetitions:latest.repetitions-previous.repetitions,weight:latest.weight-previous.weight,duration:latest.duration-previous.duration}:null};
    }
    function recommendation(state,e){
      const p=exercisePerformance(state,e),r=p.latest,base={action:'maintain',weight:null,seconds:null};
      if(!r)return {...base,message:'No comparable history. Choose a manageable starting load; technique comes first.'};
      if(p.comparison&&(p.comparison.weight<0||(p.comparison.weight===0&&(e.mode==='timed'?p.comparison.duration<0:p.comparison.repetitions<0))))return {...base,message:'Performance declined. Review recovery, technique and load before progressing.'};
      const required=Number(e.sets),target=Number(e.max),sets=r.sets;
      const achieved=Number.isSafeInteger(required)&&required>0&&sets.length>=required&&sets.slice(0,required).every(x=>Number(x.reps)>=target);
      if(!achieved)return {...base,weight:r.weight||null,message:'Maintain the current load and gradually build repetitions/duration across all required sets.'};
      if(sets.some(x=>x.rir!==undefined&&x.rir!==null&&x.rir!==''&&Number(x.rir)<1))return {...base,message:'Maintain the current load; recorded effort was high. Progress only with controlled technique and manageable effort.'};
      if(e.mode==='timed')return {...base,action:'duration',seconds:Math.max(...sets.slice(0,required).map(x=>Number(x.reps)))+Math.max(1,Math.min(5,Math.floor(target*.1))),message:'If technique and effort remain manageable, add a small amount of hold time; do not add arbitrary weight.'};
      if(e.mode==='bodyweight'||!r.weight)return {...base,action:'repetitions',message:'Maintain bodyweight and build controlled repetitions. Review a suitable progression with a trainer before adding load.'};
      if(new Set(sets.map(x=>Number(x.kg||0))).size!==1)return {...base,message:'Mixed working loads: maintain and establish consistent sets before considering an increase.'};
      const increment=state.settings?.increments?.[measurementKey(e)]??(/dumbbell/i.test(e.equipment)?1:2.5);
      if(!Number.isFinite(increment)||increment<=0||increment/r.weight>.10)return {...base,weight:r.weight,message:'The next equipment increment exceeds 10%. Maintain the load and build controlled repetitions.'};
      return {...base,action:'increase',weight:Math.round((r.weight+increment)*1000)/1000,message:'Optional increase only if technique is good and effort manageable'+(sets.some(x=>x.rir===undefined||x.rir===null||x.rir==='')?'; effort was not recorded.':'.')+' Never applied automatically.'};
    }
    function newRecords(before,after,sessionId){
      if(!sessionId||before.sessions?.some(x=>x.id===sessionId))return [];
      const session=after.sessions?.find(x=>x.id===sessionId);if(!session)return [];
      const found=[],seen=new Set();
      for(const e of session.definition?.ex||[]){
        const key=measurementKey(e);if(seen.has(key))continue;seen.add(key);
        const rows=performance(after,e.id,e).filter(x=>x.sessionId===sessionId);if(!rows.length)continue;
        const old=personalRecords(performance(before,e.id,e)),current=personalRecords(rows),types=[];
        for(const k of ['weight','volume','duration'])if(current[k]!==null&&(old[k]===null||current[k]>old[k]))types.push(k);
        if(Object.keys(current.repsByWeight).some(k=>current.repsByWeight[k]>(old.repsByWeight[k]||0)))types.push('repetitions at weight');
        if(types.length)found.push({id:e.id,name:e.name,key,types});
      }return found;
    }
    function dateRange(range='all',now=new Date()){
      const end=localDate(now),start=new Date(now.getFullYear(),now.getMonth(),now.getDate(),12);
      if(range==='4w')start.setDate(start.getDate()-27);else if(range==='12w')start.setDate(start.getDate()-83);else if(range==='6m'){const day=start.getDate();start.setDate(1);start.setMonth(start.getMonth()-6);start.setDate(Math.min(day,new Date(start.getFullYear(),start.getMonth()+1,0).getDate()))}else return {start:'0000-01-01',end};
      return {start:localDate(start),end};
    }
    function rangeRows(rows,range,now=new Date()){const r=dateRange(range,now);return rows.filter(x=>x.date>=r.start&&x.date<=r.end)}
    function weeklyAnalytics(state,now=new Date()){
      const monday=new Date(now.getFullYear(),now.getMonth(),now.getDate(),12);monday.setDate(monday.getDate()-((monday.getDay()+6)%7));
      const start=localDate(monday),end=localDate(now),result={start,end,sessions:0,partialSessions:0,target:state.settings?.weeklyTarget||3,sets:0,repetitions:0,seconds:0,minutes:0,muscles:Object.create(null),volumes:Object.create(null)};
      const seen=new Set();
      for(const session of state.sessions||[]){
        if(!session||seen.has(session.id)||session.date<start||session.date>end)continue;try{calendar(session.date)}catch{continue}seen.add(session.id);
        const trained=new Set();let count=0;
        (session.definition?.ex||[]).forEach((e,i)=>{
          if(session.skipped?.some(x=>x.exercise===i))return;
          const sets=(session.sets?.[i]||[]).filter(x=>validWork(x,e));if(!sets.length)return;
          count+=sets.length;result.sets+=sets.length;
          if(e.mode==='timed')result.seconds+=sets.reduce((a,x)=>a+Number(x.reps),0);else result.repetitions+=sets.reduce((a,x)=>a+Number(x.reps),0);
          const key=measurementKey(e),volume=e.mode==='timed'?0:sets.reduce((a,x)=>a+Number(x.kg||0)*Number(x.reps),0);
          if(volume>0&&Number.isSafeInteger(Math.ceil(volume))){const entry=result.volumes[key]||{name:e.name,exercise:e,value:0};entry.value+=volume;result.volumes[key]=entry}
          const direct=Array.isArray(e.primaryMuscles)&&e.primaryMuscles.length?e.primaryMuscles:[e.muscle||'Unknown'];
          for(const muscle of new Set(direct)){const m=result.muscles[muscle]||{sets:0,sessions:0};m.sets+=sets.length;result.muscles[muscle]=m;trained.add(muscle)}
        });
        if(!count)continue;
        if(session.partial)result.partialSessions++;else result.sessions++;
        if(typeof session.minutes==='number'&&Number.isFinite(session.minutes)&&session.minutes>=0)result.minutes+=session.minutes;
        for(const muscle of trained)result.muscles[muscle].sessions++;
      }return result;
    }
    function workoutCalendar(state,year,month){
      check(Number.isInteger(year)&&year>=1900&&year<=9999&&Number.isInteger(month)&&month>=0&&month<12,'Invalid calendar month');
      return Array.from({length:new Date(year,month+1,0).getDate()},(_,i)=>{
        const date=localDate(new Date(year,month,i+1,12));
        return {date,sessions:(state.sessions||[]).filter(s=>s.date===date),rest:Array.isArray(state.restDays)&&state.restDays.includes(date)};
      });
    }
    return {measurementKey,performance,personalRecords,exercisePerformance,recommendation,newRecords,dateRange,rangeRows,weeklyAnalytics,workoutCalendar,blank, normalize, load, persist, builtin, fromTuple, templateDefinition, createDraft, replaceExercise, last, recoveryTimes, finish, restore, deleteTemplate, setError, updateSet, addSet, removeSet, exerciseStatus, completeExercise, navigateExercise, skipExercise, summary, finishWorkout,
      programs,exercises,selectedProgram,selectProgram,programRecommendation,createProgramDraft,beginProgram,normalizeTraining,measurementNote,equivalentId,workoutEstimate,exerciseGuide,
      exerciseType,restDuration,remaining,formatTimer,upcoming,normalizeTimer,startTimer,saveSet,timerAction,removeSavedSet};
  }
  return {create, localDate, exerciseId, storageError};
});
