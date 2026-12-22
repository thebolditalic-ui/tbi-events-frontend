# Worked example of a round's build step (round 50). Run it next to: live49.css and live49b.js (the theme's
# tbi-site.css and tbi-site.js exactly as the site serves them now) and s14.js (the new section 14).
# It writes the patched tbi-site.css / tbi-site.js to test with, and round50.json, the payload that
# tools/ghost-theme-round.js applies to the real theme zip in a signed-in Ghost admin tab.
import json,hashlib,sys
js=open('live49b.js',encoding='utf-8').read(); css=open('live49.css',encoding='utf-8').read()
MARK='§14  Weekly roundups'
assert js.count(MARK)==1
i=js.index(MARK); a=js.rfind('/* ====',0,i); assert a>0 and '§15' not in js[i:]
new14=open('s14.js',encoding='utf-8').read()
js2=js[:a]+new14

R=[]
R.append(("""/* Lists */
.post-template .main-content ul,
.post-template .main-content ol {
  margin-left: 2rem;
  font-size: 1.1rem;
}
""","""/* Lists: the same size as the story's paragraphs (they were 1.1rem until round 50, 2026-12-21). */
.post-template .main-content ul,
.post-template .main-content ol {
  margin-left: 2rem;
  font-size: 1.2rem;
}
/* The What It's Like facts card sets its own list type in §16. This keeps its list box the size it was. */
.post-template .main-content .tbi-wil-card ul,
.post-template .main-content .tbi-wil-card ol {
  font-size: 1.1rem;
  line-height: inherit;
}
"""))
R.append(("""  .post-template .main-content p {
    font-size: 1.18rem !important;
    line-height: 1.65 !important;
  }
}
""","""  .post-template .main-content p {
    font-size: 1.18rem !important;
    line-height: 1.65 !important;
  }
  .post-template .main-content ul,
  .post-template .main-content ol {
    font-size: 1.18rem;
    line-height: 1.65;
  }
  /* The theme's bullet dot, moved down 2px to sit on the taller line. The What It's Like card sets its own dot in §16,
     further down this file, and that rule wins because it comes later. */
  .post-template .main-content ul:not([class]) li::before {
    top: 14px;
  }
}
"""))
SEL=lambda tail,tags=("ul","ol"): ", ".join(".post-template .main-content.tbi-ru %s.%s%s"%(t,c,tail) for t in tags for c in ("tbi-ru-mid","tbi-ru-end"))
R.append((""".post-template .main-content.tbi-ru ul.tbi-ru-end { padding-left: 46px; font-family: var(--epcl-font-family); }
.post-template .main-content.tbi-ru ul.tbi-ru-end li { font-family: var(--epcl-font-family); font-size: 16px; line-height: 1.5; }
.post-template .main-content.tbi-ru ul.tbi-ru-end li + li { margin-top: 10px; }
""","""/* Round 50: a list inside a card is set like any list in a story: same type and size as the description, small dot,
   hanging indent. The class the script puts on the list switches off the theme's own bullet rule (it is written for
   lists with no class), so the dot is drawn again here. */
%s { padding-left: LISTPADpx; }
%s { padding-left: LISTOLpx; }
%s { position: relative; padding-left: 20px; list-style-type: none; }
%s { content: ""; position: absolute; left: 0; top: 14px; width: 4px; height: 4px; background: var(--epcl-text-color); border-radius: 50%%; }
%s { margin-top: LISTGAPpx; }
"""%(SEL("",("ul",)),SEL("",("ol",)),SEL(" li",("ul",)),SEL(" li::before",("ul",)),SEL(" li + li"))))
R.append(("""  .post-template .main-content.tbi-ru ul.tbi-ru-end { padding-left: 36px; }
""","""  %s { padding-left: LISTPADMpx; }
  %s { padding-left: LISTOLMpx; }
"""%(SEL("",("ul",)),SEL("",("ol",)))))
PAD,GAP,PADM=(sys.argv[1:4]+['40','12','18'])[:3] if len(sys.argv)>3 else ('40','12','18')
sub=lambda n: n.replace('LISTPADMpx',PADM+'px').replace('LISTPADpx',PAD+'px').replace('LISTGAPpx',GAP+'px').replace('LISTOLMpx',str(int(PADM)+22)+'px').replace('LISTOLpx',str(int(PAD)+22)+'px')
R=[(o,sub(n)) for o,n in R]
css2=css
for o,n in R:
    assert css2.count(o)==1,(css2.count(o),o[:60])
    css2=css2.replace(o,n)
open('tbi-site.js','w',encoding='utf-8',newline='').write(js2); open('tbi-site.css','w',encoding='utf-8',newline='').write(css2)
sha=lambda s: hashlib.sha256(s.encode('utf-8')).hexdigest()
json.dump({'js':{'mark':MARK,'section':new14,'sha_before':sha(js),'sha_after':sha(js2)},'css':{'replace':R,'sha_before':sha(css),'sha_after':sha(css2)}},open('round50.json','w',encoding='utf-8'),ensure_ascii=False)
print('js',len(js.encode()),'->',len(js2.encode()),'| css',len(css.encode()),'->',len(css2.encode()),'| payload',len(open('round50.json','rb').read()))
