cd /home/claude/work/hol; B=/home/claude/work/bl/bin/python; run(){ $B $1.py out=/home/claude/work/hol/out/$2.png "crop=[377,1063]" phone=1 scale=1.5 "${@:3}" 2>&1 | grep -E 'SECS|rror:|Trace' ; }
run bridge m/bridge samples=32 view=AgX exp=0.14
run ladies m/ladies samples=28 view=Standard
run clover m/clover samples=24 view=Standard
run pie m/pie samples=28 view=Standard
run knit m/knit samples=24 view=Standard
run wax m/wax0 samples=32 view=Standard
run pie m/pie_la samples=28 view=Standard city=la
run knit m/knit_la samples=24 view=Standard city=la
run wax m/wax0_la samples=32 view=Standard city=la
echo PHONEDONE
$B wax.py out=/home/claude/work/hol/out/w/wax0.png wide=1 scale=1.5 samples=32 view=Standard 2>&1 | grep -E 'SECS|rror:|Trace'
$B wax.py out=/home/claude/work/hol/out/w/wax0_la.png wide=1 scale=1.5 samples=32 view=Standard city=la 2>&1 | grep -E 'SECS|rror:|Trace'
echo ALLDONE5
