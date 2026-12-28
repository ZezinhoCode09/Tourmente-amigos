# monta o atlas. uso: python3 montar-atlas.py <pacote campeões descompactado> <pacote facções descompactado> <saída arte.js>
import sys,re,base64,io,json,glob,os
from PIL import Image
import numpy as np
SP,SP2,OUT=sys.argv[1:4]
NEW={'00':'merc','01':'cacr','02':'pala','03':'cata','04':'grif','05':'colo','06':'xama','07':'chef','08':'serp','09':'tita','10':'ritu','11':'lich','12':'abom','13':'drag','14':'fada','15':'cent','16':'urso','17':'anci','18':'miguel','19':'igor','20':'axe','21':'gata','22':'cao','23':'gatinho','24':'pastor','25':'salsicha','26':'siames','27':'malhado','28':'caopreto','29':'p0','30':'p1','31':'p2'}
SEQ={'IDLE':'idle','WALK':'walk','ATTACK':'atk','HURT':'hurt','CAST':'cast','CAST_1':'cast','CAST_2':'cast2','CELEBRATE':'joy'}
imgs=[];meta=[];seen={}
def add(im,ox,oy,s=1.0):
  # im: RGBA; ox,oy = canto sup. esq. relativo à âncora (x p/ direita, y p/ BAIXO), em px de origem
  bb=im.getbbox()
  if not bb: bb=(0,0,1,1)
  im=im.crop(bb);ox+=bb[0];oy+=bb[1]
  key=(im.tobytes(),im.size,ox,oy)
  if key in seen: return seen[key]
  w,h=im.size
  if s!=1: 
    p=im.convert('RGBa').resize((max(1,round(w*s)),max(1,round(h*s))),Image.LANCZOS).convert('RGBA');
  else: p=im
  imgs.append(p);meta.append([w,h,ox,oy]);seen[key]=len(imgs)-1
  return seen[key]
ch={};fx={}
def cells(p,cw=256):
  im=Image.open(p).convert('RGBA');a=np.array(im);a[a[...,3]<8]=0;im=Image.fromarray(a)
  return [im.crop((i*cw,r*224,i*cw+cw,r*224+224)) for r in range(im.height//224) for i in range(im.width//cw)]
def union(cs):
  b=[c.getbbox() for c in cs if c.getbbox()];return min(x[0] for x in b),min(x[1] for x in b),max(x[2] for x in b),max(x[3] for x in b)
for d in sorted(glob.glob(SP+'/0[1-4]*/**/',recursive=True)):
  if not os.path.exists(d+'IDLE.png'): continue
  k=NEW[os.path.basename(d[:-1])[:2]];idle=cells(d+'IDLE.png')[0].getbbox()
  w0,h0,base=idle[2]-idle[0],idle[3]-idle[1],idle[3]
  e={'u':round(3.0/max(h0,.85*w0),5)}
  for n,s in SEQ.items():
    if os.path.exists(d+n+'.png'): e[s]=[add(c,-128,-base) for c in cells(d+n+'.png')]
  ch[k]=e
  for p in sorted(glob.glob(d+'EFFECTS*.png')):
    n=k+{'EFFECTS.png':'','EFFECTS_1.png':'1','EFFECTS_2.png':'2'}[os.path.basename(p)]
    fx[n]=cells(p)
for a,n in(('Ataque','atk'),('Cura','heal'),('Protecao','prot'),('Velocidade','vel')):
  fx['ring_'+n]=cells(f'{SP}/05_Auras/{a}/GROUND_RING.png');fx['part_'+n]=cells(f'{SP}/05_Auras/{a}/PARTICLES.png')
# tropas básicas: a posição na célula varia de quadro a quadro, então alinha cada um pela mediana do corpo (x) e pelo pé (y)
TROOP={'Spearman':'lanc','Crossbowman':'best','Cuirassier':'cour','Cleric':'cler','Ballista':'bali','Raider':'saq','Axe_Thrower':'mach','Brute':'brut','Drum_Shaman':'tamb','Wolf_Rider':'lobo','Ghoul':'carn','Bone_Archer':'osso','Flesh_Golem':'golem','Necrologist':'necr','Specter':'espe','Huntress':'caca','Dryad':'dria','Bark_Guardian':'guar','Druid':'drui','Giant_Moth':'mari'}
SCALE={'cour':.019,'bali':.016,'lobo':.0195,'carn':.0235}
def body(im):
  a=np.array(im)[...,3]>8;ys,xs=np.where(a)
  rows=np.where(a.sum(1)>=10)[0]  # ignora sujeira de poucos pixels embaixo
  return int(np.median(xs)),int(rows.max())+1
for d in sorted(glob.glob(SP2+'/*/*/')):
  k=TROOP[os.path.basename(d[:-1])];cw=304 if k=='bali' else 256
  st={}
  for p in glob.glob(d+'*.png'):
    n=os.path.basename(p)[:-4]
    if n.endswith('EFFECTS'): fx[k+('_h' if 'HEAL' in n else '')]=cells(p,cw)
    for t in SEQ:
      if n.endswith('_'+t): st[SEQ[t]]=cells(p,cw)
  if k=='brut':
    for i,c in enumerate(fx[k]): a=np.array(c);a[:66]=0;fx[k][i]=Image.fromarray(a)
  ref,alt=st['idle'][0],st['idle'][1];h=lambda c:c.getbbox()[3]-c.getbbox()[1]
  if h(ref)>h(alt)*1.07:  # quadro de referência desenhado maior que a animação: usa o da animação
    st={n:[alt if c.tobytes()==ref.tobytes() else c for c in v] for n,v in st.items()};ref=alt
  fly=k in('espe','mari');b0=ref.getbbox();base=b0[3]
  e={'u':SCALE.get(k,round(min(.025,3.0/max(b0[3]-b0[1],.85*(b0[2]-b0[0]))),5))}
  if k=='espe': e['soft']=1
  for n,v in st.items():
    e[n]=[]
    for c in v:
      mx,by=body(c)
      if not fly: a=np.array(c);a[by:]=0;c=Image.fromarray(a)
      e[n].append(add(c,-mx,-(base if fly else by)))
  ch[k]=e
fx['cler_h']=fx['cler'][8:];fx['cler']=fx['cler'][:8]
fm={}
SPLIT=['cacr','cata','xama','serp','ritu','lich','drag','cent','fada1','best','cler','bali','mach','tamb','osso','necr','caca','dria','drui','mari']
def addfx(n,cs):
  x0,y0,x1,y1=union(cs);cx=(x0+x1)/2;s=.75
  fm[n]={'w':x1-x0,'h':y1-y0,'f':[add(c,-cx,-y1,s) for c in cs]}
for n,cs in fx.items():
  if n in SPLIT: addfx(n+'_p',cs[:4]);addfx(n+'_i',cs[4:])
  else: addfx(n,cs)
# empacota em prateleiras
W=4096;P=3;order=sorted(range(len(imgs)),key=lambda i:-imgs[i].height);x=y=P;sh=0;pos={}
for i in order:
  w,h=imgs[i].size
  if x+w+P>W: x=P;y+=sh+P*2;sh=0
  pos[i]=(x,y);x+=w+P*2;sh=max(sh,h)
H=(y+sh+P+3)//4*4
at=Image.new('RGBA',(W,H))
for i,q in pos.items(): at.paste(imgs[i],q)
a=np.array(at)
# sangra a cor da borda nos pixels transparentes (evita contorno escuro nos efeitos)
for _ in range(2):
  empty=(a[...,3]==0)&(a[...,:3].sum(2)==0)
  for dy,dx in((0,1),(0,-1),(1,0),(-1,0)):
    r=np.roll(a,(dy,dx),(0,1));m=empty&(r[...,:3].sum(2)>0);a[m,:3]=r[m,:3];empty&=~m
at=Image.fromarray(a)
b=io.BytesIO();at.save(b,'WEBP',quality=90,method=6)
fr=[[*pos[i],*imgs[i].size,*meta[i]] for i in range(len(imgs))]
M={'w':W,'h':H,'fr':fr,'ch':ch,'fx':fm}
with open(OUT,'w') as f:
  f.write('// arte desenhada embutida (funciona até abrindo o index.html direto do computador)\n// ARTE_META: fr = quadros [x,y,w,h no atlas, w,h de origem, deslocamento x,y até o pé]; ch = personagens; fx = efeitos e auras\n')
  f.write('window.ARTE_META='+json.dumps(M,separators=(',',':'))+';\nwindow.ARTE_SRC="data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()+'";\n')
print(W,H,len(imgs),len(b.getvalue())/1e6,{k:v['u'] for k,v in ch.items()});at.save('/tmp/atlas.png')
print({k:(v['w'],v['h'],len(v['f'])) for k,v in fm.items()})
