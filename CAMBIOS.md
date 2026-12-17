# Cambios (historial)

## 16-dic-2026 — respiración para las chicas del `huoxia` original (commit `5728ffd`)

Problema: en el layout `huoxia` original las caras de la lista de agentes, la placa del panel, el
libro de avisos y el selector de expresiones salían siempre como `.webp` fijo; el mecanismo de
avatar animado solo existía en `huoxia-rose`. Además, 8 expresiones por defecto no tenían GIF
(7 de «Entrenando» y el `idle` de Ye Yunshang).

- `faceFile()` devuelve `<expr>.gif` cuando la expresión está en `ANIMATED` (igual que rose).
- `ANIMATED` ampliado: las 4 expresiones por defecto de las 9 chicas + las que ya tenían GIF
  (61 expresiones).
- 8 GIF de cuerpo completo nuevos, con el mismo movimiento que los existentes (escala anclada al
  pie + vaivén, 8 cuadros, 130 ms, 1200 px): `girl_0/special3`, `girl_2/stick`, `girl_2/close_eye`,
  `girl_3/angry3`, `girl_4/endure`, `girl_5/block`, `girl_6/angry2`, `girl_8/angry3`.
- 244 caras GIF nuevas (48/64/96/128) recortadas de los cuadros del GIF (0.23·alto alrededor del
  centro de cara de `faceOf`), en `assets/huoxia/faces/<n>/<clave>/<expr>.gif`.
- Archivos tocados: `mods/huoxia-{agents,say,toast,expr}/chars.js` (los 4 duplicados).

## 15-dic-2026 — traducción, variante rose, animación y voces

Commits en dotfiles (subconjunto `~/.config/herdr-app`):

| commit | qué |
|---|---|
| `c6215bf` | Traducción al español de los mods `huoxia-*` (24 archivos: UI, personas, diálogos), variante `huoxia-rose` (12 mods con namespace propio `huoxia-rose.*`), temas `huoxia-day` / `huoxia-rose-day` y layouts `huoxia` / `huoxia-rose`. |
| `55ef686` | Servidor TTS local (`voice/tts_server.py`, Qwen3-TTS VoiceDesign vía mlx-audio, 127.0.0.1:8765) para las voces de `huoxia-rose`, y corrección de puntuación española. |
| `c6cd767` | Retratos fotorrealistas y GIF animados reales para las chicas de `huoxia-rose` (RealVisXL + vídeo Wan 2.2). |
| `cb7010b` | Caras GIF animadas para avatares de `huoxia` (expresión `hot`). |
| `c8099f8` | Avatares GIF por estado (working/done/blocked/idle) para `huoxia-rose`. |
| `bde8948` | Avatares por estado v2 (512 px, sin croma, 30 s / 12 fps, 48–128 px). |
| `b925bac` | Avatares con color por estado, clips de «idle» dormido y arreglo del respaldo de voz (`curl -sSf`). |

También el 15-dic: retratos y caritas del `huoxia` original (9 chicas + 6 chicos/`player`, 15
personajes), 45 GIF de respiración (3 por personaje), voces edge-tts por personaje (15 voces),
sonidos propios (campana + gong) y el mod `layout-sounds` con las entradas `huoxia` y
`huoxia-rose`.

## Estado de los assets en este paquete

| qué | cantidad |
|---|---|
| retratos de cuerpo completo (chicas, sin `hot`) | 61 GIF + 61 webp |
| `hot` (variante rose, cuerpo completo) | 9 GIF + 9 webp |
| caras de expresión `huoxia` (48/64/96/128) | 244 GIF (61 expresiones × 4 tamaños; los `.webp` por expresión ya estaban) |
| caras por estado `huoxia-rose` | 144 GIF (4 estados × 9 chicas × 4 tamaños) + 36 `hot` |
| chicos / `player` | sprites webp + caras (sin GIF de cuerpo completo) |
