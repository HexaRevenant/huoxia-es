// 活俠傳：設定。兩個分頁：
// 「換表情」：隨時幫每個角色挑四種狀態（修練中／功成／求援／歇息）用哪張立繪。
// 「角色分配」：新 agent 出現時怎麼挑角色（可分配的角色、輪流順序、依序／隨機、sub-agent 用誰），
//   存在 shared("huoxia-rose.assign")，huoxia-rose-agents 的 assignRule() 讀。
// 從指令面板「活俠傳：設定」或頭像選角色視窗的「設定…」打開（props.key = 先顯示哪個角色，props.tab = 先開哪頁）。
// 選擇存在 shared("huoxia-rose.expr") = { [key]: { [status]: expr } }，各 mod 的 chars.js exprOf() 會優先用它；
// 「還原」刪掉這個角色的選擇，回到 chars.js 的預設。表情清單直接讀 assets/huoxia/<group>/<key>/ 裡有哪些圖。
// chars.js 是 huoxia-rose-agents/chars.js 的複本（mod 不能跨資料夾 import）。

import { View, div, image } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { props, closeOverlay, shared, setShared, appHome, theme, checking } from "herdr";
import * as fs from "fs/promises";
import { CHARS, GIRLS, BOYS, STATES, exprOf, faceFile } from "./chars.js";

const ROTATION = [...GIRLS, ...BOYS]; // 預設輪流順序（跟 huoxia-rose-agents 一樣）
const SUB_DEFAULT = "player";
// 目前的分配設定，缺的補預設（跟 huoxia-rose-agents assignRule 同一套規則）。
function assignNow() {
  const r = shared("huoxia-rose.assign") ?? {};
  return {
    order: [...new Set([...(r.order ?? []).filter((k) => CHARS[k]), ...ROTATION])],
    off: (r.off ?? []).filter((k) => CHARS[k]),
    random: Boolean(r.random),
    sub: CHARS[r.sub] ? r.sub : SUB_DEFAULT,
  };
}
function setAssign(patch) { setShared("huoxia-rose.assign", { ...assignNow(), ...patch }); }

const WORD_STATE = { working: "Entrenando", done: "Completado", blocked: "Pide ayuda", idle: "Descansando" };
const HINT = { working: "Trabajando", done: "Terminado", blocked: "Te necesita", idle: "Sin hacer nada" };
const COLOR = { working: "#e0a464", done: "#9cc49a", blocked: "#ff7a66", idle: "#8d9096" };
const CREAM = "#ece6d6", DIM = "#a9a597", ACCENT = "#e0782a";

// 表情英文名 → 中文（看不懂的就照原名）
const WORD = { normal: "Normal", laugh: "Risa", close: "Cerrado", eye: "Ojo", eyes: "Ojo", nervous: "Nervioso", angry: "Enojado", sad: "Triste", cry: "Llanto", shy: "Tímido",
  gloomy: "Sombrío", tired: "Cansado", serious: "Serio", shock: "Impacto", doubt: "Duda", proud: "Orgulloso", hurt: "Herido", blood: "Sangrando", special: "Especial",
  dress: "Elegante", child: "Niño", childhood: "Niño", old: "Antes", exciting: "Emocionado", gamer: "Gamer", pray: "Rezando", sick: "Enfermo", stick: "Con palo",
  down: "Cabizbajo", norseblood: "Sangre nasal", scary: "Terrible", kick: "Patada", berserk: "Furioso", messy: "Despeinado", drunk: "Borracho", love: "Amor", block: "Con paraguas",
  droopy: "Desanimado", squint: "Ojos cerrados", endure: "Aguantando", fist: "Puño", haggard: "Demacrado", discouraged: "Desalentado", glasses: "Gafas", swim: "Bañador", bag: "Mochila",
  full: "Cuerpo entero", sword: "Espada", drumstick: "Muslo de pollo", diffident: "Encogido", attack: "Atacando", determined: "Decidido", revel: "Extasiado", suck: "Flojo", stupid: "Tonto",
  hat: "Con sombrero", mask: "Máscara", head: "Cabeza", back: "De espaldas", caught: "Atrapado", thief: "Ladrón", ranger: "Guardabosques", brother: "hermano mayor", hero: "Héroe",
  landing: "Aterrizaje", god: "Dios", thunder: "Trueno", unarmed: "Desarmado", map: "Mapa", half: "Mitad", backstage: "Bastidores", girl8: "", mega: "Gigante",
  section: "Fragmento", cry_laugh: "Risa con llanto", close_eye_laugh: "Risa con ojos cerrados" };
function label(e) {
  if (WORD[e]) return WORD[e];
  return e.split("_").map((p) => { const m = /^([a-z]+?)(\d*)$/.exec(p); return m ? (WORD[m[1]] ?? m[1]) + (m[2] || "") : p; }).join("");
}

function face(key, e, box, border) {
  const c = CHARS[key];
  return div().relative().size(box).flex_none().overflow_hidden().bg(c.tile).border(border ? 2 : 1).border_color(border ?? "#33373e")
    .child(image(faceFile(key, e, box)).size_full());
}

export default class HuoxiaExpr extends View {
  init(_props, cx) {
    const p = props() ?? {};
    this.key = CHARS[p.key] ? p.key : "girl_0";
    this.tab = p.tab === "assign" ? "assign" : "expr";
    this.state = "done";
    this.list = {};
    if (checking()) return;
    cx.spawn(async (cx) => {
      for (const k of Object.keys(CHARS)) {
        try {
          const names = await fs.readdir(`${appHome()}/assets/huoxia/${CHARS[k].group}/${k}`);
          this.list[k] = names.filter((n) => n.endsWith(".webp")).map((n) => n.slice(0, -5))
            .sort((a, b) => (a === "normal" ? -1 : b === "normal" ? 1 : a.localeCompare(b)));
        } catch { this.list[k] = ["normal"]; }
      }
      cx.notify();
    });
  }

  choose(e) {
    const all = { ...(shared("huoxia-rose.expr") ?? {}) };
    all[this.key] = { ...(all[this.key] ?? {}), [this.state]: e };
    setShared("huoxia-rose.expr", all);
    const i = STATES.indexOf(this.state);
    if (i < STATES.length - 1) this.state = STATES[i + 1]; // 選完跳下一個狀態
  }

  reset() {
    const all = { ...(shared("huoxia-rose.expr") ?? {}) };
    delete all[this.key];
    setShared("huoxia-rose.expr", all);
  }

  // 「角色分配」分頁。
  assignPage(t) {
    const a = assignNow();
    const off = new Set(a.off);
    const btn = (id, label, on, action) => div().id(id).px(10).py(3).text_size(12.5).border(1).cursor_pointer()
      .border_color(on ? ACCENT : t.input).when(on, (el) => el.bg(ACCENT + "33").text_color(CREAM)).when(!on, (el) => el.text_color(DIM))
      .hover((s) => s.bg(t.hover)).on_click((_e, cx) => { action(); cx.notify(); }).child(label);
    const move = (i, d) => {
      const j = i + d;
      if (j < 0 || j >= a.order.length) return;
      const order = [...a.order];
      [order[i], order[j]] = [order[j], order[i]];
      setAssign({ order });
    };
    // ‹ › 做成有框的小按鈕，文字用奶油色，才看得出能按；到頭的那顆只留淡框。
    const arrow = (id, label, ok, action) => div().id(id).w(26).h(20).text_size(15).font_bold().flex().items_center().justify_center()
      .border(1).rounded(3)
      .when(ok, (el) => el.cursor_pointer().text_color(CREAM).border_color("#6a6f78").bg("#2a2e35")
        .hover((s) => s.bg(ACCENT + "55").border_color(ACCENT))
        .on_click((_e, cx) => { action(); cx.notify(); }))
      .when(!ok, (el) => el.text_color("#4a4d54").border_color("#2c2f35")).child(label);

    let n = 0;
    const cards = div().flex().flex_wrap().gap(8).children(a.order.map((k, i) => {
      const on = !off.has(k);
      const num = on ? ++n : null;
      return v_flex().id(`as-${k}`).w(132).gap(4).p(6).bg(on ? "#1d2026" : "#121418").border(1).border_color(on ? "#3a3f48" : "#26292e")
        .child(h_flex().items_center().gap(6)
          .child(div().id(`as-on-${k}`).cursor_pointer().hover((s) => s.opacity(0.85)).when(!on, (el) => el.opacity(0.35))
            .on_click((_e, cx) => { setAssign({ off: on ? [...a.off, k] : a.off.filter((x) => x !== k) }); cx.notify(); })
            .child(face(k, "normal", 44, on ? null : "#26292e")))
          .child(v_flex().flex_1().min_w(0)
            .child(div().text_size(12.5).text_color(on ? CREAM : DIM).truncate().child(CHARS[k].name))
            .child(div().text_size(10.5).text_color(on ? ACCENT : "#5a5d63").child(on ? (a.random ? "Asignable" : `Puesto ${num}`) : "No asignar"))))
        .child(h_flex().items_center().justify_between()
          .child(arrow(`as-up-${k}`, "‹", i > 0, () => move(i, -1)))
          .child(div().text_size(10.5).text_color(DIM).child(on ? "Clic en el avatar para desactivar" : "Clic en el avatar para activar"))
          .child(arrow(`as-dn-${k}`, "›", i < a.order.length - 1, () => move(i, 1))));
    }));

    const subRow = h_flex().gap(4).flex_wrap().children(Object.keys(CHARS).map((k) =>
      v_flex().id(`sub-${k}`).items_center().gap(2).cursor_pointer().hover((s) => s.opacity(0.85))
        .on_click((_e, cx) => { setAssign({ sub: k }); cx.notify(); })
        .child(face(k, "normal", 34, k === a.sub ? ACCENT : null))
        .child(div().text_size(10).text_color(k === a.sub ? CREAM : DIM).child(CHARS[k].name))));

    return v_flex().id("hx-assign").flex_1().min_h(0).gap(10).overflow_y_scrollbar()
      .child(div().text_size(12).text_color(DIM).child("Cuando aparece un agente nuevo se elige uno de los personajes activos que nadie esté usando; si todos están ocupados, el menos usado. Lo ya asignado no cambia; puedes cambiarlo a mano con clic en el avatar de la tarjeta."))
      .child(h_flex().items_center().gap(8)
        .child(div().w(76).text_size(13).font_bold().child("Cómo elegir"))
        .child(btn("as-seq", "En orden", !a.random, () => setAssign({ random: false })))
        .child(btn("as-rand", "Al azar", a.random, () => setAssign({ random: true })))
        .child(div().flex_1())
        .child(btn("as-reset", "Restaurar valores por defecto", false, () => setShared("huoxia-rose.assign", null))))
      .child(h_flex().items_baseline().gap(8)
        .child(div().w(76).text_size(13).font_bold().child("Personajes"))
        .child(div().text_size(11.5).text_color(DIM).child(a.random ? "Clic en el avatar para decidir si puede asignarse; al azar el orden no influye." : "Clic en el avatar para decidir si puede asignarse; ‹ › ajusta la prioridad.")))
      .child(cards)
      .child(h_flex().items_baseline().gap(8)
        .child(div().w(76).text_size(13).font_bold().child("sub-agent"))
        .child(div().text_size(11.5).text_color(DIM).child(`Los subagentes que lanza el agente usan este personaje (no cuentan en la rotación). Ahora: ${CHARS[a.sub].name}`)))
      .child(subRow);
  }

  render() {
    const p = props() ?? {};
    const t = theme();
    const tabBtn = (id, label) => div().id(`tab-${id}`).px(12).py(3).text_size(13).cursor_pointer()
      .when(this.tab === id, (el) => el.bg(ACCENT).text_color("#15171b"))
      .when(this.tab !== id, (el) => el.text_color(CREAM).hover((s) => s.bg(t.hover)))
      .on_click((_e, cx) => { this.tab = id; cx.notify(); }).child(label);
    const header = h_flex().items_center().gap(10)
      .child(div().text_size(20).font_bold().child("Ajustes"))
      .child(h_flex().border(1).border_color(t.input).child(tabBtn("expr", "Expresiones")).child(tabBtn("assign", "Asignación de personajes")))
      .child(div().flex_1().text_size(12).text_color(DIM).child(this.tab === "expr" ? "Elige arriba un estado y luego una expresión abajo; se aplica al instante." : "Se aplica al instante y solo afecta a los agentes que se asignen después."))
      .child(div().id("hx-close").px(10).py(3).border(1).border_color(t.input).cursor_pointer().text_size(12.5)
        .hover((s) => s.bg(t.hover)).on_click(() => { if (p.overlay) closeOverlay(p.overlay); }).child("Cerrar"));
    if (this.tab === "assign") return v_flex().size_full().p(14).gap(10).bg("#15171b").text_color(CREAM).child(header).child(this.assignPage(t));

    const key = this.key, c = CHARS[key];
    const mine = (shared("huoxia-rose.expr") ?? {})[key] ?? {};
    const cur = exprOf(key, this.state);
    const used = {};
    for (const s of STATES) (used[exprOf(key, s)] ??= []).push(s);

    const roster = h_flex().gap(4).flex_wrap().children(Object.keys(CHARS).map((k) =>
      v_flex().id(`who-${k}`).items_center().gap(2).cursor_pointer().hover((s) => s.opacity(0.85))
        .on_click((_e, cx) => { this.key = k; cx.notify(); })
        .child(face(k, "normal", 38, k === key ? ACCENT : null))
        .child(div().text_size(10.5).text_color(k === key ? CREAM : DIM).child(CHARS[k].name))));

    const slots = h_flex().gap(10).children(STATES.map((s) => {
      const e = exprOf(key, s), on = s === this.state;
      return v_flex().id(`slot-${s}`).flex_1().gap(4).p(6).cursor_pointer()
        .bg(on ? COLOR[s] + "26" : "#121418").border(on ? 2 : 1).border_color(on ? COLOR[s] : "#33373e")
        .on_click((_e, cx) => { this.state = s; cx.notify(); })
        .child(h_flex().justify_between().items_baseline()
          .child(div().text_size(15).font_bold().text_color(COLOR[s]).child(WORD_STATE[s]))
          .child(div().text_size(10.5).text_color(DIM).child(HINT[s])))
        .child(h_flex().gap(8).items_center()
          .child(face(key, e, 64))
          .child(v_flex().min_w(0)
            .child(div().text_size(12.5).text_color(CREAM).child(label(e)))
            .child(div().text_size(10.5).text_color(DIM).truncate().child(e))
            .when(Boolean(mine[s]), (el) => el.child(div().text_size(10).text_color(ACCENT).child("Elegido por ti")))));
    }));

    const items = this.list[key] ?? [];
    const grid = div().id("hx-grid").flex_1().min_h(0).overflow_y_scrollbar()
      .child(div().flex().flex_wrap().gap(8).pb(4).children(items.map((e) =>
        v_flex().id(`e-${e}`).w(84).gap(2).cursor_pointer().hover((s) => s.opacity(0.85))
          .on_click((_e, cx) => { this.choose(e); cx.notify(); })
          .child(div().relative()
            .child(face(key, e, 84, e === cur ? COLOR[this.state] : null))
            .child(h_flex().absolute().left(2).top(2).gap(2).children((used[e] ?? []).map((s) =>
              div().px(3).text_size(9.5).bg(COLOR[s]).text_color("#15171b").child(WORD_STATE[s])))))
          .child(div().text_size(11.5).text_color(CREAM).truncate().child(label(e)))
          .child(div().text_size(9.5).text_color(DIM).truncate().child(e)))));

    return v_flex().size_full().p(14).gap(10).bg("#15171b").text_color(CREAM)
      .child(header)
      .child(roster)
      .child(h_flex().items_baseline().gap(10)
        .child(div().text_size(22).font_bold().child(c.name))
        .child(div().flex_1().text_size(12).text_color(DIM).child(`${items.length} expresiones`))
        .when(Object.keys(mine).length > 0, (el) => el.child(div().id("hx-reset").px(8).py(2).border(1).border_color(t.input)
          .cursor_pointer().text_size(12).text_color(DIM).hover((s) => s.bg(t.hover))
          .on_click((_e, cx) => { this.reset(); cx.notify(); }).child("Restaurar valores por defecto"))))
      .child(slots)
      .child(div().text_size(13).text_color(COLOR[this.state]).child(`Elige una para «${WORD_STATE[this.state]}»`))
      .child(grid);
  }
}
