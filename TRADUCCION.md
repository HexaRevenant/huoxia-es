# Guía de la traducción — huoxia (zh-Hant → es)

## 1. Alcance

- 24 carpetas de mods: `huoxia-*` (12) y la variante `huoxia-rose-*` (12). 22 con `mod.json`
  (las otras dos, `huoxia-sounds` y `huoxia-rose-sounds`, son solo carpetas de sonido que usa
  `layout-sounds`).
- 84 archivos de texto (`.js`, `.json`, `.sh`, `.ps1`, `.py`) en `mods/`, más el layout y el tema.
- Estilos: `layouts/huoxia.json`, `layouts/huoxia-rose.json`, `themes/huoxia-day.json`,
  `themes/huoxia-rose-day.json`.

## 2. Criterios

- Español neutro (México), con signos de apertura `¿ ¡` y puntuación correcta.
- Se conservan los nombres propios del juego en su transliteración pinyin (Zhao Huo, Tang Moling…)
  y el título 《活俠傳》.
- Se traducen apodos, cargos, sectas, lugares, estados y rótulos de la interfaz.
- Los textos de estado siguen el HUD de combate del juego (Entrenando / Pide ayuda / Completado /
  Descansando ≈ 修煉 / 求援 / 功成 / 歇息).
- Las *personas* de los personajes (`persona.js`) se conservan en los tres mods que las duplican
  (`huoxia-agents`, `huoxia-say`, `huoxia-toast`) y en su copia de `huoxia-rose-*`.
  `chars.js` también está duplicado en cuatro mods (`agents`, `say`, `toast`, `expr`).
- Los prompts a la IA (`talk.js`) piden la frase en español, de 15–35 palabras (no caracteres) y
  `tidy()` corta a ~170 caracteres con puntuación española.

## 3. Glosario

### Personajes (`chars.js` / `persona.js`)

| clave | nombre en español | apodo / nota |
|---|---|---|
| `girl_0` | Tang Moling | hija única del maestro de la secta Tang, hermana menor |
| `girl_1` | Rui Xing | ermitaña inmortal del bosque de albaricoques de Nanyang, matriarca de la familia Rui |
| `girl_2` | Ye Yunshang | «La Perla de Diancang», discípula de la secta Diancang |
| `girl_3` | Yu Xiaomei | discípula de la puerta Feitian (secta Kongtong); criada en la Torre de las Mil Lámparas |
| `girl_4` | Shangguan Ying | hija única de la casa Shangguan |
| `girl_5` | Xiahou Lan | «Orquídea Sombría», heredera de la puerta Duopo (secta Kongtong) |
| `girl_6` | Yu Zhu (Xiaozhu) | «El Demonio Rompehuesos», puerta Puño de Hierro (secta Kongtong) |
| `girl_7` | Wei Ju | «la Erudita Wei», bibliotecaria de la secta Kongtong |
| `girl_8` | Long Xiang | discípula del Palacio Jinxiang; su padre es Long Yuan |
| `player` | Zhao Huo | último discípulo de apellido ajeno de la secta Tang |
| `brother1` | Tang Buyi | «El Caballero Volador» |
| `brother2` | Tang Zheng | «Inútil» (trato fijo) |
| `brother3` | Tang Sheng | tercer hermano, letrado |
| `brother4` | Tang Weiyuan | «El Infiltrado», cuarto hermano |
| `master` | Tang Zhongling | vigésimo séptimo maestro de la secta Tang |

### Sectas, lugares y términos

| original | español |
|---|---|
| 唐門 | secta Tang |
| 崆峒 / 點蒼 | Kongtong / Diancang (se dejan como nombre de secta) |
| 飛天門 · 奪魄門 · 鐵拳門 | puerta Feitian · puerta Duopo · puerta Puño de Hierro |
| 金香宮 · 千燈樓 | Palacio Jinxiang · Torre de las Mil Lámparas |
| 南陽 · 杏花林 | Nanyang · bosque de albaricoques |
| 江湖 | mundo martial |
| 掌門 · 師兄/師弟 · 師姐 | maestro · hermano mayor/menor · hermana |
| 報信 | aviso / Libro de avisos |
| 修煉 · 功成 · 求援 · 歇息 | Entrenando · Completado · Pide ayuda · Descansando |
| 氣力 · 時限 | Energía · Tiempo |
| 本機 · 在等 · 沒有資料 | Este equipo · En espera · sin datos |
| 檔案 · 變更 · 設定 | Archivos · Cambios · Ajustes |

### Plantillas de trato (`persona.js` → `call`)

No traducir los marcadores: `{全}` = nombre completo, `{姓}` = apellido (o primer carácter),
`{名}` = último carácter del nombre. Ejemplos ya traducidos:

| clave | `call` |
|---|---|
| `girl_0` | hermano mayor |
| `girl_1` | señor {姓} |
| `girl_2` | hermano {姓} |
| `girl_3` | {名} |
| `girl_4` | {全} |
| `girl_5` | tú |
| `girl_6` | mi señor {姓} |
| `girl_7` | hermano mayor {姓} |
| `girl_8` | hermanito |
| `brother*` | hermano menor (y `Tang Zheng`: Inútil, fijo) |
| `master` | {全} |

### Voces (edge-tts)

| clave | voz | clave | voz |
|---|---|---|---|
| girl_0 | es-MX-DaliaNeural | player | es-MX-JorgeNeural |
| girl_1 | es-ES-ElviraNeural | brother1 | es-ES-AlvaroNeural |
| girl_2 | es-CO-SalomeNeural | brother2 | es-AR-TomasNeural |
| girl_3 | es-CL-CatalinaNeural | brother3 | es-CO-GonzaloNeural |
| girl_4 | es-PE-CamilaNeural | brother4 | es-CL-LorenzoNeural |
| girl_5 | es-AR-ElenaNeural | master | es-PE-AlexNeural |
| girl_6 | es-EC-AndreaNeural | | |
| girl_7 | es-ES-XimenaNeural | | |
| girl_8 | es-DO-RamonaNeural | | |

## 4. Contratos que NO se traducen (rompen el mod si se tocan)

- Placeholders `{全}` `{姓}` `{名}` y la lógica de `callOf()` / `COMPOUND` (apellidos compuestos).
- Claves de estado `working` / `done` / `blocked` / `idle` (también `idle_none`), `WORD`, `WORD_STATE`.
- Claves de `shared()`: `huoxia.*`, `huoxia-rose.*` (p. ej. `huoxia.chars`, `huoxia.expr`,
  `huoxia.talk`, `huoxia.reports`, `huoxia.sayOpen`, `huoxia.sayQueue`).
- Nombres de expresión y de archivo: `assets/huoxia/girls/<clave>/<expr>.{webp,gif}`,
  `assets/huoxia/faces/<n>/<clave>/<expr>.gif`, `assets/huoxia/faces/<n>/<clave>/<estado>.gif`,
  `backgrounds/tangmen-*.webp`.
- Regex dependientes de texto: p. ej. `/找不到/i` dentro de `MISSING` en `talk.js` (detecta el aviso
  del CLI en chino; se dejó a propósito) y el filtro de instrucciones repetidas.
- Comentarios del código: se dejaron en chino tradicional.

## 5. Verificación hecha

- `node --check` sobre todos los `.js` editados (sin errores de sintaxis).
- `herdr-app check` en las 22 carpetas con `mod.json` del paquete: `check passed`.
  (`huoxia-sounds` y `huoxia-rose-sounds` no son mods: son carpetas de MP3.)
- `herdr-app status` tras `layout.switch huoxia` / `huoxia-rose`: sin `layout.error` ni errores de mods.
- Capturas del layout `huoxia` en español y de `huoxia-rose` revisadas a ojo (rótulos, estados,
  diálogos y barra).
