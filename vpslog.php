<?php
// Võtab vastu hääleteenuse diagnostika omaniku VPS-ist (ainult sellelt IP-lt) ja salvestab privaatkausta.
declare(strict_types=1);
if (($_SERVER['REMOTE_ADDR'] ?? '') !== '159.198.74.218' || ($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') { http_response_code(403); exit; }
if (isset($_GET["pair"])) {
    $path=dirname(__DIR__,2)."/londonspeak-private/stt.key";
    $k=file_get_contents("php://input",false,null,0,33);
    if (strlen($k)!==32) { http_response_code(400); exit; }
    umask(0077);
    if ($f=@fopen($path,"xb")) { fwrite($f,$k); fclose($f); }
    if (!hash_equals((string)@file_get_contents($path),$k)) { http_response_code(409); exit; }
    exit("paired");
}
$b = (string)file_get_contents('php://input', false, null, 0, 20000);
if (preg_match("/STT v3\d status=0 step=ready/",$b) && is_file(dirname(__DIR__,2).'/londonspeak-private/stt.key')) {
    touch(dirname(__DIR__,2).'/londonspeak-private/stt.ready');
}
if (str_contains($b,'VOICES7 ok')) touch(dirname(__DIR__,2).'/londonspeak-private/voices.more');
file_put_contents(dirname(__DIR__, 2) . '/londonspeak-private/vps.log', "=== " . gmdate('c') . "\n" . $b . "\n", FILE_APPEND | LOCK_EX);
echo 'ok';
