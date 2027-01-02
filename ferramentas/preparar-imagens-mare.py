# Separa, dos pacotes da Maré Primordial, as imagens N* que encaixar-imagens.py espera (piso, enfeites, bichos, emblema e melhorias).
# uso: python3 -I preparar-imagens-mare.py <pasta com os pacotes descompactados> <pasta imagens-novas>
import sys,glob,os,shutil
from PIL import Image,ImageDraw
import numpy as np
SRC,OUT=sys.argv[1:3];N=Image.NEAREST
def achar(*t): return [p for p in sorted(glob.glob(SRC+'/**/*.png',recursive=True)) if all(x in p for x in t)][0]
def abrir(*t): return Image.open(achar(*t)).convert('RGBA')
for a,b in (('01_Seabed_Floor','N1-piso-submarino'),('02_Coral_Clusters','N2-corais'),('03_Coral_House','N3-casa-de-coral'),('04_Kelp_Seaweed','N4-algas'),('05_Pearl_Clam','N5-ostra'),('06_Small_Fish','N6-peixe'),('07_Jellyfish','N7-agua-viva'),('08_Small_Crab','N8-caranguejo')):
  shutil.copyfile(achar('undersea/',a),f'{OUT}/{b}.png')
for a,b in (('_D02_','N9-totem-das-mares'),('_D17_','N10-arco-aquatico'),('_D14_','N11-estandarte-aquatico'),('_D18_','N12-esqueleto-de-baleia'),('_B16_','N13-pedra-de-mangue')):
  i=abrir('Uniformizados',a);i.resize((1024,1024),N).save(f'{OUT}/{b}.png')
# bolhas: 4 tamanhos
b=Image.new('RGBA',(64,64));d=ImageDraw.Draw(b)
for n,r in enumerate((5,7,9,12)):
  x,y=n%2*32+16,n//2*32+16;d.ellipse((x-r,y-r,x+r,y+r),fill=(96,190,200,70),outline=(170,236,236,255));d.rectangle((x-r//2,y-r//2-1,x-r//2+1,y-r//2),fill=(244,255,255,255))
b.resize((1024,1024),N).save(f'{OUT}/N14-bolhas.png')
# emblema: medalhão com a onda do Leviatã
onda=abrir('M9-leviata-onda').crop((768,0,1024,224));onda=onda.crop(onda.getbbox())
e=Image.new('RGBA',(200,200));d=ImageDraw.Draw(e)
for r,c in((96,(20,14,18)),(92,(226,214,186)),(84,(150,128,98)),(80,(20,14,18)),(76,(16,62,74)),(64,(22,82,94))): d.ellipse((100-r,100-r,100+r,100+r),fill=c+(255,))
for k in range(8):
  x,y=100+88*np.cos(k*np.pi/4+.39),100+88*np.sin(k*np.pi/4+.39);d.ellipse((x-6,y-6,x+6,y+6),fill=(206,92,78,255),outline=(20,14,18,255))
e.alpha_composite(onda,(100-onda.width//2,160-onda.height));e.resize((1000,1000),N).save(f'{OUT}/N20-emblema-mare.png')
# melhorias: bocarra, cardume e espiral de cura
m=Image.new('RGBA',(768,256));t=abrir('Trahira_de_Guerra','Trahira_Attack').crop((100,55,200,135));t=t.crop(t.getbbox());t=t.resize((t.width*2,t.height*2),N);m.alpha_composite(t,(128-t.width//2,128-t.height//2))
p=abrir('undersea/','06_Small_Fish').crop((0,0,512,512));p=p.crop(p.getbbox());p=p.resize((round(p.width*.8),round(p.height*.8)),N)
for x,y in((0,8),(96,62),(10,128)): m.alpha_composite(p,(262+x,50+y))
c=abrir('EelShaman_Effects_Healing_Spiral').crop((768,0,1024,224));c=c.crop(c.getbbox());c=c.resize((round(c.width*1.5),round(c.height*1.5)),N);m.alpha_composite(c,(640-c.width//2,128-c.height//2))
m.resize((1536,512),N).save(f'{OUT}/N21-melhorias-mare.png')
