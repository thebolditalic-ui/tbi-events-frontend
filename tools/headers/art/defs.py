# every header theme in one place: names, colors, and the small choices that differ. SF first, then LA.
# main = buttons, drop caps, quote bars · foot = footer · line = hairlines · ico = phone menu icon · btn/ring = search button · bar = where white starts behind the picture
C=lambda main,foot,line,btn,ring,bar,ico='#FFF3D9',cream='#FFF3D9':dict(main=main,foot=foot,line=line,btn=btn,ring=ring,bar=bar,ico=ico,cream=cream)
K='#1E1B1B'
LOOKS=[
('parrots','Parrots on a wire','year',{'sf':C('#1C6E3B','#10301F','#B98B3E','#E2412F','#98251A',182,K)}),
('rooftops','Parrots on white Victorians','year',{'sf':C('#1C6E3B','#10301F','#B98B3E','#E2412F','#98251A',100,K)}),
('steiner','Parrots on painted ladies','year',{'sf':C('#1C6E3B','#10301F','#B98B3E','#E2412F','#98251A',100,K)}),
('denim','Raw denim','year',{'sf':C('#1F3A6E','#0C1630','#B97A3C','#F2A65A','#A85F22',176)}),
('ladies','Painted Ladies','year',{'sf':C('#0F4350','#08262E','#B98B3E','#F7C45F','#A9792A',176,K)}),
('bridge','International Orange','year',{'sf':C('#A83410','#38110A','#B9824A','#FFD98A','#8E3A12',178)}),
('tide','Ocean Beach','year',{'sf':C('#0E5A66','#062B35','#6F9EA0','#FFE29A','#B98B3E',176)}),
('lion','Lunar New Year','holiday',{'sf':C('#B3121D','#3A0208','#B98B3E','#FFD257','#9A6512',180),'la':C('#4A1F8F','#1A0636','#B98B3E','#FFD257','#9A6512',180)}),
('valentine','Valentine’s Day','holiday',{'sf':C('#A3122B','#2C0009','#C98A94','#FFC2CC','#A83A50',180),'la':C('#B0235A','#4A0420','#D08CA6','#FFC2CC','#A83A50',180)}),
('clover','St. Patrick’s Day','holiday',{'sf':C('#17683A','#06260F','#9AAE6E','#FFD95C','#8D6F18',168),'la':C('#17683A','#06260F','#9AAE6E','#FFD95C','#8D6F18',168)}),
('pride','Pride','holiday',{'sf':C('#7A2E9E','#24042C','#B08AC4','#FFF3C4','#7A3FA0',170),'la':C('#7A2E9E','#24042C','#B08AC4','#FFF3C4','#7A3FA0',170)}),
('fourth','Fourth of July','holiday',{'sf':C('#1C2F6B','#0A1030','#B98B3E','#FFD27A','#A8752A',177),'la':C('#3A2A78','#120828','#B98B3E','#FFD27A','#A8752A',177)}),
('pie','Thanksgiving','holiday',{'sf':C('#8E3F0E','#3A1403','#C08A4A','#FFD98A','#9A5A1E',178),'la':C('#5B2384','#1E0730','#C08A4A','#FFD98A','#9A5A1E',178)}),
('knit','Christmas','holiday',{'sf':C('#9E0F24','#0A3A20','#B98B3E','#FFD873','#98701C',180),'la':C('#0B6670','#04343A','#D98BAA','#FFE08A','#98701C',180)}),
('hanukkah','Hanukkah','holiday',{'sf':C('#1E3FA8','#060C2C','#8FA3D0','#FFD98A','#9A6A24',170),'la':C('#45209E','#0F0528','#A890D0','#FFD98A','#9A6A24',170)}),
('mirror','New Year’s','holiday',{'sf':C('#3B3350','#120A1C','#A59BB5','#FFD98A','#8A6A2E',172),'la':C('#7A5412','#1C0F08','#B98B3E','#FFD98A','#8A6A2E',172)}),
]
if __name__=='__main__':
    def L(h):
        v=[int(h[i:i+2],16)/255 for i in (1,3,5)]; v=[x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in v]; return .2126*v[0]+.7152*v[1]+.0722*v[2]
    cr=lambda a,b:(max(L(a),L(b))+.05)/(min(L(a),L(b))+.05)
    for k,n,t,c in LOOKS:
        for city,d in c.items(): print(f"{k:10s}{city}  button text {cr(d['main'],d['cream']):5.1f}   on the cream page {cr(d['main'],'#FFF6E6'):5.1f}   footer text {cr(d['foot'],d['cream']):5.1f}   glass on search {cr(d['btn'],'#3B3A3A'):4.1f}", '  <-- low' if min(cr(d['main'],d['cream']),cr(d['foot'],d['cream']))<4.5 else '')
