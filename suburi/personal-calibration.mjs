import {calibrate,detect} from './detector.mjs?v=1.8.0';
import {learnTemplates} from './template-learning.mjs?v=1.8.0';
import {AXIS_ROTATIONS,IDENTITY} from './sensor-axes.mjs?v=1.8.0';
import {labelsFor} from './labels.mjs?v=1.3.0';

// Each browser learns its own alignment. Do not pool different people's models.
// Counts alone are weak supervision: retain ties and never worsen a saved range.
export function calibratePersonal(sessions,defaults,model,type) {
 const templates=model.stationaryTemplates||defaults,current=model.settings;
 if(!['stationary','jumping'].includes(type))return calibrate(sessions,templates,current,type);
 const ranges=sessions.flatMap(s=>labelsFor(s).filter(l=>['stationary','jumping','other'].includes(l.type)).map(label=>({samples:s.samples,label})));
 const errors=settings=>ranges.map(r=>{const d=detect(r.samples,templates,settings,r.label.range);return Math.abs(d.stationary.length-(r.label.type==='stationary'?r.label.count:0))+Math.abs(d.jumping.length-(r.label.type==='jumping'?r.label.count:0));});
 if(!ranges.some(r=>r.label.type===type))return calibrate(sessions,templates,current,type);
 const baseline=errors(current),before=baseline.reduce((a,b)=>a+b,0);
 let fit=calibrate(sessions,templates,current,type,baseline);
 const key=type==='stationary'?'stationaryAxes':'jumpingAxes',original=current[key]||IDENTITY;
 let tried=0;
 // A good existing fit needs no coordinate search. Use all 24 proper rotations
 // for XYZ templates; the peak detector only needs the six signed choices of Y.
 const seen=new Set([type==='stationary'?original.join(','):String(original[1])]);
 if(fit.after>0)for(const axes of AXIS_ROTATIONS){
  const signature=type==='stationary'?axes.join(','):String(axes[1]);if(seen.has(signature))continue;seen.add(signature);tried++;
  const candidate=calibrate(sessions,templates,{...current,[key]:axes},type,baseline);
  if(candidate.after<fit.after)fit=candidate;
  if(fit.after===0)break;
 }
 const axes=fit.settings[key]||IDENTITY,axisChanged=axes.some((v,i)=>v!==original[i]);
 const learned=learnTemplates(sessions,defaults,{...model,settings:fit.settings},type);
 const alignment={type,axes:[...axes],changed:axisChanged,candidatesTried:tried,before,after:fit.after};
 const name=type==='stationary'?'Forward/backward':'Hayasuburi';
 const message=`${name} personal calibration: labeled count error ${before} → ${fit.after}. ${axisChanged?'Phone-axis alignment updated. ':''}${learned.message} Keep the same pocket and orientation; verify with a new practice. A walking/other label helps reject false counts.`;
 return {...fit,before,changed:fit.after<before||learned.changed,learnedTemplates:learned.templates,templateLearning:{...learned.report,alignment},message};
}
