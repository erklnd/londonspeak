<?php
// LondonSpeak: suur inglise-eesti sõnastik (20 000 sõna). Ainult käsurealt.
//   php gen_dict.php          – tõlgib sagedusnimekirja sõnad AI abil (jätkab pooleli jäänud kohast)
//   php gen_dict.php build    – koostab senisest tulemusest avalikud failid dict/*.json
// Asub kaustas ~/londonspeak-private/dict/, loeb võtme failist ../config.php.
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(403); exit; }
const TARGET = 20000, BATCH = 50, CHUNK = 1000;
$D = __DIR__; $CFG = require dirname($D) . '/config.php';
$PUB = getenv('LS_PUB') ?: dirname($D, 2) . '/snb.ee/londonspeak';
$rawF = "$D/raw.json"; $wF = "$D/words.txt";
$raw = is_file($rawF) ? (json_decode((string)file_get_contents($rawF), true) ?: []) : [];

function build(array $raw, string $PUB): void {
    $e = [];
    foreach ($raw as $w => $t) if ($t !== '-' && $t !== '' && count($e) < TARGET) $e[$w] = $t;
    $r = [];
    foreach ($e as $w => $t) foreach (explode(',', preg_replace('/\([^)]*\)/', '', $t)) as $x) {
        $x = mb_strtolower(trim($x)); if (mb_strlen($x) < 2) continue;
        if (!isset($r[$x])) $r[$x] = $w; elseif (substr_count($r[$x], ',') < 3 && !in_array($w, explode(', ', $r[$x]), true)) $r[$x] .= ', ' . $w;
    }
    ksort($e, SORT_STRING); ksort($r, SORT_STRING);
    @mkdir("$PUB/dict", 0755, true);
    foreach (glob("$PUB/dict/*.json") ?: [] as $f) unlink($f);
    $idx = ['v' => time(), 'n' => count($e)];
    foreach (['e' => $e, 'r' => $r] as $k => $m) {
        $idx[$k] = [];
        foreach (array_chunk($m, CHUNK, true) as $i => $c) {
            $idx[$k][] = (string)array_key_first($c);
            file_put_contents("$PUB/dict/$k$i.json", json_encode($c, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_FORCE_OBJECT));
        }
    }
    file_put_contents("$PUB/dict/index.json", json_encode($idx, JSON_UNESCAPED_UNICODE));
    echo 'avaldatud: ', $idx['n'], " sõna\n";
}
if (($argv[1] ?? '') === 'import') { // php gen_dict.php import fail.txt  (read: sõna=tõlge)
    foreach (file($argv[2] ?? '', FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [] as $l) { $p = explode('=', $l, 2); if (count($p) === 2 && preg_match('/^[a-z]{2,20}$/', $p[0])) $raw[$p[0]] = trim($p[1]); }
    file_put_contents($rawF, json_encode($raw, JSON_UNESCAPED_UNICODE)); build($raw, $PUB); exit;
}
if (($argv[1] ?? '') === 'build') { build($raw, $PUB); exit; }

if (!is_file($wF)) {
    $src = getenv('LS_WORDS') ?: 'https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/en/en_50k.txt';
    $txt = (string)@file_get_contents($src); $ws = [];
    foreach (explode("\n", $txt) as $l) { $w = strtok($l, ' '); if ($w !== false && preg_match('/^[a-z]{2,20}$/', $w)) $ws[$w] = 1; }
    if (count($ws) < 1000) { fwrite(STDERR, "sõnaloendit ei saanud alla laadida\n"); exit(1); }
    file_put_contents($wF, implode("\n", array_keys($ws)));
}
$words = array_values(array_filter(explode("\n", (string)file_get_contents($wF))));
$sys = 'BULK. You are an English-Estonian dictionary. You get a JSON array of lowercase English words. Reply ONLY with one JSON object mapping every input word to its Estonian translation: the 1-3 most common Estonian equivalents separated by ", ", lowercase, no explanations. For an inflected form translate it and add the base form in brackets, e.g. "walked":"kõndis (walk)". If a word is a personal or place name, a misspelling, an abbreviation without clear meaning, or not an English word, map it to "-".';
$good = count(array_filter($raw, fn($t) => $t !== '-')); $fail = 0; $pos = 0;
while ($good < TARGET && $pos < count($words)) {
    $b = [];
    while (count($b) < BATCH && $pos < count($words)) { $w = $words[$pos++]; if (!isset($raw[$w])) $b[] = $w; }
    if (!$b) break;
    $ch = curl_init($CFG['api_url'] ?? 'https://api.anthropic.com/v1/messages');
    curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 120,
        CURLOPT_HTTPHEADER => ['content-type: application/json', 'x-api-key: ' . ($CFG['anthropic_key'] ?? ''), 'anthropic-version: 2023-06-01'],
        CURLOPT_POSTFIELDS => json_encode(['model' => $CFG['model'] ?? 'claude-haiku-5-5', 'max_tokens' => 6000, 'system' => $sys,
            'messages' => [['role' => 'user', 'content' => json_encode($b)]]], JSON_UNESCAPED_UNICODE)]);
    $res = (string)curl_exec($ch); $code = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
    $txt = ''; foreach ((array)(json_decode($res, true)['content'] ?? []) as $blk) if (is_array($blk) && isset($blk['text'])) $txt .= (string)$blk['text'];
    $j = preg_match('/\{.*\}/s', $txt, $m) ? json_decode($m[0], true) : null;
    if (!is_array($j) && $code === 200 && preg_match_all('/"([a-z]{2,20})"\s*:\s*"((?:[^"\\\\]|\\\\.)*)"/u', $txt, $mm, PREG_SET_ORDER) >= 5) { $j = []; foreach ($mm as $x) $j[$x[1]] = stripcslashes($x[2]); } // poolik vastus: päästa terved paarid
    if ($code !== 200 || !is_array($j)) {
        file_put_contents("$D/last_fail.txt", "HTTP $code\n" . mb_substr($res, 0, 3000) . "\n...\n" . mb_substr($res, -600));
        if (++$fail >= 8) { fwrite(STDERR, "liiga palju vigu (HTTP $code), katkestan\n"); build($raw, $PUB); exit(1); }
        if ($code === 200 && $fail % 2 === 0) { foreach ($b as $w) $raw[$w] = '-'; fwrite(STDERR, "jätan vahele: " . implode(' ', array_slice($b, 0, 5)) . "…\n"); continue; }
        $pos -= count($b); sleep($code === 429 ? 30 : 5); continue;
    }
    $fail = 0;
    foreach ($b as $w) {
        if (!isset($j[$w]) && count($j) < count($b) * 0.8) continue; // poolikust vastusest puudu → järgmisel käivitusel uuesti
        $t = isset($j[$w]) && is_string($j[$w]) ? trim(mb_substr($j[$w], 0, 80)) : '-';
        $raw[$w] = $t === '' ? '-' : $t; if ($raw[$w] !== '-') $good++;
    }
    file_put_contents("$rawF.tmp", json_encode($raw, JSON_UNESCAPED_UNICODE)); rename("$rawF.tmp", $rawF);
    echo "tõlgitud $good / " . TARGET . "\n";
}
build($raw, $PUB);
