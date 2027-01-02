# v.py name [script line rim] : header as a reader sees it, plus a close crop
import sys; sys.path.insert(0,'/home/claude/work/hol')
from comp import *
n=sys.argv[1]; kw=dict(zip(('script','line','rim'),sys.argv[2:5])); page(f'out/{n}.png',f'out/c_{n}.png',logo_im=logo(**kw)); big=page(f'out/{n}.png',None,logo_im=logo(**kw),scale=2)
im=Image.open(f'out/c_{n}.png'); x=int(sys.argv[5]) if len(sys.argv)>5 else 0; z=big.crop((x*2,200,x*2+1440,460)); s=Image.new('RGB',(1440,305+266),'#888'); s.paste(im,(0,0)); s.paste(z,(0,311)); s.save('out/v.png')
