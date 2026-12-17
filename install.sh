#!/bin/sh
# Huoxia-ES — instala la capa traducida sobre ~/.config/herdr-app, con respaldo previo.
# Uso:  ./install.sh            (o  HERDR_APP_HOME=/otra/ruta ./install.sh)
set -eu

HERE=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
DST="${HERDR_APP_HOME:-$HOME/.config/herdr-app}"
STAMP=$(date +%Y%m%d-%H%M%S)
BK="$DST/backups/huoxia-es-$STAMP"

mkdir -p "$DST" "$BK"

echo "== instalando en $DST (respaldo: $BK)"

# 1) respaldo de lo que se va a reemplazar
for p in layouts/huoxia.json layouts/huoxia-rose.json \
         themes/huoxia-day.json themes/huoxia-rose-day.json \
         backgrounds/tangmen-day.webp backgrounds/tangmen-night.webp backgrounds/tangmen-rose.webp \
         assets/huoxia voice/tts_server.py; do
  if [ -e "$DST/$p" ]; then
    mkdir -p "$BK/$(dirname "$p")"
    cp -R "$DST/$p" "$BK/$p"
  fi
done
for d in "$HERE"/herdr-app/mods/huoxia-*; do
  n=$(basename "$d")
  if [ -e "$DST/mods/$n" ]; then
    mkdir -p "$BK/mods"
    cp -R "$DST/mods/$n" "$BK/mods/$n"
  fi
done

# 2) copia la capa
mkdir -p "$DST"
cp -R "$HERE/herdr-app/." "$DST/"

# 3) sonidos por layout (layout-sounds): instalar o fusionar las 2 entradas
LS="$DST/mods/layout-sounds"
if [ ! -e "$LS" ]; then
  mkdir -p "$LS"
  cp -R "$HERE/opcionales/layout-sounds/." "$LS/"
  echo "layout-sounds: instalado (con las entradas huoxia y huoxia-rose)"
elif command -v python3 >/dev/null 2>&1; then
  python3 - "$LS/sounds.json" "$HERE/opcionales/layout-sounds/sounds.json" <<'PY'
import json, sys
dst, src = sys.argv[1], sys.argv[2]
try:
    d = json.load(open(dst))
except Exception:
    d = {}
s = json.load(open(src))
for k in ("huoxia", "huoxia-rose"):
    if k in s:
        d[k] = s[k]
json.dump(d, open(dst, "w"), ensure_ascii=False, indent=2)
print("layout-sounds: entradas huoxia y huoxia-rose fusionadas en sounds.json")
PY
else
  echo "Aviso: ya tienes mods/layout-sounds; agrega a mano las entradas 'huoxia' y 'huoxia-rose'"
  echo "       de opcionales/layout-sounds/sounds.json a $LS/sounds.json"
fi

cat <<EOF

Listo. Respaldo de lo anterior: $BK

Siguientes pasos:
  herdr-app do layout.switch --name huoxia        # original en español
  herdr-app do layout.switch --name huoxia-rose   # variante rosa (+18)
  herdr-app status                                 # sin errores del layout

Opcional (voces edge-tts si no existen):
  python3 -m venv "$DST/voice/venv"
  "$DST/voice/venv/bin/pip" install edge-tts

Fuentes recomendadas: Noto Serif TC, LXGW WenKai TC, Zhi Mang Xing.
EOF
