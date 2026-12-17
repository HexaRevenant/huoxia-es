#!/usr/bin/env python3
"""Servidor TTS local (Qwen3-TTS VoiceDesign via mlx-audio) para las voces de huoxia-rose.

Escucha en 127.0.0.1:8765
  GET  /health            -> {"ok": true}
  POST /say {"text","key"} -> audio/wav (24 kHz mono)
"""
import json
import os
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import numpy as np
from mlx_audio.audio_io import write as audio_write
from mlx_audio.tts.utils import load_model

MODEL_ID = os.environ.get("TTS_MODEL", "mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-8bit")
PORT = int(os.environ.get("TTS_PORT", "8765"))

BASE = ("A sultry, seductive adult woman's voice: low warm breathy timbre, slow teasing pace, "
        "soft and alluring, natural Latin American Spanish accent.")
INSTRUCT = {
    "girl_0": BASE + " Cold beauty, calm and aloof but teasing, red lips.",
    "girl_1": BASE + " Gentle and serene, sweet, soft smile in her voice.",
    "girl_2": "A playful flirty young adult woman's voice: sweet, teasing, giggly and seductive, breathy, Latin American Spanish accent.",
    "girl_3": "A mischievous smoky adult woman's voice: teasing, confident, slightly raspy, playful and seductive, Latin American Spanish accent.",
    "girl_4": "A proud confident mature woman's voice: low and smooth, commanding yet seductive, slow pace, Latin American Spanish accent.",
    "girl_5": "A cool mature woman's voice: deep, smooth, aloof but sultry, slow and breathy, Latin American Spanish accent.",
    "girl_6": "A shy sweet young adult woman's voice: soft, light and whispery, timid but flirty, Latin American Spanish accent.",
    "girl_7": "A gentle elegant woman's voice: warm and tender, soft and calm, mildly teasing, Latin American Spanish accent.",
    "girl_8": "A bright confident young adult woman's voice: clear and warm, energetic but seductive, Latin American Spanish accent.",
}

print("loading TTS model...", flush=True)
MODEL = load_model(MODEL_ID)
print("model ready", flush=True)
LOCK = threading.Lock()


def synth(text, key):
    instruct = INSTRUCT.get(key, BASE)
    chunks = []
    sr = 24000
    with LOCK:
        for res in MODEL.generate(text=text, instruct=instruct, lang_code="spanish"):
            audio = np.array(res.audio)
            if audio.size:
                chunks.append(audio)
                sr = getattr(res, "sample_rate", sr) or sr
    if not chunks:
        raise RuntimeError("no audio generated")
    return np.concatenate(chunks), sr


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
