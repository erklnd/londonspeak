<?php
// Võtab vastu hääleteenuse diagnostika omaniku VPS-ist (ainult sellelt IP-lt) ja salvestab privaatkausta.
declare(strict_types=1);
if (($_SERVER['REMOTE_ADDR'] ?? '') !== '159.198.74.218' || ($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') { http_response_code(403); exit; }
$b = (string)file_get_contents('php://input', false, null, 0, 20000);
file_put_contents(dirname(__DIR__, 2) . '/londonspeak-private/vps.log', "=== " . gmdate('c') . "\n" . $b . "\n", FILE_APPEND | LOCK_EX);
echo 'ok';
