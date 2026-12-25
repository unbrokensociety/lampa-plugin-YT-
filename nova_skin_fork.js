(function () {
  'use strict';

  if (window.nova_skin_lumio) return;
  window.nova_skin_lumio = true;

  var ENABLED_KEY = 'nova_lumio_enabled';
  var JUMP_FROM = 20;
  var SEEN_PERCENT = 90;
  var LOGO_DARK = 0.4;
  var LOGO_DARK_SHARE = 0.45;
  var LOGO_VISIBLE = 0.55;
  var LOGO_BRIGHT_SHARE = 0.12;
  var LOGO_TONE_KEY = 'nova_lumio_logo_tone2';
  var LOGO_MEM = {};
  var LOGO_CACHE_KEY = 'nova_lumio_logo_cache2';
  var LOGO_RETRY = 6 * 60 * 60 * 1000;
  var LEAVE_GRACE = 2500;
  var LOGO_WARM = {};
  var LOGO_BLIND = {};

  var aside = false;

  var SIBLING_COMPONENTS = ['lampacskaz', 'onlyskaz', 'skazonline'];
  var SIBLING_MARKUP = '.nova__rows,.nova__list,.nova-hero,.nova-card,.z01,.z01__rows,.z01__list,.z01-hero,.z01-card';

  function siblingComponent(current) {
    var name = '';
    try {
      name = String((current && current.component) || '');
    } catch (e) {
      name = '';
    }
    if (!name) return false;
    if (SIBLING_COMPONENTS.indexOf(name) !== -1) return true;
    if (name === 'nova_online') return true;
    return /skaz/i.test(name);
  }

  function siblingModern(current) {
    if (!siblingComponent(current)) return false;

    var name = '';
    try {
      name = String((current && current.component) || '');
    } catch (e) {
      name = '';
    }

    if (name === 'nova_online') return get('nova_ui_mode', 'modern') !== 'classic';
    return get('z01_ui_mode', 'modern') !== 'classic';
  }

  function stepAside() {
    if (aside) return;
    aside = true;
    try {
      if (ui.root) ui.root.remove();
      if (root) {
        root.removeClass('nova-lumio-scope nova-lumio-chips');
        root.find('.nova-lumio-hidden').removeClass('nova-lumio-hidden');
      }
    } catch (e) {}
    switchDone();
    lockRelease();
    ui = {};
    root = null;
    host = null;
  }

  var filters = [];
  var scrolls = [];

  function get(key, def) {
    try { return Lampa.Storage.get(key, def); } catch (e) { return def; }
  }

  function cached(key, size, def) {
    var out;
    try { out = Lampa.Storage.cache(key, size, def); } catch (e) { out = null; }
    if (!out || typeof out !== 'object') {
      out = def;
      try { Lampa.Storage.set(key, def); } catch (e) {}
    }
    return out;
  }

  function save(key, value) {
    try { Lampa.Storage.set(key, value); } catch (e) {}
  }

  function enabled() { return get(ENABLED_KEY, true) !== false; }
  function heroEnabled() { return get('nova_lumio_hero', true) !== false; }
  function artEnabled() { return get('nova_lumio_hero_art', true) !== false; }
  function viewMode() { return get('nova_lumio_view', 'list'); }
  function preferredQuality() { return get('nova_lumio_quality', 'auto'); }

  function focusRing() { return get('nova_lumio_focus_style', 'ring') !== 'fill'; }

  function fullScreen() { return get('nova_lumio_fullscreen', true) === true; }

  function applyFullScreen() {
    try {
      var body = $('body');
      if (fullScreen()) body.addClass('nova-lumio-full');
      else body.removeClass('nova-lumio-full');
    } catch (e) {}
  }

  function edgeFade() { return get('nova_lumio_fade', false) === true; }

  function applyEdgeFade() {
    try {
      var body = $('body');
      if (edgeFade()) body.addClass('nova-lumio-fade');
      else body.removeClass('nova-lumio-fade');
    } catch (e) {}
  }

  function applyFocusStyle() {
    try {
      var body = $('body');
      if (focusRing()) body.addClass('nova-lumio-focus-ring');
      else body.removeClass('nova-lumio-focus-ring');
    } catch (e) {}
  }

  function scopeMode() {
    return 'lumio';
  }
  function compactMobileEnabled() { return get('nova_lumio_compact_mobile', true) !== false; }
  function unwatchedChipEnabled() { return get('nova_lumio_unwatched_chip', true) !== false; }
  var ui_unwatched_only = false;

  function liteMode() {
    var mode = String(get('nova_lumio_lite', 'auto') || 'auto');
    if (mode === 'on') return true;
    if (mode === 'off') return false;
    try { return Boolean(Lampa.Storage.field('light_version')); } catch (e) { return false; }
  }

  function applyLiteMode() {
    try {
      if (liteMode()) $('body').addClass('nova-lumio-lite');
      else $('body').removeClass('nova-lumio-lite');
    } catch (e) {}
  }

  function applyCompactMobile() {
    try {
      if (compactMobileEnabled()) $('body').addClass('nova-lumio-compact');
      else $('body').removeClass('nova-lumio-compact');
    } catch (e) {}
  }

  function isLumioActivity(current, box) {
    var compName = '';
    try { compName = String((current && current.component) || ''); } catch (e) {}
    if (compName === 'nexusonline') return true;
    if (box && box.length) {
      if (box.find('.lumio-prestige,.lumio-empty,.nexus-loader').length) return true;
    }
    return false;
  }

  function cardSelector() {
    return '.lumio-prestige';
  }

  function extractBgUrl(node) {
    if (!node || !node.length) return '';
    var styleAttr = '';
    try { styleAttr = node.attr('style') || ''; } catch (e) { styleAttr = ''; }
    if (!styleAttr) {
      try { styleAttr = node.css('background-image') || ''; } catch (e) { styleAttr = ''; }
    }
    if (!styleAttr) return '';
    var idx = styleAttr.indexOf('url(');
    if (idx === -1) return '';
    var rest = styleAttr.slice(idx + 4);
    var end = rest.indexOf(')');
    if (end === -1) return '';
    var raw = rest.slice(0, end).trim();
    if ((raw.charAt(0) === '"' && raw.charAt(raw.length - 1) === '"') ||
        (raw.charAt(0) === "'" && raw.charAt(raw.length - 1) === "'")) {
      raw = raw.slice(1, -1);
    }
    return raw && raw !== 'none' ? raw : '';
  }

  var OWN = {
    nova_lumio_watch: { ru: 'Смотреть', uk: 'Дивитися', en: 'Watch' },
    nova_lumio_continue: { ru: 'Продолжить', uk: 'Продовжити', en: 'Continue' },
    nova_lumio_from_start: { ru: 'Смотреть с начала', uk: 'Дивитися з початку', en: 'Watch from start' },
    nova_lumio_next_episode: { ru: 'Следующая', uk: 'Наступна', en: 'Next' },
    nova_lumio_first_new: { ru: 'Первая непросмотренная', uk: 'Перша непроглянута', en: 'First unwatched' },
    nova_lumio_source: { ru: 'Источник', uk: 'Джерело', en: 'Source' },
    nova_lumio_season: { ru: 'Сезон', uk: 'Сезон', en: 'Season' },
    nova_lumio_voice: { ru: 'Перевод', uk: 'Переклад', en: 'Audio' },
    nova_lumio_jump: { ru: 'Серии', uk: 'Серії', en: 'Episodes' },
    nova_lumio_jump_pick: { ru: 'Выбрать серию', uk: 'Вибрати серію', en: 'Pick an episode' },
    nova_lumio_files: { ru: 'Файлы', uk: 'Файли', en: 'Files' },
    nova_lumio_playlist: { ru: 'Плейлист', uk: 'Плейлист', en: 'Playlist' },
    nova_lumio_files_pick: { ru: 'Выбрать файл', uk: 'Вибрати файл', en: 'Pick a file' },
    nova_lumio_view_list: { ru: 'Список', uk: 'Список', en: 'List' },
    nova_lumio_view_grid: { ru: 'Плитка', uk: 'Плитка', en: 'Grid' },
    nova_lumio_clarify: { ru: 'Уточнить поиск', uk: 'Уточнити пошук', en: 'Refine search' },
    nova_lumio_season_progress: { ru: 'Просмотрено {seen} из {total}', uk: 'Переглянуто {seen} з {total}', en: 'Watched {seen} of {total}' },
    nova_lumio_season_left: { ru: 'осталось {left}', uk: 'залишилось {left}', en: '{left} left' },
    nova_lumio_season_planned: { ru: 'всего в сезоне {planned}', uk: 'усього в сезоні {planned}', en: '{planned} in the season' },
    nova_lumio_left: { ru: 'осталось', uk: 'залишилось', en: 'left' },
    nova_lumio_loading_title: { ru: 'Ищем, где посмотреть', uk: 'Шукаємо, де подивитися', en: 'Looking for a source' },
    nova_lumio_loading_start: { ru: 'Опрашиваем источники', uk: 'Опитуємо джерела', en: 'Checking sources' },
    nova_lumio_sec: { ru: ' с', uk: ' с', en: ' s' },
    nova_lumio_episode: { ru: 'Серия', uk: 'Серія', en: 'Episode' },
    nova_lumio_action: { ru: 'Действие', uk: 'Дія', en: 'Action' },
    nova_lumio_unknown: { ru: 'Неизвестно', uk: 'Невідомо', en: 'Unknown' },
    nova_lumio_voice_dub: { ru: 'Дубляж', uk: 'Дубляж', en: 'Dubbed' },
    nova_lumio_voice_mvo: { ru: 'Многоголосый', uk: 'Багатоголосий', en: 'Multi-voice' },
    nova_lumio_voice_dvo: { ru: 'Двухголосый', uk: 'Двоголосий', en: 'Two-voice' },
    nova_lumio_voice_avo: { ru: 'Авторский', uk: 'Авторський', en: 'Single-voice' },
    nova_lumio_voice_orig: { ru: 'Оригинал', uk: 'Оригінал', en: 'Original' },
    nova_lumio_voice_sub: { ru: 'Субтитры', uk: 'Субтитри', en: 'Subtitles' },
    nova_lumio_try_source: { ru: 'Попробовать {name}', uk: 'Спробувати {name}', en: 'Try {name}' },
    nova_lumio_all_sources: { ru: 'Все источники', uk: 'Всі джерела', en: 'All sources' },
    nova_lumio_retry: { ru: 'Повторить', uk: 'Повторити', en: 'Retry' },
    nova_lumio_auto_next: { ru: 'Через {sec} сек переключимся на «{name}»', uk: 'Через {sec} с перейдемо на «{name}»', en: 'Switching to "{name}" in {sec}s' },
    nova_lumio_dead_all: { ru: 'Ни один источник ничего не нашёл', uk: 'Жодне джерело нічого не знайшло', en: 'No source found anything' },
    nova_lumio_set_enable: { ru: 'Включить Nova Skin (Lumio)', uk: 'Увімкнути Nova Skin (Lumio)', en: 'Enable Nova Skin (Lumio)' },
    nova_lumio_set_enable_descr: { ru: 'Современный интерфейс Nova Skin только для плагина Lumio', uk: 'Сучасний інтерфейс Nova Skin тільки для плагіна Lumio', en: 'Modern Nova Skin interface dedicated to the Lumio plugin' },
    nova_lumio_set_hero: { ru: 'Шапка с кнопкой', uk: 'Шапка з кнопкою', en: 'Header with button' },
    nova_lumio_set_hero_descr: { ru: 'Кадр, прогресс и кнопка продолжения сверху', uk: 'Кадр, прогрес і кнопка продовження вгорі', en: 'Backdrop, progress and continue button on top' },
    nova_lumio_set_hero_art: { ru: 'Кадр в шапке', uk: 'Кадр у шапці', en: 'Backdrop in header' },
    nova_lumio_set_hero_art_descr: { ru: 'Выключите для компактной шапки без картинки', uk: 'Вимкніть для компактної шапки без картинки', en: 'Turn off for a compact header without artwork' },
    nova_lumio_set_logo: { ru: 'Логотип вместо названия', uk: 'Логотип замість назви', en: 'Logo instead of title' },
    nova_lumio_set_art_size: { ru: 'Качество кадра', uk: 'Якість кадру', en: 'Backdrop quality' },
    nova_lumio_set_art_size_descr: { ru: 'Разрешение картинки в шапке. Выше — резче, но тяжелее', uk: 'Роздільна здатність картинки в шапці. Вище — різкіше, але важче', en: 'Header artwork resolution. Higher is sharper but heavier' },
    nova_lumio_art_auto: { ru: 'Авто (по экрану)', uk: 'Авто (за екраном)', en: 'Auto (by screen)' },
    nova_lumio_art_780: { ru: 'Обычное — 780px', uk: 'Звичайна — 780px', en: 'Normal — 780px' },
    nova_lumio_art_1280: { ru: 'Высокое — 1280px', uk: 'Висока — 1280px', en: 'High — 1280px' },
    nova_lumio_art_orig: { ru: 'Максимальное (тяжёлое)', uk: 'Максимальна (важка)', en: 'Maximum (heavy)' },
    nova_lumio_set_logo_descr: { ru: 'Показывать логотип фильма в шапке, если он есть', uk: 'Показувати логотип фільму в шапці, якщо він є', en: 'Show the movie logo in the header when available' },
    nova_lumio_set_full: { ru: 'Во всю ширину экрана', uk: 'На всю ширину екрана', en: 'Full width' },
    nova_lumio_set_full_descr: { ru: 'Скрыть маленький постер и описание слева', uk: 'Сховати маленький постер і опис ліворуч', en: 'Hide the small poster and overview on the left' },
    nova_lumio_set_fade: { ru: 'Размытые края постера', uk: 'Розмиті краї постера', en: 'Faded poster edges' },
    nova_lumio_set_fade_descr: { ru: 'Растворять постер вверху по краям со всех сторон', uk: 'Розчиняти постер угорі по краях з усіх боків', en: 'Fade the header artwork out on every side' },
    nova_lumio_set_probe: { ru: 'Проверять источники в фоне', uk: 'Перевіряти джерела у фоні', en: 'Check sources in background' },
    nova_lumio_set_probe_descr: { ru: 'Отмечать рабочие точкой и показывать их качество', uk: 'Позначати робочі точкою та показувати їхню якість', en: 'Mark working ones with a dot and show their quality' },
    nova_lumio_set_probe_ext: { ru: 'Источники проверяет сам онлайн-плагин, повторный обход не нужен', uk: 'Джерела перевіряє сам онлайн-плагін, повторний обхід не потрібен', en: 'The online plugin checks sources itself, no second pass needed' },
    nova_lumio_set_switch: { ru: 'Автопереход по источникам', uk: 'Автоперехід по джерелах', en: 'Auto switch source' },
    nova_lumio_set_switch_descr: { ru: 'Если ничего не найдено, пробовать следующий рабочий источник', uk: 'Якщо нічого не знайдено, пробувати наступне робоче джерело', en: 'Try the next working source when nothing is found' },
    nova_lumio_set_view: { ru: 'Вид списка', uk: 'Вигляд списку', en: 'List layout' },
    nova_lumio_set_view_descr: { ru: 'Список или плитка (4 в ряд)', uk: 'Список або плитка (4 в ряд)', en: 'List or grid (4 per row)' },
    nova_lumio_set_quality: { ru: 'Качество по умолчанию', uk: 'Якість за замовчуванням', en: 'Default quality' },
    nova_lumio_set_quality_descr: { ru: 'Предпочтительное качество воспроизведения в Lumio', uk: 'Бажана якість відтворення в Lumio', en: 'Preferred playback quality in Lumio' },
    nova_lumio_set_quality_auto: { ru: 'Авто', uk: 'Авто', en: 'Auto' },
    nova_lumio_set_focus: { ru: 'Выделение', uk: 'Виділення', en: 'Highlight style' },
    nova_lumio_set_focus_descr: { ru: 'Чем подсвечивать выбранную кнопку, серию или озвучку', uk: 'Чим підсвічувати вибрану кнопку, серію або озвучення', en: 'How the focused button, episode or voice is highlighted' },
    nova_lumio_set_focus_ring: { ru: 'Ободок', uk: 'Обідок', en: 'Outline' },
    nova_lumio_set_focus_fill: { ru: 'Белая заливка', uk: 'Біла заливка', en: 'White fill' },
    nova_lumio_copied: { ru: 'Скопировано', uk: 'Скопійовано', en: 'Copied' },
    nova_lumio_video_sep: { ru: 'Видео', uk: 'Відео', en: 'Video' },
    nova_lumio_more_sep: { ru: 'Еще', uk: 'Ще', en: 'More' },
    nova_lumio_mark: { ru: 'Пометить', uk: 'Позначити', en: 'Mark watched' },
    nova_lumio_unmark: { ru: 'Снять отметку', uk: 'Зняти позначку', en: 'Unmark' },
    nova_lumio_reset_time: { ru: 'Сбросить тайм-код', uk: 'Скинути тайм-код', en: 'Reset timecode' },
    nova_lumio_copy_link: { ru: 'Копировать ссылку на видео', uk: 'Копіювати посилання на відео', en: 'Copy video link' },
    nova_lumio_clear_marks: { ru: 'Очистить все метки', uk: 'Очистити всі мітки', en: 'Clear all marks' },
    nova_lumio_clear_times: { ru: 'Очистить все тайм-коды', uk: 'Очистити всі тайм-коди', en: 'Clear all timecodes' },
    nova_lumio_voice_sub_action: { ru: 'Подписаться на перевод', uk: 'Підписатися на переклад', en: 'Subscribe to translation' },
    nova_lumio_voice_sub_ok: { ru: 'Вы успешно подписались', uk: 'Ви успішно підписалися', en: 'Subscribed successfully' },
    nova_lumio_voice_sub_err: { ru: 'Возникла ошибка', uk: 'Виникла помилка', en: 'An error occurred' },
    nova_lumio_open_folder: { ru: 'Открыть', uk: 'Відкрити', en: 'Open' },
    nova_lumio_mark_upto: { ru: 'Отметить до этой серии', uk: 'Позначити до цієї серії', en: 'Mark up to this episode' },
    nova_lumio_unwatched_chip: { ru: 'Непросмотренные', uk: 'Непереглянуті', en: 'Unwatched' },
    nova_lumio_set_unwatched: { ru: 'Фильтр непросмотренных', uk: 'Фільтр непереглянутих', en: 'Unwatched filter' },
    nova_lumio_set_unwatched_descr: { ru: 'Показывать в сериале кнопку скрытия просмотренных серий', uk: 'Показувати в серіалі кнопку приховування переглянутих серій', en: 'Show a chip in series to hide watched episodes' },
    nova_lumio_set_lite: { ru: 'Режим производительности', uk: 'Режим продуктивності', en: 'Performance mode' },
    nova_lumio_set_lite_descr: { ru: 'Лёгкий режим убирает тени, анимации и тяжёлый рендер на Smart TV', uk: 'Легкий режим прибирає тіні, анімації та важкий рендер на Smart TV', en: 'Lite mode disables shadows, animations and heavy effects on Smart TV' },
    nova_lumio_lite_auto: { ru: 'Авто (по настройке Lampa)', uk: 'Авто (за налаштуванням Lampa)', en: 'Auto (follows Lampa)' },
    nova_lumio_lite_on: { ru: 'Лёгкий (Smart TV)', uk: 'Легкий (Smart TV)', en: 'Lite (Smart TV)' },
    nova_lumio_lite_off: { ru: 'Полный (ПК / мощные ТВ)', uk: 'Повний (ПК / потужні ТВ)', en: 'Full (PC / fast devices)' },
    nova_lumio_set_mobile: { ru: 'Оптимизация для телефона', uk: 'Оптимізація для телефону', en: 'Mobile touch optimization' },
    nova_lumio_set_mobile_descr: { ru: 'Удобные отступы, свайп панели фильтров и компактная шапка на смартфонах', uk: 'Зручні відступи, свайп панелі фільтрів та компактна шапка на смартфонах', en: 'Larger tap targets, swipeable filter bar and compact header on phones' },
    nova_lumio_set_clear_cache: { ru: 'Сбросить кэш Nova Skin', uk: 'Скинути кеш Nova Skin', en: 'Clear Nova Skin cache' },
    nova_lumio_set_clear_cache_descr: { ru: 'Очистить кэш логотипов, тональности и запомненных балансеров', uk: 'Очистити кеш логотипів, тональності та запам’ятованих балансерів', en: 'Clear cached logos, tone analysis and remembered balancers' },
    nova_lumio_cache_cleared: { ru: 'Кэш Nova Skin (Lumio) очищен', uk: 'Кеш Nova Skin (Lumio) очищено', en: 'Nova Skin (Lumio) cache cleared' },
    nova_lumio_set_about: { ru: 'Автор и версия', uk: 'Автор і версія', en: 'Author & version' },
    nova_lumio_set_about_descr: { ru: 'Оригинальный Nova Skin: amikdn • Отдельное расширение только для Lumio (работает вместе с оригинальным Nova Skin без конфликтов)', uk: 'Оригінальний Nova Skin: amikdn • Окреме розширення тільки для Lumio (працює разом з оригінальним Nova Skin без конфліктів)', en: 'Original Nova Skin by amikdn • Dedicated Lumio-only extension (runs alongside original Nova Skin without conflicts)' }
  };

  try {
    Lampa.Lang.add(OWN);
  } catch (e) {}

  function tr(key) {
    try {
      var value = Lampa.Lang.translate(key);
      if (value && value !== key) return value;
    } catch (e) {}
    return '';
  }

  function text(key, own) {
    return tr(key) || tr(own) || (OWN[own] ? OWN[own].ru : '');
  }

  function label(key) {
    return tr(key) || (OWN[key] ? OWN[key].ru : '');
  }

  var ICON = {
    play: '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M8 5v14l11-7z"></path></svg>',
    chevron: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M6 9l6 6 6-6" stroke-linecap="round" stroke-linejoin="round"></path></svg>',
    search: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-4-4" stroke-linecap="round"></path></svg>',
    refresh: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20 11a8 8 0 10-2.3 5.7" stroke-linecap="round"></path><path d="M20 4v7h-7" stroke-linecap="round" stroke-linejoin="round"></path></svg>',
    eye: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" stroke-linecap="round" stroke-linejoin="round"></path><circle cx="12" cy="12" r="2.6"></circle></svg>'
  };

  function capMap(obj, max) {
    if (!obj || typeof obj !== 'object') return;
    var keys = Object.keys(obj);
    if (keys.length <= max) return;
    var drop = keys.length - max;
    for (var i = 0; i < drop; i++) delete obj[keys[i]];
  }

  function findByAttr(container, attr, val) {
    if (!container || !container.length || !val) return $();
    return container.find('[' + attr + ']').filter(function () {
      return this.getAttribute(attr) === val;
    });
  }

  function parseQualityNum(key) {
    var s = String(key == null ? '' : key).trim();
    if (!s) return 0;
    var m = s.match(/(2160|1440|1080|720|576|480|360)\s*p?/i);
    if (m) return parseInt(m[1], 10) || 0;
    if (/(?:^|[^0-9A-Za-z\u0400-\u04FF])(?:4k|uhd)(?=$|[^0-9A-Za-z\u0400-\u04FF])/i.test(s)) return 2160;
    if (/(?:^|[^0-9A-Za-z\u0400-\u04FF])fhd(?=$|[^0-9A-Za-z\u0400-\u04FF])/i.test(s)) return 1080;
    if (/\bhd\b/i.test(s)) return 720;
    if (/\bsd\b/i.test(s)) return 480;
    var raw = parseInt(s, 10);
    return (!isNaN(raw) && raw >= 240) ? raw : 0;
  }

  function viewedSet() {
    var map = {};
    var arr = cached('online_view', 5000, []);
    if (Array.isArray(arr)) {
      for (var i = 0; i < arr.length; i++) {
        if (arr[i]) map[arr[i]] = true;
      }
    }
    return map;
  }

  function esc(value) {
    return (value === undefined || value === null ? '' : String(value))
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function digits(value) {
    var found = ('' + (value === undefined || value === null ? '' : value)).match(/\d+/);
    return found ? parseInt(found[0], 10) : 0;
  }

  var TMDB_PATH = /^\/[A-Za-z0-9._-]+\.(jpg|jpeg|png|webp|svg)$/i;

  function hostPath(path) {
    var origin = '';
    try { origin = String(window.location.origin || ''); } catch (e) { origin = ''; }
    if (!/^https?:/i.test(origin)) return path;
    return origin + path;
  }

  function image(path, size) {
    if (!path || path === 'undefined') return '';
    path = String(path);
    if (/^https?:/i.test(path)) return path;
    if (path.indexOf('//') === 0) {
      var proto = 'https:';
      try { proto = window.location.protocol === 'http:' ? 'http:' : 'https:'; } catch (e) {}
      return proto + path;
    }
    if (!TMDB_PATH.test(path)) return path.charAt(0) === '/' ? hostPath(path) : '';
    try { return Lampa.TMDB.image('t/p/' + (size || 'w780') + path); } catch (e) { return ''; }
  }

  function episodeNumber(value) {
    var num = parseInt(value, 10);
    if (!num && num !== 0) return String(value === undefined || value === null ? '' : value);
    return num < 10 ? '0' + num : String(num);
  }

  function shortQuality(value) {
    if (!value) return '';
    value = String(value);
    var match = value.match(/(?:^|[^0-9A-Za-z\u0400-\u04FF])(2160|1440|1080|720|576|480|360)\s*p?(?=$|[^0-9A-Za-z\u0400-\u04FF])/i);
    if (match) {
      var num = parseInt(match[1], 10);
      if (num >= 2160) return '4K';
      if (num >= 1080) return 'FHD';
      if (num >= 720) return 'HD';
      return 'SD';
    }
    if (/(?:^|[^0-9A-Za-z\u0400-\u04FF])(?:4k|uhd)(?=$|[^0-9A-Za-z\u0400-\u04FF])/i.test(value)) return '4K';
    if (/(?:^|[^0-9A-Za-z\u0400-\u04FF])fhd(?=$|[^0-9A-Za-z\u0400-\u04FF])/i.test(value)) return 'FHD';
    if (/(?:^|[^0-9A-Za-z\u0400-\u04FF])hd(?=$|[^0-9A-Za-z\u0400-\u04FF])/i.test(value)) return 'HD';
    return '';
  }

  var QUALITY_RANK = { '4K': 4, FHD: 3, HD: 2, SD: 1 };
  var PROBE_TTL_OK = 21600000;
  var PROBE_TTL_EMPTY = 1800000;

  var QUALITY_TTL = 604800000;

  function qualityBox() {
    var all = cached('nova_lumio_source_quality_v2', 500, {});
    var key;

    for (key in all) {
      if (typeof all[key] === 'string') {
        all = {};
        save('nova_lumio_source_quality_v2', all);
        break;
      }
    }

    var now = Date.now();
    for (key in all) {
      var entry = all[key];
      if (!entry || typeof entry !== 'object' || !entry.list ||
          now - (entry.t || 0) > QUALITY_TTL) delete all[key];
    }
    return all;
  }

  function qualityScope() {
    return movie && movie.id ? String(movie.id) : '';
  }

  function knownQuality(name) {
    var id = qualityScope();
    if (!id || !name) return '';
    var mine = qualityBox()[id];
    return (mine && mine.list && mine.list[name]) || '';
  }

  function rememberQuality(name, label, exact) {
    var id = qualityScope();
    if (!id || !name) return;
    var all = qualityBox();
    var mine = all[id];
    if (!mine || typeof mine !== 'object' || !mine.list) mine = { t: 0, list: {} };
    if (!label) {
      if (exact && mine.list[name]) {
        delete mine.list[name];
        mine.t = Date.now();
        all[id] = mine;
        save('nova_lumio_source_quality_v2', all);
      }
      return;
    }
    if (!exact && (QUALITY_RANK[label] || 0) <= (QUALITY_RANK[mine.list[name]] || 0)) return;
    if (mine.list[name] === label) return;
    mine.list[name] = label;
    mine.t = Date.now();
    all[id] = mine;
    capMap(all, 300);
    save('nova_lumio_source_quality_v2', all);
  }

  var PROBE_ALLY_KEYS = ['z01_probe'];

  function probeAlly(id) {
    var out = {};
    PROBE_ALLY_KEYS.forEach(function (key) {
      var all;
      try { all = Lampa.Storage.cache(key, 2000, {}); } catch (e) { all = null; }
      if (!all || typeof all !== 'object') return;
      var mine = all[id];
      if (!mine || typeof mine !== 'object' || !mine.list) return;
      for (var name in mine.list) {
        var entry = mine.list[name];
        if (!entry || out[name]) continue;
        out[name] = { s: entry.s, c: entry.c || 0, t: entry.t || mine.time || 0 };
      }
    });
    return out;
  }

  function probeCache(id) {
    var all = cached('nova_lumio_probe_cache', 2000, {});
    var mine = all[id];
    if (!mine || typeof mine !== 'object' || !mine.list) {
      mine = { time: Date.now(), list: {} };
      all[id] = mine;
    }
    var list = mine.list || {};
    var ally = probeAlly(id);
    for (var name in ally) {
      if (!list[name]) list[name] = ally[name];
    }
    var now = Date.now();
    for (var key in list) {
      var entry = list[key] || {};
      var stamp = entry.t || mine.time || 0;
      var ttl = entry.s === 'ok' ? PROBE_TTL_OK : PROBE_TTL_EMPTY;
      if (now - stamp > ttl) delete list[key];
    }
    mine.list = list;
    return mine;
  }

  var probe_saves = 0;

  function probeSave(id, name, state, count) {
    if (!id || !name) return;
    probe_saves++;
    var all = cached('nova_lumio_probe_cache', 2000, {});
    var mine = probeCache(id);
    mine.list[name] = { s: state, c: count || 0, t: Date.now() };
    all[id] = mine;
    capMap(all, 250);
    save('nova_lumio_probe_cache', all);
  }

  function splitSourceName(name) {
    name = String(name || '');
    var badge = '';
    var match = name.match(/\s*[-~–]\s*(2160p?|1440p?|1080p?|720p?|480p?|4k|uhd|fhd|hd)\b[^,]*$/i);
    if (match) {
      badge = shortQuality(match[1]);
      if (badge) name = name.slice(0, match.index);
    }
    return { name: name.replace(/\s+$/, ''), badge: badge };
  }

  var VOICE_KINDS = [
    { key: 'dub', own: 'nova_lumio_voice_dub', title: 'nova_voice_dub', re: /дубляж|дублирован|дубльован|\bdub\b|\bdubbing\b/i },
    { key: 'mvo', own: 'nova_lumio_voice_mvo', title: 'nova_voice_mvo', re: /многоголос|багатоголос|\bmvo\b|\bpmvo\b/i },
    { key: 'dvo', own: 'nova_lumio_voice_dvo', title: 'nova_voice_dvo', re: /двухголос|двоголос|\bdvo\b/i },
    { key: 'avo', own: 'nova_lumio_voice_avo', title: 'nova_voice_avo', re: /авторск|одноголос|\bavo\b|\bvo\b/i },
    { key: 'orig', own: 'nova_lumio_voice_orig', title: 'nova_voice_orig', re: /оригинал|оригінал|original|\beng\b|\bua\b|\bukr\b/i },
    { key: 'sub', own: 'nova_lumio_voice_sub', title: 'nova_voice_sub', re: /субтитр|sub(title)?s?\b/i }
  ];

  var VOICE_STUDIOS = [
    { key: 'mvo', re: /lostfilm|лостфильм|tvshows|dniprofilm|невафильм|newstudio|newcomers|baibako|байбако|alexfilm|jaskier|coldfilm|колдфильм|hdrezka|rezkastudio|red head sound|sunshine|amedia|zakadry|закадры|linefilm|le-production|1win|kerob|profix|selena|октопус/i },
    { key: 'dvo', re: /кубик в кубе|kubik|viruseproject|вирус|green ?tea|paradox/i },
    { key: 'avo', re: /яроцк|гаврилов|володарск|сербин|горчаков|михал[её]в|живов|пучков|гоблин|кураж|дольск|есарев|карповск|визгунов/i }
  ];

  function voiceKind(title) {
    var value = String(title || '');
    var i;
    for (i = 0; i < VOICE_KINDS.length; i++) {
      if (VOICE_KINDS[i].re.test(value)) return VOICE_KINDS[i].key;
    }
    for (i = 0; i < VOICE_STUDIOS.length; i++) {
      if (VOICE_STUDIOS[i].re.test(value)) return VOICE_STUDIOS[i].key;
    }
    return 'other';
  }

  function voiceRank(title) {
    var kind = voiceKind(title);
    for (var i = 0; i < VOICE_KINDS.length; i++) {
      if (VOICE_KINDS[i].key === kind) return i;
    }
    return 90;
  }

  function pageSize(total) {
    return total > 200 ? 50 : total > 80 ? 20 : 10;
  }

  function pages(total) {
    var size = pageSize(total);
    var out = [];
    for (var start = 0; start < total; start += size) {
      out.push({ start: start, end: Math.min(start + size, total) - 1 });
    }
    if (out.length > 1) {
      var tail = out[out.length - 1];
      if (tail.end - tail.start + 1 <= size / 2) {
        out[out.length - 2].end = tail.end;
        out.pop();
      }
    }
    return out;
  }

  function pageAt(list, index) {
    for (var i = 0; i < list.length; i++) {
      if (index >= list[i].start && index <= list[i].end) return list[i];
    }
    return list[0] || { start: 0, end: -1 };
  }

  function addCSS() {
    if (document.getElementById('nova-lumio-css')) return;
    var style = document.createElement('style');
    style.id = 'nova-lumio-css';
    style.textContent = SKIN_CSS + EXTRA_CSS + CARD_CSS + FOCUS_CSS + FULL_CSS + FADE_CSS + MARK_CSS + BADGE_CSS + LOGO_CSS + LOGO_HOLD + PLATFORM_CSS + LITE_CSS;
    (document.body || document.head).appendChild(style);
  }

  function hookFilter() {
    try {
      if (!Lampa.Filter || Lampa.Filter.nova_lumio_wrapped) return;
      var real = Lampa.Filter;

      function Wrapped(params) {
        var inst = new real(params);
        var setter = inst.set;
        inst.nova_lumio_sets = {};
        if (typeof setter === 'function') {
          inst.set = function (type, list) {
            inst.nova_lumio_sets[type] = list;
            return setter.apply(inst, arguments);
          };
        }
        filters.unshift(inst);
        if (filters.length > 24) filters.pop();
        return inst;
      }

      Wrapped.nova_lumio_wrapped = true;
      for (var key in real) {
        try { Wrapped[key] = real[key]; } catch (e) {}
      }
      Lampa.Filter = Wrapped;
    } catch (e) {}
  }

  function hookSelect() {
    try {
      if (!Lampa.Select || Lampa.Select.nova_lumio_wrapped) return;
      var show = Lampa.Select.show;
      if (typeof show !== 'function') return;
      var close = Lampa.Select.close;

      Lampa.Select.show = function (params) {
        if (capturing && params && params.items && params.items.length) {
          captured = params;
          return;
        }
        select_opened = true;
        return show.apply(Lampa.Select, arguments);
      };

      if (typeof close === 'function') {
        Lampa.Select.close = function () {
          if (capturing) return;
          try {
            return close.apply(Lampa.Select, arguments);
          } catch (e) {}
        };
      }

      Lampa.Select.nova_lumio_wrapped = true;
    } catch (e) {}
  }

  function learnUrl(url) {
    var value = String(url == null ? '' : url);
    if (!/(?:\/api)?\/lite\/[^\/?&]+/i.test(value)) return;
    if (value.indexOf('lite/events') !== -1) return;
    probe_url = value;
  }

  function hookRequest() {
    try {
      if (!Lampa.Reguest || Lampa.Reguest.nova_lumio_wrapped) return;
      var real = Lampa.Reguest;

      function Wrapped() {
        var inst = new real();
        ['native', 'silent'].forEach(function (name) {
          if (typeof inst[name] !== 'function') return;
          var origin = inst[name];
          inst[name] = function (url) {
            if (enabled()) {
              try { learnUrl(url); } catch (e) {}
            }
            return origin.apply(inst, arguments);
          };
        });
        return inst;
      }

      Wrapped.nova_lumio_wrapped = true;
      for (var key in real) {
        try { Wrapped[key] = real[key]; } catch (e) {}
      }
      Wrapped.prototype = real.prototype;
      Lampa.Reguest = Wrapped;
    } catch (e) {}
  }

  function hookXHR() {
    try {
      if (!window.XMLHttpRequest || XMLHttpRequest.prototype.nova_lumio_wrapped) return;
      var open = XMLHttpRequest.prototype.open;
      if (typeof open !== 'function') return;
      XMLHttpRequest.prototype.open = function (method, url) {
        if (enabled()) {
          try { learnUrl(url); } catch (e) {}
        }
        return open.apply(this, arguments);
      };
      XMLHttpRequest.prototype.nova_lumio_wrapped = true;
    } catch (e) {}
  }

  function hookScroll() {
    try {
      if (!Lampa.Scroll || Lampa.Scroll.nova_lumio_wrapped) return;
      var real = Lampa.Scroll;

      function Wrapped(params) {
        var inst = new real(params);
        if (typeof inst.clear === 'function') {
          var origClear = inst.clear;
          inst.clear = function () {
            var res = origClear.apply(inst, arguments);
            try {
              if (ui.root && ui.root[0] && host && !$.contains(host, ui.root[0]) && scoped()) {
                signature = '';
                schedule();
              }
            } catch (e) {}
            return res;
          };
        }
        scrolls.unshift(inst);
        if (scrolls.length > 24) scrolls.pop();
        return inst;
      }

      Wrapped.nova_lumio_wrapped = true;
      for (var key in real) {
        try { Wrapped[key] = real[key]; } catch (e) {}
      }
      Lampa.Scroll = Wrapped;
    } catch (e) {}
  }

  function hookController() {
    try {
      if (!Lampa.Controller || typeof Lampa.Controller.add !== 'function' || Lampa.Controller.nova_lumio_wrapped) return;
      var add = Lampa.Controller.add;

      Lampa.Controller.add = function (name, object) {
        try {
          if (name === 'content' && object && !object.nova_lumio_hooked) {
            object.nova_lumio_hooked = true;

            if (typeof object.up === 'function') {
              var up = object.up;
              object.up = function () {
                try {
                  pressMark();
                  if (novaUp()) return;
                } catch (e) {}
                return up.apply(this, arguments);
              };
            }
            if (typeof object.down === 'function') {
              var down = object.down;
              object.down = function () {
                try {
                  pressMark();
                  if (novaDown()) return;
                } catch (e) {}
                return down.apply(this, arguments);
              };
            }
            if (typeof object.right === 'function') {
              var right = object.right;
              object.right = function () {
                try {
                  pressMark();
                  if (novaRight()) return;
                } catch (e) {}
                return right.apply(this, arguments);
              };
            }
            if (typeof object.left === 'function') {
              var left = object.left;
              object.left = function () {
                try {
                  pressMark();
                  if (novaLeft()) return;
                } catch (e) {}
                return left.apply(this, arguments);
              };
            }
            if (typeof object.toggle === 'function') {
              var toggle = object.toggle;
              object.toggle = function () {
                var activeScope = false;
                var frozen = null;
                try {
                  activeScope = scoped() && !!ui.root;
                  if (activeScope && (lockActive() || ui_open)) frozen = scrollFreeze();
                } catch (e) { activeScope = false; }
                if (!activeScope) return toggle.apply(this, arguments);
                var result = toggle.apply(this, arguments);
                try {
                  keepFocus();
                  scrollThaw(frozen);
                } catch (e) {}
                return result;
              };
            }
          }
        } catch (e) {}
        return add.apply(Lampa.Controller, arguments);
      };

      Lampa.Controller.nova_lumio_wrapped = true;
    } catch (e) {}
  }

  function activeFilter(root) {
    for (var i = 0; i < filters.length; i++) {
      try {
        if ($.contains(root[0], filters[i].render()[0])) return filters[i];
      } catch (e) {}
    }
    return null;
  }

  function activeScroll(node) {
    for (var i = 0; i < scrolls.length; i++) {
      try {
        var render = scrolls[i].render();
        if (render && render.length && $.contains(render[0], node)) return scrolls[i];
      } catch (e) {}
    }
    return null;
  }

  function scrollAim(node) {
    try {
      var box = $(node).closest('.scroll');
      if (!box.length) return node;
      var seat = box[0].offsetHeight || 0;
      var drop = $(node).closest('.nl-drop');
      if (drop.length) {
        var deep = drop[0].offsetHeight || 0;
        if (!seat || !deep) return node;
        if (deep > seat - 4) return node;
        return drop[0];
      }
      var hero = $(node).closest('.nl-hero');
      if (!hero.length) return node;
      var high = hero[0].offsetHeight || 0;
      if (!high) return node;
      if (high > seat - 4) return node;
      return hero[0];
    } catch (e) {
      return node;
    }
  }

  function scrollSeen(node) {
    try {
      var box = $(node).closest('.scroll');
      if (!box.length) return false;
      var high = box[0].offsetHeight || 0;
      if (!high) return false;
      var top = node.getBoundingClientRect().top - box[0].getBoundingClientRect().top;
      return top > -1 && (top + (node.offsetHeight || 0)) <= high + 1;
    } catch (e) {
      return false;
    }
  }

  function gentleMark(span) {
    gentle_until = Date.now() + (span || 400);
  }

  function gentleNow() {
    return Date.now() < gentle_until;
  }

  function scrollTo(element, gentle) {
    var node = element instanceof jQuery ? element[0] : element;
    if (!node) return;
    node = scrollAim(node);
    if ((gentle || gentleNow()) && scrollSeen(node)) return;
    if ((gentle || gentleNow()) && handNow() && !pressNow()) return;
    var scroll = activeScroll(node);
    if (scroll) {
      try {
        scroll.update($(node), true);
        return;
      } catch (e) {}
    }
    try {
      var box = $(node).closest('.scroll');
      if (!box.length) return;
      var body = box.find('.scroll__body').first();
      if (!body.length) return;
      var top = node.getBoundingClientRect().top - box[0].getBoundingClientRect().top;
      var seat = box[0].offsetHeight || 0;
      var lift = Math.round(Math.max(20, seat / 2 - (node.offsetHeight || 0) / 2));
      var style = body[0].style['-webkit-transform'] || body[0].style.transform || '';
      if (style.indexOf('translate') !== -1) {
        var pair = style.match(/-?[\d.]+px,\s*(-?[\d.]+)px/);
        var now = pair ? parseFloat(pair[1]) || 0 : 0;
        var next = Math.min(0, Math.round(now - top + lift));
        body[0].style['-webkit-transform'] = 'translate3d(0px, ' + next + 'px, 0px)';
        body[0].style.transform = 'translate3d(0px, ' + next + 'px, 0px)';
      } else {
        box[0].scrollTop = Math.max(0, box[0].scrollTop + top - lift);
      }
    } catch (e) {}
  }

  function contentEnable() {
    try {
      var now = Lampa.Controller.enabled();
      if (now && now.name === 'content') return;
    } catch (e) {}
    try { Lampa.Controller.enable('content'); } catch (e) {}
  }

  function scrollFreeze() {
    if (!ui.root) return null;
    try {
      var body = ui.root.closest('.scroll').find('.scroll__body').first();
      if (!body.length) return null;
      body.addClass('notransition');
      return body;
    } catch (e) {}
    return null;
  }

  function scrollThaw(body) {
    if (!body) return;
    setTimeout(function () {
      try { body.removeClass('notransition'); } catch (e) {}
    }, 0);
  }

  function dropRow() {
    if (!ui_open || !ui.rows || !ui.rows.length) return null;
    var row = ui.rows.find('.nl-drop').first();
    return row.length ? row : null;
  }

  function dropShow() {
    var row = dropRow();
    if (!row) return;
    try {
      var node = row[0];
      var box = row.closest('.scroll');
      if (!box.length) return;
      var seat = box[0].offsetHeight || 0;
      var deep = node.offsetHeight || 0;
      if (!seat || !deep) return;
      var top = node.getBoundingClientRect().top - box[0].getBoundingClientRect().top;
      var fits = deep <= seat - 4;
      if (fits) {
        if (top > -1 && top + deep <= seat + 1) return;
      } else {
        if (top > -1 && top <= 24) return;
        if (last && $.contains(node, last) && scrollSeen(last) &&
            last.getBoundingClientRect().top > node.getBoundingClientRect().top + 4) return;
      }
      var scroll = activeScroll(node);
      if (scroll) {
        try {
          scroll.update(row, fits);
          return;
        } catch (e) {}
      }
      var body = box.find('.scroll__body').first();
      if (!body.length) return;
      var lift = fits ? Math.round((seat - deep) / 2) : 4;
      var style = body[0].style['-webkit-transform'] || body[0].style.transform || '';
      if (style.indexOf('translate') !== -1) {
        var pair = style.match(/-?[\d.]+px,\s*(-?[\d.]+)px/);
        var now = pair ? parseFloat(pair[1]) || 0 : 0;
        var next = Math.min(0, Math.round(now - top + lift));
        body[0].style['-webkit-transform'] = 'translate3d(0px, ' + next + 'px, 0px)';
        body[0].style.transform = 'translate3d(0px, ' + next + 'px, 0px)';
      } else {
        box[0].scrollTop = Math.max(0, box[0].scrollTop + top - lift);
      }
    } catch (e) {}
  }

  function dropShowSoon() {
    setTimeout(dropShow, 0);
    setTimeout(dropShow, 140);
  }

  var ui = {};
  var root = null;
  var host = null;
  var items = [];
  var groups = { season: null, voice: null, sort: null };
  var extras = [];
  var extra_menu = null;
  var capturing = false;
  var captured = null;
  var select_opened = false;
  var chip_actions = {};
  var filter = null;
  var movie = null;
  var serial = false;
  var nav = false;
  var last = null;

  var ui_open = '';
  var ui_focus = '';
  var ui_lock = '';
  var ui_lock_time = 0;
  var ui_lock_span = 8000;
  var lock_timer = null;
  var focusing = false;
  var press_at = 0;
  var gentle_until = 0;
  var ui_page = -1;
  var ui_page_focus = -1;
  var signature = '';
  var note_sig = '';
  var busy = false;

  var pending = null;
  var switch_observer = null;
  var switch_obs_timer = null;
  var leave_guard = null;

  function forget() {
    if (pendingLive() && ui.root) {
      root = null;
      host = null;
      items = [];
      groups = { season: null, voice: null, sort: null };
      extras = [];
      filter = null;
      signature = '';
      note_sig = '';
      busy = false;
      ui_open = '';
      ui_page = -1;
      ui_page_focus = -1;
      return;
    }

    pending = null;
    ui = {};
    root = null;
    host = null;
    items = [];
    groups = { season: null, voice: null, sort: null };
    extras = [];
    extra_menu = null;
    captured = null;
    capturing = false;
    filter = null;
    movie = null;
    serial = false;
    nav = false;
    last = null;
    ui_open = '';
    ui_focus = '';
    ui_lock = '';
    ui_lock_time = 0;
    focusing = false;
    ui_page = -1;
    ui_page_focus = -1;
    signature = '';
    note_sig = '';
    busy = false;
  }

  function readGroups(inst) {
    var out = { season: null, voice: null, sort: null };
    if (!inst || !inst.nova_lumio_sets) return out;

    (inst.nova_lumio_sets.filter || []).forEach(function (group) {
      if (!group || !group.items || !group.items.length) return;
      if (group.stype === 'season') out.season = group;
      if (group.stype === 'voice') out.voice = group;
    });

    var sort = inst.nova_lumio_sets.sort || [];
    if (sort.length) out.sort = sort;
    return out;
  }

  function scope() {
    if (!enabled() || aside) return null;

    var current;
    try { current = Lampa.Activity.active(); } catch (e) { return null; }
    if (!current || !current.activity) return null;
    if (siblingModern(current)) {
      stepAside();
      return null;
    }

    var box;
    try { box = current.activity.render(); } catch (e) { return null; }
    if (!box || !box.length) return null;
    if (!box.hasClass('explorer')) box = box.find('.explorer').first();
    if (!box.length) return null;

    if (!isLumioActivity(current, box)) return null;

    var body = box.find('.explorer__files-body .scroll__body').first();
    if (!body.length) return null;
    if (body.find('.torrent-item').length) return null;

    if (!body.find('.nova-lumio-root').length && body.find(SIBLING_MARKUP).length) {
      stepAside();
      return null;
    }

    var card = current.movie || current.card;
    if (!card) return null;

    return { root: box, body: body, movie: card };
  }

  function sourceTitle() {
    var sort = groups.sort || [];
    for (var i = 0; i < sort.length; i++) {
      if (sort[i].selected) return sort[i].title || '';
    }
    return sort.length ? (sort[0].title || '') : '';
  }

  var KNOWN_BUTTONS = '.filter--search,.filter--sort,.filter--filter,.filter--back,.filter--reset';

  function readExtras() {
    var out = [];
    if (!root) return out;
    var head = root.find('.explorer__files-head').first();
    if (!head.length) return out;
    var noNativeFilters = !groups.season && !groups.voice;

    head.find('.simple-button.selector, .filter--serial.selector').each(function () {
      var node = $(this);
      if (node.closest('.nova-lumio-root').length) return;
      if (node.hasClass('hide') || node.closest('.nexus-controls-hidden').length) return;
      var isFilterBtn = node.is('.filter--filter');
      if (node.is(KNOWN_BUTTONS) && !(isFilterBtn && noNativeFilters)) return;
      var label = node.children('span').first().text().trim();
      var value = node.children('div').not('.hide').last().text().trim();
      if (!value) value = node.children('div').last().text().trim();
      if (!label && !value) return;
      out.push({ node: node, label: label, value: value || label });
    });
    return out;
  }

  function extrasStamp() {
    return extras.map(function (entry) {
      return entry.label + '=' + entry.value;
    }).join(',');
  }

  function focusKey(item) {
    var name = item ? String(item.source || item.title || '') : '';
    return 'src:' + name.replace(/["\\]/g, '');
  }

  function currentSourceKey() {
    var sort = groups.sort || [];
    for (var i = 0; i < sort.length; i++) {
      if (sort[i].selected) return sort[i].source || sort[i].title || '';
    }
    return '';
  }

  function lumioFilterText() {
    if (!root) return '';
    try {
      return root.find('.nexus-serial-filter__value').first().text().trim();
    } catch (e) {
      return '';
    }
  }

  function lumioActiveVoice() {
    if (groups && groups.voice && groups.voice.subtitle) return groups.voice.subtitle;
    var txt = lumioFilterText();
    if (!txt) return '';
    var parts = txt.split('/');
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i].trim();
      if (!p) continue;
      if (/(?:сезон|season|серия|серія|episode)/i.test(p)) continue;
      return p;
    }
    return '';
  }

  function seasonNumber() {
    if (groups && groups.season) {
      var gNum = digits(groups.season.subtitle);
      if (gNum > 0) return gNum;
    }
    if (host) {
      try {
        var markTxt = $(host).find('.lumio-prestige__episode-mark span').first().text().trim();
        var mNum = digits(markTxt);
        if (mNum > 0) return mNum;
      } catch (e) {}
    }
    var flt = lumioFilterText();
    if (flt) {
      var sm = flt.match(/(\d+)\s*(?:сезон|season)/i) || flt.match(/^\s*S?(\d+)\b/i);
      if (sm) {
        var fNum = parseInt(sm[1], 10) || 0;
        if (fNum > 0) return fNum;
      }
    }
    if (items && items.length) {
      for (var i = 0; i < items.length; i++) {
        if (items[i] && items[i].season > 0) return items[i].season;
      }
    }
    return 0;
  }

  function partTitle(value) {
    var raw = String(value == null ? '' : value).trim();
    if (!raw) return '';
    var num = digits(raw);
    return num ? String(num) : raw;
  }

  function artSize() {
    var want = String(get('nova_lumio_art_size', 'auto') || 'auto');
    if (want === 'w780' || want === 'w1280' || want === 'original') return want;
    var pixels = 0;
    try {
      pixels = (window.innerWidth || 0) * (window.devicePixelRatio || 1);
    } catch (e) {
      pixels = 0;
    }

    return pixels >= 1100 ? 'w1280' : 'w780';
  }

  function artFields() {
    if (!movie) return [];
    return [movie.backdrop_path, movie.poster_path, movie.img, movie.background_image,
      movie.backdrop, movie.poster, movie.still_path, movie.cover, movie.background];
  }

  function pickArt(size) {
    var list = artFields();
    for (var i = 0; i < list.length; i++) {
      var art = image(list[i], size);
      if (art) return art;
    }
    try { return Lampa.Utils.cardImgBackground(movie) || ''; } catch (e) {}
    return '';
  }

  function heroArt() {
    return pickArt(artSize());
  }

  function fallbackArt() {
    return pickArt('w300');
  }

  function bustArt(url) {
    if (!url || !/^https?:/i.test(url)) return '';
    if (url.indexOf('nova_art=') !== -1) return '';
    return url + (url.indexOf('?') === -1 ? '?' : '&') + 'nova_art=1';
  }

  function artChain() {
    var main = heroArt();
    var spare = fallbackArt();
    var list = [];
    [main, bustArt(main), spare, bustArt(spare)].forEach(function (url) {
      if (url && list.indexOf(url) === -1) list.push(url);
    });
    return list;
  }

  function heroArtDraw(hero) {
    if (!hero) return;
    var back = hero.find('.nl-hero__bg');
    var node = hero.find('.nl-hero__bg img')[0];
    if (!back.length || !node) return;

    var chain = artChain();
    if (!chain.length) return;
    var at = 0;

    node.onload = function () {
      node.onload = null;
      node.onerror = null;
      back.addClass('nl-hero__bg--loaded');
    };
    node.onerror = function () {
      back.removeClass('nl-hero__bg--loaded');
      at++;
      if (at >= chain.length) {
        node.onload = null;
        node.onerror = null;
        return;
      }
      node.src = chain[at];
    };
    node.src = chain[0];
    if (node.complete && node.naturalWidth > 0) {
      node.onload = null;
      node.onerror = null;
      back.addClass('nl-hero__bg--loaded');
    }
  }

  function runtimeText(seconds) {
    try { return Lampa.Utils.secondsToTime(seconds, true); } catch (e) { return ''; }
  }

  function pressMark() {
    press_at = Date.now();
  }

  function pressNow() {
    return press_at > 0 && Date.now() - press_at < 500;
  }

  var hand_at = 0;

  function handMark() {
    hand_at = Date.now();
  }

  function handNow() {
    return hand_at > 0 && Date.now() - hand_at < 1200;
  }

  function handWatch() {
    var names = ['touchmove', 'wheel', 'mousewheel'];
    names.forEach(function (name) {
      try {
        window.addEventListener(name, handMark, { passive: true, capture: true });
      } catch (e) {
        try { window.addEventListener(name, handMark, true); } catch (err) {}
      }
    });
  }

  function lockFocus(key, span) {
    ui_lock = key || '';
    ui_lock_span = typeof span === 'number' ? span : 8000;
    ui_lock_time = ui_lock ? Date.now() : 0;
    if (ui_lock) {
      ui_focus = ui_lock;
      lockWatch();
    }
  }

  function lockWatch() {
    if (lock_timer) return;
    lock_timer = setInterval(function () {
      if (!lockActive() || !inSkin()) return lockStopWatch();
      if (pressNow()) return;
      var wanted = seek(ui_lock);
      if (!wanted || !wanted.length) return;
      if (wanted.hasClass('focus')) return;
      if (last && wanted[0] === last) return;
      if (handNow()) return;
      var here = ui.root.find('.focus');
      if (here.length && here[0] !== wanted[0] &&
          here.closest('.nl-drop').length > 0) return lockStopWatch(true);
      if (here.length && !heroKey(here.attr('data-nl-focus') || '') &&
          here.closest('.nl-toolbar,.nl-drop').length === 0) {
        return lockStopWatch(true);
      }
      focusNode(wanted, true);
    }, 120);
  }

  function lockStopWatch(release) {
    clearInterval(lock_timer);
    lock_timer = null;
    if (release) lockRelease();
  }

  function heroKey(key) {
    return key === 'hero' || key === 'hero-next';
  }

  function lockActive() {
    if (!ui_lock) return false;
    if (ui_lock_span > 0 && Date.now() - ui_lock_time > ui_lock_span) {
      lockRelease();
      return false;
    }
    return true;
  }

  function lockRelease() {
    ui_lock = '';
    ui_lock_time = 0;
    clearInterval(lock_timer);
    lock_timer = null;
  }

  function chipSeat(node) {
    try {
      return $(node).closest('.nl-toolbar,.nl-drop').length > 0;
    } catch (e) {
      return false;
    }
  }

  function bind(element, enter, long) {
    element.on('hover:enter', function () {
      try { enter(); } catch (e) {}
    }).on('hover:focus', function (e) {
      var key = $(e.target).attr('data-nl-focus') || '';
      last = e.target;
      scrollTo(e.target, chipSeat(e.target));
      if (lockActive() && key !== ui_lock) {
        var inDrop = false;
        try { inDrop = $(e.target).closest('.nl-drop').length > 0; } catch (e0) { inDrop = false; }
        if (inDrop) {
          lockRelease();
        } else {
          var stolen = false;
          if (!focusing && !pressNow() && ui_open) {
            try { stolen = $(e.target).closest('.nl-toolbar').length > 0; } catch (e2) { stolen = false; }
          }
          if ((heroKey(key) && !pressNow()) || stolen) {
            if (focusing) return;
            var back = seek(ui_lock);
            if (back && back.length && back[0] !== e.target) return focusNode(back);
            return;
          }
          lockRelease();
        }
      }
      ui_focus = key;
    }).on('hover:hover', function (e) {
      if (focusing) return;
      handMark();
      var hover_key = $(e.target).attr('data-nl-focus') || '';
      last = e.target;
      if (lockActive() && hover_key && hover_key !== ui_lock) lockRelease();
      if (hover_key) ui_focus = hover_key;
    });
    if (long) {
      element.on('hover:long', function () {
        try { long(); } catch (e) {}
      });
    }
    return element;
  }

  function dropStale() {
    if (!host) return;
    var mine = ui.root && ui.root[0];
    $(host).find('.nova-lumio-root').each(function () {
      if (this === mine) return;
      try { $(this).remove(); } catch (e) {}
    });
  }

  function uiFrame() {
    if (!ui.root) {
      ui.root = $('<div class="nova-lumio-root"></div>');
      ui.hero_box = $('<div class="nl__hero"></div>');
      ui.rows = $('<div class="nl__rows"></div>');
      ui.list = $('<div class="nl__list"></div>');
      ui.root.append(ui.hero_box).append(ui.rows).append(ui.list);
    }
    if (!ui.root.parent().length || !$.contains(host, ui.root[0])) {
      dropStale();
      $(host).prepend(ui.root);
      rebind();
    }
    dropStale();
    return ui.root;
  }

  function rebind() {
    if (!ui.root) return;

    var play = ui.root.find('[data-nl-focus="hero"]').first();
    if (play.length) {
      ui.play = play;
      bindPlay(play.off('hover:enter hover:focus hover:hover hover:long'));
    }

    var next = ui.root.find('[data-nl-focus="hero-next"]').first();
    if (next.length) {
      ui.next = next;
      bindNext(next.off('hover:enter hover:focus hover:hover hover:long'));
    }

    ui.rows.find('.nl-toolbar [data-nl-focus]').each(function () {
      var box = $(this);
      var key = box.attr('data-nl-focus');
      var action = chip_actions[key];
      box.off('hover:enter hover:focus hover:hover hover:long');
      bind(box, action ? action.enter : function () { uiToggle(key); },
        action ? action.long : null);
    });

    ui.rows.find('.nl-drop').remove();
  }

  function switchStart(key) {
    if (!movie) return;
    gentleMark(1200);
    pending = { id: movie.id, key: key || '', time: Date.now() };
    lockFocus(key);
    switchMark(true);
    switchWatch();
  }

  function switchWatch() {
    if (switch_observer || !window.MutationObserver) return;
    var target;
    try { target = document.body; } catch (e) { return; }
    if (!target) return;
    try {
      switch_observer = new MutationObserver(function () {
        if (!pendingLive()) return switchUnwatch();
        if (switch_obs_timer) return;
        switch_obs_timer = setTimeout(function () {
          switch_obs_timer = null;
          if (!pendingLive()) return switchUnwatch();
          if (reattach()) switchUnwatch();
        }, 30);
      });
      switch_observer.observe(target, { childList: true, subtree: true });
    } catch (e) { switch_observer = null; }
  }

  function switchUnwatch() {
    clearTimeout(switch_obs_timer);
    switch_obs_timer = null;
    if (switch_observer) {
      try { switch_observer.disconnect(); } catch (e) {}
    }
    switch_observer = null;
  }

  function switchMark(on) {
    try {
      var body = document.body;
      if (!body) return;
      var name = 'nova-lumio-switching';
      var list = ' ' + (body.className || '') + ' ';
      var has = list.indexOf(' ' + name + ' ') !== -1;
      if (on && !has) body.className = (body.className ? body.className + ' ' : '') + name;
      else if (!on && has) body.className = list.split(' ' + name + ' ').join(' ').replace(/^\s+|\s+$/g, '');
    } catch (e) {}
  }

  var switch_guard_timer = null;
  var hop = { id: 0, tried: {} };
  var hop_timer = null;
  var probe_url = '';
  var probe_timer = null;
  var probe_busy = false;
  var probe_nets = [];
  var probe_done_for = 0;

  var probe_queue = {};
  var PROBE_TIMEOUT = 7000;
  var PROBE_PARALLEL = 2;
  var PROBE_LIMIT = 12;
  var PROBE_BUDGET = 20000;
  var PROBE_DELAY = 1500;

  function componentNow() {
    try {
      var current = Lampa.Activity.active();
      return (current && current.activity && current.activity.component) || null;
    } catch (e) {
      return null;
    }
  }

  function reloadable(comp) {
    if (!comp || comp.destroyed) return false;
    if (typeof comp.createSource !== 'function') return false;
    if (typeof comp.search !== 'function' && typeof comp.find !== 'function') return false;
    return true;
  }

  function autoSwitchOn() {
    return get('nova_lumio_auto_switch', true) !== false;
  }

  function lifeKnown() {
    var list = groups.sort || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i] && typeof list[i].ghost !== 'undefined') return true;
    }
    return false;
  }

  function sourceState(key) {
    if (!movie) return '';
    var list = probeCache(movie.id).list || {};
    return list[key] ? list[key].s : '';
  }

  function sourceRank(item) {
    var key = item.source || item.title;
    var state = sourceState(key);
    if (state === 'ok') return 0;
    if (state === 'empty') return 3;
    if (item.ghost) return 3;
    if (lifeKnown()) return 0;
    if (knownQuality(key)) return 1;
    return 2;
  }

  function nextSource() {
    var list = groups.sort || [];
    if (list.length < 2) return null;

    var curIdx = -1;
    for (var c = 0; c < list.length; c++) {
      if (list[c] && list[c].selected) {
        curIdx = c;
        break;
      }
    }

    var primary = null;
    var fallback = null;
    for (var step = 1; step <= list.length; step++) {
      var idx = (curIdx + step) % list.length;
      var item = list[idx];
      if (!item || item.selected) continue;
      var key = item.source || item.title;
      if (!key || hop.tried[key]) continue;
      if (sourceState(key) === 'empty') continue;
      if (!item.ghost) {
        primary = item;
        break;
      }
      if (!fallback) fallback = item;
    }

    return primary || fallback || null;
  }

  function hopReset() {
    var id = movie ? movie.id : 0;
    if (hop.id !== id) hop = { id: id, tried: {} };
  }

  function hopStop() {
    clearInterval(hop_timer);
    hop_timer = null;
  }

  function hostTimerStop(native) {
    try {
      native.node.find('.online-empty__button.cancel,.lumio-empty__button.cancel').trigger('hover:enter');
    } catch (e) {}
    try {
      if (Lampa.Timer && typeof Lampa.Timer.remove === 'function') {
        native.node.find('.timeout').text('');
      }
    } catch (e) {}
  }

  function probeOn() {
    return get('nova_lumio_probe', false) === true;
  }

  function probeCovered() {
    if (!movie) return false;
    var list = groups.sort || [];
    if (list.length < 2) return false;

    var known = probeCache(movie.id).list || {};
    var here = currentSourceKey();
    var total = 0;
    var seen = 0;

    list.forEach(function (item) {
      var key = item.source || item.title;
      if (!key || key === here) return;
      total++;
      if (known[key]) seen++;
    });
    return total > 0 && seen === total;
  }

  function probeAuto() {
    if (lifeKnown()) return 'external';
    if (probeCovered()) return 'external';
    return '';
  }

  function probeHook() {
    var mode = '';
    try {
      if (typeof window.nova_lumio_probe_mode === 'function') mode = window.nova_lumio_probe_mode();
    } catch (e) {
      mode = '';
    }
    if (mode === 'external' || mode === 'disabled' || mode === 'legacy') return mode;
    return '';
  }

  var probe_auto_memo = '';
  var probe_auto_stamp = '';

  function probeMode() {
    var hook = probeHook();
    if (hook) return hook;

    var stamp = [
      movie ? movie.id : '',
      (groups.sort || []).length,
      currentSourceKey(),
      probe_saves
    ].join('|');

    if (probe_auto_stamp !== stamp) {
      probe_auto_stamp = stamp;
      probe_auto_memo = probeAuto();
    }
    return probe_auto_memo || 'legacy';
  }

  function probeAllowed() {
    return probeMode() === 'legacy' && probeOn();
  }

  function probeShow() {
    var mode = probeMode();
    if (mode === 'disabled') return false;
    if (mode === 'external' && probeHook() === 'external') return true;
    return probeOn();
  }

  function probeUrlFor(key) {
    if (!probe_url || !key) return '';
    if (!/\/lite\/[^\/?&]+/.test(probe_url)) return '';
    return probe_url.replace(/(\/lite\/)[^\/?&]+/, '$1' + encodeURIComponent(key));
  }

  function probeStop() {
    probe_busy = false;
    probe_queue = {};
    clearTimeout(probe_timer);
    probe_timer = null;
    probe_nets.forEach(function (net) {
      try { net.clear(); } catch (e) {}
    });
    probe_nets = [];
    if (ui.rows) ui.rows.find('.nl-chip--checking').removeClass('nl-chip--checking');
  }

  function probeChip(key) {
    if (!ui.rows) return null;
    var found = findByAttr(ui.rows, 'data-nl-src', key);
    return found.length ? found : null;
  }

  function probeMark(key, state) {
    delete probe_queue[key];
    var chip = probeChip(key);
    if (!chip) return;

    chip.removeClass('nl-chip--checking nl-chip--empty');
    chip.find('.nl-chip__dot').remove();

    var value = knownQuality(key);
    var badge = chip.find('.nl-chip__badge');
    if (value) {
      if (badge.length) badge.text(value);
      else chip.prepend($('<span class="nl-chip__badge"></span>').text(value));
    } else if (badge.length) {
      badge.remove();
    }

    if (state === 'empty') chip.addClass('nl-chip--empty');
    else if (state === 'ok') chip.append('<span class="nl-chip__dot"></span>');
  }

  function probeAnswer(key, answer) {
    if (!probe_busy) return;
    var body = typeof answer === 'string' ? answer : '';

    if (!body) return probeMark(key, 'skip');
    if (body.indexOf('"rch"') !== -1) return probeMark(key, 'skip');
    if (body.indexOf('"accsdb"') !== -1 || body.indexOf('"blocked"') !== -1) {
      return probeMark(key, 'skip');
    }

    var found = (body.match(/videos__item/g) || []).length ||
      (body.match(/"method"\s*:\s*"(play|call|link)"/g) || []).length;

    if (found) {
      if (movie) probeSave(movie.id, key, 'ok', found);
      return probeMark(key, 'ok');
    }

    if (!/videos__|"method"|online-prestige|lumio-prestige|nexus|"data"/i.test(body)) return probeMark(key, 'skip');
    if (movie) probeSave(movie.id, key, 'empty', 0);
    probeMark(key, 'empty');
  }

  function probeRun() {
    if (!probeAllowed() || !probe_url || !movie) return;
    if (lifeKnown()) return;
    var list = groups.sort || [];
    if (list.length < 2) return;

    probeStop();
    probe_busy = true;
    probe_queue = {};

    var known = probeCache(movie.id).list || {};
    var here = currentSourceKey();
    var queue = [];

    list.forEach(function (item) {
      var key = item.source || item.title;
      if (!key || key === here) return;
      if (known[key]) return probeMark(key, known[key].s);
      if (!probeUrlFor(key)) return;
      queue.push({ item: item, key: key, rank: sourceRank(item) });
    });

    queue.sort(function (a, b) {
      return a.rank - b.rank;
    });
    queue = queue.slice(0, PROBE_LIMIT);
    if (!queue.length) {
      probe_busy = false;
      return;
    }

    queue.forEach(function (entry) {
      probe_queue[entry.key] = true;
      var chip = probeChip(entry.key);
      if (chip) chip.addClass('nl-chip--checking');
    });

    var deadline = Date.now() + PROBE_BUDGET;
    var index = 0;
    var activeWorkers = 0;

    function releaseNet(net) {
      if (!net) return;
      var pos = probe_nets.indexOf(net);
      if (pos !== -1) probe_nets.splice(pos, 1);
      try { net.clear(); } catch (e) {}
    }

    var step = function () {
      if (!probe_busy || index >= queue.length) {
        if (activeWorkers <= 0) probe_busy = false;
        return;
      }
      if (Date.now() > deadline) return probeStop();

      var entry = queue[index++];
      var net = null;
      try { net = new Lampa.Reguest(); } catch (e) { net = null; }
      if (!net) return probeStop();

      activeWorkers++;
      probe_nets.push(net);
      try { net.timeout(PROBE_TIMEOUT); } catch (e) {}

      var settled = false;
      var finishOne = function (answer) {
        if (settled) return;
        settled = true;
        activeWorkers--;
        releaseNet(net);
        probeAnswer(entry.key, answer);
        step();
      };

      try {
        net['native'](probeUrlFor(entry.key), finishOne, function () {
          finishOne('');
        }, false, { dataType: 'text' });
      } catch (e) {
        finishOne('');
      }
    };

    for (var worker = 0; worker < PROBE_PARALLEL; worker++) step();
  }

  function probeSchedule() {
    if (!probeAllowed() || !movie) return;
    if (probe_done_for === movie.id) return;
    clearTimeout(probe_timer);
    probe_timer = setTimeout(function () {
      probe_timer = null;
      if (!inSkin() || !movie) return;
      probe_done_for = movie.id;
      probeRun();
    }, PROBE_DELAY);
  }

  function keepAlive(run) {
    var keep = null;
    try {
      if (ui.root && ui.root[0] && ui.root.parent().length) keep = ui.root;
    } catch (e) {
      keep = null;
    }

    try {
      if (keep) keep.detach();
    } catch (e) {}

    try {
      run();
    } catch (e) {}

    try {
      if (keep && host && document.body.contains(host) && !$.contains(host, keep[0])) {
        $(host).prepend(keep);
      }
    } catch (e) {}
  }

  function patchHost(comp) {
    if (!comp || comp.nova_lumio_host_hooked) return;
    if (typeof comp.changeBalanser !== 'function') return;

    comp.nova_lumio_host_hooked = true;

    if (typeof comp.request === 'function') {
      var request = comp.request;
      comp.request = function (url) {
        if (enabled()) {
          try { learnUrl(url); } catch (e) {}
        }
        return request.apply(comp, arguments);
      };
    }
  }

  function clearSwitchGuard() {
    clearTimeout(switch_guard_timer);
    switch_guard_timer = null;
  }

  function hideHost() {
    if (!host || !ui.root) return;
    $(host).children().each(function () {
      if (this === ui.root[0]) return;
      $(this).addClass('nova-lumio-hidden');
    });
  }

  function reattach() {
    if (!pendingLive() || !ui.root) return false;

    var found = scope();
    if (!found) return false;
    if (found.movie && pending.id !== found.movie.id) return false;
    if (host === found.body[0] && $.contains(host, ui.root[0])) return false;

    root = found.root;
    host = found.body[0];
    movie = found.movie;
    patchHost(componentNow());
    root.addClass('nova-lumio-scope nova-lumio-chips');

    signature = '';
    uiFrame();
    hideHost();
    loadingStop();
    if (!ui.list.find('.nl-skeleton').length) listHold().empty().append(skeleton(4));
    refreshCollection();

    var keep = seek(ui_lock) || seek(ui_focus);
    if (keep) focusNode(keep, true);
    if (lockActive()) lockWatch();
    attach();
    return true;
  }

  function pendingLive() {
    if (!pending) return false;
    if (Date.now() - pending.time > 30000) {
      switchDone();
      return false;
    }
    return true;
  }

  function switchDone() {
    pending = null;
    clearSwitchGuard();
    clearTimeout(leave_guard);
    leave_guard = null;
    switchMark(false);
    switchUnwatch();
  }

  function leaveGuard() {
    clearTimeout(leave_guard);
    leave_guard = setTimeout(function () {
      leave_guard = null;
      if (!pendingLive() || inSkin()) return;
      switchDone();
      detach();
    }, LEAVE_GRACE);
  }

  function listHold() {
    gentleMark(1200);
    try {
      var high = ui.list && ui.list[0] ? ui.list[0].offsetHeight : 0;
      if (high > 0) ui.list.css('min-height', high + 'px');
    } catch (e) {}
    return ui.list;
  }

  function listFree() {
    gentle_until = 0;
    try { if (ui.list) ui.list.css('min-height', ''); } catch (e) {}
  }

  function skeleton(count) {
    var tiles = viewMode() === 'grid';
    var box = $('<div class="nl-skeleton' + (tiles ? ' nl-skeleton--grid' : '') + '"></div>');
    var total = tiles ? Math.max(count || 4, 8) : (count || 4);
    for (var i = 0; i < total; i++) {
      box.append('<div class="nl-skeleton__row"><div class="nl-skeleton__thumb"></div>' +
        '<div class="nl-skeleton__body"><div class="nl-skeleton__line"></div>' +
        '<div class="nl-skeleton__line nl-skeleton__line--short"></div></div></div>');
    }
    return box;
  }

  function episodeRuntime() {
    var mins = 0;
    try {
      var list = (movie && movie.episode_run_time) || [];
      mins = parseInt(list.length ? list[0] : 0, 10) || parseInt((movie && movie.runtime) || 0, 10) || 0;
    } catch (e) {
      mins = 0;
    }
    return mins;
  }

  function fallbackTime() {
    var mins = episodeRuntime();
    return mins ? runtimeText(mins * 60) : '';
  }

  function fallbackQuality(origin) {
    var found = '';
    try {
      found = shortQuality(
        origin.find('.online-prestige__info,.lumio-prestige__badge,.lumio-prestige__info,.online__quality,.online__info').text()
      );
    } catch (e) {
      found = '';
    }
    return found || '';
  }

  function soonCard(origin) {
    var found = (origin.attr('style') || '').match(/opacity\s*:\s*([\d.]+)/);
    if (!found) return false;
    return (parseFloat(found[1]) || 1) < 0.9;
  }

  function synthTimeLine(percent) {
    var safe = Math.min(100, Math.max(0, Math.round(percent)));
    return $('<div class="time-line"><div style="width:' + safe + '%"></div></div>');
  }

  function readLumioCard(origin, index, vSet) {
    var isVoiceFolder = origin.find('.lumio-prestige__media--voice,.nexus-badge--voice').length > 0;
    var isEpisode = origin.hasClass('nexus-episode-card') || origin.find('.lumio-prestige__media--episode').length > 0;
    var isFolder = isVoiceFolder && !isEpisode;

    var meta = [];
    var voiceTxt = origin.find('.lumio-prestige__voice').text().trim();
    var infoTxt = origin.find('.lumio-prestige__info').text().trim();
    var audioTxt = origin.find('.lumio-prestige__audio').text().trim();
    if (voiceTxt) meta.push(voiceTxt);
    if (infoTxt && meta.indexOf(infoTxt) === -1) meta.push(infoTxt);
    if (audioTxt && meta.indexOf(audioTxt) === -1) meta.push(audioTxt);

    var seasonMark = origin.find('.lumio-prestige__episode-mark span').text().trim();
    var cardSeason = digits(seasonMark) || 0;
    var epMark = origin.find('.lumio-prestige__episode-mark b').text().trim();
    var epNum = digits(epMark);
    var rawBadge = origin.find('.lumio-prestige__badge').text().trim();
    var rawTime = origin.find('.lumio-prestige__time').text().trim();
    var mediaEl = origin.find('.lumio-prestige__media').first();
    var bgUrl = extractBgUrl(mediaEl);
    var picImg = origin.find('.lumio-prestige__media img').first();
    var titleTxt = origin.find('.lumio-prestige__title').text().trim();
    if (!epNum && isEpisode) {
      var epMatch = titleTxt.match(/(?:серия|серія|episode|ep\.?|\be)\s*#?(\d+)/i) ||
        titleTxt.match(/(\d+)\s*(?:серия|серія|episode|ep\.?)/i) ||
        titleTxt.match(/^\s*(\d+)\s*$/);
      if (epMatch) epNum = parseInt(epMatch[1], 10) || 0;
    }
    var soon = soonCard(origin);

    var line = origin.find('.time-line').first();
    var hash = line.attr('data-hash') || '';
    var tempItem = {
      hash: hash,
      season: cardSeason,
      num: epNum || index + 1,
      title: titleTxt,
      voice: voiceTxt || lumioActiveVoice(),
      folder: isFolder
    };
    if (!hash && !isFolder) hash = resolveLumioHash(tempItem);
    var beholdHash = !isFolder ? resolveLumioBeholdHash(tempItem) : '';

    var progWrap = origin.find('.lumio-prestige__progress').first();
    var progVisible = !progWrap.length || progWrap.hasClass('nexus-progress--visible') || progWrap.hasClass('nexus-progress--done');
    var domPercent = 0;
    if (progVisible) {
      var progBar = progWrap.length ? progWrap.find('i').first() : origin.find('.lumio-prestige__progress i').first();
      var rawStyle = progBar.length ? (progBar.attr('style') || '') : (line.children('div').first().attr('style') || '');
      var raw = rawStyle.match(/([\d.]+)%/);
      if (raw) domPercent = parseFloat(raw[1]) || 0;
    }

    var tlView = hash ? viewLumioTimeline(tempItem, hash) : null;
    var percent = domPercent || (tlView && tlView.percent) || 0;
    var updated = (tlView && tlView.updated) || 0;
    if (percent > 0 && !line.length) {
      line = synthTimeLine(percent);
    }

    var vMap = vSet || viewedSet();
    var inViewedCache = !!(beholdHash && vMap[beholdHash]);
    var viewed = inViewedCache || origin.find('.nexus-progress--done,.online-prestige__viewed').length > 0 || percent >= SEEN_PERCENT;

    return {
      origin: origin,
      index: index,
      folder: isFolder,
      soon: soon,
      season: cardSeason,
      percent: percent,
      updated: updated,
      hash: hash,
      beholdHash: beholdHash,
      voice: tempItem.voice,
      line: line,
      viewed: viewed,
      num: epNum || index + 1,
      numbered: epNum > 0,
      title: titleTxt,
      meta: meta,
      _audioMeta: audioTxt,
      _infoMeta: infoTxt,
      time: soon ? rawBadge : (rawTime || (isFolder ? '' : fallbackTime())),
      quality: soon ? '' : (isFolder ? '' : (shortQuality(rawBadge) || shortQuality(infoTxt) || '')),
      picture: picImg,
      pictureUrl: bgUrl
    };
  }

  function readClassicOnlineCard(origin, index) {
    var line = origin.find('.time-line').first();
    var hash = line.attr('data-hash') || '';
    var percent = 0;

    if (hash) {
      try { percent = Lampa.Timeline.view(hash).percent || 0; } catch (e) { percent = 0; }
    }
    if (!percent) {
      var raw = (line.children('div').first().attr('style') || '').match(/([\d.]+)%/);
      if (raw) percent = parseFloat(raw[1]) || 0;
    }

    var meta = [];
    var infoTxt = origin.find('.online__info').text().trim();
    if (infoTxt) meta.push(infoTxt);
    var titleTxt = origin.find('.online__title').text().trim() || origin.text().trim();
    var qualTxt = origin.find('.online__quality').text().trim();
    var timeTxt = origin.find('.online__time').text().trim();
    var soon = soonCard(origin);

    return {
      origin: origin,
      index: index,
      folder: false,
      soon: soon,
      percent: percent,
      hash: hash,
      line: line,
      viewed: percent >= SEEN_PERCENT,
      num: digits(titleTxt) || index + 1,
      numbered: digits(titleTxt) > 0,
      title: titleTxt,
      meta: meta,
      time: soon ? qualTxt : (timeTxt || fallbackTime()),
      quality: soon ? '' : (qualTxt || fallbackQuality(origin)),
      picture: origin.find('img').first(),
      pictureUrl: ''
    };
  }

  function readCard(node, index, vSet) {
    var origin = $(node);
    if (origin.hasClass('lumio-prestige')) {
      return readLumioCard(origin, index, vSet);
    }
    if (!origin.hasClass('online-prestige--full') && !origin.hasClass('online-prestige--folder')) {
      return readClassicOnlineCard(origin, index);
    }

    var line = origin.find('.time-line').first();
    var hash = line.attr('data-hash') || '';
    var percent = 0;

    if (hash) {
      try { percent = Lampa.Timeline.view(hash).percent || 0; } catch (e) { percent = 0; }
    }
    if (!percent) {
      var raw = (line.children('div').first().attr('style') || '').match(/([\d.]+)%/);
      if (raw) percent = parseFloat(raw[1]) || 0;
    }

    var meta = [];
    origin.find('.online-prestige__info').children().each(function () {
      var part = $(this);
      if (part.hasClass('online-prestige-split')) return;
      var value = part.text().trim();
      if (value) meta.push(value);
    });
    if (!meta.length) {
      var plain = origin.find('.online-prestige__info').text().trim();
      if (plain) meta.push(plain);
    }

    var soon = soonCard(origin);

    return {
      origin: origin,
      index: index,
      folder: origin.hasClass('online-prestige--folder'),
      soon: soon,
      percent: percent,
      hash: hash,
      line: line,
      viewed: origin.find('.online-prestige__viewed').length > 0,
      num: digits(origin.find('.online-prestige__episode-number').text()) || index + 1,
      numbered: origin.find('.online-prestige__episode-number').length > 0,
      title: origin.find('.online-prestige__title').text().trim(),
      meta: meta,
      time: soon
        ? origin.find('.online-prestige__quality').text().trim()
        : (origin.find('.online-prestige__time').text().trim() ||
          (origin.hasClass('online-prestige--folder') ? '' : fallbackTime())),
      quality: soon ? '' : (origin.find('.online-prestige__quality').text().trim() ||
        (origin.hasClass('online-prestige--folder') ? '' : fallbackQuality(origin))),
      picture: origin.find('.online-prestige__img img, .online-prestige__folder img').first(),
      pictureUrl: ''
    };
  }

  function collect() {
    var list = [];
    var sel = cardSelector();
    var vMap = viewedSet();
    $(host).find(sel).each(function () {
      var el = $(this);
      if (el.closest('.nova-lumio-root').length) return;
      if (el.hasClass('torrent-item')) return;
      list.push(readCard(this, list.length, vMap));
    });
    return list;
  }

  function percentOf(item) {
    if (!item) return 0;
    var value = parseFloat(item.percent);
    return isNaN(value) || value < 0 ? 0 : value;
  }

  function isSeen(item) {
    if (!item) return false;
    if (item.viewed) return true;
    return percentOf(item) >= SEEN_PERCENT;
  }

  function isStarted(item) {
    var value = percentOf(item);
    return value > 0 && value < SEEN_PERCENT;
  }

  function seasonText(season) {
    var line = text('nova_season_progress', 'nova_lumio_season_progress')
      .replace('{seen}', season.seen).replace('{total}', season.total);
    if (season.seen < season.total) {
      line += ' \u00b7 ' + text('nova_season_left', 'nova_lumio_season_left')
        .replace('{left}', season.total - season.seen);
    }
    if (season.planned > season.total) {
      line += ' \u00b7 ' + text('nova_season_planned', 'nova_lumio_season_planned')
        .replace('{planned}', season.planned);
    }
    return line;
  }

  function seasonSeen(list) {
    var seen = 0;
    var total = 0;
    var planned = 0;
    list.forEach(function (item) {
      if (item.folder) return;
      planned++;
      if (item.soon) return;
      total++;
      if (isSeen(item)) seen++;
    });
    return { seen: seen, total: total, planned: planned };
  }

  function pickResume(full) {
    var i;
    if (!full || !full.length) return null;

    var list = full.filter(function (item) {
      return !item.soon && !item.folder;
    });
    if (!list.length) return null;

    if (!serial) {
      var bestMovie = null;
      for (i = 0; i < list.length; i++) {
        if (isSeen(list[i])) continue;
        if (list[i].percent > 0 && list[i].percent < SEEN_PERCENT) {
          if (!bestMovie || (list[i].updated || 0) > (bestMovie.updated || 0)) bestMovie = list[i];
        }
      }
      return bestMovie || list[0];
    }

    var bestStarted = null;
    var bestUpdated = 0;
    var lastStarted = null;
    for (i = 0; i < list.length; i++) {
      if (!isStarted(list[i])) continue;
      lastStarted = list[i];
      var upd = list[i].updated || 0;
      if (upd > 0 && upd >= bestUpdated) {
        bestUpdated = upd;
        bestStarted = list[i];
      }
    }
    if (bestStarted) return bestStarted;
    if (lastStarted) return lastStarted;
    for (i = 0; i < list.length; i++) {
      if (!isSeen(list[i])) return list[i];
    }
    return list[list.length - 1];
  }

  function freshItem() {
    for (var i = 0; i < items.length; i++) {
      if (!items[i].soon && !isSeen(items[i])) return items[i];
    }
    return null;
  }

  function nextItem(target) {
    if (!target) return null;
    var next = items[target.index + 1] || null;
    if (next && next.soon) return null;
    return next;
  }

  var resolvingStream = false;

  function play(item) {
    if (!item) return;
    if (!resolvingStream && typeof cancelStreamResolve === 'function') {
      try { cancelStreamResolve(); } catch (e) {}
    }
    try { item.origin.trigger('hover:enter'); } catch (e) {}
  }

  function itemSeasonNumber(item) {
    if (item && item.season > 0) return item.season;
    return seasonNumber();
  }

  function resolveLumioHash(item) {
    if (!item) return '';
    if (item.hash) return item.hash;
    try {
      if (!Lampa.Utils || typeof Lampa.Utils.hash !== 'function' || !movie) return '';
      var isTv = !!(movie.name || movie.number_of_seasons);
      if (isTv) {
        var serialName = movie.original_name || movie.original_title || movie.name || movie.title || movie.id || '';
        var seasonNum = itemSeasonNumber(item);
        var epNum = item.num || 0;
        if (!serialName || !seasonNum || !epNum) return '';
        return Lampa.Utils.hash([seasonNum, seasonNum > 10 ? ':' : '', epNum, serialName].join(''));
      }
      var movieName = movie.original_title || movie.original_name || movie.title || movie.name || movie.id || '';
      if (!movieName) return '';
      return Lampa.Utils.hash(movieName);
    } catch (e) {
      return '';
    }
  }

  function viewLumioTimeline(item, hash) {
    if (!hash || !Lampa.Timeline || typeof Lampa.Timeline.view !== 'function') return null;
    try {
      var meta = null;
      if (typeof Lampa.Timeline.link === 'function' && movie) {
        var isTv = !!(movie.name || movie.number_of_seasons);
        var sNum = isTv ? itemSeasonNumber(item) : 0;
        var eNum = isTv && item ? (item.num || 0) : 0;
        if (!isTv || (sNum > 0 && eNum > 0)) {
          meta = Lampa.Timeline.link(movie, sNum, eNum);
        }
      }
      return meta ? Lampa.Timeline.view(hash, meta) : Lampa.Timeline.view(hash);
    } catch (e) {
      try { return Lampa.Timeline.view(hash); } catch (err) { return null; }
    }
  }

  function resolveLumioBeholdHash(item) {
    if (!item) return '';
    if (item.beholdHash) return item.beholdHash;
    try {
      if (!Lampa.Utils || typeof Lampa.Utils.hash !== 'function' || !movie) return item.hash || '';
      var isTv = !!(movie.name || movie.number_of_seasons);
      var baseName = isTv
        ? (movie.original_name || movie.original_title || movie.name || movie.title || movie.id || '')
        : (movie.original_title || movie.original_name || movie.title || movie.name || movie.id || '');
      if (!baseName) return item.hash || '';
      var voiceName = item.voice || lumioActiveVoice() || item.title || '';
      if (isTv) {
        var seasonNum = itemSeasonNumber(item);
        var epNum = item.num || 0;
        if (!seasonNum || !epNum) return '';
        return Lampa.Utils.hash([seasonNum, seasonNum > 10 ? ':' : '', epNum, baseName, voiceName].join(''));
      }
      return Lampa.Utils.hash(baseName + voiceName);
    } catch (e) {
      return '';
    }
  }

  function markLumioItem(item, viewedArr) {
    if (!item) return;
    var hash = resolveLumioHash(item);
    var bhash = resolveLumioBeholdHash(item);
    if (hash) item.hash = hash;
    if (bhash) item.beholdHash = bhash;

    try {
      var viewed = viewedArr || cached('online_view', 5000, []);
      if (Array.isArray(viewed) && bhash && viewed.indexOf(bhash) === -1) {
        viewed.push(bhash);
        if (!viewedArr) save('online_view', viewed);
      }
    } catch (e) {}

    item.viewed = true;
    if (item.origin && item.origin.length) {
      try {
        var prog = item.origin.find('.lumio-prestige__progress').first();
        var bar = prog.find('i').first();
        prog.addClass('nexus-progress--visible nexus-progress--done');
        if (bar.length && item.percent < SEEN_PERCENT) bar.attr('style', 'width:100%');
      } catch (e) {}
    }
  }

  function unmarkLumioItem(item, viewedArr) {
    if (!item) return;
    var bhash = resolveLumioBeholdHash(item);
    if (bhash) item.beholdHash = bhash;

    try {
      var viewed = viewedArr || cached('online_view', 5000, []);
      if (Array.isArray(viewed) && bhash) {
        var idx = viewed.indexOf(bhash);
        if (idx !== -1) {
          viewed.splice(idx, 1);
          if (!viewedArr) save('online_view', viewed);
        }
      }
    } catch (e) {}

    item.viewed = false;
    if (item.percent >= SEEN_PERCENT) {
      item.percent = 0;
      item.updated = 0;
      var hash = resolveLumioHash(item);
      if (hash && Lampa.Timeline && typeof Lampa.Timeline.update === 'function') {
        try {
          var cur = (typeof Lampa.Timeline.view === 'function' ? Lampa.Timeline.view(hash) : null) || {};
          Lampa.Timeline.update({ hash: hash, percent: 0, time: 0, duration: cur.duration || 0 });
        } catch (e) {}
      }
      item.line = $('<div class="time-line"><div style="width:0%"></div></div>');
    }
    if (item.origin && item.origin.length) {
      try {
        var prog = item.origin.find('.lumio-prestige__progress').first();
        prog.removeClass('nexus-progress--done');
        if (!item.percent) {
          prog.removeClass('nexus-progress--visible');
          var bar = prog.find('i').first();
          if (bar.length) bar.attr('style', 'width:0%');
        }
      } catch (e) {}
    }
  }

  function batchMarkLumioItems(list, mark) {
    if (!list || !list.length) return;
    var viewed = cached('online_view', 5000, []);
    if (!Array.isArray(viewed)) viewed = [];
    for (var i = 0; i < list.length; i++) {
      if (!list[i]) continue;
      if (mark) markLumioItem(list[i], viewed);
      else unmarkLumioItem(list[i], viewed);
    }
    save('online_view', viewed);
  }

  function timeclearLumioItem(item, vSet) {
    if (!item) return;
    var prevPercent = item.percent || 0;
    var hash = resolveLumioHash(item);
    if (hash) item.hash = hash;
    item.percent = 0;
    item.updated = 0;
    var bhash = resolveLumioBeholdHash(item);
    var vMap = vSet || viewedSet();
    var inViewed = !!(bhash && vMap[bhash]);
    item.viewed = inViewed;

    if (hash && Lampa.Timeline && typeof Lampa.Timeline.update === 'function') {
      var curTl = viewLumioTimeline(item, hash);
      var hasTl = !!(curTl && ((curTl.percent || 0) > 0 || (curTl.time || 0) > 0 || (curTl.duration || 0) > 0));
      if (hasTl || prevPercent > 0) {
        try {
          Lampa.Timeline.update({ hash: hash, percent: 0, time: 0, duration: 0 });
        } catch (e) {}
      }
    }
    if (item.origin && item.origin.length) {
      try {
        var prog = item.origin.find('.lumio-prestige__progress').first();
        var bar = prog.find('i').first();
        if (inViewed) {
          prog.addClass('nexus-progress--visible nexus-progress--done');
        } else {
          prog.removeClass('nexus-progress--visible nexus-progress--done');
          if (bar.length) bar.attr('style', 'width:0%');
        }
      } catch (e) {}
    }
    item.line = $('<div class="time-line"><div style="width:0%"></div></div>');
  }

  function runLumioPlayerAs(item, playerName) {
    if (!item || !item.origin || !item.origin.length) return;
    if (window.Lampa && Lampa.Player && typeof Lampa.Player.runas === 'function') {
      try {
        Lampa.Player.runas(playerName);
        play(item);
        return;
      } catch (e) {}
    }
    play(item);
  }

  var cancelStreamResolve = null;

  function resolveLumioStreamUrl(item, callback) {
    if (typeof cancelStreamResolve === 'function') {
      try { cancelStreamResolve(); } catch (e) {}
      cancelStreamResolve = null;
    }
    if (!item || !item.origin || !item.origin.length || !window.Lampa || !Lampa.Player || typeof Lampa.Player.play !== 'function') {
      if (callback) callback(null);
      return;
    }

    var origPlay = Lampa.Player.play;
    var origPlaylist = Lampa.Player.playlist;
    var done = false;
    var timerId = null;

    function restorePlayer() {
      if (done) return;
      done = true;
      clearTimeout(timerId);
      if (cancelStreamResolve === restorePlayer) cancelStreamResolve = null;
      try { if (Lampa.Player.play === interceptPlay) Lampa.Player.play = origPlay; } catch (e) {}
      try { if (origPlaylist && Lampa.Player.playlist === interceptPlaylist) Lampa.Player.playlist = origPlaylist; } catch (e) {}
    }
    cancelStreamResolve = restorePlayer;

    function interceptPlaylist() {
      if (done && typeof origPlaylist === 'function') return origPlaylist.apply(this, arguments);
    }

    function interceptPlay(playData) {
      if (done) return origPlay.apply(this, arguments);
      clearTimeout(timerId);
      try { if (Lampa.Player.play === interceptPlay) Lampa.Player.play = origPlay; } catch (e) {}
      setTimeout(restorePlayer, 0);
      try {
        if (Lampa.Loading && typeof Lampa.Loading.stop === 'function') Lampa.Loading.stop();
      } catch (e) {}
      if (callback) {
        callback({
          file: playData && playData.url ? String(playData.url) : '',
          quality: (playData && playData.quality && typeof playData.quality === 'object' && Object.keys(playData.quality).length) ? playData.quality : null
        });
      }
    }

    try {
      Lampa.Player.play = interceptPlay;
      if (typeof origPlaylist === 'function') Lampa.Player.playlist = interceptPlaylist;
    } catch (e) {
      restorePlayer();
      if (callback) callback(null);
      return;
    }

    timerId = setTimeout(function () {
      restorePlayer();
      if (callback) callback(null);
    }, 10000);
    resolvingStream = true;
    try { play(item); } finally { resolvingStream = false; }
  }

  function copyLinkWithQualityPicker(extra, activeCtrl) {
    var restore = function () {
      try { Lampa.Controller.toggle(activeCtrl || 'content'); } catch (e) {}
    };
    var doCopy = function (url) {
      if (!url || !Lampa.Utils || typeof Lampa.Utils.copyTextToClipboard !== 'function') {
        try { if (Lampa.Noty) Lampa.Noty.show(text('copy_error', 'nova_lumio_unknown')); } catch (e) {}
        return;
      }
      try {
        Lampa.Utils.copyTextToClipboard(String(url), function () {
          try { if (Lampa.Noty) Lampa.Noty.show(text('copy_secuses', 'nova_lumio_copied')); } catch (e) {}
        }, function () {
          try { if (Lampa.Noty) Lampa.Noty.show(text('copy_error', 'nova_lumio_unknown')); } catch (e) {}
        });
      } catch (e) {}
    };

    if (!extra || (!extra.file && !extra.quality)) {
      try { if (Lampa.Noty) Lampa.Noty.show(text('copy_error', 'nova_lumio_unknown')); } catch (e) {}
      return;
    }
    if (extra.quality) {
      var qual = [];
      for (var q in extra.quality) {
        if (extra.quality.hasOwnProperty(q) && extra.quality[q]) {
          qual.push({ title: q, file: extra.quality[q] });
        }
      }
      if (qual.length > 1) {
        try {
          Lampa.Select.show({
            title: text('settings_server_links', 'nova_lumio_copy_link'),
            items: qual,
            onBack: restore,
            onSelect: function (b) {
              restore();
              if (b && b.file) doCopy(b.file);
            }
          });
          return;
        } catch (e) {}
      } else if (qual.length === 1) {
        return doCopy(qual[0].file);
      }
    }
    doCopy(extra.file);
  }

  function openLumioCardMenu(item) {
    if (!item) return;
    var activeCtrl;
    try { activeCtrl = Lampa.Controller.enabled().name; } catch (e) { activeCtrl = 'content'; }

    var restore = function () {
      try { Lampa.Controller.toggle(activeCtrl || 'content'); } catch (e) {}
      if (item.card && item.card.length) {
        try { focusNode(item.card, true); } catch (e) {}
      }
    };

    if (item.folder) {
      var folderMenu = [{ title: label('nova_lumio_open_folder'), open_folder: true }];
      var folderVoice = item.voice || item.title || '';
      try {
        if (Lampa.Account && typeof Lampa.Account.logged === 'function' && Lampa.Account.logged() &&
            typeof Lampa.Account.subscribeToTranslation === 'function' && serial && folderVoice) {
          folderMenu.push({ title: text('lampac_voice_subscribe', 'nova_lumio_voice_sub_action'), subscribe: true });
        }
      } catch (e) {}
      try {
        Lampa.Select.show({
          title: text('title_action', 'nova_lumio_action'),
          items: folderMenu,
          onBack: restore,
          onSelect: function (a) {
            restore();
            if (!a) return;
            if (a.open_folder) {
              play(item);
            } else if (a.subscribe) {
              try {
                Lampa.Account.subscribeToTranslation({
                  card: movie,
                  season: seasonNumber() || 1,
                  episode: 1,
                  voice: folderVoice
                }, function () {
                  try { if (Lampa.Noty) Lampa.Noty.show(text('lampac_voice_success', 'nova_lumio_voice_sub_ok')); } catch (e) {}
                }, function () {
                  try { if (Lampa.Noty) Lampa.Noty.show(text('lampac_voice_error', 'nova_lumio_voice_sub_err')); } catch (e) {}
                });
              } catch (e) {}
            }
          }
        });
      } catch (e) {}
      return;
    }

    var menu = [];
    var launchPrefix = tr('player_lauch') || 'Запустить плеер';

    try {
      if (Lampa.Platform && typeof Lampa.Platform.is === 'function') {
        if (Lampa.Platform.is('webos')) {
          menu.push({ title: launchPrefix + ' - Webos', player: 'webos' });
        }
        if (Lampa.Platform.is('android')) {
          menu.push({ title: launchPrefix + ' - Android', player: 'android' });
        }
      }
    } catch (e) {}

    menu.push({ title: launchPrefix + ' - Lampa', player: 'lampa' });

    menu.push({ title: text('lampac_video', 'nova_lumio_video_sep'), separator: true });
    menu.push({ title: text('torrent_parser_label_title', 'nova_lumio_mark'), mark: true });
    menu.push({ title: text('torrent_parser_label_cancel_title', 'nova_lumio_unmark'), unmark: true });
    menu.push({ title: text('time_reset', 'nova_lumio_reset_time'), timeclear: true });
    menu.push({ title: text('copy_link', 'nova_lumio_copy_link'), copylink: true });

    var lastReleasedEp = 0;
    if (serial && items && items.length) {
      for (var epI = 0; epI < items.length; epI++) {
        var epIt = items[epI];
        if (!epIt || epIt.folder || epIt.soon) continue;
        if (epIt.num > lastReleasedEp) lastReleasedEp = epIt.num;
      }
    }

    var ctxParams = {
      html: item.origin,
      element: {
        title: item.title,
        season: serial ? (itemSeasonNumber(item) || 1) : undefined,
        episode: serial ? item.num : undefined,
        translate_voice: item.voice || lumioActiveVoice() || '',
        translate_episode_end: serial ? (lastReleasedEp || item.num || 1) : undefined,
        mark: function () { markLumioItem(item); refreshMarks(); },
        unmark: function () { unmarkLumioItem(item); refreshMarks(); },
        timeclear: function () { timeclearLumioItem(item); refreshMarks(); }
      },
      onClearAllMark: function () {
        batchMarkLumioItems(items || [], false);
        refreshMarks();
      },
      onClearAllTime: function () {
        var list = items || [];
        var vMap = viewedSet();
        for (var i = 0; i < list.length; i++) {
          if (!list[i] || list[i].folder || list[i].soon) continue;
          timeclearLumioItem(list[i], vMap);
        }
        refreshMarks();
      }
    };

    try {
      if (window.lampac_online_context_menu && typeof window.lampac_online_context_menu.push === 'function') {
        window.lampac_online_context_menu.push(menu, null, ctxParams);
      }
    } catch (e) {}

    menu.push({ title: text('more', 'nova_lumio_more_sep'), separator: true });

    try {
      if (Lampa.Account && typeof Lampa.Account.logged === 'function' && Lampa.Account.logged() &&
          typeof Lampa.Account.subscribeToTranslation === 'function' && serial && ctxParams.element.translate_voice) {
        menu.push({ title: text('lampac_voice_subscribe', 'nova_lumio_voice_sub_action'), subscribe: true });
      }
    } catch (e) {}

    if (serial && !item.folder && item.index > 0) {
      menu.push({ title: label('nova_lumio_mark_upto'), markupto: true });
    }

    menu.push({ title: text('lampac_clear_all_marks', 'nova_lumio_clear_marks'), clearallmark: true });
    menu.push({ title: text('lampac_clear_all_timecodes', 'nova_lumio_clear_times'), timeclearall: true });

    try {
      Lampa.Select.show({
        title: text('title_action', 'nova_lumio_action'),
        items: menu,
        onBack: restore,
        onSelect: function (a) {
          try {
            if (!a) return restore();
            if (a.mark) ctxParams.element.mark();
            if (a.unmark) ctxParams.element.unmark();
            if (a.timeclear) ctxParams.element.timeclear();
            if (a.markupto) {
              var mList = items || [];
              var toMark = [];
              for (var mi = 0; mi <= item.index && mi < mList.length; mi++) {
                if (mList[mi] && !mList[mi].folder && !mList[mi].soon) toMark.push(mList[mi]);
              }
              batchMarkLumioItems(toMark, true);
              refreshMarks();
            }
            if (a.clearallmark) ctxParams.onClearAllMark();
            if (a.timeclearall) ctxParams.onClearAllTime();
            try {
              if (window.lampac_online_context_menu && typeof window.lampac_online_context_menu.onSelect === 'function') {
                window.lampac_online_context_menu.onSelect(a, ctxParams);
              }
            } catch (err) {}

            restore();

            if (a.player) {
              runLumioPlayerAs(item, a.player);
            } else if (a.copylink) {
              resolveLumioStreamUrl(item, function (extra) {
                copyLinkWithQualityPicker(extra, activeCtrl);
              });
            } else if (a.subscribe) {
              try {
                Lampa.Account.subscribeToTranslation({
                  card: movie,
                  season: ctxParams.element.season,
                  episode: ctxParams.element.translate_episode_end,
                  voice: ctxParams.element.translate_voice
                }, function () {
                  try { if (Lampa.Noty) Lampa.Noty.show(text('lampac_voice_success', 'nova_lumio_voice_sub_ok')); } catch (e) {}
                }, function () {
                  try { if (Lampa.Noty) Lampa.Noty.show(text('lampac_voice_error', 'nova_lumio_voice_sub_err')); } catch (e) {}
                });
              } catch (e) {}
            }
          } catch (e) {}
        }
      });
    } catch (e) {}
  }

  function longPress(item) {
    if (!item) return;
    if (item.origin && item.origin.hasClass('lumio-prestige')) {
      return openLumioCardMenu(item);
    }
    try { item.origin.trigger('hover:long'); } catch (e) {}
  }

  function ownArt(item) {
    if (!item) return '';
    if (item.pictureUrl) return item.pictureUrl;
    if (!item.picture || !item.picture.length) return '';
    var node = item.picture[0];
    var src = '';
    try { src = node.getAttribute('src') || ''; } catch (e) { src = ''; }
    return src === 'undefined' ? '' : src;
  }

  function paintThumb(thumb, art, fallback) {
    if (!thumb || !thumb.length) return;
    var img = thumb.find('img')[0];
    if (!art || !img) return;
    if (img.getAttribute && img.getAttribute('src') === art && thumb.hasClass('nl-card__thumb--loaded')) {
      if (fallback) thumb.addClass('nl-card__thumb--fallback');
      else thumb.removeClass('nl-card__thumb--fallback');
      return;
    }

    var seq = (img._novaSeq || 0) + 1;
    img._novaSeq = seq;

    function reveal() {
      if (img._novaSeq !== seq) return;
      if (fallback) thumb.addClass('nl-card__thumb--fallback');
      else thumb.removeClass('nl-card__thumb--fallback');
      thumb.addClass('nl-card__thumb--loaded');
    }

    function tryFallback() {
      if (img._novaSeq !== seq) return;
      if (!fallback && !img._novaFbTried) {
        img._novaFbTried = true;
        var fb = fallbackArt();
        if (fb && fb !== art) {
          paintThumb(thumb, fb, true);
          return;
        }
      }
      thumb.removeClass('nl-card__thumb--fallback');
    }

    // If an image is already visible on this thumb, pre-decode off-screen before swapping src (zero tearing/flash)
    if (thumb.hasClass('nl-card__thumb--loaded') && typeof Image === 'function') {
      var pre = new Image();
      var preHandled = false;
      var onPreLoad = function () {
        if (preHandled) return;
        preHandled = true;
        pre.onload = null;
        pre.onerror = null;
        if (img._novaSeq !== seq) return;
        img._novaFbTried = !!fallback;
        img.onload = null;
        img.onerror = null;
        img.src = art;
        reveal();
      };
      var onPreErr = function () {
        if (preHandled) return;
        preHandled = true;
        pre.onload = null;
        pre.onerror = null;
        tryFallback();
      };
      try { pre.decoding = 'async'; } catch (e) {}
      pre.onload = onPreLoad;
      pre.onerror = onPreErr;
      pre.src = art;
      if (pre.complete && pre.naturalWidth > 0) onPreLoad();
      return;
    }

    img._novaFbTried = !!fallback;
    try { img.decoding = 'async'; } catch (e) {}
    if (fallback) thumb.addClass('nl-card__thumb--fallback');
    else thumb.removeClass('nl-card__thumb--fallback');

    var imgHandled = false;
    img.onload = function () {
      if (imgHandled) return;
      imgHandled = true;
      img.onload = null;
      img.onerror = null;
      if (img._novaSeq !== seq) return;
      if (!liteMode() && typeof img.decode === 'function') {
        var settled = false;
        var finish = function () {
          if (settled) return;
          settled = true;
          clearTimeout(decTimer);
          reveal();
        };
        var decTimer = setTimeout(finish, 220);
        try {
          img.decode().then(finish, finish);
          return;
        } catch (e) {
          clearTimeout(decTimer);
        }
      }
      reveal();
    };
    img.onerror = function () {
      if (imgHandled) return;
      imgHandled = true;
      img.onload = null;
      img.onerror = null;
      tryFallback();
    };
    img.src = art;
    if (img.complete && img.naturalWidth > 0) {
      imgHandled = true;
      img.onload = null;
      img.onerror = null;
      reveal();
    }
  }

  var card_watchers = [];

  function registerCardWatcher(stopFn) {
    if (typeof stopFn === 'function') card_watchers.push(stopFn);
  }

  function stopCardWatchers() {
    for (var i = 0; i < card_watchers.length; i++) {
      try { card_watchers[i](); } catch (e) {}
    }
    card_watchers = [];
  }

  function cardWatchersCount() {
    return card_watchers.length;
  }

  function watchThumb(item, thumb) {
    if (!item || !thumb || !thumb.length) return;
    var imgNode = (item.picture && item.picture.length) ? item.picture[0] : null;
    var mediaEl = (item.origin && item.origin.length) ? item.origin.find('.lumio-prestige__media').first() : null;
    if (!imgNode && mediaEl && mediaEl.length && mediaEl.hasClass('lumio-prestige__media--episode')) return;
    var mediaNode = (mediaEl && mediaEl.length) ? mediaEl[0] : null;
    if (!imgNode && !mediaNode) return;

    var done = false;
    var observer = null;
    var timer = null;
    var tries = 0;

    function stop() {
      if (done) return;
      done = true;
      if (observer) {
        try { observer.disconnect(); } catch (e) {}
        observer = null;
      }
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    }

    function take() {
      if (done) return true;
      if (tries > 0 && (!thumb[0] || !document.body || !document.body.contains(thumb[0]))) {
        stop();
        return true;
      }
      var src = '';
      if (imgNode) {
        try { src = imgNode.getAttribute('src') || ''; } catch (e) { src = ''; }
      }
      if ((!src || src === 'undefined') && mediaEl && mediaEl.length) {
        src = extractBgUrl(mediaEl);
      }
      if (!src || src === 'undefined') return false;
      stop();
      item.pictureUrl = src;
      paintThumb(thumb, src, false);
      return true;
    }

    if (take()) return;

    try {
      if (window.MutationObserver) {
        observer = new MutationObserver(function () { take(); });
        if (imgNode) observer.observe(imgNode, { attributes: true, attributeFilter: ['src'] });
        if (mediaNode) observer.observe(mediaNode, { attributes: true, attributeFilter: ['style'] });
      }
    } catch (e) {
      observer = null;
    }

    var stepMs = observer ? 400 : (liteMode() ? 180 : 80);
    var maxTries = observer ? 12 : (liteMode() ? 30 : 65);
    timer = setInterval(function () {
      tries++;
      if (take()) return;
      if (tries >= maxTries) stop();
    }, stepMs);
    registerCardWatcher(stop);
  }

  function watchNumber(item, slot) {
    if (!item || item.numbered || !item.origin || !slot || !slot.length) return;
    var done = false;
    var timer = null;
    var tries = 0;

    function stop() {
      if (done) return;
      done = true;
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    }

    function take() {
      if (done) return true;
      if (tries > 0 && (!slot[0] || !document.body || !document.body.contains(slot[0]))) {
        stop();
        return true;
      }
      var value = 0;
      try {
        value = digits(item.origin.find('.online-prestige__episode-number,.lumio-prestige__episode-mark b').first().text());
      } catch (e) { value = 0; }
      if (!value) return false;
      stop();
      item.num = value;
      item.numbered = true;
      slot.text(episodeNumber(value));
      try {
        var epMeta = getCachedEpisodeMeta(item);
        if (epMeta && item.card && item.card.length) applyEpisodeMetaToCard(item, item.card, epMeta);
      } catch (e) {}
      return true;
    }

    if (take()) return;

    var stepMs = liteMode() ? 220 : 120;
    var maxTries = liteMode() ? 28 : 50;
    timer = setInterval(function () {
      tries++;
      if (take()) return;
      if (tries >= maxTries) stop();
    }, stepMs);
    registerCardWatcher(stop);
  }

  function syncCardBadges(item) {
    if (!item || item.folder || item.soon || !item.origin || !item.origin.length || !item.card || !item.card.length) return false;
    if (!item.origin.hasClass('lumio-prestige')) return false;
    var qualityChanged = false;
    try {
      var rawBadge = item.origin.find('.lumio-prestige__badge').text().trim();
      var infoTxt = item.origin.find('.lumio-prestige__info').text().trim();
      var audioTxt = item.origin.find('.lumio-prestige__audio').text().trim();

      var nextQ = shortQuality(rawBadge) || shortQuality(infoTxt) || '';
      if (nextQ !== item.quality) {
        item.quality = nextQ;
        qualityChanged = true;
        var side = item.card.find('.nl-card__side');
        var qEl = side.find('.nl-card__quality');
        if (nextQ) {
          if (!qEl.length && side.length) {
            qEl = $('<div class="nl-card__quality nl-badge"></div>');
            side.prepend(qEl);
          }
          if (qEl.length) qEl.addClass('nl-badge').text(nextQ);
        } else if (qEl.length) {
          qEl.remove();
        }
      }

      var metaChanged = false;
      function replaceSlot(prevVal, nextVal) {
        if (!nextVal || nextVal === prevVal) return false;
        var idx = prevVal ? item.meta.indexOf(prevVal) : -1;
        if (idx !== -1) item.meta[idx] = nextVal;
        else if (item.meta.indexOf(nextVal) === -1) item.meta.push(nextVal);
        return true;
      }
      if (infoTxt && replaceSlot(item._infoMeta, infoTxt)) {
        item._infoMeta = infoTxt;
        metaChanged = true;
      }
      if (audioTxt && replaceSlot(item._audioMeta, audioTxt)) {
        item._audioMeta = audioTxt;
        metaChanged = true;
      }
      if (metaChanged) {
        renderCardMeta(item, item.card);
      }
    } catch (e) {}
    return qualityChanged;
  }

  function watchHostBadges() {
    if (!host || !window.MutationObserver || !items || !items.length) return;
    var done = false;
    var obs = null;
    var flushTimer = null;

    function stop() {
      if (done) return;
      done = true;
      if (obs) { try { obs.disconnect(); } catch (e) {} obs = null; }
      if (flushTimer) { clearTimeout(flushTimer); flushTimer = null; }
    }

    function flush() {
      flushTimer = null;
      if (done || !inSkin()) return;
      var anyQuality = false;
      for (var i = 0; i < items.length; i++) {
        if (items[i] && items[i].card && syncCardBadges(items[i])) anyQuality = true;
      }
      if (anyQuality) {
        try {
          if (!nav) {
            var curSrc = null;
            (groups.sort || []).forEach(function (entry) {
              if (entry.selected) curSrc = entry;
            });
            var srcKey = curSrc ? (curSrc.source || curSrc.title) : '';
            if (srcKey) {
              var bestQ = '';
              for (var qi = 0; qi < items.length; qi++) {
                var qIt = items[qi];
                if (!qIt || qIt.folder || qIt.soon) continue;
                var qLbl = shortQuality(qIt.quality);
                if ((QUALITY_RANK[qLbl] || 0) > (QUALITY_RANK[bestQ] || 0)) bestQ = qLbl;
              }
              rememberQuality(srcKey, bestQ, true);
              if (ui.rows) {
                var srcChips = ui.rows.find('[data-nl-focus="source"]').add(findByAttr(ui.rows, 'data-nl-src', srcKey));
                srcChips.each(function () {
                  var c = $(this);
                  var b = c.find('.nl-chip__badge');
                  if (bestQ) {
                    if (b.length) b.text(bestQ);
                    else c.prepend($('<span class="nl-chip__badge"></span>').text(bestQ));
                  } else if (b.length) {
                    b.remove();
                  }
                });
              }
            }
          }
        } catch (e) {}
        try { buildHero(); } catch (e) {}
      }
    }

    try {
      obs = new MutationObserver(function (records) {
        if (done) return;
        for (var i = 0; i < records.length; i++) {
          var t = records[i].target;
          if (!t) continue;
          var el = t.nodeType === 1 ? t : t.parentNode;
          if (!el || $(el).closest('.nova-lumio-root').length) continue;
          if (!flushTimer) flushTimer = setTimeout(flush, liteMode() ? 250 : 120);
          return;
        }
      });
      obs.observe(host, { childList: true, subtree: true, characterData: true });
      registerCardWatcher(stop);
    } catch (e) {}
  }

  function metaFlat(value) {
    return String(value == null ? '' : value)
      .replace(/\s+/g, ' ')
      .replace(/[\s.,;:\u00b7\u25cf|-]+$/, '')
      .trim()
      .toLowerCase();
  }

  function renderCardMeta(item, card) {
    if (!item || !card || !card.length) return;
    var head = item._epName || item.title || (movie && (movie.title || movie.name)) || '';
    var meta = metaTrim(item.meta, head);
    if (item.percent > 0 && item.percent < SEEN_PERCENT && item.time) {
      var totalSec = item._epRuntimeSec || digitsTime(item.time);
      var left = Math.round((100 - item.percent) / 100 * totalSec);
      if (left > 0) {
        var leftTxt = runtimeText(left);
        if (leftTxt) meta.push(text('nova_left', 'nova_lumio_left') + ' ' + leftTxt);
      }
    }
    card.find('.nl-card__meta').html(meta.map(function (part) {
      return '<span>' + esc(part) + '</span>';
    }).join('<span class="nl-dot">\u25cf</span>'));
  }

  function metaTrim(list, head) {
    var mark = metaFlat(head);
    var seen = {};
    var out = [];
    (list || []).forEach(function (part) {
      var flat = metaFlat(part);
      if (!flat) return;
      if (mark && flat === mark) return;
      if (seen[flat]) return;
      seen[flat] = true;
      out.push(part);
    });
    return out;
  }

  var SEASON_EP_STORE_KEY = 'nova_lumio_ep_meta_v1';
  var SEASON_EP_TTL = 7 * 24 * 60 * 60 * 1000;
  var season_ep_cache = {};
  var season_ep_pending = {};

  function seasonEpCacheKey(seasonNum) {
    var id = tmdbId() || (movie && (movie.id || movie.original_name || movie.name)) || '';
    if (!id || !seasonNum) return '';
    return String(id) + ':' + String(seasonNum);
  }

  function readSeasonEpStore(key) {
    if (!key) return null;
    if (season_ep_cache[key]) return season_ep_cache[key];
    try {
      var box = cached(SEASON_EP_STORE_KEY, 120, {});
      var rec = box[key];
      if (rec && rec.m && (Date.now() - (rec.t || 0) < SEASON_EP_TTL)) {
        season_ep_cache[key] = rec.m;
        return rec.m;
      }
    } catch (e) {}
    return null;
  }

  function writeSeasonEpStore(key, map) {
    if (!key || !map) return;
    season_ep_cache[key] = map;
    try {
      var box = cached(SEASON_EP_STORE_KEY, 120, {});
      box[key] = { t: Date.now(), m: map };
      var keys = Object.keys(box);
      if (keys.length > 60) {
        keys.sort(function (a, b) { return ((box[b] && box[b].t) || 0) - ((box[a] && box[a].t) || 0); });
        var trimmed = {};
        for (var i = 0; i < 60; i++) trimmed[keys[i]] = box[keys[i]];
        box = trimmed;
      }
      save(SEASON_EP_STORE_KEY, box);
    } catch (e) {}
  }

  function isGenericEpisodeTitle(title) {
    var s = String(title || '').trim();
    if (!s) return true;
    return /^(?:серия|серія|episode|ep\.?|e|выпуск|часть|part)\s*#?\d+$/i.test(s) ||
      /^\d+\s*(?:серия|серія|episode|ep\.?)$/i.test(s) ||
      /^s\d+\s*e\d+$/i.test(s);
  }

  function parseSeasonEpisodesPayload(seasonObj) {
    var map = {};
    var eps = seasonObj && Array.isArray(seasonObj.episodes) ? seasonObj.episodes : [];
    var stillSize = liteMode() ? 'w300' : 'w500';
    for (var i = 0; i < eps.length; i++) {
      var ep = eps[i];
      if (!ep || !ep.episode_number) continue;
      var num = parseInt(ep.episode_number, 10) || 0;
      if (!num) continue;
      var stillUrl = ep.still_path ? image(ep.still_path, stillSize) : '';
      if (!stillUrl && ep.still_path && /^\/[\w\-.]+\.(?:jpe?g|png|webp)$/i.test(String(ep.still_path))) {
        stillUrl = 'https://image.tmdb.org/t/p/' + stillSize + ep.still_path;
      }
      map[num] = {
        still: stillUrl || '',
        name: ep.name ? String(ep.name).trim() : '',
        runtime: parseInt(ep.runtime, 10) || 0
      };
    }
    return map;
  }

  function getCachedEpisodeMeta(item) {
    if (!item || item.folder || !serial) return null;
    var sNum = itemSeasonNumber(item);
    var eNum = item.num || 0;
    if (!sNum || !eNum) return null;
    var key = seasonEpCacheKey(sNum);
    var map = key ? readSeasonEpStore(key) : null;
    return (map && map[eNum]) ? map[eNum] : null;
  }

  function applyEpisodeMetaToCard(item, card, ep) {
    if (!item || !card || !card.length || !ep) return;
    if (ep.still && !ownArt(item)) {
      item._epStill = ep.still;
      var epThumb = card.find('.nl-card__thumb');
      var epImg = epThumb.find('img')[0];
      if (!epImg || epImg.getAttribute('src') !== ep.still || !epThumb.hasClass('nl-card__thumb--loaded')) {
        paintThumb(epThumb, ep.still, false);
      }
    }
    if (ep.name && isGenericEpisodeTitle(item.title) && ep.name !== item.title) {
      item._epName = ep.name;
      card.find('.nl-card__title').text(ep.name);
    }
    if (ep.runtime > 0 && !item.time) {
      var rt = runtimeText(ep.runtime * 60);
      if (rt) {
        item.time = rt;
        item._epRuntimeSec = ep.runtime * 60;
        card.find('.nl-card__time').text(rt);
        if (item.percent > 0 && item.percent < SEEN_PERCENT) {
          renderCardMeta(item, card);
        }
      }
    }
  }

  function loadSeasonEpisodes(seasonNum, done) {
    if (!seasonNum || !movie) return;
    var key = seasonEpCacheKey(seasonNum);
    if (!key) return;
    var cachedMap = readSeasonEpStore(key);
    if (cachedMap) {
      if (done) done(cachedMap);
      return;
    }
    if (season_ep_pending[key]) {
      if (done) season_ep_pending[key].push(done);
      return;
    }
    season_ep_pending[key] = done ? [done] : [];

    var finished = false;
    var directStarted = false;
    var raceTimer = null;
    function finish(map) {
      if (finished) return;
      finished = true;
      if (raceTimer) { clearTimeout(raceTimer); raceTimer = null; }
      var cbs = season_ep_pending[key] || [];
      delete season_ep_pending[key];
      var validMap = (map && Object.keys(map).length) ? map : null;
      if (validMap) {
        writeSeasonEpStore(key, validMap);
      }
      for (var i = 0; i < cbs.length; i++) {
        try { cbs[i](validMap); } catch (e) {}
      }
    }

    function tryTmdbDirect() {
      if (directStarted || finished) return;
      directStarted = true;
      var id = tmdbId();
      var api = null;
      try { api = Lampa.Api && Lampa.Api.sources && Lampa.Api.sources.tmdb; } catch (e) { api = null; }
      if (!id || !api || typeof api.get !== 'function') return finish(null);
      try {
        api.get('tv/' + id + '/season/' + seasonNum, {}, function (data) {
          finish(parseSeasonEpisodesPayload(data));
        }, function () {
          finish(null);
        });
      } catch (e) {
        finish(null);
      }
    }

    try {
      if (Lampa.Api && typeof Lampa.Api.seasons === 'function' && movie.id) {
        raceTimer = setTimeout(tryTmdbDirect, 1200);
        Lampa.Api.seasons(movie, [seasonNum], function (result) {
          var seasonObj = result && result[String(seasonNum)];
          var map = parseSeasonEpisodesPayload(seasonObj);
          if (map && Object.keys(map).length) finish(map);
          else tryTmdbDirect();
        });
        return;
      }
    } catch (e) {}
    tryTmdbDirect();
  }

  function fillMissingFallbacks(wantId, sNum) {
    if (!inSkin()) return;
    var curId = tmdbId() || (movie && movie.id) || '';
    if (String(curId) !== String(wantId) || seasonNumber() !== sNum) return;
    var fb = fallbackArt();
    if (!fb) return;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (!it || it.folder || !it.card || !it.card.length) continue;
      if (ownArt(it) || it._epStill) continue;
      var th = it.card.find('.nl-card__thumb');
      if (th.length && !th.hasClass('nl-card__thumb--loaded')) {
        paintThumb(th, fb, true);
      }
    }
  }

  function applyEpisodeMapToItems(epMap, wantId, sNum) {
    if (!inSkin()) return;
    var curId = tmdbId() || (movie && movie.id) || '';
    if (String(curId) !== String(wantId) || seasonNumber() !== sNum) return;
    var fb = fallbackArt();
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (!it || it.folder || !it.card || !it.card.length) continue;
      var ep = epMap && epMap[it.num];
      if (ep) applyEpisodeMetaToCard(it, it.card, ep);
      if (!ownArt(it) && !it._epStill && fb) {
        var th = it.card.find('.nl-card__thumb');
        if (th.length && !th.hasClass('nl-card__thumb--loaded')) {
          paintThumb(th, fb, true);
        }
      }
    }
  }

  function enrichSeasonEpisodes() {
    if (!serial || nav || !items || !items.length || !movie) return;
    var sNum = seasonNumber();
    if (!sNum) return;
    var wantId = tmdbId() || (movie && movie.id) || '';
    var key = seasonEpCacheKey(sNum);
    if (!key) {
      fillMissingFallbacks(wantId, sNum);
      return;
    }

    var cachedMap = readSeasonEpStore(key);
    if (cachedMap) {
      applyEpisodeMapToItems(cachedMap, wantId, sNum);
      return;
    }

    var done = false;
    var fbTimer = setTimeout(function () {
      fbTimer = null;
      if (!done) fillMissingFallbacks(wantId, sNum);
    }, 450);

    registerCardWatcher(function () {
      done = true;
      if (fbTimer) {
        clearTimeout(fbTimer);
        fbTimer = null;
      }
    });

    loadSeasonEpisodes(sNum, function (epMap) {
      if (done) return;
      done = true;
      if (fbTimer) {
        clearTimeout(fbTimer);
        fbTimer = null;
      }
      applyEpisodeMapToItems(epMap, wantId, sNum);
    });
  }

  function buildCard(item, grid, seasonEpMap, seasonHasKey) {
    var eager = (item && item.index < 12);
    var imgAttrs = eager
      ? ('decoding="async" loading="eager"' + (item.index < 4 ? ' fetchpriority="high"' : ''))
      : 'decoding="async" loading="lazy"';
    var card = $('<div class="nl-card selector">' +
      '<div class="nl-card__thumb"><img alt="" ' + imgAttrs + '><div class="nl-card__num"><span></span></div><div class="nl-card__line"></div></div>' +
      '<div class="nl-card__body"><div class="nl-card__title"></div><div class="nl-card__meta"></div></div>' +
      '<div class="nl-card__side"><div class="nl-card__quality"></div><div class="nl-card__time"></div></div>' +
      '</div>');

    if (!serial && !item.folder) card.addClass('nl-card--file');

    var thumb = card.find('.nl-card__thumb');
    var body = card.find('.nl-card__body');

    var head = item.title || movie.title || movie.name || '';
    card.find('.nl-card__title').text(head);
    renderCardMeta(item, card);

    if (serial && !item.folder) {
      var slot = card.find('.nl-card__num > span');
      slot.text(episodeNumber(item.num));
      if (!item.numbered) watchNumber(item, slot);
    } else card.find('.nl-card__num').remove();

    var badge = shortQuality(item.quality);
    if (badge) card.find('.nl-card__quality').addClass('nl-badge').text(badge);
    else card.find('.nl-card__quality').remove();
    card.find('.nl-card__time').text(item.time || '');

    var line = card.find('.nl-card__line');
    if (item.line.length) {
      line.append(item.line.clone());
      if (!grid) line.addClass('nl-card__line--body').appendTo(body);
    } else line.remove();

    if (item.folder) {
      card.addClass('nl-card--nav');
      if ((item.picture && item.picture.length) || item.pictureUrl) {
        thumb.addClass('nl-card__thumb--poster');
        thumb.find('.nl-card__num').remove();
        thumb.find('.nl-card__line').remove();
        paintThumb(thumb, ownArt(item), false);
        watchThumb(item, thumb);
      } else {
        card.addClass('nl-card--slim');
        thumb.remove();
      }
      card.find('.nl-card__side').remove();
      card.find('.nl-card__line').remove();
      card.append('<div class="nl-card__go">' + ICON.chevron + '</div>');
    } else {
      var cachedEp = (seasonEpMap !== undefined)
        ? (seasonEpMap && item.num ? seasonEpMap[item.num] || null : null)
        : getCachedEpisodeMeta(item);
      var art = ownArt(item) || (cachedEp && cachedEp.still) || item._epStill || '';
      var isFallback = false;
      var waitingStills = !art && serial && !item.folder && (
        seasonHasKey !== undefined
          ? (seasonHasKey && !seasonEpMap)
          : (!!seasonEpCacheKey(itemSeasonNumber(item)) && !readSeasonEpStore(seasonEpCacheKey(itemSeasonNumber(item))))
      );
      if (!art && !waitingStills) {
        art = fallbackArt();
        isFallback = !!art;
      }
      if (art) paintThumb(thumb, art, isFallback);
      if (!art || isFallback) watchThumb(item, thumb);
      if (cachedEp) applyEpisodeMetaToCard(item, card, cachedEp);
      if (item.viewed || isSeen(item)) {
        if (grid) thumb.append('<div class="nl-card__viewed">' + ICON.eye + '</div>');
        else card.find('.nl-card__side').append('<div class="nl-card__eye">' + ICON.eye + '</div>');
      }
    }

    if (item.soon) {
      card.addClass('nl-card--soon').removeClass('selector');
      card.find('.nl-card__line').remove();
    } else {
      card.attr('data-nl-focus', 'item:' + item.index);
      var canLong = !item.folder || (item.origin && item.origin.hasClass('lumio-prestige'));
      bind(card, function () { play(item); }, canLong ? function () { longPress(item); } : null);
      if (canLong) {
        card.on('contextmenu', function (e) {
          try { e.preventDefault(); } catch (err) {}
          longPress(item);
        });
        card.on('hover:focus', function () {
          try {
            if (Lampa.Helper && typeof Lampa.Helper.show === 'function') {
              var hint = tr('helper_online_file');
              if (hint) Lampa.Helper.show('online_file', hint, card);
            }
          } catch (e) {}
        });
      }
    }

    item.card = card;
    return card;
  }

  function digitsTime(value) {
    var raw = String(value || '').trim();
    if (!raw) return 0;
    if (raw.indexOf(':') !== -1) {
      var parts = raw.split(':');
      if (parts.length === 3) {
        return (parseInt(parts[0], 10) || 0) * 3600 + (parseInt(parts[1], 10) || 0) * 60 + (parseInt(parts[2], 10) || 0);
      }
      if (parts.length === 2) {
        var a = parseInt(parts[0], 10) || 0;
        var b = parseInt(parts[1], 10) || 0;
        return a > 3 ? (a * 60 + b) : (a * 3600 + b * 60);
      }
    }
    var hm = raw.match(/(\d+)\s*(?:ч|час|год|h|hr)\D*(\d+)\s*(?:м|мин|хв|m)/i);
    if (hm) return (parseInt(hm[1], 10) || 0) * 3600 + (parseInt(hm[2], 10) || 0) * 60;
    var hOnly = raw.match(/(\d+)\s*(?:ч|час|год|h|hr)\b/i);
    if (hOnly) return (parseInt(hOnly[1], 10) || 0) * 3600;
    var mOnly = raw.match(/(\d+)\s*(?:м|мин|хв|m)/i);
    if (mOnly) return (parseInt(mOnly[1], 10) || 0) * 60;
    return (parseInt(raw, 10) || 0) * 60;
  }

  function bindPlay(node) {
    return bind(node, function () {
      play(pickResume(items));
    }, function () {
      playMenu();
    });
  }

  function bindNext(node) {
    return bind(node, function () {
      play(nextItem(pickResume(items)));
    });
  }

  function playButton() {
    if (!ui.play || !ui.play.length) {
      ui.play = $('<div class="nl-btn nl-btn--main selector" data-nl-focus="hero">' +
        ICON.play + '<span class="nl-btn__label"></span></div>');
      bindPlay(ui.play);
    }
    return ui.play;
  }

  function nextButton() {
    if (!ui.next || !ui.next.length) {
      ui.next = $('<div class="nl-btn nl-btn--ghost selector" data-nl-focus="hero-next">' +
        '<span class="nl-btn__label"></span></div>');
      bindNext(ui.next);
    }
    return ui.next;
  }

  function episodeSuffix(item) {
    if (!item || !serial || !item.numbered) return '';
    return ' \u00b7 ' + text('torrent_serial_episode', 'nova_lumio_episode') + ' ' + item.num;
  }

  function playMenu() {
    var target = pickResume(items);
    if (!target) return;

    var active;
    try { active = Lampa.Controller.enabled().name; } catch (e) { active = 'content'; }

    var started = target.percent > 0 && target.percent < SEEN_PERCENT;
    var menu = [{
      title: (started ? text('nova_continue', 'nova_lumio_continue') : text('nova_watch', 'nova_lumio_watch')) + episodeSuffix(target),
      item: target
    }];

    if (started) {
      menu.push({
        title: text('nova_from_start', 'nova_lumio_from_start') + episodeSuffix(target),
        item: target,
        from_start: true
      });
    }

    var next = serial ? nextItem(target) : null;
    if (next) {
      menu.push({
        title: text('nova_next_episode', 'nova_lumio_next_episode') + episodeSuffix(next),
        item: next
      });
    }

    var fresh = serial ? freshItem() : null;
    if (fresh && fresh !== target && fresh !== next) {
      menu.push({
        title: text('nova_first_new', 'nova_lumio_first_new') + episodeSuffix(fresh),
        item: fresh
      });
    }

    if (items.length > JUMP_FROM) {
      menu.push({
        title: serial
          ? text('nova_jump_pick', 'nova_lumio_jump_pick')
          : text('nova_files_pick', 'nova_lumio_files_pick'),
        jump: true
      });
    }

    try {
      Lampa.Select.show({
        title: text('title_action', 'nova_lumio_action'),
        items: menu,
        onBack: function () {
          try { Lampa.Controller.toggle(active); } catch (e) {}
        },
        onSelect: function (a) {
          try { Lampa.Controller.toggle(active); } catch (e) {}
          if (!a) return;
          if (a.jump) return uiToggle('jump');
          if (a.from_start && a.item) {
            timeclearLumioItem(a.item);
            refreshMarks();
          }
          play(a.item);
        }
      });
    } catch (e) {}
  }

  function logoOn() {
    return get('nova_lumio_logo', true) !== false;
  }

  function logoLang() {
    var lang = String(get('language', 'ru') || 'ru').toLowerCase();
    var map = { ua: 'uk', ukr: 'uk', rus: 'ru', eng: 'en', cn: 'zh', by: 'be' };
    return map[lang] || lang;
  }

  function logoPick(list) {
    if (!list || !list.length) return '';
    var lang = logoLang();
    var i;

    for (i = 0; i < list.length; i++) {
      if (list[i] && list[i].iso_639_1 === lang && list[i].file_path) return list[i].file_path;
    }
    for (i = 0; i < list.length; i++) {
      if (list[i] && list[i].iso_639_1 === 'en' && list[i].file_path) return list[i].file_path;
    }
    for (i = 0; i < list.length; i++) {
      if (list[i] && list[i].file_path) return list[i].file_path;
    }
    return '';
  }

  function logoSize() {
    var want = String(get('logo_size', 'w780') || 'w780');
    if (want === 'original') return 'original';
    if (want === 'w300' || want === 'w500') return 'w780';
    return /^w\d+$/.test(want) ? want : 'w780';
  }

  function logoUrl(path) {
    if (!path) return '';
    try {
      return Lampa.TMDB.image('t/p/' + logoSize() + String(path).replace('.svg', '.png'));
    } catch (e) {
      return '';
    }
  }

  function logoMeasure(picture) {
    var width = 48;
    var height = Math.max(1, Math.round((picture.naturalHeight || 1) * (width / (picture.naturalWidth || width))));
    var canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    var ctx = canvas.getContext('2d');
    if (!ctx) return '';
    ctx.drawImage(picture, 0, 0, width, height);
    var data = ctx.getImageData(0, 0, width, height).data;
    var dark = 0;
    var bright = 0;
    var spread = 0;
    var count = 0;
    for (var i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 60) continue;
      var r = data[i] / 255;
      var g = data[i + 1] / 255;
      var b = data[i + 2] / 255;
      var top = Math.max(r, g, b);
      count++;
      if (top >= LOGO_VISIBLE) bright++;
      if (top >= LOGO_DARK) continue;
      dark++;
      spread += top - Math.min(r, g, b);
    }
    if (!count) return '';
    if (bright / count >= LOGO_BRIGHT_SHARE) return 'ok';
    if (dark / count < LOGO_DARK_SHARE) return 'ok';
    return spread / dark < 0.18 ? 'invert' : 'glow';
  }

  function logoDirect(path) {
    if (!path) return '';
    return 'https://image.tmdb.org/t/p/' + logoSize() + String(path).replace('.svg', '.png');
  }

  function logoTone(src, path, done) {
    if (!src) return done('ok');
    var box = cached(LOGO_TONE_KEY, 500, {});
    if (box && typeof box[src] === 'string') return done(box[src]);
    if (liteMode()) return done('ok');
    if (LOGO_BLIND[src]) return done('blind');

    var urls = [src];
    var direct = logoDirect(path);
    if (direct && urls.indexOf(direct) === -1) urls.push(direct);

    var at = 0;
    var step = function () {
      if (at >= urls.length) {
        LOGO_BLIND[src] = true;
        capMap(LOGO_BLIND, 150);
        return done('blind');
      }
      var url = urls[at++];
      var probe;
      try { probe = new Image(); } catch (e) { return done('blind'); }
      probe.crossOrigin = 'anonymous';
      probe.onload = function () {
        probe.onload = null;
        probe.onerror = null;
        var tone = '';
        try { tone = logoMeasure(probe); } catch (e) { tone = ''; }
        if (tone !== 'invert' && tone !== 'glow' && tone !== 'ok') return step();
        var now = cached(LOGO_TONE_KEY, 500, {});
        if (now && typeof now === 'object') {
          now[src] = tone;
          capMap(now, 300);
          save(LOGO_TONE_KEY, now);
        }
        done(tone);
      };
      probe.onerror = function () {
        probe.onload = null;
        probe.onerror = null;
        step();
      };
      probe.src = url;
    };
    step();
  }

  function logoKey(target) {
    var card = target || movie;
    return ((card && card.id) || 0) + ':' + logoLang();
  }

  function logoWarm(path) {
    var src = logoUrl(path);
    if (!src || LOGO_WARM[src]) return src;
    try {
      var probe = new Image();
      probe.src = src;
      LOGO_WARM[src] = probe;
      capMap(LOGO_WARM, 120);
    } catch (e) {}
    return src;
  }

  function logoEntry(key) {
    var box = cached(LOGO_CACHE_KEY, 500, {});
    var mine = box && box[key];
    if (typeof mine === 'string') return mine ? { p: mine, t: 0 } : null;
    if (mine && typeof mine === 'object' && typeof mine.p === 'string') return mine;
    var old = cached('nova_skin_logo_cache', 500, {});
    var was = old && old[key];
    return typeof was === 'string' && was ? { p: was, t: 0 } : null;
  }

  function logoFresh(entry) {
    if (!entry) return false;
    if (entry.p) return true;
    return Date.now() - (entry.t || 0) < LOGO_RETRY;
  }

  function logoRemember(key, path, answered) {
    if (path) LOGO_MEM[key] = path;
    else if (answered) LOGO_MEM[key] = '';
    else delete LOGO_MEM[key];
    capMap(LOGO_MEM, 150);
    if (!path && !answered) return;
    var box = cached(LOGO_CACHE_KEY, 500, {});
    if (box && typeof box === 'object') {
      box[key] = { p: path || '', t: Date.now() };
      capMap(box, 300);
      save(LOGO_CACHE_KEY, box);
    }
  }

  function logoPeek(target) {
    if (!logoOn()) return '';
    var key = logoKey(target);
    if (typeof LOGO_MEM[key] === 'string') return LOGO_MEM[key];
    var entry = logoEntry(key);
    if (!logoFresh(entry)) return '';
    LOGO_MEM[key] = entry.p;
    if (entry.p) logoWarm(entry.p);
    return entry.p;
  }

  function logoUrls(card) {
    var id = tmdbId(card);
    if (!id) return [];

    var kind = tmdbKind(card);
    var lang = logoLang();
    var langs = lang === 'en' ? 'en,null' : lang + ',en,null';
    var out = [];

    [langs, ''].forEach(function (filter) {
      var url = '';
      try {
        url = Lampa.TMDB.api(kind + '/' + id + '/images?api_key=' + Lampa.TMDB.key() +
          (filter ? '&include_image_language=' + filter : ''));
      } catch (e) {
        url = '';
      }
      if (url && out.indexOf(url) === -1) out.push(url);
    });

    return out;
  }

  var LOGO_INFLIGHT = {};

  function logoFetch(target, done) {
    var card = target || movie;
    if (!logoOn() || !card || !card.id) return done('');

    var cache_key = logoKey(card);
    if (typeof LOGO_MEM[cache_key] === 'string') return done(LOGO_MEM[cache_key]);

    var entry = logoEntry(cache_key);
    if (logoFresh(entry)) {
      LOGO_MEM[cache_key] = entry.p;
      if (entry.p) logoWarm(entry.p);
      return done(entry.p);
    }

    if (LOGO_INFLIGHT[cache_key]) {
      if (typeof done === 'function') LOGO_INFLIGHT[cache_key].push(done);
      return;
    }

    var urls = logoUrls(card);
    if (!urls.length) return done('');

    LOGO_INFLIGHT[cache_key] = typeof done === 'function' ? [done] : [];

    var at = 0;
    var answered = false;

    var finish = function (path) {
      var res = path || '';
      logoRemember(cache_key, res, answered);
      if (res) logoWarm(res);
      var waiters = LOGO_INFLIGHT[cache_key] || [];
      delete LOGO_INFLIGHT[cache_key];
      for (var i = 0; i < waiters.length; i++) {
        try { waiters[i](res); } catch (e) {}
      }
    };

    var step = function () {
      if (at >= urls.length) return finish('');
      var url = urls[at++];
      var net = null;
      try { net = new Lampa.Reguest(); } catch (e) { net = null; }
      if (!net) return finish('');
      try { net.timeout(8000); } catch (e) {}
      net.silent(url, function (answer) {
        try { net.clear(); } catch (e) {}
        var list = answer && typeof answer === 'object' ? answer.logos : null;
        if (list && typeof list.length === 'number') answered = true;
        var path = logoPick(list);
        if (path) return finish(path);
        step();
      }, function () {
        try { net.clear(); } catch (e) {}
        step();
      });
    };

    step();
  }

  function numId(value) {
    if (typeof value === 'number') return value > 0 ? value : 0;
    if (typeof value === 'string' && /^\d+$/.test(value)) return parseInt(value, 10) || 0;
    return 0;
  }

  function tmdbId(target) {
    var card = target || movie;
    if (!card) return 0;
    var source = String(card.source || 'tmdb').toLowerCase();
    var own = (source === 'cub' || source === 'tmdb') ? card.id : 0;
    return numId(own) || numId(card.tmdb_id) || 0;
  }

  function tmdbKind(target) {
    var card = target || movie;
    if (!card) return 'movie';
    var kind = String(card.media_type || card.type || '').toLowerCase();
    if (kind === 'tv' || kind === 'movie') return kind;
    if (card.number_of_seasons || card.number_of_episodes || card.seasons ||
        card.first_air_date || card.last_air_date ||
        card.name || card.original_name) return 'tv';
    if (card === movie && serial) return 'tv';
    return 'movie';
  }

  var SEASON_PLANNED_TTL_OK = 24 * 60 * 60 * 1000;
  var SEASON_PLANNED_TTL_ZERO = 60 * 60 * 1000;
  var SEASON_PLANNED_INFLIGHT = {};

  function seasonPlanned(season, done) {
    var id = tmdbId();
    if (!id || !season) return done(0);

    var key = id + ':' + season;
    var box = cached('nova_lumio_season_cache', 300, {});
    var rec = box[key];
    if (rec && typeof rec === 'object' && typeof rec.c === 'number') {
      var ttl = rec.c > 0 ? SEASON_PLANNED_TTL_OK : SEASON_PLANNED_TTL_ZERO;
      if (Date.now() - (rec.t || 0) < ttl) return done(rec.c);
    }

    if (SEASON_PLANNED_INFLIGHT[key]) {
      if (typeof done === 'function') SEASON_PLANNED_INFLIGHT[key].push(done);
      return;
    }

    var api = null;
    try { api = Lampa.Api.sources.tmdb; } catch (e) { api = null; }
    if (!api || typeof api.get !== 'function') return done(0);

    SEASON_PLANNED_INFLIGHT[key] = typeof done === 'function' ? [done] : [];

    var settle = function (count, persist) {
      var val = count || 0;
      if (persist) {
        var now = cached('nova_lumio_season_cache', 300, {});
        if (now && typeof now === 'object') {
          now[key] = { c: val, t: Date.now() };
          capMap(now, 250);
          save('nova_lumio_season_cache', now);
        }
      }
      var waiters = SEASON_PLANNED_INFLIGHT[key] || [];
      delete SEASON_PLANNED_INFLIGHT[key];
      for (var i = 0; i < waiters.length; i++) {
        try { waiters[i](val); } catch (e) {}
      }
    };

    try {
      api.get('tv/' + id + '/season/' + season, {}, function (data) {
        settle((data && data.episodes && data.episodes.length) || 0, true);
      }, function () {
        settle(0, false);
      });
    } catch (e) {
      settle(0, false);
    }
  }

  function logoSlot() {
    if (!ui.hero) return null;
    var slot = ui.hero.find('.nl-hero__title');
    if (slot.length) return slot;
    slot = ui.hero.find('.nl-hero__mark');
    return slot.length ? slot : null;
  }

  function logoDraw(box, path, name) {
    if (!box) return;
    var src = logoUrl(path);
    if (!src) return box.removeClass('nl-hero__title--logo').text(name);

    var picture = $('<img alt="">');
    picture.on('error', function () {
      box.removeClass('nl-hero__title--logo').text(name);
    });
    picture.attr('src', src);
    box.addClass('nl-hero__title--logo').empty().append(picture);
    logoTone(src, path, function (tone) {
      if (!picture.parent().length) return;
      if (tone === 'invert') picture.addClass('nl-logo--invert');
      else if (tone === 'glow') picture.addClass('nl-logo--glow');
      else if (tone === 'blind') picture.addClass('nl-logo--edge');
    });
  }

  function heroLogo() {
    var slot = logoSlot();
    if (!slot) return;

    var name = movie.title || movie.name || '';
    if (!logoOn()) return slot.removeClass('nl-hero__title--logo').text(name);

    var ready = logoPeek(movie);
    if (ready) return logoDraw(slot, ready, name);

    var want = movie.id;
    logoFetch(movie, function (path) {
      if (!ui.hero || !movie || movie.id !== want) return;
      logoDraw(logoSlot(), path, name);
    });
  }

  function heroStatic(withArt) {
    if (!ui.hero) return;

    if (withArt) {
      var meta = ui.hero.find('.nl-hero__meta').empty();
      var vote = parseFloat(movie.vote_average);
      if (isFinite(vote) && vote >= 0.1) {
        meta.append('<div>\u2605 ' + vote.toFixed(1) + '</div>');
      }
      var year = ((movie.release_date || movie.first_air_date || '') + '').slice(0, 4);
      if (year) meta.append('<div>' + esc(year) + '</div>');
      var mins = episodeRuntime();
      if (mins) meta.append('<div>' + esc(runtimeText(mins * 60)) + '</div>');
    }

    var hint = [];
    var source = splitSourceName(sourceTitle()).name;
    if (source) hint.push(source);
    var voice = lumioActiveVoice();
    if (voice) hint.push(voice);
    ui.hero.find('.nl-hero__hint').text(hint.join(' \u00b7 '));

    ui.hero.find('.nl-hero__progress').empty().hide();
    ui.hero.find('.nl-hero__season').hide();
  }

  function buildHero() {
    if (!heroEnabled()) {
      ui.hero_box.empty();
      ui.hero = null;
      ui.hero_kind = '';
      return null;
    }

    var target = nav ? null : pickResume(items);
    var button = playButton();
    var kind = target ? 'full' : 'static';
    var withArt = artEnabled();

    if (ui.hero && ui.hero_kind !== kind) {
      button.detach();
      nextButton().detach();
      ui.hero_box.empty();
      ui.hero = null;
    }

    if (!ui.hero) {
      ui.hero_kind = kind;
      ui.hero = $('<div class="nl-hero">' +
        (withArt ? '<div class="nl-hero__bg"><img alt=""></div><div class="nl-hero__shade"></div>' : '') +
        '<div class="nl-hero__body">' +
        (withArt ? '<div class="nl-hero__title"></div><div class="nl-hero__meta"></div><div class="nl-hero__descr"></div>' : '') +
        '<div class="nl-hero__actions">' +
        (withArt ? '' : '<div class="nl-hero__mark"></div>') +
        '<div class="nl-hero__hint"></div></div>' +
        '<div class="nl-hero__season" style="display:none"></div>' +
        '</div>' +
        '<div class="nl-hero__progress" style="display:none"></div>' +
        '</div>');

      if (!withArt) ui.hero.addClass('nl-hero--compact');

      if (withArt) {
        ui.hero.find('.nl-hero__title').text(movie.title || movie.name || '');
        ui.hero.find('.nl-hero__descr').text(movie.overview || '');
      }

      heroLogo();

      if (withArt) heroArtDraw(ui.hero);

      ui.hero_box.empty().append(ui.hero);
    }

    if (!target) {
      button.detach();
      nextButton().detach();
      heroStatic(withArt);
      return null;
    }

    ui.hero.find('.nl-hero__actions').prepend(button);

    var started = target.percent > 0 && target.percent < SEEN_PERCENT;
    var next = serial ? nextItem(target) : null;
    var next_button = nextButton();
    if (next && started) {
      next_button.find('.nl-btn__label')
        .text(text('nova_next_episode', 'nova_lumio_next_episode') + episodeSuffix(next));
      button.after(next_button);
    } else next_button.detach();

    if (withArt) {
      var meta = ui.hero.find('.nl-hero__meta').empty();
      var badge = shortQuality(target.quality);
      if (badge) meta.append('<div class="nl-badge">' + esc(badge) + '</div>');
      var vote = parseFloat(movie.vote_average);
      if (isFinite(vote) && vote >= 0.1) {
        meta.append('<div>\u2605 ' + vote.toFixed(1) + '</div>');
      }
      var year = ((movie.release_date || movie.first_air_date || '') + '').slice(0, 4);
      if (year) meta.append('<div>' + esc(year) + '</div>');
      if (target.time) meta.append('<div>' + esc(target.time) + '</div>');
    }

    var label = started ? text('nova_continue', 'nova_lumio_continue') : text('nova_watch', 'nova_lumio_watch');
    if (serial && target.numbered) {
      label += ' \u00b7 S' + (itemSeasonNumber(target) || 1) + ' E' + target.num;
    }
    button.find('.nl-btn__label').text(label);

    var hint = [];
    var source = splitSourceName(sourceTitle()).name;
    if (source) hint.push(source);
    var voice = lumioActiveVoice();
    if (voice) hint.push(voice);
    ui.hero.find('.nl-hero__hint').text(hint.join(' \u00b7 '));

    var season = serial && !nav && items.length > 1 ? seasonSeen(items) : null;
    if (season && season.total <= 0) season = null;

    var season_line = ui.hero.find('.nl-hero__season');
    if (season) {
      season_line.text(seasonText(season)).show();

      if (season.planned <= season.total) {
        var want_season = seasonNumber() || 1;
        var want_id = tmdbId();
        seasonPlanned(want_season, function (planned) {
          if (!planned || planned <= season.total) return;
          if (!ui.hero || tmdbId() !== want_id || (seasonNumber() || 1) !== want_season) return;
          var box = ui.hero.find('.nl-hero__season');
          if (!box.length) return;
          season.planned = planned;
          box.text(seasonText(season)).show();
        });
      }
    } else season_line.hide();

    var progress = ui.hero.find('.nl-hero__progress').empty();
    var percent = season
      ? Math.round(season.seen / season.total * 100)
      : Math.min(100, target.percent);
    if (percent > 0) {
      progress.show().append('<div class="time-line"><div style="width:' + percent + '%"></div></div>');
    } else progress.hide();

    return button;
  }

  function uiToggle(key) {
    var opening = ui_open !== key;
    lockRelease();
    ui_open = opening ? key : '';
    ui_focus = key;

    if (opening) {
      if (key === 'source') {
        var list = groups.sort || [];
        var pick = list[0];
        list.forEach(function (item) {
          if (item.selected) pick = item;
        });
        if (pick) ui_focus = focusKey(pick);
      } else if (key === 'season') ui_focus = 'season:' + selectedIndex(groups.season);
      else if (key === 'voice') ui_focus = 'voice:' + selectedIndex(groups.voice);
    }

    buildRows();

    if (opening) {
      var entry = dropEntry();
      var seat = entry ? $(entry).attr('data-nl-focus') : '';
      if (seat) ui_focus = seat;
    }

    if (opening && key === 'source') probeRun();
    else probeStop();

    lockFocus(ui_focus, opening ? 0 : 900);

    restoreFocus(false);
    contentEnable();
    if (opening) dropShowSoon();
  }

  function selectedIndex(group) {
    if (!group || !group.items) return 0;
    for (var i = 0; i < group.items.length; i++) {
      if (group.items[i].selected) return typeof group.items[i].index === 'number' ? group.items[i].index : i;
    }
    return 0;
  }

  function chip(key, value, extra) {
    var box = $('<div class="nl-chip selector"></div>');
    box.attr('data-nl-focus', key);
    if (extra && extra.icon) box.append(extra.icon);
    if (extra && extra.badge) box.append($('<span class="nl-chip__badge"></span>').text(extra.badge));
    box.append($('<span class="nl-chip__label"></span>').text(value || ''));
    if (!(extra && extra.plain)) box.append(ICON.chevron);
    if (extra && extra.active) box.addClass('nl-chip--active');
    if (extra && extra.empty) box.addClass('nl-chip--empty');
    if (extra && extra.dot) box.append('<span class="nl-chip__dot"></span>');
    return box;
  }

  function markSourceBusy(item) {
    if (!ui.rows) return;
    try {
      var box = ui.rows.find('[data-nl-focus="source"]').first();
      if (!box.length) return;
      var parts = splitSourceName(item.title || '');
      box.addClass('nl-chip--busy');
      box.find('.nl-chip__label').text(parts.name || item.title || '');
      var badge = box.find('.nl-chip__badge');
      var value = knownQuality(item.source || item.title);
      if (value) {
        if (badge.length) badge.text(value);
        else box.prepend($('<span class="nl-chip__badge"></span>').text(value));
      } else badge.remove();
    } catch (e) {}
  }

  function chooseSource(item) {
    if (!item) return;
    var host_filter = activeFilter(root) || filter;
    if (!host_filter) {
      try {
        if (root) root.find('.explorer__files-head .filter--sort').first().trigger('hover:enter');
      } catch (e) {}
      return;
    }
    var hasOnSelect = typeof host_filter.onSelect === 'function';
    var hasListener = !!(host_filter.listener && typeof host_filter.listener.send === 'function');
    if (!hasOnSelect && !hasListener) {
      try {
        if (root) root.find('.explorer__files-head .filter--sort').first().trigger('hover:enter');
      } catch (e) {}
      return;
    }

    var sort_list = (host_filter.nova_lumio_sets && host_filter.nova_lumio_sets.sort) || groups.sort || [];
    var prev_selected = null;
    for (var si = 0; si < sort_list.length; si++) {
      if (sort_list[si] && sort_list[si].selected) prev_selected = sort_list[si];
      if (sort_list[si]) sort_list[si].selected = (sort_list[si] === item);
    }
    try {
      if (typeof host_filter.chosen === 'function' && item.title) {
        host_filter.chosen('sort', [item.title]);
      }
    } catch (e) {}

    ui_open = '';
    signature = '';
    note_sig = '';
    buildRows();
    markSourceBusy(item);
    if (ui.list) listHold().empty().append(skeleton(4));
    refreshCollection();
    focusChip('source');
    switchStart('source');
    hopReset();
    probeStop();
    hop.tried[item.source || item.title] = true;

    keepAlive(function () {
      if (hasOnSelect) host_filter.onSelect('sort', item);
      else if (hasListener) host_filter.listener.send('select', { type: 'sort', item: item });
    });

    clearSwitchGuard();
    switch_guard_timer = setTimeout(function () {
      switch_guard_timer = null;
      if (!inSkin() || !ui.list || !ui.list.find('.nl-skeleton').length) return;
      if (nativeState()) return;
      if (collect().length) {
        if (prev_selected && currentSourceKey() === (item.source || item.title)) {
          for (var rj = 0; rj < sort_list.length; rj++) {
            if (sort_list[rj]) sort_list[rj].selected = (sort_list[rj] === prev_selected);
          }
          try {
            if (typeof host_filter.chosen === 'function' && prev_selected.title) {
              host_filter.chosen('sort', [prev_selected.title]);
            }
          } catch (e) {}
        }
        switchDone();
        signature = '';
        draw();
      }
    }, 1800);
  }

  function chooseOption(group, index) {
    var host_filter = activeFilter(root) || filter;
    if (!host_filter || typeof host_filter.onSelect !== 'function') return;
    ui_open = '';
    signature = '';
    buildRows();
    if (ui.list) listHold().empty().append(skeleton(4));
    refreshCollection();
    focusChip(group.stype);
    switchStart(group.stype);
    keepAlive(function () {
      host_filter.onSelect('filter', { stype: group.stype }, { index: index });
    });
    clearSwitchGuard();
    switch_guard_timer = setTimeout(function () {
      switch_guard_timer = null;
      if (!inSkin() || !ui.list || !ui.list.find('.nl-skeleton').length) return;
      if (nativeState()) return;
      if (collect().length) {
        switchDone();
        signature = '';
        draw();
      }
    }, 1800);
  }

  function openExtra(index) {
    var entry = extras[index];
    if (!entry) return;

    var key = 'extra:' + index;
    if (ui_open === key) return uiToggle(key);

    ui_open = '';
    extra_menu = null;
    captured = null;
    switchStart(key);

    capturing = true;
    try { entry.node.trigger('hover:enter'); } catch (e) {}
    capturing = false;

    if (!captured) {
      switchDone();
      lockRelease();
      return;
    }

    switchDone();
    lockRelease();

    extra_menu = { key: key, params: captured };
    captured = null;
    ui_open = key;

    var at = 0;
    (extra_menu.params.items || []).forEach(function (item, order) {
      if (item && item.selected) at = order;
    });
    ui_focus = key + ':' + at;

    buildRows();
    lockFocus(ui_focus);
    restoreFocus(false);
    contentEnable();
    dropShowSoon();
  }

  function extraRow() {
    var params = extra_menu.params || {};
    var key = extra_menu.key;
    var row = $('<div class="nl-drop"></div>');

    (params.items || []).forEach(function (item, index) {
      if (!item || item.separator || item.ghost || item.noenter) return;
      var box = chip(key + ':' + index, item.title || item.name || '', {
        active: !!item.selected,
        plain: true
      });
      bind(box, function () {
        if (item.selected) return uiToggle(key);
        ui_open = '';
        buildRows();
        select_opened = false;
        keepAlive(function () {
          if (typeof params.onSelect === 'function') params.onSelect(item);
        });
        if (select_opened) {
          refreshCollection();
          return;
        }
        if (ui.list) listHold().empty().append(skeleton(4));
        refreshCollection();
        focusChip(key);
        switchStart(key);
        clearSwitchGuard();
        switch_guard_timer = setTimeout(function () {
          switch_guard_timer = null;
          if (!inSkin() || !ui.list || !ui.list.find('.nl-skeleton').length) return;
          if (nativeState()) return;
          if (collect().length) {
            switchDone();
            signature = '';
            draw();
          }
        }, 1800);
      });
      row.append(box);
    });

    ui.rows.append(row);
  }

  function focusChip(key) {
    var bar = ui.rows ? ui.rows.find('.nl-toolbar') : null;
    var chip = (bar && bar.length) ? findByAttr(bar, 'data-nl-focus', key).first() : null;
    if (!chip || !chip.length) chip = seek(key);
    if (chip && chip.length) return focusNode(chip);
    return false;
  }

  function sourceRow() {
    var sort = groups.sort || [];
    var probe = probeCache(movie.id).list || {};
    var life = lifeKnown();
    var row = $('<div class="nl-drop"></div>');

    sort.forEach(function (item) {
      var key = item.source || item.title;
      var parts = splitSourceName(item.title);
      var state = probe[key] ? probe[key].s : (life ? (item.ghost ? 'empty' : 'ok') : '');
      var box = chip(focusKey(item), parts.name, {
        badge: knownQuality(key),
        active: !!item.selected,
        empty: probeShow() && state === 'empty',
        dot: probeShow() && state === 'ok',
        plain: true
      });
      box.attr('data-nl-src', key);
      if (probe_busy && probe_queue[key] && !state && !item.selected) box.addClass('nl-chip--checking');
      bind(box, function () {
        if (item.selected) return uiToggle('source');
        chooseSource(item);
      });
      row.append(box);
    });

    ui.rows.append(row);
  }

  function optionRow(group) {
    var order = group.items.map(function (item, index) {
      return { item: item, index: typeof item.index === 'number' ? item.index : index, seat: index };
    });

    if (group.stype === 'voice') {
      order.sort(function (a, b) {
        return (voiceRank(a.item.title) - voiceRank(b.item.title)) || (a.seat - b.seat);
      });
    }

    var plain_season = group.stype === 'season' && !serial;

    var row = $('<div class="nl-drop"></div>');
    order.forEach(function (entry) {
      var box = chip(group.stype + ':' + entry.index,
        plain_season ? partTitle(entry.item.title) : entry.item.title, {
        active: !!entry.item.selected,
        plain: true
      });
      bind(box, function () {
        if (entry.item.selected) return uiToggle(group.stype);
        chooseOption(group, entry.index);
      });
      row.append(box);
    });
    ui.rows.append(row);
  }

  var FIT_STEPS = ['nl-toolbar--tight', 'nl-toolbar--tighter', 'nl-toolbar--clip'];

  function isMobilePortrait() {
    try {
      return window.innerWidth < 600 && window.innerHeight > window.innerWidth;
    } catch (e) {
      return false;
    }
  }

  function fitToolbar(toolbar) {
    toolbar.removeClass(FIT_STEPS.join(' '));

    var node = toolbar[0];
    if (!node) return;

    try {
      if (compactMobileEnabled() && (window.innerWidth || 0) <= 680) return;
    } catch (e) {}

    var mobilePortrait = isMobilePortrait();
    var room = node.clientWidth || 0;

    if (mobilePortrait && extras.length) {
      toolbar.addClass(FIT_STEPS[0]);
      for (var j = 1; j < FIT_STEPS.length; j++) {
        if (node.scrollWidth <= node.clientWidth + 1) return;
        toolbar.addClass(FIT_STEPS[j]);
      }
      return;
    }

    if (!room) {
      if (extras.length) toolbar.addClass(FIT_STEPS[0]);
      return;
    }

    for (var i = 0; i < FIT_STEPS.length; i++) {
      if (node.scrollWidth <= node.clientWidth + 1) return;
      toolbar.addClass(FIT_STEPS[i]);
    }
  }

  function activeItemsList() {
    if (serial && !nav && ui_unwatched_only && unwatchedChipEnabled()) {
      return items.filter(function (it) { return it.folder || (!it.soon && !isSeen(it)); });
    }
    return items;
  }

  function pageTitle(page, sourceList) {
    var src = sourceList || activeItemsList();
    var first = src[page.start] ? src[page.start].num : page.start + 1;
    var tail = src[page.end] ? src[page.end].num : page.end + 1;
    return first === tail ? String(first) : first + '\u2013' + tail;
  }

  function jumpRow() {
    var src = activeItemsList();
    var list = pages(src.length);
    var row = $('<div class="nl-drop"></div>');
    list.forEach(function (page) {
      var box = chip('jump:' + page.start, pageTitle(page, src), {
        active: page.start === ui_page,
        plain: true
      });
      bind(box, function () {
        var focusIdx = src[page.start] ? src[page.start].index : page.start;
        showPage(page.start, focusIdx);
      });
      row.append(box);
    });
    ui.rows.append(row);
  }

  function buildRows() {
    var rows = ui.rows.empty();
    var toolbar = $('<div class="nl-toolbar"></div>');
    chip_actions = {};

    var addChip = function (key, title, value, extra) {
      if (title) toolbar.append($('<div class="nl-toolbar__label"></div>').text(title));
      var box = chip(key, value, extra);
      if (ui_open === key) box.addClass('nl-chip--active');
      chip_actions[key] = {
        enter: extra && extra.action ? extra.action : function () { uiToggle(key); },
        long: extra && extra.long ? extra.long : null
      };
      bind(box, chip_actions[key].enter, chip_actions[key].long);
      toolbar.append(box);
    };

    extras.forEach(function (entry, index) {
      var origin = entry.node;
      addChip('extra:' + index, entry.label, entry.value, {
        action: function () { openExtra(index); },
        long: function () {
          try { origin.trigger('hover:long'); } catch (e) {}
        }
      });
    });

    var sort = groups.sort || [];
    if (sort.length) {
      var parts = splitSourceName(sourceTitle());
      var current = null;
      sort.forEach(function (item) {
        if (item.selected) current = item;
      });
      var key = current ? (current.source || current.title) : '';
      addChip('source', text('nova_source', 'nova_lumio_source'), parts.name, {
        badge: knownQuality(key)
      });
    }

    if (groups.season && groups.season.items.length > 1) {
      if (serial) {
        addChip('season', groups.season.title || text('torrent_serial_season', 'nova_lumio_season'),
          groups.season.subtitle || '', {});
      } else {
        addChip('season', text('nova_playlist', 'nova_lumio_playlist'),
          partTitle(groups.season.subtitle), {});
      }
    }

    if (groups.voice && groups.voice.items.length > 1) {
      addChip('voice', groups.voice.title || text('torrent_parser_voice', 'nova_lumio_voice'),
        groups.voice.subtitle || '', {});
    }

    if (serial && !nav && unwatchedChipEnabled() && items.length > 1) {
      var unwatchedCount = 0;
      var watchedCount = 0;
      for (var ui_i = 0; ui_i < items.length; ui_i++) {
        if (items[ui_i].soon || items[ui_i].folder) continue;
        if (isSeen(items[ui_i])) watchedCount++;
        else unwatchedCount++;
      }
      if (watchedCount > 0 && unwatchedCount > 0) {
        addChip('unwatched', '', label('nova_lumio_unwatched_chip') + ' (' + unwatchedCount + ')', {
          active: ui_unwatched_only,
          action: function () {
            ui_unwatched_only = !ui_unwatched_only;
            ui_page = -1;
            ui_focus = 'unwatched';
            lockFocus('unwatched', 900);
            signature = '';
            draw();
          }
        });
      } else if (ui_unwatched_only) {
        ui_unwatched_only = false;
      }
    }

    var activeList = activeItemsList();
    if (!nav && activeList.length > JUMP_FROM) {
      var now = pageAt(pages(activeList.length), ui_page > 0 ? ui_page : 0);
      addChip('jump', serial
        ? text('nova_jump', 'nova_lumio_jump')
        : text('nova_files', 'nova_lumio_files'), pageTitle(now, activeList), {});
    }

    rows.append(toolbar);
    fitToolbar(toolbar);

    if (ui_open === 'source') sourceRow();
    else if (ui_open === 'season' && groups.season) optionRow(groups.season);
    else if (ui_open === 'voice' && groups.voice) optionRow(groups.voice);
    else if (ui_open === 'jump') jumpRow();
    else if (extra_menu && ui_open === extra_menu.key) extraRow();
  }

  function focusNode(target, gentle) {
    if (!target) return false;
    var node = target instanceof jQuery ? target[0] : target;
    if (!node) return false;
    if (!alive(node)) return false;
    if (gentle) gentleMark();
    last = node;
    ui_focus = node.getAttribute ? (node.getAttribute('data-nl-focus') || '') : '';
    scrollTo(node, gentle || chipSeat(node));
    focusing = true;
    try { Lampa.Controller.collectionFocus(node, host); } catch (e) {}
    focusing = false;
    return true;
  }

  function seek(key) {
    if (!key || !ui.root) return null;
    var found = findByAttr(ui.root, 'data-nl-focus', key).first();
    return found.length ? found : null;
  }

  function restoreFocus(fallback) {
    gentleMark();
    refreshCollection();
    if (lockActive()) {
      var locked = seek(ui_lock);
      if (locked) return focusNode(locked, true);
      if (focusChip(ui_lock)) return true;
    }
    var wanted = seek(ui_focus);
    if (wanted) return focusNode(wanted, true);
    if (preselectPage(ui_focus)) return true;
    if (fallback) return focusNode(fallback, true);
    if (ui_open) {
      var seat = dropEntry();
      if (seat) return focusNode(seat, true);
    }
    var chip = ui.rows.find('.nl-chip').first();
    if (chip.length) return focusNode(chip, true);
    return false;
  }

  function keyIndex(key) {
    if (!key || String(key).indexOf('item:') !== 0) return -1;
    var index = parseInt(String(key).slice(5), 10);
    if (isNaN(index) || index < 0 || index >= items.length) return -1;
    return index;
  }

  var preselect_timer = null;

  function preselectPage(key) {
    var index = keyIndex(key);
    if (index < 0) return false;
    var item = items[index];
    if (!item || (item.card && item.card.length)) return false;
    var src = activeItemsList();
    if (src.length <= JUMP_FROM) return false;
    var pos = src.indexOf(item);
    if (pos < 0) return false;
    var page = pageAt(pages(src.length), pos);
    if (page.start === ui_page) return false;
    lockRelease();
    ui_open = '';
    ui_focus = '';
    ui_page = page.start;
    ui_page_focus = index;
    clearTimeout(preselect_timer);
    preselect_timer = setTimeout(function () {
      preselect_timer = null;
      if (inSkin()) redraw();
    }, 0);
    return true;
  }

  function alive(node) {
    var elem = node instanceof jQuery ? node[0] : node;
    if (!elem) return false;
    try {
      return !!(document.body && document.body.contains(elem));
    } catch (e) {
      return false;
    }
  }

  function refreshCollection() {
    if (!host || !alive(host)) return;
    try { Lampa.Controller.collectionSet(host, false, true); } catch (e) {}
  }

  function inSkin() {
    if (!ui.root || !ui.root[0] || !alive(ui.root[0])) return false;
    if (!host || !alive(host) || !$.contains(host, ui.root[0])) return false;
    var live = activeNode();
    if (live && live !== ui.root[0] && !$.contains(live, ui.root[0])) return false;
    return true;
  }

  function toolbarFocused() {
    if (!inSkin() || !last) return false;
    return ui.rows.find('.nl-toolbar').find(last).length > 0;
  }

  function rowsFocused() {
    if (!inSkin() || !last) return false;
    return ui.rows.find(last).length > 0;
  }

  function listFocused() {
    if (!inSkin() || !last) return false;
    return ui.list.find(last).length > 0;
  }

  function toolbarFocus() {
    if (!inSkin()) return false;
    var chip = ui.rows.find('.nl-toolbar [data-nl-focus="source"]').first();
    if (!chip.length) chip = ui.rows.find('.nl-toolbar .nl-chip').first();
    if (!chip.length) return false;
    return focusNode(chip);
  }

  function layoutReady() {
    try {
      return document.body.offsetWidth > 0 || document.body.offsetHeight > 0;
    } catch (e) {
      return false;
    }
  }

  function shown(node) {
    var elem = node instanceof jQuery ? node[0] : node;
    if (!elem) return false;
    try {
      if (!$.contains(document.body, elem)) return false;
      if (!layoutReady()) return true;
      if (elem.offsetWidth <= 0 && elem.offsetHeight <= 0) return false;
      return elem.offsetParent !== null;
    } catch (e) {
      return true;
    }
  }

  function resumeTarget() {
    var resume = pickResume(items);
    if (!resume) return null;
    if (resume.card && resume.card.length && shown(resume.card)) return resume.card;
    if (preselectPage('item:' + resume.index)) return true;
    return null;
  }

  function keepFocus() {
    if (!inSkin()) return false;
    refreshCollection();
    var wanted = lockActive() ? seek(ui_lock) : null;
    if (!wanted) wanted = seek(ui_focus);
    if (wanted && !shown(wanted)) wanted = null;
    if (!wanted && last && $.contains(ui.root[0], last) && shown(last)) wanted = $(last);
    if (!wanted && preselectPage(ui_focus)) return true;
    if ((!wanted || !wanted.length) && ui_open) {
      var entry = dropEntry();
      if (entry) wanted = $(entry);
    }
    if (!wanted || !wanted.length) {
      if (ui.play && ui.play.length && ui.play.parent().length && shown(ui.play)) wanted = ui.play;
      else {
        var fallback = resumeTarget();
        if (fallback === true) return true;
        wanted = fallback || ui.list.find('.nl-card.selector').first();
      }
    }
    if (!wanted || !wanted.length) return false;
    if (!$.contains(ui.root[0], wanted[0])) return false;
    return focusNode(wanted);
  }

  function dropFocused() {
    if (!inSkin() || !last) return false;
    var row = ui.rows.find('.nl-drop');
    return !!(row.length && row.find(last).length);
  }

  function dropItems() {
    if (!inSkin()) return [];
    var row = ui.rows.find('.nl-drop');
    if (!row.length) return [];
    var out = [];
    row.find('.selector').each(function () {
      if (shown(this)) out.push(this);
    });
    return out;
  }

  function rowStep(dir) {
    var nodes = dropItems();
    if (!nodes.length || !last) return null;
    var from = last.getBoundingClientRect();
    if (!from.width && !from.height) return null;
    var mid = from.left + from.width / 2;
    var tol = Math.max(6, from.height / 2);
    var line = null;
    var i, box, edge, dist;
    for (i = 0; i < nodes.length; i++) {
      if (nodes[i] === last) continue;
      box = nodes[i].getBoundingClientRect();
      if (!box.width && !box.height) continue;
      if (dir === 'up') {
        if (box.bottom > from.top + tol) continue;
        if (line === null || box.bottom > line) line = box.bottom;
      } else {
        if (box.top < from.bottom - tol) continue;
        if (line === null || box.top < line) line = box.top;
      }
    }
    if (line === null) return null;
    var best = null;
    var gap = 0;
    for (i = 0; i < nodes.length; i++) {
      if (nodes[i] === last) continue;
      box = nodes[i].getBoundingClientRect();
      if (!box.width && !box.height) continue;
      edge = dir === 'up' ? box.bottom : box.top;
      if (Math.abs(edge - line) > tol) continue;
      dist = Math.abs(box.left + box.width / 2 - mid);
      if (best === null || dist < gap) {
        best = nodes[i];
        gap = dist;
      }
    }
    return best;
  }

  function dropEntry() {
    var nodes = dropItems();
    if (!nodes.length) return null;

    var top = null;
    var i, box;
    for (i = 0; i < nodes.length; i++) {
      box = nodes[i].getBoundingClientRect();
      if (top === null || box.top < top) top = box.top;
    }

    function onTop(node) {
      var rect = node.getBoundingClientRect();
      if (!(rect.width || rect.height)) return true;
      return rect.top - top <= Math.max(6, rect.height / 2);
    }

    var active = ui.rows.find('.nl-drop .nl-chip--active')[0];
    if (active && shown(active) && onTop(active)) return active;

    for (i = 0; i < nodes.length; i++) {
      if (onTop(nodes[i])) return nodes[i];
    }
    return nodes[0];
  }

  function dropDown() {
    if (!inSkin() || !ui_open) return false;
    if (dropFocused()) {
      var below = rowStep('down');
      return below ? focusNode(below) : false;
    }
    if (!toolbarFocused()) return false;
    var entry = dropEntry();
    return entry ? focusNode(entry) : false;
  }

  function dropOwner() {
    if (!inSkin() || !ui_open) return null;
    var bar = ui.rows.find('.nl-toolbar');
    var chip = findByAttr(bar, 'data-nl-focus', ui_open).first();
    if (!chip.length) chip = bar.find('.nl-chip--active').first();
    if (!chip.length) chip = bar.find('.nl-chip').first();
    return chip.length ? chip : null;
  }

  function heroFocused() {
    if (!inSkin() || !last) return false;
    return !!(ui.hero_box && ui.hero_box.find(last).length);
  }

  function dropUp() {
    if (!dropFocused() || !ui_open) return false;
    var above = rowStep('up');
    if (above) return focusNode(above);
    var chip = dropOwner();
    if (!chip) return false;
    return focusNode(chip);
  }

  function novaUp() {
    if (!inSkin()) return false;
    if (dropUp()) return true;
    try {
      if (window.Navigator && window.Navigator.canmove('up')) return false;
    } catch (e) {}

    if (rowsFocused()) {
      if (ui.play && ui.play.length && ui.play.parent().length) {
        lockRelease();
        return focusNode(ui.play);
      }
      return false;
    }
    if (listFocused()) {
      lockRelease();
      return toolbarFocus();
    }
    return false;
  }

  function novaDown() {
    if (!inSkin()) return false;
    if (dropDown()) return true;
    if (ui_open) {
      if (heroFocused()) {
        var owner = dropOwner();
        if (owner) return focusNode(owner);
      }
      return false;
    }
    if (!toolbarFocused() || items.length < 2) return false;
    lockRelease();
    var target = pickResume(items);
    if (target && target.card && target.card.length) return focusNode(target.card);
    return false;
  }

  function dropSide(dir) {
    var nodes = dropItems();
    if (!nodes.length || !last) return null;
    var at = -1;
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i] === last) {
        at = i;
        break;
      }
    }
    if (at === -1) return null;
    var next = dir === 'left' ? at - 1 : at + 1;
    if (next < 0 || next >= nodes.length) return null;
    return nodes[next];
  }

  function novaRight() {
    if (!inSkin()) return false;
    try {
      if (window.Navigator && window.Navigator.canmove('right')) return false;
    } catch (e) {}
    if (ui_open && dropFocused()) {
      var ahead = dropSide('right');
      if (ahead) return focusNode(ahead);
      return true;
    }
    return false;
  }

  function novaLeft() {
    if (!inSkin()) return false;
    try {
      if (window.Navigator && window.Navigator.canmove('left')) return false;
    } catch (e) {}
    if (!ui_open) return false;
    if (dropFocused()) {
      var back = dropSide('left');
      if (back) return focusNode(back);
      return true;
    }
    return false;
  }

  function nativeState() {
    var hasCards = $(host).find(cardSelector()).filter(function () {
      var el = $(this);
      if (el.closest('.nova-lumio-root').length || el.hasClass('torrent-item')) return false;
      var inlineDisplay = '';
      try { inlineDisplay = this.style ? this.style.display : ''; } catch (e) {}
      return inlineDisplay !== 'none';
    }).length > 0;
    var empty = $(host).find('.lumio-empty,.nexus-loader').not('.nova-lumio-root .lumio-empty,.nova-lumio-root .nexus-loader').first();
    if (!empty.length) return null;
    if (hasCards) {
      empty.addClass('nova-lumio-hidden');
      return null;
    }
    if (empty.hasClass('nexus-loader') || empty.find('.nexus-loader__status').length) {
      return { kind: 'loading', node: empty };
    }
    if (empty.find('.broadcast__scan').length && !empty.find('.online-empty__title,.lumio-empty__title,.empty__title').length) {
      return { kind: 'loading', node: empty };
    }
    return { kind: 'note', node: empty };
  }

  var KNOWN_KEY = 'nova_lumio_components';

  function knownList() {
    var box = get(KNOWN_KEY, []);
    return Object.prototype.toString.call(box) === '[object Array]' ? box : [];
  }

  function knownRemember() {
    var name = '';
    try {
      var current = Lampa.Activity.active();
      name = String((current && current.component) || '');
    } catch (e) {
      name = '';
    }
    if (!name) return;
    var box = knownList();
    if (box.indexOf(name) !== -1) return;
    box.push(name);
    if (box.length > 20) box.shift();
    save(KNOWN_KEY, box);
  }

  function knownNow() {
    var name = '';
    try {
      var current = Lampa.Activity.active();
      name = String((current && current.component) || '');
    } catch (e) {
      name = '';
    }
    if (!name) return false;
    return knownList().indexOf(name) !== -1;
  }

  function blank() {
    if (!root || !host) return false;
    if (!knownNow()) return false;
    var body = $(host).children().not('.nova-lumio-root').not('.nova-lumio-hidden');
    return body.length === 0;
  }

  var loading_started = 0;
  var loading_timer = null;

  function loadingPanel() {
    uiFrame();
    note_sig = '';

    if (ui.hero && ui.hero.parent().length) {
      loadingStop();
      listHold().empty().append(skeleton(4));
      refreshCollection();
      var keep = (lockActive() && seek(ui_lock)) || seek(ui_focus);
      if (keep) focusNode(keep, true);
      return;
    }

    ui.hero_box.empty();
    ui.hero = null;
    ui.hero_kind = '';
    ui.rows.empty();

    if (!ui.load) {
      loading_started = Date.now();
      ui.load = $('<div class="nl-loading">' +
        '<div class="nl-loading__title"></div>' +
        '<div class="nl-loading__text"></div>' +
        '<div class="nl-loading__bar"><div></div></div>' +
        '</div>');
      ui.load.find('.nl-loading__title').text(text('nova_loading_title', 'nova_lumio_loading_title'));
    }

    listHold().empty().append(ui.load).append(skeleton(3));
    loadingText();

    clearInterval(loading_timer);
    loading_timer = setInterval(loadingText, 1000);
  }

  function loadingText() {
    if (!ui.load || !ui.load.parent().length) return loadingStop();
    var seconds = Math.max(0, Math.round((Date.now() - loading_started) / 1000));
    var line = text('nova_loading_start', 'nova_lumio_loading_start') +
      ' \u00b7 ' + seconds + text('nova_sec', 'nova_lumio_sec');
    ui.load.find('.nl-loading__text').text(line);
    ui.load.find('.nl-loading__bar>div').css('width', Math.min(90, seconds * 7) + '%');
  }

  function loadingStop() {
    clearInterval(loading_timer);
    loading_timer = null;
    ui.load = null;
  }

  function noteStamp(native) {
    return [
      native.node.find('.online-empty__title,.lumio-empty__title,.empty__title').first().text().trim(),
      currentSourceKey(),
      sourceTitle(),
      (groups.sort || []).length,
      movie ? movie.id : 0
    ].join('|');
  }

  function notePanel(native) {
    var mark = noteStamp(native);
    var alive = ui.root && ui.root.parent().length && ui.list && ui.list.find('.nl-note').length;

    if (alive && note_sig === mark) {
      hostTimerStop(native);
      return ui.list.find('.nl-note').first();
    }

    note_sig = mark;

    uiFrame();
    loadingStop();
    lockRelease();
    switchDone();
    ui_open = '';
    buildHero();
    buildRows();

    var note = $('<div class="nl-note"><div class="nl-note__main">' +
      '<div class="nl-note__title"></div><div class="nl-note__text"></div>' +
      '<div class="nl-note__actions"></div></div></div>');

    var dead = currentSourceKey();
    if (dead && movie) probeSave(movie.id, dead, 'empty', 0);

    note.find('.nl-note__title').text(native.node.find('.online-empty__title,.lumio-empty__title,.empty__title').first().text().trim());
    note.find('.nl-note__text').text(native.node.find('.online-empty__time,.lumio-empty__time,.empty__descr').first().text().trim());

    var actions = note.find('.nl-note__actions');

    var addAction = function (label, icon, run, keep_hop) {
      var button = $('<div class="nl-btn selector"></div>');
      button.attr('data-nl-focus', 'note:' + actions.children().length);
      if (icon) button.append(icon);
      button.append($('<span></span>').text(label));
      bind(button, function () {
        if (!keep_hop) hopStop();
        try { run(); } catch (e) {}
      });
      actions.append(button);
      return button;
    };

    hopReset();
    hopStop();
    hostTimerStop(native);
    if (dead) hop.tried[dead] = true;

    var next = (groups.sort || []).length > 1 ? nextSource() : null;
    var auto = !!next && autoSwitchOn();

    if (next) {
      addAction(text('nova_try_source', 'nova_lumio_try_source')
        .replace('{name}', splitSourceName(next.title).name || next.title), ICON.play, function () {
        chooseSource(next);
      });
    }

    if ((groups.sort || []).length > 1) {
      addAction(text('nova_all_sources', 'nova_lumio_all_sources'), ICON.chevron, function () {
        uiToggle('source');
      }, true);
    }

    addAction(text('nova_retry', 'nova_lumio_retry'), ICON.refresh, function () {
      var comp = componentNow();
      if (reloadable(comp)) {
        signature = '';
        listHold().empty().append(skeleton(4));
        keepAlive(function () {
          if (typeof comp.reset === 'function') comp.reset();
          if (typeof comp.search === 'function') comp.search();
          else if (typeof comp.find === 'function') comp.find();
        });
        return;
      }
      try { Lampa.Activity.replace(); } catch (e) {}
    });

    if (auto) {
      var tic = 6;
      var slot = note.find('.nl-note__text');
      var name = splitSourceName(next.title).name || next.title;
      var render = function () {
        slot.text(text('nova_auto_next', 'nova_lumio_auto_next')
          .replace('{sec}', tic).replace('{name}', name));
      };

      render();
      hop_timer = setInterval(function () {
        if (!ui.root || !ui.root.parent().length || !slot.parent().length) return hopStop();
        if (ui_open === 'source') return;
        try {
          var ctrl = Lampa.Controller && Lampa.Controller.enabled ? Lampa.Controller.enabled() : null;
          if (ctrl && ctrl.name && ctrl.name !== 'content') return;
        } catch (e) {}
        tic--;
        render();
        if (tic > 0) return;
        hopStop();
        chooseSource(next);
      }, 1000);
    } else if (!next && (groups.sort || []).length > 1) {
      note.find('.nl-note__text').text(text('nova_dead_all', 'nova_lumio_dead_all'));
    }

    var search = root.find('.filter--search').first();
    if (search.length) {
      var clarify = $('<div class="nl-btn selector"></div>');
      clarify.attr('data-nl-focus', 'note:clarify');
      clarify.append(ICON.search).append($('<span></span>').text(text('nova_clarify', 'nova_lumio_clarify')));
      bind(clarify, function () {
        hopStop();
        try { search.trigger('hover:enter'); } catch (e) {}
      });
      actions.append(clarify);
    }

    stopCardWatchers();
    ui.list.empty().append(note);
    refreshCollection();

    var first = actions.find('.selector').first();
    var wanted = seek(ui_focus);
    if (!wanted || !$.contains(ui.root[0], wanted[0])) wanted = null;
    if (!wanted && first.length) wanted = first;
    if (!wanted) wanted = ui.rows.find('.nl-chip').first();
    if (wanted && wanted.length) {
      ui_focus = wanted.attr('data-nl-focus') || '';
      focusNode(wanted, true);
    }
    return note;
  }

  function showPage(start, focus) {
    lockRelease();
    ui_open = '';
    ui_focus = '';
    ui_page = start;
    ui_page_focus = typeof focus === 'number' ? focus : start;
    redraw();
  }

  function stamp(src) {
    var arr = src || items;
    return [
      arr.length,
      nav ? 'nav' : 'files',
      sourceTitle(),
      seasonNumber() || (groups.season ? groups.season.subtitle : ''),
      lumioActiveVoice(),
      ui_unwatched_only ? 1 : 0,
      extrasStamp(),
      viewMode(),
      ui_open,
      ui_page,
      arr.length ? arr[0].title : '',
      arr.filter(function (i) { return isSeen(i); }).length
    ].join('|');
  }

  function draw() {
    if (!enabled() || busy) return;
    try {
      drawInner();
    } catch (e) {
      busy = false;
      signature = '';
      try {
        if (root && (!ui.list || !ui.list.find('.nl-card').length)) {
          root.removeClass('nova-lumio-scope nova-lumio-chips');
          root.find('.nova-lumio-hidden').removeClass('nova-lumio-hidden');
        }
      } catch (err) {}
    }
  }

  function drawInner() {

    var found = scope();
    if (!found) return;

    root = found.root;
    host = found.body[0];
    movie = found.movie;
    patchHost(componentNow());
    var liveFilter = activeFilter(root);
    if (liveFilter) filter = liveFilter;
    else if (filter) {
      try {
        var fr = filter.render && filter.render();
        if (!fr || !fr.length || !$.contains(root[0], fr[0])) filter = null;
      } catch (e) { filter = null; }
    }
    groups = readGroups(filter);
    extras = readExtras();

    var uiAttached = !!(ui.root && ui.root[0] && host && $.contains(host, ui.root[0]));
    var hasRenderedCards = !!(uiAttached && ui.list && ui.list.find('.nl-card').length && !ui.list.find('.nl-skeleton,.nl-loading').length);

    var native = nativeState();
    if (native) {
      if (native.kind === 'loading' && hasRenderedCards && !switch_guard_timer) {
        // Ignore transient mid-refresh loader when real cards are already rendered (e.g. exiting player)
        clearTimeout(transient_empty_timer);
        transient_empty_timer = setTimeout(function () {
          transient_empty_timer = null;
          if (inSkin() && !busy) draw();
        }, 260);
        return;
      }
      busy = true;
      knownRemember();
      root.addClass('nova-lumio-scope nova-lumio-chips');
      native.node.addClass('nova-lumio-hidden');
      items = [];
      signature = '';
      if (native.kind === 'loading') {
        if (pendingLive() && ui.list && ui.list.find('.nl-skeleton').length) {
          busy = false;
          return;
        }
        loadingPanel();
      } else notePanel(native);
      busy = false;
      return;
    }

    clearTimeout(transient_empty_timer);
    transient_empty_timer = null;

    serial = !!(movie.name || movie.number_of_seasons);
    var list = collect();
    if (!list.length) {
      if (hasRenderedCards) {
        // Keep existing UI visible during transient DOM rebuilds (never flash blank / wipe after player exit!)
        clearTimeout(transient_empty_timer);
        transient_empty_timer = setTimeout(function () {
          transient_empty_timer = null;
          if (!inSkin() || busy) return;
          var recheck = collect();
          if (recheck.length) {
            draw();
          } else if (blank() && !nativeState()) {
            // Host stayed genuinely empty — try restoring quietly only if still empty on next check
            signature = '';
          }
        }, 220);
        return;
      }
      if (blank()) {
        busy = true;
        root.addClass('nova-lumio-scope nova-lumio-chips');
        items = [];
        signature = '';
        loadingPanel();
        busy = false;
      }
      return;
    }

    var files = list.filter(function (item) { return !item.folder; });
    nav = files.length === 0;
    serial = !!(movie.name || movie.number_of_seasons) && !nav;

    var mark = stamp(list);

    if (uiAttached && signature === mark && ui.list && ui.list.children().length && !ui.list.find('.nl-skeleton,.nl-loading,.nl-note').length) return;

    items = list;
    busy = true;
    signature = mark;
    note_sig = '';
    knownRemember();

    hopStop();
    hopReset();
    loadingStop();
    root.addClass('nova-lumio-scope nova-lumio-chips');
    uiFrame();

    if (!nav) {
      var current = null;
      (groups.sort || []).forEach(function (entry) {
        if (entry.selected) current = entry;
      });
      var key = current ? (current.source || current.title) : '';
      if (key) {
        probeSave(movie.id, key, 'ok', files.length);
        var best = '';
        files.forEach(function (item) {
          var label = shortQuality(item.quality);
          if ((QUALITY_RANK[label] || 0) > (QUALITY_RANK[best] || 0)) best = label;
        });
        rememberQuality(key, best, true);
      }
    }

    hideHost();
    list.forEach(function (item) {
      item.origin.removeClass('selector');
    });

    var grid = !nav && list.length > 0 && viewMode() === 'grid';
    if (grid) ui.list.addClass('nl__list--grid');
    else ui.list.removeClass('nl__list--grid');

    var filterUnwatched = !!(serial && !nav && ui_unwatched_only && unwatchedChipEnabled());
    if (filterUnwatched) {
      var hasAnyUnwatched = list.some(function (it) { return !it.soon && !it.folder && !isSeen(it); });
      if (!hasAnyUnwatched) {
        ui_unwatched_only = false;
        filterUnwatched = false;
      }
    }

    var visibleList = filterUnwatched
      ? list.filter(function (it) { return it.folder || (!it.soon && !isSeen(it)); })
      : list;

    var paged = !nav && visibleList.length > JUMP_FROM;
    var start = 0;
    var end = visibleList.length - 1;

    if (paged) {
      var all = pages(visibleList.length);
      var page;
      if (ui_page < 0 || ui_page >= visibleList.length) {
        var resume = pickResume(visibleList);
        var rPos = resume ? visibleList.indexOf(resume) : 0;
        page = pageAt(all, rPos >= 0 ? rPos : 0);
      } else page = pageAt(all, ui_page);
      ui_page = page.start;
      start = page.start;
      end = page.end;
    } else ui_page = 0;

    var curSeasonKey = (serial && !nav) ? seasonEpCacheKey(seasonNumber()) : '';
    var curSeasonMap = curSeasonKey ? readSeasonEpStore(curSeasonKey) : null;
    var curSeasonHasKey = !!curSeasonKey;

    list.forEach(function (it) { it.card = null; });
    stopCardWatchers();
    ui.list.empty();
    var frag = document.createDocumentFragment ? document.createDocumentFragment() : null;
    for (var vi = start; vi <= end; vi++) {
      var item = visibleList[vi];
      if (!item) continue;
      var built = buildCard(item, grid, curSeasonMap, curSeasonHasKey);
      if (frag && built && built[0]) frag.appendChild(built[0]);
      else ui.list.append(built);
    }
    if (frag && ui.list[0]) ui.list[0].appendChild(frag);
    listFree();

    var button = buildHero();
    buildRows();

    var locked = lockActive();
    var fallback = false;
    if (ui_page_focus >= 0) {
      var wanted = list[ui_page_focus];
      if (wanted && wanted.card && !wanted.soon && wanted.card.hasClass('selector')) fallback = wanted.card;
      ui_page_focus = -1;
    }
    if (!fallback && ui_open) {
      var entry = dropEntry();
      if (entry) fallback = $(entry);
    }
    if (!fallback && button && button.length && !locked && !ui_open) fallback = button;
    if (!fallback) fallback = ui.list.find('.nl-card.selector').first();

    restoreFocus(fallback);
    if (locked) lockRelease();
    switchDone();
    busy = false;
    relayout();
    probeSchedule();
    watchHostBadges();
    enrichSeasonEpisodes();
  }

  var relayout_timer = null;

  function relayout() {
    try {
      if (!Lampa.Layer || typeof Lampa.Layer.update !== 'function') return;
      var current = Lampa.Activity.active();
      if (!current || !current.activity) return;
      var target = current.activity.render();
      Lampa.Layer.update(target);
      clearTimeout(relayout_timer);
      relayout_timer = setTimeout(function () {
        relayout_timer = null;
        try { Lampa.Layer.update(target); } catch (e) {}
      }, 120);
    } catch (e) {}
  }

  function redraw() {
    signature = '';
    note_sig = '';
    stopCardWatchers();
    if (ui.list) ui.list.empty();
    draw();
  }

  var timer = null;
  var observer = null;
  var observed = null;

  function activeNode() {
    try {
      var current = Lampa.Activity.active();
      if (!current || !current.activity) return null;
      return current.activity.render()[0] || null;
    } catch (e) {
      return null;
    }
  }

  function scoped() {
    return !!(root && root.hasClass('nova-lumio-scope'));
  }

  var rafId = 0;
  var transient_empty_timer = null;

  function clearScheduled() {
    clearTimeout(timer);
    timer = null;
    clearTimeout(transient_empty_timer);
    transient_empty_timer = null;
    clearTimeout(relayout_timer);
    relayout_timer = null;
    clearTimeout(preselect_timer);
    preselect_timer = null;
    if (rafId && typeof cancelAnimationFrame === 'function') {
      try { cancelAnimationFrame(rafId); } catch (e) {}
      rafId = 0;
    }
  }

  function schedule() {
    if (busy) return;
    clearTimeout(timer);
    timer = null;
    if (rafId && typeof cancelAnimationFrame === 'function') {
      try { cancelAnimationFrame(rafId); } catch (e) {}
      rafId = 0;
    }
    if (!scoped()) {
      if (typeof requestAnimationFrame === 'function') {
        rafId = requestAnimationFrame(function () {
          rafId = 0;
          draw();
        });
      } else {
        timer = setTimeout(draw, 0);
      }
      return;
    }
    timer = setTimeout(draw, 35);
  }

  function scheduleNow() {
    if (busy) return;
    if (scoped()) return schedule();
    clearTimeout(timer);
    timer = null;
    if (rafId && typeof cancelAnimationFrame === 'function') {
      try { cancelAnimationFrame(rafId); } catch (e) {}
      rafId = 0;
    }
    draw();
    if (!scoped()) schedule();
  }

  function attach() {
    if (!window.MutationObserver || !enabled()) return;
    if (observer) observer.disconnect();

    var target = activeNode();
    if (!target) return;
    observed = target;

    observer = new MutationObserver(function (records) {
      try {
        for (var i = 0; i < records.length; i++) {
          var node = records[i].target;
          if (node && node.nodeType === 1) {
            var $node = $(node);
            if ($node.closest('.nova-lumio-root').length) continue;
            if (scoped() && $node.closest('.lumio-prestige__body,.lumio-prestige__markers,.lumio-prestige__audio,.lumio-prestige__badge,.lumio-prestige__info,.lumio-prestige__voice').length) continue;
          }
          if (pendingLive()) reattach();
          return scheduleNow();
        }
      } catch (e) {}
    });
    observer.observe(target, { childList: true, subtree: true });
  }

  function detach() {
    if (observer) observer.disconnect();
    observer = null;
    observed = null;
    stopCardWatchers();
    afterPlayerStop();
    hopStop();
    probeStop();
    probe_done_for = 0;
    clearScheduled();
    clearStartTimers();
    clearSwitchGuard();
    lockStopWatch();
    ui_unwatched_only = false;
    if (typeof cancelStreamResolve === 'function') { try { cancelStreamResolve(); } catch (e) {} }
    loadingStop();
    forget();
  }

  function syncItemMark(item, grid, vSet) {
    if (!item || item.soon || item.folder) return false;

    var prevPercent = item.percent || 0;
    var prevViewed = !!item.viewed;
    var prevUpdated = item.updated || 0;

    var line = item.origin ? item.origin.find('.time-line').first() : null;
    if (line && line.length) item.line = line;

    if (!item.hash) item.hash = resolveLumioHash(item);
    var percent = 0;
    var updated = 0;
    if (item.hash) {
      var tl = viewLumioTimeline(item, item.hash);
      percent = (tl && tl.percent) || 0;
      updated = (tl && tl.updated) || 0;
    }
    if (!percent && item.origin) {
      var progWrap = item.origin.find('.lumio-prestige__progress').first();
      var progVisible = !progWrap.length || progWrap.hasClass('nexus-progress--visible') || progWrap.hasClass('nexus-progress--done');
      if (progVisible) {
        var progBar = progWrap.length ? progWrap.find('i').first() : item.origin.find('.lumio-prestige__progress i').first();
        if (progBar.length) {
          var lumioRaw = (progBar.attr('style') || '').match(/([\d.]+)%/);
          if (lumioRaw) percent = parseFloat(lumioRaw[1]) || 0;
        }
      }
    }
    if (!percent && item.line && item.line.length) {
      var raw = (item.line.children('div').first().attr('style') || '').match(/([\d.]+)%/);
      if (raw) percent = parseFloat(raw[1]) || 0;
    }
    if (percent > 0 && (!line || !line.length)) {
      item.line = synthTimeLine(percent);
    }
    item.percent = percent;
    item.updated = percent > 0 ? (updated || prevUpdated) : 0;
    var bhash = item.beholdHash || resolveLumioBeholdHash(item);
    var vMap = vSet || viewedSet();
    var inViewed = !!(bhash && vMap[bhash]);
    var hasDoneDom = !!(item.origin && item.origin.find('.online-prestige__viewed,.nexus-progress--done').length);
    item.viewed = inViewed || hasDoneDom || percent >= SEEN_PERCENT;

    var changed = (item.percent !== prevPercent) || (item.viewed !== prevViewed) || (item.updated !== prevUpdated);

    var card = item.card;
    if (!card || !card.length) return changed;

    var box = card.find('.nl-card__line');
    if (percent > 0 && item.line && item.line.length) {
      if (!box.length) {
        changed = true;
        box = $('<div class="nl-card__line"></div>');
        if (grid) card.find('.nl-card__thumb').append(box);
        else box.addClass('nl-card__line--body').appendTo(card.find('.nl-card__body'));
      }
      box.empty().append(item.line.clone());
    } else if (box.length) {
      changed = true;
      box.remove();
    }
    if (changed) renderCardMeta(item, card);

    if (isSeen(item)) {
      if (grid) {
        var thumb = card.find('.nl-card__thumb');
        if (thumb.length && !thumb.find('.nl-card__viewed').length) {
          changed = true;
          thumb.append('<div class="nl-card__viewed">' + ICON.eye + '</div>');
        }
      } else {
        var side = card.find('.nl-card__side');
        if (side.length && !side.find('.nl-card__eye').length) {
          changed = true;
          side.append('<div class="nl-card__eye">' + ICON.eye + '</div>');
        }
      }
    } else if (card.find('.nl-card__viewed,.nl-card__eye').length) {
      changed = true;
      card.find('.nl-card__viewed,.nl-card__eye').remove();
    }
    return changed;
  }

  function refreshMarks(force) {
    if (!enabled()) return;
    if (!inSkin()) {
      var found = scope();
      if (found) {
        signature = '';
        try { draw(); } catch (e) {}
      }
      return;
    }
    if (!items.length || !ui.list || !ui.list.find('.nl-card').length) {
      var recovered = collect();
      if (recovered && recovered.length) {
        signature = '';
        try { draw(); } catch (e) {}
      }
      return;
    }
    var grid = !!(ui.list && ui.list.hasClass('nl__list--grid'));

    var vMap = viewedSet();
    var anyChanged = false;
    items.forEach(function (item) {
      if (syncItemMark(item, grid, vMap)) anyChanged = true;
    });

    if (force === false && !anyChanged) return;

    if (serial && ui_unwatched_only && unwatchedChipEnabled()) {
      signature = '';
      try { draw(); } catch (e) {}
      return;
    }

    var keep = last;
    try { buildHero(); } catch (e) {}
    try { buildRows(); } catch (e) {}
    if (keep && $.contains(document.body, keep) && shown(keep)) {
      last = keep;
      try {
        var now = Lampa.Controller.enabled();
        if (now && now.name === 'content') {
          refreshCollection();
          Lampa.Controller.collectionFocus(keep, host);
        }
      } catch (e) {}
    } else keepFocus();
    relayout();
  }

  var after_player = [];

  function afterPlayerStop() {
    after_player.forEach(function (id) { clearTimeout(id); });
    after_player = [];
    clearTimeout(soft_timer);
  }

  function refreshBurst() {
    afterPlayerStop();
    refreshMarks(true);
    [80, 400, 1200].forEach(function (wait) {
      after_player.push(setTimeout(function () { refreshMarks(false); }, wait));
    });
  }

  var soft_timer = null;

  function refreshSoft() {
    clearTimeout(soft_timer);
    soft_timer = setTimeout(function () {
      try {
        if (Lampa.Player && typeof Lampa.Player.opened === 'function' && Lampa.Player.opened()) return;
      } catch (e) {}
      refreshMarks();
    }, 250);
  }

  var outside = false;

  function hookPlayer() {
    try {
      if (Lampa.Player && Lampa.Player.listener) {
        Lampa.Player.listener.follow('destroy', function () {
          outside = false;
          refreshBurst();
        });
        Lampa.Player.listener.follow('external', function () {
          outside = true;
        });
      }
    } catch (e) {}

    try {
      if (Lampa.Timeline && Lampa.Timeline.listener && Lampa.Timeline.listener.follow) {
        Lampa.Timeline.listener.follow('update', refreshSoft);
      } else {
        Lampa.Listener.follow('state:changed', function (e) {
          if (e && e.target === 'timeline' && e.reason === 'update') refreshSoft();
        });
      }
    } catch (e) {}

    var back = function () {
      try {
        if (document.visibilityState && document.visibilityState !== 'visible') return;
      } catch (e) {}
      if (!outside) return;
      outside = false;
      refreshBurst();
    };

    try {
      document.addEventListener('visibilitychange', back, false);
      window.addEventListener('focus', back, false);
    } catch (e) {}
  }

  function hookQuality() {
    try {
      if (!Lampa.Player || !Lampa.Player.listener) return;
      Lampa.Player.listener.follow('start', function (data) {
        try {
          if (!enabled() || !inSkin()) return;
          var want = parseInt(preferredQuality(), 10);
          if (!want || !data || !data.quality || typeof data.quality !== 'object') return;
          var keys = Object.keys(data.quality);
          if (!keys.length) return;
          var best = null;
          var diff = Infinity;
          var lowest = null;
          var lowestNum = Infinity;
          for (var i = 0; i < keys.length; i++) {
            var num = parseQualityNum(keys[i]);
            if (!num) continue;
            if (num < lowestNum) {
              lowestNum = num;
              lowest = keys[i];
            }
            if (num <= want && (want - num) < diff) {
              best = keys[i];
              diff = want - num;
            }
          }
          if (!best) best = lowest;
          if (best && data.quality[best]) data.url = data.quality[best];
        } catch (e) {}
      });
    } catch (e) {}
  }

  function clearNovaCache() {
    LOGO_MEM = {};
    LOGO_WARM = {};
    LOGO_BLIND = {};
    LOGO_INFLIGHT = {};
    SEASON_PLANNED_INFLIGHT = {};
    probe_done_for = 0;
    probe_auto_stamp = '';
    probe_auto_memo = '';
    hop = { id: 0, tried: {} };
    save(LOGO_TONE_KEY, {});
    save(LOGO_CACHE_KEY, {});
    save(KNOWN_KEY, []);
    save('nova_lumio_source_quality_v2', {});
    save('nova_lumio_probe_cache', {});
    save('nova_lumio_season_cache', {});
    save(SEASON_EP_STORE_KEY, {});
    season_ep_cache = {};
    season_ep_pending = {};
    try {
      if (Lampa.Noty && typeof Lampa.Noty.show === 'function') {
        Lampa.Noty.show(label('nova_lumio_cache_cleared'));
      }
    } catch (e) {}
  }

  function settings() {
    try {
      Lampa.SettingsApi.addComponent({
        component: 'nova_skin_lumio',
        icon: '<svg height="36" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M18 1c.9 6.2 2.2 10.4 4.1 12.7C24 16 28 17.3 34 18c-6 .7-10 2-11.9 4.3C20.2 24.6 18.9 28.8 18 35c-.9-6.2-2.2-10.4-4.1-12.7C12 20 8 18.7 2 18c6-.7 10-2 11.9-4.3C15.8 11.4 17.1 7.2 18 1z" fill="white"/><circle cx="18" cy="18" r="3.6" fill="white"/></svg>',
        name: 'Nova Skin (Lumio)'
      });

      Lampa.SettingsApi.addParam({
        component: 'nova_skin_lumio',
        param: { name: ENABLED_KEY, type: 'trigger', default: true },
        field: {
          name: label('nova_lumio_set_enable'),
          description: label('nova_lumio_set_enable_descr')
        },
        onChange: function () {
          if (!enabled()) detach();
          try { Lampa.Activity.replace(); } catch (e) {}
        }
      });

      Lampa.SettingsApi.addParam({
        component: 'nova_skin_lumio',
        param: { name: 'nova_lumio_hero', type: 'trigger', default: true },
        field: {
          name: label('nova_lumio_set_hero'),
          description: label('nova_lumio_set_hero_descr')
        },
        onChange: function () { try { Lampa.Activity.replace(); } catch (e) {} }
      });

      Lampa.SettingsApi.addParam({
        component: 'nova_skin_lumio',
        param: { name: 'nova_lumio_hero_art', type: 'trigger', default: true },
        field: {
          name: label('nova_lumio_set_hero_art'),
          description: label('nova_lumio_set_hero_art_descr')
        },
        onChange: function () { try { Lampa.Activity.replace(); } catch (e) {} }
      });

      Lampa.SettingsApi.addParam({
        component: 'nova_skin_lumio',
        param: {
          name: 'nova_lumio_art_size',
          type: 'select',
          values: {
            auto: label('nova_lumio_art_auto'),
            w780: label('nova_lumio_art_780'),
            w1280: label('nova_lumio_art_1280'),
            original: label('nova_lumio_art_orig')
          },
          default: 'auto'
        },
        field: {
          name: label('nova_lumio_set_art_size'),
          description: label('nova_lumio_set_art_size_descr')
        },
        onChange: function () { try { Lampa.Activity.replace(); } catch (e) {} }
      });

      Lampa.SettingsApi.addParam({
        component: 'nova_skin_lumio',
        param: { name: 'nova_lumio_logo', type: 'trigger', default: true },
        field: {
          name: label('nova_lumio_set_logo'),
          description: label('nova_lumio_set_logo_descr')
        },
        onChange: function () {
          if (movie && ui.hero) heroLogo();
        }
      });

      Lampa.SettingsApi.addParam({
        component: 'nova_skin_lumio',
        param: { name: 'nova_lumio_fullscreen', type: 'trigger', default: true },
        field: {
          name: label('nova_lumio_set_full'),
          description: label('nova_lumio_set_full_descr')
        },
        onChange: function () { applyFullScreen(); }
      });

      Lampa.SettingsApi.addParam({
        component: 'nova_skin_lumio',
        param: { name: 'nova_lumio_fade', type: 'trigger', default: false },
        field: {
          name: label('nova_lumio_set_fade'),
          description: label('nova_lumio_set_fade_descr')
        },
        onChange: function () { applyEdgeFade(); }
      });

      Lampa.SettingsApi.addParam({
        component: 'nova_skin_lumio',
        param: { name: 'nova_lumio_probe', type: 'trigger', default: false },
        field: {
          name: label('nova_lumio_set_probe'),
          description: label('nova_lumio_set_probe_descr')
        },
        onChange: function () { redraw(); }
      });

      try {
        Lampa.Settings.listener.follow('open', function (e) {
          if (!e || e.name !== 'nova_skin_lumio' || !e.body) return;

          var mode = probeHook();
          var item = e.body.find('[data-name="nova_lumio_probe"]');
          if (!item.length) return;

          if (mode === 'disabled') {
            item.addClass('hide');
            return;
          }

          item.removeClass('hide');

          var descr = item.find('.settings-param__descr');
          if (!descr.length) return;

          if (mode === 'external') {
            descr.text(label('nova_lumio_set_probe_ext'));
            item.css('opacity', '.6');
          } else {
            descr.text(label('nova_lumio_set_probe_descr'));
            item.css('opacity', '');
          }
        });
      } catch (e) {}

      Lampa.SettingsApi.addParam({
        component: 'nova_skin_lumio',
        param: { name: 'nova_lumio_auto_switch', type: 'trigger', default: true },
        field: {
          name: label('nova_lumio_set_switch'),
          description: label('nova_lumio_set_switch_descr')
        }
      });

      Lampa.SettingsApi.addParam({
        component: 'nova_skin_lumio',
        param: {
          name: 'nova_lumio_view',
          type: 'select',
          values: {
            list: label('nova_lumio_view_list'),
            grid: label('nova_lumio_view_grid')
          },
          default: 'list'
        },
        field: {
          name: label('nova_lumio_set_view'),
          description: label('nova_lumio_set_view_descr')
        },
        onChange: function () { redraw(); }
      });

      Lampa.SettingsApi.addParam({
        component: 'nova_skin_lumio',
        param: {
          name: 'nova_lumio_quality',
          type: 'select',
          values: {
            auto: label('nova_lumio_set_quality_auto'),
            2160: '4K',
            1080: '1080p',
            720: '720p',
            480: '480p'
          },
          default: 'auto'
        },
        field: {
          name: label('nova_lumio_set_quality'),
          description: label('nova_lumio_set_quality_descr')
        }
      });

      Lampa.SettingsApi.addParam({
        component: 'nova_skin_lumio',
        param: {
          name: 'nova_lumio_focus_style',
          type: 'select',
          values: {
            ring: label('nova_lumio_set_focus_ring'),
            fill: label('nova_lumio_set_focus_fill')
          },
          default: 'ring'
        },
        field: {
          name: label('nova_lumio_set_focus'),
          description: label('nova_lumio_set_focus_descr')
        },
        onChange: function () { applyFocusStyle(); }
      });

      Lampa.SettingsApi.addParam({
        component: 'nova_skin_lumio',
        param: {
          name: 'nova_lumio_lite',
          type: 'select',
          values: {
            auto: label('nova_lumio_lite_auto'),
            on: label('nova_lumio_lite_on'),
            off: label('nova_lumio_lite_off')
          },
          default: 'auto'
        },
        field: {
          name: label('nova_lumio_set_lite'),
          description: label('nova_lumio_set_lite_descr')
        },
        onChange: function () { applyLiteMode(); }
      });

      Lampa.SettingsApi.addParam({
        component: 'nova_skin_lumio',
        param: { name: 'nova_lumio_unwatched_chip', type: 'trigger', default: true },
        field: {
          name: label('nova_lumio_set_unwatched'),
          description: label('nova_lumio_set_unwatched_descr')
        },
        onChange: function () {
          if (!unwatchedChipEnabled()) ui_unwatched_only = false;
          signature = '';
          draw();
        }
      });

      Lampa.SettingsApi.addParam({
        component: 'nova_skin_lumio',
        param: { name: 'nova_lumio_compact_mobile', type: 'trigger', default: true },
        field: {
          name: label('nova_lumio_set_mobile'),
          description: label('nova_lumio_set_mobile_descr')
        },
        onChange: function () { applyCompactMobile(); }
      });

      Lampa.SettingsApi.addParam({
        component: 'nova_skin_lumio',
        param: { name: 'nova_lumio_clear_cache', type: 'button' },
        field: {
          name: label('nova_lumio_set_clear_cache'),
          description: label('nova_lumio_set_clear_cache_descr')
        },
        onChange: function () { clearNovaCache(); }
      });

      Lampa.SettingsApi.addParam({
        component: 'nova_skin_lumio',
        param: { name: 'nova_lumio_about', type: 'static', default: true },
        field: {
          name: label('nova_lumio_set_about'),
          description: label('nova_lumio_set_about_descr')
        }
      });
    } catch (e) {}
  }

  function hookLogo() {
    try {
      Lampa.Listener.follow('full', function (e) {
        try {
          if (!e || e.type !== 'complite' || !enabled() || !logoOn()) return;
          var card = e.data && e.data.movie;
          if (!card || !card.id) return;
          logoFetch(card, function (path) {
            if (path) logoWarm(path);
          });
        } catch (err) {}
      });
    } catch (err) {}
  }

  var start_timers = [];

  function clearStartTimers() {
    for (var i = 0; i < start_timers.length; i++) clearTimeout(start_timers[i]);
    start_timers = [];
  }

  function start() {
    settings();
    hookLogo();
    addCSS();
    applyFocusStyle();
    applyFullScreen();
    applyEdgeFade();
    applyLiteMode();
    applyCompactMobile();
    handWatch();
    hookFilter();
    hookScroll();
    hookSelect();
    hookController();
    hookQuality();
    hookPlayer();
    hookRequest();
    hookXHR();

    var lastW = 0;
    var lastH = 0;
    try {
      lastW = window.innerWidth;
      lastH = window.innerHeight;
      var resizeTimer = null;
      window.addEventListener('resize', function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () {
          var nowW = window.innerWidth;
          var nowH = window.innerHeight;
          if (Math.abs(nowW - lastW) >= 24 || (lastH > lastW) !== (nowH > nowW)) {
            lastW = nowW;
            lastH = nowH;
            if (ui.rows && ui.rows.find('.nl-toolbar').length) {
              fitToolbar(ui.rows.find('.nl-toolbar'));
            }
          }
        }, 120);
      });
    } catch (e) {}

    try {
      if (Lampa.Listener && typeof Lampa.Listener.follow === 'function') {
        Lampa.Listener.follow('activity', function (e) {
          try {
            if (!e) return;
            if (e.type === 'start' || e.type === 'archive') {
              detach();
              aside = false;
              if (pendingLive()) {
                attach();
                if (reattach()) return schedule();
                switchDone();
                forget();
              }
              attach();
              draw();

              clearStartTimers();
              start_timers.push(setTimeout(function () {
                if (!enabled()) return;
                try { attach(); draw(); } catch (err) {}
              }, 100));
              start_timers.push(setTimeout(function () {
                if (!enabled()) return;
                try { attach(); draw(); } catch (err) {}
              }, 450));
            }
            if (e.type === 'destroy') {
              clearStartTimers();
              if (pendingLive()) {
                if (observer) observer.disconnect();
                observer = null;
                observed = null;
                clearTimeout(timer);
                lockStopWatch();
                leaveGuard();
                return;
              }
              detach();
            }
          } catch (err) {}
        });
      }
    } catch (e) {}

    try {
      if (Lampa.Controller && Lampa.Controller.listener && typeof Lampa.Controller.listener.follow === 'function') {
        Lampa.Controller.listener.follow('toggle', function (e) {
          try {
            if (!e || e.name !== 'content') return;
            var target = activeNode();
            if (target && target !== observed) {
              aside = false;
              if (pendingLive()) {
                forget();
                attach();
                if (reattach()) return schedule();
                switchDone();
              }
              detach();
              attach();
              return scheduleNow();
            }
            schedule();
          } catch (err) {}
        });
      }
    } catch (e) {}
  }

  var LOGO_CSS = ".nova-lumio-root .nl-hero__title--logo>img.nl-logo--edge{-webkit-filter:drop-shadow(0 0 .02em rgba(255,255,255,.9)) drop-shadow(0 0 .06em rgba(255,255,255,.45)) drop-shadow(0 .04em .12em rgba(0,0,0,.5));filter:drop-shadow(0 0 .02em rgba(255,255,255,.9)) drop-shadow(0 0 .06em rgba(255,255,255,.45)) drop-shadow(0 .04em .12em rgba(0,0,0,.5))}";

  var LOGO_HOLD = '.nova-lumio-root .nl-loading,.nova-lumio-root .nl-note{width:100%;-webkit-box-flex:1;-webkit-flex:1 1 100%;-ms-flex:1 1 100%;flex:1 1 100%;min-width:0}'+
    '.nova-lumio-root .nl-skeleton{width:100%;-webkit-box-flex:1;-webkit-flex:1 1 100%;-ms-flex:1 1 100%;flex:1 1 100%;min-width:0}'+
    '.nova-lumio-root .nl-hero__title{min-height:2.3em}'+
    '.nova-lumio-root .nl-hero__title--logo{display:-webkit-box;display:-webkit-flex;display:-ms-flexbox;display:flex;-webkit-box-align:end;-webkit-align-items:flex-end;-ms-flex-align:end;align-items:flex-end;min-height:2.3em}'+
    '.nova-lumio-root .nl-hero__mark.nl-hero__title--logo{min-height:0}'+
    '@media screen and (max-width:580px){.nova-lumio-root .nl-hero__title{min-height:2.1em}.nova-lumio-root .nl-hero__title--logo{min-height:2.1em}}'+
    '.nova-lumio-root .nl-skeleton--grid{display:-webkit-box;display:-webkit-flex;display:-ms-flexbox;display:flex;-webkit-flex-wrap:wrap;-ms-flex-wrap:wrap;flex-wrap:wrap;margin:0 -.45em}'+
    '.nova-lumio-root .nl-skeleton--grid .nl-skeleton__row{display:block;width:25%;margin:0 0 1em 0;padding:0 .45em;background:none;-webkit-border-radius:0;border-radius:0}'+
    '.nova-lumio-root .nl-skeleton--grid .nl-skeleton__thumb{width:100%;height:0;padding-top:56%;-webkit-border-radius:.5em;border-radius:.5em}'+
    '.nova-lumio-root .nl-skeleton--grid .nl-skeleton__body{padding:.5em .1em 0 .1em}'+
    '.nova-lumio-root .nl-skeleton--grid .nl-skeleton__line{height:.8em;margin-bottom:.4em}'+
    '@media screen and (max-width:860px){.nova-lumio-root .nl-skeleton--grid .nl-skeleton__row{width:33.3333%}}'+
    '@media screen and (max-width:580px){.nova-lumio-root .nl-skeleton--grid .nl-skeleton__row{width:50%}}';

  var BADGE_CSS = [
    '.nova-lumio-root .nl__list--grid .nl-card__num{padding:.45em 0 0 .5em;font-size:1em}',
    '.nova-lumio-root .nl__list--grid .nl-card__side{top:.45em;right:.95em;text-align:right}',
    '.nova-lumio-root .nl__list--grid .nl-card__num>span,.nova-lumio-root .nl__list--grid .nl-card__quality{display:inline-block;font-size:1em;font-weight:600;line-height:1.3;letter-spacing:.02em;padding:.1em .42em;-webkit-border-radius:.35em;border-radius:.35em;background:rgba(10,11,17,.62);-webkit-box-shadow:0 .12em .45em rgba(0,0,0,.4);box-shadow:0 .12em .45em rgba(0,0,0,.4);text-shadow:none;color:#fff}',
    '.nova-lumio-root .nl__list--grid .nl-card__thumb:not(.nl-card__thumb--loaded) .nl-card__num>span,.nova-lumio-root .nl__list--grid .nl-card__thumb--fallback .nl-card__num>span{background:rgba(10,11,17,.62);padding:.1em .42em;-webkit-box-shadow:0 .12em .45em rgba(0,0,0,.4);box-shadow:0 .12em .45em rgba(0,0,0,.4)}'
  ].join('');

  var SKIN_CSS = ".nova-lumio-root{padding:0 0 3em 0}.nova-lumio-root *{-webkit-box-sizing:border-box;box-sizing:border-box}.nova-lumio-root .nl-hero{position:relative;overflow:hidden;-webkit-border-radius:1.2em;border-radius:1.2em;margin-bottom:1.7em;background:rgba(255,255,255,.06);min-height:13em}.nova-lumio-root .nl-hero--compact{min-height:0;margin-bottom:1.3em}.nova-lumio-root .nl-hero--compact .nl-hero__body{padding:1.1em 1.4em;max-width:100%;min-height:5.2em;display:-webkit-box;display:-webkit-flex;display:-ms-flexbox;display:flex;-webkit-box-orient:vertical;-webkit-box-direction:normal;-webkit-flex-direction:column;-ms-flex-direction:column;flex-direction:column;-webkit-box-pack:center;-webkit-justify-content:center;-ms-flex-pack:center;justify-content:center}.nova-lumio-root .nl-hero--compact .nl-hero__actions{margin:0}.nova-lumio-root .nl-hero--compact .nl-btn--main{margin-bottom:0}.nova-lumio-root .nl-hero--compact .nl-hero__season{margin:.6em 0 0 .2em;font-size:.95em;opacity:.55}.nova-lumio-root .nl-hero--compact .nl-hero__progress{position:absolute;left:0;right:0;bottom:0;width:auto;height:.3em;margin:0;-webkit-border-radius:0;border-radius:0}.nova-lumio-root .nl-hero--compact .nl-hero__shade{background:-webkit-linear-gradient(left,rgba(10,11,17,.88) 0%,rgba(10,11,17,.6) 45%,rgba(10,11,17,.15) 100%);background:linear-gradient(90deg,rgba(10,11,17,.88) 0%,rgba(10,11,17,.6) 45%,rgba(10,11,17,.15) 100%)}.nova-lumio-root .nl-hero__bg{position:absolute;top:0;left:0;right:0;bottom:0}.nova-lumio-root .nl-hero__bg img{display:block;width:100%;height:100%;-o-object-fit:cover;object-fit:cover;opacity:0;-webkit-transition:opacity .35s;transition:opacity .35s}.nova-lumio-root .nl-hero__bg--loaded img{opacity:1}.nova-lumio-root .nl-hero__shade{position:absolute;top:0;left:0;right:0;bottom:0;background:-webkit-linear-gradient(left,rgba(10,11,17,.9) 0%,rgba(10,11,17,.62) 32%,rgba(10,11,17,.2) 62%,rgba(10,11,17,0) 84%);background:linear-gradient(90deg,rgba(10,11,17,.9) 0%,rgba(10,11,17,.62) 32%,rgba(10,11,17,.2) 62%,rgba(10,11,17,0) 84%)}.nova-lumio-root .nl-hero__body{position:relative;padding:2.2em;max-width:72%}.nova-lumio-root .nl-hero__title{font-size:2.3em;font-weight:600;line-height:1.15;margin-bottom:.35em;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.nova-lumio-root .nl-hero__meta{display:-webkit-box;display:-webkit-flex;display:-ms-flexbox;display:flex;-webkit-flex-wrap:wrap;-ms-flex-wrap:wrap;flex-wrap:wrap;-webkit-box-align:center;-webkit-align-items:center;-ms-flex-align:center;align-items:center;font-size:1.1em;margin-bottom:.7em}.nova-lumio-root .nl-hero__meta>*{margin:0 .7em .3em 0;opacity:.8}.nova-lumio-root .nl-hero__meta>.nl-badge{opacity:1}.nova-lumio-root .nl-hero__descr{font-size:1.05em;line-height:1.45;opacity:.65;margin-bottom:1.2em;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.nova-lumio-root .nl-hero__actions{display:-webkit-box;display:-webkit-flex;display:-ms-flexbox;display:flex;-webkit-flex-wrap:wrap;-ms-flex-wrap:wrap;flex-wrap:wrap;-webkit-box-align:center;-webkit-align-items:center;-ms-flex-align:center;align-items:center;min-width:0}.nova-lumio-root .nl-hero__actions>.nl-btn{-webkit-flex-shrink:0;-ms-flex-negative:0;flex-shrink:0;margin:0 .8em .4em 0}.nova-lumio-root .nl-hero__hint{font-size:1em;line-height:1.5;opacity:.55;margin:0;padding:.1em .15em;overflow:hidden;white-space:nowrap;-o-text-overflow:ellipsis;text-overflow:ellipsis;min-width:0;-webkit-box-flex:1;-webkit-flex:1 1 14em;-ms-flex:1 1 14em;flex:1 1 14em}.nova-lumio-root .nl-hero__progress{position:absolute;left:0;right:0;bottom:0;height:.3em;width:auto;-webkit-border-radius:0;border-radius:0;background:rgba(255,255,255,.2);margin:0;overflow:hidden}.nova-lumio-root .nl-hero__progress .time-line{display:block !important;height:100%;margin:0;background:none}.nova-lumio-root .nl-hero__progress .time-line>div{height:100%;background:#fff}.nova-lumio-root .nl-badge{display:inline-block;padding:.2em .55em;-webkit-border-radius:.35em;border-radius:.35em;background:rgba(255,255,255,.18);font-size:.78em;font-weight:600;letter-spacing:.04em;line-height:1.4}.nova-lumio-root .nl-btn{position:relative;display:-webkit-box;display:-webkit-flex;display:-ms-flexbox;display:flex;-webkit-box-align:center;-webkit-align-items:center;-ms-flex-align:center;align-items:center;padding:.7em 1.5em;-webkit-border-radius:2.4em;border-radius:2.4em;background:rgba(255,255,255,.12);font-size:1.15em;white-space:nowrap;margin:0 .8em .5em 0}.nova-lumio-root .nl-btn>svg{width:1.15em;height:1.15em;margin-right:.6em;-webkit-flex-shrink:0;-ms-flex-negative:0;flex-shrink:0}.nova-lumio-root .nl-btn.focus{background:#fff;color:#000}.nova-lumio-root .nl-btn--main{background:rgba(255,255,255,.82);color:#000}.nova-lumio-root .nl-btn--main.focus{background:#fff;-webkit-box-shadow:0 .25em .9em rgba(0,0,0,.45);box-shadow:0 .25em .9em rgba(0,0,0,.45)}.nova-lumio-root .nl-btn--ghost{background:rgba(255,255,255,.14);font-size:1.05em}.nova-lumio-root .nl-chip{position:relative;display:-webkit-box;display:-webkit-flex;display:-ms-flexbox;display:flex;-webkit-box-align:center;-webkit-align-items:center;-ms-flex-align:center;align-items:center;padding:.55em 1.1em;-webkit-border-radius:2em;border-radius:2em;background:rgba(255,255,255,.07);margin:0 .7em .7em 0;font-size:1.05em;white-space:nowrap;max-width:24em}.nova-lumio-root .nl-chip.focus{background:#fff;color:#000}.nova-lumio-root .nl-chip--active{background:rgba(255,255,255,.16);-webkit-box-shadow:inset 0 0 0 .1em rgba(255,255,255,.5);box-shadow:inset 0 0 0 .1em rgba(255,255,255,.5)}.nova-lumio-root .nl-chip--active.focus{-webkit-box-shadow:0 .2em .7em rgba(0,0,0,.4);box-shadow:0 .2em .7em rgba(0,0,0,.4)}.nova-lumio-root .nl-chip__badge{font-size:.7em;font-weight:600;padding:.2em .45em;-webkit-border-radius:.35em;border-radius:.35em;background:rgba(255,255,255,.2);margin-right:.6em;line-height:1.4}.nova-lumio-root .nl-chip.focus .nl-chip__badge{background:rgba(0,0,0,.12)}.nova-lumio-root .nl-chip--more{opacity:.75}.nova-lumio-root .nl-chip__label{line-height:1.5;padding:.05em .1em;overflow:hidden;-o-text-overflow:ellipsis;text-overflow:ellipsis;min-width:0}.nova-lumio-root .nl-chip>svg{width:1em;height:1em;-webkit-flex-shrink:0;-ms-flex-negative:0;flex-shrink:0}.nova-lumio-root .nl-chip__label+svg{margin-left:.6em;opacity:.6}.nova-lumio-root .nl-chip>svg:first-child{margin-right:.55em;opacity:.7}.nova-lumio-root .nl-chip--busy .nl-chip__label{opacity:.5}.nova-lumio-root .nl-chip__dot{width:.5em;height:.5em;-webkit-border-radius:50%;border-radius:50%;margin-left:.6em;-webkit-flex-shrink:0;-ms-flex-negative:0;flex-shrink:0;background:#4ade80}.nova-lumio-root .nl-chip--checking{opacity:.55}.nova-lumio-root .nl-chip--empty{opacity:.35}.nova-lumio-root .nl-toolbar{display:-webkit-box;display:-webkit-flex;display:-ms-flexbox;display:flex;-webkit-flex-wrap:nowrap;-ms-flex-wrap:nowrap;flex-wrap:nowrap;-webkit-box-align:center;-webkit-align-items:center;-ms-flex-align:center;align-items:center;margin-bottom:1em;min-width:0;overflow:hidden}.nova-lumio-root .nl-toolbar>*{margin-bottom:0;vertical-align:middle}.nova-lumio-root .nl-toolbar .nl-chip{-webkit-flex-shrink:1;-ms-flex-negative:1;flex-shrink:1;min-width:4.5em;margin-bottom:0}.nova-lumio-root .nl-toolbar__label{font-size:.95em;letter-spacing:.12em;text-transform:uppercase;opacity:.45;margin:0 .9em 0 0;-webkit-flex-shrink:0;-ms-flex-negative:0;flex-shrink:0}.nova-lumio-root .nl-toolbar--tight{font-size:.95em}.nova-lumio-root .nl-toolbar--tight .nl-toolbar__label{display:none}.nova-lumio-root .nl-toolbar--tight .nl-chip{-webkit-flex-shrink:0;-ms-flex-negative:0;flex-shrink:0;max-width:none;padding:.5em 1em;margin-right:.6em}.nova-lumio-root .nl-toolbar--tighter{font-size:.85em}.nova-lumio-root .nl-toolbar--tighter .nl-toolbar__label{display:none}.nova-lumio-root .nl-toolbar--tighter .nl-chip{-webkit-flex-shrink:0;-ms-flex-negative:0;flex-shrink:0;max-width:none;padding:.45em .85em;margin-right:.5em}.nova-lumio-root .nl-toolbar--tighter .nl-chip__badge{margin-right:.4em}.nova-lumio-root .nl-toolbar .nl-btn--main{margin:0 1.4em 0 0;font-size:1.1em;padding:.55em 1.3em}.nova-lumio-root .nl-toolbar .nl-btn__label{max-width:18em;overflow:hidden;-o-text-overflow:ellipsis;text-overflow:ellipsis;white-space:nowrap}.nova-lumio-root .nl-card{position:relative;display:-webkit-box;display:-webkit-flex;display:-ms-flexbox;display:flex;-webkit-box-align:center;-webkit-align-items:center;-ms-flex-align:center;align-items:center;padding:.7em;-webkit-border-radius:.9em;border-radius:.9em;background:rgba(255,255,255,.05);margin-bottom:.7em}.nova-lumio-root .nl-card.focus{background:#fff;color:#000}.nova-lumio-root .nl-card__thumb{position:relative;width:10.5em;height:5.9em;-webkit-flex-shrink:0;-ms-flex-negative:0;flex-shrink:0;-webkit-border-radius:.5em;border-radius:.5em;overflow:hidden;background:rgba(0,0,0,.35)}.nova-lumio-root .nl-card__thumb img{position:absolute;top:0;left:0;width:100%;height:100%;-o-object-fit:cover;object-fit:cover;opacity:0;-webkit-transition:opacity .3s;transition:opacity .3s}.nova-lumio-root .nl-card__thumb--loaded img{opacity:1}.nova-lumio-root .nl-card__num>span{display:inline-block;padding:.06em .38em;-webkit-border-radius:.35em;border-radius:.35em;background:rgba(10,11,17,.62);-webkit-box-shadow:0 .12em .45em rgba(0,0,0,.4);box-shadow:0 .12em .45em rgba(0,0,0,.4)}.nova-lumio-root .nl-card__thumb:not(.nl-card__thumb--loaded) .nl-card__num>span,.nova-lumio-root .nl-card__thumb--fallback .nl-card__num>span,.nova-lumio-root .nl-card__thumb--poster .nl-card__num>span{padding:0;background:none;-webkit-box-shadow:none;box-shadow:none}.nova-lumio-root .nl-card__num{position:absolute;top:0;left:0;right:0;bottom:0;display:-webkit-box;display:-webkit-flex;display:-ms-flexbox;display:flex;-webkit-box-align:center;-webkit-align-items:center;-ms-flex-align:center;align-items:center;-webkit-box-pack:center;-webkit-justify-content:center;-ms-flex-pack:center;justify-content:center;font-size:1.7em;font-weight:600;color:#fff;text-shadow:0 .05em .2em rgba(0,0,0,.7)}.nova-lumio-root .nl-card__thumb--loaded .nl-card__num{-webkit-box-pack:end;-webkit-justify-content:flex-end;-ms-flex-pack:end;justify-content:flex-end;-webkit-box-align:end;-webkit-align-items:flex-end;-ms-flex-align:end;align-items:flex-end;font-size:1.1em;padding:0 .5em .35em 0}.nova-lumio-root .nl-card__thumb--fallback.nl-card__thumb--loaded img{opacity:.4}.nova-lumio-root .nl-card__thumb--fallback.nl-card__thumb--loaded .nl-card__num{-webkit-box-pack:center;-webkit-justify-content:center;-ms-flex-pack:center;justify-content:center;-webkit-box-align:center;-webkit-align-items:center;-ms-flex-align:center;align-items:center;font-size:1.7em;padding:0}.nova-lumio-root .nl-card__viewed{position:absolute;top:.5em;left:.5em;width:.5em;height:.5em;-webkit-border-radius:50%;border-radius:50%;background:#fff;opacity:.85;-webkit-box-shadow:0 0 0 .16em rgba(0,0,0,.4);box-shadow:0 0 0 .16em rgba(0,0,0,.4)}.nova-lumio-root .nl-card__line{position:absolute;left:0;right:0;bottom:0;height:.28em;background:rgba(0,0,0,.5)}.nova-lumio-root .nl-card__line .time-line{display:block !important;height:100%;margin:0;background:none}.nova-lumio-root .nl-card__line .time-line>div{height:100%;background:#fff}.nova-lumio-root .nl-card__body{-webkit-box-flex:1;-webkit-flex-grow:1;-ms-flex-positive:1;flex-grow:1;padding:0 1.2em;min-width:1em;overflow:hidden}.nova-lumio-root .nl-card__title{font-size:1.25em;line-height:1.4;margin-bottom:.3em;padding-bottom:.05em;overflow:hidden;display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical}.nova-lumio-root .nl-card__meta{font-size:.95em;line-height:1.45;opacity:.6;padding-bottom:.05em;overflow:hidden;display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical}.nova-lumio-root .nl-card__meta .nl-dot{margin:0 .5em;opacity:.6}.nova-lumio-root .nl-card__side{-webkit-flex-shrink:0;-ms-flex-negative:0;flex-shrink:0;text-align:center;padding-right:.7em}.nova-lumio-root .nl-card__time{font-size:.95em;opacity:.6;margin-top:.4em}.nova-lumio-root .nl-card--nav .nl-card__body{display:-webkit-box;display:-webkit-flex;display:-ms-flexbox;display:flex;-webkit-box-align:center;-webkit-align-items:center;-ms-flex-align:center;align-items:center}.nova-lumio-root .nl-card--nav .nl-card__body{-webkit-flex-wrap:wrap;-ms-flex-wrap:wrap;flex-wrap:wrap}.nova-lumio-root .nl-card--nav .nl-card__title{-webkit-box-flex:1;-webkit-flex-grow:1;-ms-flex-positive:1;flex-grow:1;margin-bottom:0}.nova-lumio-root .nl-card--nav .nl-card__meta{width:100%;margin-top:.2em;font-size:.85em}.nova-lumio-root .nl-card__go{-webkit-flex-shrink:0;-ms-flex-negative:0;flex-shrink:0;opacity:.45;padding-left:1em}.nova-lumio-root .nl-card__go>svg{width:1.2em;height:1.2em;-webkit-transform:rotate(-90deg);transform:rotate(-90deg)}.nova-lumio-root .nl-card--slim{padding:.75em 1.1em}.nova-lumio-root .nl-card--slim .nl-card__thumb{display:none}.nova-lumio-root .nl-card--slim .nl-card__body{padding-left:0}.nova-lumio-root .nl-card--slim .nl-card__title{font-size:1.2em;margin-bottom:0}.nova-lumio-root .nl-card__line--body{position:static;height:.25em;margin-top:.55em;-webkit-border-radius:.2em;border-radius:.2em;background:rgba(255,255,255,.18)}.nova-lumio-root .nl-card.focus .nl-card__line--body{background:rgba(0,0,0,.16)}.nova-lumio-root .nl-card.focus .nl-card__line--body .time-line>div{background:#000}.nova-lumio-root .nl-card--slim .nl-card__line{position:static;height:.25em;margin-top:.5em;-webkit-border-radius:.2em;border-radius:.2em;background:rgba(255,255,255,.16)}.nova-lumio-root .nl-card--slim.focus .nl-card__line{background:rgba(0,0,0,.15)}.nova-lumio-root .nl-card--slim.focus .nl-card__line .time-line>div{background:#000}.nova-lumio-root .nl-card--file .nl-card__thumb{width:4.4em;height:4.4em}.nova-lumio-root .nl-skeleton__row{display:-webkit-box;display:-webkit-flex;display:-ms-flexbox;display:flex;-webkit-box-align:center;-webkit-align-items:center;-ms-flex-align:center;align-items:center;padding:.7em;-webkit-border-radius:.9em;border-radius:.9em;background:rgba(255,255,255,.04);margin-bottom:.7em;-webkit-animation:novalumiopulse 1.4s infinite;animation:novalumiopulse 1.4s infinite}.nova-lumio-root .nl-skeleton__thumb{width:10.5em;height:5.9em;-webkit-border-radius:.5em;border-radius:.5em;background:rgba(255,255,255,.08);-webkit-flex-shrink:0;-ms-flex-negative:0;flex-shrink:0}.nova-lumio-root .nl-skeleton__body{-webkit-box-flex:1;-webkit-flex-grow:1;-ms-flex-positive:1;flex-grow:1;padding-left:1.2em}.nova-lumio-root .nl-skeleton__line{height:1em;-webkit-border-radius:.3em;border-radius:.3em;background:rgba(255,255,255,.08);margin-bottom:.7em}.nova-lumio-root .nl-skeleton__line--short{width:35%;margin-bottom:0}@-webkit-keyframes novalumiopulse{0%{opacity:.45}50%{opacity:1}100%{opacity:.45}}@keyframes novalumiopulse{0%{opacity:.45}50%{opacity:1}100%{opacity:.45}}.nova-lumio-root .nl-loading{padding:1.6em 1.8em;-webkit-border-radius:1em;border-radius:1em;background:rgba(255,255,255,.05);margin-bottom:1.2em}.nova-lumio-root .nl-loading__title{font-size:1.4em;margin-bottom:.35em}.nova-lumio-root .nl-loading__text{font-size:1.05em;opacity:.6;margin-bottom:1em}.nova-lumio-root .nl-loading__bar{position:relative;height:.3em;-webkit-border-radius:.3em;border-radius:.3em;background:rgba(255,255,255,.14);overflow:hidden}.nova-lumio-root .nl-loading__bar>div{height:100%;width:0;background:#fff;-webkit-transition:width .4s;transition:width .4s}.nova-lumio-root .nl-note{display:-webkit-box;display:-webkit-flex;display:-ms-flexbox;display:flex;-webkit-box-align:center;-webkit-align-items:center;-ms-flex-align:center;align-items:center;padding:2em;-webkit-border-radius:1em;border-radius:1em;background:rgba(255,255,255,.05)}.nova-lumio-root .nl-note__main{-webkit-box-flex:1;-webkit-flex-grow:1;-ms-flex-positive:1;flex-grow:1;min-width:1em}.nova-lumio-root .nl-note__text a{color:#fff;text-decoration:underline}.nova-lumio-root .nl-note__text img{max-width:9em;height:auto;background:#fff;padding:.4em;-webkit-border-radius:.4em;border-radius:.4em;margin-top:.7em;opacity:1}.nova-lumio-root .nl-note__text ul,.nova-lumio-root .nl-note__text ol{margin:.5em 0;padding-left:1.2em}.nova-lumio-root .nl-note__title{font-size:1.6em;margin-bottom:.4em;line-height:1.25}.nova-lumio-root .nl-note__text{font-size:1.1em;color:rgba(255,255,255,.62);margin-bottom:1.3em;line-height:1.4}.nova-lumio-root .nl-note__actions{display:-webkit-box;display:-webkit-flex;display:-ms-flexbox;display:flex;-webkit-flex-wrap:wrap;-ms-flex-wrap:wrap;flex-wrap:wrap}.nova-lumio-root .nl-drop{display:-webkit-box;display:-webkit-flex;display:-ms-flexbox;display:flex;-webkit-flex-wrap:wrap;-ms-flex-wrap:wrap;flex-wrap:wrap;-webkit-box-align:center;-webkit-align-items:center;-ms-flex-align:center;align-items:center;padding:.3em 0 0 1em;margin:0 0 .7em .3em;-webkit-box-shadow:inset .16em 0 0 rgba(255,255,255,.18);box-shadow:inset .16em 0 0 rgba(255,255,255,.18)}.nova-lumio-root .nl__list--grid{display:-webkit-box;display:-webkit-flex;display:-ms-flexbox;display:flex;-webkit-flex-wrap:wrap;-ms-flex-wrap:wrap;flex-wrap:wrap;margin:0 -.45em}.nova-lumio-root .nl__list--grid .nl-card{display:block;width:25%;margin:0 0 1em 0;padding:0 .45em;background:none}.nova-lumio-root .nl__list--grid .nl-card.focus{background:none;color:inherit}.nova-lumio-root .nl__list--grid .nl-card__thumb{width:100%;height:0;padding-top:56%}.nova-lumio-root .nl__list--grid .nl-card--file .nl-card__thumb{width:100%;height:0;padding-top:56%}.nova-lumio-root .nl__list--grid .nl-card.focus .nl-card__thumb{-webkit-box-shadow:0 0 0 .2em #fff;box-shadow:0 0 0 .2em #fff}.nova-lumio-root .nl__list--grid .nl-card__body{padding:.5em .1em 0 .1em}.nova-lumio-root .nl__list--grid .nl-card__title{font-size:.92em;line-height:1.3;margin-bottom:.15em;-webkit-line-clamp:2}.nova-lumio-root .nl__list--grid .nl-card__meta{font-size:.78em;line-height:1.35;-webkit-line-clamp:2}.nova-lumio-root .nl__list--grid .nl-card__meta .nl-dot{margin:0 .3em}.nova-lumio-root .nl__list--grid .nl-card__side{position:absolute;top:.5em;right:.9em;text-align:right}.nova-lumio-root .nl__list--grid .nl-card__time{display:none}.nova-lumio-root .nl__list--grid .nl-card__num{-webkit-box-pack:start;-webkit-justify-content:flex-start;-ms-flex-pack:start;justify-content:flex-start;-webkit-box-align:start;-webkit-align-items:flex-start;-ms-flex-align:start;align-items:flex-start;padding:.4em 0 0 .55em;font-size:1.05em}.nova-lumio-root .nl-hero__season{font-size:.95em;opacity:.55;margin-top:.8em}@media screen and (max-width:860px){.nova-lumio-root .nl__list--grid .nl-card{width:33.3333%}}@media screen and (max-width:580px){.nova-lumio-root .nl__list--grid .nl-card{width:50%}.nova-lumio-root .nl-hero__body{max-width:100%;padding:1.3em}.nova-lumio-root .nl-hero__title{font-size:1.7em}.nova-lumio-root .nl-hero__descr{display:none}.nova-lumio-root .nl-hero__shade{background:-webkit-linear-gradient(top,rgba(10,11,17,0) 0%,rgba(10,11,17,.35) 42%,rgba(10,11,17,.86) 100%);background:linear-gradient(180deg,rgba(10,11,17,0) 0%,rgba(10,11,17,.35) 42%,rgba(10,11,17,.86) 100%)}.nova-lumio-root .nl-card__thumb{width:7em;height:4.4em}.nova-lumio-root .nl-chip{max-width:16em}}";

  var EXTRA_CSS = ".nova-lumio-root .nl-btn>svg{width:1.15em!important;height:1.15em!important;max-width:1.15em;max-height:1.15em;-webkit-box-flex:0;-webkit-flex:0 0 auto;-ms-flex:0 0 auto;flex:0 0 auto}.nova-lumio-root .nl-chip>svg{width:1em!important;height:1em!important;max-width:1em;max-height:1em;-webkit-box-flex:0;-webkit-flex:0 0 auto;-ms-flex:0 0 auto;flex:0 0 auto}.nova-lumio-root .nl-card__eye>svg{width:1.2em!important;height:1.2em!important}.nova-lumio-root .nl-card__viewed>svg{width:100%!important;height:100%!important}.nova-lumio-root .nl-btn__label{min-width:0;overflow:hidden;-o-text-overflow:ellipsis;text-overflow:ellipsis}.nova-lumio-scope .nova-lumio-hidden{display:none!important}.nova-lumio-scope .nova-lumio-root{padding-top:0}.nova-lumio-root .nl-card__line>.time-line{display:block!important;height:100%;margin:0;background:none}.nova-lumio-root .nl-card__line>.time-line>div{height:100%;background:#fff}.nova-lumio-root .nl-card__line--body>.time-line>div{background:rgba(255,255,255,.9)}.nova-lumio-root .nl-hero__progress .time-line{display:block!important;height:100%;margin:0;background:none}.nova-lumio-root .nl-hero__progress .time-line>div{height:100%;background:#fff}.nova-lumio-scope .explorer__files-body .scroll__body>*{display:none!important}.nova-lumio-scope .explorer__files-body .scroll__body>.nova-lumio-root{display:block!important}.nova-lumio-scope .lumio-prestige,.nova-lumio-scope .lumio-empty,.nova-lumio-scope .nexus-loader{display:none!important}.nova-lumio-scope .explorer__files-body .broadcast__scan{display:none!important}.nova-lumio-scope .explorer__files-head{display:none!important}.nova-lumio-switching .activity--active{-webkit-animation:none!important;animation:none!important;-webkit-transition:none!important;transition:none!important;-webkit-transform:none!important;transform:none!important}.nova-lumio-switching .activity:not(.activity--active){opacity:0!important}.nova-lumio-switching .explorer__left,.nova-lumio-switching .explorer__files{-webkit-transition:none!important;transition:none!important;-webkit-animation:none!important;animation:none!important}.nova-lumio-root .nl-toolbar .nl-chip{-webkit-flex-shrink:0;-ms-flex-negative:0;flex-shrink:0;max-width:none}.nova-lumio-root .nl-toolbar--clip .nl-chip{-webkit-flex-shrink:1;-ms-flex-negative:1;flex-shrink:1;min-width:4.5em}.nova-lumio-root .nl-toolbar--clip .nl-chip__label{overflow:hidden;-o-text-overflow:ellipsis;text-overflow:ellipsis;min-width:0}.nova-lumio-root .nl-hero__title,.nova-lumio-root .nl-hero__meta,.nova-lumio-root .nl-hero__descr,.nova-lumio-root .nl-hero__hint,.nova-lumio-root .nl-hero__season{text-shadow:0 .06em .5em rgba(0,0,0,.8)}.nova-lumio-root .nl-hero__descr{opacity:.8}.nova-lumio-root .nl-hero__title--logo{overflow:visible;-webkit-line-clamp:none;-webkit-box-orient:horizontal;padding:.08em 0 .06em;margin-bottom:.5em;line-height:1}.nova-lumio-root .nl-hero__title--logo>img{display:block;max-height:2.1em;max-width:70%;width:auto;height:auto;-o-object-fit:contain;object-fit:contain;image-rendering:-webkit-optimize-contrast;-webkit-filter:drop-shadow(0 .04em .12em rgba(0,0,0,.55));filter:drop-shadow(0 .04em .12em rgba(0,0,0,.55))}.nova-lumio-root .nl-hero__title--logo>img.nl-logo--invert{-webkit-filter:invert(1) brightness(1.1) drop-shadow(0 .04em .12em rgba(0,0,0,.5));filter:invert(1) brightness(1.1) drop-shadow(0 .04em .12em rgba(0,0,0,.5))}.nova-lumio-root .nl-hero__title--logo>img.nl-logo--glow{-webkit-filter:drop-shadow(0 0 .03em rgba(255,255,255,.5)) drop-shadow(0 0 .07em rgba(255,255,255,.35));filter:drop-shadow(0 0 .03em rgba(255,255,255,.5)) drop-shadow(0 0 .07em rgba(255,255,255,.35))}@media screen and (max-width:580px){.nova-lumio-root .nl-hero__title--logo>img{max-height:1.9em;max-width:80%}}.nova-lumio-root .nl-chip--checking{opacity:.55}.nova-lumio-root .nl-chip--checking .nl-chip__label{opacity:.6}@media screen and (max-width:900px){.nova-lumio-root .nl-hero__hint{-webkit-flex:1 0 100%;-ms-flex:1 0 100%;flex:1 0 100%;margin:.3em 0 0 .15em;white-space:normal}}@media screen and (max-width:580px){.nova-lumio-root .nl-card__side{display:block!important;text-align:center;padding-right:.2em;max-width:6em;-webkit-flex-shrink:0;-ms-flex-negative:0;flex-shrink:0}.nova-lumio-root .nl-card__quality{font-size:.66em;padding:.15em .4em}.nova-lumio-root .nl-card__time{font-size:.78em;margin-top:.3em;display:block}.nova-lumio-root .nl__list--grid .nl-card__side{position:absolute;top:.4em;right:.6em;max-width:none}.nova-lumio-root .nl__list--grid .nl-card__time{display:none}}" +
     ".nova-lumio-root .nl-card__go{margin-left:auto;padding-right:.5em;-webkit-align-self:center;-ms-flex-item-align:center;align-self:center}" +
     ".nova-lumio-root .nl__list--grid .nl-card__go{display:none}" +
     ".nova-lumio-root .nl-card--nav .nl-card__thumb--poster{width:4.7em;height:7em;background:rgba(0,0,0,.5)}" +
     ".nova-lumio-root .nl-card--nav .nl-card__thumb--poster img{-o-object-fit:contain;object-fit:contain}" +
     ".nova-lumio-root .nl__list--grid .nl-card--nav .nl-card__thumb--poster{width:100%;height:auto;padding-top:150%}" +
     "@media screen and (max-width:580px){.nova-lumio-root .nl-card--nav .nl-card__thumb--poster{width:3.7em;height:5.5em}}" +
     ".nova-lumio-root .nl-card{contain:layout style}" +
     ".nova-lumio-root .nl-card__thumb{contain:layout style;-webkit-transform:translateZ(0);transform:translateZ(0);-webkit-backface-visibility:hidden;backface-visibility:hidden}" +
     ".nova-lumio-root .nl-card__thumb img{-webkit-transform:translateZ(0);transform:translateZ(0);-webkit-backface-visibility:hidden;backface-visibility:hidden;-webkit-transition:opacity .22s ease-out;transition:opacity .22s ease-out}";

  var FOCUS_CSS = [
    '.nova-lumio-root .nl-card.focus .nl-badge{background:rgba(0,0,0,.12);color:#000}',
    'body:not(.nova-lumio-focus-ring) .nova-lumio-root .nl-btn.focus,body:not(.nova-lumio-focus-ring) .nova-lumio-root .nl-chip.focus,body:not(.nova-lumio-focus-ring) .nova-lumio-root .nl-card.focus{background:#fff!important;color:#000!important;-webkit-box-shadow:none!important;box-shadow:none!important}',
    'body:not(.nova-lumio-focus-ring) .nova-lumio-root .nl-btn--main{background:rgba(255,255,255,.82)!important;color:#000!important;-webkit-box-shadow:none!important;box-shadow:none!important}',
    'body:not(.nova-lumio-focus-ring) .nova-lumio-root .nl-btn--main.focus{background:#fff!important;color:#000!important;-webkit-box-shadow:0 .25em .9em rgba(0,0,0,.45)!important;box-shadow:0 .25em .9em rgba(0,0,0,.45)!important}',
    'body:not(.nova-lumio-focus-ring) .nova-lumio-root .nl-chip.focus .nl-chip__badge,body:not(.nova-lumio-focus-ring) .nova-lumio-root .nl-card.focus .nl-badge{background:rgba(0,0,0,.12)!important;color:#000!important}',
    'body:not(.nova-lumio-focus-ring) .nova-lumio-root .nl-card.focus .nl-card__line--body{background:rgba(0,0,0,.16)!important}',
    'body:not(.nova-lumio-focus-ring) .nova-lumio-root .nl-card.focus .nl-card__line--body .time-line>div{background:#000!important}',
    'body:not(.nova-lumio-focus-ring) .nova-lumio-root .nl__list--grid .nl-card.focus{background:none!important;color:inherit!important;-webkit-box-shadow:none!important;box-shadow:none!important}',
    'body:not(.nova-lumio-focus-ring) .nova-lumio-root .nl__list--grid .nl-card.focus .nl-card__thumb{-webkit-box-shadow:0 0 0 .2em #fff!important;box-shadow:0 0 0 .2em #fff!important}',
    'body.nova-lumio-focus-ring .nova-lumio-root .nl-btn.focus,body.nova-lumio-focus-ring .nova-lumio-root .nl-chip.focus,body.nova-lumio-focus-ring .nova-lumio-root .nl-card.focus{background:rgba(255,255,255,.16)!important;color:#fff!important;-webkit-box-shadow:inset 0 0 0 .12em #fff!important;box-shadow:inset 0 0 0 .12em #fff!important}',
    'body.nova-lumio-focus-ring .nova-lumio-root .nl-btn--main{background:rgba(255,255,255,.16)!important;color:#fff!important;-webkit-box-shadow:inset 0 0 0 .1em rgba(255,255,255,.5)!important;box-shadow:inset 0 0 0 .1em rgba(255,255,255,.5)!important}',
    'body.nova-lumio-focus-ring .nova-lumio-root .nl-chip.focus .nl-chip__badge,body.nova-lumio-focus-ring .nova-lumio-root .nl-card.focus .nl-badge{background:rgba(255,255,255,.2)!important;color:#fff!important}',
    'body.nova-lumio-focus-ring .nova-lumio-root .nl-card.focus .nl-card__line--body{background:rgba(255,255,255,.2)!important}',
    'body.nova-lumio-focus-ring .nova-lumio-root .nl-card.focus .nl-card__line--body .time-line>div{background:#fff!important}',
    'body.nova-lumio-focus-ring .nova-lumio-root .nl-card--slim.focus .nl-card__line{background:rgba(255,255,255,.2)!important}',
    'body.nova-lumio-focus-ring .nova-lumio-root .nl-card--slim.focus .nl-card__line .time-line>div{background:#fff!important}',
    'body.nova-lumio-focus-ring .nova-lumio-root .nl__list--grid .nl-card.focus{background:none!important;color:inherit!important;-webkit-box-shadow:none!important;box-shadow:none!important}',
    'body.nova-lumio-focus-ring .nova-lumio-root .nl__list--grid .nl-card.focus .nl-card__thumb{-webkit-box-shadow:0 0 0 .12em #fff!important;box-shadow:0 0 0 .12em #fff!important}',
    'body.nova-lumio-focus-ring .nova-lumio-root .nl-chip--active.focus{-webkit-box-shadow:inset 0 0 0 .12em #fff!important;box-shadow:inset 0 0 0 .12em #fff!important}'
  ].join('');

  var CARD_CSS = [
    '.nova-lumio-root .nl-card__viewed{top:auto;bottom:.55em;left:.55em;width:1.15em;height:1.15em;-webkit-border-radius:0;border-radius:0;background:none;opacity:.8;-webkit-box-shadow:none;box-shadow:none}',
    '.nova-lumio-root .nl-card__viewed>svg{display:block;width:100%;height:100%;-webkit-filter:drop-shadow(0 0 .2em rgba(0,0,0,.9));filter:drop-shadow(0 0 .2em rgba(0,0,0,.9))}',
    '.nova-lumio-root .nl-card--soon{opacity:.45}',
    '.nova-lumio-root .nl-card--soon .nl-card__side{max-width:8em;min-width:0;padding-right:.35em;overflow:hidden}',
    '.nova-lumio-root .nl-card--soon .nl-card__time{white-space:normal;overflow-wrap:break-word;word-wrap:break-word;word-break:break-word;line-height:1.25;max-width:100%}',
    '@media screen and (max-width:580px){.nova-lumio-root .nl-card--soon .nl-card__side{max-width:6em;padding-right:.1em}.nova-lumio-root .nl-card--soon .nl-card__time{font-size:.72em}}',
    '@media screen and (max-width:420px){.nova-lumio-root .nl-card--soon .nl-card__side{max-width:5em}.nova-lumio-root .nl-card--soon .nl-card__time{font-size:.68em}}',
    '.nova-lumio-root .nl-card__eye{display:block;margin-top:.4em;opacity:.5}',
    '.nova-lumio-root .nl-card__eye>svg{display:block;width:1.2em;height:1.2em;margin:0 auto}',
    '.nova-lumio-root .nl-card.focus .nl-card__eye{opacity:.65}',
    'body.nova-lumio-focus-ring .nova-lumio-root .nl-card.focus .nl-card__eye{opacity:.75!important}'
  ].join('');

  var MARK_CSS = [
    '.nova-lumio-root .nl-hero__mark{display:-webkit-box;display:-webkit-flex;display:-ms-flexbox;display:flex;-webkit-box-align:center;-webkit-align-items:center;-ms-flex-align:center;align-items:center;-webkit-flex-shrink:0;-ms-flex-negative:0;flex-shrink:0;min-width:0;max-width:40%;margin:0 1.2em .4em 0;font-size:1.2em;font-weight:600;line-height:1.25;overflow:hidden;white-space:nowrap;-o-text-overflow:ellipsis;text-overflow:ellipsis}',
    '.nova-lumio-root .nl-hero__mark:empty{display:none}',
    '.nova-lumio-root .nl-hero__mark.nl-hero__title--logo{display:block;overflow:visible;padding:.08em 0 .06em;margin-bottom:.4em;line-height:1}',
    '.nova-lumio-root .nl-hero__mark>img{max-height:1.75em!important;max-width:100%!important;width:auto;height:auto}',
    '@media screen and (max-width:900px){.nova-lumio-root .nl-hero__mark{max-width:55%;font-size:1.05em}}',
    '@media screen and (max-width:580px){.nova-lumio-root .nl-hero__mark{-webkit-box-ordinal-group:2;-webkit-order:1;-ms-flex-order:1;order:1;max-width:100%;margin-right:0}.nova-lumio-root .nl-hero__mark>img{max-height:1.5em!important}}'
  ].join('');

  var FULL_CSS = [
    'body.nova-lumio-full .nova-lumio-scope .explorer__left{display:none!important}',
    'body.nova-lumio-full .nova-lumio-scope .explorer__files{width:100%!important;left:0!important}'
  ].join('');

  var FADE_MASK = '-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 10%,#000 90%,transparent 100%),linear-gradient(180deg,transparent 0,#000 14%,#000 86%,transparent 100%);mask-image:linear-gradient(90deg,transparent 0,#000 10%,#000 90%,transparent 100%),linear-gradient(180deg,transparent 0,#000 14%,#000 86%,transparent 100%);-webkit-mask-composite:source-in;mask-composite:intersect;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;-webkit-mask-size:100% 100%;mask-size:100% 100%';

  var FADE_CSS = [
    'body:not(.nova-lumio-fade) .nova-lumio-root .nl-hero{background:rgba(255,255,255,.06)!important;-webkit-border-radius:1.2em!important;border-radius:1.2em!important}',
    'body:not(.nova-lumio-fade) .nova-lumio-root .nl-hero__bg,body:not(.nova-lumio-fade) .nova-lumio-root .nl-hero__shade{-webkit-mask-image:none!important;mask-image:none!important}',
    'body.nova-lumio-fade .nova-lumio-root .nl-hero{background:transparent!important;-webkit-border-radius:0!important;border-radius:0!important}',
    'body.nova-lumio-fade .nova-lumio-root .nl-hero__progress{left:2.2em;right:2.2em;bottom:1.5em;width:auto;-webkit-border-radius:.3em;border-radius:.3em}',
    'body.nova-lumio-fade .nova-lumio-root .nl-hero--compact .nl-hero__progress{left:1.4em;right:1.4em;bottom:.9em}',
    '@media screen and (max-width:580px){body.nova-lumio-fade .nova-lumio-root .nl-hero__progress{left:1.3em;right:1.3em;bottom:1em}}',
    'body.nova-lumio-fade .nova-lumio-root .nl-hero__season{margin-bottom:.6em}',
    'body.nova-lumio-fade .nova-lumio-root .nl-hero--compact .nl-hero__season{margin-bottom:1em}',
    '@media screen and (max-width:580px){body.nova-lumio-fade .nova-lumio-root .nl-hero__season{margin-bottom:.9em}}',
    'body.nova-lumio-fade .nova-lumio-root .nl-hero__bg{' + FADE_MASK + '}',
    'body.nova-lumio-fade .nova-lumio-root .nl-hero__shade{' + FADE_MASK + '}'
  ].join('');

  var PLATFORM_CSS = [
    '.nova-lumio-root .nl-btn,.nova-lumio-root .nl-chip,.nova-lumio-root .nl-card{cursor:pointer}',
    '@media (hover:hover) and (pointer:fine){.nova-lumio-root .nl-btn:not(.focus):not(.nl-btn--main):hover,.nova-lumio-root .nl-chip:not(.focus):hover,.nova-lumio-root .nl-card:not(.focus):hover{background:rgba(255,255,255,.14)}.nova-lumio-root .nl-btn--main:not(.focus):hover{background:#fff;color:#000}body.nova-lumio-focus-ring .nova-lumio-root .nl-btn--main:not(.focus):hover{background:rgba(255,255,255,.26);color:#fff}.nova-lumio-root .nl__list--grid .nl-card:hover{background:none}.nova-lumio-root .nl__list--grid .nl-card:not(.focus):hover .nl-card__thumb{-webkit-box-shadow:inset 0 0 0 .14em rgba(255,255,255,.65);box-shadow:inset 0 0 0 .14em rgba(255,255,255,.65)}}',
    '@media (hover:none) and (pointer:coarse){body.nova-lumio-compact .nova-lumio-root .nl-btn,body.nova-lumio-compact .nova-lumio-root .nl-chip{min-height:2.75em}body.nova-lumio-compact .nova-lumio-root .nl-toolbar{overflow-x:auto;-webkit-overflow-scrolling:touch;padding-bottom:.25em}body.nova-lumio-compact .nova-lumio-root .nl-card{padding:.85em}}',
    '@media screen and (max-width:680px){body.nova-lumio-compact .nova-lumio-root .nl-hero{min-height:9.5em;margin-bottom:1.1em}body.nova-lumio-compact .nova-lumio-root .nl-hero__body{padding:1.1em}body.nova-lumio-compact .nova-lumio-root .nl-toolbar{overflow-x:auto;-webkit-overflow-scrolling:touch}body.nova-lumio-compact .nova-lumio-root .nl-toolbar__label{display:none}}'
  ].join('');

  var LITE_CSS = [
    'body.nova-lumio-lite .nova-lumio-root .nl-skeleton__row{-webkit-animation:none!important;animation:none!important;opacity:.7}',
    'body.nova-lumio-lite .nova-lumio-root .nl-hero__title,body.nova-lumio-lite .nova-lumio-root .nl-hero__meta,body.nova-lumio-lite .nova-lumio-root .nl-hero__descr,body.nova-lumio-lite .nova-lumio-root .nl-hero__hint,body.nova-lumio-lite .nova-lumio-root .nl-hero__season,body.nova-lumio-lite .nl-card__num{text-shadow:none!important}',
    'body.nova-lumio-lite .nova-lumio-root .nl-hero__title--logo>img:not(.nl-logo--invert),body.nova-lumio-lite .nova-lumio-root .nl-card__viewed>svg{-webkit-filter:none!important;filter:none!important}',
    'body.nova-lumio-lite .nova-lumio-root .nl-hero__title--logo>img.nl-logo--invert{-webkit-filter:invert(1)!important;filter:invert(1)!important}',
    'body.nova-lumio-lite .nova-lumio-root .nl-btn,body.nova-lumio-lite .nova-lumio-root .nl-chip,body.nova-lumio-lite .nl-card,body.nova-lumio-lite .nl-card__thumb{-webkit-box-shadow:none!important;box-shadow:none!important}',
    'body.nova-lumio-lite .nova-lumio-root .nl-btn,body.nova-lumio-lite .nova-lumio-root .nl-chip,body.nova-lumio-lite .nova-lumio-root .nl-card{border:2px solid transparent}',
    'body.nova-lumio-lite.nova-lumio-focus-ring .nova-lumio-root .nl-btn.focus,body.nova-lumio-lite.nova-lumio-focus-ring .nova-lumio-root .nl-chip.focus,body.nova-lumio-lite.nova-lumio-focus-ring .nova-lumio-root .nl-card.focus{border-color:#fff!important}',
    'body.nova-lumio-lite .nova-lumio-root .nl__list--grid .nl-card{border:none}',
    'body.nova-lumio-lite .nova-lumio-root .nl__list--grid .nl-card__thumb{border:2px solid transparent}',
    'body.nova-lumio-lite .nova-lumio-root .nl__list--grid .nl-card.focus .nl-card__thumb{border-color:#fff!important}',
    'body.nova-lumio-lite .nova-lumio-root .nl-hero__bg,body.nova-lumio-lite .nova-lumio-root .nl-hero__shade{-webkit-mask-image:none!important;mask-image:none!important}'
  ].join('');

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      readCard: readCard,
      extractBgUrl: extractBgUrl,
      cardSelector: cardSelector,
      liteMode: liteMode,
      synthTimeLine: synthTimeLine,
      syncItemMark: syncItemMark,
      watchThumb: watchThumb,
      watchNumber: watchNumber,
      stopCardWatchers: stopCardWatchers,
      cardWatchersCount: cardWatchersCount,
      clearNovaCache: clearNovaCache,
      nativeState: nativeState,
      readExtras: readExtras,
      chooseSource: chooseSource,
      scopeMode: scopeMode,
      isLumioActivity: isLumioActivity,
      openLumioCardMenu: openLumioCardMenu,
      longPress: longPress,
      parseQualityNum: parseQualityNum,
      digitsTime: digitsTime,
      logoUrls: logoUrls,
      probeUrlFor: probeUrlFor,
      start: start
    };
  }

  if (window.appready) {
    try { start(); } catch (e) {}
  } else {
    try {
      Lampa.Listener.follow('app', function (e) {
        if (e && e.type === 'ready') {
          try { start(); } catch (err) {}
        }
      });
    } catch (e) {}
  }
})();
