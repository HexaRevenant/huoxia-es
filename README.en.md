# Huoxia in Spanish — translation package

**Version:** 16-Dec-2026 (built on the Mac mini)
**Based on:** the community `huoxia` layout for **Herdr** (`herdr-app`), a fan work based on
《活俠傳》 (*Legend of Mortal*, 原始鳥熊 / Obb Studio).
**Upstream:** https://github.com/KaivinC/herdr-huoxia

This package carries the complete Spanish translation of the `huoxia` layout and its mods, plus the
`huoxia-rose` variant (added on top, with per-state animated GIF avatars) and every asset the app
needs to look like the Mac mini install.

## Contents

```
Huoxia-ES-20261216/
├─ LEEME.md            Spanish README
├─ README.en.md        this file
├─ TRADUCCION.md       criteria, zh→es glossary and code contracts (in Spanish)
├─ CAMBIOS.md          change log / commits (in Spanish)
├─ install.sh          installer with backup over ~/.config/herdr-app
├─ herdr-app/          overlay ready to copy onto ~/.config/herdr-app
│  ├─ layouts/         huoxia.json · huoxia-rose.json
│  ├─ themes/          huoxia-day.json · huoxia-rose-day.json
│  ├─ backgrounds/     tangmen-day.webp · tangmen-night.webp · tangmen-rose.webp
│  ├─ mods/            24 folders: huoxia-* (12) and huoxia-rose-* (12)
│  ├─ assets/huoxia/   boys/ · girls/ · faces/ (portraits and faces, animated GIFs included)
│  └─ voice/           tts_server.py (optional local TTS)
└─ opcionales/
   └─ layout-sounds/   per-layout sound mod, with the huoxia and huoxia-rose entries
```

## Variants

- `huoxia` — full Spanish translation of the community layout: UI labels, report book, expression/
  character settings, personas and sample lines for the 15 characters, forms of address, states
  (Entrenando / Pide ayuda / Completado / Descansando), dates, status bar and statuslines. Portraits
  and faces with breathing GIFs for the 9 girls. Per-character edge-tts voices.
- `huoxia-rose` — same structure/translation with the 9 girls as locally generated "sexy anime"
  versions (Animagine XL / RealVisXL + Wan 2.2 video), per-state GIF avatars
  (working/done/blocked/idle), pink background and its own sounds. **Suggestive / adult (18+)
  content.** This variant is not part of KaivinC's original work.

## Requirements

- **Herdr** (`herdr-app`), the app these layouts and mods belong to (herdr.dev).
- Recommended free fonts: *Noto Serif TC*, *LXGW WenKai TC*, *Zhi Mang Xing* (falls back to system
  fonts if missing).
- Optional voices: `edge-tts` in `~/.config/herdr-app/voice/venv`:
  ```sh
  python3 -m venv ~/.config/herdr-app/voice/venv
  ~/.config/herdr-app/voice/venv/bin/pip install edge-tts
  ```
  Without it the dialog simply stays silent; everything else still works.
- Optional local voices (Apple Silicon only): `voice/tts_server.py` (mlx-audio,
  `mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-8bit`), listens on `127.0.0.1:8765`; otherwise
  `voice.js` falls back to edge-tts.

## Install

```sh
chmod +x install.sh && ./install.sh
```

or copy `herdr-app/` onto `~/.config/herdr-app` (back up first), then:

```sh
herdr-app check mods/huoxia-agents
herdr-app do layout.switch --name huoxia        # Spanish original
herdr-app do layout.switch --name huoxia-rose   # rose variant
herdr-app status                                 # no layout errors
```

`install.sh` backs up whatever it replaces into `backups/huoxia-es-<date>/` and installs
`opcionales/layout-sounds` (or merges its two entries `huoxia` / `huoxia-rose` into your existing
`sounds.json`).

## Translated / not translated

Translated: all visible UI text of the mods (labels, menus, notifications, settings, states, dates,
personas, sample lines, epithets, address templates) and the three statuslines (`.sh`, `.ps1`).

Left as-is on purpose: code comments (Traditional Chinese), the game title 《活俠傳》, the `{姓}`
`{名}` `{全}` placeholders (code contract), and technical keys (`working|done|blocked|idle`,
`assets/huoxia/...` paths, `huoxia.*` ids).

## Credits / notice

- 《活俠傳》 (*Legend of Mortal*) © 原始鳥熊 / Obb Studio; character art from LoM-wiki (rights of
  their authors).
- Original layout and mods: **KaivinC/herdr-huoxia** (Herdr community).
- Spanish translation, `huoxia-rose` variant and animations: **Ignacio Salas** (unofficial,
  non-commercial fan work). `huoxia-rose` portraits are generated with open models (Animagine XL
  3.1, RealVisXL V5, Wan 2.2 video).
- Not for sale or commercial use.
