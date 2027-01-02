from PIL import Image
a=Image.open('/home/claude/work/hol/out/v_a.png'); b=Image.open('/home/claude/work/hol/out/v_b.png'); s=Image.new('RGB',(1440,a.height+b.height+10),'#333'); s.paste(a,(0,0)); s.paste(b,(0,a.height+10)); s.save('/home/claude/work/hol/out/v2.png')
