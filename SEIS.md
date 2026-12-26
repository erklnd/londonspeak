# SEIS (2026-12-18, v2)
## Tehtud
- Koodikontroll (26.12.2026): PHPStan ja ESLint, üks samm enne teste, seaded `.github/lint/`. Teist linterit ei lisata; uus viga peatab töö. Töövoog `koodikontroll.yml`.
- v1 (18.12): põhiäpp. v2 (18.12 õhtu): premium-ümberkujundus – sisseelamine + tasemetest, õpirada tähtedega, 5 harjutusetüüpi + tagasiside, Areng-vaade (tase, oskused, mälu, prognoos, heatmap, saavutused), PNG ikoonid, iOS/Android install, helid/värin.
- Parandatud: server salvestas cards={} kui [] → edenemine kadus. Nüüd toores JSON.
- v3 (18.12 hilisõhtu): sõna puudutamisel tähendus + hääl (670-sõnaline sõnastik glossary.json), teema avaleht grammatikaga, Grammatika-raamatukogu, vigade parandamise režiim, uued harjutused (täida lünk, kuula ja kirjuta), tunni kokkuvõte lausetega. JS jagatud: app.js + app2.js (<64KB fs_write piir).
- v4 (18.12 öö, ARENDUSPROMPT faas 1 + osa 2–3): kontod (SQLite ~/londonspeak-private/ls.sqlite, Argon2id, sessioonid, CSRF, rate limit, maagiline link, eksport, kustutamine, admin), esimene konto = admin ja pärib vana state.json; hele/tume teema; AI-keelesõber (mälu tabelis memory, vestlus jätkub, käed-vabad, raport → fraasid kordamisse S.myw / my:N kaardid); õppija mudel v1 (nõrgad laused + viimati õpitu läheb AI-le). app3.js = auth+teema+sõber+boot. Testis AI mock: /home/claude/mock + config api_url.
- v5 (19.12): külalisrežiim (täisversioon ilma kontota, konto loomisel edenemine kaasa), C1 tase + 18 uut teemat (48 teemat / 480 lauset), õppija mudel v2 (nõrgad teemad, nõrgim oskus, adaptiivne uute lausete arv, fookus AI-le), adaptiivne tasemetest, sõnastik (otsing + AI define vahemäluga tabelis dict), päeva väljakutsed, nädala liiga (virtuaalsed rivaalid), seeria külmutus, Web Push (lib_push.php, ~/londonspeak-private/push_cron.php, cron iga tund :02), app4.js (käivitus on nüüd seal), capacitor/ juhend.
- v6 (19.12): +8 teemat (56 teemat / 560 lauset), lood (stories.json: 6 lugu A1–C1, kuulamine + küsimused), glossary2.json (kõik lausete ja lugude sõnad tõlgitud; test kontrollib), lüngaharjutuse valikute parandus, staatiliste failide vahemälu (.htaccess, 30 p; iga väljalaskega tõsta ?v= ja sw V).
- v7 (19.12 öö): +10 teemat failis content2.json (kokku 66 teemat / 660 lauset; app liidab ja sordib id järgi – uued teemad lisa content2.json-i), +4 lugu (10), Sõnasprint (60 s sõnamäng, rekord S.gbest), glossary2 täiendatud (test nõuab, et kõik sõnad oleks tõlgitud).
- v8 (19.12): Admin → AI seaded: API võtme saab sisestada äpis (admin_cfg kirjutab config.php, testib ühendust, võtit tagasi ei näidata); AI külalistele vaikimisi väljas (config ai_guests, lüliti adminis).
- v9 (19.12): AI võti live'is sees (health ai:true). AI jätab meelde vestlustes tehtud vead (tabel errs, lähevad tagasi AI prompti), vaated „Minu vead“ (+ parandamise harjutus) ja „Vestlused“ (ajalugu raportiga) Arengu all; avalehe „Harjuta“ ruudustik (practiceGrid).
- v10 (19.12): +17 teemat (kokku 83 teemat / 830 lauset), sh energia ja päikesepaneelid, ehitus, tarnijad, 3 inseneeria teemat; AI erialasõnade pakk (api 'pack', sõnastiku vaates); uued AI-režiimid (õpetaja, tehniline arutelu, väitlus, jutuvestmine); päris Anthropicu ühendus serverist kontrollitud (HTTP 200).
- v11 (19.12): häälte valik eelkuulamisega (Seaded → Hääled: eesti 10 häält, inglise seadme hääled, eraldi AI-sõbra hääl S.set.frV), AI-sõbra iseloom (S.set.frStyle → prompt), +7 teemat (kokku 90 teemat / 900 lauset).
- v12 (19.12): inglise neurohääl serverist (Piper, Lessac US) – töötab Namecheapi jagatud majutuses, VPS-i pole vaja; laused/dialoogid/lood ette loodud (tts-en), äpp kasutab seda vaikimisi ja langeb tagasi seadme häälele (üksiksõnad, AI vastused). Vt server-tools/README.md. NB: pärast sisu lisamist käivita warm.php (eesti) JA gen_en.py (inglise).
- v13 (19.12): +30 teemat failis content3.json (kokku 120 teemat / 1200 lauset, plaan täis), glossary3.json (239 sõna); app.js laeb content2+content3, app4.js glossary2+glossary3; warm.php ja gen_en.py loevad ka content3. Serveris cron `londonspeak-inglise-heli` (17. ja 47. minutil) käivitab gen_en.py, kui see ei jookse – inglise heli valmib ise ka pärast uue sisu lisamist. Test: 212 kontrolli OK.
- v14 (19.12): vahelesegamine AI-sõbra käed-vabad vestluses (app4.js bargeIn: eraldi kõnetuvastus kuulab sõbra rääkimise ajal, kajafilter võrdleb sõnu vastuse tekstiga; ✋ nupp vestluse päises, S.set.barge); suure sõnastiku mootor (app4.js BD/bdLook/bdSearch, failid dict/index.json + e*.json + r*.json, laetakse osade kaupa; sõna puudutamisel ja sõnastiku otsingus); generaator server-tools/gen_dict.php (serveris ~/londonspeak-private/dict/, tõlgib 20 000 sagedasemat sõna kasutaja API võtmega – OOTAB KASUTAJA LUBA, sest kulutab API raha); +8 lugu (kokku 18). gen_en.py-l on nüüd lukk (gen.lock), cron ilma pgrep-ita. Test: 224 kontrolli OK (suur sõnastik testitud näidisandmetega).
- v15 (19.12): hääl ei vaheldu enam – inglise neurohääl lülitub sisse alles siis, kui KÕIK on valmis (gen_en.py kirjutab tts-en/.done, api.php 'me' → en, app4.js EN_READY); seni loeb kõike seadme hääl. gen_en.py loob nüüd heli ka üksiksõnadele (laused + sõnastikud), nii et valmimise järel on tunnis üks hääl ka sõna puudutamisel. AI-sõbra vestluses on alati üks (sõbra) hääl. Kasutaja kaebus: hääl kõlab robotlikult → pakutud loomulikum mudel (Kokoro), ootab luba allalaadimiseks.
- v15b (19.12, ainult server): inglise neurohääl vahetatud Piper → Kokoro (hääl af_heart, Ameerika; loomulikum). Kaust ~/londonspeak-private/kokoro (venv: numpy 1.26.4, onnxruntime 1.18.1, kokoro-onnx --no-deps, phonemizer-fork; mudel kokoro32.onnx = kokoro-v1.0.onnx fp32 325 MB, voices.bin; espeak-teek võetud Piperi venv-ist, TMPDIR peab olema kodukaustas, 2 lõime). int8 mudel on selles serveris 3× aeglasem. Kiirus ~40 s lause kohta (protsessoril pole AVX-i) → ~4000 klippi võtab 1–2 ööpäeva; cron `londonspeak-inglise-heli` (7,37) jätkab, lõpus tekib tts-en/.done ja äpp lülitub ise neurohäälele. Vanad Piperi failid: tts-en-piper (tagasivõtuks).
- v15c (19.12): suure sõnastiku esimene osa live'is – 1722 sagedast sõna käsitsi tõlgitud (server-tools/dict-1.txt, formaat sõna=tõlge), sõnastikus kokku ~3500 sõna. Lisamine: pane uus fail serverisse ~/londonspeak-private/dict/ ja käivita `php gen_dict.php import fail.txt` (liidab raw.json-i ja koostab dict/*.json). NB: dict/index.json on brauseris 30 päeva puhverdatud ?v= järgi → pärast sõnastiku täiendamist tõsta versiooni (index.html, app.js, app4.js, sw.js). 20 000 sõnani jõudmiseks: kas `php gen_dict.php` (kasutaja API raha, luba pole antud) või järgmised käsitsi osad. Kokoro heli: ~43 klippi tunnis → ~3 ööpäeva.
- v16 (19.12): kasutaja andis loa → gen_dict.php tõlgib serveris 20 000 sõna API võtmega (cron `londonspeak-sonastik-20000` */10, lukk gen.lock, lõpus done.flag; cron tuleb pärast valmimist kustutada). Parandatud viga: Anthropicu vastuse esimene plokk võib olla 'thinking' → tekst loetakse nüüd kõigist tekstiplokkidest (gen_dict.php JA api.php ai() – sama viga võis AI-sõbra vastused aeg-ajalt tühjaks jätta). dict/index.json laetakse cache:'no-cache'. Kasutaja nõue: hääl peab olema kõikjal sama inimlik hääl → AI-sõbra vastuste jaoks on vaja kiiret serverit (VPS) või tasulist TTS-i; jagatud majutuses Kokoro ~40 s/lause.
- v17–v18 (19.12): v17 = UX-lihv (app.css ümber kirjutatud, arvutis külgmenüü; vt allpool „Tehtud“). v18 = seaded rühmitatud (Õppimine / Välimus ja mugavus / kokkupandav „Hääle peenhäälestus“ <details class="card fold"> / üks „Salvesta seaded“ nupp). Sõnastik: 18 453 sõna avaldatud vahekokkuvõttena (php gen_dict.php build), tõlkimine jätkub 20 000-ni ja avaldab lõpus ise. VPS: kasutaja tahab Kokoro häält VPS-is, aga VPS pole vestlusega ühendatud (Compute → Add compute).
- v19 (19.12): kursuse struktuur failis app5.js (laetakse pärast app4.js) + goals.json (120 õpieesmärki). Tunni leht: eesmärk „Pärast seda tundi oskad“, ülesehitus Õpi → Harjuta → Test, reegel, laused kokkupandavas plokis. Tunni test startTest(uid): 10 küsimust (type/build/gap/dict), kordusteta (again:1), läbimiseks 80%, tulemus S.tests[uid]={s,d}. Tasemeeksam examIntro/startExam(L): 20 küsimust, tulemus S.exams[L]; eksam ei muuda S.cards ega S.mist (closeSes ümbris taastab X5.snap). Tunnistus showCert(L) (prinditav, @media print). Õppekava ja metoodika showCourse(). Ümbrised: vPath (taseme kirjeldus + eksaminupp), knowCard (testid ja tunnistused), homeExtras (õppekava link); klikid data-x5. Test: 246 kontrolli OK. Sõnastik 20 000 valmis, cron kustutatud.
- v20–v21 (19.12): VEAPARANDUSED pärast kasutaja kaebust ja live-QA-d (agent klõpsas live'i läbi). v20: api.php ai() saadab thinking:{type:disabled} (muidu sõi mõtlemine max_tokens ära → poolik JSON ekraanil), salvage() päästab pooliku JSON-i, toorest JSON-i ei tagastata kunagi; enHtml ei lõhu enam &quot;/&#39; (jutumärgid ja ülakomad). v21: vestluses saatmisnupp (mikrofon muutub nooleks, kui tekst on kirjutatud), soovituskiibid saadavad kohe, nupp „Lõpeta vestlus ja vaata raportit“ (alates 2 repliigist), stsenaariumi pealkiri eesti keeles (window.SCL), server: parandus ainult VIIMASE sõnumi kohta (LAST MESSAGE TO CHECK + similar_text kontroll), rollimäng algab rollis; he/she võrdselt õiged (score ümbris app5.js), „Kuula ja vali“ tagasiside näitab eestikeelset tähendust, sama harjutus ei tule kaks korda järjest (dedupQ), testis/eksamis küsimuse number, eksam taastab ka päeva loendurid ja oskuste statistika, tunni lehe päis parandatud, „1 lause“, külalise andmeteade, õpiraja „Jätka“. Test: 258 OK.
- v22–v23 (19.12): v22 = ülejäänud QA-vead: äpi enda sulgemiskinnitus (confirmClose app5.js), teema vahetub kohe, lünkharjutus ei vali nimesid, loo vale vastus 0 XP + kerimine nupuni, AI soovitused korrektses inglise keeles. v23 = graafika uuendus (agent, ainult app.css, 41,7 KB): kihilised tumedad pinnad, kuldne gradientnupp, „helirõngaste“ motiiv, õpiraja sõlmede olekud ja täpiline rada, astmestik plaanis, vestluse mullid, toast all tabiriba kohal, arvuti paneelivaade. Kasutab :has(), mask, backdrop-filter – iPhone'is silmaga kontrollimata. Agendi soovitud JS-muudatused (tegemata): emoji-ikoonid <span class=em>, typing-indikaator, SVG päevarõngas, lülitid selectide asemel, arvuti kaheveeruline avaleht.
- v24 (19.12): kasutaja kaebus „segane, tekst ja mikrofon läbisegi“ (pilt uue lause ekraanist) → iga harjutuse juures tööjuhis (.how5, HOW5 kaart app5.js shell-ümbrises); uue lause ekraan (exIntro ümber kirjutatud app5.js-is): lausekaart, üks „Kuula“ rida, mikrofon on ainus kuldne tegevus, „Edasi“ muutub kuldseks alles pärast järeleütlemist (enne „Jäta rääkimine vahele“). Lisaks: seadetes lülitid (input.sw), SVG-ikoonid õpiraja nuppudes (IC5), kirjutamise indikaator vestluses, vestluse sisestatud tekst ei kao ümberjoonistamisel. Test 262 OK.
- v25 (19.12): AUDITI PARANDUSED (kaks agenti: koodi/API audit + live UX audit; täisraportid vestluses). Tehtud: kõnetuvastus peatub sammu vahetusel (step→stopListen, doMic kontrollib qi), listen() valvekoer 2,5 s/12 s + selged veateated + micDead (mikrofoni rike → tund jätkub ilma rääkimata); eksam ei kirjuta enam kaarte (result() haru ss.mode==='exam'); admini XSS (esc(u.level)); iOS heli avamine touchend/click + <audio> eeltäitmine; neurohääle AbortError ei pane lauset musta nimekirja; raporti ooteekraanil „Sulge ilma raportita“ + 30 s piir; käivitusvea ekraanil „Proovi uuesti“; structuredClone eemaldatud (iOS <15.4); S.mist väheneb iga õige vastusega; avaleht ei joonistu enam iga minut uuesti; test/eksam läheb kohe tulemuse ekraanile; tunni lõpus „Tee tunni test“; sessiooni päises kontekstirida (pealkiri · n/N); kombo „3 järjest“ (mitte 🔥); väljamõeldud liiga eemaldatud; avalehel üks kuldne nupp; hello/hi ja artiklid lubatud, puuduv eitus = vale; ühesõnalised kirjed ei lähe lauseehitusse; raporti kokkuvõttekaart nähtav; sisuviga „panga vastas“.
- v26 (19.12): kasutaja pilt iPhone'ist (Claude'i äpi sisebrauser): vestluses jäi mikrofon punaseks ega lõpetanud, polnud selge, mida teha. Parandus: stopListen() lõpetab kuulamise kohe ka siis, kui brauser onend-sündmust ei saada (recEnd); vestluses olekutekst „Kuulan… räägi nüüd“ / „Ei kuulnud midagi“ / „Kõnetuvastus ei tööta selles brauseris – kirjuta vastus“; sisendi kohal juhis; valmis vastuste kiibid on alati olemas (varuvariandid, kui AI neid ei anna). NB: rakendusesisestes brauserites (WKWebView) kõnetuvastus tõenäoliselt ei tööta – soovita avada Safaris.
- v27 KOODIS, JUURUTAMATA (19.12 öö; ?v= ja sw V tõstmata, live'is ja iPhone'is kontrollimata): SELGUSE ÜMBEREHITUS (JATKUPROMPT plokk B, AUDIT-UX.md). Avaleht: üks kuldne nupp „Alusta/Jätka tänast tundi“ + rida „N kordamist + N uut lauset · ~N min“ (pärast eesmärki hall „Lisaharjutus“), kaart „Päeva seis“ (Kordamine / Kordamine · sinu vead / Uued laused täna x/N + „Tund: … y/10“ / Rääkimine; read on vaiksed lingid), külalise riba suletav (localStorage ls.noguest; konto loomine jääb Seadetesse), päeva väljakutsed kokkupandavad, ruudustik „Vaba harjutamine“, XP ainult päiskaardil (header(1)). Õpirada: ★ „läbitud“ ainult siis, kui tunni test ≥80% (S.tests); õpitud, aga testimata = „õpitud · test tegemata“ (.node.lrn5); järgmine tund avaneb endiselt õppimisega. Räägi: „Vestlus AI-ga“ (+ „Olukorrad“) / „Dialoogid“ / „Hääldus“, igal üks selgitav lause. Areng: tase (protsent = õpitud laused, sama mis Õpirajal), 6 näitajat, oskused („–“ alla 5 katse), testid ja tunnistused („A1 eksam · tegemata / 92% · tunnistus“), See nädal, „Veel“ (õppekava, vestlused, vestlustes tehtud vead), saavutused kokkupandavad; mälu/FSRS, prognoos, aktiivsuskaart ja „õppija mudel“ eemaldatud. Seaded: salvestub kohe (SET5 + change-kuulaja app5.js, toast „✓ Salvestatud“), nuppu #sv pole; üks kaart „Hääled“ (valik ainult „Vali ja kuula hääli“, kiirus/aktsent/paus kokkupandavas plokis), üks kaart „AI-sõber“ (nimi + iseloom), meeldetuletus salvestub valimisel, „Määra tase uuesti“, jalus „LondonSpeak v26“. Nimetused ühtlustatud (tund, Õpirada, Tänane tund, Kordamine, Tunni test, Tasemeeksam, Sam (AI-sõber) = AIT(), Dialoog/Olukord, „Ei saa praegu rääkida“ / „Näita vastust (loeb veaks)“, Edasi/Valmis, „päeva järjest“ / „järjest õigesti“, kokkuvõte raporti asemel). Uue lause ekraanil lülitab „Ei saa praegu rääkida“ mikrofoni tunni lõpuni välja (nagu rääkimisharjutuses). Dialoogis vihje ekraanil (mitte toast), „Näita vastust“ loeb veaks. Sisu: „Telefonikõne partneriga“. Test: 288 OK (lisatud 18 kontrolli). Failid: app.js 54,8 KB, app4.js 42,6, app5.js 20,9, app.css 44,6.
  AUDITIST TEGEMATA (tähtsuse järjekorras): 1) sünkroonimine on kogu oleku viimane-kirjutaja-võidab seadme kella järgi, konflikt viskab kohaliku töö ära (vaja serveri revisjoni + kaardipõhist liitmist); 2) vastuse variandid sisu tasemel („How are you?“ vs „How are you doing?“, sõnajärg) – vaja variantide loendit lausete juurde; 3) ✔ v27 avaleht ja nimetused; 4) ✔ v27 Areng; 5) ✔ v27 Seaded; 6) ✔ v27 Räägi; 7) TTS-otspunkt on lahtine generaator (ketta täitmine), AI kulu: registreerimine e-posti kinnitamata, 600 päringut/konto; 8) võluling avab iPhone'is Safari, mitte PWA; 9) klaviatuur katab iPhone'is alumise nupu (visualViewport); 10) norm(): numbrid/sümbolid kõnetuvastuses, mustn't jt; 11) FSRS hindab kaarti mitu korda tunnis; 12) .htaccess: html no-cache, CSP; 13) külalise andmed võivad Safaris 7 päevaga kaduda. iPhone'is kontrollimata kogu heli ja kõnetuvastus.
  TEADA, TEGEMATA (QA nimekirjast): AI soovituskiipides võib olla vigast inglise keelt; brauseri confirm() tunni sulgemisel; teema muutub alles salvestamisel; toast katab päise; sõna hüpikaken katab tõlkerea; lünkharjutus võib lüngaks valida pärisnime; loo vale vastus annab +1 XP; „Nõrgim oskus“ ei klapi oskuste tabeliga; minutite arv erineb vaadete vahel. iOS Safaris/Chrome'is pole testitud (WebKiti ei saa siin paigaldada).
- UX-lihv (19.12, ainult app.css + 1 sõna app.js-is; versiooni ?v= ja sw V peab juurutaja tõstma): rahulikum nupustiil (paksud 3D-servad maha), suurtähtedes sildid tavakirja, h3 pealkirjad sans, 44 px puutealad, fookusrõngad, vormiväljad heledas teemas valged, tänase plaani järgmine samm kuldne, Õpiraja päise nupud ühes reas, arvutis (≥900 px) vasak külgmenüü + 3 veeruga Harjuta-ruudustik, turvaalad (safe-area) külgedel. Test: 226 OK.
## Pooleli
- Push on päris seadmes testimata. Uute lausete sõnad pole põhisõnastikus (glossary 670) – AI define katab, kui võti olemas.
## Järgmiseks
- Tegemata: reaalajas häälvestlus vahelesegamisega, häälikupõhine hääldushinnang (wav2vec2; jagatud majutuses ei jookse, vaja VPS-i), 20k avatud sõnastik, sisu 120 teemani, Lighthouse-audit, äpipoe build (vaja Maci/Xcode'i ja arendajakontosid). 18.12 23:59: Jacki soovil londonspeak avalik (snb.ee/.htaccess snb_public nimekirjas; varukoopia ~/htaccess-snb-varukoopia-20261218-2359). Admin + vana edenemine läheb kontole owner_email (config.php, vaikimisi erkolondon@gmail.com). AI päevalimiidid: 600/kasutaja, 6000 kokku.
- Täielik arendusplaan: ARENDUSPROMPT.md (kontod, 20k sõnastik, 120 teemat, AI-häälvestlus, Piper TTS, foneemihääldus, push).
- Rohkem sisu (B2/C1 äri), päeva meeldetuletus (push), serveripoolne inglise neurohääl.

## 2026-12-19 – inglise hääl VPS-ist (töötab)
- VPS 159.198.74.218: teenus `londonspeak-tts` (/opt/londonspeak-tts, Kokoro af_heart, port 127.0.0.1:8787), nginx `conf.d/londonspeak-tts.conf` (Host `ls-tts.local`, lubatud ainult 198.54.125.115). VPS-i protsessor on vana QEMU (pole x86-64-v2) → NumPy peab olema 2.2.6, mitte uuem.
- Paigaldus: server-tools/vps-setup.txt + vps-fix.txt (parandus + diagnostika → vpslog.php → ~/londonspeak-private/vps.log).
- config.php: lisatud tts_url, tts_host, tts_voice (varukoopia config.php.bak-20261219). `me` → en:true; puuduv lause tehakse VPS-is ~5 s, seejärel vahemälust <1 s.
- Serveri gen_en.py (kokoro/, varukoopia gen_en.py.bak) küsib nüüd klippe VPS-ist (~2 s/tk) – repo server-tools/gen_en.py on veel vana kohalik variant.
- Kontrollimata: hääle kvaliteet kõrvaga, iPhone.

## v28 (2026-12-19) – auditi jääk tehtud
- Kirjaviga: kirjutamis- ja dikteerimisharjutuses „Peaaegu – kirjaviga“, vale sõna punasega (app5 `typed7`).
- Variandid: Briti/Ameerika kirjapilt ja tavalised sünonüümid võrdsed (`EQ7`, `score` ümbris); numbrid ja lühivormid olid juba `norm`-is. Lausepõhiseid käsitsi variante EI ole.
- iPhone'i klaviatuur: `visualViewport` → `html.kb`, `--kb` (tund ja tagasiside klaviatuuri kohal). iPhone'is kontrollimata.
- Mikrofon: 2× „Ei kuulnud“ → nupp „jätka ilma mikrofonita“.
- Sünk: klient saadab `srv` (serveri seis, millelt lähtus); erinevuse korral 409 → `merge7` liidab kaardi/päeva kaupa → uus salvestus. Vana klient (ilma `srv`) töötab vana reegliga.
- API: tts piirangud (kasutaja 3000/p, külaline 400/p, kokku 8000/p; inglise VPS 4000/p), AI 900/p IP kohta üle kontode. CSP meta index.html-is (script-src 'self'; inline onclick eemaldatud).
- e2e: 306 kontrolli (testid jooksevad bypass_csp-ga, eraldi kontekst kontrollib CSP-d päriselt).
- Live: v28, räsid = repo; arvutivaade live'is avatud ja korras. Varukoopia londonspeak-varukoopia-20261219-v27.
- TEGEMATA: e-posti kinnitus enne AI-d; lausepõhised vastusevariandid; FSRS hindamine kord päevas; iPhone/WebKit test.

## v29 (2026-12-19)
- E-posti kinnitus: uus konto `verified=0`, kinnituslink kirjaga (48 h), kinnitamata kontol 30 AI-sõnumit päevas; Seaded → Konto → „Saada kinnituslink". Olemasolevad kontod on kinnitatud. Kirja kohalejõudmine kontrollimata.
- FSRS: sama päeva korduv õige vastus ei nihuta kordamist.
- Demo (ilma kontota): iga uus külastus algab algusest (`demoReset`, sessionStorage); sama vahelehe värskendus jätkab.
- Klaviatuur: `--kt` (vaate ülaserv), et vestluse sisu ei jääks klaviatuuri avamisel peitu. iPhone'is kontrollimata.
- e2e 316 kontrolli. Live v29, varukoopia …-v28, andmebaasi koopia ls.sqlite.bak-20261219.
- TEGEMATA (omaniku nõue nr 1): päris häälvestlus ilma brauseri kõnetuvastuseta – vt ASTRA-PROMPT.md.

## 20.12.2026 · v30 · Mia
- Enne avaldamist veebikausta koopia väljaspool veebijuurt ~/londonspeak-varukoopia-20261220-v29. Privaatandmeid ja andmebaasi ei muudetud. Veebifailid avaldatud cPanelis. Avalike JS-, CSS-, HTML- ja paigaldusfailide sisu üle kontrollitud.
- Õpetaja Mia. Vestluse naishääled Heart, Bella, Emma. Eesti selgitused kasutavad Mari, Liivika, Külli või Vesta häält. Vana vestlus jääb eraldi võtme alla. Kasutaja saab valida Eesti või English. Suuline eesti keel ei lähe ingliskeelse grammatikaveana kirja. Tuvastuse ebakindluse korral palub õpetaja korrata. Kliendipoolne häälevalik ja lausehaaval esitus.
- Kõik 120 tundi on avatavad, kiire tasemevalik, viie eksami tulemused, vigade ülevaade, järgmine tase ja tunnistused. Lisatud lausepõhised tõlkevariandid 35 lausele, etteütluse kontroll endiselt eraldi.
- Testid ajutises kataloogis. python3 tests/e2e.py andis arenduse käigus 316 korras kontrolli, veateateid 0 (Chromium, mobiil ja arvuti, test-AI, PHP 8.4). python3 tests/course.py kontrollis 120 tunni avamist, viis 20 küsimusega eksamit, tunnistusi ning simuleeritud PCM-sisendit. Vajadusel CHROMIUM keskkonnamuutuja. Päris saidil proovitud demo, tund, A1 eksami avamine ja Mia häälevalik. Kolm erinevat WAV-i kinnitatud.
- VPS-i paigaldus on omaniku teha. Enne seda on kasutusel brauseri et-EE/en-US tuvastus. vps-stt.txt varundab teenuse koodi, lisab Flaskile /stt, saadab diagnostika vpslog.php-le ja aktiveerib serverituvastuse pärast kontrolli. nginx ja teised projektid jäävad muutmata. Enne sudo käivitust kontrollida SHA-256. Paigaldus ei ole päris VPS-il katsetatud.
- Kohalik krüpteeritud PHP → Flask → whisper.cpp (AVX väljas) inglise proov 1,20 s. Eesti base-q5_1 tuvastuses esines olulisi sõnavigu. Kontrollida omaniku kõnega ja vajadusel asendada eesti mudel. Päris AI vastused, katkestamine, iOS Safari, rakendusesisene veebivaade ja Android ootavad seadmetesti. iOS/Android on veebiversioonid.

## v31 (2026-12-20, Claude)
- v30 üle kontrollitud: e2e 316 ja course.py läbisid; live'is telefonivaates läbi klõpsatud demo algus → sisseelamine → avaleht → esimene tund (korras).
- Tunnid ja hääldus kasutavad nüüd sama serveripoolset kõnetuvastust nagu vestlus (voice.js `listen` ümbris, `srvMic`, `canSpeak` ei nõua enam brauseri SpeechRecognitioni). Lülitub sisse alles siis, kui `me.stt` on true.
- Mia vastus: järgmised laused tehakse serveris valmis esimese lause ajal (vähem pause lausete vahel).
- course.py: lisatud tunni rääkimisharjutus serverituvastusega.
- OOTAB OMANIKKU: VPS-is `curl -fsSL https://snb.ee/londonspeak/vps-stt.txt | sudo bash` (skript Claude'i poolt läbi loetud, live = repo, sha256 d87d8a09…). Seni `stt:false` → brauseri kõnetuvastus.
- Kontrollimata: päris VPS-i tuvastuse kiirus ja täpsus, iPhone.

## v32 (2026-12-20)
- Demo: iga lehe avamine ja värskendus algab algusest (demoReset tühjendab alati); konto loomisel sama külastuse edenemine tuleb endiselt kaasa. e2e 316. Live v32, varukoopia …-20261220-v31.

## v33 (2026-12-20)
- Uus tasemetest sisseelamisel (place.js): 5 sõnavara + 3 kuulamist + 3 tõlkimist + 2 hääldust (kui mikrofon töötab), kohandub; tulemuseleht taseme, CEFR-skaala ja oskuste ribadega; S.place. Vana 12 küsimusega test asendatud. e2e 322. Live v33, varukoopia …-20261220-v32.
- Mikrofon tundides ei tööta omaniku iPhone-i brauseris seni, kuni VPS-is pole käivitatud vps-stt.txt (stt:false).

## v34 (2026-12-20)
- „Korda aeglaselt": pärast iga ingliskeelset juttu ilmub nupp, mis kordab viimast juttu aeglaselt (tunnid, testid, tasemetest, sõnastik, hääldus; vestluses Miaga kogu vastus, nupp on olekureal). Lugudes on oma „Aeglaselt" nupp. app5.js sayEn ümbris + slow9.
- Testid: Eesti TTS (TartuNLP) oli 20.12 aeglane (~12 s) ja ummistas testiserveri; jooksuta testid `https_proxy=http://127.0.0.1:9 python3 tests/e2e.py`, siis TTS kukub kohe läbi. e2e 326.
- Live v34, varukoopia …-20261220-v33.

## v35 (2026-12-20)
- Tasemetest: vale vastuse või „Ei tea" järel näidatakse õiget vastust (roheline valik + kaart tõlke ja Kuula/Aeglaselt nuppudega) ja edasi saab alles nupuga „Edasi"; õige vastuse järel 0,9 s roheline ja siis järgmine. Tunni testis ja eksamil näitab õiget vastust juba tagasisideleht. e2e 330. Live v35, varukoopia …-20261220-v34.

## v36–v38 (2026-12-20)
- v36: kõnetuvastus lõpetab ise 1,3 s pärast viimast sõna; „Uus lause" ja rääkimisharjutus liiguvad õige vastuse järel ise edasi (vale vastuse juures jääb õige vastus ette).
- v37: tunnihääl valitav (Seaded → Hääled → Inglise): Heart, Bella, Emma, näidis ▶; kehtib tundidele, testidele ja vaikimisi ka vestlusele; järgmiste lausete heli tehakse ette. Veel 4 naishäält (Sarah, Kore, Aoede, Isabella) lülituvad sisse pärast vps-stt.txt käivitamist (skript laiendab VPS-i häälte loendit ja teatab „VOICES7 ok" → voices.more → me.voices).
- v38: registreerimine = kasutajanimi + parool (e-post valikuline, ainult taastamiseks; saab lisada Seadetes; api `email`). Sisselogimine kasutajanime või e-postiga. E-posti kinnitust enam pole (user_version 2). Iseloom „Vestluskaaslane" (soe, emotsioonidele reageeriv, kõik argiteemad; mitte romantiline ega seksuaalne). „Jaga linki" Seadetes.
- e2e 340, course.py OK. Testid: `https_proxy=http://127.0.0.1:9 python3 tests/e2e.py`. Live v38, varukoopia …-20261220-v36, ls.sqlite.bak-20261220.
- TEGEMATA: realistlikud näod/videoavatarid; käed-vabad autorežiim sõltub VPS-i kõnetuvastusest (vps-stt.txt jooksutamata).

## v39 (2026-12-20)
- Tekstid kogu äpis ümber kirjutatud (agent): punktid „X punkti Y-st“, „umbes N minutit“, ilma ·, ~, ; ja dekoratiivsete emojideta; api.php veateated inimlikumaks.
- CSS viimistlus (agent, katkes limiidi tõttu; tehtud osa testitud ja üle vaadatud).
- Rääkimisharjutus ja tasemetesti hääldus: kuni 3 katset, enne kui loetakse veaks (tuvastus võib aktsendi tõttu eksida); loeb parim tulemus.
- „Korda aeglaselt“ ei kata tasemetesti tulemust. Versiooninumber seadetest eemaldatud.
- e2e 340, course OK. Live v39, varukoopia …-20261220-v38.
- Avatarid: tasuta pilditeenused (pollinations, AI Horde) blokeeritud/ülekoormatud konteineri võrgust; vaja Jacki Maci ~/Pictures/ai kausta ühendust.

## v40 (2026-12-20) – Vestlusstuudio (Loora-tase)
- coach.js + coach.css: eraldi režiim (kaart Räägi vaates ja avalehel). 29 teemat 6 kategoorias + oma teema + vaba vestlus; rollimängud. Iga lause tagasiside: Parandus / Loomulikum nii / kiitus; puudutus avab harjutuslehe (kuula, aeglaselt, ütle järele 3 katsega, salvesta kordamisse). Tõlge puudutusega, Kuula/Aeglaselt iga vastuse all, vihjed peidus kuni küsid, „Kuidas öelda?“ (api define). Häälvestlus lülitub ise sisse. Tulemus: põhiõppetund (takeaway), mis läks hästi, hinded 1–5, minutid/vastused/sõnad/inglise %, parandused harjutamiseks; S.coach.takes.
- api.php: chat coach=1 → topic, natural, why_natural_et, praise_et; report → takeaway_et, strength_et, scores. Live päris AI-ga kontrollitud.
- e2e 352. Live v40, varukoopia …-20261220-v39.

## 2026-12-20 õhtu – VPS kõnetuvastus
- Esimene vps-stt.txt jooks (16:52 UTC): ehitus, mudelid ja paardumine õnnestusid, kiiruskontroll (step=benchmark) kukkus, skript taastas server.py. Põhjus logis puudus.
- vps-stt.txt v31: ei ehita/lae uuesti kui olemas, mõõdab whisper-cli otse (mõlemad mudelid) ja saadab vea logisse, ajapiir 30 s. vpslog.php tunneb ära „STT v3x status=0 step=ready“.

## v41 (2026-12-20 õhtu)
- VPS kõnetuvastus TÖÖTAB (vps-stt v32): inglise lause 3 s → 0,83 s VPS-is, läbi api.php live 0,93 s, tekst täpne. me.stt=true, me.voices=true (Sarah, Kore, Aoede, Isabella sees).
- Eesti kõnetuvastus VPS-is kasutu (base mudel 12 s, prügi) → server tuvastab ainult inglise keelt; eesti kõne jääb brauseri tuvastusele (Safari); rakendusesiseses brauseris eesti keeles kirjutatakse (teade kasutajale). voice.js srvSTT().
- Audit: 45 tunni näpunäidet puhastatud (=, →, ALATI, (!)), päise emojid SVG-ks, tasemetesti „1/13“ loendur eemaldatud. Tume ja hele teema üle vaadatud.
- e2e 352, course OK. Live v41, varukoopia …-20261220-v40.

## v42 (2026-12-20)
- Hääl: üks hääl kõikjal (S.set.enV = S.set.frV; tunnid, testid, õpetaja, stuudio). Seadme häält ei segata enam vahele: serveri heli vea korral 2 kordust, alles siis seadme hääl ühe lause jaoks (EN_MISS ei ole enam püsiv). Õpetaja ei loe enam eestikeelset tõlget teise häälega ette (ainult kui kasutaja rääkis eesti keeles). Õpetaja vastus: esimene lause kohe, ülejäänud üks sujuv tükk. Häälte vaates EN_READY korral ainult Inglise ja Eesti.
- Kõigi 6 lisahääle tunniklipid tehakse VPS-is ette: kokoro/gen_voices.py, cron londonspeak-hääled-kõik (3,33 * * * *), ~5–6 h.
- e2e 352, course OK. Live v42, varukoopia …-20261220-v41.

## v43 (2026-12-20)
- av.js: õpetaja = hääl + nimi + portree (Mia, Bella, Emma, Sarah, Kate, Ava, Isabella). Häälte vaates näod, vestluse päises nägu, mis rääkimise ajal elab kaasa; stuudios „Vaheta õpetajat“. Aktiveerub alles siis, kui img/av/heart.webp on serveris olemas (AV9).
- Portreed tehti AI Horde’is (7 tk), aga allalaadimine r2.cloudflarestorage.com-ist blokeeriti (konteineri võrk; majutuses blokeeris auto-mode). Pildid on vaja üles laadida: img/av/<nimi>.webp (480 px) ja <nimi>-s.webp (96 px).
- Live v43, varukoopia …-20261220-v42.

## v44 (2026-12-20)
- Diagnostika: av.js saadab telefoni heli-, mikrofoni-, skriptivead, nupuvajutused ja teated (sendBeacon) → api.php clog → ~/londonspeak-private/client.log (ilma CSRF-ita, 120/h IP kohta). Loe sealt, mis päris telefonis juhtub.
- Häälte ettegenereerimise cron parandatud (enne käivitus valesti: bash -lc ilma jutumärkideta) → /usr/bin/python3 kokoro/gen_voices.py.
- Portreed: AI Horde allalaadimine ja käivitamine majutusest blokeeris auto-mode (anonüümne võti tundus „credential“) – vaja omaniku otsest luba või Maci ~/Pictures/ai kausta.

## v45 (2026-12-20)
- Õpetajate näod: av.js joonistab 7 SVG-portreed ise (FACE9 + HAIR9 + faceSVG, ilma pildifailide ja välise teenuseta): pilgutavad, kõiguvad kergelt, suu liigub, kui õpetaja räägib (body.au-on; häälte vaates ainult kuulatava rida). Häälte vaates, vestluse päises, Räägi kaardil ja Vestlusstuudios.
- e2e 352, course OK. Live v45, varukoopia …-20261220-v44.

## v46 (2026-12-21) – "Alusta testi" parandus, iOS/Android/tahvel
- Põhjus: vana vahemälu sisufailid (`content*.json?v=30` fikseeritud) → taseme lauseid polnud, place.js:24 ja app.js:181 jooksid kokku (Edge logis, iPhone WhatsAppi brauseris nupp "ei töötanud").
- Sisu/sõnastik/lood/eesmärgid laaditakse nüüd app.js versiooniga (`CV9`) – iga väljalase värskendab ka sisu.
- `plItems` varuvariant (muu taseme laused), `plShow` kaitse tühja sisu korral, onboarding `curUnit()||C.units[0]`.
- av.js logib kõik nupuvajutused (diagnostika).
- Testitud: e2e 352/0, course OK, tahvel 820×1180 ja 1180×820 (onboarding → test → avaleht → stuudio, 0 JS-viga), live tahvlilaiusega kuni testi 1. küsimuseni.

## v47–v48 (2026-12-21) – iPhone heli, käivituse ajastus, nuppude audit
- iPhone/iPad (Safari, WhatsApp, FB, Chrome iOS): eesti hääl (TartuNLP) tuli 32-bit float WAV-ina → iOS ei mänginud/katkes. api.php `pcm16()` teisendab 16-bit PCM-iks; olemasolevad 1210 faili teisendatud (`londonspeak-private/conv16.php`). Kliendi URL `&f=16` (vana vahemälu mööda).
- Käivitus ootab, kuni KÕIK skriptid on laaditud (`ready9` av.js lõpus) – aeglases võrgus (WhatsApp, esimene avamine) jäid enne nupud ilma tegevuseta.
- Server-STT: 403 → CSRF värskendus + kordus; 2 järjestikust viga → üleminek brauseri kõnetuvastusele; vead logitakse (`stt`) client.log-i.
- "Korda aeglaselt": selge kordusnoole ikoon (oli spinneri moodi ring); paigutus JS-klassiga `body.slw9` (iOS WebKit ei uuendanud `:has()` reeglit → nupp kattis rea "N. harjutus").
- Audit: kõik 205 nuppu (5 vaadet) klikitud iPhone- ja arvutivaates, paigutus Android 412, tahvel 820, arvuti 1280: 0 JS-viga, 0 külgkerimist, 0 surnud nuppu, 0 liiga väikest nuppu (`/home/claude/audit/crawl.py`).
- e2e: php -S 4 töötajaga (üks pikk päring blokeeris testis registreerimise). e2e 352/0, course OK.
- Avatud: Androidi FB brauseri STT tegelik põhjus – vaata client.log `stt` kirjeid pärast järgmist kasutust.

## v49 (2026-12-21) – katkendlik kõne (iPhone)
- Põhjus: harjutused mängisid inglise lauset kiirusel 0,6–0,9 brauseri `playbackRate` venitusega → iOS-is hakkiv heli; lisaks voogedastus ilma Range toeta.
- Server: `wav_tempo()` (WSOLA, helikõrgus jääb samaks) – `api.php?a=tts&v=en&…&sp=0.6` teeb aeglustatud faili (~0,25 s) ja hoiab vahemälus (`tts-en/<hash>.spNN.wav`). `send_wav()` toetab HTTP Range'i (206) – inglise ja eesti heli.
- Klient (app4): `blob9()` laadib kogu faili mällu enne mängimist (48 viimast vahemälus), `playUrl9()` mängib alati kiirusel 1, 3 katset, siis seadme hääl. `sayEt` sama teed. iOS-i avamisheli on nüüd kehtiv vaikne WAV (`silent9()`, varem 0 näidisega fail → dekodeerimisviga).
- Testid: course.py ootab ilma eval'ita (`waitjs`), e2e loeb `AU.dataset.u`. e2e 352/0, course OK.

## v50 (2026-12-21) – Lingvisti-stiilis lüngaharjutus
- Uus harjutus `cloze.js` „Kirjuta puuduv sõna“: eesti lause + inglise lause ühe lüngaga, sõna kirjutatakse ise (aktiivne meenutamine). Vihje näitab tähti ükshaaval, „Kuula lauset“, tähthaaval vigade näitamine, 1 täht valesti pikemas sõnas = „Peaaegu“ (FSRS hinne 2).
- Kordamisel (reps≥2) asendub ~45% valiku-/plokiharjutustest lüngakirjutamisega (`pickType` mähis).
- Võrdlus Lingvistiga: neil on lauses lünga kirjutamine, sageduspõhine sõnavara, SRS, AI-ga oma teema kaardipakid, grammatika kontekstis, statistika. Meil olemas SRS (FSRS), tasemetest, statistika, kõne/hääldus, AI-vestlus, hääled. Puudu: AI oma teema pakid (kulutab AI krediiti → vajab Jacki nõusolekut).
- Testid: tests/cloze_test.py (õige, kirjaviga, vale, vihje, osakaal), e2e 352/0, course OK, nuppude audit iPhone 0 viga.

## v51 (2026-12-23) – fotoportreed + rääkiv nägu – LIVE 23.12.2026
- Portreed FLUX.1-dev (Jacki HF-võti Maci failis Pictures/londonspeak-opetajad/hf_token.txt, gen2.py): Mia, Bella, Emma, Sarah → img/t/*.webp. Kate, Ava, Isabella ootavad kvooti (ajastatud katse 24.12).
- talk.js: lõuendil suu avanemine kõne helitugevuse järgi (WAV-ist arvutatud kõver 60 fps, heli ise puutumata), pilgutus iga 2,6–6 s. LM9 = suu/silmade koordinaadid (384 px). Fotota hääled näitavad joonistatud nägu.
- Vestluses suur „videokõne“ portree (.face9) nime ja olekuga „räägib / kuulab sind“; Räägi kaardil portree paremal üleval, ei kata teksti.
- Testid: e2e 352/0, course OK, cloze OK, nuppude audit iPhone 0 viga, huulte liikumine päris heliga kontrollitud.
- Märkus: facefusion/LivePortrait paigaldus blokeeriti automaatrežiimi poolt – ei kasutata.
- v51 lisa: Ehita lause – vastusekast ei surutud kokku väikesel ekraanil (Messengeri brauser: sõnad valgusid tühjade lahtrite peale) → .slots/.bank flex-shrink:0; kasutatud sõnade kohad peaaegu nähtamatud; „Korda aeglaselt“ kerib lehega kaasa ja peitub kerimisel (body.scl9).

### v51 live (2026-12-23)
- Live oli enne täpselt v50 (räsid kontrollitud). Varukoopia ~/londonspeak-varukoopia-20261223-v50.
- Muudetud live'is: app.css, app4.js, av.js, coach.css, index.html, sw.js, talk.js (uus), img/t/*.webp (uus). api.php, voice.js ja app3.js olid juba repoga identsed – paika polnud vaja.
- v51b: tahvlil (700–899 px) kattis Räägi kaardi portree nupu „Alusta vestlust“ ülaserva → portree 112 px. coach.css?v=51b, sw V ls-v51b.
- Live-test (külalise demo) 390×700 ja 820×1180: Ehita lause (sõnad kastis, 0 ülevoolu), Räägi kaart, vestluse videokõne-portree („räägib“ → „kuulab sind“, päris heli), 0 JS-viga. Päris iPhone'is/iPadis kontrollimata.
- Repo ikoonid icon-180/192/512.png on väiksemad failid kui live'is (live 18.12) – v51 neid ei muutnud, jäeti alles.
- JUURUTAMINE ILMA MCP-ta: repo on avalik ja cPanel → Git Version Control kloon on ~/repositories/londonspeak. Samm: git push → cPanelis „Update from Remote“ → varukoopia → File Manageriga kopeeri muutunud failid ~/snb.ee/londonspeak alla (sw.js ja index.html viimasena) → võrdle räsisid. Terminal (shell) on majutaja poolt kinni.

## v52 (2026-12-23) – väike telefon ja telefon külili (LIVE)
- client.log läbi vaadatud: pärast v49 ühtegi päris kasutaja viga; varasemad (iPhone'i heli, tühi tasemetest, STT) on v46–v49-s parandatud.
- Telefon külili: rääkimisharjutustes polnud lauset näha → lause vasakul, mikrofon paremal (ainult tund, mitte vestlus). Vestluses peidetakse külili suur portree.
- Väike telefon (kõrgus ≤720): „Korda aeglaselt“ päisereal, väiksem mikrofon, tühjad tulemuseread kokku → lause ja „Kuula“ mahuvad ära.
- Teavitus ei kata enam tunni ja vestluse sulgemisnuppu. „Vestlus AI-ga“ ühel real. Sisseelamise ekraanid avanevad ülevalt.
- Testid: e2e 352/0, course OK, cloze OK, kõigi nuppude audit iPhone/tahvel/arvuti 0 viga, ekraanipildid 360×640, 390×700, 844×390, 932×430, 820×1180, 1280×800.
- Web-hosting MCP töötab jälle. Juurutamine: git push → exec_run `git pull` kaustas ~/repositories/londonspeak → varukoopia → cp muutunud failid → sha256.
- Varukoopia ~/londonspeak-varukoopia-20261223-v51b.
- v53: portree olek käib kaasas päise olekuga (enne heli algust oli „räägib“ ja „kuulab sind“ korraga). Varukoopia ~/londonspeak-varukoopia-20261223-v52.

## v54 (2026-12-25) – kõik 7 õpetajat fotoga
- Kate, Ava, Isabella portreed (FLUX.1-dev, gen2.py, seeme 19) → img/t/; LM9 suu/silmad mõõdetud; PH9 kõik 7 häält. Testid: e2e 352/0, course OK, cloze OK, huuled+pilgutus kontrollitud.
