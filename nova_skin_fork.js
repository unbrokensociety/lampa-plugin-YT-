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

  function siblingInstalled() {
    return !!(window.nova_online_plugin || window.onlyskaz_plugin);
  }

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
    inplaceStop();
    try {
      if (ui.root) ui.root.remove();
      if (root) {
        root.removeClass('nova-lumio-scope nova-lumio-chips');
        root.find('.nova-hidden').removeClass('nova-hidden');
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
    nova_skin_watch: { ru: 'Смотреть', uk: 'Дивитися', en: 'Watch' },
    nova_skin_continue: { ru: 'Продолжить', uk: 'Продовжити', en: 'Continue' },
    nova_skin_from_start: { ru: 'Смотреть с начала', uk: 'Дивитися з початку', en: 'Watch from start' },
    nova_skin_next_episode: { ru: 'Следующая', uk: 'Наступна', en: 'Next' },
    nova_skin_first_new: { ru: 'Первая непросмотренная', uk: 'Перша непроглянута', en: 'First unwatched' },
    nova_skin_source: { ru: 'Источник', uk: 'Джерело', en: 'Source' },
    nova_skin_season: { ru: 'Сезон', uk: 'Сезон', en: 'Season' },
    nova_skin_voice: { ru: 'Перевод', uk: 'Переклад', en: 'Audio' },
    nova_skin_jump: { ru: 'Серии', uk: 'Серії', en: 'Episodes' },
    nova_skin_jump_pick: { ru: 'Выбрать серию', uk: 'Вибрати серію', en: 'Pick an episode' },
    nova_skin_files: { ru: 'Файлы', uk: 'Файли', en: 'Files' },
    nova_skin_playlist: { ru: 'Плейлист', uk: 'Плейлист', en: 'Playlist' },
    nova_skin_files_pick: { ru: 'Выбрать файл', uk: 'Вибрати файл', en: 'Pick a file' },
    nova_skin_view: { ru: 'Вид', uk: 'Вигляд', en: 'View' },
    nova_skin_view_list: { ru: 'Список', uk: 'Список', en: 'List' },
    nova_skin_view_grid: { ru: 'Плитка', uk: 'Плитка', en: 'Grid' },
    nova_skin_clarify: { ru: 'Уточнить поиск', uk: 'Уточнити пошук', en: 'Refine search' },
    nova_skin_more_sources: { ru: 'Ещё {count}', uk: 'Ще {count}', en: '{count} more' },
    nova_skin_season_progress: { ru: 'Просмотрено {seen} из {total}', uk: 'Переглянуто {seen} з {total}', en: 'Watched {seen} of {total}' },
    nova_skin_season_left: { ru: 'осталось {left}', uk: 'залишилось {left}', en: '{left} left' },
    nova_skin_season_planned: { ru: 'всего в сезоне {planned}', uk: 'усього в сезоні {planned}', en: '{planned} in the season' },
    nova_skin_left: { ru: 'осталось', uk: 'залишилось', en: 'left' },
    nova_skin_loading_title: { ru: 'Ищем, где посмотреть', uk: 'Шукаємо, де подивитися', en: 'Looking for a source' },
    nova_skin_loading_start: { ru: 'Опрашиваем источники', uk: 'Опитуємо джерела', en: 'Checking sources' },
    nova_skin_sec: { ru: ' с', uk: ' с', en: ' s' },
    nova_skin_episode: { ru: 'Серия', uk: 'Серія', en: 'Episode' },
    nova_skin_action: { ru: 'Действие', uk: 'Дія', en: 'Action' },
    nova_skin_unknown: { ru: 'Неизвестно', uk: 'Невідомо', en: 'Unknown' },
    nova_skin_voice_dub: { ru: 'Дубляж', uk: 'Дубляж', en: 'Dubbed' },
    nova_skin_voice_mvo: { ru: 'Многоголосый', uk: 'Багатоголосий', en: 'Multi-voice' },
    nova_skin_voice_dvo: { ru: 'Двухголосый', uk: 'Двоголосий', en: 'Two-voice' },
    nova_skin_voice_avo: { ru: 'Авторский', uk: 'Авторський', en: 'Single-voice' },
    nova_skin_voice_orig: { ru: 'Оригинал', uk: 'Оригінал', en: 'Original' },
    nova_skin_voice_sub: { ru: 'Субтитры', uk: 'Субтитри', en: 'Subtitles' },
    nova_skin_voice_other: { ru: 'Другое', uk: 'Інше', en: 'Other' },
    nova_skin_try_source: { ru: 'Попробовать {name}', uk: 'Спробувати {name}', en: 'Try {name}' },
    nova_skin_all_sources: { ru: 'Все источники', uk: 'Всі джерела', en: 'All sources' },
    nova_skin_retry: { ru: 'Повторить', uk: 'Повторити', en: 'Retry' },
    nova_skin_auto_next: { ru: 'Через {sec} сек переключимся на «{name}»', uk: 'Через {sec} с перейдемо на «{name}»', en: 'Switching to "{name}" in {sec}s' },
    nova_skin_dead_all: { ru: 'Ни один источник ничего не нашёл', uk: 'Жодне джерело нічого не знайшло', en: 'No source found anything' },
    nova_skin_set_enable: { ru: 'Включить Nova Skin', uk: 'Увімкнути Nova Skin', en: 'Enable Nova Skin' },
    nova_skin_set_enable_descr: { ru: 'Единый интерфейс для всех онлайн-плагинов', uk: 'Єдиний інтерфейс для всіх онлайн-плагінів', en: 'One interface for every online plugin' },
    nova_skin_set_enable_descr_alt: { ru: 'Единый интерфейс для всех онлайн-плагинов, кроме тех, где он уже встроен', uk: 'Єдиний інтерфейс для всіх онлайн-плагінів, крім тих, де він уже вбудований', en: 'One interface for every online plugin except those that already ship with it' },
    nova_skin_set_hero: { ru: 'Шапка с кнопкой', uk: 'Шапка з кнопкою', en: 'Header with button' },
    nova_skin_set_hero_descr: { ru: 'Кадр, прогресс и кнопка продолжения сверху', uk: 'Кадр, прогрес і кнопка продовження вгорі', en: 'Backdrop, progress and continue button on top' },
    nova_skin_set_hero_art: { ru: 'Кадр в шапке', uk: 'Кадр у шапці', en: 'Backdrop in header' },
    nova_skin_set_hero_art_descr: { ru: 'Выключите для компактной шапки без картинки', uk: 'Вимкніть для компактної шапки без картинки', en: 'Turn off for a compact header without artwork' },
    nova_skin_set_logo: { ru: 'Логотип вместо названия', uk: 'Логотип замість назви', en: 'Logo instead of title' },
    nova_skin_set_art_size: { ru: 'Качество кадра', uk: 'Якість кадру', en: 'Backdrop quality' },
    nova_skin_set_art_size_descr: { ru: 'Разрешение картинки в шапке. Выше — резче, но тяжелее', uk: 'Роздільна здатність картинки в шапці. Вище — різкіше, але важче', en: 'Header artwork resolution. Higher is sharper but heavier' },
    nova_skin_art_auto: { ru: 'Авто (по экрану)', uk: 'Авто (за екраном)', en: 'Auto (by screen)' },
    nova_skin_art_780: { ru: 'Обычное — 780px', uk: 'Звичайна — 780px', en: 'Normal — 780px' },
    nova_skin_art_1280: { ru: 'Высокое — 1280px', uk: 'Висока — 1280px', en: 'High — 1280px' },
    nova_skin_art_orig: { ru: 'Максимальное (тяжёлое)', uk: 'Максимальна (важка)', en: 'Maximum (heavy)' },
    nova_skin_set_logo_descr: { ru: 'Показывать логотип фильма в шапке, если он есть', uk: 'Показувати логотип фільму в шапці, якщо він є', en: 'Show the movie logo in the header when available' },
    nova_skin_set_full: { ru: 'Во всю ширину экрана', uk: 'На всю ширину екрана', en: 'Full width' },
    nova_skin_set_full_descr: { ru: 'Скрыть маленький постер и описание слева', uk: 'Сховати маленький постер і опис ліворуч', en: 'Hide the small poster and overview on the left' },
    nova_skin_set_fade: { ru: 'Размытые края постера', uk: 'Розмиті краї постера', en: 'Faded poster edges' },
    nova_skin_set_fade_descr: { ru: 'Растворять постер вверху по краям со всех сторон', uk: 'Розчиняти постер угорі по краях з усіх боків', en: 'Fade the header artwork out on every side' },
    nova_skin_set_probe: { ru: 'Проверять источники в фоне', uk: 'Перевіряти джерела у фоні', en: 'Check sources in background' },
    nova_skin_set_probe_descr: { ru: 'Отмечать рабочие точкой и показывать их качество', uk: 'Позначати робочі точкою та показувати їхню якість', en: 'Mark working ones with a dot and show their quality' },
    nova_skin_set_probe_ext: { ru: 'Источники проверяет сам онлайн-плагин, повторный обход не нужен', uk: 'Джерела перевіряє сам онлайн-плагін, повторний обхід не потрібен', en: 'The online plugin checks sources itself, no second pass needed' },
    nova_skin_set_switch: { ru: 'Автопереход по источникам', uk: 'Автоперехід по джерелах', en: 'Auto switch source' },
    nova_skin_set_switch_descr: { ru: 'Если ничего не найдено, пробовать следующий рабочий источник', uk: 'Якщо нічого не знайдено, пробувати наступне робоче джерело', en: 'Try the next working source when nothing is found' },
    nova_skin_set_view: { ru: 'Вид списка', uk: 'Вигляд списку', en: 'List layout' },
    nova_skin_set_view_descr: { ru: 'Список или плитка (4 в ряд)', uk: 'Список або плитка (4 в ряд)', en: 'List or grid (4 per row)' },
    nova_skin_set_quality: { ru: 'Качество по умолчанию', uk: 'Якість за замовчуванням', en: 'Default quality' },
    nova_skin_set_quality_descr: { ru: 'Предпочтительное качество воспроизведения', uk: 'Бажана якість відтворення', en: 'Preferred playback quality' },
    nova_skin_set_quality_auto: { ru: 'Авто', uk: 'Авто', en: 'Auto' },
    nova_skin_set_focus: { ru: 'Выделение', uk: 'Виділення', en: 'Highlight style' },
    nova_skin_set_focus_descr: { ru: 'Чем подсвечивать выбранную кнопку, серию или озвучку', uk: 'Чим підсвічувати вибрану кнопку, серію або озвучення', en: 'How the focused button, episode or voice is highlighted' },
    nova_skin_set_focus_ring: { ru: 'Ободок', uk: 'Обідок', en: 'Outline' },
    nova_skin_set_focus_fill: { ru: 'Белая заливка', uk: 'Біла заливка', en: 'White fill' },
    nova_skin_set_scope: { ru: 'Где применять скин', uk: 'Де застосовувати скін', en: 'Where to apply skin' },
    nova_skin_set_scope_descr: { ru: 'По умолчанию работает только в Lumio и не затрагивает другие плагины', uk: 'За замовчуванням працює тільки в Lumio і не зачіпає інші плагіни', en: 'By default applies only to Lumio without touching other plugins' },
    nova_skin_scope_lumio: { ru: 'Только Lumio', uk: 'Тільки Lumio', en: 'Lumio only' },
    nova_skin_scope_both: { ru: 'Lumio + Online Prestige', uk: 'Lumio + Online Prestige', en: 'Lumio + Online Prestige' },
    nova_skin_mark_viewed: { ru: 'Отметить просмотренным', uk: 'Позначити переглянутим', en: 'Mark as watched' },
    nova_skin_mark_unviewed: { ru: 'Снять отметку просмотра', uk: 'Зняти позначку перегляду', en: 'Mark as unwatched' },
    nova_skin_switch_source: { ru: 'Сменить источник', uk: 'Змінити джерело', en: 'Switch source' },
    nova_skin_open_filters: { ru: 'Фильтры (сезон / озвучка)', uk: 'Фільтри (сезон / озвучення)', en: 'Filters (season / audio)' },
    nova_skin_toggle_view_grid: { ru: 'Вид: Сетка', uk: 'Вигляд: Сітка', en: 'View: Grid' },
    nova_skin_toggle_view_list: { ru: 'Вид: Список', uk: 'Вигляд: Список', en: 'View: List' },
    nova_skin_copy_title: { ru: 'Копировать название', uk: 'Копіювати назву', en: 'Copy title' },
    nova_skin_copied: { ru: 'Скопировано', uk: 'Скопійовано', en: 'Copied' },
    nova_skin_video_sep: { ru: 'Видео', uk: 'Відео', en: 'Video' },
    nova_skin_more_sep: { ru: 'Еще', uk: 'Ще', en: 'More' },
    nova_skin_mark: { ru: 'Пометить', uk: 'Позначити', en: 'Mark watched' },
    nova_skin_unmark: { ru: 'Снять отметку', uk: 'Зняти позначку', en: 'Unmark' },
    nova_skin_reset_time: { ru: 'Сбросить тайм-код', uk: 'Скинути тайм-код', en: 'Reset timecode' },
    nova_skin_copy_link: { ru: 'Копировать ссылку на видео', uk: 'Копіювати посилання на відео', en: 'Copy video link' },
    nova_skin_clear_marks: { ru: 'Очистить все метки', uk: 'Очистити всі мітки', en: 'Clear all marks' },
    nova_skin_clear_times: { ru: 'Очистить все тайм-коды', uk: 'Очистити всі тайм-коди', en: 'Clear all timecodes' },
    nova_skin_set_lite: { ru: 'Режим производительности', uk: 'Режим продуктивності', en: 'Performance mode' },
    nova_skin_set_lite_descr: { ru: 'Лёгкий режим убирает тени, анимации и тяжёлый рендер на Smart TV', uk: 'Легкий режим прибирає тіні, анімації та важкий рендер на Smart TV', en: 'Lite mode disables shadows, animations and heavy effects on Smart TV' },
    nova_skin_lite_auto: { ru: 'Авто (по настройке Lampa)', uk: 'Авто (за налаштуванням Lampa)', en: 'Auto (follows Lampa)' },
    nova_skin_lite_on: { ru: 'Лёгкий (Smart TV)', uk: 'Легкий (Smart TV)', en: 'Lite (Smart TV)' },
    nova_skin_lite_off: { ru: 'Полный (ПК / мощные ТВ)', uk: 'Повний (ПК / потужні ТВ)', en: 'Full (PC / fast devices)' },
    nova_skin_set_mobile: { ru: 'Оптимизация для телефона', uk: 'Оптимізація для телефону', en: 'Mobile touch optimization' },
    nova_skin_set_mobile_descr: { ru: 'Удобные отступы, свайп панели фильтров и компактная шапка на смартфонах', uk: 'Зручні відступи, свайп панелі фільтрів та компактна шапка на смартфонах', en: 'Larger tap targets, swipeable filter bar and compact header on phones' },
    nova_skin_set_clear_cache: { ru: 'Сбросить кэш Nova Skin', uk: 'Скинути кеш Nova Skin', en: 'Clear Nova Skin cache' },
    nova_skin_set_clear_cache_descr: { ru: 'Очистить кэш логотипов, тональности и запомненных балансеров', uk: 'Очистити кеш логотипів, тональності та запам’ятованих балансерів', en: 'Clear cached logos, tone analysis and remembered balancers' },
    nova_lumio_cache_cleared: { ru: 'Кэш Nova Skin (Lumio) очищен', uk: 'Кеш Nova Skin (Lumio) очищено', en: 'Nova Skin (Lumio) cache cleared' },
    nova_skin_set_about: { ru: 'Автор и версия', uk: 'Автор і версія', en: 'Author & version' },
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
    grid: '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><rect x="3" y="3" width="8" height="8" rx="1.6"></rect><rect x="13" y="3" width="8" height="8" rx="1.6"></rect><rect x="3" y="13" width="8" height="8" rx="1.6"></rect><rect x="13" y="13" width="8" height="8" rx="1.6"></rect></svg>',
    list: '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><rect x="3" y="4" width="18" height="4" rx="1.4"></rect><rect x="3" y="10" width="18" height="4" rx="1.4"></rect><rect x="3" y="16" width="18" height="4" rx="1.4"></rect></svg>',
    eye: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke
