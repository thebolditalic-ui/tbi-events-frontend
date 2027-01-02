cd /home/claude/work/hol; while ! grep -q ALLDONE2 out/batch2.log; do sleep 2; done
B=/home/claude/work/bl/bin/python; run(){ $B $1.py out=/home/claude/work/hol/out/$2.png "${@:3}" 2>&1 | grep -E 'SECS|rror|Trace|line' | grep -v CUEW; }
run bridge bridge scale=1.5 samples=32 view=AgX "look=AgX - High Contrast" exp=0.25; echo B
run mirror mirror0 scale=1.5 samples=40 view=AgX "look=AgX - High Contrast" exp=0.3 && python3 glint.py out/mirror0.png out/mirror.png; echo M1
run bunting bunting scale=2 samples=32 view=Standard r=38 y0=176; echo BU
run lion lion scale=1.5 samples=24 view=Standard; echo L1
run mirror mirror0_la scale=1.5 samples=40 view=AgX "look=AgX - High Contrast" exp=0.3 city=la && python3 glint.py out/mirror0_la.png out/mirror_la.png; echo M2
run lion lion_la scale=1.5 samples=24 view=Standard city=la; echo ALLDONE3
