# LondonSpeak – arendusprompt (maailma parim eesti–inglise keeleäpp)

Jätka projekti LondonSpeak (live: snb.ee/londonspeak, serveri kaust ~/snb.ee/londonspeak, privaatsed andmed ~/londonspeak-private). Loe kõigepealt CLAUDE.md, SEIS.md ja see fail, siis ainult vajalik kood. Arenda pikalt ja katkestusteta faasi kaupa lõpuni. Iga faasi lõpus: varukoopia, testid, päriselt brauseris läbi klikitud, ise live'i, SEIS.md uuendus, zip. Ära küsi vahepeal kinnitusi; otsusta ise ja kirjuta otsused SEIS.md-sse. Opus.

## Eesmärk
Maailma parim keeleõppeäpp eesti keelt kõnelejale (inglise keel; struktuur toetab hiljem ka vastupidist suunda). Nullist vestlustasemeni (B1) 3–4 kuuga, siis edasi C1-ni.

Äpi süda on AI-keelesõber ja -õpetaja. Temaga saab rääkida terve päeva, lõputult. Ta:
- teab täpselt, mida kasutaja oskab ja mida mitte;
- mäletab kõike õpitut;
- testib aeg-ajalt uuesti;
- kohandab iga vestluse kasutaja vajadusele.

Kvaliteet peab ületama Duolingo, Speaki, ELSA, Pimsleuri, Babbeli ja Anki. Äpp peab olema vigadeta ja premium-tasemel iPhone'is, Androidis ja veebis.

## 1. Disain ja kasutuskogemus (premium, vigadeta)
- Maailmatasemel graafika: oma disainisüsteem (värvid, tüpograafia, ruudustik, komponendid, ikoonid, illustratsioonid, mikroanimatsioonid). Lisaks hele ja tume teema, mis järgib süsteemi seadet.
- Platvormid:
  - iPhone: iOS-i mustrid, safe area, haptika, PWA avakuvalt;
  - Android: Material-mugavus, tagasinupp, install prompt;
  - veeb: arvutis laiem paigutus ja klaviatuuri otseteed.
  - Lõpuks Capacitori äpid App Store'i ja Google Play jaoks.
- Kõik sujub 60 fps-iga. Animatsioonidel on mõte, laadimisel skeletid, vahetu tagasiside, tühjad olekud ja selged veateated.
- Ühe käega kasutatav: peamised nupud pöidla all, suured puutealad.
- Ligipääsetavus WCAG AA: kontrast, fondisuurus, VoiceOver ja TalkBack, vähendatud liikumine.
- Null viga: iga ekraan ja iga voog testitakse automaatselt ja päriselt läbi klikkides. Lisaks visuaalne regressioon (Playwrighti ekraanipildid) iOS WebKitis, Android Chromiumis ja arvutis.

## 2. Kontod ja areng
- Registreerimine nime, e-posti ja parooliga. Lisaks e-posti maagilise lingiga sisselogimine.
- Tehniliselt: PHP uusim stabiilne versioon, SQLite (WAL) või MySQL, Argon2id, httpOnly-sessioonid, CSRF, rate limit, GDPR (andmete eksport ja kustutamine).
- Kõik on serveris (FSRS-kaardid, statistika, seaded, AI-mälu). Mitme seadme sünk ja konfliktide lahendus.
- Areng: CEFR-hinnang A1–C1 oskuste kaupa (kuulamine, rääkimine, lugemine, kirjutamine, sõnavara, grammatika, hääldus, sujuvus).
  - Tuntud sõnade arv sagedusloendi järgi ja mitu % igapäevasest kõnest kasutaja mõistab.
  - Nädala- ja kuuraport e-postiga.
  - Eesmärgi prognoos ("B1 jõuad ~14. märtsiks").
- Praeguse edenemise (state.json) migratsioon minu kontole.
- Admin-vaade: kasutajad, aktiivsus, sisu ja AI kvaliteedi tagasiside.

## 3. Õppija mudel: äpp saab ise aru, mida on vaja õppida
- Iga kasutaja kohta on serveris pidevalt uuenev õppija mudel:
  - iga sõna, fraasi ja grammatikareegli valdamise tõenäosus (FSRS + Bayesi hinnang);
  - tüüpvead mustrite kaupa (artiklid, ajavormid, eessõnad, sõnajärg, hääldus);
  - huvid, eesmärgid ja elukontekst (näiteks töö: energia, müük, läbirääkimised);
  - vestlustes kasutatud ja vältitud struktuurid.
- Kõik tegevused toidavad mudelit: harjutused, vestlused, hääldus, sõnastikuotsingud.
- Mudeli põhjal koostab äpp iga päev isikliku plaani:
  - mida korrata;
  - mida uut õppida (järgmine kõige kasulikum samm);
  - milline vestlus järgmiseks.
- Uuesti testimine:
  - õpitud asju küsitakse ajastatult uuesti (FSRS);
  - vestluste sisse peidetakse kontrollküsimused;
  - igakuine adaptiivne tasemetest (CAT, 5–8 minutit).
- Läbipaistvus: vaade „Mida ma oskan / mida harjutame“, kus kasutaja näeb mudelit ja saab seda parandada.

## 4. AI-keelesõber (süda)
- Isiksusega vestluspartner: nimi, hääl ja iseloom on valitavad.
  - Sõbralik, toetav, huumoriga, uudishimulik kasutaja elu vastu.
  - Selgelt AI, mitte inimene. Ei teeskle muud ega tekita ebatervet sõltuvust.
- Lõputu vestlus terve päeva:
  - teksti- ja häälrežiim;
  - reaalajas häälvestlus ~1 s latentsusega, vahelesegamine (barge-in), loomulik kõne;
  - käed-vabad režiim autosse ja jalutamiseks.
- Pikaajaline mälu:
  - jätab meelde, mida kasutaja on rääkinud (plaanid, töö, inimesed, huvid), mida on õpitud ja milliseid vigu tehakse;
  - kasutab seda järgmistes vestlustes ("Eile rääkisid läbirääkimisest – kuidas läks? Proovime täna seda fraasi kasutada...");
  - kasutaja saab mälu vaadata, parandada ja kustutada.
- Vestlus kohandub õppija mudeli järgi:
  - toob loomulikult sisse sõnu ja struktuure, mida on vaja harjutada (i+1);
  - kordab nõrku kohti;
  - kontrollib õpitut;
  - tõstab või langetab keerukust ja kõnetempot.
- Parandamise stiil on valitav: kohe, vestluse lõpus või ainult olulised vead. Sobiva koha peal ka eestikeelne selgitus.
- Abi, kui kasutaja jääb kinni: vihjed, „ütle eesti keeles, ma aitan“, aeglasem kõne, sõna puudutamine.
- Pärast igat vestlust tuleb raport:
  - vead koos parandustega;
  - uued sõnad automaatselt FSRS-i;
  - sujuvus (sõnu minutis, pausid);
  - CEFR-hinnang;
  - mudeli uuendus.
- Režiimid:
  - vaba jutt;
  - rollimängud (ärikohtumine, müük, intervjuu, arst, lennujaam, small talk);
  - väitlus;
  - jutuvestmine;
  - päevauudiste arutelu;
  - „õpeta mulle“ grammatikatund minu vigade põhjal;
  - järgmise päeva tunni koostamine.
- Tehniliselt:
  - Anthropic Claude (võti ~/londonspeak-private/config.php; kui seda pole, küsi);
  - kõnetuvastus: Web Speech, varuks Whisper VPS-is;
  - kulude kontroll: lühike kontekst + kokkuvõtlik mälu, vahemälu, väiksem mudel lihtsateks käikudeks.

## 5. Sõnavara ja sõnastik („kõik sõnad“)
- Kasuta ainult tasuta ja avatud allikaid, litsentsid kirjas README-s:
  - inglise sagedusloend (wordfreq / SUBTLEX);
  - Wiktionary/Kaikki eesti–inglise kirjed;
  - EKI Sõnaveebi / Ekilexi avatud API;
  - Tatoeba est–eng lausepaarid (CC-BY);
  - Apertium.
- Andmebaas:
  - vähemalt 20 000 inglise märksõna koos tähenduste, kõneliikide, IPA, sageduse ja CEFR-tasemega;
  - eesti vasted, käänded/pöörded ja näitelaused;
  - fraasverbid, idioomid ja kollokatsioonid.
- Sõnastikuvaade: otsing mõlemas suunas, hääldus, näited, „lisa minu sõnade hulka“ (FSRS). Iga sõna on puudutatav kõikjal äpis.
- Õppimise järjekord: 3000 sagedasemat sõna (~95% igapäevasest kõnest), siis kasutaja valdkonnad.
- AI genereeritud näited ja seletused läbivad automaatse kvaliteedikontrolli (teine AI-kontroll + reeglid).

## 6. Õppesisu ja metoodika
- Vähemalt 120 teemat A1–C1, kokku 3000+ lauset:
  - igal teemal on eestikeelne grammatika, sõnavara, dialoog, kuulamis- ja lugemistekst ning test;
  - ehitatud eestlase tüüpvigade ümber.
- Teadusel põhinevad meetodid:
  - FSRS kordamine;
  - aktiivne meenutamine ja harjutusetüüpide vaheldumine;
  - shadowing (järele rääkimine);
  - arusaadav sisend (i+1);
  - Pimsleuri hajutatud kuulamine;
  - väljund ja tagasiside.
- Harjutusetüübid:
  - kõik praegused;
  - lugemistekstid sõna puudutamisega;
  - kuulamise mõistmise küsimused;
  - tõlge mõlemas suunas;
  - vigade parandamine;
  - sõnaühendid;
  - kiirreaktsiooni mäng;
  - dikteerimine;
  - minilood minu eluga seotud teemadel.
- Adaptiivsus: raskus kohandub reaalajas (sihtmärk ~85% õigeid vastuseid), nõrgad oskused saavad rohkem harjutusi.

## 7. Hääl ja hääldus
- Eesti hääl: Neurokõne (TartuNLP, tasuta), serveris vahemälus.
- Inglise neurohääl tasuta: Piper TTS (US ja UK hääled) minu VPS-is (159.198.74.218), vahemäluga. Varuks seadme parim hääl.
- Hääldushinnang foneemide tasemel: wav2vec2/phoneme-mudel VPS-is.
  - Näita iga häälikut, rõhku ja intonatsiooni.
  - Salvesta oma kõne ja võrdle seda emakeelse kõnelejaga.
  - Minimaalpaarid.

## 8. Motivatsioon ja harjumus
- Seeria, seeria külmutamine, XP, liigad (virtuaalsed rivaalid), saavutused, päevased ja nädalased väljakutsed.
- AI-sõber meenutab ja kutsub rääkima: Web Push + VAPID (tasuta), ka iOS-i avakuvalt (16.4+), kasutaja valitud ajal.
- Offline-režiim, kuulamisrežiim lukustatud ekraaniga (Media Session, taustaheli).

## 9. Kvaliteedinõuded (kohustuslikud)
- Jõudlus: esimene laadimine alla 1,5 s 4G-l, Lighthouse PWA/Performance/Accessibility/Best Practices ≥ 95.
- Turvalisus: OWASP top 10 kontroll, sisendi valideerimine, saladused väljaspool veebijuurt, varukoopia enne iga muudatust.
- Testid:
  - Playwright kõigile voogudele (WebKit = iPhone, Chromium = Android ja arvuti);
  - visuaalne regressioon;
  - PHP API testid;
  - AI-vestluse kvaliteedi testskriptid;
  - sisu valideerimine.
  - Iga muudatuse järel kõik testid läbi ja päriselt brauseris läbi klikitud. Teste live-serverisse ei panda.
- Ainult tasuta tööriistad ja teenused, välja arvatud AI API.
- Arenemisvõime:
  - moodulpõhine arhitektuur (sisu, õppija mudel, AI, hääl eraldi);
  - versioonitud API ja andmemigratsioonid;
  - sisu lisamine ilma koodimuudatuseta;
  - telemeetria (anonüümne, tasuta) näitab, kus kasutajad kinni jäävad, ja SEIS.md-sse kirjutatakse parendusettepanekud.
- Pane ise live'i (cPanel/Web-hosting ligipääs). Teata, kui saan testida.

## Tööjärjekord
1. Disainisüsteem 2.0 + hele/tume teema + kontod, serveripoolne andmebaas ja migratsioon.
2. Õppija mudel + isiklik päevaplaan + vaade „Mida ma oskan“.
3. AI-keelesõber: tekstivestlus, pikaajaline mälu, raportid, mudeli integratsioon.
4. Reaalajas häälvestlus + Piperi inglise hääl.
5. Sõnastiku andmebaas (20k) ja sagedusjärjekord.
6. Sisu laiendus 120 teemani koos kvaliteedikontrolliga.
7. Foneemihääldus, adaptiivne CAT-test.
8. Push, liigad, väljakutsed, offline.
9. Lõpp-poleerimine: null viga, Lighthouse ≥ 95, Capacitori paketid iOS-ile ja Androidile.

Iga faasi lõpus: lühike kokkuvõte (mis on live, mida testida), uuendatud SEIS.md ja zip.
