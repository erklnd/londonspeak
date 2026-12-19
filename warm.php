<?php
// CLI: php warm.php [speaker]  — genereerib kõigi lausete eestikeelse heli serveri vahemällu
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(403); exit; }
$v = $argv[1] ?? 'mari';
$c = json_decode(file_get_contents(__DIR__ . '/content.json'), true);
$texts = [];
foreach ($c['units'] as $u) foreach ($u['items'] as $it) $texts[] = $it[0];
foreach (['content2', 'content3'] as $f) if (is_file(__DIR__ . "/$f.json")) { $c2 = json_decode(file_get_contents(__DIR__ . "/$f.json"), true); foreach ($c2['units'] as $u) foreach ($u['items'] as $it) $texts[] = $it[0]; }
$priv = dirname(__DIR__, 2) . '/londonspeak-private/tts';
@mkdir($priv, 0700, true);
$n = 0;
foreach ($texts as $t) {
    $f = "$priv/" . hash('sha256', "$v|1|$t") . '.wav';
    if (is_file($f) && filesize($f) > 1000) continue;
    $ch = curl_init('https://api.tartunlp.ai/text-to-speech/v2');
    curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
        CURLOPT_POSTFIELDS => json_encode(['text' => $t, 'speaker' => $v, 'speed' => 1.0], JSON_UNESCAPED_UNICODE),
        CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 40]);
    $w = curl_exec($ch); $code = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
    if ($code === 200 && is_string($w) && strlen($w) > 1000) { file_put_contents($f, $w); $n++; }
    else echo "FAIL $code: $t\n";
}
echo "valmis, uusi: $n / " . count($texts) . "\n";
