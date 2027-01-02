cd /home/claude/work/hol; B=/home/claude/work/bl/bin/python; run(){ $B $1.py out=/home/claude/work/hol/out/$2.png "${@:3}" 2>&1 | grep -E 'SECS|rror:|Trace|line' | grep -v CUEW; }
run mirror mirror0 scale=1.5 samples=40 view=Standard exp=0.08 pw=1.08 && python3 glint.py out/mirror0.png out/mirror.png; echo M1
run mirror mirror0_la scale=1.5 samples=40 view=Standard exp=0.08 pw=1.35 city=la && python3 glint.py out/mirror0_la.png out/mirror_la.png; echo M2
run lion lion_la scale=1.5 samples=24 view=Standard city=la; echo ALLDONE4
