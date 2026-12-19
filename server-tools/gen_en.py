# LondonSpeak: loob inglise neurohääle (Kokoro, hääl af_heart) heli kõigile lausetele, dialoogidele, lugudele ja üksiksõnadele.
# Käivita: cd ~/londonspeak-private/kokoro && TMPDIR=$PWD/tmp ./venv/bin/python gen_en.py
# Kui kõik on valmis, tekib fail tts-en/.done ja äpp lülitub neurohäälele (api.php 'me' → en).
import json, hashlib, os, re, sys, wave, fcntl

HERE = os.path.dirname(os.path.abspath(__file__))
B = os.path.expanduser('~/snb.ee/londonspeak')
O = os.path.expanduser('~/londonspeak-private/tts-en')
os.makedirs(O, exist_ok=True)
_lk = open(os.path.join(HERE, 'gen.lock'), 'w')
try:
    fcntl.flock(_lk, fcntl.LOCK_EX | fcntl.LOCK_NB)
except OSError:
    sys.exit(0)
T = []
for f in ('content.json', 'content2.json', 'content3.json'):
    p = os.path.join(B, f)
    if not os.path.isfile(p):
        continue
    c = json.load(open(p, encoding='utf-8'))
    for u in c.get('units', []):
        T += [i[1] for i in u['items']]
    for d in c.get('dialogs', []):
        T += [t['en'] for t in d['turns']]
    for s in c.get('sounds', []):
        T += s['sentences']
        T += [w for pair in s.get('pairs', []) for w in pair]
sp = os.path.join(B, 'stories.json')
if os.path.isfile(sp):
    for s in json.load(open(sp, encoding='utf-8')):
        for para in s['paras']:
            parts = [x.strip() for x in re.findall(r'[^.!?]+[.!?]+["\u201d]?\s*', para)]
            T += parts or [para]
T = sorted(set(t.strip() for t in T if t.strip()))
W = set()
for t in T:
    W.update(re.findall(r"[a-z][a-z'-]*", t.lower()))
for f in ('glossary.json', 'glossary2.json', 'glossary3.json'):
    p = os.path.join(B, f)
    if os.path.isfile(p):
        W.update(k.lower() for k in json.load(open(p, encoding='utf-8')) if ' ' not in k)
T += sorted(w.strip("'-") for w in W if w.strip("'-") and w.strip("'-") not in T)
path = lambda t: os.path.join(O, hashlib.sha256(t.encode('utf-8')).hexdigest() + '.wav')
todo = [t for t in T if not (os.path.isfile(path(t)) and os.path.getsize(path(t)) > 1000)]
flag = os.path.join(O, '.done')
if not todo:
    open(flag, 'w').write(str(len(T)))
    sys.exit(0)
if os.path.isfile(flag):
    os.remove(flag)
import numpy as np, onnxruntime as ort
from kokoro_onnx import Kokoro
from kokoro_onnx.config import EspeakConfig
S = os.path.expanduser('~/londonspeak-private/piper/venv/lib/python3.11/site-packages/')
so = ort.SessionOptions()
so.intra_op_num_threads = 2
so.inter_op_num_threads = 1
k = Kokoro.from_session(ort.InferenceSession(os.path.join(HERE, 'kokoro32.onnx'), so, providers=['CPUExecutionProvider']), os.path.join(HERE, 'voices.bin'),
                        espeak_config=EspeakConfig(lib_path=S + 'piper_phonemize.libs/libespeak-ng-e09f6b87.so.1.1.51', data_path=S + 'piper_phonemize/espeak-ng-data'))
n = bad = 0
for t in todo:
    f = path(t)
    tmp = f + '.%d.tmp' % os.getpid()
    try:
        s, sr = k.create(t, voice='af_heart', speed=1.0, lang='en-us')
        if len(s) < sr * 0.15:
            raise ValueError('liiga lühike')
        with wave.open(tmp, 'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
            w.writeframes((np.clip(s, -1, 1) * 32767).astype('int16').tobytes())
        os.replace(tmp, f)
        n += 1
    except Exception as e:
        bad += 1
        print('viga:', t[:60], repr(e)[:120], flush=True)
    if (n + bad) % 25 == 0:
        print('tehtud', n, '/', len(todo), flush=True)
if bad <= len(T) // 100:
    open(flag, 'w').write(str(len(T)))
print('valmis, uusi:', n, 'vigu:', bad, '/', len(T), flush=True)
