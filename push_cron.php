<?php
declare(strict_types=1);
// CLI (cron iga tund): saadab meeldetuletuse neile, kes täna veel õppinud pole. Asub ~/londonspeak-private.
if (PHP_SAPI !== 'cli') { http_response_code(403); exit; }
$priv = __DIR__;
require dirname(__DIR__) . '/snb.ee/londonspeak/lib_push.php';
if (!is_file("$priv/ls.sqlite")) exit;
$db = new PDO("sqlite:$priv/ls.sqlite"); $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
try { $subs = $db->query('SELECT p.endpoint, p.hour, p.tz, p.last_sent, s.json FROM push p LEFT JOIN state s ON s.user_id = p.user_id')->fetchAll(PDO::FETCH_ASSOC); } catch (Throwable $e) { exit; }
$n = 0;
foreach ($subs as $r) {
    $local = time() + (int)$r['tz'] * 60; $day = gmdate('Y-m-d', $local);
    if ((int)gmdate('G', $local) !== (int)$r['hour'] || $r['last_sent'] === $day) continue;
    $st = json_decode((string)$r['json'], true) ?: [];
    if ((int)($st['days'][$day]['xp'] ?? 0) > 0) continue;
    $code = ls_push_send($priv, $r['endpoint']);
    if ($code === 404 || $code === 410) { $db->prepare('DELETE FROM push WHERE endpoint = ?')->execute([$r['endpoint']]); continue; }
    $db->prepare('UPDATE push SET last_sent = ? WHERE endpoint = ?')->execute([$day, $r['endpoint']]); $n++;
}
echo "saadetud: $n\n";
