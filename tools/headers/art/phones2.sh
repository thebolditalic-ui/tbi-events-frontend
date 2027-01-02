cd /home/claude/work/hol; while ! grep -q PHONEDONE out/phones.log; do sleep 2; done
B=/home/claude/work/bl/bin/python; run(){ $B $1.py out=/home/claude/work/hol/out/$2.png "crop=[377,1063]" phone=1 scale=1.5 "${@:3}" 2>&1 | grep -E 'SECS|rror:|Trace' ; }
run knit m/knit samples=24 view=Standard
run knit m/knit_la samples=24 view=Standard city=la
run ladies m/ladies samples=28 view=Standard
echo PHONE2DONE
