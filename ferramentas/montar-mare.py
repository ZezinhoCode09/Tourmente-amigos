# Monta o segundo atlas de personagens (Maré Primordial). O primeiro, arte.js, já está quase no limite de 4096 pixels.
# uso: python3 -I montar-mare.py <pasta com os pacotes descompactados, um por subpasta> <saída mare.js> [conferencia.png]
# Peixe-Diabo ainda não tem desenho próprio: sai da Traíra recolorida, com a isca luminosa. Quando a arte chegar, ponha-a em Anglerfish/ com os nomes de PECAS.
import sys,base64,io,json,glob,os
from PIL import Image,ImageDraw
import numpy as np
SRC,OUT=sys.argv[1:3];CONF=sys.argv[3] if len(sys.argv)>3 else None
CW,CH=256,224
def achar(*t):
  c=[p for p in sorted(glob.glob(SRC+'/**/*.png',recursive=True)) if all(x.lower() in p.lower() for x in t)]
  if not c: raise SystemExit('não achei '+' '.join(t))
  return c[0]
def cells(p):
  im=Image.open(p).convert('RGBA');a=np.array(im);a[a[...,3]<8]=0;im=Image.fromarray(a)
  return [im.crop((i*CW,0,i*CW+CW,CH)) for i in range(im.width//CW)]
# chave do jogo: (pasta, prefixo do arquivo, {ação: final do nome})
PECAS={
 'sapo':('Frog_Fish_Goblin','Frog_Fish_Goblin_',{'idle':'Idle','walk':'Walk','atk':'Attack','hurt':'Hurt_Recover','cast':'Special_Leap'}),
 'cusp':('Archerfish_Humanoid','Archerfish_Humanoid_',{'idle':'Idle','walk':'Walk','atk':'Attack','hurt':'Hurt_Recover'}),
 'trai':('Trahira_de_Guerra','Trahira_',{'idle':'Idle','walk':'Walk','atk':'Attack','hurt':'Hurt_Recover','dash':'Flank_Dash'}),
 'casc':('Turtle_Warrior','Turtle_Warrior_',{'idle':'Idle','walk':'Walk','atk':'Attack','hurt':'Hurt_Recover'}),
 'xmar':('Eel_Shaman','EelShaman_',{'idle':'Idle','walk':'Walk','atk':'Attack','hurt':'Hurt_Recover','cast':'Special_Cast'}),
 'cach':('Sperm_Whale_Beast','Sperm_Whale_Beast_',{'idle':'Idle','walk':'Walk','atk':'Attack','hurt':'Hurt_Recover','cast':'Special_Roar'}),
 'sace':('Octopus_Priest','Octopus_Priest_',{'idle':'Idle','walk':'Walk','atk':'Attack','hurt':'Hurt_Recover','cast':'Special_Cast'}),
 'naga':('leviat','M',{'idle':'2-leviata-repouso','walk':'3-leviata-andar','atk':'4-leviata-ataque','hurt':'5-leviata-dano','cast':'6-leviata-especial'}),
}
FX={'sapo':('Frog_Fish_Goblin_Effects',),'cusp_p':('Archerfish_Humanoid_Water_Jet',),'cusp_i':('Archerfish_Humanoid_Splash_Impact',),
 'trai':('Trahira_de_Guerra','Effects_Slash'),'trai_a':('Trahira_Effects_Flank_Water',),'casc':('Turtle_Warrior_Effects_Combined',),
 'xmar_p':('EelShaman_Effects_Water_Orb_Flight',),'xmar_i':('EelShaman_Effects_Water_Orb_Impact',),'xmar_h':('EelShaman_Effects_Healing_Spiral',),
 'cach':('Sperm_Whale_Beast_Ground_Splash',),'cach_s':('Sperm_Whale_Beast_Sonar_Fear_Rings',),
 'sace_p':('Octopus_Priest_Water_Orb_Flight',),'sace_i':('Octopus_Priest_Water_Orb_Impact',),'sace_h':('Octopus_Priest_Healing_Wave',),
 'naga':('M10-leviata-impacto',),'naga_o':('M9-leviata-onda',),'diab_s':('M8-leviata-terror',)}
def rampa(im,cores,forca=1.0):
  """troca a paleta pela rampa de cores, guardando a luz de cada pixel"""
  a=np.array(im).astype(float);l=(a[...,:3]@[.3,.59,.11]);on=a[...,3]>0
  C=np.array(cores,float);t=(l/255).clip(0,1)*(len(C)-1);i=np.minimum(t.astype(int),len(C)-2);f=(t-i)[...,None]
  n=C[i]*(1-f)+C[i+1]*f;a[...,:3]=np.where(on[...,None],a[...,:3]*(1-forca)+n*forca,a[...,:3]);return Image.fromarray(a.clip(0,255).astype(np.uint8))
def luz(im):
  a=np.array(im).astype(float);return (a[...,:3]@[.3,.59,.11])[a[...,3]>128].mean()
def clarear(im,k):
  a=np.array(im).astype(float);a[...,:3]*=k;return Image.fromarray(a.clip(0,255).astype(np.uint8))
def isca(im,fase):
  """haste e isca luminosa do Peixe-Diabo, presas no alto da cabeça (o lado direito do corpo)"""
  A=np.array(im)[...,3]>128;ys,xs=np.where(A);y0=ys.min();h=ys.max()-y0
  top=A[y0:int(y0+h*.45)];fx=int(np.where(top)[1].max());bx=fx-30;col=np.where(A[:,bx])[0];by=int(col.min())+3
  im=im.copy();d=ImageDraw.Draw(im);px=fx+6+[0,2,3,1][fase];py=max(9,by-26+[0,1,3,2][fase]);pts=[]
  for k in range(13): t=k/12;pts.append((bx*(1-t)**2+2*(bx+8)*t*(1-t)+px*t*t,by*(1-t)**2+2*(by-44)*t*(1-t)+py*t*t))
  d.line(pts,fill=(24,14,34,255),width=5);d.line(pts,fill=(96,70,124,255),width=2)
  for r,c in((8,(20,58,60,255)),(6,(64,196,170,255)),(3,(232,255,190,255))): d.ellipse((px-r,py-r,px+r,py+r),fill=c)
  return im
uni={}
for k,(pasta,pre,ac) in PECAS.items(): uni[k]={s:cells(achar(pasta,(pre if k!='naga' else '/M')+n+'.png' if k!='naga' else 'M'+n+'.png')) for s,n in ac.items()}
# a Traíra veio mais escura andando do que parada: iguala a luz de cada quadro à do quadro parado
ref=luz(uni['trai']['idle'][0])
for s in uni['trai']: uni['trai'][s]=[clarear(c,min(1.45,max(.8,ref/luz(c)))) for c in uni['trai'][s]]
VIOLETA=[(8,5,14),(38,24,56),(78,52,104),(128,92,150),(186,160,196),(232,222,226)]
if glob.glob(SRC+'/Anglerfish*'): uni['diab']={s:cells(achar('Anglerfish',n+'.png')) for s,n in {'idle':'Idle','walk':'Walk','atk':'Attack','hurt':'Hurt_Recover','cast':'Special_Cast'}.items()}
else:
  T=uni['trai'];uni['diab']={s:[isca(rampa(c,VIOLETA,.88),i) for i,c in enumerate(T[o])] for s,o in {'idle':'idle','walk':'walk','atk':'atk','hurt':'hurt','cast':'atk'}.items()}
fx={n:cells(achar(*t,'.png')) for n,t in FX.items()}
ORBE=[(10,4,18),(52,24,84),(112,62,160),(180,130,214),(240,226,255)]
for p in 'pi': fx['diab_'+p]=[rampa(c,ORBE) for c in fx['sace_'+p]]
fx['diab_s']=[rampa(c,ORBE,.6) for c in fx['diab_s']]
imgs=[];meta=[];seen={}
def add(im,ox,oy,s=1.0):
  bb=im.getbbox() or (0,0,1,1);im=im.crop(bb);ox+=bb[0];oy+=bb[1];key=(im.tobytes(),im.size,ox,oy)
  if key in seen: return seen[key]
  w,h=im.size;p=im if s==1 else im.convert('RGBa').resize((max(1,round(w*s)),max(1,round(h*s))),Image.LANCZOS).convert('RGBA')
  imgs.append(p);meta.append([w,h,ox,oy]);seen[key]=len(imgs)-1;return seen[key]
ch={};fm={}
for k,st in uni.items():
  a=np.array(st['idle'][0])[...,3]>40;ys,xs=np.where(a);x0=int(np.median(xs));base=int(ys.max())+1;h=base-int(ys.min());w=int(xs.max()-xs.min())
  # o chão é o mesmo em todos os quadros do pacote; por isso a âncora é fixa e o salto sai do chão de verdade
  ch[k]={'u':round(min(.025,3.0/max(h,.85*w)),5),**{s:[add(c,-x0,-base) for c in v] for s,v in st.items()}}
def union(cs):
  b=[c.getbbox() for c in cs if c.getbbox()];return min(x[0] for x in b),min(x[1] for x in b),max(x[2] for x in b),max(x[3] for x in b)
for n,cs in fx.items():
  x0,y0,x1,y1=union(cs);cx=(x0+x1)/2;fm[n]={'w':x1-x0,'h':y1-y0,'f':[add(c,-cx,-y1,.75) for c in cs]}
W=4096;P=3;x=y=P;sh=0;pos={}
for i in sorted(range(len(imgs)),key=lambda i:-imgs[i].height):
  w,h=imgs[i].size
  if x+w+P>W: x=P;y+=sh+P*2;sh=0
  pos[i]=(x,y);x+=w+P*2;sh=max(sh,h)
H=(y+sh+P+3)//4*4;at=Image.new('RGBA',(W,H))
for i,q in pos.items(): at.paste(imgs[i],q)
a=np.array(at)
for _ in range(2):  # sangra a cor da borda (evita contorno escuro)
  vz=(a[...,3]==0)&(a[...,:3].sum(2)==0)
  for dy,dx in((0,1),(0,-1),(1,0),(-1,0)): r=np.roll(a,(dy,dx),(0,1));m=vz&(r[...,:3].sum(2)>0);a[m,:3]=r[m,:3];vz&=~m
at=Image.fromarray(a);b=io.BytesIO();at.save(b,'WEBP',quality=90,method=6)
M={'w':W,'h':H,'fr':[[*pos[i],*imgs[i].size,*meta[i]] for i in range(len(imgs))],'ch':ch,'fx':fm}
with open(OUT,'w',encoding='utf-8') as f:
  f.write('// segundo atlas de personagens: Maré Primordial (feito por ferramentas/montar-mare.py). Mesmo formato de arte.js\n')
  f.write('window.ARTE2_META='+json.dumps(M,separators=(',',':'))+';\nwindow.ARTE2_SRC="data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()+'";\n')
print(W,H,len(imgs),'quadros',round(len(b.getvalue())/1e6,2),'MB',{k:v['u'] for k,v in ch.items()})
if CONF:
  L=[(k,s,st) for k,v in uni.items() for s,st in v.items()];S=Image.new('RGBA',(4*128*4,(len(L)+3)//4*112),(104,110,100,255));D=ImageDraw.Draw(S)
  for n,(k,s,st) in enumerate(L):
    for i,c in enumerate(st[:4]): S.alpha_composite(c.resize((128,112)),(n%4*512+i*128,n//4*112))
    D.text((n%4*512+2,n//4*112+2),k+' '+s,fill='yellow')
  S.convert('RGB').save(CONF)
