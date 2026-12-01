import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  DAYS, PHYSIO_ID, PROGRAM_START, createBestSession, emptyState, exerciseCategory,
  exerciseDone, exerciseStats, makeBackup, newSet, pendingExercises, physioPrescription,
  physioStatus, physioWeekCount, readBackup, reusableSession, setError, switchChoice,
  trainingSelection, trainingWeek, validateState,
} from '../dist/core.mjs';
import { exerciseGuide } from '../dist/exercise-guides.mjs';
import { progressReport } from '../dist/progress.mjs';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const program = JSON.parse(read('../dist/program.json'));
const oldProgram = JSON.parse(read('./fixtures/program-v2.2.json'));
const upperA = ['smith_overhead_press','technogym_upper_back','push_up','pulldown_neutral','single_arm_plank_rotation','pushdown','scapular_pushup','cable_face_pull'];
const upperB = ['smith_overhead_press','technogym_low_row','lateral_raise','technogym_reverse_fly','pulldown_neutral','cable_face_pull','dead_hang'];
const lowerA = ['conventional_deadlift','hack_squat','ext_rotation_cable','seated_leg_curl','landmine_rotation','dumbbell_grip_regrip','standing_calf'];
const lowerB = ['hip_thrust','leg_press','hanging_knee','lying_leg_curl','landmine_rotation','farmers_carry','seated_calf'];
const removed = ['flat_db_press','low_incline_db_press','chest_supported_row','chest_supported_db_row','seated_row','one_arm_row','pallof','db_curl','hammer_curl','wrist_curl'];
const session = (day, week = 1) => createBestSession(program, day, week, week === 1 ? PROGRAM_START : '2026-12-07');
const rehabSet = (params = {}) => ({ ...newSet(), kg: 5, reps: 6, arm: 'left', eccentricSeconds: 4, completed: true, ...params });

test('bron, volgorde, keuzeplekken, voorschriften en weekvolume volgen v2.3', () => {
  assert.equal(read('../dist/program.json'), read('../sources/fitnessprogramma_v2_3.json'));
  assert.equal(PROGRAM_START, '2026-11-30');
  assert.deepEqual(DAYS, ['lower_a','upper_a','lower_b','upper_b']);
  const expected = {
    1: { lower_a: lowerA, upper_a: upperA, lower_b: lowerB, upper_b: upperB },
    2: {
      lower_a: lowerA.map((id,i)=>({2:'side_lying_ext_rotation',5:'reverse_wrist_curl'}[i] ?? id)),
      upper_a: upperA,
      lower_b: lowerB.map(id=>id==='landmine_rotation'?'cable_woodchop':id),
      upper_b: upperB.map(id=>id==='lateral_raise'?'smith_upright_row':id),
    },
  };
  const sets = {lower_a:[2,3,2,3,2,2,2],upper_a:[2,3,2,2,2,2,2,2],lower_b:[3,4,2,2,2,2,2],upper_b:[2,3,2,2,2,2,2]};
  const rest = {lower_a:[180,150,60,90,75,60,75],upper_a:[120,120,90,120,60,75,60,75],lower_b:[120,135,75,90,75,90,75],upper_b:[120,120,75,75,120,75,90]};
  for (const week of [1,2]) {
    const block = program.week_programs[week];
    assert.deepEqual(Object.keys(block), DAYS);
    assert.deepEqual(DAYS.map(day=>trainingSelection([], trainingWeek(week===1?PROGRAM_START:'2026-12-07')).rows.find(row=>row.day===day).title),
      [`Lower A${week}`,`Upper A${week}`,`Lower B${week}`,`Upper B${week}`]);
    let fixed = 0, optional = 0, positions = 0;
    for (const day of DAYS) {
      const entries = block[day];
      assert.deepEqual(entries.map(s=>s.exercise_id), [...expected[week][day],PHYSIO_ID]);
      assert.deepEqual(entries.slice(0,-1).map(s=>s.sets), sets[day]);
      assert.deepEqual(entries.slice(0,-1).map(s=>s.rest_seconds), rest[day]);
      assert.equal(entries.at(-1).sets,null);
      assert.equal(entries.at(-1).rest_seconds,null);
      assert.equal(entries.at(-1).optional,undefined);
      assert.equal(entries.at(-1).reps,'Max. 6 herhalingen');
      assert.equal(entries.filter(s=>!s.optional && s.category!=='physio').length,7);
      assert.ok(entries.every(s=>s.category===exerciseCategory(s.exercise_id)));
      fixed += entries.filter(s=>!s.optional).reduce((n,s)=>n+(s.sets??0),0);
      optional += entries.filter(s=>s.optional).reduce((n,s)=>n+s.sets,0);
      positions += entries.filter(s=>!s.optional).length;
    }
    assert.equal(fixed,63);assert.equal(optional,2);assert.equal(positions,32);
    const row = block.lower_a[0].choice_options[1];
    assert.deepEqual([row.exercise_id,row.sets,row.reps,row.rest_seconds],['barbell_bent_over_row',2,'8–12 herhalingen',120]);
  }
});

test('uitgefaseerde en oudere oefeningen houden hun ID en volledige instructie', () => {
  for (const [id,i] of Object.entries(oldProgram.exercises)) assert.deepEqual(program.exercises[id],i);
  const active = Object.values(program.week_programs).flatMap(w=>Object.values(w).flat()).flatMap(e=>e.choice_options??[e]);
  assert.ok(active.every(spec=>!removed.includes(spec.exercise_id)));
  const added = Object.keys(program.exercises).filter(id=>!Object.hasOwn(oldProgram.exercises,id));
  assert.equal(added.length,9);
  for (const id of added) {
    const guide = exerciseGuide(id,program.exercises[id]);
    assert.ok(guide.steps.length>=3 && guide.mistakes.length>=3 && guide.adjust.length>20,id);
  }
  assert.match(exerciseGuide('smith_upright_row',program.exercises.smith_upright_row).steps.join(' '),/Buig je ellebogen/);
  assert.match(program.exercises.push_up.adjust,/volgende dag/);
});

test('tweede keuzeplek houdt resultaten en eigen PR’s gescheiden', () => {
  const s = session('upper_b',2);
  const upright = s.exercises[2];
  Object.assign(upright.sets[0],{kg:12.5,reps:12,completed:true});
  switchChoice(s,2,'lateral_raise',program);
  assert.equal(s.exercises[2].sets[0].kg,null);
  Object.assign(s.exercises[2].sets[0],{kg:5,reps:14,completed:true});
  assert.equal(exerciseStats([s],'smith_upright_row').pr.kg,12.5);
  assert.equal(exerciseStats([s],'lateral_raise').pr.kg,5);
  switchChoice(s,2,'smith_upright_row',program);
  assert.deepEqual(s.exercises[2],upright);
});

test('optionele push-ups blokkeren voortgang niet en hun echte sets tellen wel mee', () => {
  const s=session('upper_a'), push=s.exercises[2];
  assert.ok(push.optional);
  assert.ok(!pendingExercises(s.exercises).includes(push));
  assert.ok(pendingExercises(s.exercises).includes(s.exercises.at(-1)));
  Object.assign(push.sets[0],{reps:9,completed:true});
  assert.equal(exerciseStats([s],'push_up').pr.reps,9);
});

test('fysiotherapie logt expliciete sets, met maximum zes en zonder onbekende standaarddosering', () => {
  const s = session('lower_a'), entry = s.exercises.at(-1);
  assert.equal(entry.exerciseId, PHYSIO_ID);
  assert.deepEqual(entry.sets,[]);
  assert.deepEqual(physioPrescription({}),{sets:null,kg:null,eccentricSeconds:null,restSeconds:null});
  assert.deepEqual(physioPrescription({sets:'2',kg:'2,5',eccentricSeconds:'3,5',restSeconds:'60'}),{sets:2,kg:2.5,eccentricSeconds:3.5,restSeconds:60});
  assert.throws(()=>physioPrescription({sets:'2,5'}));
  assert.match(setError(rehabSet({reps:7}),entry.measurement),/1–6/);
  assert.match(setError(rehabSet({arm:'right'}),entry.measurement),/linkerarm/);
  assert.equal(physioStatus(entry),'pending');
  entry.physioPrescription = physioPrescription({sets:'2'});
  entry.sets.push(rehabSet());
  assert.equal(physioStatus(entry),'partial');
  entry.skippedReason='Overgeslagen wegens klachten';
  assert.equal(physioStatus(entry),'skipped');
  assert.equal(exerciseDone(entry),true);
  entry.skippedReason=null;
  entry.sets.push(rehabSet({eccentricSeconds:null}));
  assert.equal(physioStatus(entry),'performed');
  const storage = {...emptyState(),sessions:[s]};
  assert.deepEqual(readBackup(makeBackup(storage,program)),storage);
  const stats = exerciseStats([s],PHYSIO_ID);
  assert.equal(stats.runs[0].volume,null);
  assert.equal(stats.sets,2);
  entry.sets[1].reps=7;
  assert.throws(()=>validateState(storage),/fysiotherapie/);
});

test('vier fysiotherapiemomenten tellen eenmaal per geplande training en week', () => {
  const sessions = DAYS.map(day=>session(day));
  sessions.forEach(s=>s.exercises.at(-1).sets.push(rehabSet()));
  sessions.push(session('lower_b'));
  sessions.at(-1).exercises.at(-1).sets.push(rehabSet());
  const monday = PROGRAM_START;
  assert.equal(physioWeekCount(sessions,monday,monday),4);
  assert.equal(physioWeekCount(sessions,'2026-12-07','2026-12-07'),0);
  sessions[0].exercises.at(-1).sets[0].completed=false;
  assert.equal(physioWeekCount(sessions,monday,monday),3);
  const report=progressReport({...emptyState(),sessions},new Date('2026-11-30T12:00Z'));
  assert.deepEqual(report.physioByWeek,[{monday,performed:3}]);
  assert.equal(report.exercises.find(e=>e.exerciseId===PHYSIO_ID).category,'physio');
});

test('begonnen en afgeronde v2.2-sessies, instellingen en records blijven identiek', () => {
  const done=createBestSession(oldProgram,'upper_a',1,PROGRAM_START);
  const open=createBestSession(oldProgram,'lower_a',1,PROGRAM_START);
  const empty=createBestSession(oldProgram,'upper_b',1,PROGRAM_START);
  Object.assign(done.exercises[0].sets[0],{kg:25,reps:10,completed:true});
  Object.assign(open.exercises[0].sets[0],{kg:90,reps:6});
  done.status='completed';
  done.completedAt=done.updatedAt;
  const state={...emptyState(),settings:{anchorMonday:'2026-11-09',theme:'dark',weightSteps:{flat_db_press:1}},sessions:[done,open,empty]};
  const loaded=readBackup(makeBackup(state,oldProgram));
  assert.deepEqual(loaded,state);
  assert.equal(reusableSession(loaded.sessions[0],program).programVersion,'2.2');
  assert.equal(reusableSession(loaded.sessions[1],program).exercises[0].sets[0].kg,90);
  assert.equal(reusableSession(loaded.sessions[2],program),null);
  assert.equal(exerciseStats(loaded.sessions,'flat_db_press').pr.kg,25);
  assert.equal(exerciseStats(loaded.sessions,'smith_overhead_press').pr,null);
  assert.deepEqual(loaded,state);
});
