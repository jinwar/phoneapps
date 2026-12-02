import test from 'node:test';
import assert from 'node:assert/strict';
import {EXERCISES,STAGES,TOTAL_SECONDS,workStage,sideAt,formatDuration} from '../workout/routine.mjs';
import {createSession,advance,navigate,finishSession,validSession} from '../workout/session.mjs';
import {readHistory,writeHistory} from '../workout/storage.mjs';
const running=()=>({...createSession(),running:true});
test('audio sequence, rests, and combined right-then-left side plank',()=>{
 assert.deepEqual(EXERCISES.map(e=>e.name),['Jumping jacks','Wall sit','Push-ups','Abdominal crunches','Step-up onto chair','Squats','Triceps dips','Plank','High stepping','Lunges','Push-up and rotation','Side plank']);
 assert.equal(STAGES[0].seconds,18);assert.equal(STAGES.filter(s=>s.kind==='rest').length,11);
 assert.ok(STAGES.filter(s=>s.kind==='rest').every(s=>s.seconds===10));assert.equal(TOTAL_SECONDS,498);
 assert.equal(EXERCISES[11].seconds,40);assert.equal(sideAt(19.99),'Right');assert.equal(sideAt(20),'Left');
});
test('timer carries fractional overruns into next interval without drift',()=>{
 const s=running();advance(s,17.75);advance(s,.5);assert.equal(s.stage,1);assert.equal(s.elapsed,.25);
 advance(s,30);assert.equal(s.stage,2);assert.equal(s.elapsed,.25);assert.equal(s.workSeconds,30);
 assert.deepEqual(s.completed,[0]);assert.equal(s.activeSeconds,48.25);
});
test('pause excludes elapsed wall time and finish is idempotent',()=>{
 const s=running();advance(s,23);s.running=false;advance(s,1000);assert.equal(s.activeSeconds,23);
 s.running=true;advance(s,2);finishSession(s);advance(s,100);assert.equal(s.workSeconds,7);assert.equal(s.status,'partial');
});
test('complete routine counts all exercises and exactly forty seconds of side planks',()=>{
 const s=running();advance(s,TOTAL_SECONDS+10);assert.equal(s.status,'completed');assert.equal(s.completed.length,12);
 assert.equal(s.activeSeconds,498);assert.equal(s.workSeconds,370);assert.equal(s.running,false);assert.ok(validSession(s));
});
test('navigation skips whole exercises, rest goes to upcoming exercise, pause is retained',()=>{
 const s=running();advance(s,20);s.running=false;navigate(s,1);assert.equal(s.stage,workStage(1));assert.equal(s.elapsed,0);assert.equal(s.running,false);assert.deepEqual(s.skipped,[0]);
 navigate(s,-1);assert.equal(s.stage,workStage(0));navigate(s,-1);assert.equal(s.stage,workStage(0));
 s.running=true;advance(s,30);assert.equal(STAGES[s.stage].kind,'rest');navigate(s,1);assert.equal(s.stage,workStage(1));
 advance(s,30);navigate(s,-1);assert.equal(s.stage,workStage(1));
});
test('skipping then reaching end is partial, not a completed workout',()=>{
 const s=running();navigate(s,1);navigate(s,1);advance(s,1000);assert.equal(s.status,'partial');assert.equal(s.completed.length,11);
});
test('side plank switching and paused time never leak across sides',()=>{
 const s=running();s.stage=workStage(11);advance(s,20);assert.equal(sideAt(s.elapsed),'Left');
 s.running=false;advance(s,60);assert.equal(s.elapsed,20);s.running=true;advance(s,20);assert.equal(s.workSeconds,40);
});
test('replaying an exercise adds practice time but never duplicates completion',()=>{
 const s=running();s.stage=workStage(0);advance(s,30);navigate(s,-1);advance(s,30);assert.deepEqual(s.completed,[0]);assert.equal(s.workSeconds,60);
});
test('reload restores a paused session, with complete history and failed storage surfaced',()=>{
 let data=null;const storage={getItem:()=>data,setItem:(k,v)=>{data=v;}};
 const s=running();advance(s,44);writeHistory(storage,[s]);const [restored]=readHistory(storage);
 assert.equal(restored.running,false);assert.equal(restored.elapsed,26);assert.equal(restored.workSeconds,26);
 data='broken';assert.throws(()=>readHistory(storage));data=JSON.stringify({version:1,sessions:[{...s,completed:[999]}]});assert.throws(()=>readHistory(storage));
 assert.throws(()=>writeHistory({setItem(){throw Error('quota');}},[s]));
});

test('fractional tick accumulation does not add a phantom second to history',()=>{
 const s=running();for(let i=0;i<4981;i++)advance(s,.1);
 assert.equal(formatDuration(s.activeSeconds),'08:18');assert.equal(formatDuration(s.workSeconds),'06:10');
 assert.equal(formatDuration(19.9),'00:20');assert.equal(formatDuration(0),'00:00');
});
