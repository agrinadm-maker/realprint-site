<?php
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';
rp_api_headers();
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    rp_response(405, ['ok'=>false,'error'=>'Метод не поддерживается.']);
}
$c = rp_config();
if (!rp_orders_ready($c)) rp_response(503, ['ok'=>false,'error'=>'Автоматическая отправка пока не подключена. Скопируйте заказ и отправьте его в ВК вручную.']);
$origin = (string)($_SERVER['HTTP_ORIGIN'] ?? '');
if (!is_string($c['public_origin'] ?? null) || !hash_equals($c['public_origin'], $origin)
    || !str_starts_with(strtolower((string)($_SERVER['CONTENT_TYPE'] ?? '')), 'application/json')) {
    rp_response(403, ['ok'=>false,'error'=>'Запрос отклонён.']);
}
if (!rp_rate($c, 'order', 5, 50, 900)) rp_response(429, ['ok'=>false,'error'=>'Слишком много запросов. Попробуйте позже или отправьте заказ вручную.']);
try {
    $raw = file_get_contents('php://input', false, null, 0, 16385);
    if ($raw === false || strlen($raw) > 16384) throw new InvalidArgumentException('Заказ слишком большой.');
    $p = json_decode($raw, true, 16, JSON_THROW_ON_ERROR);
    if (!is_array($p) || ($p['consent'] ?? null) !== true) throw new InvalidArgumentException('Подтвердите согласие на обработку персональных данных.');
    $id = rp_text($p['serviceId'] ?? null, 100, true);
    $qty = $p['quantity'] ?? null;
    if (!is_numeric($qty) || !is_finite((float)$qty) || (float)$qty <= 0 || (float)$qty > 1000000) throw new InvalidArgumentException('Укажите допустимое количество или площадь.');
    $qty = (float)$qty;
    $details = rp_text($p['details'] ?? '', 2200);
    $contact = rp_text($p['contact'] ?? '', 100, true);
    if (preg_match('/[\x00-\x1f\x7f]/', $contact)) throw new InvalidArgumentException('Укажите контакт без переноса строки.');
    $service = null;
    foreach (rp_content($c)['services'] as $s) if (($s['id'] ?? null) === $id && ($s['available'] ?? true) === true) { $service = $s; break; }
    if (!$service) throw new InvalidArgumentException('Услуга недоступна. Обновите страницу.');
    $unit = rp_text((string)$service['unit'], 40, true);
    // Area can be fractional; quantities of individual products must be whole.
    $areaUnit = preg_match('/м[²2]|кв\.?\s*м/ui', $unit) === 1;
    if (!$areaUnit && $qty !== floor($qty)) throw new InvalidArgumentException('Укажите целое число изделий.');
    $price = rp_price($service['price'] ?? null);
    $format = fn(float $n, int $d=2) => rtrim(rtrim(number_format($n,$d,',',' '),'0'),',');
    $message = "Заявка на сайте Реал Принт\nУслуга: " . $service['title']
        . "\nКоличество: " . ($areaUnit ? $format($qty, 6) : number_format($qty, 0, ',', ' ')) . ' ' . $unit
        . "\nБазовая стоимость: " . ($price === null ? 'по запросу' : number_format($price * (preg_match('/^(?:за\s*)?(?:заказ|работу|макет|тираж|job|order|flat|fixed|once)$/ui', $unit) === 1 ? 1 : $qty), 2, ',', ' ') . ' руб. (предварительно, без неучтённых опций)')
        . "\nКонтакт: " . $contact . "\nДетали клиента: " . $details
        . "\nСогласие на обработку данных: подтверждено " . gmdate('c');
    // Credentials never returned to the browser. The destination is exclusively a
    // configured positive user/chat peer_id permitted to receive community messages.
    $req = curl_init('https://api.vk.com/method/messages.send');
    $data = ['access_token'=>$c['vk_token'],'v'=>(string)($c['vk_api_version'] ?? '5.199'),
        'peer_id'=>(string)$c['vk_manager_peer_id'],'random_id'=>(string)random_int(1,2147483647),
        'message'=>$message,'dont_parse_links'=>'1','disable_mentions'=>'1'];
    curl_setopt_array($req, [CURLOPT_POST=>true,CURLOPT_POSTFIELDS=>http_build_query($data,'','&',PHP_QUERY_RFC3986),
        CURLOPT_RETURNTRANSFER=>true,CURLOPT_CONNECTTIMEOUT=>4,CURLOPT_TIMEOUT=>10,CURLOPT_FOLLOWLOCATION=>false,
        CURLOPT_SSL_VERIFYPEER=>true,CURLOPT_SSL_VERIFYHOST=>2,CURLOPT_PROTOCOLS=>CURLPROTO_HTTPS]);
    $result = curl_exec($req);
    $status = curl_getinfo($req, CURLINFO_RESPONSE_CODE);
    curl_close($req);
    if (!is_string($result) || $status !== 200) rp_response(502, ['ok'=>false,'error'=>'ВК не подтвердил отправку. Уточните получение у менеджера.']);
    $json = json_decode($result, true);
    if (!is_array($json) || !is_int($json['response'] ?? null) || $json['response'] <= 0) {
        rp_response(502, ['ok'=>false,'error'=>'ВК не подтвердил получение заказа. Можно обратиться к менеджеру вручную.']);
    }
    rp_response(200, ['ok'=>true]);
} catch (InvalidArgumentException|JsonException $e) {
    rp_response(422, ['ok'=>false,'error'=>$e instanceof InvalidArgumentException ? $e->getMessage() : 'Некорректный запрос.']);
} catch (Throwable $e) {
    rp_response(503, ['ok'=>false,'error'=>'Отправка временно недоступна.']);
}
