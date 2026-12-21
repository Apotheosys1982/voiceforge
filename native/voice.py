"""Local synthesis worker. No network, microphone or persistent audio."""
import base64
import io
import json
from pathlib import Path
import sys
import wave
import numpy as np
import sherpa_onnx as onnx

root = Path(__file__).resolve().parents[1] / "build/kokoro-int8-multi-lang-v1_0"
def path(filename):
    return str(root / filename)

kokoro = onnx.OfflineTtsKokoroModelConfig(
    model=path("model.int8.onnx"), voices=path("voices.bin"),
    tokens=path("tokens.txt"), data_dir=path("espeak-ng-data"),
    lexicon="", lang="en-us")
config = onnx.OfflineTtsConfig(model=onnx.OfflineTtsModelConfig(
    kokoro=kokoro, num_threads=2, provider="cpu"), max_num_sentences=1)
if not config.validate():
    raise RuntimeError("Invalid local voice installation")
engine = onnx.OfflineTts(config)
def synthesize(job):
    audio = engine.generate(job["text"], sid=job["speaker"], speed=job["rate"]/180)
    samples = np.asarray(audio.samples)
    if samples.size == 0 or not np.isfinite(samples).all() or not np.max(np.abs(samples)):
        raise RuntimeError("No speech generated")
    stream = io.BytesIO()
    with wave.open(stream, "wb") as out:
        out.setparams((1, 2, audio.sample_rate, 0, "NONE", ""))
        out.writeframes((np.clip(samples, -1, 1) * 32767).astype("<i2").tobytes())
    return base64.b64encode(stream.getvalue()).decode("ascii")


for line in sys.stdin:
    print(synthesize(json.loads(line)), flush=True)
