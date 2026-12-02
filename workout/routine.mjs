// Timing transcribed from the supplied 7_minute_workout.m4a; see README.md.
export const PREP_SECONDS = 18;
export const REST_SECONDS = 10;
export const EXERCISES = [
  ['Jumping jacks', 'Land softly, with your knees slightly bent.', 'jack'],
  ['Wall sit', 'Back against a wall. Keep your knees above your ankles.', 'sit'],
  ['Push-ups', 'Keep a straight line from shoulders to heels. Lower your knees if needed.', 'push'],
  ['Abdominal crunches', 'Lift your shoulders gently. Keep your neck relaxed.', 'crunch'],
  ['Step-up onto chair', 'Use a stable, secure step or chair. Alternate your leading leg.', 'step'],
  ['Squats', 'Sit your hips back, keeping your knees in line with your toes.', 'squat'],
  ['Triceps dips', 'Use a stable chair. Bend your elbows and keep your shoulders down.', 'dip'],
  ['Plank', 'Brace your core. Keep your hips level and breathe.', 'plank'],
  ['High stepping', 'Lift your knees and move your arms. Keep a comfortable pace.', 'high'],
  ['Lunges', 'Alternate legs. Keep your front knee above your ankle.', 'lunge'],
  ['Push-up and rotation', 'After each push-up, rotate and reach one arm up. Alternate sides.', 'rotate'],
  ['Side plank', 'Right side first, then left. Keep your hips lifted.', 'side'],
].map(([name, instruction, pose], index) => ({id:index, name, instruction, pose, seconds:index === 11 ? 40 : 30}));
export const STAGES = [
  {kind:'prepare', exercise:0, seconds:PREP_SECONDS},
  ...EXERCISES.flatMap((exercise,index) => [
    ...(index ? [{kind:'rest', exercise:index, seconds:REST_SECONDS}] : []),
    {kind:'work', exercise:index, seconds:exercise.seconds + (index === 11 ? 5 : 0)},
  ]),
];
export const TOTAL_SECONDS = STAGES.reduce((sum, stage) => sum + stage.seconds, 0);
export function workStage(index) { return STAGES.findIndex(stage => stage.kind === 'work' && stage.exercise === index); }
export function sideAt(elapsed) { return sidePhase(elapsed).name; }

// Remove sub-microsecond floating-point noise before displaying countdown seconds.
export function formatDuration(seconds) {
  const rounded=Math.max(0,Math.ceil(seconds-1e-6));
  return `${Math.floor(rounded/60).toString().padStart(2,'0')}:${(rounded%60).toString().padStart(2,'0')}`;
}

// Side plank stays one navigable exercise, with a timed changeover in the middle.
export function sidePhase(elapsed) {
  if (elapsed < 20 - 1e-8) return {name:'Right', kind:'work', remaining:20-elapsed};
  if (elapsed < 25 - 1e-8) return {name:'Switch', kind:'transition', remaining:25-elapsed};
  return {name:'Left', kind:'work', remaining:45-elapsed};
}
export function timerCues(stage, from, to) {
  const events = stage.kind === 'work'
    ? stage.exercise === 11
      ? [[10,1],[17,1],[18,1],[19,1],[20,2],[22,1],[23,1],[24,1],[35,1],[42,1],[43,1],[44,1],[45,2]]
      : [[10,1],[20,2],[27,1],[28,1],[29,1]]
    : [[stage.seconds-3,1],[stage.seconds-2,1],[stage.seconds-1,1]];
  return events.filter(([at]) => from < at-1e-8 && to >= at-1e-8).map(([,count]) => count);
}
