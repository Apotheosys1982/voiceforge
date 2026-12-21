import hashlib, pathlib, subprocess, tarfile, tempfile
root = pathlib.Path("build")
name = "kokoro-int8-multi-lang-v1_0"
with tempfile.TemporaryFile() as archive:
    subprocess.run(["curl","-fsSL","--retry","2",f"https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/{name}.tar.bz2"],stdout=archive,check=True)
    archive.seek(0)
    if hashlib.file_digest(archive, "sha256").hexdigest() != "72c347230107ef8a31098ec4d468a605244beef5f1ed00db97efa13518800653":
        raise SystemExit("Model archive checksum mismatch")
    archive.seek(0)
    with tarfile.open(fileobj=archive,mode="r:bz2") as model:
        model.extractall(root,filter="data")

(root / name / ".verified").touch()
