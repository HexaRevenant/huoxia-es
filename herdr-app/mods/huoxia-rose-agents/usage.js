// Codex 讀終端狀態列。Claude Code 讀 statusline 寫的 data/huoxia-rose/usage/<terminal>.json。
// 本機：直接讀 appHome() 底下。遠端（address 像 "vps/t1"）：用 exec({ on: 機器 }) 在那台機器上 cat，
// 檔案在那台的 ~/.config/herdr-app/data/huoxia-rose/usage/（statusline.sh 寫的）。

import { readTextFile, appHome, exec, hc, home, window } from "herdr";
import { isClaude } from "./setup.js";

const DIR = ".config/herdr-app/data/huoxia-rose/usage";
const ID = /^[A-Za-z0-9_.-]+$/;

// statusline.sh 寫的是 Claude 原始的 statusline 輸入（{terminal, updated, raw}）；這裡換成跟 statusline.ps1 一樣的
// { terminal, session, model, context: { used, size }, limits, updated }。舊格式（已經算好的）原樣回傳。
function normalize(u) {
  const p = u?.raw;
  if (!p || typeof p !== "object") return u;
  const cw = p.context_window ?? {}, size = cw.context_window_size ?? null, cu = cw.current_usage;
  const used = cu ? (cu.input_tokens ?? 0) + (cu.cache_creation_input_tokens ?? 0) + (cu.cache_read_input_tokens ?? 0)
    : cw.used_percentage != null && size != null ? Math.floor(size * cw.used_percentage / 100) : null;
  return { terminal: u.terminal, session: p.session_id, model: p.model?.display_name, context: { used, size },
    limits: p.rate_limits ?? null, updated: u.updated };
}

function split(address) {
  const i = address.lastIndexOf("/");
  return i < 0 ? { machine: null, id: address } : { machine: address.slice(0, i), id: address.slice(i + 1) };
}

export function isCodex(agent) {
  return agent?.program?.key === "codex" || /\bcodex\b/i.test(`${agent?.app ?? ""} ${agent?.program?.name ?? ""}`);
}

// 只比對畫面最下方的完整欄位，避免把上方對話裡提到的百分比算進來。
export function codexFooter(screen) {
  const lines = screen.trimEnd().split(/\r?\n/);
  if (/for shortcuts|for agents/i.test(lines.at(-1)) && !lines.at(-1).includes("%")) lines.pop();
  const fields = (lines.at(-1) ?? "").trim().split(/\s+·\s+/);
  const values = {};
  for (const field of fields) {
    const m = /^(Context|5h|weekly) (\d{1,3})% (left|used)$/i.exec(field);
    if (m && Number(m[2]) <= 100) values[m[1].toLowerCase()] = m[3].toLowerCase() === "left" ? Number(m[2]) : 100 - Number(m[2]);
  }
  if (!Object.keys(values).length) return null;
  return { codex: values };
}

// ---- DeepSeek / OpenCode Go: hermes, pi y gentle-shell ----------------------------
// El uso (氣力) se lee de la barra de estado que esos CLI pintan al final de la pantalla
// (hc read, igual que Codex). La cuota de la cuenta (時限) sale de `hermes usage --json`
// (OpenCode Go: ventana rodante ≈ 5 h, semanal y mensual).
const TK = (s) => {
  const m = /^([\d.]+)\s*([kKmM]?)$/.exec(String(s ?? "").trim());
  if (!m) return null;
  const n = Number(m[1]), u = m[2].toLowerCase();
  return u === "m" ? n * 1e6 : u === "k" ? n * 1e3 : n;
};
const appText = (a) => `${a?.app ?? ""} ${a?.program?.key ?? ""} ${a?.program?.name ?? ""}`;
export function isHermes(agent) { return /hermes/i.test(appText(agent)); }
export function isPiFamily(agent) { return /gentle-shell|(?:^|[^a-z])pi(?:[^a-z]|$)/i.test(appText(agent)); }

// hermes: `☤ deepseek-v4.1-flash · 425K/1M · [████░░░░░░] 42% · ...`
export function hermesFooter(screen) {
  const lines = screen.split(/\r?\n/);
  for (let i = lines.length - 1; i >= 0; i--) {
    const l = lines[i];
    if (!/☤/.test(l)) continue;
    const m = /([\d.]+)\s*([kKmM])\s*\/\s*([\d.]+)\s*([kKmM])/.exec(l);
    if (!m) continue;
    const used = TK(m[1] + m[2]), size = TK(m[3] + m[4]);
    if (used != null && size > 0) return { context: { used, size } };
  }
  return null;
}

// gentle-shell / pi: `ctx ▰▰▰▰▰▰▱▱ 72% (268k to compact)` — porcentaje usado + tokens hasta compactar.
export function piShellFooter(screen) {
  const lines = screen.split(/\r?\n/);
  for (let i = lines.length - 1; i >= 0; i--) {
    const l = lines[i];
    if (!/\bctx\b/.test(l)) continue;
    const m = /\bctx\b[^\n]*?\b(\d{1,3})%\s*\(([\d.]+[kKmM]?)\s+to compact\)/.exec(l);
    if (!m) continue;
    const pct = Number(m[1]), head = TK(m[2]);
    if (head > 0 && pct >= 0 && pct < 100) {
      const size = Math.round(head / (1 - pct / 100));
      return { context: { used: size - head, size } };
    }
  }
  return null;
}

const goCache = globalThis[Symbol.for("huoxia-rose.opencodeGo.usage")] ??= { at: 0, value: null, pending: null };
// Clave de OpenCode Go: ~/.hermes/.env (OPENCODE_GO_API_KEY), gentle-shell o pi auth.json.
async function goKeys() {
  const h = home(), out = [];
  try {
    const env = (await readTextFile(`${h}/.hermes/.env`)) ?? "";
    const m = /^OPENCODE_GO_API_KEY=(.+)$/m.exec(env);
    if (m) out.push(m[1].trim().replace(/^["']|["']$/g, ""));
  } catch { /* sin .env */ }
  for (const p of [`${h}/.gentle-shell/agent/auth.json`, `${h}/.pi/agent/auth.json`]) {
    try {
      const k = JSON.parse((await readTextFile(p)) ?? "{}")?.["opencode-go"]?.key;
      if (k) out.push(k);
    } catch { /* sin auth */ }
  }
  return [...new Set(out.filter(Boolean))];
}
// Ventanas de la cuenta OpenCode Go (GET /zen/go/v1/usage) → formato `limits` de Claude (five_hour / seven_day).
async function opencodeGoLimits() {
  if (Date.now() - goCache.at < 60000) return goCache.value;
  if (!goCache.pending) {
    goCache.pending = (async () => {
      for (const key of await goKeys()) {
        let j = null;
        try {
          const res = await fetch("https://opencode.ai/zen/go/v1/usage", { headers: { Authorization: `Bearer ${key}`, Accept: "application/json" } });
          if (res.ok) j = await res.json();
        } catch { /* siguiente clave */ }
        const usage = j?.usage ?? null;
        if (!usage) continue;
        const limits = {};
        for (const [k, name] of [["rolling", "five_hour"], ["weekly", "seven_day"], ["monthly", "monthly"]]) {
          const w = usage[k];
          if (!w || w.percent == null) continue;
          const at = Date.parse(w.resetsAt);
          limits[name] = { used_percentage: Number(w.percent), resets_at: Number.isFinite(at) ? Math.round(at / 1000) : undefined };
        }
        if (Object.keys(limits).length) return limits;
      }
      return null;
    })().finally(() => { goCache.at = Date.now(); goCache.pending = null; });
  }
  const v = await goCache.pending;
  goCache.value = v;
  return v;
}

const quotaCache = globalThis[Symbol.for("huoxia-rose.codex.accountQuota")] ??= new Map();

async function fetchQuota(machine) {
  const base = `${appHome()}/mods/huoxia-rose-agents/codex-limits`;
  const opts = { on: machine, timeout: 9000 };
  let reply;
  if (!machine && window()?.platform === "windows") {
    reply = await exec("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", base + ".ps1"], opts);
  } else {
    const args = machine ? ["-c", await readTextFile(base + ".py")] : [base + ".py"];
    reply = await exec("python3", args, opts);
  }
  if (reply.code !== 0 || !reply.stdout.trim()) return null;
  const snapshot = JSON.parse(reply.stdout), limits = {};
  for (const w of [snapshot.primary, snapshot.secondary]) {
    if (!w || !Number.isFinite(w.usedPercent)) continue;
    const key = w.windowDurationMins === 300 ? "five_hour" : w.windowDurationMins === 10080 ? "seven_day" : null;
    if (key) limits[key] = { used_percentage: w.usedPercent, resets_at: w.resetsAt };
  }
  return limits;
}

function accountQuota(machine) {
  const now = Date.now(), cached = quotaCache.get(machine);
  if (cached && now < cached.expires) return cached.request;
  const entry = { expires: now + 12000 };
  entry.request = fetchQuota(machine).catch(() => null).then(limits => {
    const resets = Object.values(limits ?? {}).map(w => w.resets_at * 1000).filter(ms => ms > now);
    entry.expires = Math.min(Date.now() + (resets.length ? 120000 : 30000), ...resets);
    return limits;
  });
  quotaCache.set(machine, entry);
  return entry.request;
}

export async function readUsage(address, agent) {
  const { machine, id } = split(address);
  if (!ID.test(id)) return null;
  if (isCodex(agent)) {
    const [r, account] = await Promise.all([hc(["read", address, "--lines", "0"]).catch(() => null), accountQuota(machine)]);
    const u = (r?.code === 0 && codexFooter(r.stdout ?? "")) || { codex: {} };
    u.limits = { ...account };
    for (const [field, key] of [["5h", "five_hour"], ["weekly", "seven_day"]]) {
      if (u.codex[field] != null) u.limits[key] = { ...u.limits[key], used_percentage: 100 - u.codex[field] };
    }
    return u;
  }
  if (!agent) return null;
  if (isHermes(agent) || isPiFamily(agent)) {
    let screen = "";
    try {
      const r = await hc(["read", address, "--lines", "0"]);
      if (r?.code === 0) screen = r.stdout ?? "";
    } catch { /* sin pantalla */ }
    const u = (isHermes(agent) ? hermesFooter(screen) : piShellFooter(screen)) ?? {};
    const lim = await opencodeGoLimits();
    if (lim && !u.limits) u.limits = lim;
    return (u.context || u.limits) ? u : null;
  }
  if (!isClaude(agent)) return null;
  if (!machine) {
    const txt = await readTextFile(`${appHome()}/data/huoxia-rose/usage/${id}.json`);
    return txt ? normalize(JSON.parse(txt)) : null;
  }
  const r = await exec("sh", ["-c", `cat "$HOME/${DIR}/${id}.json" 2>/dev/null`], { on: machine, timeout: 8000 });
  return r.code === 0 && r.stdout.trim() ? normalize(JSON.parse(r.stdout)) : null;
}

// 一群 Agent：本機各讀各的，遠端每台機器只跑一次 exec（一行一個檔：「id<TAB>json」）。
export async function readUsageMany(agents) {
  const out = {}, remote = {};
  for (const agent of agents) {
    const a = agent.address;
    const { machine, id } = split(a);
    if (!ID.test(id)) continue;
    if (!machine || isCodex(agent) || isHermes(agent) || isPiFamily(agent)) {
      try { const u = await readUsage(a, agent); if (u) out[a] = u; } catch {}
    } else if (isClaude(agent)) (remote[machine] ??= []).push(id);
  }
  for (const [machine, ids] of Object.entries(remote)) {
    try {
      const script = `for t in ${ids.join(" ")}; do f="$HOME/${DIR}/$t.json"; [ -f "$f" ] && printf '%s\\t%s\\n' "$t" "$(cat "$f")"; done; true`;
      const r = await exec("sh", ["-c", script], { on: machine, timeout: 8000 });
      for (const line of (r.stdout ?? "").split("\n")) {
        const tab = line.indexOf("\t");
        if (tab < 0) continue;
        try { out[`${machine}/${line.slice(0, tab)}`] = normalize(JSON.parse(line.slice(tab + 1))); } catch {}
      }
    } catch {}
  }
  return out;
}
