# Huoxia en español — paquete de traducción

**Versión:** 16-dic-2026 (armado en el Mac mini)
**Base:** layout comunitario `huoxia` para **Herdr** (`herdr-app`), obra fan basada en 《活俠傳》 (*Legend of Mortal*, 原始鳥熊 / Obb Studio).
**Repositorio original:** https://github.com/KaivinC/herdr-huoxia
**Repositorio (esta versión en español):** https://github.com/HexaRevenant/huoxia-es — los assets (`herdr-app/assets/huoxia/`) van aparte en https://github.com/HexaRevenant/huoxia-es-assets.

Este paquete trae la traducción completa al español del layout `huoxia` y sus mods, más la
variante `huoxia-rose` (creada encima, con avatares GIF animados por estado) y los recursos
que necesita la app para verse igual que en el Mac mini.

## Contenido

```
Huoxia-ES-20261216/
├─ LEEME.md            este archivo
├─ README.en.md        versión en inglés
├─ TRADUCCION.md       criterios, glosario zh→es y contratos que NO se traducen
├─ CAMBIOS.md          historial (commits) de la traducción y los añadidos
├─ install.sh          instalador con respaldo sobre ~/.config/herdr-app
├─ herdr-app/          capa lista para copiar sobre ~/.config/herdr-app
│  ├─ layouts/         huoxia.json · huoxia-rose.json
│  ├─ themes/          huoxia-day.json · huoxia-rose-day.json
│  ├─ backgrounds/     tangmen-day.webp · tangmen-night.webp · tangmen-rose.webp
│  ├─ mods/            24 carpetas: huoxia-* (12) y huoxia-rose-* (12)
│  ├─ assets/huoxia/   boys/ · girls/ · faces/ (retratos y caras; GIF animados incluidos)
│  └─ voice/           tts_server.py (opcional, TTS local)
└─ opcionales/
   └─ layout-sounds/   mod de sonidos por layout, con las entradas huoxia y huoxia-rose
```

## Las dos variantes

| layout | qué es | cuánto pesa en la app |
|---|---|---|
| `huoxia` | Traducción completa al español del layout comunitario: interfaz, avisos, libro de avisos, ajustes de expresiones/personajes, las *personas* y diálogos de los 15 personajes, plantillas de trato, estados (Entrenando / Pide ayuda / Completado / Descansando), fechas, barra y statusline. Retratos y caritas con GIF de respiración para las 9 chicas. Voces edge-tts por personaje. | ligero |
| `huoxia-rose` | Misma estructura y traducción, con las 9 chicas en versión «anime sexy» generada localmente con modelos abiertos (Animagine XL / RealVisXL + vídeo Wan 2.2), avatares GIF por estado (working/done/blocked/idle), fondo rosa y sonidos propios. **Contenido sugerente / +18.** No forma parte del trabajo original de KaivinC. | ~370 MB de assets |

## Requisitos

- **Herdr** (`herdr-app`) — la app a la que pertenecen layouts y mods (herdr.dev).
- **Fuentes recomendadas** (gratuitas; si faltan, cae a la del sistema):
  - *Noto Serif TC* (Google Fonts)
  - *LXGW WenKai TC* (github.com/lxgw/LxgwWenKaiTC)
  - *Zhi Mang Xing* (Google Fonts)
- **Voces (opcional):** edge-tts en `~/.config/herdr-app/voice/venv`:
  ```sh
  python3 -m venv ~/.config/herdr-app/voice/venv
  ~/.config/herdr-app/voice/venv/bin/pip install edge-tts
  ```
  Sin eso el diálogo simplemente no suena; lo demás funciona igual.
- **Voces locales (opcional, solo Apple Silicon):** `voice/tts_server.py` usa `mlx-audio` y el modelo
  `mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-8bit`; escucha en `127.0.0.1:8765`. Si no está,
  `voice.js` cae a edge-tts.

## Instalación

```sh
chmod +x install.sh && ./install.sh
```

o a mano (respalda primero lo que ya tengas):

```sh
cp -R herdr-app/. ~/.config/herdr-app/
```

Después:

```sh
herdr-app check mods/huoxia-agents        # y así con cada mod con mod.json
herdr-app do layout.switch --name huoxia        # original en español
herdr-app do layout.switch --name huoxia-rose   # variante rosa
herdr-app status                                 # sin errores del layout
```

`install.sh` además:
- respalda lo que se va a reemplazar en `backups/huoxia-es-<fecha>/`;
- instala `opcionales/layout-sounds` si no existe (o fusiona sus dos entradas `huoxia` y `huoxia-rose`
  en el `sounds.json` que ya tengas).

> Nota: si actualizas `huoxia` desde el repo original con `git pull && sh install.sh`, se sobrescriben
> `mods/huoxia-*`. Guarda la copia en español y vuelve a aplicar esta capa después.

## Cómo cambiar tu nombre en los avisos

Los personajes te llaman con el nombre que guarda la app (`shared.json` → `huoxia.talk.name`; para la variante rosa, `huoxia-rose.talk.name`). Se cambia desde la propia app:

1. Abre la paleta de comandos: `Cmd+Shift+P` (macOS) o `Ctrl+Shift+P` (Linux/Windows).
2. Elige **Huoxia: Ajustes de avisos** (o **Huoxia Rose: Ajustes de avisos**).
3. En la sección **Cómo te llaman** escribe **Tu nombre** (y, si quieres, **Trato común**: el apelativo uniforme con el que te llaman todos; vacío = cada personaje usa su propio trato).

Se guarda al escribir: el siguiente aviso ya usa ese nombre. Vacío = el protagonista original (Zhao Huo).

## Qué está traducido y qué no

Traducido: todo el texto visible de los mods (rótulos, menús, avisos, ajustes, estados, fechas,
personas, líneas de ejemplo, epítetos, plantillas de trato) y las tres statusline (`.sh`, `.ps1`).

No traducido a propósito:
- los comentarios del código (siguen en chino tradicional);
- el título del juego 《活俠傳》 y el nombre propio del juego;
- los marcadores `{姓}` `{名}` `{全}` de las plantillas de trato (son contratos de código);
- las claves técnicas (`working|done|blocked|idle`, rutas `assets/huoxia/...`, ids `huoxia.*`).

Detalle fino (criterios, glosario y contratos): **TRADUCCION.md**.

## Créditos y avisos

- 《活俠傳》 (*Legend of Mortal*) © 原始鳥熊 / Obb Studio. Arte de personajes tomado de LoM-wiki
  (derechos de sus autores).
- Layout y mods originales: **KaivinC/herdr-huoxia** (comunidad de Herdr).
- Traducción al español, variante `huoxia-rose` y animaciones: **Ignacio Salas** (trabajo fan,
  no oficial, no comercial). Los retratos de `huoxia-rose` son imágenes generadas con modelos
  abiertos (Animagine XL 3.1, RealVisXL V5, vídeo Wan 2.2).
- No vender ni usar comercialmente este material.
