// carrega o core.js REAL do jogo e só acrescenta medidores (não muda sorteio nem números)
const fs=require('fs'),vm=require('vm');
let src=fs.readFileSync(__dirname+'/../../core.js','utf8');
const rep=(a,b)=>{if(src.split(a).length!==2)throw Error('gancho '+a.slice(0,50));src=src.replace(a,b)};
rep("best.hp = Math.min(best.max, best.hp + v);","if (this.M) this.M.heal(u, Math.min(best.max - best.hp, v), s.heal[0]); best.hp = Math.min(best.max, best.hp + v);");
rep("const e = o[j][1]; e.hp = ","const e = o[j][1]; if (this.M) this.M.heal(u, Math.min(e.max - e.hp, v), s.heal[0]); e.hp = ");
rep("if (s.lifesteal && !u.dead) u.hp","if (s.lifesteal && !u.dead && this.M) this.M.ls(u, Math.min(u.max - u.hp, d * s.lifesteal)); if (s.lifesteal && !u.dead) u.hp");
rep("  dmg(t, d, src, basic) {\n    if (t.dead) return;","  dmg(t, d, src, basic) {\n    if (t.dead) return; if (this.M) return this.M.dmg(this, t, d, src, basic); this.dmg0(t, d, src, basic);\n  }\n  dmg0(t, d, src, basic) {");
const c=vm.createContext({console,Math});vm.runInContext(src,c);const C=vm.runInContext('Core',c);
// limpo = o mesmo arquivo sem ganchos, para provar que medir não muda o resultado
C.limpo=()=>{const k=vm.createContext({console,Math});vm.runInContext(fs.readFileSync(__dirname+'/../../core.js','utf8'),k);return vm.runInContext('Core',k)};
const row=()=>({dep:0,dead:0,dmg:0,tk:0,kv:0,kn:0,heal:0,healT:0,ls:0,life:0,atkN:0,val:0,un:0});
C.medir=A=>{ // um medidor por arena; [lado] -> nome -> contadores
  const S=[{}, {}],g=(si,n)=>S[si][n]||(S[si][n]=row());
  const M=A.M={S,web:[0,0],thorn:[0,0],over:[0,0],
    heal(u,v,full){const r=g(u.side,u.s.name);r.heal+=v;r.healT+=full},ls(u,v){g(u.side,u.s.name).ls+=v},
    dmg(a,t,d,src,basic){const h=t.hp,sh=t.shield;a.dmg0(t,d,src,basic);const real=Math.max(0,h)-Math.max(0,t.hp)+(sh-t.shield);if(!(real>=0))M.nan=1;
      g(t.side,t.s.name).tk+=real;if(src&&src.s){const nm=src.s.name||'(poder)';if(src.side!==t.side||1){const r=g(src.side,nm);r.dmg+=real;src.did=1;if(t.dead){r.kn++;r.kv+=t.value}}}
      if(t.dead){const r=g(t.side,t.s.name);r.dead++;r.life+=a.t-t.born;t.cnt=1}}};
  const add=A.add;A.add=function(t,si,x,z){const u=add.call(A,t,si,x,z);const r=g(si,u.s.name);r.dep++;r.val+=u.value;(M.all=M.all||[]).push(u);return u};
  for(const u of A.units){const r=g(u.side,u.s.name);r.dep++;r.val+=u.value;(M.all=M.all||[]).push(u)}
  M.fim=()=>{for(const u of M.all){const r=g(u.side,u.s.name);if(!u.cnt)r.life+=A.t-u.born;if(!u.did)r.un++}
    A.sides.forEach((s,i)=>{for(const t of s.reserve){const r=g(i,t.s.name);r.res=(r.res||0)+1;r.val+=t.value}})
    for(const s of S)for(const k in s)for(const f in s[k])s[k][f]=Math.round(s[k][f]*10)/10;return S};
  return M};
module.exports=C;
