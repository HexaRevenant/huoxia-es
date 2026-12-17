// 報信語音：chicas -> TTS local (Qwen3-TTS VoiceDesign en 127.0.0.1:8765);
// resto y respaldo -> edge-tts (venv：appHome()/voice/venv). Caché en cache/voice.
import { exec, playSound, appHome } from "herdr";
import * as fs from "fs/promises";

/** @type {Record<string, string>} */
export const VOICES = {
  girl_0: "es-MX-DaliaNeural",
  girl_1: "es-ES-ElviraNeural",
  girl_2: "es-CO-SalomeNeural",
  girl_3: "es-CL-CatalinaNeural",
  girl_4: "es-PE-CamilaNeural",
  girl_5: "es-AR-ElenaNeural",
  girl_6: "es-EC-AndreaNeural",
  girl_7: "es-ES-XimenaNeural",
  girl_8: "es-DO-RamonaNeural",
  player: "es-MX-JorgeNeural",
  brother1: "es-ES-AlvaroNeural",
  brother2: "es-AR-TomasNeural",
  brother3: "es-CO-GonzaloNeural",
  brother4: "es-CL-LorenzoNeural",
  master: "es-PE-AlexNeural",
};

const DEFAULT_VOICE = "es-MX-DaliaNeural";
const RATE = "-3%";
const PITCH = "+12Hz";
const TTS_URL = "http://127.0.0.1:8765/say";
const dir = () => `${appHome()}/cache/voice`;
const bin = () => `${appHome()}/voice/venv/bin/edge-tts`;

/** @param {string} s */
function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}

/** @type {Map<string, Promise<unknown>>} */
const inflight = new Map();

/** @param {string} voice @param {string} text @param {string} file */
async function edgeSay(voice, text, file) {
  await exec(bin(), ["--voice", voice, `--rate=${RATE}`, `--pitch=${PITCH}`, "--text", text, "--write-media", file], { timeout: 40000 });
}

/** @param {string} key @param {string} text @param {string} file */
async function localSay(key, text, file) {
  const body = JSON.stringify({ text, key });
  await exec("curl", ["-sSf", "--max-time", "90", "-X", "POST", TTS_URL,
    "-H", "Content-Type: application/json", "-d", body, "-o", file], { timeout: 100000 });
}

/** @param {string} key @param {string} text */
export async function speak(key, text) {
  if (!text || !text.trim()) return null;
  const voice = VOICES[key] ?? DEFAULT_VOICE;
  const isGirl = key.startsWith("girl_");
  const localFile = `${dir()}/qwen-${key}-${hash(text + "|qwen1")}.wav`;
  const edgeFile = `${dir()}/${voice}-${hash(text + "|" + RATE + "|" + PITCH)}.mp3`;
  try {
    await fs.mkdir(dir(), { recursive: true });
    let file = isGirl ? localFile : edgeFile;
    if (!(await fs.exists(file))) {
      let p = inflight.get(file);
      if (!p) {
        p = (isGirl ? localSay(key, text, file) : edgeSay(voice, text, file)).finally(() => inflight.delete(file));
        inflight.set(file, p);
      }
      try {
        await p;
      } catch {
        // respaldo edge-tts si el TTS local falla
        if (isGirl) {
          file = edgeFile;
          if (!(await fs.exists(file))) await edgeSay(voice, text, file);
        }
      }
      if (!(await fs.exists(file))) return null;
    }
    playSound(file);
    return file;
  } catch {
    return null;
  }
}
