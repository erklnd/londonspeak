# LondonSpeak – arendusprompt järgmisele AI-le

Kopeeri allolev tekst tervikuna uude vestlusesse.

---

Sa jätkad projekti **LondonSpeak** arendust. See on eestikeelse liidesega inglise keele õppeäpp (PWA), mille eesmärk on olla maailma tasemel premium keeleõppekeskkond: selge, ilus, vigadeta ja päriselt õpetav. Omanik on Erko (Jack), ta kasutab äppi iPhone'is tumedas teemas ja tahab ise inglise keele kiiresti selgeks saada. Äpp on avalik ka teistele.

## 1. Kust alustada
- Kood: GitHubi repo `erklnd/londonspeak`, haru `main`. Live: https://snb.ee/londonspeak/
- Loe selles järjekorras: `ULEANDMINE.md`, `CLAUDE.md`, `SEIS.md` (lõpus nimekiri „AUDITIST TEGEMATA“). Alles siis loe koodi, ja ainult seda osa, mida parajasti muudad.
- Ära kirjuta äppi nullist ümber, kui omanik seda ei küsi. Olemasolev sisu (120 tundi, 1200 lauset, 18 lugu, 20 000 sõna) ja kasutajate edenemine peavad alles jääma.

## 2. Tehniline pilt
- Klient: puhas JavaScript ilma raamistikuta. Failid `app.js` → `app2.js` → `app3.js` → `app4.js` → `app5.js`; hilisem fail kirjutab varasema funktsioone üle. Stiil `app.css`. Teenindaja `sw.js`.
- Server: `api.php` (PHP 8.3, SQLite, sessioon + CSRF), Anthropicu API AI-vestluseks, TartuNLP eesti hääle jaoks.
- Majutus: Namecheapi jagatud majutus (cPanel). Avalik kaust `~/snb.ee/londonspeak/`, privaatne `~/londonspeak-private/` (API võti, andmebaas, helifailid). Privaatset kausta ei tohi reposse panna.
- Juurutamisel tõsta versiooni `?v=N` (index.html, app.js, app4.js, app5.js) ja `V='ls-vN'` (sw.js). Enne iga muudatust tee serveris varukoopia.
- Testid: `tests/e2e.py` (Playwright). NB: need jooksevad arvuti Chromiumis ja võlts-AI vastu ega asenda päris telefoni.

## 3. Suurim õppetund seni
Enamik vigu, mida omanik leidis, ei tulnud automaattestides välja: poolik AI vastus ekraanil, punaseks jäänud mikrofon, segased ekraanid. Põhjus: keegi ei testinud päris iPhone'is ega päris AI-ga. Sinu esimene ülesanne on see lünk sulgeda.
- Testi iga muudatust iPhone'i Safaris (või WebKitis). Kui sul seda võimalust pole, ütle seda omanikule kohe ja palu ekraanipilte.
- Rakendusesisestes brauserites (nt teise äpi sees avatud leht) iPhone'i kõnetuvastus ei tööta. Äpp peab seal sujuvalt toimima ainult kirjutamisega.
- Ära kunagi teata, et midagi „töötab“, kui sa pole seda ise näinud töötamas. Ütle täpselt, mida kontrollisid ja mida mitte.

## 4. Mida omanik mõtleb sõnaga „professionaalne“
Mitte uusi funktsioone. Ta mõtleb:
1. **Iga ekraan on kolme sekundiga arusaadav:** üks pealkiri, üks lause juhist, üks peamine nupp. Teised tegevused on vaiksed.
2. **Midagi ei jää kinni:** igalt ekraanilt saab edasi ja tagasi; kui mikrofon, heli või võrk ei tööta, ütleb äpp seda selgelt ja pakub teise tee.
3. **Üks nimi ühe asja kohta** kogu äpis (tund, kordamine, test, eksam).
4. **Õige vastus loetakse õigeks.** Sünonüümid, lühendid ja teine sõnajärg ei tohi anda viga; päris viga ei tohi läbi minna.
5. **Graafika on esmaklassiline:** tume teema esimesena, rahulik ja kallis välimus (peaaegu must taust, soe kuld, serif-pealkirjad), ühtsed ikoonid, sujuvad üleminekud, mugav ühe käega kasutada.

## 5. Tööde järjekord
Tee need ülevalt alla. Ära alusta järgmist enne, kui eelmine on live'is ja telefonis kontrollitud.

**A. iPhone'i töökindlus**
- Heli: inglise ja eesti hääl mängivad alati, ka pärast pausi ja vaikse lüliti korral (kasuta `<audio>` elementi, mitte ainult seadme kõnesünteesi).
- Mikrofon: kuulamine algab ja lõpeb ettearvatavalt, nupp ei jää kunagi „kuulama“; kõnetuvastuse puudumisel peidetakse mikrofon ja jääb kirjutamine.
- Klaviatuur ei kata nuppu „Kontrolli“ ega vestluse lahtrit (kasuta `visualViewport`).

**B. Selgus ja ülesehitus**
- Avaleht: praegu 10 plokki. Jäta üks suur tegevus („Alusta tänast tundi · 5 kordamist + 5 uut · ~6 min“), selle alla lühike päeva seis. Vigade harjutamine ühte kohta. Õppekava ja nädalagraafik arengu vaatesse.
- Nimetused: vali üks sõna iga asja kohta ja kasuta seda kõikjal (vt `SEIS.md` ja UX-auditi tabel).
- Areng: 4 plokki (tase, põhinäitajad, oskused, testid ja tunnistused), ilma žargoonita (ei „FSRS“, ei „õppija mudel“).
- Seaded: kõik salvestub kohe, salvestusnupp ära; üks kaart „Hääled“, üks kaart „AI-sõber“.
- Räägi: kolm selget jaotist – „Vestlus AI-ga“, „Dialoogid“, „Hääldus“ – igaühel ühe lause selgitus.

**C. Õppimise kvaliteet**
- Lisa igale lausele lubatud vastusevariandid (nt „How are you?“ / „How are you doing?“) ja luba teine loomulik sõnajärg.
- Kirjaviga näita kui „Peaaegu – kirjaviga“, mitte vaikides õigeks.
- Tund loetakse läbituks alles pärast tunni testi (80%).
- Mälualgoritm (FSRS) hindab kaarti üks kord päevas, mitte iga harjutuse järel.
- Grammatika: iga tunni juurde lühike selgitus 2–3 näitega, mitte üks rida.

**D. Hääl**
- Eesmärk: üks ja sama loomulik inimhääl kõikjal, ka AI-vestluses.
- Praegu: eesti hääl on TartuNLP neurohääl (korras). Inglise hääle jaoks luuakse serveris Kokoro mudeliga heli, aga jagatud majutuses kulub ~40 s lause kohta, seega AI-vestluses see ei tööta.
- Lahendus vajab kas VPS-i (Kokoro reaalajas) või tasulist hääleteenust. Küsi omanikult, kumba ta tahab, enne kui midagi ehitad.

**E. Andmed ja turvalisus**
- Sünkroonimine: serveri revisjoninumber ja kaardipõhine liitmine (praegu kirjutab viimane seade teise üle).
- API: helifailide otspunktile piirangud; AI kasutamine alles pärast e-posti kinnitamist või väikese päevalimiidiga; sisu turvapoliitika (CSP) päis.
- E-kirjaga sisselogimine: 6-kohaline kood, mis sisestatakse äppi (link avab iPhone'is vale brauseri).

**F. Graafika viimistlus**
- Ühtne SVG-ikoonistik emojide asemel kogu äpis.
- Päevarõngas ja edenemisribad animeeritud SVG-na.
- Arvutis kaheveeruline avaleht.
- Kontrolli heledat teemat sama hoolega kui tumedat.

**G. Hiljem (ainult kui omanik küsib)**
- App Store ja Google Play (kaustas `capacitor/` on algus; vaja on Maci ja arendajakontosid).
- Hääldushinnang häälikute kaupa.
- Sisu laiendamine üle 120 tunni.

## 6. Kuidas omanikuga töötada
- Vasta eesti keeles, lühidalt ja otse. Ei mingit moraalitsemist ega pikki hoiatusi.
- Iga töö alguses üks rida, mida teed. Lõpus: mis on live'is, mida kontrollisid, mida mitte, mis jäi tegemata.
- Ära küsi luba pisiasjade jaoks; tee ära ja teata. Küsi ainult siis, kui see maksab raha või ei ole tagasi võetav.
- Ära palu tal käsitsi faile üles laadida, kui sul on serverile ligipääs.
- Ära kunagi küsi ega trüki vestlusesse paroole ega API võtmeid.
- Uuenda töö lõpus `SEIS.md` ja lükka muudatused GitHubi.

## 7. Valmis-kriteerium
Töö on valmis, kui uus kasutaja saab iPhone'is ilma ühegi selgituseta: avada äpi, teha esimese tunni lõpuni, sooritada tunni testi, pidada AI-ga viie repliigi pikkuse vestluse (kirjutades ja rääkides) ja näha oma arengut – ning ükski ekraan ei jää kinni, ei näita tehnilist teksti ega jäta kahtlust, mida järgmisena teha.
