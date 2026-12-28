# Conserta o pacote "Itens extras" (27/12/2026): várias folhas vieram fatiadas na grade errada, com o nome de outro item.
# Cola as fatias de volta, corta cada desenho no lugar certo, limpa o fundo e salva com o nome correto.
# uso: python3 remontar-itens-extras.py <pasta do rar aberto> <pasta imagens-novas>
import sys,os
from PIL import Image
import numpy as np
from scipy import ndimage as nd
S,O=sys.argv[1:3];os.makedirs(O,exist_ok=True)
A=lambda n:np.array(Image.open(f'{S}/{n}.png').convert('RGBA'))
def folha(linhas):
  L=[]
  for l in linhas:
    p=[A(n) for n in l if n];h=p[0].shape[0];p+=[np.zeros((h,p[0].shape[1],4),np.uint8)]*(len(l)-len(p));L.append(np.concatenate([x[:h] for x in p],1))
  w=min(x.shape[1] for x in L);return np.concatenate([x[:,:w] for x in L])
def painel(f,c,r,i,j,m): h,w=f.shape[0]/r,f.shape[1]/c;return f[round(j*h)+m:round((j+1)*h)-m,round(i*w)+m:round((i+1)*w)-m].copy()
def alfa(a,lo,hi):
  a=a.copy();v=a[...,3].astype(float);a[...,3]=(np.clip((v-lo)/(hi-lo),0,1)*255).astype(np.uint8);return a
def furos(a,luz=222,cinza=16,mn=0):  # tira o branco do fundo que sobrou (também entre folhas e galhos)
  a=a.copy();c=a[...,:3].astype(int);b=(c.min(2)>luz)&(c.max(2)-c.min(2)<cinza)&(a[...,3]>0)
  lb,n=nd.label(b)
  if n:
    s=nd.sum(b,lb,range(1,n+1));b=np.isin(lb,np.where(s>=mn)[0]+1)
  a[nd.binary_dilation(b)&(c.min(2)>luz-45)]=0;return a
def halo(a,luz=172,passos=16):  # descasca o contorno esbranquiçado, de fora para dentro
  a=a.copy();c=a[...,:3].astype(int);cl=(c.min(2)>luz)&(c.max(2)-c.min(2)<62);a[a[...,3]<90]=0;v=a[...,3]==0
  v=nd.binary_dilation(v,iterations=passos,mask=v|cl);a[v]=0;a[...,3]=np.where(v,0,255);return a
def branco(a,luz=226):  # fundo branco cheio: tira o que se liga à borda e os vãos grandes de dentro
  a=a[7:-7,7:-7].copy();c=a[...,:3].astype(int);b=(c.min(2)>luz)&(c.max(2)-c.min(2)<18);lb,n=nd.label(b)
  s=nd.sum(b,lb,range(1,n+1));k=set(np.unique(np.concatenate([lb[0],lb[-1],lb[:,0],lb[:,-1]])))|{i+1 for i in range(n) if s[i]>45 and (c[lb==i+1].min(1).mean()>240)}
  m=np.isin(lb,list(k-{0}));m|=nd.binary_dilation(m,iterations=2)&(c.min(2)>188)&(c.max(2)-c.min(2)<26);a[...,3]=np.where(m,0,255);return a
def remendo(a):  # apaga as manchas lisas em forma de octógono que o gerador deixou atrás do desenho
  a=a.copy();c=a[...,:3].astype(float);op=a[...,3]>0;v=np.zeros(op.shape)
  for k in range(3): m=nd.uniform_filter(c[...,k],5);v=np.maximum(v,nd.uniform_filter(c[...,k]**2,5)-m*m)
  l=c.mean(2);f=(v<9)&op&(l>50)&nd.binary_erosion(op,iterations=2);lb,n=nd.label(f)
  if not n: return a
  s=nd.sum(f,lb,range(1,n+1));f=np.isin(lb,np.where(s>400)[0]+1);tot=0
  lb,n=nd.label(f)
  for i in range(1,n+1):
    r=lb==i
    if not (nd.binary_dilation(r,iterations=5)&~op).any(): continue
    cor=np.median(c[r],0);g=nd.binary_dilation(r,iterations=60,mask=op&((np.abs(c-cor).sum(2)<48)|r));g=nd.binary_dilation(g,iterations=2)&op&((l>60)|(np.abs(c-cor).sum(2)<48));a[g]=0;tot+=g.sum()
  print('   mancha lisa apagada:',tot,'px');return a
def separar(a,c,r):
  """cada desenho inteiro vai para a célula onde está o seu centro; o que atravessa duas células é cortado"""
  op=a[...,3]>40;H,W=op.shape;lb,n=nd.label(nd.binary_dilation(op,iterations=2));q=[np.zeros_like(a) for _ in range(c*r)]
  for i,sl in enumerate(nd.find_objects(lb)):
    m=(lb[sl]==i+1)&op[sl];cw=sl[1].stop-sl[1].start
    if m.sum()<4: continue
    if cw>W/c*1.35:
      for x in range(c): 
        x0,x1=round(x*W/c),round((x+1)*W/c);z=np.zeros(op.shape,bool);z[sl]=m;z[:,:x0]=0;z[:,x1:]=0;y=int(np.where(z)[0].mean()/H*r) if z.any() else 0;q[y*c+x][z]=a[z]
      continue
    ys,xs=np.where(m);x=min(c-1,int((xs.mean()+sl[1].start)/W*c));y=min(r-1,int((ys.mean()+sl[0].start)/H*r));d=q[y*c+x][sl];d[m]=a[sl][m]
  return q
def por(nome,a,c=1,r=1,qs=None,esticar=1):
  """grava numa grade folgada, mantendo a posição de cada desenho em relação ao centro da sua célula"""
  H,W=a.shape[:2];cw,ch=round(W/c),round(H/r);qs=qs or separar(a,c,r);P=round(cw*.35);D=Image.new('RGBA',((cw+2*P)*c,round((ch+2*P)*esticar)*r))
  for i,q in enumerate(qs):
    x,y=i%c,i//c;im=Image.fromarray(np.pad(q,((P,P),(P,P),(0,0)))).crop((x*cw,y*ch,x*cw+cw+2*P,y*ch+ch+2*P))
    if esticar!=1: im=im.resize((im.width,round(im.height*esticar)),Image.NEAREST)
    D.paste(im,(x*im.width,y*im.height))
  D.save(f'{O}/{nome}.png');print(nome,D.size)
def solto(nome,a): Image.fromarray(a).save(f'{O}/{nome}.png');print(nome,a.shape)
for n in ['B1-piso-castelo','B2-piso-arido','B3-piso-terras-mortas','B4-piso-floresta','B5-piso-fazenda','B6-piso-arena','B7-chao-do-mundo','B8-ponte','B9-lateral-de-pedra','G11-tela-inicial','G12-derrota','G12-vitoria']: Image.open(f'{S}/{n}.png').save(f'{O}/{n}.png')
# castelo e terra árida: nomes certos, fundo branco semitransparente
for n,c,r in [('C1-muralha-alta',1,1),('C2-mureta-castelo',1,1),('C4-portao',1,1),('C5-estandartes',2,1),('C7-tocha',4,1),('C8-duna',1,1),('C9-pedras-vermelhas',2,1),('C10-cactos',2,1),('C11-totem',1,1),('C12-tenda',1,1),('C13-fogueira',2,2),('C14-caveira-e-ossos',1,1)]:
  a=alfa(A(n),226,238)
  a=halo(a)
  if n in('C1-muralha-alta','C2-mureta-castelo'): solto(n,a[:,8:-8])
  elif n=='C9-pedras-vermelhas':  # as duas pedras se encostam: corta no vale entre elas, não no meio exato
    a=furos(a,mn=12);H,W=a.shape[:2];m=W//2;alt=(a[...,3]>40).sum(0);x=m-90+int(np.argmin(nd.uniform_filter1d(alt[m-90:m+90].astype(float),3)));print('vale',x,W)
    L,R=np.zeros_like(a),np.zeros_like(a);L[:,:m]=a[:,x-m:x] if x>=m else np.pad(a[:,:x],((0,0),(m-x,0),(0,0)));k=min(W-x,W-m);R[:,m:m+k]=a[:,x:x+k];por(n,a,2,1,[L,R])
  else: por(n,a if n=='C7-tocha' or n=='C13-fogueira' else furos(a,mn=12),c,r)
# já vieram certos
for n in ['C3-torre','C6-caixote','D2-coelho','E1-golpe','E4-critico','F1-carta-tropa','F2-carta-ataque','F3-carta-vida','F4-carta-ouro','F5-carta-sangue','G1-moeda','G2-sangue','G3-emblemas']:
  print(n);a=A(n);solto(n,remendo(a) if n[0] in 'DEG' and n!='G1-moeda' or n=='C3-torre' else a)
T=lambda a:alfa(a,150,214)
# terras mortas e arenas: folhas inteiras; do C20 em diante o conteúdo é o do C30 em diante
for n,o,c,r,e in [('C15-arvores-mortas',0,2,1,1),('C16-poca-de-lava',0,2,2,1.3),('C17-lapides',0,2,1,1),('C18-espinhos',0,1,1,1),('C19-pilha-de-ossos',0,1,1,1),('C20-pinheiros','C30-pilar-cristal',1,1,1),('C21-arvores-copa','C31-mureta-escura',1,1,1),('C22-arbustos','C32-cristal-gigante',4,1,1),('C23-cogumelos','C33-rochas-escuras',2,1,1),('C24-flores','C34-arvore-escura',1,1,1)]:
  a=T(A(n)[8:-8,8:-8]);solto(o,a) if o=='C31-mureta-escura' else por(o or n,a,c,r,esticar=e)
f=folha([['E2-sangue','E5-esquiva','E6-morte','E7-reforco','E8-furia'],['F6-chao-digital','F7-lentidao','F8-provocacao','F9-sangramento','F10-arranhao-duplo']])
for k,(n,c,r) in enumerate([('C20-pinheiros',2,1),('C21-arvores-copa',2,1),('C22-arbustos',2,1),('C23-cogumelos',2,1),('C24-flores',2,2),('C25-tronco',1,1)]): por(n,furos(T(painel(f,3,2,k%3,k//3,8)),205,14,6) if n!='C23-cogumelos' else T(painel(f,3,2,k%3,k//3,8)),c,r)
f=folha([['C26-cerca','C27-feno'],['C28-plantacao','C29-espantalho']])
for n,i,j in [('D1-cervo',0,0),('D3-fadinha',2,0),('D4-abutre',1,1),('D5-morcego',0,2),('D6-brasa',1,2)]:
  a=painel(f,3,3,i,j,7);a=T(a)
  if n=='D6-brasa':  # sem o brilho branco em volta
    c=a[...,:3].astype(int);a[(c.max(2)-c.min(2)<95)]=0
  por(n,a,2,2)
f=folha([['C30-pilar-cristal','C31-mureta-escura','C32-cristal-gigante'],['C33-rochas-escuras','C34-arvore-escura',None]])
solto('C26-cerca',T(painel(f,2,2,0,0,9)));por('C27-feno',furos(T(painel(f,2,2,1,0,9)),190,45));por('C28-plantacao',furos(T(painel(f,2,2,0,1,9)),195,30))
f=folha([['D1-cervo','D3-fadinha-ficha','D3-fadinha'],['D4-abutre-ficha','D4-abutre','D5-morcego-ficha'],['D5-morcego','D6-brasa',None]])
p=lambda i,j:T(painel(f,5,2,i,j,5))
por('E2-sangue',p(0,0),3,1,esticar=1.35);por('E5-esquiva',p(1,0),2,2);por('E6-morte',p(2,0),3,2);por('E7-reforco',p(3,0),3,2);por('E8-furia',p(4,0),4,2);por('F7-lentidao',p(1,1),2,2,esticar=1.15);por('F8-provocacao',p(2,1),2,2)
# chão digital: tira a moldura entre os 4 quadros
a=p(0,1);op=a[...,3]>60;q=[]
for y in (0,1):
  for x in (0,1):
    h,w=op.shape;s=(slice(y*h//2,(y+1)*h//2),slice(x*w//2,(x+1)*w//2));lb,_=nd.label(op[s]);sl=max(nd.find_objects(lb),key=lambda z:(z[0].stop-z[0].start)*(z[1].stop-z[1].start));q.append(Image.fromarray(a[s][sl]).convert('RGB').crop((2,2,sl[1].stop-sl[1].start-2,sl[0].stop-sl[0].start-2)).resize((256,256),Image.NEAREST))
D=Image.new('RGB',(512,512));[D.paste(z,(i%2*256,i//2*256)) for i,z in enumerate(q)];D.save(f'{O}/F6-chao-digital.png')
# sangramento e arranhão: a última fatia da folha não veio; completa a animação com os desenhos que estão inteiros
a=p(3,1);op=a[...,3]>60;lb,n=nd.label(op);g=[a[s]*(lb[s]==i+1)[...,None] for i,s in enumerate(nd.find_objects(lb)) if (lb==i+1).sum()>90];g.sort(key=lambda z:-z.shape[0]);print('gotas',[z.shape for z in g])
gota=Image.fromarray(g[0].astype(np.uint8));D=Image.new('RGBA',(400,400))
for k in range(4):
  for x,fase in ((45,0),(95,.5),(145,.25)): D.alpha_composite(gota,(k%2*200+x,k//2*200+20+int(((fase+k/4)%1)*105)))
D.save(f'{O}/F9-sangramento.png')
a=p(4,1);a[150:]=0;a[:, :][nd.binary_dilation(np.zeros(a.shape[:2],bool))]=0
q=separar(a[:a.shape[0]//2],2,1);g=[]
for z in q: ys,xs=np.where(z[...,3]>40);g.append(Image.fromarray(z[ys.min():ys.max()+1,xs.min():xs.max()+1]))
print('garras',[z.size for z in g]);D=Image.new('RGBA',(480,480));C=lambda im,k,dx=0:D.alpha_composite(im,(k%2*240+120+dx-im.width//2,k//2*240+120-im.height//2))
E=g[1].transpose(Image.FLIP_LEFT_RIGHT);C(g[0],0,-18);C(g[1],1,-18);C(g[1],2,-18);C(E,2,18);C(g[0].transpose(Image.FLIP_LEFT_RIGHT),3,18);C(g[0],3,-18);D.save(f'{O}/F10-arranhao-duplo.png')
# ícones e logo: fundo branco cheio
for n,c,r in [('G4-melhorias-ferro',3,1),('G5-melhorias-cinza',3,1),('G6-melhorias-palida',3,1),('G7-melhorias-verde',3,1),('G8-poderes',2,2),('G9-botoes',3,3),('G10-logo',1,1)]: por(n,branco(A(n)),c,r)
