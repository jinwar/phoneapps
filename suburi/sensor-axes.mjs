// Proper signed axis permutations: pocket rotations, never reflections.
export const IDENTITY = Object.freeze([1,2,3]);
export function validAxes(axes) {
 if(!Array.isArray(axes)||axes.length!==3||!axes.every(x=>Number.isInteger(x)&&Math.abs(x)>=1&&Math.abs(x)<=3)||new Set(axes.map(Math.abs)).size!==3)return false;
 const inversions=axes.reduce((n,x,i)=>n+axes.slice(i+1).filter(y=>Math.abs(x)>Math.abs(y)).length,0);
 return axes.reduce((p,x)=>p*Math.sign(x),1)*(-1)**inversions===1;
}
export const AXIS_ROTATIONS = [];
for(const a of [1,-1,2,-2,3,-3])for(const b of [1,-1,2,-2,3,-3])for(const c of [1,-1,2,-2,3,-3])if(validAxes([a,b,c]))AXIS_ROTATIONS.push([a,b,c]);
export const alignVector=(v,axes=IDENTITY)=>axes.map(a=>Math.sign(a)*v[Math.abs(a)-1]);
// Preserve timestamps and auxiliary raw/gravity channels in exports.
export const alignSamples=(samples,axes=IDENTITY)=>samples.map(r=>Array.isArray(r)&&r.length>=4?[r[0],...alignVector(r.slice(1,4),axes),...r.slice(4)]:r);
export const axisName=(axis)=>`${axis<0?'−':'+'}${'XYZ'[Math.abs(axis)-1]}`;
