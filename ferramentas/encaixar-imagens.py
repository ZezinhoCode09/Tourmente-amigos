# Encaixa no jogo as imagens feitas com os prompts (grupos B a G).
# uso: python3 encaixar-imagens.py <pasta das imagens> <saída cenario.js> [conferencia.png]
# Aceita a pasta incompleta: o que faltar continua com o desenho antigo. Tamanhos e grades vêm de itens.json.
import sys,os,re,json,io,base64
from PIL import Image,ImageDraw
import numpy as np
from scipy import ndimage as nd
SRC,OUT=sys.argv[1:3];CONF=sys.argv[3] if len(sys.argv)>3 else None
ITENS=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'itens.json'),encoding='utf-8'))
avisos=[]
def aviso(it,t): avisos.append(it['id']+' ('+it['nome']+'): '+t)
def achar():
  fs=[os.path.join(r,f) for r,_,q in os.walk(SRC) for f in q if re.search(r'\.(png|webp|jpe?g)$',f,re.I) and 'ficha' not in f.lower() and not f.startswith('.') and '__MACOSX' not in r]
  o={}
  for it in ITENS:
    b=it['arq'][:-4].lower();num=re.match(r'[a-z]\d+',b).group()
    c=[f for f in fs if os.path.splitext(os.path.basename(f))[0].lower()==b]
    if not c and it['id'][-1] not in 'ab': c=[f for f in fs if re.match(num+r'(?!\d)',os.path.basename(f).lower())]
    if not c and it['id'][-1] in 'ab': c=[f for f in fs if b.split('-')[1] in os.path.basename(f).lower()]
    if len(c)>1: aviso(it,'mais de um arquivo; usei '+os.path.basename(sorted(c)[0]))
    if c: o[it['id']]=sorted(c)[0]
  return o
def recortar(im,it):
  """devolve RGBA com o fundo limpo, venha ele transparente, em cor chapada ou com o xadrez falso desenhado"""
  a=np.array(im.convert('RGBA')).astype(np.int16);al=a[...,3]
  if (al<16).mean()>.03:
    al[al>=236]=255;al[al<14]=0;return a.astype(np.uint8)
  rgb=a[...,:3];h,w=al.shape;e=max(2,w//200)
  b=np.concatenate([rgb[:e].reshape(-1,3),rgb[-e:].reshape(-1,3),rgb[:,:e].reshape(-1,3),rgb[:,-e:].reshape(-1,3)])
  med=np.median(b,0);sat=med.max()-med.min()
  if sat>110:  # cor chapada (magenta ou verde): tira também os buracos de dentro
    d=np.abs(rgb-med).sum(2);bg=d<130
    borda=nd.binary_dilation(bg,iterations=2)&~bg
    hi=med>128;esp=(rgb[...,hi].min(2)-rgb[...,~hi].max(2)).clip(0)  # sobra da cor do fundo na beirada
    for c in np.where(hi)[0]: rgb[...,c]=np.where(borda&(esp>12),rgb[...,c]-esp,rgb[...,c])
    a[...,3]=np.where(bg,0,255)
    if (np.abs(b-med).sum(1)<130).mean()<.8: aviso(it,'o fundo não é uma cor só; confira o recorte')
  else:  # branco, preto ou xadrez: tira só o que encosta na borda
    qs=(b//24).astype(int);u,n=np.unique(qs,axis=0,return_counts=True);top=u[np.argsort(-n)][:4]*24+12
    m=np.zeros((h,w),bool)
    for c in top: m|=np.abs(rgb-c).sum(2)<48
    lb,_=nd.label(m);t=np.unique(np.concatenate([lb[0],lb[-1],lb[:,0],lb[:,-1]]));bg=np.isin(lb,t[t>0]);a[...,3]=np.where(bg,0,255)
    aviso(it,'veio sem transparência; recortei pela borda, confira o contorno')
  return a.clip(0,255).astype(np.uint8)
def limpar(a):
  """apaga sujeirinha solta, bem menor que o desenho"""
  lb,n=nd.label(a[...,3]>40)
  if n>1:
    s=nd.sum(np.ones(lb.shape),lb,range(1,n+1));ruim=np.where(s<max(6,s.max()*.0004))[0]+1
    a[np.isin(lb,ruim)]=0
  return a
def cortes(perfil,n):
  """linhas de corte perto da divisão ideal, onde há menos desenho"""
  T=len(perfil);r=[0]
  for i in range(1,n):
    c=T*i/n;f=int(T/n*.2);lo=int(c-f);p=perfil[lo:int(c+f)+1];m=np.where(p==p.min())[0];r.append(lo+int(m[np.argmin(abs(m-f))]))
  return r+[T]
def quadros(a,it):
  c,r=it['grade'];A=a[...,3]>40;H,W=A.shape;ys=cortes(A.sum(1),r);o=[]
  for j in range(r):
    L=A[ys[j]:ys[j+1]];xs=cortes(L.sum(0),c)
    for i in range(c):
      if len(o)<it['n']: o.append((a[ys[j]:ys[j+1],xs[i]:xs[i+1]].copy(),(W*(i+.5)/c-xs[i],H*(j+.5)/r-ys[j])))
      if i and L[:,xs[i]].sum()>2: aviso(it,f'os quadros {len(o)-1} e {len(o)} se encostam')
  if any((q[...,3]>40).sum()<30 for q,_ in o): aviso(it,f'esperava {it["n"]} desenhos em {c} colunas x {r} linhas e achei quadro vazio')
  return o
def caixa(q):
  ys,xs=np.where(q[...,3]>40)
  return (0,0,1,1) if not len(xs) else (int(xs.min()),int(ys.min()),int(xs.max())+1,int(ys.max())+1)
def emendar(a,it,eixos=(1,)):
  """faz as bordas encaixarem: costura as pontas pelo caminho de menor diferença"""
  for ax in eixos:
    v=a.astype(float) if ax==1 else a.astype(float).transpose(1,0,2)
    W=v.shape[1];passo=np.abs(v[:,1:]-v[:,:-1]).mean();emenda=np.abs(v[:,0]-v[:,-1]).mean()
    if emenda<=passo*1.7+1: continue
    o=W//7;A=v[:,W-o:];B=v[:,:o];d=((A-B)**2).sum(2);C=d.copy()
    for y in range(1,len(C)):
      p=np.pad(C[y-1],1,constant_values=1e18);C[y]+=np.minimum(np.minimum(p[:-2],p[1:-1]),p[2:])
    x=int(C[-1].argmin());m=np.zeros(d.shape)
    for y in range(len(C)-1,-1,-1):
      if y<len(C)-1: lo=max(0,x-1);x=lo+int(C[y,lo:x+2].argmin())
      m[y]=np.clip((np.arange(o)-x)/3+.5,0,1)
    s=v[:,:W-o].copy();s[:,:o]=A*(1-m[...,None])+B*m[...,None]
    a=s if ax==1 else s.transpose(1,0,2)
  return a.clip(0,255).astype(np.uint8)
def acalmar(a,it):
  """piso: tira manchas grandes de luz (que virariam xadrez ao repetir) e segura o contraste"""
  v=a.astype(float);l=v.mean(2);g=nd.gaussian_filter(l,min(l.shape)/7,mode='wrap');v*=((l.mean()/g.clip(8))**.8)[...,None]
  l=v.mean(2);s=l.std()
  if s>30: aviso(it,'contraste alto para um piso; suavizei');v=v.mean((0,1))+(v-v.mean((0,1)))*30/s
  if l.mean()>150: aviso(it,'piso claro demais, pode esconder as tropas')
  return v.clip(0,255).astype(np.uint8)
def menor(im,w,h): return im if im.size==(w,h) else im.convert('RGBa').resize((max(1,round(w)),max(1,round(h))),Image.LANCZOS).convert('RGBA')
def url(im,q=88):
  b=io.BytesIO();im.save(b,'WEBP',quality=q,method=5);return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
arq=achar();tex={};ui={};spr={};peças=[]
for it in ITENS:
  k=it['id']
  if k not in arq: continue
  im=Image.open(arq[k]);md=it['modo'];px=it['px'];W,H=im.size
  if abs(W/H/(it['tela'][0]/it['tela'][1])-1)>.12: aviso(it,f'proporção {W}x{H}, o pedido era {it["tela"][0]}x{it["tela"][1]}')
  if md=='chao':
    s=min(W,H);a=np.array(im.convert('RGB').crop(((W-s)//2,(H-s)//2,(W+s)//2,(H+s)//2)));a=acalmar(emendar(a,it,(1,0)),it)
    tex[k]={'src':url(Image.fromarray(a).resize((px,px),Image.LANCZOS)),'m':it['m'],'r':1}
  elif md in('faixa','parede'):
    if it['fundo']: a=limpar(recortar(im,it));x0,y0,x1,y1=caixa(a);a=a[y0:y1,x0:x1]
    else: a=np.array(im.convert('RGBA'))
    if md=='faixa' and it['fundo'] and x1-x0<W*.93: aviso(it,'o desenho não chegava às duas bordas; pode aparecer uma emenda')
    if md=='faixa': a=emendar(a,it)
    h,w=a.shape[:2];w2=max(4,round(w*px/h))
    tex[k]={'src':url(menor(Image.fromarray(a),w2,px)),'m':it['m'],'r':round(w/h,4)}
  elif md=='tela':
    im=im.convert('RGB');s=min(W/16,H/9);im=im.crop((round((W-16*s)/2),round((H-9*s)/2),round((W+16*s)/2),round((H+9*s)/2))).resize((1920,1080),Image.LANCZOS);ui[k]=url(im,80)
  elif md in('icone','logo'):
    qs=quadros(limpar(recortar(im,it)),it);P=it.get('partes') or ['']
    for (q,_),p in zip(qs,P):
      x0,y0,x1,y1=caixa(q);q=Image.fromarray(q[y0:y1,x0:x1]);s=px/(max(q.size) if md=='icone' else q.height);q=menor(q,q.width*s,q.height*s)
      if md=='icone': c=Image.new('RGBA',(px,px));c.paste(q,((px-q.width)//2,(px-q.height)//2));q=c
      ui[it.get('como',k)+(':'+p if p else '')]=url(q,92)
  else:
    if md=='chapa':
      a=np.array(im.convert('RGBA'));c,r=it['grade'];qs=[(a[H*j//r:H*(j+1)//r,W*i//c:W*(i+1)//c],None) for j in range(r) for i in range(c)]
    else: qs=quadros(limpar(recortar(im,it)),it)
    L=[]
    for q,cen in qs:
      x0,y0,x1,y1=caixa(q) if md!='chapa' else (0,0,q.shape[1],q.shape[0])
      A=q[...,3]>40
      if md in('objeto','carta','bicho'):  # apoio: base do desenho; meio: tronco embaixo (objeto) ou corpo (bicho)
        s=A[max(y0,int(y1-(y1-y0)*(.3 if md=='objeto' else 1))):y1];xs=np.where(s)[1]
        ax=float(np.median(xs)) if md=='bicho' and len(xs) else (float(xs.min()+xs.max())/2 if len(xs) else (x0+x1)/2);ay=y1
      elif md in('voa',): ys,xs=np.where(A);ax=float(np.median(xs)) if len(xs) else 0;ay=float(np.median(ys)) if len(ys) else 0
      elif md=='efeito': ax,ay=cen
      else: ax,ay=(x0+x1)/2,(y0+y1)/2
      L.append([q[y0:y1,x0:x1],x0-ax,y0-ay])
    alt=max((max(p.shape[:2]) if md in('deitado','chapa') else p.shape[0]) for p,_,_ in L) if md!='efeito' else max(max(-min(o[2] for o in L),max(o[2]+o[0].shape[0] for o in L))*2,max(max(abs(o[1]),abs(o[1]+o[0].shape[1])) for o in L)*2)
    s=min(1.0,px/alt);f=[]
    for p,ox,oy in L:
      h,w=p.shape[:2];q=menor(Image.fromarray(p),max(1,round(w*s)),max(1,round(h*s)));peças.append(q)
      f.append([len(peças)-1,round(w/alt,4),round(h/alt,4),round(ox/alt,4),round(oy/alt,4)])
    spr[k]={'m':it['m'],'fps':it.get('fps',0),'f':f}
    if px/alt>1.3: aviso(it,'imagem pequena; vai aparecer borrada de perto')
AW=2048 if sum(p.width*p.height for p in peças)<2.6e6 else 4096;P=3;x=y=P;sh=0;pos={}
for i in sorted(range(len(peças)),key=lambda i:-peças[i].height):
  w,h=peças[i].size
  if x+w+P>AW: x=P;y+=sh+P*2;sh=0
  pos[i]=(x,y);x+=w+P*2;sh=max(sh,h)
AH=(y+sh+P+3)//4*4;C={'w':AW,'h':AH,'tex':tex,'ui':ui,'spr':spr}
if AH>4096: avisos.append(f'atlas com {AH} de altura: alguns celulares só aceitam 4096')
if peças:
  at=Image.new('RGBA',(AW,AH))
  for i,q in pos.items(): at.paste(peças[i],q)
  a=np.array(at)
  for _ in range(2):  # sangra a cor da beirada para não nascer contorno escuro
    vz=(a[...,3]==0)&(a[...,:3].sum(2)==0)
    for d,e in((1,0),(-1,0),(1,1),(-1,1)): r=np.roll(a,d,e);m=vz&(r[...,:3].sum(2)>0);a[m,:3]=r[m,:3];vz&=~m
  C['src']=url(Image.fromarray(a),90)
  for v in spr.values():
    for f in v['f']: i=f[0];f[0:1]=[*pos[i],*peças[i].size]
with open(OUT,'w',encoding='utf-8') as f: f.write('// cenário, efeitos e ícones desenhados (feito por ferramentas/encaixar-imagens.py). O que não estiver aqui usa o desenho antigo do jogo.\nwindow.CENARIO='+json.dumps(C,separators=(',',':'))+';\n')
print(f'{len(arq)} de {len(ITENS)} imagens encaixadas, {os.path.getsize(OUT)/1e6:.1f} MB, atlas {AW}x{AH}')
print('Faltam:',', '.join(i['id'] for i in ITENS if i['id'] not in arq) or 'nada')
print('Avisos:'+''.join('\n - '+a for a in avisos) if avisos else 'Sem avisos.')
if CONF:  # folha para conferir os recortes: pisos repetidos 2x2 e tudo o mais sobre cinza
  ab=lambda s:Image.open(io.BytesIO(base64.b64decode(s.split(',')[1]))).convert('RGBA');q=[]
  for k,t in tex.items():
    i=ab(t['src']);c=Image.new('RGBA',(i.width*2,i.height*(2 if t['r']==1 else 1)));[c.paste(i,(x,y)) for x in(0,i.width) for y in range(0,c.height,i.height)];q.append((k,c))
  for k,v in spr.items(): q+=[(k+'.'+str(n+1),at.crop((f[0],f[1],f[0]+f[2],f[1]+f[3]))) for n,f in enumerate(v['f'])]
  q+=[(k,ab(s)) for k,s in ui.items()]
  T=150;N=10;S=Image.new('RGBA',(N*T,(len(q)+N-1)//N*(T+14)),(96,92,90,255));D=ImageDraw.Draw(S)
  for n,(k,i) in enumerate(q): i.thumbnail((T-8,T-8));X,Y=n%N*T,n//N*(T+14);S.alpha_composite(i,(X+4,Y+14));D.text((X+4,Y+1),k,fill='white')
  S.convert('RGB').save(CONF)
