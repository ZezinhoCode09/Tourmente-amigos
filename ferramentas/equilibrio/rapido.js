// node rapido.js <partidas> [semente inicial] [processos]  só bots, sem medidores: vitórias por facção, confronto, rodada, final e títulos
const {fork}=require('child_process'),path=require('path');
if(process.send){require(process.env.CORE||'../../core.js');const C=globalThis.Core,FA=Object.keys(C.FACTIONS),HE=Object.keys(C.HEROES);
 process.on('message',({de,ate})=>{for(let i=de;i<ate;i++){const rx=C.mulberry(i*7919+13),g=new C.Game({rand:C.mulberry(70000+i),emit(){}});
   const ord=[];while(ord.length<8){const l=FA.slice();while(l.length)ord.push(l.splice(Math.floor(rx()*l.length),1)[0])}
   for(let k=0;k<8;k++){g.slots[k]=g.newPlayer(k,'B'+k,ord[k],true);g.slots[k].hero=HE[Math.floor(rx()*3)]}
   const R={i,f:g.slots.map(p=>p.faction),h:g.slots.map(p=>p.hero),b:[]};let now=0;g.start(0);
   for(let n=0;n<200&&g.phase!=='end';n++){if(g.phase==='battle'){const B=g.battle,s=C.SCHEDULE[g.step];while(!B.done){B.step(C.DT);for(const a of B.arenas)a.ev.length=0}
      if(s.t!=='bonus')B.arenas.forEach((a,ai)=>{const q=B.spec.arenas[ai].sides;R.b.push([s.t,s.r,q[0].pid,q[1].pid,a.winner,Math.round(a.t),s.t==='final'&&s.r===0?[q[0].champs,q[1].champs]:0])});
      now+=60000;g.finishBattle(now)}else{now=g.deadline;g.update(now)}}
   R.ch=g.champion;process.send(R)}process.send('fim')})}
else{const [,,N=100,DE=0,W=4]=process.argv.map(Number);const L=[];let on=W;
 for(let w=0;w<W;w++){const c=fork(__filename);c.on('message',m=>{if(m==='fim'){c.kill();if(!--on)fim()}else L.push(m)});c.send({de:DE+Math.round(N*w/W),ate:DE+Math.round(N*(w+1)/W)})}
 const pc=(a,b)=>b?(100*a/b).toFixed(1):'-';
 function fim(){const o={};const inc=(k,v)=>{const x=o[k]=o[k]||[0,0];x[0]+=v;x[1]++};
  for(const R of L){R.f.forEach((f,p)=>{inc('titulo '+f,R.ch===p?1:0);inc('titulo '+R.h[p],R.ch===p?1:0)});
   for(const [t,r,a,b,w,T,ch] of R.b)for(const [me,ot,si] of [[a,b,0],[b,a,1]]){const v=w===si?1:w<0?.5:0,f=R.f[me],g=R.f[ot];if(f!==g){inc((t==='vs'?'rodadas ':'finais ')+f,v);inc(t+' '+f+'>'+g,v);if(t==='vs')inc('r'+r+' '+f,v)}if(t==='vs')inc('heroi '+R.h[me],v);if(ch)for(const k in ch[si])inc('quartas com '+k,v)}}
  console.log(L.length+' partidas');const g={};for(const k of Object.keys(o).sort()){const [a,...b]=k.split(' ');(g[a]=g[a]||[]).push(b.join(' ')+' '+pc(...o[k])+(a==='titulo'||a==='quartas'?'('+o[k][1]+')':''))}
  for(const k in g)console.log(k.padEnd(8),g[k].join(' | '))}}
