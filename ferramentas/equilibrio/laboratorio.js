// node laboratorio.js <lutas por confronto> [facção em foco] [rodadas, ex.: 1,4,7,F] [ajustes em JS, ex.: "q('sapo').dmg=12"]
// Exércitos montados pelo próprio robô, rodada a rodada, sem jogar a partida inteira: mede números novos em cerca de 1 minuto. F = final com campeões
const {fork}=require('child_process');
const OURO=[100,200,325,475,650,850,1150],MELH=[0,0,1,1,2,2,3];
if(process.send){require(process.env.CORE||'../../core.js');const C=globalThis.Core;
 const q=k=>{for(const f of Object.values(C.FACTIONS))for(const s of f.squads)if(s.k===k)return Object.assign(s.u,{})},sq=k=>{for(const f of Object.values(C.FACTIONS))for(const s of f.squads)if(s.k===k)return s},c=k=>C.CHAMP[k],u=k=>C.UPG[k];
 const exercito=(fac,rod,rnd,pid,san)=>{const g=new C.Game({rand:rnd,emit(){},opts:{obj:false}}),p=g.slots[pid]=g.newPlayer(pid,'x',fac,true);p.hero=['miguel','igor','axe'][Math.floor(rnd()*3)];const fin=rod==='F',R=fin?7:rod;
  for(let r=1;r<=R;r++){g.step=C.SCHEDULE.findIndex(s=>s.t==='vs'&&s.r===r);p.gold=OURO[r-1]-(r>1?OURO[r-2]:0)+(p.gold||0);p.blood=0;g.botThink(p)}
  p.upg=C.FACTIONS[fac].upg.map(x=>x.k).sort(()=>rnd()-.5).slice(0,MELH[R-1]);
  if(fin){g.step=C.SCHEDULE.findIndex(s=>s.t==='final');p.gold=0;p.blood=san;g.botThink(p)}
  return{pid,faction:fac,hero:p.hero,squads:p.squads,cells:p.cells,upg:p.upg,champs:p.champs,order:p.order,obj:'',merc:'',auto:true}};
 process.on('message',({N,w,W,foco,rods,aj})=>{if(aj)eval(aj);const FA=Object.keys(C.FACTIONS),o={};let id=0;const inc=(k,v)=>{const x=o[k]=o[k]||[0,0];x[0]+=v;x[1]++};
  for(const a of FA)for(const b of FA){if(a===b||(foco?a!==foco:FA.indexOf(a)>FA.indexOf(b)))continue;for(const rod of rods)for(let n=0;n<N;n++){const s=C.mulberry(n*31+rods.length*0+(rod==='F'?8:rod)*1009+7);if(id++%W!==w)continue;
   const san=6000+Math.floor(s()*2500),A=exercito(a,rod,s,0,san),B=exercito(b,rod,s,1,san),t=n%2,ar=new C.Battle({seed:n*77+5,arenas:[{plat:0,final:rod==='F',late:rod==='F'||rod>5,sides:t?[B,A]:[A,B]}]});
   while(!ar.done){ar.step(C.DT);ar.arenas[0].ev.length=0}const z=ar.arenas[0],v=z.winner<0?.5:(z.winner===0)===!t?1:0;const L=rod==='F'?'final':'r'+rod;
   for(const [x,y,k,P] of [[a,b,v,A],[b,a,1-v,B]]){inc((rod==='F'?'finais ':'rodadas ')+x,k);inc(L+' '+x,k);inc((rod==='F'?'F ':'vs ')+x+'>'+y,k);if(!foco||x===foco){inc('ordem '+x+':'+P.order,k);if(rod==='F')for(const ch in P.champs)inc('campeao '+ch,k)}}}}
  process.send(o)})}
else{const W=4,a=process.argv,o={};let on=W;const rods=(a[4]||'1,2,3,4,5,6,7,F').split(',').map(x=>x==='F'?x:+x);
 for(let w=0;w<W;w++){const c=fork(__filename);c.on('message',m=>{for(const k in m){const x=o[k]=o[k]||[0,0];x[0]+=m[k][0];x[1]+=m[k][1]}c.kill();if(!--on){const g={};for(const k of Object.keys(o).sort()){const [p,r]=k.split(' ');(g[p]=g[p]||[]).push(r+' '+(100*o[k][0]/o[k][1]).toFixed(1)+(p==='campeao'||p==='ordem'?'('+o[k][1]+')':''))}for(const k in g)console.log(k.padEnd(8),g[k].join(' | '))}});c.send({N:+a[2]||10,w,W,foco:a[3]&&a[3]!=='-'?a[3]:'',rods,aj:a[5]||''})}}
