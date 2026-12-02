const poses={
 jack:'<circle cx="90" cy="20" r="9"/><path d="M90 31v36M90 43L60 23M90 43l30-20M90 67l-25 36M90 67l25 36"/>',
 sit:'<path class="prop" d="M58 10v98M49 108h89"/><circle cx="70" cy="23" r="9"/><path d="M70 35v29h40v37M70 45l24 10h20"/>',
 push:'<circle cx="139" cy="43" r="9"/><path d="M126 48L50 75l-19 20M117 53l-9 19 12 23M55 74l-8 21"/>',
 crunch:'<circle cx="131" cy="58" r="9"/><path d="M119 65l-25 22H58l-13-27-20 27M106 77l17-3 9-7"/>',
 step:'<path class="prop" d="M100 80h42v28M104 80v28"/><circle cx="80" cy="18" r="9"/><path d="M80 30v34l27-10 11 25M80 64l-16 38M80 41l23 4M80 41L61 60"/>',
 squat:'<circle cx="88" cy="28" r="9"/><path d="M86 40L72 65l33 13-7 25M72 65L56 82l3 21M83 46l35 8"/>',
 dip:'<path class="prop" d="M37 65h35v40M39 65v40"/><circle cx="94" cy="34" r="9"/><path d="M91 47l-6 31 28 3 29 23M89 51L70 47l-6 18"/>',
 plank:'<circle cx="139" cy="51" r="9"/><path d="M126 56L51 80l-20 20M118 59l-7 37h29M55 79l-8 21"/>',
 high:'<circle cx="88" cy="18" r="9"/><path d="M88 30v38l-14 36M88 68l27-14 16 20M88 42l-24 12-12-12M88 42l24-10 10 11"/>',
 lunge:'<circle cx="89" cy="17" r="9"/><path d="M89 29v35l-30 14v25M89 64l23 34h28M89 40l-21 18M89 40l23 18"/>',
 rotate:'<circle cx="126" cy="43" r="9"/><path d="M112 51L52 87l-22 15M109 55l8 47M109 55l-7-42M57 86l22 16"/>',
 side:'<circle cx="132" cy="43" r="9"/><path d="M119 52L52 92l-23 10M116 54l1 48h22M116 54l-13-40M56 90l23 12"/>',
};
export function figure(pose='jack') { return `<svg viewBox="0 0 180 120" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 110h140" opacity=".18" stroke-width="2"/>${poses[pose] || poses.jack}</svg>`; }
