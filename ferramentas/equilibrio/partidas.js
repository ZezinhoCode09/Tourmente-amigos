// node partidas.js <w> <W> <de> <ate>  uma linha JSON por partida; continua de onde parou
const fs=require('fs');fs.mkdirSync('out',{recursive:true});const C=require('./medidor.js');const [,,w,W,DE,ATE]=process.argv.map(Number);
const FA=Object.keys(C.FACTIONS),HE=Object.keys(C.HEROES),COMB=[];for(const h of HE)for(const f of FA)COMB.push([h,f]);
const VIVE=2; // verificações de bug a cada N passos
function match(i,opt={}){const K=opt.core||C,seed=50000+i,rx=K.mulberry(seed^0x5bd1e995),emits=[];
 const g=new K.Game({rand:K.mulberry(seed),emit(){}});const foco=i%COMB.length,cs=[COMB[foco]];for(let k=1;k<8;k++)cs.push(COMB[Math.floor(rx()*COMB.length)]);
 const pos=Math.floor(rx()*8);[cs[0],cs[pos]]=[cs[pos],cs[0]];
 for(let k=0;k<8;k++){g.slots[k]=g.newPlayer(k,'B'+k,cs[k][1],true);g.slots[k].hero=cs[k][0]}
 const R={i,seed,foco:pos,c:cs.map(x=>x.join('+')),b:[],bug:[],sells:0,dur:[]};const bug=(t,x)=>{if(R.bug.length<40)R.bug.push([g.step,t,x])};
 const ss=g.sellSquad;g.sellSquad=function(p,c){const x=ss.call(g,p,c);if(x)R.sells++;return x};
 let now=0;g.start(0);R.mods=g.mods;R.pves=g.pves;let guard=0;
 while(g.phase!=='end'&&guard++<200){
  if(g.phase==='prep'){const s=C.SCHEDULE[g.step];
   for(const p of g.slots){const n={};for(const c of Object.values(p.cells))n[c]=(n[c]||0)+1;for(const k in p.squads)if(n[k]!==p.squads[k])bug('batalhao sem quadrado',[p.pid,k,p.squads[k],n[k]]);for(const k in p.champs)if(n['c:'+k]!==p.champs[k])bug('campeao sem quadrado',[p.pid,k]);if(p.gold<0||p.blood<0)bug('saldo negativo',[p.pid,p.gold,p.blood])}
   if(s.t==='final'&&s.r===0){R.seeds=g.br.seeds.slice();R.preB=g.slots.map(p=>p.blood+Object.entries(p.champs).reduce((a,[k,n])=>a+C.CHAMP[k].cost*n,0));}
   if(s.t==='vs'&&s.r===7){R.gfim=g.slots.map(p=>p.gold)}
   now=g.deadline;g.update(now);continue}
  if(g.phase==='battle'){const B=g.battle,s=C.SCHEDULE[g.step];const inf=B.arenas.map(a=>K.semMedir?null:C.medir(a));const ev=B.arenas.map(()=>({}));let st=0;const cards=B.arenas.map(()=>[null,null]),pets=[],parado=new Map();
   while(!B.done){B.step(C.DT);st++;
    B.arenas.forEach((a,ai)=>{for(const e of a.ev){ev[ai][e.k]=(ev[ai][e.k]||0)+1;if(e.k==='spell'&&e.h==='igor')cards[ai][e.side]=e.card===1?(e.txt.includes('ataque')?'atk':'vida'):['tropa','','ouro','sangue'][e.card];if(e.k==='spell'&&e.h==='pet')pets.push([ai,e.side,e.txt.slice(9)])}a.ev.length=0;
     if(st%20===0&&!a.done)for(const u of a.units){if(u.dead)continue;if(!(u.x===u.x&&u.z===u.z&&u.hp===u.hp))bug('NaN',[u.s.name]);if(Math.abs(u.x)>a.plat.hx+.01||Math.abs(u.z)>a.plat.hz+.01)bug('fora da arena',[u.s.name,u.x,u.z]);
       if(!u.s.heal&&!(u.stun>0)){let q=parado.get(u);const mov=!q||Math.abs(q.x-u.x)+Math.abs(q.z-u.z)>1||u.dry<1;if(mov)parado.set(u,{x:u.x,z:u.z,n:0});else if(++q.n===10&&a.t<a.furyT+30)(R.par=R.par||{})[u.s.name]=((R.par||{})[u.s.name]||0)+1}}});
    if(st>4000){bug('luta sem fim');break}}
   now+=st*50;
   const antes=g.slots.map(p=>[p.blood,p.gold,p.petUsed]);const mu=g.mu,kk=B.arenas.map(a=>Object.assign({},a.kills));
   g.finishBattle(now);
   B.arenas.forEach((a,ai)=>{const m=inf[ai]&&inf[ai].fim();const d=a.sides.map((S,si)=>{if(S.pid<0)return null;const p=g.slots[S.pid],D=B.spec.arenas[ai].sides[si];return{p:S.pid,o:D.order,obj:D.obj&&p.objRes?[D.obj,p.objRes]:0,used:S.used?1:0,card:cards[ai][si],army:C.armyPts({faction:D.faction,squads:D.squads}),sq:D.squads,ch:s.t==='final'?D.champs:0,up:D.upg,cells:0,surv:Math.round(a.survivors(si)),rem:Math.round(a.remaining(si)),own:S.own0,gain:p.gain,kills:p.kills,comp:p.comp,fix:p.eco?p.eco.fix:0,sv:p.eco?p.eco.surv:0,steal:p.eco?p.eco.steal:0,m:m&&m[si]}});
    if(inf[ai]&&inf[ai].nan)bug('dano NaN');
    const r={t:s.t,r:s.r,k:mu[ai]&&mu[ai].k,mod:B.spec.arenas[ai].mod,pve:B.spec.arenas[ai].pve,w:a.winner,T:Math.round(a.t*10)/10,fu:a.t>a.furyT?1:0,to:!a.peas&&a.t>=(a.final?90:C.MAX_T)?1:0,ev:ev[ai],s:d};if(a.peas){r.m1=m&&m[1];if(a.boss)r.boss=1-Math.max(0,a.boss.hp)/a.boss.max}R.b.push(r)});
   if(pets.length)R.b[R.b.length-1].pets=pets.map(([ai,si,t])=>[B.arenas[ai].sides[si].pid,t,B.arenas[ai].winner===si?1:0]);
   if(opt.specs)opt.specs(i,g.step,s,B.spec,B.arenas.map(a=>a.winner));
   if(s.t==='vs')(R.tot=R.tot||[]).push(g.slots.map(p=>p.bloodTotal));continue}
  now=g.deadline;g.update(now)}
 if(guard>=200)bug('partida sem fim');
 R.min=+(now/60000).toFixed(2);R.ch=g.champion;R.place=g.slots.map(p=>p.place);R.pts=g.slots.map(p=>p.pts);R.wins=g.slots.map(p=>p.wins);R.blood=g.slots.map(p=>p.bloodTotal);R.left=g.slots.map(p=>p.blood);R.pet=g.slots.map(p=>p.petUsed?1:0);
 if(R.place.slice().sort().join()!=='1,2,3,4,5,6,7,8')bug('lugares repetidos',R.place);return R}
module.exports={match,COMB};
if(require.main===module){const f=`out/m${w}.jsonl`,done=new Set(fs.existsSync(f)?fs.readFileSync(f,'utf8').split('\n').filter(Boolean).map(l=>JSON.parse(l).i):[]);const sp=fs.openSync(`out/s${w}.jsonl`,'a');
 for(let i=DE;i<ATE;i++)if(i%W===w&&!done.has(i)){const buf=[];const r=match(i,{specs:(i,st,s,spec,wn)=>{if(s.t!=='bonus')buf.push(JSON.stringify({i,st,spec,wn}))}});fs.writeSync(sp,buf.join('\n')+'\n');fs.appendFileSync(f,JSON.stringify(r)+'\n')}}
