<?php
declare(strict_types=1);
// LondonSpeak Web Push (VAPID, ilma sisuta teavitus). Ainult funktsioonid; otse avades ei tee midagi.
function ls_b64u(string $s): string { return rtrim(strtr(base64_encode($s), '+/', '-_'), '='); }
function ls_vapid(string $priv): array {
    $f = "$priv/vapid.json";
    if (is_file($f)) { $v = json_decode((string)file_get_contents($f), true); if (is_array($v)) return $v; }
    $k = openssl_pkey_new(['curve_name' => 'prime256v1', 'private_key_type' => OPENSSL_KEYTYPE_EC]);
    openssl_pkey_export($k, $pem);
    $d = openssl_pkey_get_details($k);
    $pad = fn(string $x): string => str_pad($x, 32, "\0", STR_PAD_LEFT);
    $v = ['pem' => $pem, 'pub' => ls_b64u("\x04" . $pad($d['ec']['x']) . $pad($d['ec']['y']))];
    file_put_contents($f, json_encode($v)); @chmod($f, 0600);
    return $v;
}
function ls_der2raw(string $der): string {
    $o = 2; if (ord($der[1]) & 0x80) $o = 2 + (ord($der[1]) & 0x7f);
    $rl = ord($der[$o + 1]); $r = substr($der, $o + 2, $rl); $o += 2 + $rl;
    $sl = ord($der[$o + 1]); $s = substr($der, $o + 2, $sl);
    $f = fn(string $x): string => str_pad(ltrim($x, "\0"), 32, "\0", STR_PAD_LEFT);
    return $f($r) . $f($s);
}
function ls_push_ok(string $ep): bool {
    $u = parse_url($ep);
    if (($u['scheme'] ?? '') !== 'https' || empty($u['host'])) return false;
    return (bool)preg_match('/(^|\.)(fcm\.googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/i', $u['host']);
}
function ls_push_auth(string $priv, string $ep): string {
    $v = ls_vapid($priv); $u = parse_url($ep);
    $in = ls_b64u(json_encode(['typ' => 'JWT', 'alg' => 'ES256'])) . '.' . ls_b64u(json_encode(['aud' => $u['scheme'] . '://' . $u['host'], 'exp' => time() + 43200, 'sub' => 'mailto:noreply@snb.ee']));
    openssl_sign($in, $der, $v['pem'], OPENSSL_ALGO_SHA256);
    return 'vapid t=' . $in . '.' . ls_b64u(ls_der2raw($der)) . ', k=' . $v['pub'];
}
function ls_push_send(string $priv, string $ep): int {
    if (!ls_push_ok($ep)) return 0;
    $ch = curl_init($ep);
    curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => '', CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 15,
        CURLOPT_HTTPHEADER => ['TTL: 86400', 'Urgency: normal', 'Content-Length: 0', 'Authorization: ' . ls_push_auth($priv, $ep)]]);
    curl_exec($ch); $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
    return $code;
}
