// 報信設定（「活俠傳：報信設定」打開的小視窗）。存在 shared("huoxia-rose.talk")：
//   { on: true,           // 要不要跳報信對話框
//     source: "ai",       // "ai"＝用選定模型寫台詞；"fixed"＝固定句
//     model: "gpt-6-luna",
//     name: "",           // 你的名字（空＝趙活）：角色的叫法照它套，例如 {姓}師兄、阿{名}
//     call: "",           // 統一稱呼（空＝各角色自己的叫法）；唐錚的「廢物」不受影響
//     codexPath: "",      // codex／claude 的完整路徑（空＝自動找，見 talk.js candidates）
//     claudePath: "",
//     stay: 30,           // 對話框停幾秒自動關（1–999）
//     sticky: false }     // true＝不自動關，要按略過／前往／點透明處
// talk.js 讀它決定怎麼寫台詞；main.js 讀 on 決定要不要報。

import { div } from "gpui-kit";
import { v_flex, h_flex, InputState, Input } from "gpui-base";
import { shared, setShared, closeOverlay, props, theme, window } from "herdr";
import { CHARS } from "./chars.js";
import { callOf } from "./persona.js";

export const TALK_DEFAULT = { on: true, source: "ai", model: "auto", name: "", call: "", codexPath: "", claudePath: "", shellPath: "", stay: 30, sticky: false };
export function talkSettings() {
  const settings = { ...TALK_DEFAULT, ...(shared("huoxia-rose.talk") ?? {}) };
  if (!["auto", "gpt-6-luna", "sonnet"].includes(settings.model)) settings.model = TALK_DEFAULT.model;
  const n = Math.round(Number(settings.stay));
  settings.stay = Number.isFinite(n) ? Math.min(999, Math.max(1, n)) : TALK_DEFAULT.stay;
  settings.sticky = settings.sticky === true;
  return settings;
}

const MODELS = [["auto", "En uso", "El modelo con el que corre el agente (se detecta de su terminal)"], ["gpt-6-luna", "Codex Luna", "Usa tu cuota de Codex"], ["sonnet", "Claude Sonnet", "Usa tu cuota de Claude Code"]];

export function talkSettingsView() {
  const t = theme(), s = talkSettings();
  const set = (patch) => setShared("huoxia-rose.talk", { ...s, ...patch });
  const opt = (id, on, title, sub, click) => h_flex().id(id).w_full().gap(10).px(10).py(4).items_center().cursor_pointer()
    .border(1).border_color(on ? t.accent : t.input).when(on, (el) => el.bg(t.selected)).hover((x) => x.bg(t.hover))
    .on_click(click)
    .child(div().size(10).flex_none().rounded(5).border(1).border_color(on ? t.accent : t.muted).when(on, (el) => el.bg(t.accent)))
    .child(v_flex().flex_1().min_w(0).gap(1)
      .child(div().text_size(13).whitespace_normal().child(title))
      .child(div().text_size(11.5).text_color(t.muted).whitespace_normal().child(sub)));
  const label = (s) => div().pt(2).text_size(11.5).text_color(t.dim).child(s);

  return v_flex().size_full().p(12).gap(4).bg(t.popover).text_color(t.foreground)
    .child(h_flex().items_center()
      .child(div().flex_1().text_size(15).font_bold().child("Ajustes de avisos"))
      .child(div().id("ts-close").px(10).py(3).text_size(12).border(1).border_color(t.input).cursor_pointer()
        .hover((x) => x.bg(t.hover)).on_click(() => closeOverlay(props().overlay)).child("Cerrar")))
    .child(v_flex().id("ts-body").flex_1().min_h(0).w_full().gap(4).overflow_y_scrollbar()
    // 找不到 codex／claude 時由 talk.js 彈出來（props().missing）：最上面說明，下面路徑欄直接填。
    .when(Boolean(props()?.missing), (el) => el.child(div().px(10).py(8).bg("#be2d2338").border(1).border_color("#ff7a66")
      .text_size(12.5).text_color(t.foreground).whitespace_normal()
      .child(`No se encontró ${props().missing}; este aviso usará la frase fija. Escribe abajo en «Ruta de ${props().missing}» la ruta completa y el próximo aviso la usará.`)))
    .child(label("Cuando un agente completa o pide ayuda"))
    .child(opt("ts-on", s.on, "Mostrar el cuadro de diálogo del personaje", "El personaje de ese agente da el aviso", () => set({ on: true })))
    .child(opt("ts-off", !s.on, "No mostrar el cuadro", "Usa la frase fija en el libro de avisos y conserva el sonido original de Herdr", () => set({ on: false })))
    .when(s.on, (el) => el
      .child(stayView(label, s, set, opt))
      .child(addressView(label))
      .child(label("Cómo se genera la frase"))
      .child(opt("ts-ai", s.source === "ai", "La escribe un modelo",
        "Enviar el final de la terminal al modelo de abajo; cada aviso gasta cuota de esa cuenta", () => set({ source: "ai" })))
      .child(opt("ts-fixed", s.source === "fixed", "Frase fija", "Muestra la frase fija del personaje sin enviar contenido de la terminal", () => set({ source: "fixed" })))
      .when(s.source === "ai", (el) => el
        .child(label("Modelo"))
        .child(v_flex().gap(4).children(MODELS.map(([m, name, sub]) =>
          opt(`ts-m-${m}`, s.model === m, name, sub, () => set({ model: m })))))
        .child(pathView(label, s.model === "sonnet" ? "claude" : s.model === "auto" ? "gentle-shell" : "codex")))));
}

// 文字欄（名字、統一稱呼）：打字時直接存回 shared("huoxia-rose.talk")。
// InputState 只能在 View 的 init() 建：main.js 開報信設定時呼叫 initTalkInputs()。
const inputs = {};
export function initTalkInputs() {
  const st = inputs.stay = InputState.new({ value: String(talkSettings().stay), placeholder: "30" });
  // 秒數：1–999 的整數才存（同時切到「自動關閉」）；打到一半或打錯先不存，只記草稿讓欄位下面顯示提示。
  st.on("change", () => {
    const v = st.value().trim(), ok = /^\d{1,3}$/.test(v) && Number(v) >= 1;
    setShared("huoxia-rose.talk", ok ? { ...talkSettings(), stay: Number(v), sticky: false, stayDraft: undefined } : { ...talkSettings(), stayDraft: v });
  });
  for (const [f, ph] of [["name", "Zhao Huo"], ["call", "Vacío = el trato propio de cada personaje, p. ej. jefe"], ["codexPath", "Vacío = buscar automáticamente"], ["claudePath", "Vacío = buscar automáticamente"], ["shellPath", "Vacío = buscar automáticamente"]]) {
    const st = inputs[f] = InputState.new({ value: talkSettings()[f] ?? "", placeholder: ph });
    st.on("change", () => setShared("huoxia-rose.talk", { ...talkSettings(), [f]: st.value().trim() }));
  }
}
function field(field) {
  const st = inputs[field];
  if (!st) return div();
  const t = theme();
  return Input.new(st).h(30).px(8).border(1).border_color(t.input).bg(t.background).text_size(13).text_color(t.foreground);
}

const SAMPLE = ["girl_1", "girl_2", "girl_3", "girl_4", "girl_8", "brother1", "brother2"];
function addressView(label) {
  const t = theme();
  return v_flex().gap(4)
    .child(label("Cómo te llaman"))
    .child(h_flex().gap(8).items_center()
      .child(div().w(64).flex_none().text_size(12.5).child("Tu nombre"))
      .child(div().flex_1().min_w(0).child(field("name")))
      .child(div().w(76).flex_none().text_size(12.5).child("Trato común"))
      .child(div().flex_1().min_w(0).child(field("call"))))
    .child(div().text_size(11.5).text_color(t.muted).whitespace_normal()
      .child(SAMPLE.map((k) => `${CHARS[k].name}→${callOf(k)}`).join("　") + " (el «Inútil» de Tang Zheng no cambia)"));
}

// 程式路徑：選的模型要用的 codex／claude 在哪。留空自動找；下面一行顯示上次實際用到的（或找不到）。
function pathView(label, kind) {
  const t = theme();
  const used = (shared("huoxia-rose.talkBin") ?? {})[kind];
  const eg = window()?.platform === "windows"
    ? (kind === "codex" ? "C:\\Users\\tú\\AppData\\Local\\Programs\\OpenAI\\Codex\\bin\\codex.exe" : kind === "claude" ? "C:\\Users\\tú\\.local\\bin\\claude.exe" : "C:\\Users\\tú\\.local\\bin\\gentle-shell.cmd")
    : (kind === "codex" ? "/opt/homebrew/bin/codex" : kind === "claude" ? "~/.local/bin/claude" : "/opt/homebrew/bin/gentle-shell");
  return v_flex().gap(5)
    .child(label(`Ruta de ${kind}`))
    .child(field(kind === "codex" ? "codexPath" : kind === "claude" ? "claudePath" : "shellPath"))
    .child(div().text_size(11).text_color(used === null ? t.blocked : t.muted).whitespace_normal().child(
      used === null ? `No se encontró ${kind} la última vez; escribe la ruta completa, p. ej. ${eg}`
        : used ? `En uso: ${used}` : `p. ej. ${eg}`));
}

// 對話框停留：自動關（秒數 1–999）或不自動關。秒數欄打字時直接存；不是 1–999 的整數就不存，欄位下面提示。
function stayView(label, s, set, opt) {
  const t = theme();
  const raw = String((shared("huoxia-rose.talk") ?? {}).stayDraft ?? s.stay);
  const bad = !/^\d{1,3}$/.test(raw) || Number(raw) < 1;
  return v_flex().gap(4)
    .child(label("Duración del cuadro"))
    .child(h_flex().id("ts-stay").gap(10).px(10).py(5).items_center().cursor_pointer()
      .border(1).border_color(!s.sticky ? t.accent : t.input).when(!s.sticky, (el) => el.bg(t.selected)).hover((x) => x.bg(t.hover))
      .on_click(() => set({ sticky: false }))
      .child(div().size(10).flex_none().rounded(5).border(1).border_color(!s.sticky ? t.accent : t.muted).when(!s.sticky, (el) => el.bg(t.accent)))
      .child(div().text_size(13).child("Cerrar solo después de"))
      .child(div().w(64).flex_none().child(field("stay")))
      .child(div().text_size(13).child("s"))
      .child(div().flex_1().text_size(11.5).text_color(bad ? t.blocked : t.muted).child(bad ? "Escribe 1–999" : "1–999 s")))
    .child(opt("ts-sticky", s.sticky, "No cerrar automáticamente", "Solo se cierra con Omitir, Ir o un clic en la zona transparente del cuadro", () => set({ sticky: true })));
}
