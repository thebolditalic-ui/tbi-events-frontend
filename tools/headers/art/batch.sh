cd /home/claude/work/hol; B=/home/claude/work/bl/bin/python; run(){ $B $1.py out=/home/claude/work/hol/out/$2.png view=Standard "${@:3}" 2>&1 | grep -E 'SECS|rror|Trace|line' | grep -v CUEW; }
run mirror mirror0 scale=1.5 samples=40 && python3 glint.py out/mirror0.png out/mirror.png; echo MIRROR
run lion lion scale=1.5 samples=32; run pie pie scale=1.5 samples=32; echo SFDONE
run mirror mirror0_la scale=1.5 samples=40 city=la && python3 glint.py out/mirror0_la.png out/mirror_la.png
run lion lion_la scale=1.5 samples=32 city=la; run pie pie_la scale=1.5 samples=32 city=la; run knit knit_la scale=1.5 samples=24 city=la
run wax wax0_la scale=1.5 samples=40 city=la && python3 flames.py out/wax0_la.png out/hanukkah_la.png la
run monster monster0_la scale=1.5 samples=24 city=la && python3 mouth.py out/monster0_la.png out/halloween_la.png
run satin satin_la scale=1.5 samples=32 col=#E8457F seed=9 && python3 -c "import laceon; laceon.go('out/satin_la.png','out/lace_r.png','out/valentine_la.png',y=155,hi=(255,120,140))"
echo ALLDONE
