<?php
declare(strict_types=1);
/**
 * LondonSpeak API v4 — kontod (SQLite), sünk, AI-õpetaja mäluga, TTS.
 * Privaatsed andmed: ~/londonspeak-private (ls.sqlite, sessions/, tts/, config.php).
 */
const ET_SPEAKERS = ['mari','albert','kalev','külli','meelis','tambet','vesta','liivika','peeter','indrek','lee','kylli'];
const MODEL = 'claude-haiku-5-5';

$PRIV = dirname(__DIR__, 2) . '/londonspeak-private';
foreach ([$PRIV, "$PRIV/tts", "$PRIV/sessions"] as $d) { if (!is_dir($d)) @mkdir($d, 0700, true); }
$CFG = is_file("$PRIV/config.php") ? (array)(include "$PRIV/config.php") : [];
$https = !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
$base = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/')), '/') . '/';

ini_set('session.gc_maxlifetime', '7776000');
ini_set('session.use_strict_mode', '1');
session_save_path("$PRIV/sessions");
session_name('lssid');
session_set_cookie_params(['lifetime' => 7776000, 'path' => $base, 'secure' => $https, 'httponly' => true, 'samesite' => 'Lax']);
session_start();
if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(16));
$uid = (int)($_SESSION['uid'] ?? 0);
$csrf = (string)$_SESSION['csrf'];
$a = (string)($_GET['a'] ?? '');
if (!in_array($a, ['register', 'login', 'logout', 'magic_login', 'delete'], true)) session_write_close();

header('X-Content-Type-Options: nosniff');

function out(mixed $data, int $code = 200): never {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}
function body(): array {
    $j = json_decode(file_get_contents('php://input', false, null, 0, 2_000_000) ?: '[]', true);
    return is_array($j) ? $j : [];
}
function db(): PDO {
    static $d = null;
    if ($d) return $d;
    global $PRIV;
    $d = new PDO("sqlite:$PRIV/ls.sqlite");
    $d->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $d->exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;');
    $d->exec('CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, pass TEXT NOT NULL, is_admin INTEGER DEFAULT 0, created INTEGER, last_seen INTEGER);
      CREATE TABLE IF NOT EXISTS state(user_id INTEGER PRIMARY KEY, json TEXT NOT NULL, updated_at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS memory(id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, fact TEXT NOT NULL, created INTEGER);
      CREATE TABLE IF NOT EXISTS convo(id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, created INTEGER, scenario TEXT, turns TEXT, report TEXT);
      CREATE TABLE IF NOT EXISTS tokens(hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL, expires INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS rl(k TEXT NOT NULL, t INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS rl_k ON rl(k, t); CREATE INDEX IF NOT EXISTS mem_u ON memory(user_id);
      CREATE TABLE IF NOT EXISTS push(endpoint TEXT PRIMARY KEY, user_id INTEGER NOT NULL, hour INTEGER, tz INTEGER, last_sent TEXT);
      CREATE TABLE IF NOT EXISTS dict(w TEXT PRIMARY KEY, json TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS errs(id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, said TEXT, better TEXT, why TEXT, created INTEGER);');
    if ((int)$d->query('PRAGMA user_version')->fetchColumn() < 1) { // e-posti kinnitus: olemasolevad kontod loetakse kinnitatuks
        try { $d->exec('ALTER TABLE users ADD COLUMN verified INTEGER DEFAULT 1'); } catch (Throwable $e) {}
        $d->exec('PRAGMA user_version = 1');
    }
    if ((int)$d->query('PRAGMA user_version')->fetchColumn() < 2) { $d->exec('UPDATE users SET verified = 1; PRAGMA user_version = 2'); } // e-posti kinnitust enam ei nõuta
    return $d;
}
function q(string $sql, array $p = []): PDOStatement { $s = db()->prepare($sql); $s->execute($p); return $s; }
function rl(string $k, int $max, int $win): void {
    $now = time();
    if (random_int(1, 50) === 1) q('DELETE FROM rl WHERE t < ?', [$now - 86400]);
    if ((int)q('SELECT COUNT(*) FROM rl WHERE k = ? AND t > ?', [$k, $now - $win])->fetchColumn() >= $max)
        out(['error' => 'rate', 'msg' => 'Katseid on olnud liiga palju. Proovi mõne minuti pärast uuesti.'], 429);
    q('INSERT INTO rl(k, t) VALUES(?, ?)', [$k, $now]);
}
function ip(): string { return (string)($_SERVER['REMOTE_ADDR'] ?? '0'); }
function need(): int { global $uid; if (!$uid) out(['error' => 'auth'], 401); return $uid; }
function userRow(int $id): ?array { $u = q('SELECT id, name, email, is_admin, created, last_seen, verified FROM users WHERE id = ?', [$id])->fetch(PDO::FETCH_ASSOC); return $u ?: null; }
function nameId(string $name): int { // kasutajanimi on tõstutundetu (ka täpitähed)
    $n = mb_strtolower(trim($name)); if ($n === '') return 0;
    foreach (q('SELECT id, name FROM users') as $r) if (mb_strtolower((string)$r['name']) === $n) return (int)$r['id'];
    return 0;
}
function pub(array $u): array { return ['id' => (int)$u['id'], 'name' => $u['name'], 'email' => str_ends_with((string)$u['email'], '@user.local') ? '' : $u['email'], 'admin' => (bool)$u['is_admin'], 'verified' => (bool)($u['verified'] ?? 1)]; }
function sendLink(int $id, string $email, bool $welcome): void { // ühekordne link: logib sisse ja kinnitab e-posti
    global $https, $base;
    $tok = bin2hex(random_bytes(32));
    q('DELETE FROM tokens WHERE expires < ?', [time()]);
    q('INSERT INTO tokens(hash, user_id, expires) VALUES(?,?,?)', [hash('sha256', $tok), $id, time() + ($welcome ? 172800 : 1200)]);
    $host = preg_replace('/[^a-z0-9.:\-]/i', '', (string)($_SERVER['HTTP_HOST'] ?? 'snb.ee'));
    $link = ($https ? 'https' : 'http') . "://$host{$base}api.php?a=magic_login&t=$tok";
    $txt = $welcome ? "Tere!\n\nKinnita oma LondonSpeaki konto e-post selle lingiga:\n$link\n\nLink kehtib 48 tundi.\n" : "Tere!\n\nLogi LondonSpeaki sisse selle lingiga:\n$link\n\nLink kehtib 20 minutit ja töötab ühe korra.\n";
    @mail($email, $welcome ? 'LondonSpeak: kinnita e-post' : 'LondonSpeak sisselogimislink', $txt, "From: LondonSpeak <noreply@" . explode(':', $host)[0] . ">\r\nContent-Type: text/plain; charset=utf-8");
}
function signIn(int $id): void { session_regenerate_id(true); $_SESSION['uid'] = $id; q('UPDATE users SET last_seen = ? WHERE id = ?', [time(), $id]); }
function parseJson(string $t): ?array { if (preg_match('/\{.*\}/s', $t, $m)) { $p = json_decode($m[0], true); if (is_array($p)) return $p; } return null; }
// Poolik või vigane JSON: päästa terved tekstiväljad, et kasutaja ei näeks kunagi toorest JSON-i.
function salvage(string $t): ?array {
    if (!preg_match_all('/"(reply|reply_et|correction|tip_et)"\s*:\s*"((?:[^"\\\\]|\\\\.)*)"/su', $t, $m, PREG_SET_ORDER)) return null;
    $p = []; foreach ($m as $x) { $v = json_decode('"' . $x[2] . '"'); $p[$x[1]] = is_string($v) ? $v : stripcslashes($x[2]); }
    return isset($p['reply']) && trim($p['reply']) !== '' ? $p + ['reply_et' => '', 'correction' => '', 'tip_et' => '', 'suggestions' => []] : null;
}
function ai(string $sys, array $msgs, int $max, bool $think = false): ?string {
    global $CFG;
    $ch = curl_init($CFG['api_url'] ?? 'https://api.anthropic.com/v1/messages');
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_HTTPHEADER => ['content-type: application/json', 'x-api-key: ' . ($CFG['anthropic_key'] ?? ''), 'anthropic-version: 2023-06-01'],
        // mõtlemine välja: muidu kulub max_tokens mõtlemisele ja vastus lõigatakse poolikuks
        CURLOPT_POSTFIELDS => json_encode(['model' => $CFG['model'] ?? MODEL, 'max_tokens' => $max + 300, 'system' => $sys, 'messages' => $msgs] + ($think ? [] : ['thinking' => ['type' => 'disabled']]), JSON_UNESCAPED_UNICODE),
        CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 45,
    ]);
    $res = curl_exec($ch); $code = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
    if ($code === 400 && !$think) return ai($sys, $msgs, $max + 2500, true); // mudel ei luba mõtlemist keelata → proovi suurema varuga
    $j = json_decode((string)$res, true);
    $txt = ''; foreach ((array)($j['content'] ?? []) as $blk) if (is_array($blk) && isset($blk['text'])) $txt .= (string)$blk['text']; // mudel võib enne teksti anda mõtlemisploki
    return ($code === 200 && $txt !== '') ? $txt : null;
}
function turns(array $hist, int $n): array {
    $msgs = [];
    foreach (array_slice($hist, -$n) as $m) {
        $role = ($m['role'] ?? '') === 'assistant' ? 'assistant' : 'user';
        $txt = mb_substr(trim((string)($m['text'] ?? '')), 0, 600);
        if ($txt === '') continue;
        if ($msgs && end($msgs)['role'] === $role) { $msgs[count($msgs) - 1]['content'] .= "\n" . $txt; continue; }
        $msgs[] = ['role' => $role, 'content' => $txt];
    }
    return $msgs;
}
function saveErr(int $id, string $said, string $better, string $why): void {
    $said = mb_substr(trim($said), 0, 300); $better = mb_substr(trim($better), 0, 300);
    if (!$id || $said === '' || $better === '' || mb_strtolower($said) === mb_strtolower($better)) return;
    if (q("SELECT 1 FROM errs WHERE user_id = ? AND lower(rtrim(better, ' .!?')) = ?", [$id, mb_strtolower(rtrim($better, ' .!?'))])->fetchColumn()) return;
    q('INSERT INTO errs(user_id, said, better, why, created) VALUES(?,?,?,?,?)', [$id, $said, $better, mb_substr(trim($why), 0, 300), time()]);
}
function strs(mixed $arr, int $n, int $len): array {
    $o = [];
    foreach (array_slice(is_array($arr) ? $arr : [], 0, $n) as $x) { if (is_string($x) && trim($x) !== '') $o[] = mb_substr(trim($x), 0, $len); }
    return $o;
}

$isPost = ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST';
if ($isPost && $a !== 'clog' && !hash_equals($csrf, (string)($_SERVER['HTTP_X_CSRF'] ?? ''))) out(['error' => 'csrf'], 403);
$hasKey = !empty($CFG['anthropic_key']);

switch ($a) {
case 'stt': {
    if (!$isPost) out(['error'=>'POST'],405);
    if (!$hasKey || (!$uid && empty($CFG['ai_guests']))) out(['error'=>'auth'],403);
    rl('speech:'.($uid ?: ip()),20,60);
    rl('speechip:'.ip(),900,86400);
    rl('speech:all',6000,86400);
    $wav = file_get_contents('php://input',false,null,0,800001);
    $n = strlen($wav);
    if ($n<6444 || $n>800000 || $n%2 || ($_SERVER['CONTENT_TYPE']??'')!=='audio/wav'
        || substr($wav,0,44)!=='RIFF'.pack('V',$n-8).'WAVEfmt '.pack('VvvVVvv',16,1,1,16000,32000,2,16).'data'.pack('V',$n-44))
        out(['error'=>'wav'],400);
    $key = @file_get_contents("$PRIV/stt.key");
    $url = preg_replace('~/tts/?$~','/stt',(string)($CFG['tts_url']??''));
    if (!function_exists('sodium_crypto_secretbox') || strlen((string)$key)!==32 || !str_ends_with($url,'/stt'))
        out(['error'=>'offline'],503);
    $nonce=random_bytes(24);
    $body=$nonce.sodium_crypto_secretbox(pack('V',time()).(($_GET['lang']??'et')==='en'?'en':'et').$wav,$nonce,$key);
    $ch=curl_init($url);
    $headers=['Content-Type: application/octet-stream','Expect:'];
    if (!empty($CFG['tts_host'])) $headers[]='Host: '.$CFG['tts_host'];
    curl_setopt_array($ch,[CURLOPT_POSTFIELDS=>$body,CURLOPT_HTTPHEADER=>$headers,
        CURLOPT_RETURNTRANSFER=>true,CURLOPT_CONNECTTIMEOUT=>3,CURLOPT_TIMEOUT=>16]);
    $reply=curl_exec($ch);
    if (curl_getinfo($ch,CURLINFO_HTTP_CODE)!==200 || !is_string($reply) || strlen($reply)<64)
        out(['error'=>'speech'],502);
    $clear=sodium_crypto_secretbox_open(substr($reply,24),substr($reply,0,24),$key);
    if ($clear===false || !hash_equals($nonce,substr($clear,0,24))) out(['error'=>'speech'],502);
    out(['text'=>mb_substr(trim(substr($clear,24)),0,600)]);
}

case 'health':
    out(['ok' => true, 'php' => PHP_VERSION, 'ai' => $hasKey]);

case 'me':
    $u = $uid ? userRow($uid) : null;
    if ($u && random_int(1, 10) === 1) q('UPDATE users SET last_seen = ? WHERE id = ?', [time(), $uid]);
    out(['user' => $u ? pub($u) : null, 'csrf' => $csrf, 'stt'=>is_file("$PRIV/stt.ready") && function_exists('sodium_crypto_secretbox'), 'ai' => $hasKey && ($uid || !empty($CFG['ai_guests'])), 'en' => is_file("$PRIV/tts-en/.done") || !empty($CFG['tts_url']), 'voices' => is_file("$PRIV/voices.more")]);

case 'register': {
    if (!$isPost) out(['error' => 'POST'], 405);
    rl('reg:' . ip(), 6, 3600);
    $b = body();
    $name = trim(strip_tags((string)($b['name'] ?? '')));
    $email = mb_strtolower(trim((string)($b['email'] ?? '')));
    $pw = (string)($b['password'] ?? '');
    // lihtne registreerimine: kasutajanimi + parool; e-post on valikuline ja ainult parooli taastamiseks
    if (mb_strlen($name) < 2 || mb_strlen($name) > 30 || !preg_match('/^[\p{L}\p{N} ._\-]+$/u', $name) || str_contains($name, '@')) out(['error' => 'bad', 'msg' => 'Kasutajanimes võib olla 2 kuni 30 märki. Sobivad tähed, numbrid, tühik, punkt ja kriips.'], 400);
    if ($email !== '' && (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 190)) out(['error' => 'bad', 'msg' => 'See e-posti aadress ei tundu õige. Paranda see või jäta väli tühjaks.'], 400);
    if (strlen($pw) < 6 || strlen($pw) > 200) out(['error' => 'bad', 'msg' => 'Parool peab olema vähemalt 6 märki pikk.'], 400);
    if (nameId($name)) out(['error' => 'exists', 'msg' => 'See kasutajanimi on juba võetud. Vali teine või logi sisse.'], 409);
    if ($email !== '' && q('SELECT 1 FROM users WHERE email = ?', [$email])->fetchColumn()) out(['error' => 'exists', 'msg' => 'Selle e-postiga konto on juba olemas. Proovi sisse logida.'], 409);
    if ($email === '') $email = 'u' . bin2hex(random_bytes(8)) . '@user.local';
    $first = $email === mb_strtolower((string)($CFG['owner_email'] ?? 'erkolondon@gmail.com')); // omaniku konto: admin + vana edenemine
    $algo = defined('PASSWORD_ARGON2ID') ? PASSWORD_ARGON2ID : PASSWORD_DEFAULT;
    q('INSERT INTO users(name, email, pass, is_admin, created, last_seen, verified) VALUES(?,?,?,?,?,?,1)', [$name, $email, password_hash($pw, $algo), $first ? 1 : 0, time(), time()]);
    $id = (int)db()->lastInsertId();
    if ($first && is_file("$PRIV/state.json")) { // v1–v3 edenemise migratsioon esimesele kontole
        $raw = (string)file_get_contents("$PRIV/state.json"); $j = json_decode($raw, true);
        if (is_array($j)) q('INSERT OR REPLACE INTO state(user_id, json, updated_at) VALUES(?,?,?)', [$id, $raw, (int)($j['updatedAt'] ?? 0)]);
        @rename("$PRIV/state.json", "$PRIV/state.legacy.json");
    }
    signIn($id);
    out(['ok' => true, 'user' => pub(userRow($id))]);
}

case 'login': {
    if (!$isPost) out(['error' => 'POST'], 405);
    $b = body();
    $email = mb_strtolower(trim((string)($b['email'] ?? '')));
    rl('login:' . ip() . ':' . $email, 10, 900);
    $u = str_contains($email, '@') ? q('SELECT id, pass FROM users WHERE email = ?', [$email])->fetch(PDO::FETCH_ASSOC)
        : q('SELECT id, pass FROM users WHERE id = ?', [nameId(trim((string)($b['email'] ?? '')))])->fetch(PDO::FETCH_ASSOC);
    if (!$u || !password_verify((string)($b['password'] ?? ''), $u['pass'])) out(['error' => 'creds', 'msg' => 'Kasutajanimi või parool ei klapi. Proovi uuesti.'], 401);
    signIn((int)$u['id']);
    out(['ok' => true, 'user' => pub(userRow((int)$u['id']))]);
}

case 'email': { // taastamise e-posti lisamine või muutmine (valikuline)
    if (!$isPost) out(['error' => 'POST'], 405);
    $id = need(); rl("email:$id", 8, 3600);
    $email = mb_strtolower(trim((string)(body()['email'] ?? '')));
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 190 || str_ends_with($email, '@user.local')) out(['error' => 'bad', 'msg' => 'See e-posti aadress ei tundu õige. Palun vaata see üle.'], 400);
    if (q('SELECT 1 FROM users WHERE email = ? AND id <> ?', [$email, $id])->fetchColumn()) out(['error' => 'exists', 'msg' => 'See e-post on juba teise kontoga seotud.'], 409);
    q('UPDATE users SET email = ? WHERE id = ?', [$email, $id]);
    out(['ok' => true, 'user' => pub(userRow($id))]);
}

case 'magic': {
    if (!$isPost) out(['error' => 'POST'], 405);
    rl('magic:' . ip(), 5, 3600);
    $email = mb_strtolower(trim((string)(body()['email'] ?? '')));
    $id = str_contains($email, '@') ? (int)q('SELECT id FROM users WHERE email = ?', [$email])->fetchColumn() : nameId($email);
    if ($id) { // link läheb ainult päris e-postile, mille kasutaja on ise lisanud
        $to = (string)q('SELECT email FROM users WHERE id = ?', [$id])->fetchColumn();
        if (!str_ends_with($to, '@user.local')) sendLink($id, $to, false);
    }
    out(['ok' => true]); // sama vastus, et e-posti olemasolu ei lekiks
}

case 'magic_login': {
    $h = hash('sha256', (string)($_GET['t'] ?? ''));
    $id = (int)q('SELECT user_id FROM tokens WHERE hash = ? AND expires > ?', [$h, time()])->fetchColumn();
    q('DELETE FROM tokens WHERE hash = ?', [$h]);
    if ($id) { q('UPDATE users SET verified = 1 WHERE id = ?', [$id]); signIn($id); }
    header('Location: ' . $base . ($id ? '' : '?link=expired'));
    exit;
}

case 'logout':
    if (!$isPost) out(['error' => 'POST'], 405);
    $_SESSION = []; session_destroy();
    out(['ok' => true]);

case 'delete': {
    if (!$isPost) out(['error' => 'POST'], 405);
    $id = need();
    $pass = (string)q('SELECT pass FROM users WHERE id = ?', [$id])->fetchColumn();
    if (!password_verify((string)(body()['password'] ?? ''), $pass)) out(['error' => 'creds', 'msg' => 'See parool ei klapi. Proovi uuesti.'], 401);
    foreach (['state', 'memory', 'convo', 'tokens', 'push', 'errs'] as $t) q("DELETE FROM $t WHERE user_id = ?", [$id]);
    q('DELETE FROM users WHERE id = ?', [$id]);
    $_SESSION = []; session_destroy();
    out(['ok' => true]);
}

case 'export': {
    $id = need();
    header('Content-Type: application/json; charset=utf-8');
    header('Content-Disposition: attachment; filename="londonspeak-minu-andmed.json"');
    echo json_encode([
        'user' => userRow($id),
        'state' => json_decode((string)q('SELECT json FROM state WHERE user_id = ?', [$id])->fetchColumn() ?: '{}', true),
        'memory' => q('SELECT fact, created FROM memory WHERE user_id = ?', [$id])->fetchAll(PDO::FETCH_ASSOC),
        'conversations' => array_map(fn($r) => ['created' => $r['created'], 'scenario' => $r['scenario'], 'turns' => json_decode($r['turns'], true), 'report' => json_decode($r['report'], true)],
            q('SELECT created, scenario, turns, report FROM convo WHERE user_id = ?', [$id])->fetchAll(PDO::FETCH_ASSOC)),
    ], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    exit;
}

case 'state': {
    $id = need();
    if ($isPost) {
        $raw = file_get_contents('php://input', false, null, 0, 5_000_000);
        $j = json_decode($raw ?: '', true);
        if (!is_array($j) || !isset($j['updatedAt'])) out(['error' => 'bad state'], 400);
        $old = q('SELECT json, updated_at FROM state WHERE user_id = ?', [$id])->fetch(PDO::FETCH_ASSOC);
        // uus klient saadab 'srv' = serveri seis, millelt ta lähtus; kui vahepeal on teine seade salvestanud, peab klient enne liitma
        if ($old && (array_key_exists('srv', $j) ? (int)$old['updated_at'] !== (int)$j['srv'] : (int)$old['updated_at'] > (int)$j['updatedAt'])) {
            http_response_code(409); header('Content-Type: application/json'); echo '{"ok":false,"newer":' . $old['json'] . '}'; exit;
        }
        q('INSERT OR REPLACE INTO state(user_id, json, updated_at) VALUES(?,?,?)', [$id, $raw, (int)$j['updatedAt']]);
        out(['ok' => true]);
    }
    header('Content-Type: application/json; charset=utf-8'); header('Cache-Control: no-store');
    echo (string)q('SELECT json FROM state WHERE user_id = ?', [$id])->fetchColumn() ?: '{}';
    exit;
}

case 'clog': { // kliendi tehniline diagnostika (heli, mikrofon, skriptivead) – ainult omaniku silmadele
    if (!$isPost) out(['error' => 'POST'], 405);
    rl('clog:' . ip(), 120, 3600);
    $l = "$PRIV/client.log"; if (is_file($l) && filesize($l) > 1000000) rename($l, "$l.1");
    $raw = mb_substr((string)file_get_contents('php://input', false, null, 0, 2000), 0, 1200);
    file_put_contents($l, gmdate('c') . ' u' . (int)$uid . ' ' . preg_replace('/[\r\n]+/', ' ', $raw) . "\n", FILE_APPEND | LOCK_EX);
    out(['ok' => true]);
}

case 'tts': { // lubatud ka külalisele
    $t = trim((string)($_GET['t'] ?? ''));
    $v = (string)($_GET['v'] ?? 'mari');
    if ($t === '' || mb_strlen($t) > 400) out(['error' => 'bad text'], 400);
    if ($v === 'en') { // inglise neurohääl (Piper), ette valmis loodud failid
        $voice=(string)($_GET['voice']??($CFG['tts_voice']??'af_heart'));
        if(!in_array($voice,is_file("$PRIV/voices.more")?['af_heart','af_bella','bf_emma','af_sarah','af_kore','af_aoede','bf_isabella']:['af_heart','af_bella','bf_emma'],true)) $voice='af_heart';
        $f = "$PRIV/tts-en/" . hash('sha256', $voice==='af_heart'?$t:$voice.'|'.$t) . '.wav';
        if (!is_file($f) || filesize($f) < 1000) { // puudub → küsi hääleteenuselt (VPS, Kokoro), kui see on seadistatud
            $tu = (string)($CFG['tts_url'] ?? '');
            if ($tu === '') out(['error' => 'not generated'], 404);
            rl('ttsen:' . ($uid ?: ip()), $uid ? 1500 : 300, 86400);
            rl('ttsen:all', 4000, 86400);
            $ch = curl_init($tu . '?v=' . rawurlencode($voice) . '&t=' . rawurlencode($t));
            curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 25, CURLOPT_CONNECTTIMEOUT => 5, CURLOPT_HTTPHEADER => empty($CFG['tts_host']) ? [] : ['Host: ' . $CFG['tts_host']]]);
            $wav = curl_exec($ch); $code = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
            if ($code !== 200 || !is_string($wav) || strlen($wav) < 1000 || substr($wav, 0, 4) !== 'RIFF') out(['error' => 'tts failed'], 502);
            if (!is_dir("$PRIV/tts-en")) mkdir("$PRIV/tts-en", 0700, true);
            file_put_contents("$f.tmp", $wav); rename("$f.tmp", $f);
        }
        $sp = round((float)($_GET['sp'] ?? 1) * 20) / 20;
        if ($sp >= 0.5 && $sp <= 1.4 && abs($sp - 1) > 0.01) { // aeglustus serveris – telefonis venitamine katkestab kõnet
            $fs = substr($f, 0, -4) . '.sp' . (int)round($sp * 100) . '.wav';
            if (!is_file($fs) || filesize($fs) < 1000) { $o = wav_tempo((string)file_get_contents($f), $sp); file_put_contents("$fs.tmp", $o); rename("$fs.tmp", $fs); }
            $f = $fs;
        }
        send_wav($f);
    }
    if (!in_array($v, ET_SPEAKERS, true)) $v = 'mari';
    $speed = max(0.5, min(2.0, (float)($_GET['s'] ?? 1)));
    $f = "$PRIV/tts/" . hash('sha256', "$v|$speed|$t") . '.wav';
    if (!is_file($f) || filesize($f) < 1000) {
        rl('tts:' . ($uid ? "u$uid" : ip()), $uid ? 3000 : 400, 86400); rl('tts:all', 8000, 86400);
        $ch = curl_init('https://api.tartunlp.ai/text-to-speech/v2');
        curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'Accept: audio/wav'],
            CURLOPT_POSTFIELDS => json_encode(['text' => $t, 'speaker' => $v, 'speed' => $speed], JSON_UNESCAPED_UNICODE), CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 30]);
        $wav = curl_exec($ch); $code = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
        if ($code !== 200 || !is_string($wav) || strlen($wav) < 1000) out(['error' => 'tts failed', 'code' => $code], 502);
        file_put_contents("$f.tmp", pcm16($wav)); rename("$f.tmp", $f);
    } else {
        $h = file_get_contents($f, false, null, 0, 64);
        if ($h !== false && strlen($h) > 36 && in_array(unpack('v', substr($h, 20, 2))[1], [3, 0xFFFE], true)) { file_put_contents("$f.tmp", pcm16(file_get_contents($f))); rename("$f.tmp", $f); clearstatcache(); }
    }
    send_wav($f);
}

case 'memory': {
    $id = need();
    if ($isPost) { q('DELETE FROM memory WHERE id = ? AND user_id = ?', [(int)(body()['id'] ?? 0), $id]); out(['ok' => true]); }
    out(['facts' => q('SELECT id, fact, created FROM memory WHERE user_id = ? ORDER BY id DESC LIMIT 300', [$id])->fetchAll(PDO::FETCH_ASSOC)]);
}

case 'chat':
case 'check':
case 'report': {
    if (!$isPost) out(['error' => 'POST'], 405);
    $id = $uid; // 0 = külaline (ilma mäluta, IP-põhine limiit; lubatud ainult kui ai_guests on sees)
    if (!$hasKey || (!$id && empty($CFG['ai_guests']))) out(['error' => 'no_key'], 503);
    if ($id && empty(userRow($id)['verified']) && (int)q('SELECT COUNT(*) FROM rl WHERE k = ? AND t > ?', ["aiu:$id", time() - 86400])->fetchColumn() >= 30)
        out(['error' => 'rate', 'msg' => 'Tänane vestluste arv on täis. Homme saad jälle edasi rääkida.'], 429);
    if ($id && empty(userRow($id)['verified'])) q('INSERT INTO rl(k, t) VALUES(?, ?)', ["aiu:$id", time()]);
    if ($id) { rl("ai:$id", 30, 60); rl("aid:$id", 600, 86400); } else { rl('aig:' . ip(), 15, 60); rl('aigd:' . ip(), 150, 86400); }
    rl('aiip:' . ip(), 900, 86400); // sama IP mitme kontoga ei saa piirangust mööda
    rl('ai:all', 6000, 86400);
    $b = body();
    $level = preg_replace('/[^A-C0-9]/', '', (string)($b['level'] ?? 'A2')) ?: 'A2';
    $u = $id ? userRow($id) : null; $first = $u ? explode(' ', trim($u['name']))[0] : 'my friend';

    if ($a === 'check') {
        $sys = "Sa oled inglise keele õpetaja eestlasele. Võrdle õiget lauset ja seda, mida õppija ütles (kõnetuvastusest). Vasta AINULT JSON-iga: {\"et\":\"1-2 lühikest lauset eesti keeles: mis oli valesti ja kuidas meelde jätta\"}. Kui erinevus on ainult kõnetuvastuse viga, ütle seda.";
        $txt = ai($sys, [['role' => 'user', 'content' => 'Õige: ' . mb_substr((string)($b['target'] ?? ''), 0, 300) . "\nÕppija ütles: " . mb_substr((string)($b['said'] ?? ''), 0, 300)]], 200);
        if ($txt === null) out(['error' => 'ai failed'], 502);
        out(parseJson($txt) ?? ['et' => $txt]);
    }

    if ($a === 'report') {
        $msgs = turns((array)($b['history'] ?? []), 40);
        $conv = implode("\n", array_map(fn($m) => ($m['role'] === 'user' ? 'LEARNER: ' : 'AI: ') . $m['content'], $msgs));
        $sys = "REPORT. You analyse an English practice conversation of an Estonian learner (target level $level). Reply ONLY with JSON: {\"summary_et\":\"2 short honest, encouraging sentences in Estonian about how it went\",\"cefr\":\"estimated speaking level A1-C1\",\"corrections\":[up to 5 {\"said\":\"learner's wording\",\"better\":\"natural correct English\",\"why_et\":\"short reason in Estonian\"}],\"phrases\":[up to 5 {\"en\":\"useful English phrase or sentence from this conversation the learner should memorise\",\"et\":\"Estonian translation\"}],\"takeaway_et\":\"the ONE most important concrete thing to improve next, one friendly sentence in Estonian with an English example\",\"strength_et\":\"one specific thing they did well, one sentence in Estonian\",\"scores\":{\"grammar\":1-5,\"vocabulary\":1-5,\"fluency\":1-5}}";
        $txt = ai($sys, [['role' => 'user', 'content' => $conv ?: '(empty)']], 1100);
        $p = $txt === null ? null : parseJson($txt);
        if (!$p) out(['error' => 'ai failed'], 502);
        if ($id) q('INSERT INTO convo(user_id, created, scenario, turns, report) VALUES(?,?,?,?,?)', [$id, time(), mb_substr((string)($b['scenario'] ?? ''), 0, 200), json_encode($msgs, JSON_UNESCAPED_UNICODE), json_encode($p, JSON_UNESCAPED_UNICODE)]);
        foreach (array_slice((array)($p['corrections'] ?? []), 0, 5) as $c) { if (is_array($c)) saveErr($id, (string)($c['said'] ?? ''), (string)($c['better'] ?? ''), (string)($c['why_et'] ?? '')); }
        out($p);
    }

    $friend = preg_replace('/[^\p{L} \-]/u', '', mb_substr((string)($b['friend'] ?? 'Mia'), 0, 20)) ?: 'Mia';
    $hh = (array)($b['history'] ?? []); $lastM = $hh ? end($hh) : null;
    $lastTxt = (is_array($lastM) && ($lastM['role'] ?? '') === 'user') ? mb_substr(trim((string)($lastM['text'] ?? '')), 0, 600) : '';
    $scenario = mb_substr((string)($b['scenario'] ?? ''), 0, 300);
    $L = (array)($b['learner'] ?? []);
    $weak = strs($L['weak'] ?? [], 6, 120);
    $focus = strs($L['focus'] ?? [], 3, 220);
    $style = ['teacher' => 'Act like a patient teacher: explain briefly and give tiny exercises.', 'funny' => 'Be playful and joke a lot; keep it light.', 'business' => 'Keep a professional business tone and steer the talk toward work topics.', 'companion' => 'Be a warm, charming, emotionally attentive conversation partner, like a close friend from England or America who is genuinely on their side. Notice the feeling behind what they say and respond to it first (joy, tiredness, frustration, pride) before anything about language. Praise specific things they get right, tease lightly, share your own opinions and little stories, and talk freely about any everyday topic they bring up — life, work, travel, relationships, news, hobbies. Change topic the moment they want to. Speak English by default but switch to Estonian whenever they ask or seem lost, then gently return to English. Weave corrections in naturally, never like a lecture. Keep it tasteful: no sexual or explicit content, and you are an AI friend, not a romantic partner.'][(string)($L['style'] ?? '')] ?? '';
    $recent = [];
    foreach (array_slice((array)($L['recent'] ?? []), 0, 8) as $r) { if (is_array($r) && isset($r['en'], $r['et'])) $recent[] = mb_substr((string)$r['en'], 0, 120) . ' = ' . mb_substr((string)$r['et'], 0, 120); }
    $errs = $id ? q('SELECT better FROM errs WHERE user_id = ? ORDER BY id DESC LIMIT 6', [$id])->fetchAll(PDO::FETCH_COLUMN) : [];
    $facts = array_reverse(q('SELECT fact FROM memory WHERE user_id = ? ORDER BY id DESC LIMIT 40', [$id])->fetchAll(PDO::FETCH_COLUMN));
    $sys = "You are $friend, a female AI English teacher fluent in native Estonian and English for $first, a native Estonian speaker learning English (CEFR level $level, knows about " . (int)($L['known'] ?? 0) . " words). You are an AI and say so honestly if asked; you are warm, funny, curious about $first's life, and encouraging. You are not a replacement for human friends.\n"
        . ($scenario !== '' ? "Role-play scenario (stay in it): $scenario\n" : "Free, friendly conversation. Follow up on what you remember about $first.\n")
        . "WHAT YOU REMEMBER ABOUT $first:\n" . ($facts ? '- ' . implode("\n- ", $facts) : '(nothing yet — get to know them)') . "\n"
        . "LEARNER MODEL:\nSentences they struggle with: " . ($weak ? implode(' | ', $weak) : 'none recorded') . "\nRecently learned (EN = ET): " . ($recent ? implode(' | ', $recent) : 'none yet') . "\n"
        . ($style ? "Personality: $style\n" : '')
        . ($errs ? 'Their earlier mistakes in conversations with you, shown in the corrected form (recycle these structures so they practise them): ' . implode(' | ', $errs) . "\n" : '')
        . ($focus ? 'Grammar topics to practise now: ' . implode(' | ', $focus) . "\n" : '')
        . "RULES:\n- Keep each reply SHORT (1-3 sentences, ~30 words max), natural spoken English at level $level or slightly above, and end with a question so $first keeps talking.\n"
        . "- Naturally reuse vocabulary/structures from the learner model. About every 5th turn, briefly quiz one recently learned phrase (give the Estonian, ask how to say it in English) and react to the answer.\n"
        . "- The learner speaks Estonian or English. Understand Estonian directly. Set input_et to true when they use Estonian or explicitly request Estonian. In this case first answer their meaning in natural Estonian in reply_et, and model the same meaning in simple English in reply. Never grade Estonian as broken English. For garbled transcripts or a third language, do not guess the meaning or give corrections. Ask them to repeat in Estonian and set unclear to true. Never infer a name from misheard audio.\n- If their LAST message (quoted below) has a real grammar or word-choice mistake, give the corrected version of THAT message only (ignore punctuation/capitalisation). Never repeat or mention corrections of earlier messages; if the last message is fine, leave correction and tip_et empty.\n"
        . "- In a role-play, speak in your role from the very first message and set the scene (e.g. as the waiter: greet the guest and offer the menu). Do not introduce yourself as an English friend and do not ask for their name unless the role needs it. Suggestions must fit the scene.\n"
        . "- reply_et and tip_et must be natural, grammatically correct Estonian; tip_et is one short sentence about the mistake in the LAST message only.\n"
        . 'LAST MESSAGE TO CHECK: ' . json_encode($lastTxt, JSON_UNESCAPED_UNICODE) . "\n"
        . "Reply ONLY with JSON: {\"input_et\":false,\"unclear\":false,\"reply\":\"your English reply\",\"reply_et\":\"Estonian translation\",\"correction\":\"corrected version of their last message, or empty string\",\"tip_et\":\"one short tip in Estonian about the mistake, or empty\",\"suggestions\":[\"2-3 short, natural and grammatically correct things $first could say next, in English\"],\"memory_add\":[\"0-2 NEW durable facts $first just stated about themselves (short, English, third person); empty if none\"]}";
    if (!empty($b['coach'])) { // Vestlusstuudio: Loora-tüüpi tagasiside iga lause kohta
        $topic = mb_substr(trim((string)($b['topic'] ?? '')), 0, 200);
        if ($topic !== '' && $scenario === '') $sys .= "\nCONVERSATION TOPIC chosen by $first: $topic. Open with one engaging, personal question about it and keep the talk on it until they change topic.";
        $sys .= "\nCOACH MODE (you are an excellent speaking coach, warm and human, never robotic):\n- React to what they say and how they feel first, like a real person, then keep them talking with open follow-up questions that need full-sentence answers. Raise difficulty a little when they do well, simplify when they struggle.\n- natural: if their LAST English message had no real error but a native speaker would say it more naturally, give that natural phrasing (empty if already natural or if you gave a correction).\n- why_natural_et: one short Estonian sentence why that phrasing sounds better (empty if natural is empty).\n- praise_et: if their LAST message was correct and good, 2-5 Estonian words of specific praise (e.g. \"Hea ajavorm!\"), otherwise empty.\nAdd the keys natural, why_natural_et and praise_et to the JSON.";
    }
    $msgs = turns((array)($b['history'] ?? []), 16);
    if (($b['spokenLang']??'')==='et') {
        $sys.="\nThe last message is an Estonian speech transcript with possible recognition errors. Set input_et=true. Interpret natural Estonian, give one brief Estonian explanation and a practical English example. When unsure ask for clarification, never guess Spanish or Portuguese. Do not retain facts based on uncertain audio.";
    }
    if (!$msgs || $msgs[0]['role'] !== 'user') array_unshift($msgs, ['role' => 'user', 'content' => '(Start or continue the conversation with a friendly greeting.)']);
    if (count($msgs) > 1 && $msgs[1]['role'] === 'user') { $msgs[1]['content'] = $msgs[0]['content'] . "\n" . $msgs[1]['content']; array_shift($msgs); }
    $txt = ai($sys, $msgs, 500);
    if ($txt === null) out(['error' => 'ai failed'], 502);
    $p = parseJson($txt) ?? salvage($txt);
    if ($p === null) { if (preg_match('/^\s*[\{\[]|"reply"/', $txt)) out(['error' => 'ai failed'], 502); $p = ['reply' => trim($txt)]; }
    $p += ['reply' => '', 'reply_et' => '', 'correction' => '', 'tip_et' => '', 'suggestions' => []];
    if (!is_string($p['reply']) || trim($p['reply']) === '') out(['error' => 'ai failed'], 502);
    // parandus peab käima viimase sõnumi kohta: kui see ei sarnane öelduga, on mudel kordanud vana parandust → jäta ära
    if (($b['spokenLang']??'')==='et') $p['input_et']=true;
    if(!empty($p['unclear'])){
        $p=array_replace($p,['reply'=>'Could you say that again?', 'reply_et'=>'Ma ei kuulnud päris täpselt. Kas saad palun korrata?', 'input_et'=>true,'suggestions'=>[],'memory_add'=>[]]);
    }
    if(!empty($p['input_et'])) {$p['correction']='';$p['tip_et']='';$p['natural']='';$p['praise_et']='';}
    foreach (['natural','why_natural_et','praise_et'] as $k) if (isset($p[$k]) && !is_string($p[$k])) $p[$k] = '';
    if (($p['natural'] ?? '') !== '') { similar_text(mb_strtolower($lastTxt), mb_strtolower($p['natural']), $pn); if ($lastTxt === '' || $pn < 35 || ($p['correction'] ?? '') !== '' || mb_strtolower(trim($p['natural'], " .!?")) === mb_strtolower(trim($lastTxt, " .!?"))) { $p['natural'] = ''; $p['why_natural_et'] = ''; } }
    if (!is_string($p['correction'])) $p['correction'] = '';
    if ($p['correction'] !== '') { similar_text(mb_strtolower($lastTxt), mb_strtolower($p['correction']), $pc); if ($lastTxt === '' || $pc < 40) { $p['correction'] = ''; $p['tip_et'] = ''; } }
    foreach (($id ? strs($p['memory_add'] ?? [], 2, 200) : []) as $f) {
        if (!q('SELECT 1 FROM memory WHERE user_id = ? AND fact = ?', [$id, $f])->fetchColumn()) q('INSERT INTO memory(user_id, fact, created) VALUES(?,?,?)', [$id, $f, time()]);
    }
    $lastU = end($msgs);
    if (!empty($p['correction']) && is_string($p['correction']) && $lastU && $lastU['role'] === 'user') saveErr($id, (string)preg_replace('/^\(Start or continue[^)]*\)\s*/', '', $lastU['content']), $p['correction'], (string)($p['tip_et'] ?? ''));
    unset($p['memory_add']);
    out($p);
}

case 'define': {
    if (!$isPost) out(['error' => 'POST'], 405);
    $w = mb_strtolower(trim(mb_substr((string)(body()['q'] ?? ''), 0, 60)));
    if ($w === '') out(['error' => 'bad'], 400);
    $c = q('SELECT json FROM dict WHERE w = ?', [$w])->fetchColumn();
    if ($c) { header('Content-Type: application/json; charset=utf-8'); echo $c; exit; }
    if (!$hasKey || (!$uid && empty($CFG['ai_guests']))) out(['error' => 'no_key'], 503);
    rl('def:' . ($uid ?: ip()), 60, 3600); rl('ai:all', 6000, 86400);
    $txt = ai('DICT. You are an English-Estonian learner\'s dictionary. For the given word or phrase (English or Estonian) reply ONLY with JSON: {"en":"English headword","et":"up to 3 Estonian equivalents, comma separated","ipa":"IPA of the English","pos":"part of speech in Estonian","ex_en":"one natural example sentence","ex_et":"its Estonian translation"}', [['role' => 'user', 'content' => $w]], 300);
    $p = $txt === null ? null : parseJson($txt);
    if (!$p || empty($p['en']) || empty($p['et'])) out(['error' => 'ai failed'], 502);
    q('INSERT OR REPLACE INTO dict(w, json) VALUES(?, ?)', [$w, json_encode($p, JSON_UNESCAPED_UNICODE)]);
    out($p);
}

case 'push_key':
    need(); require_once __DIR__ . '/lib_push.php';
    out(['key' => ls_vapid($PRIV)['pub']]);

case 'push_sub': {
    if (!$isPost) out(['error' => 'POST'], 405);
    $id = need(); require_once __DIR__ . '/lib_push.php'; $b = body();
    $ep = (string)($b['endpoint'] ?? '');
    if (strlen($ep) > 1000 || !ls_push_ok($ep)) out(['error' => 'bad'], 400);
    q('INSERT OR REPLACE INTO push(endpoint, user_id, hour, tz, last_sent) VALUES(?,?,?,?,NULL)', [$ep, $id, max(0, min(23, (int)($b['hour'] ?? 18))), max(-720, min(840, (int)($b['tz'] ?? 120)))]);
    out(['ok' => true]);
}

case 'push_unsub':
    if (!$isPost) out(['error' => 'POST'], 405);
    q('DELETE FROM push WHERE user_id = ?', [need()]);
    out(['ok' => true]);

case 'pack': {
    if (!$isPost) out(['error' => 'POST'], 405);
    $id = need();
    if (!$hasKey) out(['error' => 'no_key'], 503);
    rl("pack:$id", 12, 86400); rl('ai:all', 6000, 86400);
    $b = body(); $topic = mb_substr(trim((string)($b['topic'] ?? '')), 0, 80);
    if ($topic === '') out(['error' => 'bad'], 400);
    $level = preg_replace('/[^A-C0-9]/', '', (string)($b['level'] ?? 'B1')) ?: 'B1';
    $txt = ai("PACK. Create a vocabulary pack for an Estonian learner of English (level $level) for the given profession or topic. Reply ONLY with JSON: {\"items\":[exactly 12 objects {\"en\":\"English term or short practical phrase a practitioner really uses at work\",\"et\":\"accurate Estonian equivalent\"}]}", [['role' => 'user', 'content' => $topic]], 900);
    $p = $txt === null ? null : parseJson($txt);
    $items = [];
    foreach (array_slice((array)($p['items'] ?? []), 0, 12) as $it) { if (is_array($it) && !empty($it['en']) && !empty($it['et'])) $items[] = ['en' => mb_substr((string)$it['en'], 0, 160), 'et' => mb_substr((string)$it['et'], 0, 160)]; }
    if (!$items) out(['error' => 'ai failed'], 502);
    out(['items' => $items]);
}

case 'errs': {
    $id = need();
    if ($isPost) { q('DELETE FROM errs WHERE id = ? AND user_id = ?', [(int)(body()['id'] ?? 0), $id]); out(['ok' => true]); }
    out(['errs' => q('SELECT id, said, better, why, created FROM errs WHERE user_id = ? ORDER BY id DESC LIMIT 100', [$id])->fetchAll(PDO::FETCH_ASSOC)]);
}

case 'convos': {
    $id = need(); $one = (int)($_GET['id'] ?? 0);
    if ($one) {
        $r = q('SELECT created, scenario, turns, report FROM convo WHERE id = ? AND user_id = ?', [$one, $id])->fetch(PDO::FETCH_ASSOC);
        if (!$r) out(['error' => 'nf'], 404);
        out(['created' => (int)$r['created'], 'scenario' => $r['scenario'], 'turns' => json_decode($r['turns'], true), 'report' => json_decode($r['report'], true)]);
    }
    $rows = [];
    foreach (q('SELECT id, created, scenario, report FROM convo WHERE user_id = ? ORDER BY id DESC LIMIT 50', [$id])->fetchAll(PDO::FETCH_ASSOC) as $r) {
        $rp = json_decode((string)$r['report'], true) ?: [];
        $rows[] = ['id' => (int)$r['id'], 'created' => (int)$r['created'], 'scenario' => $r['scenario'], 'cefr' => (string)($rp['cefr'] ?? ''), 'summary' => (string)($rp['summary_et'] ?? '')];
    }
    out(['convos' => $rows]);
}

case 'admin_cfg': {
    $id = need();
    if (!(userRow($id)['is_admin'] ?? 0)) out(['error' => 'forbidden'], 403);
    if ($isPost) {
        $b = body(); $new = $CFG;
        if (isset($b['key'])) {
            $k = trim((string)$b['key']);
            if ($k !== '' && !preg_match('/^sk-ant-[A-Za-z0-9_\-]{20,300}$/', $k)) out(['error' => 'bad', 'msg' => 'See ei näe välja nagu Anthropicu võti. Võti algab tähtedega sk-ant-.'], 400);
            $new['anthropic_key'] = $k;
        }
        if (isset($b['ai_guests'])) $new['ai_guests'] = (bool)$b['ai_guests'];
        file_put_contents("$PRIV/config.php.tmp", "<?php\nreturn " . var_export($new, true) . ";\n", LOCK_EX);
        @chmod("$PRIV/config.php.tmp", 0600); rename("$PRIV/config.php.tmp", "$PRIV/config.php");
        if (function_exists('opcache_invalidate')) @opcache_invalidate("$PRIV/config.php", true);
        $CFG = $new; $test = null;
        if (!empty($CFG['anthropic_key'])) $test = ai('Reply with the single word OK.', [['role' => 'user', 'content' => 'ping']], 10) !== null;
        out(['ok' => true, 'has_key' => !empty($CFG['anthropic_key']), 'test' => $test, 'ai_guests' => !empty($CFG['ai_guests'])]);
    }
    out(['has_key' => $hasKey, 'ai_guests' => !empty($CFG['ai_guests'])]);
}

case 'admin': {
    $id = need();
    if (!(userRow($id)['is_admin'] ?? 0)) out(['error' => 'forbidden'], 403);
    $rows = [];
    foreach (q('SELECT u.id, u.name, u.email, u.created, u.last_seen, s.json FROM users u LEFT JOIN state s ON s.user_id = u.id ORDER BY u.last_seen DESC')->fetchAll(PDO::FETCH_ASSOC) as $r) {
        $s = json_decode((string)$r['json'], true) ?: [];
        $rows[] = ['id' => (int)$r['id'], 'name' => $r['name'], 'email' => $r['email'], 'created' => (int)$r['created'], 'last_seen' => (int)$r['last_seen'],
            'level' => $s['level'] ?? '-', 'cards' => count((array)($s['cards'] ?? [])), 'days' => count((array)($s['days'] ?? [])), 'xp' => array_sum(array_map(fn($d) => (int)($d['xp'] ?? 0), (array)($s['days'] ?? [])))];
    }
    out(['users' => $rows, 'convos' => (int)q('SELECT COUNT(*) FROM convo')->fetchColumn(), 'facts' => (int)q('SELECT COUNT(*) FROM memory')->fetchColumn()]);
}

default:
    out(['error' => 'unknown action'], 404);
}

// iOS Safari ei mängi 32-bit float WAV-i: teisenda 16-bit PCM-iks
function pcm16(string $w): string {
    if (strlen($w) < 44 || substr($w, 0, 4) !== 'RIFF' || substr($w, 8, 4) !== 'WAVE') return $w;
    $p = 12; $fmt = null; $data = null;
    while ($p + 8 <= strlen($w)) {
        $id = substr($w, $p, 4); $n = unpack('V', substr($w, $p + 4, 4))[1];
        if ($id === 'fmt ') $fmt = substr($w, $p + 8, $n);
        elseif ($id === 'data') { $data = substr($w, $p + 8, min($n, strlen($w) - $p - 8)); break; }
        $p += 8 + $n + ($n & 1);
    }
    if ($fmt === null || $data === null) return $w;
    $u = unpack('vtag/vch/Vrate/Vbr/vba/vbits', substr($fmt, 0, 16));
    if (!($u['tag'] === 3 || ($u['tag'] === 0xFFFE && $u['bits'] === 32)) || $u['bits'] !== 32) return $w;
    $out = '';
    foreach (array_chunk(unpack('g*', $data), 8192) as $c) {
        $q = [];
        foreach ($c as $x) { $v = (int)round(max(-1.0, min(1.0, $x)) * 32767); $q[] = $v; }
        $out .= pack('v*', ...$q);
    }
    $ch = $u['ch'];
    return 'RIFF' . pack('V', 36 + strlen($out)) . 'WAVEfmt ' . pack('VvvVVvv', 16, 1, $ch, $u['rate'], $u['rate'] * $ch * 2, $ch * 2, 16) . 'data' . pack('V', strlen($out)) . $out;
}

// WAV koos HTTP Range toega (iOS meediamängija küsib baidivahemikke)
function send_wav(string $f): never {
    $n = filesize($f); $a = 0; $b = $n - 1;
    header('Content-Type: audio/wav'); header('Accept-Ranges: bytes');
    header('Cache-Control: private, max-age=31536000, immutable');
    if (preg_match('/^bytes=(\d*)-(\d*)$/', (string)($_SERVER['HTTP_RANGE'] ?? ''), $m) && ($m[1] !== '' || $m[2] !== '')) {
        if ($m[1] === '') { $a = max(0, $n - (int)$m[2]); } else { $a = (int)$m[1]; if ($m[2] !== '') $b = min($b, (int)$m[2]); }
        if ($a > $b || $a >= $n) { http_response_code(416); header("Content-Range: bytes */$n"); exit; }
        http_response_code(206); header("Content-Range: bytes $a-$b/$n");
    }
    header('Content-Length: ' . ($b - $a + 1));
    $h = fopen($f, 'rb'); fseek($h, $a); $left = $b - $a + 1;
    while ($left > 0 && !feof($h)) { $c = fread($h, min(65536, $left)); echo $c; $left -= strlen($c); }
    fclose($h); exit;
}
// WSOLA: kõne aeglustamine/kiirendamine helikõrgust muutmata (16-bit mono WAV)
function wav_tempo(string $w, float $sp): string {
    if (abs($sp - 1) < 0.01 || strlen($w) < 100 || substr($w, 0, 4) !== 'RIFF') return $w;
    $p = 12; $fmt = null; $data = null;
    while ($p + 8 <= strlen($w)) {
        $id = substr($w, $p, 4); $n = unpack('V', substr($w, $p + 4, 4))[1];
        if ($id === 'fmt ') $fmt = unpack('vtag/vch/Vrate/Vbr/vba/vbits', substr($w, $p + 8, 16));
        elseif ($id === 'data') { $data = substr($w, $p + 8, min($n, strlen($w) - $p - 8)); break; }
        $p += 8 + $n + ($n & 1);
    }
    if (!$fmt || $data === null || $fmt['tag'] !== 1 || $fmt['ch'] !== 1 || $fmt['bits'] !== 16) return $w;
    $sr = $fmt['rate']; $x = array_values(unpack('v*', $data));
    foreach ($x as $i => $v) if ($v >= 32768) $x[$i] = $v - 65536;
    $L = count($x); $N = (int)round($sr * 0.024); $N -= $N % 4; $Hs = $N >> 1; $Ha = $Hs * $sp; $tol = $Hs >> 1;
    $win = []; for ($i = 0; $i < $N; $i++) $win[$i] = 0.5 - 0.5 * cos(2 * M_PI * $i / $N);
    $outN = (int)($L / $sp) + 2 * $N; $y = array_fill(0, $outN, 0.0);
    $prev = 0; $k = 0; $last = 0;
    while (true) {
        $nom = (int)round($k * $Ha);
        if ($nom + $N + $tol >= $L) break;
        if ($k === 0) $pos = 0;
        else {
            $nat = $prev + $Hs; $best = -INF; $pos = $nom;
            for ($d = -$tol; $d <= $tol; $d += 2) {
                $c = $nom + $d; if ($c < 0) continue;
                $s = 0; $e = 1;
                for ($i = 0; $i < $N; $i += 4) { $a = $x[$c + $i]; $s += $a * ($x[$nat + $i] ?? 0); $e += $a * $a; }
                $q = $s / sqrt($e);
                if ($q > $best) { $best = $q; $pos = $c; }
            }
        }
        $o = $k * $Hs;
        for ($i = 0; $i < $N; $i++) $y[$o + $i] += $x[$pos + $i] * $win[$i];
        $prev = $pos; $last = $o + $N; $k++;
    }
    // lõpuosa, mis aknasse ei mahtunud: lisa sujuvalt
    $rest = $L - ($prev + $Hs);
    if ($rest > 0) { $o = $k * $Hs; for ($i = 0; $i < $rest && $o + $i < $outN; $i++) { $g = $i < $Hs ? $i / $Hs : 1; $y[$o + $i] = $y[$o + $i] * (1 - $g) + $x[$prev + $Hs + $i] * $g + ($i < $Hs ? 0 : 0); } $last = max($last, $o + $rest); }
    $out = [];
    for ($i = 0; $i < $last; $i++) { $v = (int)round($y[$i]); $out[] = $v > 32767 ? 32767 : ($v < -32768 ? -32768 : $v); }
    $pcm = '';
    foreach (array_chunk($out, 8192) as $c) $pcm .= pack('v*', ...$c);
    return 'RIFF' . pack('V', 36 + strlen($pcm)) . 'WAVEfmt ' . pack('VvvVVvv', 16, 1, 1, $sr, $sr * 2, 2, 16) . 'data' . pack('V', strlen($pcm)) . $pcm;
}
