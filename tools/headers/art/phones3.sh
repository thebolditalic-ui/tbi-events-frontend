cd /home/claude/work/hol; while ! grep -q PHONE2DONE out/phones2.log; do sleep 2; done; while ! grep -q ALLDONE5 out/phones.log; do sleep 2; done
B=/home/claude/work/bl/bin/python; run(){ $B $1.py out=/home/claude/work/hol/out/$2.png "crop=[377,1063]" phone=1 scale=1.5 "${@:3}" 2>&1 | grep -E 'SECS|rror:|Trace' ; }
run wax m/wax0 samples=32 view=Standard; run wax m/wax0_la samples=32 view=Standard city=la
python3 flames.py out/m/wax0.png out/m/hanukkah.png sf phone; python3 flames.py out/m/wax0_la.png out/m/hanukkah_la.png la phone
python3 flames.py out/w/wax0.png out/w/hanukkah.png sf wide; python3 flames.py out/w/wax0_la.png out/w/hanukkah_la.png la wide
echo PHONE3DONE
