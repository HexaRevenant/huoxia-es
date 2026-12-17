#!/usr/bin/env python3
"""Servidor TTS local (Qwen3-TTS VoiceDesign via mlx-audio) para las voces de huoxia-rose.

Escucha en 127.0.0.1:8765
  GET  /health            -> {"ok": true}
  POST /say {"text","key"} -> audio/wav (24 kHz mono)
"""
import json
import os
import re
import threading
import unicodedata
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import numpy as np
from mlx_audio.audio_io import write as audio_write
from mlx_audio.tts.utils import load_model

MODEL_ID = os.environ.get("TTS_MODEL", "mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-8bit")
PORT = int(os.environ.get("TTS_PORT", "8765"))

BASE = "Una mujer joven de voz natural y agradable; habla español latinoamericano nativo."
INSTRUCT = {
    "girl_0": "Una mujer joven de belleza fría y serena, voz baja y pícara con labios rojos; habla español latinoamericano nativo.",
    "girl_1": "Una mujer joven de voz dulce y serena, suave y tranquila, con una sonrisa leve; habla español latinoamericano nativo.",
    "girl_2": "Una mujer joven dulce, coqueta y juguetona, de voz clara y alegre; habla español latinoamericano nativo.",
    "girl_3": "Una mujer joven mexicana de voz ronca y coqueta; habla español latinoamericano nativo.",
    "girl_4": "Una mujer adulta madura, de voz grave y suave, segura y elegante, algo sensual; habla español latinoamericano nativo.",
    "girl_5": "Una mujer madura de voz grave, fría y pausada, apenas ronca y muy segura; habla español latinoamericano nativo.",
    "girl_6": "Una mujer joven de voz suave y tímida, dulce y casi susurrante; habla español latinoamericano nativo.",
    "girl_7": "Una mujer joven de voz cálida y elegante, tranquila y tierna, algo juguetona; habla español latinoamericano nativo.",
    "girl_8": "Una mujer joven de voz clara y alegre, viva y segura, cariñosa y coqueta; habla español latinoamericano nativo.",
}
# 使用者：「la última (D, descripción en español corta) era la que oía más natural」→ INSTRUCT en español.

print("loading TTS model...", flush=True)
MODEL = load_model(MODEL_ID)
print("model ready", flush=True)
LOCK = threading.Lock()

# Language guard: sampling sometimes drifts to English/Italian-ish accents; check with Whisper
# (base, CPU, ~1 s) and regenerate up to 3 times. Accept only language == "es" with decent prob.
try:
    from faster_whisper import WhisperModel
    print("loading Whisper base (language guard)...", flush=True)
    ASR = WhisperModel("base", device="cpu", compute_type="int8")
    print("loading Whisper small (guard tiebreaker)...", flush=True)
    ASR_SMALL = WhisperModel("small", device="cpu", compute_type="int8")
except Exception as e:  # noqa: BLE001
    ASR = None
    ASR_SMALL = None
    print("whisper guard disabled:", e, flush=True)


def _resample(a, sr, to=16000):
    if sr == to or len(a) == 0:
        return a
    n = max(1, int(len(a) * to / sr))
    x = np.linspace(0, len(a) - 1, n)
    return np.interp(x, np.arange(len(a)), a).astype(np.float32)


_PUNCT = re.compile(r"[^a-z0-9]+")


def _words(s):
    s = unicodedata.normalize("NFD", s.lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return [w for w in _PUNCT.split(s) if w]


def _repetitive(tr, text):
    """True when Whisper hears extra/looped words — Qwen3-TTS occasionally repeats a word or phrase."""
    toks, exp = _words(tr), _words(text)
    n_exp = max(1, len(exp))
    if len(toks) > max(8, int(n_exp * 1.9)):
        return True
    for n in (2, 3, 4):
        for i in range(len(toks) - 2 * n + 1):
            if toks[i:i + n] == toks[i + n:i + 2 * n]:
                return True
    run = 1
    for i in range(1, len(toks)):
        run = run + 1 if toks[i] == toks[i - 1] else 1
        if run >= 3:
            return True
    return False


def _verdict(text, audio, sr):
    """(ok, reason): Spanish (>= 0.60), sane duration, no stutter/loop."""
    if ASR is None:
        return True, ""
    dur = len(audio) / float(sr or 1)
    x = _resample(audio, sr)
    segs, info = ASR.transcribe(x, beam_size=1, vad_filter=False)
    tr = "".join(s.text for s in segs)
    lang_ok = info.language == "es" and info.language_probability >= 0.60
    if not lang_ok:
        # base mislabels some clean takes (e.g. as "la"); small is a slower but reliable tiebreaker
        if ASR_SMALL is not None:
            segs2, info2 = ASR_SMALL.transcribe(x, beam_size=1, vad_filter=False)
            tr2 = "".join(s.text for s in segs2)
            if info2.language == "es" and info2.language_probability >= 0.60:
                lang_ok, tr = True, tr2
        if not lang_ok:
            return False, f"{info.language} {info.language_probability:.2f}"
    if dur > 0.25 * len(text) + 6.0:
        return False, f"long {dur:.1f}s"
    if _repetitive(tr, text):
        return False, f"repeat {tr[:60]!r}"
    return True, ""


def synth(text, key):
    instruct = INSTRUCT.get(key, BASE)
    last = None
    limit = int(3.6 * len(text) + 96)  # codec tokens @ 12 Hz ≈ 0.3 s/char + 8 s ceiling; blocks runaway loops
    for attempt in range(3):
        chunks = []
        sr = 24000
        with LOCK:
            for res in MODEL.generate(text=text, instruct=instruct, lang_code="spanish", max_tokens=limit):
                audio = np.array(res.audio)
                if audio.size:
                    chunks.append(audio)
                    sr = getattr(res, "sample_rate", sr) or sr
        if not chunks:
            continue
        out = np.concatenate(chunks)
        last = (out, sr)
        ok, why = _verdict(text, out, sr)
        if ok:
            if attempt:
                print(f"guard: accepted attempt {attempt + 1} key={key}", flush=True)
            return out, sr
        print(f"guard: rejected attempt {attempt + 1} key={key} ({why})", flush=True)
    if last is None:
        raise RuntimeError("no audio generated")
    return last


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def _send(self, code, ctype, body):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path.startswith("/health"):
            self._send(200, "application/json", b'{"ok": true}')
        else:
            self._send(404, "text/plain", b"not found")

    def do_POST(self):
        try:
            n = int(self.headers.get("Content-Length", "0"))
            data = json.loads(self.rfile.read(n) or b"{}")
            text = (data.get("text") or "").strip()
            key = data.get("key") or ""
            if not text:
                raise ValueError("empty text")
            audio, sr = synth(text, key)
            tmp = f"/tmp/tts_say_{os.getpid()}.wav"
            audio_write(tmp, np.asarray(audio, dtype=np.float32), sr, format="wav")
            with open(tmp, "rb") as f:
                body = f.read()
            try:
                os.unlink(tmp)
            except OSError:
                pass
            self._send(200, "audio/wav", body)
        except Exception as e:  # noqa: BLE001
            self._send(500, "text/plain", str(e).encode())


if __name__ == "__main__":
    print(f"listening on 127.0.0.1:{PORT}", flush=True)
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
