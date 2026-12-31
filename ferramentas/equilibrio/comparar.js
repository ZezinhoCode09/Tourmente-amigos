// mesma luta, mesma semente, trocando UMA coisa no lado testado. node comparar.js <w> <W> <tipo>
const fs=require('fs'),C=require('./medidor.js');const [,,w,W,TIPO,LIM]=process.argv;
const L=[];for(const f of fs.readdirSync('out').filter(x=>/^s\d.jsonl$/.test(x)))for(const l of fs.readFileSync('out/'+f,'utf8').split('\n'))if(l)try{L.push(JSON.parse(l))}catch(e){}
L.sort((a,b)=>a.i-b.i||a.st-b.st);const seen=new Set();
const roda=(ar,seed)=>{const B=new C.Battle({seed,arenas:[ar]}),a=B.arenas[0];let card=null;while(!B.done){B.step(C.DT);for(const e of a.ev)if(e.k==='spell'&&e.side===0&&e.h==='igor')card=e.card===1?(e.txt.includes('ataque')?'atk':'vida'):['tropa','','ouro','sangue'][e.card];a.ev.length=0}
 const v=[a.remaining(0),a.remaining(1)];return{w:a.winner===0?1:a.winner<0?.5:0,v0:v[0]/Math.max(1,ar.V0),v1:v[1]/Math.max(1,ar.V1),t:a.t,card}};
const val=d=>C.armyPts(d);const G=C.GRID;
const layout=(d,k)=>{const o=Object.assign({},d,{cells:{}});const it=Object.entries(d.cells).map(([c,v])=>[+c,v]).sort((a,b)=>a[0]-b[0]);const rng=v=>{const u=v.slice(0,2)==='c:'?C.CHAMP[v.slice(2)].u:C.FACTIONS[d.faction].squads.find(q=>q.k===v).u;return u.range};
 const usar=(v,cols,rows)=>{for(const col of cols)for(const r of rows){const c=r*G.cols+col;if(o.cells[c]===undefined){o.cells[c]=v;return}}for(let c=0;c<C.NCELLS;c++)if(o.cells[c]===undefined){o.cells[c]=v;return}};
 const cen=[5,6,4,7,3,8,2,9,1,10,0,11],larg=[0,11,3,8,5,6,1,10,2,9,4,7],flan=[0,11,1,10,2,9,3,8,4,7,5,6];
 for(const [,v] of it){const r=rng(v),mel=r<2,sie=r>=12;
  if(k==='centro')usar(v,mel?[0,1,2]:sie?[6,7,5]:[3,4,5],cen);
  if(k==='larga')usar(v,mel?[0,1,2]:sie?[6,7,5]:[3,4,5],larg);
  if(k==='funda')usar(v,mel?[4,5]:sie?[7,6]:[6,7],cen);
  if(k==='colada')usar(v,mel?[0,1]:[1,2,3],cen);
  if(k==='flancos')usar(v,mel?[0,1,2]:sie?[6,7,5]:[3,4,5],mel?flan:cen);
  if(k==='invertida')usar(v,mel?[4,5,3]:[0,1,2],cen);}
 return o};
const VAR={ordem:{var:['agr','form','prot'],f:(d,v)=>Object.assign({},d,{order:v})},
 heroi:{var:['nenhum','miguel','igor','axe'],f:(d,v)=>Object.assign({},d,{hero:v})},
 forma:{var:['centro','larga','funda','colada','flancos','invertida'],f:layout},
 merc:{var:['','aux','racao','amolar'],f:(d,v)=>Object.assign({},d,{merc:v})},
 upg:{var:['nenhuma','u0','u1','u2'],f:(d,v)=>Object.assign({},d,{upg:v==='nenhuma'?[]:[C.FACTIONS[d.faction].upg[+v[1]].k]})},
 mod:{var:Object.keys(C.MODS),f:(d)=>d,ar:v=>({mod:v})},
 // +100 de Ouro da mesma tropa: quanto cada tropa melhora um exército já montado
 tropa:{var:['base','0','1','2','3','4'],f:(d,v)=>{if(v==='base')return d;const q=C.FACTIONS[d.faction].squads[+v],o=Object.assign({},d,{cells:Object.assign({},d.cells),squads:Object.assign({},d.squads)});const n=d._n||(d._n=0);for(let k=0;k<Math.max(1,Math.round(240/q.cost));k++){const c=C.autoCell(o,q);if(c<0)break;o.cells[c]=q.k;o.squads[q.k]=(o.squads[q.k]||0)+1}return o}}};
const X=VAR[TIPO],out=`out/x_${TIPO}_${w}.jsonl`;const fd=fs.openSync(out,'w');let n=0,k=0;
for(const l of L){const id=l.i+'-'+l.st;if(seen.has(id))continue;seen.add(id);if(l.spec.kind!=='vs')continue;const r=C.SCHEDULE[l.st].r;if(TIPO==='upg'&&r<4||TIPO==='mod'&&r<3||r<2)continue;
 const ai=(l.i+l.st)%l.spec.arenas.length;if(k++%W!=w)continue;if(n++>=+LIM)break;const ar=l.spec.arenas[ai],s=(l.i%2)?[ar.sides[1],ar.sides[0]]:ar.sides;const res={r,f:s[0].faction,g:s[1].faction,h:s[0].hero,sq:s[0].squads,sg:s[1].squads,V:val(s[0]),VG:val(s[1]),x:{}};
 for(const v of X.var){const a=Object.assign({},ar,{sides:[Object.assign({},X.f(s[0],v),{pid:0,auto:true,obj:''}),Object.assign({},s[1],{pid:1,auto:true,obj:''})],V0:val(s[0]),V1:val(s[1])},X.ar?X.ar(v):{});const q=roda(a,l.spec.seed);res.x[v]=[q.w,+q.v0.toFixed(3),+q.v1.toFixed(3),+q.t.toFixed(1),q.card]}
 fs.writeSync(fd,JSON.stringify(res)+'\n')}
