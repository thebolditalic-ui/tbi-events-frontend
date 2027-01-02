# the 15, in order, with the logo colors and menu-bar start each one needs
import sys; sys.path.insert(0,'/home/claude/work/hol')
from comp import *
P=lambda c,op,ry=150,rx=330,cy=112:(720,cy,rx,ry,c,op)
T=[ # key, name, file, bar, (script,line,rim), pool, shadow
('denim','Raw denim','denim',176,('#FFF3D9','#F2A65A','#080f2a'),P('#070d24',.45),True),
('ladies','Painted Ladies','ladies',176,('#FFF6E2','#F7C45F','#05222b'),None,True),
('parrots','Wild parrots','parrots',182,None,None,False),
('bridge','International Orange','bridge',178,('#FFF6E2','#FFD98A','#4a1206'),None,True),
('tide','Ocean Beach','tide',200,('#FFFFFF','#FFE29A','#062b35'),None,False),
('lion','Lunar New Year','lion',176,('#FFF6DF','#FFD257','#3a0208'),P('#4a040c',.50),True),
('valentine','Valentine’s Day','valentine',180,('#FFF1EC','#FFC2CC','#2c0009'),P('#4a0614',.35),False),
('clover','St. Patrick’s Day','clover',168,('#FFFDEE','#FFD95C','#06260f'),P('#06260f',.38),True),
('pride','Pride','pride',170,('#FFFFFF','#FFF3C4','#24042c'),P('#1c0424',.30),True),
('fourth','Fourth of July','fourth',173,('#FFF6E0','#FFD27A','#0a1030'),None,True),
('halloween','Halloween','halloween',190,('#FFF6E0','#FFE08A','#2a0a02'),P('#3a1004',.45),False),
('pie','Thanksgiving','pie',180,('#FFF8EA','#FFD98A','#3a1403'),None,True),
('knit','Christmas','knit',180,('#FFF6E6','#FFD873','#3a0610'),P('#4a0712',.30),True),
('hanukkah','Hanukkah','hanukkah',170,('#FFF8EA','#FFD98A','#060c2c'),None,True),
('mirror','New Year’s','mirror',172,('#FFFFFF','#FFD98A','#120a1c'),P('#0d0716',.74),True)]
def one(t,scale=1,city='sf',sfx=''):
    k,n,f,bar,l,pool,sh=t; lg=Image.open(H+f'live/img/logo-{city}.png').convert('RGBA') if l is None else logo(city,*l); im=page(f'out/{f}{sfx}.png',None,bar=bar,city=city,logo_im=lg,pool=pool,sh=({} if sh else None) if sh else None,scale=scale)
    if sh: im=page(f'out/{f}{sfx}.png',None,bar=bar,city=city,logo_im=lg,pool=pool,sh={'dy':4,'blur':4.5,'op':.30},scale=scale)
    if k=='parrots': im=im.convert('RGBA'); im.alpha_composite(Image.open('out/parrots_top.png').convert('RGBA').resize((1440*scale,250*scale),Image.LANCZOS)); im=im.convert('RGB')
    return im
if __name__=='__main__':
    for part,(a,b) in enumerate(((0,8),(8,15))):
        s=Image.new('RGB',(1200,(b-a)*226),'#FFF6E6')
        for i,t in enumerate(T[a:b]): im=one(t).crop((0,0,1440,263)); s.paste(im.resize((1200,219),Image.LANCZOS),(0,i*226))
        s.save(f'out/all{part+1}.png')
