<?php
declare(strict_types=1);
// Server-only helpers. Deploy behind HTTPS. See ADMIN-SETUP.md.
ini_set('display_errors', '0');
const RP_ROOT = __DIR__ . '/..';
const RP_MAX_CONTENT = 524288;
function rp_https(): bool {
    return strtolower((string)($_SERVER['HTTPS'] ?? '')) === 'on' || (string)($_SERVER['SERVER_PORT'] ?? '') === '443';
}
function rp_config(): ?array {
    static $done = false, $c = null;
    if ($done) return $c;
    $done = true;
    $p = getenv('REALPRINT_CONFIG_FILE');
    $p = $p ? realpath($p) : false;
    $doc = realpath((string)($_SERVER['DOCUMENT_ROOT'] ?? RP_ROOT)) ?: realpath(RP_ROOT);
    if (!$p || !$doc || !is_file($p) || str_starts_with($p, $doc . DIRECTORY_SEPARATOR)) return null;
    $value = require $p;
    if (!is_array($value)) return null;
    $dir = realpath((string)($value['data_dir'] ?? ''));
    if (!$dir || $dir === $doc || str_starts_with($dir, $doc . DIRECTORY_SEPARATOR) || !is_dir($dir) || !is_writable($dir)) return null;
    $value['data_dir'] = $dir;
    $c = $value;
    return $c;
}
function rp_secure_transport(array $c): bool {
    if (rp_https()) return true;
    return !empty($c['allow_local_dev']) && PHP_SAPI === 'cli-server'
        && in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true)
        && preg_match('/^(localhost|127\.0\.0\.1)(:\d+)?$/D', (string)($_SERVER['HTTP_HOST'] ?? '')) === 1;
}
function rp_admin_ready(?array $c): bool {
    return $c !== null && is_string($c['password_hash'] ?? null)
        && (password_get_info($c['password_hash'])['algo'] ?? null) !== null
        && is_string($c['rate_key'] ?? null) && strlen($c['rate_key']) >= 32;
}
function rp_orders_ready(?array $c): bool {
    return rp_admin_ready($c) && rp_secure_transport($c)
        && ($c['approved_legal_documents'] ?? false) === true
        && ($c['vk_enabled'] ?? false) === true
        && is_string($c['vk_token'] ?? null) && strlen($c['vk_token']) > 20
        && filter_var($c['vk_manager_peer_id'] ?? '', FILTER_VALIDATE_INT, ['options'=>['min_range'=>1]]) !== false
        && is_string($c['public_origin'] ?? null) && preg_match('~^https://[a-z0-9.-]+(?::\d+)?$~iD', $c['public_origin']) === 1
        && function_exists('curl_init');
}
function rp_json_read(string $path): array {
    $len = is_file($path) ? filesize($path) : false;
    if ($len === false || $len > RP_MAX_CONTENT) throw new RuntimeException('Каталог недоступен.');
    $str = file_get_contents($path);
    if ($str === false) throw new RuntimeException('Каталог недоступен.');
    $data = json_decode($str, true, 64, JSON_THROW_ON_ERROR);
    if (!is_array($data) || !isset($data['services']) || !is_array($data['services'])) throw new RuntimeException('Каталог повреждён.');
    return $data;
}
function rp_content(?array $c): array {
    $path = $c ? $c['data_dir'] . '/content.json' : '';
    return rp_json_read($path && is_file($path) ? $path : RP_ROOT . '/content.json');
}
function rp_revision(array $data): string {
    return hash('sha256', json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR));
}
function rp_text(mixed $v, int $max = 4000, bool $required = false): string {
    if (!is_string($v) || strlen($v) > $max * 4 || !preg_match('//u', $v) || preg_match_all('/./us', $v) > $max) throw new InvalidArgumentException('Некорректный текст.');
    $v = trim($v);
    if ($required && $v === '') throw new InvalidArgumentException('Заполните обязательные поля.');
    return $v;
}
function rp_price(mixed $v, bool $required = false): ?float {
    if ($v === null || $v === '') {
        if ($required) throw new InvalidArgumentException('Укажите цену дополнительной опции.');
        return null;
    }
    if (!is_numeric($v) || !is_finite((float)$v) || (float)$v < 0 || (float)$v > 100000000) throw new InvalidArgumentException('Цена должна быть от 0 до 100 000 000.');
    return round((float)$v, 2);
}
function rp_path(string $image): string {
    // Relative local asset only: prevent schemes, traversal, query strings, and PHP/SVG uploads.
    if (!preg_match('~^[A-Za-z0-9_-]+(?:/[A-Za-z0-9_-]+)*/[A-Za-z0-9_.-]+\.(?:webp|png|jpe?g)$|^[A-Za-z0-9_-][A-Za-z0-9_.-]*\.(?:webp|png|jpe?g)$~iD', $image)) throw new InvalidArgumentException('Фото: укажите путь к существующему JPG, PNG или WebP.');
    $full = realpath(RP_ROOT . '/' . $image);
    $root = realpath(RP_ROOT);
    if (!$full || !is_file($full) || !$root || !str_starts_with($full, $root . DIRECTORY_SEPARATOR)) throw new InvalidArgumentException('Указанное фото не найдено.');
    return $image;
}
function rp_key(string $key): bool { return (bool)preg_match('/^[a-zA-Z0-9_.-]{1,120}$/D', $key); }
function rp_text_map(mixed $a, array $original, bool $contacts = false): array {
    if (!is_array($a) || count($a) !== count($original)) throw new InvalidArgumentException('Набор полей изменился. Обновите страницу.');
    $result = [];
    foreach ($original as $k => $v) {
        if (!is_string($k) || !rp_key($k) || !array_key_exists($k, $a) || !is_string($v)) throw new InvalidArgumentException('Неизвестный параметр.');
        $str = rp_text($a[$k], 5000);
        if ($contacts && preg_match('/(?:url|href|link)$/i', $k) && $str !== '' && !preg_match('~^(https://[a-z0-9.-]+(?::\d+)?(?:/[^<>"\s]*)?|tel:\+?[0-9-]+|mailto:[^\s<>"?]+@[^\s<>"?]+)$~iD', $str)) throw new InvalidArgumentException('Ссылка должна начинаться с https://, tel: или mailto:.');
        $result[$k] = $str;
    }
    return $result;
}
function rp_build_data(array $post, array $original): array {
    $input = $post['services'] ?? null;
    if (!is_array($input) || count($input) !== count($original['services']) || count($input) > 250) throw new InvalidArgumentException('Список услуг изменился. Обновите страницу.');
    $result = $original;
    $services = [];
    foreach (array_values($original['services']) as $n => $old) {
        $row = $input[$n] ?? null;
        if (!is_array($row) || ($row['id'] ?? null) !== ($old['id'] ?? null)) throw new InvalidArgumentException('Неизвестная услуга.');
        $new = $old; // Preserve fields used by calculator and gallery.
        $new['title'] = rp_text($row['title'] ?? null, 200, true);
        $new['description'] = rp_text($row['description'] ?? null, 5000);
        $new['image'] = rp_path(rp_text($row['image'] ?? null, 250, true));
        $new['price'] = rp_price($row['price'] ?? null);
        $new['unit'] = rp_text($row['unit'] ?? null, 40, true);
        $new['available'] = ($row['available'] ?? '') === '1';
        $opts = [];
        if (isset($row['options']) && !is_array($row['options'])) throw new InvalidArgumentException('Некорректные опции.');
        foreach (($row['options'] ?? []) as $i => $option) {
            if (!is_array($option) || count($opts) >= 30) throw new InvalidArgumentException('Слишком много опций.');
            if (($option['name'] ?? '') === '' && ($option['price'] ?? '') === '') continue;
            $o = isset($old['options'][$i]) && is_array($old['options'][$i]) ? $old['options'][$i] : [];
            $o['name'] = rp_text($option['name'] ?? null, 160, true);
            $o['price'] = rp_price($option['price'] ?? null, true);
            $o['unit'] = rp_text($option['unit'] ?? null, 40, true);
            $opts[] = $o;
        }
        $new['options'] = $opts;
        $services[] = $new;
    }
    $result['services'] = $services;
    $result['texts'] = rp_text_map($post['texts'] ?? [], (array)($original['texts'] ?? []));
    $result['contacts'] = rp_text_map($post['contacts'] ?? [], (array)($original['contacts'] ?? []), true);
    return $result;
}
function rp_atomic(string $path, string $str): void {
    if (strlen($str) > RP_MAX_CONTENT) throw new RuntimeException('Файл слишком большой.');
    $tmp = tempnam(dirname($path), '.rp-');
    if ($tmp === false) throw new RuntimeException('Не удалось записать файл.');
    try {
        if (!chmod($tmp, 0600) || file_put_contents($tmp, $str, LOCK_EX) !== strlen($str) || !rename($tmp, $path)) throw new RuntimeException('Не удалось записать файл.');
    } finally { if (is_file($tmp)) unlink($tmp); }
}
function rp_save(array $c, array $post, string $rev): void {
    $path = $c['data_dir'] . '/content.json';
    $lock = fopen($c['data_dir'] . '/content.lock', 'c+');
    if (!$lock || !flock($lock, LOCK_EX)) throw new RuntimeException('Запись временно недоступна.');
    try {
        $old = rp_content($c);
        if (!hash_equals(rp_revision($old), $rev)) throw new InvalidArgumentException('Данные уже изменены в другой вкладке. Обновите страницу.');
        $new = rp_build_data($post, $old);
        $serialize = fn(array $a) => json_encode($a, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT | JSON_THROW_ON_ERROR) . "\n";
        rp_atomic($c['data_dir'] . '/content.previous.json', $serialize($old));
        rp_atomic($path, $serialize($new));
    } finally { flock($lock, LOCK_UN); fclose($lock); }
}
function rp_rate(array $c, string $action, int $perClient, int $global, int $window): bool {
    // No raw IP or order/contact stored. Rotating counters outside public root; prune expired windows.
    $path = $c['data_dir'] . '/rate.json';
    $h = fopen($path, 'c+');
    if (!$h || !flock($h, LOCK_EX)) return false;
    try {
        chmod($path, 0600);
        $raw = stream_get_contents($h, RP_MAX_CONTENT + 1);
        if ($raw === false || strlen($raw) > RP_MAX_CONTENT) return false;
        $records = $raw === '' ? [] : json_decode($raw, true, 8, JSON_THROW_ON_ERROR);
        if (!is_array($records)) return false;
        $now = time();
        foreach ($records as $k => $v) if (!is_array($v) || (int)($v['expires'] ?? 0) <= $now) unset($records[$k]);
        $ip = (string)($_SERVER['REMOTE_ADDR'] ?? 'unknown');
        $key = $action . '_' . hash_hmac('sha256', $ip, $c['rate_key']);
        $globalKey = $action . '_all';
        foreach ([$key=>$perClient, $globalKey=>$global] as $k=>$max) {
            $r = $records[$k] ?? ['expires'=>$now+$window,'count'=>0];
            if ((int)$r['count'] >= $max) return false;
            $r['count']++;
            $records[$k] = $r;
        }
        $out = json_encode($records, JSON_THROW_ON_ERROR);
        rewind($h);
        if (!ftruncate($h, 0) || fwrite($h, $out) !== strlen($out) || !fflush($h)) return false;
        return true;
    } catch (Throwable $e) { return false; }
    finally { flock($h, LOCK_UN); fclose($h); }
}
function rp_api_headers(): void {
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: no-referrer');
}
function rp_response(int $code, array $data): never {
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}
