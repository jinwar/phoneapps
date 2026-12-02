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
    {kind:'work', exercise:index, seconds:exercise.seconds},
  ]),
];
export const TOTAL_SECONDS = STAGES.reduce((sum, stage) => sum + stage.seconds, 0);
export function workStage(index) { return STAGES.findIndex(stage => stage.kind === 'work' && stage.exercise === index); }
export function sideAt(elapsed) { return elapsed < 20 ? 'Right' : 'Left'; }

// Remove sub-microsecond floating-point noise before displaying countdown seconds.
export function formatDuration(seconds) {
  const rounded=Math.max(0,Math.ceil(seconds-1e-6));
  return `${Math.floor(rounded/60).toString().padStart(2,'0')}:${(rounded%60).toString().padStart(2,'0')}`;
}
