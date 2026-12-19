# LondonSpeak – jätkuprompt (seis 2026-12-19, v29)

Sa jätkad eesti→inglise keeleõppe veebiäpi **LondonSpeak** arendust. Omanik on Jack (Erko London). Suhtle eesti keeles, lühidalt ja otse.

## Kust alustada
1. Repo: `github.com/erklnd/londonspeak` (privaatne, haru `main`). Loe kõigepealt `CLAUDE.md`, `SEIS.md` (mis on tehtud / tegemata), `JATKUPROMPT.md` (pikem taust) ja `AUDIT-UX.md`.
2. Live: https://snb.ee/londonspeak/ (Namecheapi jagatud majutus, cPanel, PHP 8.3, SQLite). Privaatkaust `~/londonspeak-private/` (API võti, andmebaas, helifailid) EI OLE repos ega tohi sinna minna.
3. Testid: `python3 tests/e2e.py` (Playwright, 316 kontrolli, mock-AI). Iga muudatuse järel peavad kõik läbima.

## Tehniline pilt
- Vanilla JS PWA, raamistikku pole. Failid laetakse järjekorras `app.js → app2.js → app3.js → app4.js → app5.js`; hilisem fail kirjutab varasema funktsioone üle (muster `const x7=x; x=function(){…}`). Iga JS/CSS fail peab jääma alla 64 000 baidi.
- `api.php`: kontod, sessioonid, CSRF (`X-CSRF`), päringupiirangud `rl()`, olek (`a=state`, liitmine `srv` versiooniga), TTS (`a=tts`), AI (`a=chat`, `a=check`; Anthropic Messages API, võti privaatses `config.php`).
- Hääl: eesti keel TartuNLP; inglise keel Kokoro (hääl `af_heart`) omaniku VPS-is `159.198.74.218` – teenus `/opt/londonspeak-tts/server.py` (Flask, port 127.0.0.1:8787), nginx `conf.d/londonspeak-tts.conf` (Host `ls-tts.local`, lubatud ainult majutuse IP 198.54.125.115). `api.php` küsib sealt puuduva lause ja salvestab vahemällu. VPS-i protsessor on vana (ainult SSE2/SSE3, x86-64-v1): NumPy peab olema 2.2.6; AVX-i nõudvad teegid ei tööta. Samas VPS-is jookseb teine projekt (`/opt/bckshot-london`) – seda ja olemasolevat nginxi seadistust ei tohi puutuda.
- Versiooni tõstmisel muuda `?v=` failis `index.html` ja `V` + `?v=` failis `sw.js`.
- Lehel on CSP (`script-src 'self'`): inline-skripte ega `onclick="…"` atribuute ei tohi lisada.

## TÄHTSAIM TEGEMATA TÖÖ: päris häälvestlus (omaniku otsene nõue)
Omanik testib iPhone'is, sageli rakendusesisese brauseriga. Seal `webkitSpeechRecognition` ei tööta ja äpp ütleb „Kõnetuvastus ei tööta selles brauseris – kirjuta vastus". **Seda teadet ei taha ta enam kunagi näha.** Nõue:
- Vestlus Samiga (AI-sõber) töötab nagu telefonikõne inimesega: midagi ei pea vajutama, äpp saab ise aru, millal kasutaja lõpetas, vastab häälega ja hakkab kohe uuesti kuulama. Kasutaja saab Samile vahele rääkida.
- Lahendus ei tohi sõltuda brauseri kõnetuvastusest. Soovitatav tee: mikrofon `getUserMedia` kaudu → PCM `AudioContext`-ist → kliendis vaikuse tuvastus (VAD, lõpp ~1 s vaikust) → 16 kHz WAV `api.php?a=stt` → VPS-i teenus `/stt` → tekst. VPS-is kasuta mootorit, mis töötab ilma AVX-ita (nt sherpa-onnx + Moonshine/Whisper ONNX või natiivselt kompileeritud whisper.cpp väikese `audio_ctx`-iga). Mõõda latentsust; siht on alla 2 s lause kohta.
- Sami vastus tükelda lauseteks ja hakka esimest lauset mängima kohe, kui see on valmis (praegu oodatakse terve vastuse heli 5–7 s).
- Ekraanil peab olema kogu aeg selge, mis toimub: „Kuulan" / „Mõtlen" / „Sam räägib", suur ja rahulik. Tekstisisestus jääb varuvariandiks, aga mitte veateatena.
- VPS-i pääseb ainult omanik: anna talle ÜKS käsk kujul `curl -fsSL https://snb.ee/londonspeak/<skript>.txt | sudo bash`, mis lõpus saadab diagnostika `vpslog.php` kaudu (vt `server-tools/vps-fix.txt` kui näidist). Ära nõua temalt logide ümbertrükkimist.
- iPhone'i Safaris ja rakendusesiseses brauseris tuleb see päriselt läbi proovida (omaniku ekraanipiltide abil), mitte ainult arvuti Chrome'is.

## Järgmised tööd
1. iPhone: klaviatuuri avamisel peab vestluse sisu jääma nähtavaks (v29-s parandus `html.kb`, iPhone'is kontrollimata).
2. Lausepõhised vastusevariandid (praegu üks õige tõlge lause kohta + üldreeglid).
3. Kogu äpi läbiklõpsamine live'is telefonivaates; iga segane ekraan lihtsamaks (vt `AUDIT-UX.md`).
4. Graafika viimistlus (hele teema, arvutivaade).

## Kuidas omanikuga töötada
- „Tee professionaalseks / korda" tähendab: auditeeri olemasolev äpp ja paranda leitud vead kohe. Ära lisa uusi funktsioone enne, kui olemasolev töötab.
- Tee töö lõpuni ise, ära küsi pidevalt luba. Enne iga serverimuudatust tee varukoopia (`~/londonspeak-varukoopia-<kuupäev>-vN`).
- Ära palu tal sisestada võtmeid vestlusesse. AI krediidi kulutamiseks (nt massgenereerimine) küsi enne selget jah-sõna.
- Ütle ausalt, mis on kontrollitud ja mis mitte. Lõpus uuenda `SEIS.md`, tee commit ja push.

## Valmisoleku kriteerium
Omanik avab iPhone'is lingi, vajutab „Alusta tänast tundi" või „Vestle Samiga" ja kõik toimib ilma ühegi veateate, segase ekraani või käsitsi nupuvajutuseta vestluse ajal; hääl on igal pool sama ja loomulik.
