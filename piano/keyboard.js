(function(root){
'use strict';
class ScoreKeyboard {
 constructor(host,readout){this.host=host;this.readout=readout;this.expected=new Set();this.held=new Set();this.setRange([]);}
 setRange(notes){
  const pitches=notes.map(n=>n.midi);
  this.low=Math.max(0,Math.floor(Math.min(48,...pitches)/12)*12);
  this.high=Math.min(127,Math.floor(Math.max(83,...pitches)/12)*12+11);
  this.build();
 }
 build(){
  this.host.replaceChildren();this.keys=new Map();let whites=0;
  for(let n=this.low;n<=this.high;n++)if(![1,3,6,8,10].includes(n%12))whites++;
  this.host.style.minWidth=`${whites*14}px`;let white=0;
  for(let n=this.low;n<=this.high;n++){
   const black=[1,3,6,8,10].includes(n%12),key=document.createElement('div');
   key.className=`score-key ${black?'black':'white'}`;key.dataset.note=n;
   key.style.left=`${(black?white-.32:white++)/whites*100}%`;
   key.style.width=`${(black?.64:1)/whites*100}%`;
   const label=document.createElement('span');label.textContent=PianoMidi.noteName(n);key.append(label);
   key.classList.toggle('octave',n%12===0);this.host.append(key);this.keys.set(n,key);
  }
  this.render();
 }
 setExpected(notes){this.expected=new Set(notes);this.render();}
 setHeld(notes){
  this.held=new Set(notes);
  if([...this.held].some(n=>n<this.low||n>this.high)){
   this.low=Math.max(0,Math.floor(Math.min(this.low,...this.held)/12)*12);
   this.high=Math.min(127,Math.floor(Math.max(this.high,...this.held)/12)*12+11);this.build();
  }else this.render();
 }
 render(){
  for(const [n,key] of this.keys){key.classList.toggle('expected',this.expected.has(n));key.classList.toggle('pressed',this.held.has(n));}
  const names=notes=>[...notes].sort((a,b)=>a-b).map(PianoMidi.noteName).join(' + ')||'—';
  this.readout.textContent=`Expected: ${names(this.expected)} · Pressed: ${names(this.held)}`;
 }
}
root.PianoScoreKeyboard=ScoreKeyboard;
})(typeof globalThis!=='undefined'?globalThis:this);
