<?php
declare(strict_types=1);
require __DIR__ . '/../api/bootstrap.php';
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
$c = rp_config();
function e(mixed $v): string {return htmlspecialchars((string)$v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');}
function layout_open(string $title): void { ?>
<!doctype html><html lang="ru"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title><?=e($title)?> — Реал Принт</title><style>
*{box-sizing:border-box}body{margin:0;background:#f2f0eb;color:#17201f;font:16px/1.5 Arial,sans-serif}.wrap{max-width:1100px;margin:auto;padding:20px}header{border-bottom:1px solid #d6d7ce}.head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.brand{font-size:23px;font-weight:900;text-decoration:none;color:#17201f}.brand i{font-style:normal;color:#f26943}h1{font-size:clamp(28px,5vw,46px);margin:10px 0}.hint{color:#4f5b58}.box,details{background:#fffefa;border:1px solid #d6d7ce;border-radius:12px;padding:20px;margin-top:15px;box-shadow:0 6px 25px #17201f08}details>summary{cursor:pointer;font-size:19px;font-weight:700;overflow-wrap:anywhere}label{display:block;font-weight:700;margin:10px 0}input,textarea{font:inherit;width:100%;padding:10px;border:1px solid #b8beb9;border-radius:6px;color:#17201f;background:#fff;max-width:100%}textarea{min-height:75px;resize:vertical}input[type=checkbox]{width:auto;margin-right:8px}input:focus,textarea:focus{outline:2px solid #4f7020;outline-offset:1px}.btn{display:inline-block;background:#17201f;color:white;font:700 15px Arial,sans-serif;padding:13px 20px;border:0;border-radius:6px;cursor:pointer;text-decoration:none}.primary{background:#c8f169;color:#17201f}.alert{background:#ffe5de;color:#8b2b16;padding:12px;border-radius:7px}.success{background:#dce7d1;padding:12px;border-radius:7px}.grid,.option{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.option{grid-template-columns:2fr 1fr 1fr;border-top:1px solid #d6d7ce;padding:4px 0}.service-head{display:flex;align-items:center;gap:12px}.thumb{width:85px;height:60px;object-fit:cover;border-radius:6px}.sticky{position:sticky;bottom:0;background:#f2f0ebed;padding:12px 0;border-top:1px solid #d6d7ce;z-index:5;display:flex;align-items:center;gap:12px;flex-wrap:wrap}.login{max-width:520px;margin:50px auto}.muted{font-size:13px;color:#66716e}.small{margin:0}@media(max-width:600px){.wrap{padding:14px}.grid,.option{grid-template-columns:1fr;gap:0}.box,details{padding:14px}.sticky .btn{width:100%}.thumb{width:60px;height:42px}}
</style></head><body><header><div class="wrap head"><a class="brand" href="../">РЕАЛ<i>•</i>ПРИНТ</a><a href="../">Вернуться на сайт</a></div></header><main class="wrap">
<?php }
function layout_close(): void {echo '</main></body></html>';}
if (!rp_admin_ready($c) || !rp_secure_transport($c)) {
    http_response_code(503); layout_open('Кабинет не подключён'); ?>
    <div class="box login"><h1>Кабинет ещё не подключён</h1><p>Для общего обновления сайта необходим PHP-хостинг, HTTPS и настройка защищённого доступа. Здесь не сохраняются изменения в браузере вместо публикации.</p><a class="btn" href="../">На сайт</a></div>
    <?php layout_close(); exit;
}
ini_set('session.use_strict_mode','1');
ini_set('session.use_only_cookies','1');
ini_set('session.use_trans_sid','0');
session_name('realprint_owner');
session_set_cookie_params(['lifetime'=>0,'path'=>'/','secure'=>rp_https(),'httponly'=>true,'samesite'=>'Strict']);
session_start();
if (isset($_SESSION['owner']) && (time() - (int)($_SESSION['last'] ?? 0) > 1800 || time() - (int)($_SESSION['started'] ?? 0) > 28800)) {
    $_SESSION = []; session_regenerate_id(true);
}
$_SESSION['csrf'] ??= bin2hex(random_bytes(32));
$authorized = isset($_SESSION['owner']);
if ($authorized) $_SESSION['last'] = time();
$error = '';
$success = '';
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    $token = $_POST['csrf'] ?? null;
    if (!is_string($token) || !hash_equals($_SESSION['csrf'], $token)) {
        http_response_code(403); $error = 'Срок действия формы истёк. Обновите страницу.';
    } elseif (($_POST['action'] ?? '') === 'login' && !$authorized) {
        $password = $_POST['password'] ?? '';
        if (!rp_rate($c, 'login', 8, 80, 900)) {
            http_response_code(429); $error = 'Слишком много попыток. Попробуйте через 15 минут.';
        } elseif (!is_string($password) || strlen($password) > 1024 || !password_verify($password, $c['password_hash'])) {
            $error = 'Неверный пароль.';
        } else {
            session_regenerate_id(true); $_SESSION=['owner'=>true,'started'=>time(),'last'=>time(),'csrf'=>bin2hex(random_bytes(32))];
            header('Location: index.php',true,303); exit;
        }
    } elseif ($authorized && ($_POST['action'] ?? '') === 'logout') {
        $_SESSION = [];
        setcookie(session_name(), '', ['expires'=>time()-3600,'path'=>'/','secure'=>rp_https(),'httponly'=>true,'samesite'=>'Strict']);
        session_destroy(); header('Location: index.php',true,303); exit;
    } elseif ($authorized && ($_POST['action'] ?? '') === 'save') {
        try {
            if (!is_string($_POST['revision'] ?? null)) throw new InvalidArgumentException('Обновите страницу.');
            rp_save($c, $_POST, $_POST['revision']);
            $_SESSION['flash'] = 'Изменения опубликованы. Общий каталог обновлён на сервере.';
            header('Location: index.php',true,303); exit;
        } catch (InvalidArgumentException $x) {$error = $x->getMessage();}
        catch (Throwable $x) {$error = 'Сохранение не удалось. Опубликованные данные не изменены.';}
    } else {http_response_code(403);$error='Операция недоступна.';}
}
if (isset($_SESSION['flash'])) {$success=(string)$_SESSION['flash'];unset($_SESSION['flash']);}
layout_open('Кабинет владельца');
if (!$authorized) { ?>
<div class="box login"><h1>Кабинет владельца</h1><p class="hint">Вход для редактирования общего каталога и сайта.</p><?php if ($error) echo '<p class="alert" role="alert">'.e($error).'</p>'; ?>
<form method="post"><input type="hidden" name="csrf" value="<?=e($_SESSION['csrf'])?>"><input type="hidden" name="action" value="login"><label>Пароль<input type="password" name="password" autocomplete="current-password" maxlength="1024" required></label><button class="btn primary">Войти</button></form></div>
<?php layout_close();exit; }
try { $data=rp_content($c); $rev=rp_revision($data); } catch (Throwable $x) {http_response_code(503);echo '<div class="alert">Каталог недоступен. Проверьте content.json.</div>';layout_close();exit;}
$labels = array_merge(['heroTitle'=>'Заголовок баннера','heroSubtitle'=>'Описание баннера','heroNote'=>'Примечание на баннере','phone'=>'Телефон','email'=>'E-mail','address'=>'Адрес','hours'=>'График работы','vkUrl'=>'Ссылка ВКонтакте','mapUrl'=>'Ссылка на карту','phoneDisplay'=>'Телефон (на сайте)','phoneHref'=>'Телефон (ссылка для звонка)','vkMessageUrl'=>'Ссылка на диалог ВК'], (array)($data['textLabels']??[]));
?>
<div class="head"><div><h1>Редактор сайта</h1><p class="hint small">Сохранение обновляет контент для всех посетителей. Пустая цена означает «по запросу».</p></div><form method="post"><input type="hidden" name="csrf" value="<?=e($_SESSION['csrf'])?>"><input type="hidden" name="action" value="logout"><button class="btn">Выйти</button></form></div>
<p class="muted">Автоматические VK-уведомления: <?=rp_orders_ready($c)?'настроены; получение должен подтвердить менеджер':'отключены'?>.</p>
<?php if($error) echo '<p class="alert" role="alert">'.e($error).'</p>';if($success) echo '<p class="success" role="status">'.e($success).'</p>';?>
<form method="post" autocomplete="off">
<input type="hidden" name="csrf" value="<?=e($_SESSION['csrf'])?>"><input type="hidden" name="action" value="save"><input type="hidden" name="revision" value="<?=e($rev)?>">
<section class="box"><h2>Тексты и контакты</h2><p class="muted">Все поля берутся из общей схемы content.json. Разметка HTML не нужна.</p>
<?php foreach(['texts'=>'Тексты','contacts'=>'Контакты'] as $group=>$heading):?><details open><summary><?=e($heading)?></summary>
<?php foreach((array)($data[$group]??[]) as $key=>$v):if(!is_string($v))continue;?><label><?=e($labels[$key]??$key)?><textarea name="<?=e($group)?>[<?=e($key)?>]" rows="2" maxlength="5000"><?=e($v)?></textarea></label><?php endforeach;?></details><?php endforeach;?></section>
<section class="box"><h2>Услуги и цены (<?=count($data['services'])?>)</h2><p class="muted">Фото выбирается из имеющихся файлов сайта по относительному пути. Существующие фото остаются пока вы не изменили путь. Цены не публикуются, если поле пустое.</p>
<?php
$assets=[];
foreach(['covers','gallery','uploads'] as $dir)foreach(glob(RP_ROOT.'/'.$dir.'/*.{webp,png,jpg,jpeg}',GLOB_BRACE)?:[] as $asset)$assets[]=$dir.'/'.basename($asset);
foreach(glob(RP_ROOT.'/*.{webp,png,jpg,jpeg}',GLOB_BRACE)?:[] as $asset)$assets[]=basename($asset);
sort($assets);
?>
<datalist id="image-paths"><?php foreach($assets as $asset):?><option value="<?=e($asset)?>"><?php endforeach;?></datalist>
<?php foreach(array_values($data['services']) as $n=>$s):$prefix='services['.$n.']'; ?>
<details><summary><?=e($s['title'])?> — <?=isset($s['price'])?e($s['price']).' ₽':'по запросу'?></summary>
<div class="service-head"><img class="thumb" src="../<?=e($s['image'])?>" alt=""><span><?=e($s['id'])?></span></div>
<input type="hidden" name="<?=$prefix?>[id]" value="<?=e($s['id'])?>">
<label>Название услуги<input required maxlength="200" name="<?=$prefix?>[title]" value="<?=e($s['title'])?>"></label>
<label>Описание<textarea maxlength="5000" name="<?=$prefix?>[description]"><?=e($s['description']??'')?></textarea></label>
<div class="grid"><label>Цена (₽)<input type="number" min="0" max="100000000" step="0.01" name="<?=$prefix?>[price]" value="<?=e($s['price']??'')?>"></label><label>Единица<input required maxlength="40" name="<?=$prefix?>[unit]" value="<?=e($s['unit']??'шт.')?>"></label></div>
<label>Фото (путь к файлу)<input required maxlength="250" list="image-paths" name="<?=$prefix?>[image]" value="<?=e($s['image'])?>"></label>
<label><input type="checkbox" name="<?=$prefix?>[available]" value="1" <?=($s['available']??true)?'checked':''?>>Доступна для заказа</label>
<details><summary>Дополнительные опции калькулятора</summary><p class="muted">Заполните название, стоимость и единицу опции. Чтобы удалить опцию, очистите название и стоимость.</p>
<?php $opts=$s['options']??[]; $count=min(30,count($opts)+4);for($i=0;$i<$count;$i++):$o=$opts[$i]??[];$op=$prefix.'[options]['.$i.']';?>
<div class="option"><label>Название<input maxlength="160" name="<?=$op?>[name]" value="<?=e($o['name']??'')?>"></label><label>Цена (₽)<input type="number" min="0" max="100000000" step=".01" name="<?=$op?>[price]" value="<?=e($o['price']??'')?>"></label><label>Единица<input maxlength="40" name="<?=$op?>[unit]" value="<?=e($o['unit']??'за заказ')?>"></label></div>
<?php endfor;?></details></details>
<?php endforeach;?></section>
<div class="sticky"><button class="btn primary" type="submit">Сохранить и опубликовать на сайте</button><span class="muted">Обновление для всех посетителей · предыдущая версия сохраняется на сервере</span></div>
</form>
<?php layout_close(); ?>
