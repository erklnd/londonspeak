# LondonSpeak – üleandmine uuele arendajale / AI-le

Loe seda faili esimesena, siis `CLAUDE.md` (failide kaart ja reeglid) ja `SEIS.md` (mis on tehtud, mis pooleli, auditi tegemata nimekiri).

## Mis see on
Eestikeelse liidesega inglise keele õppeäpp (PWA). Live: https://snb.ee/londonspeak/
- Klient: puhas JavaScript ilma raamistikuta – `app.js`, `app2.js`, `app3.js`, `app4.js`, `app5.js` (hilisem fail kirjutab varasema funktsioone üle; vt CLAUDE.md), `app.css`, `index.html`, `sw.js`.
- Server: `api.php` (PHP 8.3, SQLite, sessioonid, CSRF), `lib_push.php`, `push_cron.php`, `warm.php`.
- Sisu: `content.json`, `content2.json`, `content3.json` (120 tundi, 1200 lauset), `stories.json`, `glossary*.json`, `goals.json`, `dict/` (suur sõnastik; repos on 1722 sõna näidis, serveris 20 000).
- Testid: `tests/e2e.py` (Playwright, Chromium, võlts-AI). Käivitus: `pkill -f "php -S"; python3 tests/e2e.py`.

## Majutus
Namecheapi jagatud majutus (cPanel, LiteSpeed, CloudLinux). Avalik kaust `~/snb.ee/londonspeak/`, privaatne `~/londonspeak-private/` (config.php API võtmega, ls.sqlite, tts/ eesti heli, tts-en/ inglise heli, kokoro/ ja piper/ häälemudelid, dict/ sõnastiku generaator ja raw.json). Privaatset kausta EI OLE selles repos ega tohi siia panna.
Juurutamine: kopeeri muudetud failid avalikku kausta ja tõsta versiooni `?v=N` failides index.html, app.js, app4.js, app5.js ning `V='ls-vN'` failis sw.js. Enne iga muudatust tee serveris varukoopia.

## Seis (19.12.2026, v26)
Töötab: tunnid, kordamine (FSRS), tunnitest, tasemeeksam, tunnistus, AI-vestlus (Anthropic API), rollimängud, lood, sõnastik, külalisrežiim, kontod.
Suurim teadaolev probleem: äppi pole kunagi testitud päris iPhone'is (WebKit). Enamik kasutaja leitud vigu on olnud iOS-i heli ja kõnetuvastusega seotud. Rakendusesisestes brauserites (WKWebView) kõnetuvastus ei tööta.

## Mida teha järgmisena (tähtsuse järjekorras, täpsem loend SEIS.md lõpus „AUDITIST TEGEMATA“)
1. Testi päris iPhone'is Safaris: heli, mikrofon, klaviatuur, koduekraanile lisatud äpp.
2. Avalehe lihtsustamine (10 plokki → üks selge tegevus), ühtsed nimetused (tund, kordamine, test).
3. Arengu ja seadete vaate lihtsustamine; Räägi-vaate kattuvad jaotised.
4. Vastuse variandid lausete juurde (praegu on igal lausel üks õige vastus).
5. Sünkroonimine: serveri revisjon + kaardipõhine liitmine (praegu viimane kirjutaja võidab).
6. API kaitse: TTS-otspunkti piirangud, e-posti kinnitamine enne AI kasutamist.
7. Inglise hääl: Kokoro heli loomine serveris on aeglane (~40 s lause); kiire lahendus vajab VPS-i või tasulist TTS-i.

## Reeglid, mida omanik ootab
- Vastused ja liides eesti keeles, otsekohene toon.
- „Tee professionaalseks“ tähendab: auditeeri ja paranda olemasolevat, mitte lisa uusi funktsioone.
- Iga muudatus testitakse ja klõpsatakse brauseris läbi; SEIS.md uuendatakse töö lõpus.
