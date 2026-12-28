#!/bin/zsh
# sheet.sh prefix cols rows start step width
cd "${0:h}/stills"; ls $1*.jpg | wc -l
ffmpeg -y -loglevel error -framerate 1 -pattern_type glob -i "$1*.jpg" -vf "scale=${6:-400}:-1,tile=$2x$3:padding=2" sheet_$1%d.jpg
ls sheet_$1*
