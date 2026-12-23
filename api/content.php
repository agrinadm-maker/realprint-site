<?php
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';
rp_api_headers();
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
    header('Allow: GET');
    rp_response(405, ['ok'=>false,'error'=>'Метод не поддерживается.']);
}
try {
    $config = rp_config();
    $data = rp_content($config);
    // This flag is server-derived, not editable from browser.
    $data['config'] = is_array($data['config'] ?? null) ? $data['config'] : [];
    $data['config']['adminEnabled'] = rp_admin_ready($config) && rp_secure_transport($config);
    $data['config']['vkOrdersEnabled'] = rp_orders_ready($config);
    $data['config']['vkOrderEnabled'] = $data['config']['vkOrdersEnabled'];
    $data['config']['vkOrderEndpoint'] = 'api/order.php';
    rp_response(200, $data);
} catch (Throwable $e) {
    rp_response(503, ['ok'=>false,'error'=>'Каталог временно недоступен.']);
}
