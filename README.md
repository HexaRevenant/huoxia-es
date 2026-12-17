# Huoxia en español para Herdr

Traducción al español del layout comunitario **huoxia** para **Herdr** (`herdr-app`) — obra fan basada en 《活俠傳》 (*Legend of Mortal*) — más la variante **huoxia-rose** (+18, con arte generado localmente).

## Contenido

- `LEEME.md` — qué es, requisitos, instalación, créditos y avisos
- `README.en.md` — English version
- `TRADUCCION.md` — criterios, glosario zh→es y contratos que no se traducen
- `CAMBIOS.md` — historial de la traducción y añadidos
- `install.sh` — instalador con respaldo sobre `~/.config/herdr-app`
- `herdr-app/` — `layouts/`, `themes/`, `backgrounds/`, `mods/` (`huoxia-*` y `huoxia-rose-*`) y `voice/`
- `opcionales/layout-sounds/` — sonidos por layout (`huoxia` y `huoxia-rose`)

## Assets

Los retratos, caras y GIFs (`herdr-app/assets/huoxia/`, ~375 MB) no están en este repo por peso: viven en el repo hermano **[huoxia-es-assets](https://github.com/HexaRevenant/huoxia-es-assets)**. Copia ahí su carpeta `herdr-app/` encima de la de este repo antes de instalar (o después):

```sh
cp -R ../huoxia-es-assets/herdr-app/. herdr-app/
```

## Instalación

```sh
git clone https://github.com/HexaRevenant/huoxia-es && cd huoxia-es
sh install.sh
```

Luego, en Herdr:

```sh
herdr-app do layout.switch --name huoxia        # original en español
herdr-app do layout.switch --name huoxia-rose   # variante rosa (+18)
```

## Tu nombre en los avisos

Los personajes te llaman con el nombre guardado en la app (`~/.config/herdr-app/shared.json` → `huoxia.talk.name`; para la variante rosa, `huoxia-rose.talk.name`). Se cambia desde la app:

1. Paleta de comandos: `Cmd+Shift+P` (macOS) o `Ctrl+Shift+P` (Linux/Windows).
2. **Huoxia: Ajustes de avisos** (o **Huoxia Rose: Ajustes de avisos**).
3. Sección **Cómo te llaman**: **Tu nombre** (y opcionalmente **Trato común**, el apelativo igual para todos; vacío = trato propio de cada personaje).

Se guarda al escribir. Vacío = el protagonista original (Zhao Huo).

## Licencia y créditos

- Código y layout originales: **[KaivinC/herdr-huoxia](https://github.com/KaivinC/herdr-huoxia)** (MIT, ver `LICENSE`).
- Traducción al español, variante `huoxia-rose` y animaciones: **Ignacio Salas** (trabajo fan, no oficial, no comercial).
- 《活俠傳》 (*Legend of Mortal*) © 原始鳥熊 / Obb Studio; arte de personajes tomado de LoM-wiki (derechos de sus autores).
