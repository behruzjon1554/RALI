#!/bin/bash
# PNG -> KTX2 (Basis Universal). Ishlatish: ktx.sh <png papka> <chiqish papka> <toktx yo'li> [nomlar]
T=$1; O=$2; K=$3; shift 3; mkdir -p $O; L="--t2 --genmipmap --threads 1"
for n in "$@"; do case $n in
 *_ch) $K $L --assign_oetf srgb --encode etc1s --clevel 2 --qlevel 210 $O/$n.ktx2 $T/$n.png & ;;
 *_nra) $K $L --assign_oetf linear --encode uastc --uastc_quality 1 --uastc_rdo_l 2.5 --zcmp 18 $O/$n.ktx2 $T/$n.png & ;;
 *) $K $L --assign_oetf srgb --encode uastc --uastc_quality 1 --uastc_rdo_l 1.5 --zcmp 18 $O/$n.ktx2 $T/$n.png & ;;
esac; [ $(jobs -r | wc -l) -ge 4 ] && wait -n; done; wait
