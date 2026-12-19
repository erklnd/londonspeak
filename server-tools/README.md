# Serveri tööriistad (asuvad ~/londonspeak-private/piper, mitte veebikaustas)
- venv: /opt/alt/python311 venv, piper-tts==1.2.0, numpy==1.26.4, onnxruntime==1.16.3 (uuemad ei tööta selle serveri CPU/glibc-ga).
- Hääl: en-us-lessac-medium.onnx (GitHub rhasspy/piper v0.0.2).
- gen_en.py loob ~/londonspeak-private/tts-en/<sha256(tekst)>.wav kõigile lausetele, dialoogidele ja lugudele. Pärast uue sisu lisamist käivita uuesti:
  cd ~/londonspeak-private/piper && nice -n 19 ./venv/bin/python gen_en.py
- api.php?a=tts&v=en&t=... serveerib faili või annab 404 (siis kasutab äpp seadme häält).

## Cron
Serveris on cron `londonspeak-inglise-heli` (17,47 * * * *): käivitab gen_en.py, kui see parajasti ei jookse. Uue sisu inglise heli valmib seega ise; eesti heli jaoks käivita `php warm.php`.

## Suur sõnastik (20 000 sõna)
`gen_dict.php` asub serveris kaustas `~/londonspeak-private/dict/`. Käivitus: `php gen_dict.php` (jätkab pooleli jäänud kohast, kasutab config.php API võtit, ~340 päringut). Tulemus: `snb.ee/londonspeak/dict/*.json`. Ainult failide uuesti koostamine: `php gen_dict.php build`.

## Inglise hääl: Kokoro (alates 19.12)
Piper on asendatud Kokoroga, vt SEIS.md v15b. Skript: server-tools/gen_en.py → serveris ~/londonspeak-private/kokoro/gen_en.py. Käivitus: `cd ~/londonspeak-private/kokoro && TMPDIR=$PWD/tmp nice -n 19 ./venv/bin/python gen_en.py`. Piperi venv peab alles jääma (sealt tuleb espeak-teek).
