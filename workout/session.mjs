import {EXERCISES, STAGES, workStage} from './routine.mjs';
export function createSession(now = new Date().toISOString()) {
  return {id:globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`, startedAt:now, updatedAt:now,
    routineVersion:2, endedAt:null, status:'active', stage:0, elapsed:0, activeSeconds:0, workSeconds:0,
    completed:[], skipped:[], visits:[], running:false};
}
function visit(session, amount) {
  const stage=STAGES[session.stage];
  let entry=session.visits.at(-1);
  if (!entry || entry.stage !== session.stage || entry.closed) {
    entry={stage:session.stage, seconds:0, closed:false}; session.visits.push(entry);
  }
  entry.seconds += amount;
  session.activeSeconds += amount;
  if (stage.kind === 'work') {
    const changeover = stage.exercise === 11 ? Math.max(0, Math.min(session.elapsed+amount,25)-Math.max(session.elapsed,20)) : 0;
    session.workSeconds += amount-changeover;
  }
}
export function finishSession(session, reachedEnd=false, now=new Date().toISOString()) {
  session.running=false;
  session.status=reachedEnd && session.completed.length === EXERCISES.length ? 'completed' : 'partial';
  session.endedAt=now; session.updatedAt=now;
  if(session.visits.length) session.visits.at(-1).closed=true;
}
export function advance(session, seconds) {
  if(!session.running || session.status !== 'active' || !Number.isFinite(seconds) || seconds <= 0) return;
  while(seconds > 0 && session.status === 'active') {
    const stage=STAGES[session.stage];
    const amount=Math.min(seconds, stage.seconds-session.elapsed);
    visit(session, amount); session.elapsed+=amount; seconds-=amount;
    if(session.elapsed >= stage.seconds-1e-8) {
      if(stage.kind==='work' && !session.completed.includes(stage.exercise)) session.completed.push(stage.exercise);
      session.visits.at(-1).closed=true;
      if(session.stage === STAGES.length-1) { finishSession(session,true); break; }
      session.stage++; session.elapsed=0;
    }
  }
}
// Navigation always starts the selected exercise from its beginning, preserving pause state.
export function navigate(session, direction) {
  if(session.status !== 'active') return;
  const stage=STAGES[session.stage];
  // During rest, Next begins the upcoming exercise; Back repeats the previous one.
  const target=stage.kind==='work' ? stage.exercise+direction :
    (direction > 0 ? stage.exercise : stage.exercise-1);
  if(target < 0 || target >= EXERCISES.length) return;
  if(stage.kind==='work' && !session.completed.includes(stage.exercise) && !session.skipped.includes(stage.exercise)) session.skipped.push(stage.exercise);
  if(session.visits.length) session.visits.at(-1).closed=true;
  session.stage=workStage(target); session.elapsed=0;
}
export function validSession(s) {
  return s && typeof s.id==='string' && Number.isFinite(Date.parse(s.startedAt)) &&
    ['active','completed','partial'].includes(s.status) && Number.isInteger(s.stage) && s.stage>=0 && s.stage<STAGES.length &&
    Number.isFinite(s.elapsed) && s.elapsed>=0 && s.elapsed<=STAGES[s.stage].seconds &&
    Number.isFinite(s.activeSeconds) && s.activeSeconds>=0 && Number.isFinite(s.workSeconds) && s.workSeconds>=0 &&
    Array.isArray(s.completed) && new Set(s.completed).size===s.completed.length && s.completed.every(i=>Number.isInteger(i)&&i>=0&&i<EXERCISES.length) &&
    Array.isArray(s.skipped) && s.skipped.every(i=>Number.isInteger(i)&&i>=0&&i<EXERCISES.length) &&
    Array.isArray(s.visits) && s.visits.every(v=>Number.isInteger(v.stage)&&v.stage>=0&&v.stage<STAGES.length&&Number.isFinite(v.seconds)&&v.seconds>=0) &&
    (s.endedAt===null || Number.isFinite(Date.parse(s.endedAt)));
}
