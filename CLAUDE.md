# LondonSpeak
Jacki isiklik inglise keele õppeäpp. Live: https://snb.ee/londonspeak/ (snb.ee basic-auth, /home/hankaisp/snb.ee/londonspeak).
- index.html (kest) + app.css + app.js + app2.js + app3.js (kontod, teema, AI-sõber) + app4.js (külaline, õppija mudel, sõnastik, väljakutsed, push, boot) + glossary.json (vanilla JS). Vaated: Täna, Rada, Räägi (rollimängud/AI Sam/hääldus), Areng, Seaded. Sisseelamine + tasemetest.
- Harjutused: intro, speak (kõnetuvastus), build (sõnaplokid), pick (kuula ja vali), type. FSRS-4.5, oskuste statistika S.sk, saavutused.
- content.json – 30 teemat (A1–B2, 300 lauset), 6 dialoogi, 6 hääldusdrilli.
- api.php – kontod/sessioonid (SQLite ls.sqlite), memory, report, admin, tts (Neurokõne, vahemälu), state (toores JSON sünk), chat/check (Anthropic; võti ~/londonspeak-private/config.php).
- Testid: python3 tests/e2e.py (Playwright, mobiil+arvuti, läbib kogu tunni). Ei lähe serverisse. Enne muutmist varukoopia ~/londonspeak-varukoopia-*.
- Versiooni tõstmisel muuda ?v= index.html-is ja sw.js V.

- app5.js: kursuse struktuur (tunni leht, testid, tasemeeksam, tunnistus, õppekava); goals.json = õpieesmärgid; dict/ = suur sõnastik (20 000 sõna, laetakse osade kaupa).
