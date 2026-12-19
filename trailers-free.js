(function () {
    'use strict';

    var PLUGIN_VERSION = '4.0.0';
    var KINOCHECK_BASE = 'https://api.kinocheck.com';
    var KINOCHECK_API = KINOCHECK_BASE + '/trailers';
    var VIDEO_CACHE_LIMIT = 120;
    var TITLE_CACHE_LIMIT = 120;
    var WATCHED_LIMIT = 150;
    var SHELF_TTL_MS = 12 * 60 * 1000;
    var PREFETCH_DELAY_MS = 450;
    var INFLIGHT_TIMEOUT_MS = 15000;

    var video_cache = {};
    var video_cache_keys = [];
    var title_cache = {};
    var title_cache_keys = [];
    var inflight_videos = {};
    var shelf_cache = {};
    var prefetch_timer = null;
    var prefetch_net = null;
    var prefetch_key = null;

    var REGION_MAP = {
        uk: 'UA',
        ru: 'RU',
        pl: 'PL',
        de: 'DE',
        be: 'BY',
        en: 'US'
    };

    var GENRE_LIST = [
        { id: 28, key: 'ft_g_action' },
        { id: 878, key: 'ft_g_scifi' },
        { id: 27, key: 'ft_g_horror' },
        { id: 35, key: 'ft_g_comedy' },
        { id: 53, key: 'ft_g_thriller' },
        { id: 18, key: 'ft_g_drama' },
        { id: 14, key: 'ft_g_fantasy' },
        { id: 16, key: 'ft_g_animation' },
        { id: 80, key: 'ft_g_crime' },
        { id: 12, key: 'ft_g_adventure' }
    ];

    function storageGet(key, fallback) {
        if (typeof Lampa !== 'undefined' && Lampa.Storage && Lampa.Storage.get) {
            return Lampa.Storage.get(key, fallback);
        }
        return fallback;
    }

    function storageBool(key, defaultVal) {
        var val = storageGet(key, defaultVal);
        if (typeof val === 'boolean') return val;
        if (val === 'true' || val === 1 || val === '1') return true;
        if (val === 'false' || val === 0 || val === '0') return false;
        return Boolean(defaultVal);
    }

    function storageField(key, fallback) {
        if (typeof Lampa !== 'undefined' && Lampa.Storage && Lampa.Storage.field) {
            var val = Lampa.Storage.field(key);
            if (typeof val === 'undefined' || val === '') return fallback;
            return val;
        }
        return fallback;
    }

    function storageSet(key, val) {
        if (typeof Lampa !== 'undefined' && Lampa.Storage && Lampa.Storage.set) {
            Lampa.Storage.set(key, val);
        }
    }

    function shortText(text, maxLen) {
        var str = String(text || '');
        if (typeof Lampa !== 'undefined' && Lampa.Utils && Lampa.Utils.shortText) {
            return Lampa.Utils.shortText(str, maxLen);
        }
        return str.length > maxLen ? str.slice(0, maxLen) + '...' : str;
    }

    function normalizeLangCode(raw) {
        if (!raw || typeof raw !== 'string') return 'ru';
        return raw.split('-')[0].split('_')[0].toLowerCase();
    }

    function getUiLang() {
        return normalizeLangCode(storageGet('language', 'ru'));
    }

    function getContentLang() {
        var pref = storageGet('ft_trailer_lang', 'auto');
        if (pref && pref !== 'auto') return normalizeLangCode(pref);
        var tmdbLang = storageGet('tmdb_lang', '');
        if (tmdbLang && typeof tmdbLang === 'string') return normalizeLangCode(tmdbLang);
        return getUiLang();
    }

    function getLangMode() {
        var mode = storageGet('ft_lang_mode', 'lang_first');
        if (mode === 'type_first' || mode === 'strict' || mode === 'lang_first') return mode;
        return 'lang_first';
    }

    function getRegion() {
        var pref = storageGet('ft_region', 'auto');
        if (pref === 'global') return '';
        if (pref && pref !== 'auto') return String(pref).toUpperCase();
        var lang = getContentLang();
        return REGION_MAP[lang] || '';
    }

    function getKinocheckLang() {
        return getContentLang() === 'de' ? 'de' : 'en';
    }

    function getPlayerMode() {
        var mode = storageGet('ft_player_mode', 'auto');
        return mode === 'youtube' ? 'youtube' : 'auto';
    }

    function isPrefetchEnabled() {
        return storageBool('ft_prefetch', true);
    }

    function isDedupEnabled() {
        return storageBool('ft_dedup_shelves', true);
    }

    function isHideWatchedEnabled() {
        return storageBool('ft_hide_watched', false);
    }

    function isFullButtonEnabled() {
        return storageBool('ft_full_button', true);
    }

    function isHideCubMenuEnabled() {
        return storageBool('ft_hide_cub_menu', true);
    }

    function isShowKinocheck() {
        return storageBool('ft_show_kinocheck', true);
    }

    function isShowAnime() {
        return storageBool('ft_show_anime', true);
    }

    function isShowTv() {
        return storageBool('ft_show_tv', true);
    }

    function isShowFuture() {
        return storageBool('ft_show_future', true);
    }

    function isLocalizeKcEnabled() {
        return storageBool('ft_localize_kc', true);
    }

    function formatIsoDate(offsetDays) {
        var d = new Date(Date.now() + (offsetDays || 0) * 86400000);
        var y = d.getFullYear();
        var m = d.getMonth() + 1;
        var day = d.getDate();
        return y + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
    }

    function formatViews(num) {
        var n = Number(num);
        if (!isFinite(n) || n <= 0) return '';
        if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
        if (n >= 1000) return Math.round(n / 1000) + 'K';
        return String(Math.round(n));
    }

    function formatReleaseLabel(dateStr) {
        if (!dateStr || typeof dateStr !== 'string') return '';
        var parts = dateStr.slice(0, 10).split('-');
        if (parts.length !== 3) return dateStr.slice(0, 4);
        var todayIso = formatIsoDate(0);
        if (dateStr.slice(0, 10) > todayIso) {
            return parts[2] + '.' + parts[1] + '.' + parts[0];
        }
        return parts[0];
    }

    function buildIncludeLangs(lang) {
        var base = [lang, 'uk', 'ru', 'en', 'de', 'pl', 'zh'];
        var out = [];
        for (var i = 0; i < base.length; i++) {
            if (base[i] && out.indexOf(base[i]) === -1) out.push(base[i]);
        }
        out.push('null');
        return out.join(',');
    }

    function tmdbUrl(path, page, withRegion) {
        var sep = path.indexOf('?') === -1 ? '?' : '&';
        var url = path + sep + 'language=' + getContentLang() + '&api_key=' + Lampa.TMDB.key();
        if (page) url += '&page=' + page;
        if (withRegion) {
            var region = getRegion();
            if (region) url += '&region=' + region;
        }
        return Lampa.TMDB.api(url);
    }

    function filterTmdbResults(results) {
        var out = [];
        if (!results || !results.length) return out;
        for (var i = 0; i < results.length; i++) {
            var item = results[i];
            if (!item || !item.id) continue;
            if (item.media_type === 'person') continue;
            if (item.adult === true) continue;
            if (!item.backdrop_path && !item.poster_path) continue;
            out.push(item);
        }
        return out;
    }

    function normalizeKinocheckItem(item) {
        if (!item || !item.youtube_video_id) return null;
        return {
            id: item.youtube_video_id,
            kinocheck_id: item.id || '',
            tmdb_id: item.resource && item.resource.tmdb_id ? item.resource.tmdb_id : 0,
            media_type: item.resource && item.resource.type === 'show' ? 'tv' : 'movie',
            title: item.title || '',
            name: item.title || '',
            thumbnail: item.thumbnail || '',
            youtube_thumbnail: item.youtube_thumbnail || ('https://img.youtube.com/vi/' + item.youtube_video_id + '/hqdefault.jpg'),
            release_date: item.published ? String(item.published).slice(0, 10) : '',
            views: item.views || 0,
            lang_code: item.language || 'en',
            is_kinocheck: true
        };
    }

    function parseKinocheckList(json, page) {
        var results = [];
        var i, item, normalized;

        if (json && json.error) {
            return { page: page || 1, total_pages: 1, results: [] };
        }

        if (Object.prototype.toString.call(json) === '[object Array]') {
            for (i = 0; i < json.length; i++) {
                normalized = normalizeKinocheckItem(json[i]);
                if (normalized) results.push(normalized);
            }
        } else if (json && typeof json === 'object') {
            for (var key in json) {
                if (Object.prototype.hasOwnProperty.call(json, key) && key !== '_metadata') {
                    item = json[key];
                    normalized = normalizeKinocheckItem(item);
                    if (normalized) results.push(normalized);
                }
            }
        }

        var meta = json && json._metadata ? json._metadata : {};
        return {
            page: meta.page || page || 1,
            total_pages: meta.total_pages || 1,
            results: results
        };
    }

    function pushUniqueVideo(list, video) {
        if (!video || !video.key) return;
        for (var i = 0; i < list.length; i++) {
            if (list[i].key === video.key) return;
        }
        list.push(video);
    }

    function classifyKinocheckType(raw) {
        var cats = raw && raw.categories && raw.categories.length ? raw.categories.join(' ').toLowerCase() : '';
        var title = raw && raw.title ? String(raw.title).toLowerCase() : '';
        if (cats.indexOf('teaser') !== -1) return 'Teaser';
        if (cats.indexOf('trailer') !== -1) return 'Trailer';
        if (cats.indexOf('news') !== -1 || title.indexOf('kinocheck news') !== -1) return 'Clip';
        if (cats.indexOf('clip') !== -1 || cats.indexOf('interview') !== -1 || cats.indexOf('featurette') !== -1) return 'Clip';
        if (title.indexOf('teaser') !== -1) return 'Teaser';
        if (title.indexOf('trailer') !== -1) return 'Trailer';
        return 'Clip';
    }

    function parseKinocheckVideos(json) {
        var list = [];
        var i;
        if (!json || json.error) return list;

        function convert(raw, forceTrailer) {
            if (!raw || !raw.youtube_video_id) return null;
            var vType = forceTrailer ? 'Trailer' : classifyKinocheckType(raw);
            return {
                name: raw.title || 'Trailer',
                key: raw.youtube_video_id,
                site: 'YouTube',
                type: vType,
                iso_639_1: raw.language || 'en',
                official: vType === 'Trailer' || vType === 'Teaser'
            };
        }

        if (Object.prototype.toString.call(json) === '[object Array]') {
            for (i = 0; i < json.length; i++) {
                pushUniqueVideo(list, convert(json[i], false));
            }
        } else if (typeof json === 'object') {
            if (json.trailer) pushUniqueVideo(list, convert(json.trailer, true));
            if (json.videos && json.videos.length) {
                for (i = 0; i < json.videos.length; i++) {
                    pushUniqueVideo(list, convert(json.videos[i], false));
                }
            }
        }
        return list;
    }

    function lruSet(map, keys, limit, key, value) {
        if (!Object.prototype.hasOwnProperty.call(map, key)) {
            keys.push(key);
            if (keys.length > limit) {
                var oldest = keys.shift();
                delete map[oldest];
            }
        }
        map[key] = value;
    }

    function getCacheStats() {
        return {
            videos: video_cache_keys.length,
            titles: title_cache_keys.length,
            watched: getWatchedList().length
        };
    }

    function clearAllCaches(clearWatched) {
        for (var k in inflight_videos) {
            if (Object.prototype.hasOwnProperty.call(inflight_videos, k) && inflight_videos[k].timer) {
                clearTimeout(inflight_videos[k].timer);
            }
        }
        video_cache = {};
        video_cache_keys = [];
        title_cache = {};
        title_cache_keys = [];
        inflight_videos = {};
        shelf_cache = {};
        if (clearWatched) storageSet('ft_watched_ids', []);
    }

    function getWatchedList() {
        var arr = storageGet('ft_watched_ids', []);
        return Object.prototype.toString.call(arr) === '[object Array]' ? arr : [];
    }

    function getCardUid(card) {
        if (!card || !card.id) return '';
        return card.is_kinocheck ? ('kc:' + card.id) : String(card.id);
    }

    function isWatched(id) {
        if (!id) return false;
        return getWatchedList().indexOf(String(id)) !== -1;
    }

    function markWatched(id) {
        if (!id) return;
        var sid = String(id);
        var list = getWatchedList().slice(0);
        var idx = list.indexOf(sid);
        if (idx !== -1) list.splice(idx, 1);
        list.push(sid);
        if (list.length > WATCHED_LIMIT) list = list.slice(list.length - WATCHED_LIMIT);
        storageSet('ft_watched_ids', list);
    }

    function processShelves(shelves) {
        var dedup = isDedupEnabled();
        var hideWatched = isHideWatchedEnabled();
        var globalSeen = {};
        var out = [];

        for (var i = 0; i < shelves.length; i++) {
            var shelf = shelves[i];
            if (!shelf || !shelf.results) continue;
            var filtered = [];
            for (var j = 0; j < shelf.results.length; j++) {
                var el = shelf.results[j];
                if (!el || !el.id) continue;
                if (hideWatched && isWatched(getCardUid(el))) continue;
                if (dedup) {
                    var uid = el.is_kinocheck ? ('kc:' + el.id) : ((el.media_type || (el.name && !el.title ? 'tv' : 'movie')) + ':' + el.id);
                    if (globalSeen[uid]) continue;
                    globalSeen[uid] = true;
                }
                filtered.push(el);
            }
            var finalResults = filtered.length >= 3 ? filtered : shelf.results;
            out.push({
                title: shelf.title,
                type: shelf.type,
                url: shelf.url,
                page: shelf.page,
                total_pages: shelf.total_pages,
                results: finalResults
            });
        }
        return out;
    }

    function getShelfDefs(filterTab) {
        var tab = filterTab || 'all';
        var defs = [];

        function addDef(titleKey, name, url, group) {
            if (tab !== 'all' && tab !== group) return;
            defs.push({ titleKey: titleKey, name: name, url: url, group: group });
        }

        if (tab === 'all') {
            addDef('ft_trending', 'trending', 'tmdb/trending', 'all');
        }
        addDef('ft_anticipated', 'anticipated', 'tmdb/upcoming', 'movie');
        if (isShowFuture() || tab === 'movie') {
            addDef('ft_future', 'future', 'tmdb/future', 'movie');
        }
        addDef('ft_added', 'added', 'tmdb/now_playing', 'movie');
        if (isShowTv() || tab === 'tv') {
            addDef('ft_tv_new', 'tv_new', 'tmdb/tv_new', 'tv');
            addDef('ft_tv_popular', 'tv_popular', 'tmdb/tv_popular', 'tv');
        }
        addDef('ft_popular', 'popular', 'tmdb/popular', 'movie');
        if (isShowAnime() || tab === 'anime') {
            addDef('ft_anime', 'anime', 'tmdb/anime', 'anime');
        }
        if (isShowKinocheck() || tab === 'kinocheck') {
            addDef('ft_kinocheck_trending', 'kinocheck_trending', 'kinocheck/trending', 'kinocheck');
            addDef('ft_kinocheck_latest', 'kinocheck_latest', 'kinocheck/latest', 'kinocheck');
        }
        return defs;
    }

    function fetchSource(net, url, page, resolve, reject) {
        var p = page || 1;
        if (url === 'kinocheck/trending' || url === 'kinocheck/latest') {
            var kcType = url === 'kinocheck/trending' ? 'trending' : 'latest';
            var kcUrl = KINOCHECK_API + '/' + kcType + '?language=' + getKinocheckLang() + '&page=' + p + '&limit=20';
            net.silent(kcUrl, function (json) {
                resolve(parseKinocheckList(json, p));
            }, reject, false, {
                timeout: 12000
            });
            return;
        }

        var path = '';
        var withRegion = false;

        if (url === 'tmdb/trending') {
            path = 'trending/all/week';
        } else if (url === 'tmdb/upcoming') {
            path = 'discover/movie?primary_release_date.gte=' + formatIsoDate(0) +
                '&primary_release_date.lte=' + formatIsoDate(90) +
                '&sort_by=popularity.desc&include_adult=false';
            withRegion = true;
        } else if (url === 'tmdb/future') {
            path = 'discover/movie?primary_release_date.gte=' + formatIsoDate(91) +
                '&primary_release_date.lte=' + formatIsoDate(450) +
                '&sort_by=popularity.desc&include_adult=false';
            withRegion = true;
        } else if (url === 'tmdb/now_playing') {
            path = 'movie/now_playing';
            withRegion = true;
        } else if (url === 'tmdb/popular') {
            path = 'movie/popular';
        } else if (url === 'tmdb/tv_new') {
            path = 'discover/tv?first_air_date.gte=' + formatIsoDate(-30) +
                '&sort_by=popularity.desc&vote_count.gte=5&include_adult=false';
        } else if (url === 'tmdb/tv_popular') {
            path = 'tv/popular';
        } else if (url === 'tmdb/anime') {
            path = 'discover/tv?with_genres=16&with_original_language=ja&sort_by=popularity.desc&include_adult=false';
        } else if (url && url.indexOf('tmdb/genre/') === 0) {
            var genreId = url.slice('tmdb/genre/'.length);
            path = 'discover/movie?with_genres=' + encodeURIComponent(genreId) +
                '&sort_by=popularity.desc&vote_count.gte=20&include_adult=false';
        } else {
            reject();
            return;
        }

        net.silent(tmdbUrl(path, p, withRegion), function (json) {
            if (json && json.results) {
                resolve({
                    page: json.page || p,
                    total_pages: json.total_pages || 1,
                    results: filterTmdbResults(json.results)
                });
            } else {
                reject();
            }
        }, reject, false, {
            timeout: 12000
        });
    }

    function main(net, options, oncomplite, onerror) {
        var opts = options || {};
        var filterTab = opts.tab || 'all';
        var force = Boolean(opts.force);
        var defs = getShelfDefs(filterTab);
        var cacheKey = [
            filterTab,
            getContentLang(),
            getRegion(),
            isDedupEnabled() ? '1' : '0',
            isHideWatchedEnabled() ? '1' : '0',
            isShowFuture() ? '1' : '0',
            isShowTv() ? '1' : '0',
            isShowAnime() ? '1' : '0',
            isShowKinocheck() ? '1' : '0'
        ].join('|');

        if (!force && shelf_cache[cacheKey] && (Date.now() - shelf_cache[cacheKey].ts) < SHELF_TTL_MS) {
            oncomplite(shelf_cache[cacheKey].data);
            return;
        }

        if (!defs.length) {
            onerror();
            return;
        }

        var req = net || new Lampa.Reguest();
        var status = new Lampa.Status(defs.length);

        status.onComplite = function () {
            var raw = [];
            for (var i = 0; i < defs.length; i++) {
                var bucket = status.data[defs[i].name];
                if (bucket && bucket.results && bucket.results.length) {
                    raw.push(bucket);
                }
            }
            if (raw.length) {
                var finalData = processShelves(raw);
                shelf_cache[cacheKey] = { ts: Date.now(), data: finalData };
                oncomplite(finalData);
            } else {
                onerror();
            }
        };

        function loadDef(def) {
            fetchSource(req, def.url, 1, function (json) {
                json.title = Lampa.Lang.translate(def.titleKey);
                json.type = def.name;
                json.url = def.url;
                status.append(def.name, json);
            }, function () {
                status.error(def.name);
            });
        }

        for (var j = 0; j < defs.length; j++) {
            loadDef(defs[j]);
        }
    }

    function full(net, params, oncomplite, onerror) {
        var req = net || new Lampa.Reguest();
        fetchSource(req, params.url, params.page, oncomplite, onerror);
    }

    function isCardTv(card) {
        if (!card) return false;
        if (card.media_type === 'tv') return true;
        if (card.media_type === 'movie') return false;
        return !card.title && Boolean(card.name);
    }

    function getVideoCacheKey(card) {
        return (isCardTv(card) ? 'tv' : 'movie') + ':' + card.id + ':' + getContentLang();
    }

    function getCachedVideos(card) {
        if (!card || !card.id) return null;
        var key = getVideoCacheKey(card);
        return Object.prototype.hasOwnProperty.call(video_cache, key) ? video_cache[key] : null;
    }

    function videos(net, card, oncomplite, onerror, isPrefetchCall) {
        var req = net || new Lampa.Reguest();
        var isTv = isCardTv(card);
        var tmdbType = isTv ? 'tv' : 'movie';
        var lang = getContentLang();
        var cacheKey = getVideoCacheKey(card);

        if (Object.prototype.hasOwnProperty.call(video_cache, cacheKey)) {
            oncomplite({ results: video_cache[cacheKey] });
            return;
        }

        if (inflight_videos[cacheKey]) {
            if (!isPrefetchCall) inflight_videos[cacheKey].hasForeground = true;
            inflight_videos[cacheKey].waiters.push({ ok: oncomplite, err: onerror });
            return;
        }

        var entry = {
            waiters: [{ ok: oncomplite, err: onerror }],
            hasForeground: !isPrefetchCall,
            req: req,
            timer: null
        };
        inflight_videos[cacheKey] = entry;

        function settle(isErr, list) {
            if (inflight_videos[cacheKey] !== entry) return;
            if (entry.timer) clearTimeout(entry.timer);
            delete inflight_videos[cacheKey];
            if (!isErr) {
                var safe = list || [];
                lruSet(video_cache, video_cache_keys, VIDEO_CACHE_LIMIT, cacheKey, safe);
                for (var i = 0; i < entry.waiters.length; i++) {
                    if (entry.waiters[i].ok) entry.waiters[i].ok({ results: safe });
                }
            } else {
                for (var j = 0; j < entry.waiters.length; j++) {
                    if (entry.waiters[j].err) entry.waiters[j].err();
                }
            }
        }

        entry.timer = setTimeout(function () {
            settle(true);
        }, INFLIGHT_TIMEOUT_MS);

        function fallbackKinocheck(isHardError) {
            if (!card.id) {
                settle(isHardError, []);
                return;
            }
            var kcUrl = isTv
                ? (KINOCHECK_BASE + '/shows?tmdb_id=' + card.id + '&language=' + getKinocheckLang())
                : (KINOCHECK_API + '?tmdb_id=' + card.id + '&language=' + getKinocheckLang());
            req.silent(kcUrl, function (kcJson) {
                settle(false, parseKinocheckVideos(kcJson));
            }, function () {
                settle(isHardError, []);
            }, false, {
                timeout: 10000
            });
        }

        var includeLangs = buildIncludeLangs(lang);
        var url = Lampa.TMDB.api(
            tmdbType + '/' + card.id + '/videos?language=' + lang +
            '&include_video_language=' + includeLangs +
            '&api_key=' + Lampa.TMDB.key()
        );

        req.silent(url, function (json) {
            var list = [];
            if (json && json.results && json.results.length) {
                for (var i = 0; i < json.results.length; i++) {
                    var r = json.results[i];
                    if (r && r.key && (!r.site || r.site === 'YouTube')) {
                        pushUniqueVideo(list, r);
                    }
                }
            }
            if (list.length) {
                settle(false, list);
            } else {
                fallbackKinocheck(false);
            }
        }, function () {
            fallbackKinocheck(true);
        }, false, {
            timeout: 10000
        });
    }

    function localizeKinocheckTitle(net, card, onResult) {
        if (!isLocalizeKcEnabled() || !card || !card.tmdb_id) return;
        var lang = getContentLang();
        if (lang === 'en' || lang === 'de') return;
        var tmdbType = card.media_type === 'tv' ? 'tv' : 'movie';
        var tKey = tmdbType + ':' + card.tmdb_id + ':' + lang;
        if (Object.prototype.hasOwnProperty.call(title_cache, tKey)) {
            if (title_cache[tKey]) onResult(title_cache[tKey]);
            return;
        }
        var url = tmdbUrl(tmdbType + '/' + card.tmdb_id, 0, false);
        net.silent(url, function (json) {
            var localized = json ? (json.title || json.name || '') : '';
            lruSet(title_cache, title_cache_keys, TITLE_CACHE_LIMIT, tKey, localized);
            if (localized) onResult(localized);
        }, function () {}, false, {
            timeout: 8000
        });
    }

    function pickBestVideo(results, overrideMode, overrideLang) {
        if (!results || !results.length) return null;
        var lang = overrideLang ? normalizeLangCode(overrideLang) : getContentLang();
        var mode = overrideMode || getLangMode();
        var langList = mode === 'strict' ? [lang] : [lang, 'uk', 'ru', 'en', 'de', 'pl'];
        var priorities = [];
        for (var k = 0; k < langList.length; k++) {
            if (langList[k] && priorities.indexOf(langList[k]) === -1) priorities.push(langList[k]);
        }
        var types = ['Trailer', 'Teaser', null];
        var officialPrefs = [true, false];
        var t, p, o, i, v;

        function match(vItem, targetLang, targetType, targetOfficial) {
            var vLang = vItem.iso_639_1 ? String(vItem.iso_639_1).toLowerCase() : '';
            var vOfficial = Boolean(vItem.official);
            return vLang === targetLang && (!targetType || vItem.type === targetType) && vOfficial === targetOfficial;
        }

        if (mode === 'type_first') {
            for (t = 0; t < types.length; t++) {
                for (p = 0; p < priorities.length; p++) {
                    for (o = 0; o < officialPrefs.length; o++) {
                        for (i = 0; i < results.length; i++) {
                            v = results[i];
                            if (match(v, priorities[p], types[t], officialPrefs[o])) return v;
                        }
                    }
                }
            }
            return results[0];
        }

        for (p = 0; p < priorities.length; p++) {
            for (t = 0; t < types.length; t++) {
                for (o = 0; o < officialPrefs.length; o++) {
                    for (i = 0; i < results.length; i++) {
                        v = results[i];
                        if (match(v, priorities[p], types[t], officialPrefs[o])) return v;
                    }
                }
            }
        }

        if (mode === 'strict') return null;
        return results[0];
    }

    function sortVideosForPlaylist(results, best) {
        var ordered = [];
        var i;
        if (!results || !results.length) return ordered;
        if (best && best.key) ordered.push(best);
        for (i = 0; i < results.length; i++) {
            if (!best || results[i].key !== best.key) {
                ordered.push(results[i]);
            }
        }
        return ordered;
    }

    function cancelPrefetch() {
        if (prefetch_timer) {
            clearTimeout(prefetch_timer);
            prefetch_timer = null;
        }
        if (prefetch_net) {
            if (prefetch_key && inflight_videos[prefetch_key]) {
                if (inflight_videos[prefetch_key].hasForeground) {
                    prefetch_net = null;
                    prefetch_key = null;
                    return;
                }
                if (inflight_videos[prefetch_key].timer) {
                    clearTimeout(inflight_videos[prefetch_key].timer);
                }
                delete inflight_videos[prefetch_key];
            }
            prefetch_net.clear();
            prefetch_net = null;
            prefetch_key = null;
        }
    }

    function schedulePrefetch(card, onResult, onLocalizedTitle) {
        cancelPrefetch();
        if (!isPrefetchEnabled() || !card || !card.id) return;

        if (card.is_kinocheck) {
            if (!card.tmdb_id || !onLocalizedTitle) return;
            prefetch_timer = setTimeout(function () {
                prefetch_timer = null;
                prefetch_net = new Lampa.Reguest();
                prefetch_key = null;
                localizeKinocheckTitle(prefetch_net, card, onLocalizedTitle);
            }, PREFETCH_DELAY_MS);
            return;
        }

        var cached = getCachedVideos(card);
        if (cached !== null) {
            onResult(cached);
            return;
        }
        var cKey = getVideoCacheKey(card);
        prefetch_timer = setTimeout(function () {
            prefetch_timer = null;
            prefetch_net = new Lampa.Reguest();
            prefetch_key = cKey;
            videos(prefetch_net, card, function (res) {
                if (prefetch_key === cKey) prefetch_key = null;
                onResult(res.results || []);
            }, function () {
                if (prefetch_key === cKey) prefetch_key = null;
            }, true);
        }, PREFETCH_DELAY_MS);
    }

    function buildMarathonPlaylist(cards, startIndex, onDone) {
        var slice = (cards || []).slice(startIndex || 0, (startIndex || 0) + 12);
        if (!slice.length) {
            onDone([]);
            return;
        }
        var playlist = [];
        var pending = 0;
        var loopDone = false;
        var finished = false;
        var resultsByIdx = {};

        function tryFinish() {
            if (finished || !loopDone || pending > 0) return;
            finished = true;
            for (var i = 0; i < slice.length; i++) {
                if (resultsByIdx[i]) playlist.push(resultsByIdx[i]);
            }
            onDone(playlist);
        }

        for (var i = 0; i < slice.length; i++) {
            (function (idx, item) {
                if (!item || !item.id) return;
                if (item.is_kinocheck) {
                    resultsByIdx[idx] = buildPlayerItem(item.youtube_id || item.id, item.title || item.name);
                    return;
                }
                pending++;
                var req = new Lampa.Reguest();
                videos(req, item, function (res) {
                    var best = pickBestVideo(res.results || []);
                    if (best && best.key) {
                        resultsByIdx[idx] = buildPlayerItem(best.key, item.title || item.name);
                    }
                    pending--;
                    tryFinish();
                }, function () {
                    pending--;
                    tryFinish();
                }, false);
            })(i, slice[i]);
        }
        loopDone = true;
        tryFinish();
    }

    var Api = {
        main: main,
        full: full,
        videos: videos,
        pickBestVideo: pickBestVideo,
        sortVideosForPlaylist: sortVideosForPlaylist,
        parseKinocheckList: parseKinocheckList,
        parseKinocheckVideos: parseKinocheckVideos,
        classifyKinocheckType: classifyKinocheckType,
        filterTmdbResults: filterTmdbResults,
        buildIncludeLangs: buildIncludeLangs,
        getContentLang: getContentLang,
        getRegion: getRegion,
        getKinocheckLang: getKinocheckLang,
        getLangMode: getLangMode,
        getShelfDefs: getShelfDefs,
        processShelves: processShelves,
        clearAllCaches: clearAllCaches,
        getCacheStats: getCacheStats,
        isWatched: isWatched,
        markWatched: markWatched,
        cancelPrefetch: cancelPrefetch,
        storageBool: storageBool,
        formatViews: formatViews,
        formatReleaseLabel: formatReleaseLabel,
        buildMarathonPlaylist: buildMarathonPlaylist,
        _hasInflight: function (key) { return Boolean(inflight_videos[key]); }
    };

    function isKinocheckType(type) {
        return type === 'kinocheck_trending' || type === 'kinocheck_latest' || type === 'kinocheck';
    }

    function buildPlayerItem(id, titleText) {
        return {
            title: shortText(titleText || 'Trailer', 50),
            id: id,
            youtube: true,
            url: 'https://www.youtube.com/watch?v=' + id,
            icon: '<img class="size-youtube" src="https://img.youtube.com/vi/' + id + '/default.jpg" />',
            template: 'selectbox_icon'
        };
    }

    function formatVideoTitle(v, fallbackTitle) {
        var prefix = v.iso_639_1 ? '[' + String(v.iso_639_1).toUpperCase() + '] ' : '';
        return prefix + (v.name || fallbackTitle || 'Trailer');
    }

    function playPreparedPlaylist(playlist) {
        if (!playlist || !playlist.length) return;
        var appVer = Lampa.Manifest && Lampa.Manifest.app_digital ? Lampa.Manifest.app_digital : 0;
        var forceYt = getPlayerMode() === 'youtube';

        if (!forceYt && appVer >= 183 && Lampa.Player && Lampa.Player.play) {
            Lampa.Player.play(playlist[0]);
            if (Lampa.Player.playlist) Lampa.Player.playlist(playlist);
        } else if (Lampa.YouTube && Lampa.YouTube.play) {
            Lampa.YouTube.play(playlist[0].id);
        } else if (Lampa.Player && Lampa.Player.play) {
            Lampa.Player.play(playlist[0]);
            if (Lampa.Player.playlist) Lampa.Player.playlist(playlist);
        }
    }

    function playVideoList(id, titleText, allVideos) {
        if (!id) return;
        var label = titleText || 'Trailer';
        var primary = buildPlayerItem(id, label);
        var playlist = [primary];

        if (allVideos && allVideos.length > 1) {
            playlist = [];
            for (var i = 0; i < allVideos.length; i++) {
                var v = allVideos[i];
                if (!v || !v.key) continue;
                var vLabel = v.key === id ? label : formatVideoTitle(v, label);
                playlist.push(buildPlayerItem(v.key, vLabel));
            }
            if (!playlist.length) playlist.push(primary);
        }
        playPreparedPlaylist(playlist);
    }

    function Trailer(data, params) {
        var self = this;
        var videoNet = new Lampa.Reguest();
        var busy = false;
        var destroyed = false;

        this.updateLangBadge = function (list) {
            if (destroyed || !this.card) return;
            var badge = this.card.find('.ft-badge-lang');
            if (!badge || !badge.length) return;
            var best = Api.pickBestVideo(list);
            var extra = list && list.length > 1 ? (' +' + (list.length - 1)) : '';
            if (best && best.iso_639_1) {
                badge.text(String(best.iso_639_1).toUpperCase() + extra).addClass('ft-badge-lang--ok').removeClass('ft-badge-lang--none ft-badge-lang--alt');
            } else if (list && list.length) {
                badge.text(String(list[0].iso_639_1 || 'YT').toUpperCase() + extra).addClass('ft-badge-lang--alt').removeClass('ft-badge-lang--none ft-badge-lang--ok');
            } else {
                badge.text('—').addClass('ft-badge-lang--none').removeClass('ft-badge-lang--ok ft-badge-lang--alt');
            }
        };

        this.updateWatchedBadge = function () {
            if (destroyed || !this.card) return;
            var uid = getCardUid(data);
            var el = this.card.find('.ft-badge-watched');
            if (isWatched(uid)) el.addClass('ft-badge-watched--on');
        };

        this.build = function () {
            this.card = Lampa.Template.get('free_trailer_card', {});
            this.img = this.card.find('.card__img')[0];
            this.is_kinocheck = isKinocheckType(params.type) || Boolean(data.is_kinocheck);
            this.fallback_step = 0;

            var isTv = isCardTv(data);
            var typeBadge = this.card.find('.ft-badge-type');
            var rateBadge = this.card.find('.ft-badge-rate');
            var langBadge = this.card.find('.ft-badge-lang');

            if (this.is_kinocheck) {
                var pubYear = data.release_date ? data.release_date.slice(0, 4) : '';
                var viewsStr = formatViews(data.views);
                var kcDetail = pubYear && viewsStr ? (pubYear + ' • ' + viewsStr) : (pubYear || viewsStr || 'KinoCheck');
                this.card.find('.card__title').text(data.title || data.name || '');
                this.card.find('.card__details').text(kcDetail);
                typeBadge.text('KC');
                rateBadge.remove();
                langBadge.text(String(data.lang_code || 'EN').toUpperCase()).addClass('ft-badge-lang--ok');
            } else {
                var dateLabel = formatReleaseLabel(data.release_date || data.first_air_date || '');
                var orig = data.original_title || data.original_name || '';
                var detail = dateLabel && orig ? (dateLabel + ' - ' + orig) : (dateLabel || orig);
                this.card.find('.card__title').text(data.title || data.name || '');
                if (detail) this.card.find('.card__details').text(detail);
                else this.card.find('.card__details').remove();

                if (isTv) typeBadge.text('TV');
                else typeBadge.remove();

                var vote = data.vote_average ? Number(data.vote_average) : 0;
                if (isFinite(vote) && vote >= 0.1) rateBadge.text(vote.toFixed(1));
                else rateBadge.remove();

                var cached = getCachedVideos(data);
                if (cached !== null) this.updateLangBadge(cached);
            }

            this.updateWatchedBadge();
        };

        this.cardImgBackground = function (cardData) {
            if (!storageField('background', true)) return '';
            var isPoster = storageGet('background_type', 'complex') === 'poster' && window.innerWidth > 790;
            if (this.is_kinocheck) {
                return cardData.thumbnail || cardData.youtube_thumbnail || ('https://img.youtube.com/vi/' + cardData.id + '/hqdefault.jpg');
            }
            if (cardData.backdrop_path) {
                return Lampa.Api.img(cardData.backdrop_path, isPoster ? 'original' : 'w500');
            }
            return '';
        };

        this.triggerImgFallback = function () {
            if (!self.img || destroyed) return;
            self.fallback_step++;
            if (self.is_kinocheck) {
                if (self.fallback_step === 1 && data.youtube_thumbnail && self.img.src !== data.youtube_thumbnail) {
                    self.img.src = data.youtube_thumbnail;
                    return;
                }
                if (self.fallback_step <= 2) {
                    var hq = 'https://img.youtube.com/vi/' + data.id + '/hqdefault.jpg';
                    if (self.img.src !== hq) {
                        self.img.src = hq;
                        return;
                    }
                }
            } else {
                if (self.fallback_step === 1 && data.poster_path) {
                    var poster = Lampa.Api.img(data.poster_path, 'w500');
                    if (self.img.src !== poster) {
                        self.img.src = poster;
                        return;
                    }
                }
            }
            self.img.onerror = function () {};
            self.img.onload = function () {
                if (self.card) self.card.addClass('card--loaded');
            };
            self.img.src = './img/img_broken.svg';
        };

        this.image = function () {
            this.img.onload = function () {
                if (destroyed || !self.img) return;
                if (self.is_kinocheck && self.img.naturalWidth === 120 && self.img.naturalHeight === 90 && self.fallback_step < 2) {
                    self.triggerImgFallback();
                    return;
                }
                if (self.card) self.card.addClass('card--loaded');
            };
            this.img.onerror = function () {
                self.triggerImgFallback();
            };
        };

        this.play = function (id, titleText, allVideos) {
            if (destroyed || !id) return;
            markWatched(getCardUid(data));
            this.updateWatchedBadge();
            playVideoList(id, titleText || data.title || data.name, allVideos);
        };

        this.openCard = function () {
            if (destroyed) return;
            var cardId = this.is_kinocheck ? data.tmdb_id : data.id;
            if (!cardId) return;
            var isTv = isCardTv(data);
            Lampa.Activity.push({
                url: '',
                component: 'full',
                id: cardId,
                method: isTv ? 'tv' : 'movie',
                card: this.is_kinocheck ? { id: cardId, title: data.title } : data,
                source: 'tmdb'
            });
        };

        this.showNoTrailerActions = function (allVideos) {
            if (destroyed) return;
            var items = [{
                title: Lampa.Lang.translate('ft_view'),
                view: true
            }];
            if (allVideos && allVideos.length) {
                items.push({
                    title: Lampa.Lang.translate('ft_other_langs'),
                    separator: true
                });
                for (var i = 0; i < allVideos.length; i++) {
                    var v = allVideos[i];
                    items.push({
                        title: formatVideoTitle(v, data.title || data.name),
                        id: v.key,
                        video: v
                    });
                }
            }
            if (Lampa.Search) {
                items.push({
                    title: Lampa.Lang.translate('search'),
                    search: true
                });
            }
            Lampa.Select.show({
                title: Lampa.Lang.translate('ft_no_trailers'),
                items: items,
                onSelect: function (item) {
                    Lampa.Controller.toggle('content');
                    if (item.view) self.openCard();
                    else if (item.search) Lampa.Search.open({ input: data.title || data.name });
                    else if (item.id) {
                        var ordered = Api.sortVideosForPlaylist(allVideos, item.video || { key: item.id });
                        self.play(item.id, item.title, ordered);
                    }
                },
                onBack: function () {
                    Lampa.Controller.toggle('content');
                }
            });
        };

        this.handleEnter = function () {
            if (destroyed || busy) return;
            if (self.is_kinocheck) {
                self.play(data.id, data.title);
                return;
            }
            var cached = getCachedVideos(data);
            if (cached !== null) {
                self.updateLangBadge(cached);
                var bestCached = Api.pickBestVideo(cached);
                if (bestCached && bestCached.key) {
                    self.play(bestCached.key, data.title || data.name, Api.sortVideosForPlaylist(cached, bestCached));
                } else {
                    self.showNoTrailerActions(cached);
                }
                return;
            }
            busy = true;
            Lampa.Loading.start(function () {
                busy = false;
                videoNet.clear();
                Lampa.Loading.stop();
            });
            Api.videos(videoNet, data, function (res) {
                busy = false;
                if (destroyed) return;
                Lampa.Loading.stop();
                var all = res.results || [];
                self.updateLangBadge(all);
                var video = Api.pickBestVideo(all);
                if (video && video.key) {
                    var ordered = Api.sortVideosForPlaylist(all, video);
                    self.play(video.key, data.title || data.name, ordered);
                } else {
                    self.showNoTrailerActions(all);
                }
            }, function () {
                busy = false;
                if (destroyed) return;
                Lampa.Loading.stop();
                self.showNoTrailerActions([]);
            }, false);
        };

        this.openContextMenu = function () {
            if (destroyed || busy) return;
            if (self.is_kinocheck) {
                var kcItems = [{
                    title: Lampa.Lang.translate('ft_play'),
                    play: true
                }];
                if (params.onMarathon) {
                    kcItems.push({
                        title: Lampa.Lang.translate('ft_marathon_from'),
                        marathon: true
                    });
                }
                if (data.tmdb_id) {
                    kcItems.push({
                        title: Lampa.Lang.translate('ft_view'),
                        view: true
                    });
                }
                if (Lampa.Search) {
                    kcItems.push({
                        title: Lampa.Lang.translate('search'),
                        search: true
                    });
                }
                Lampa.Select.show({
                    title: Lampa.Lang.translate('title_action'),
                    items: kcItems,
                    onSelect: function (item) {
                        Lampa.Controller.toggle('content');
                        if (item.play) self.play(data.id, data.title);
                        else if (item.marathon && params.onMarathon) params.onMarathon(data);
                        else if (item.view) self.openCard();
                        else if (item.search) Lampa.Search.open({ input: data.title || data.name });
                    },
                    onBack: function () {
                        Lampa.Controller.toggle('content');
                    }
                });
                return;
            }

            function renderMenu(all) {
                var items = [{
                    title: Lampa.Lang.translate('ft_view'),
                    view: true
                }];
                if (params.onMarathon) {
                    items.push({
                        title: Lampa.Lang.translate('ft_marathon_from'),
                        marathon: true
                    });
                }
                if (all.length) {
                    items.push({
                        title: getMenuTitle(),
                        separator: true
                    });
                    for (var i = 0; i < all.length; i++) {
                        var v = all[i];
                        items.push({
                            title: formatVideoTitle(v, data.title || data.name),
                            id: v.key,
                            video: v
                        });
                    }
                }
                Lampa.Select.show({
                    title: Lampa.Lang.translate('title_action'),
                    items: items,
                    onSelect: function (item) {
                        Lampa.Controller.toggle('content');
                        if (item.view) {
                            self.openCard();
                        } else if (item.marathon && params.onMarathon) {
                            params.onMarathon(data);
                        } else if (item.id) {
                            var ordered = Api.sortVideosForPlaylist(all, item.video || { key: item.id });
                            self.play(item.id, item.title, ordered);
                        }
                    },
                    onBack: function () {
                        Lampa.Controller.toggle('content');
                    }
                });
            }

            var cached = getCachedVideos(data);
            if (cached !== null) {
                self.updateLangBadge(cached);
                renderMenu(cached);
                return;
            }

            busy = true;
            Lampa.Loading.start(function () {
                busy = false;
                videoNet.clear();
                Lampa.Loading.stop();
            });
            Api.videos(videoNet, data, function (res) {
                busy = false;
                if (destroyed) return;
                Lampa.Loading.stop();
                var all = res.results || [];
                self.updateLangBadge(all);
                renderMenu(all);
            }, function () {
                busy = false;
                if (destroyed) return;
                Lampa.Loading.stop();
                self.openCard();
            }, false);
        };

        this.create = function () {
            this.build();

            this.card.on('hover:focus', function (e, isMouse) {
                if (destroyed) return;
                Lampa.Background.change(self.cardImgBackground(data));
                schedulePrefetch(data, function (list) {
                    self.updateLangBadge(list);
                }, function (localizedTitle) {
                    if (!destroyed && self.card && localizedTitle) {
                        self.card.find('.card__title').text(localizedTitle);
                    }
                });
                if (self.onFocus) self.onFocus(e.target, data, isMouse);
            }).on('hover:enter', function () {
                self.handleEnter();
            }).on('hover:long', function () {
                self.openContextMenu();
            });

            var infoBtn = this.card.find('.ft-card-info');
            if (infoBtn && infoBtn.length) {
                infoBtn.on('click', function (e) {
                    if (e && e.stopPropagation) e.stopPropagation();
                    self.openContextMenu();
                });
            }

            this.image();
        };

        this.destroy = function () {
            destroyed = true;
            busy = false;
            videoNet.clear();
            if (this.img) {
                this.img.onerror = function () {};
                this.img.onload = function () {};
                this.img.src = '';
            }
            if (this.card) this.card.remove();
            this.card = null;
            this.img = null;
        };

        this.visible = function () {
            if (this.visibled || destroyed) return;
            if (this.is_kinocheck) {
                this.img.src = data.thumbnail || data.youtube_thumbnail || ('https://img.youtube.com/vi/' + data.id + '/hqdefault.jpg');
            } else if (data.backdrop_path) {
                this.img.src = Lampa.Api.img(data.backdrop_path, 'w500');
            } else if (data.poster_path) {
                this.img.src = Lampa.Api.img(data.poster_path, 'w500');
            } else {
                this.img.src = './img/img_broken.svg';
            }
            this.visibled = true;
        };

        this.render = function () {
            return this.card;
        };
    }

    function launchMarathon(cards, startIdx) {
        if (!cards || !cards.length) return;
        var cancelled = false;
        Lampa.Loading.start(function () {
            cancelled = true;
            Lampa.Loading.stop();
        });
        buildMarathonPlaylist(cards, startIdx || 0, function (playlist) {
            if (cancelled) return;
            Lampa.Loading.stop();
            if (playlist.length) {
                playPreparedPlaylist(playlist);
            } else {
                Lampa.Noty.show(Lampa.Lang.translate('ft_no_trailers'));
            }
        });
    }

    function Line(data) {
        var self = this;
        var content = Lampa.Template.get('items_line', {
            title: data.title
        });
        var body = content.find('.items-line__body');
        var scroll = new Lampa.Scroll({
            horizontal: true,
            step: 600
        });
        var light = storageField('light_version', false) && window.innerWidth >= 767;
        var items = [];
        var active = 0;
        var more;
        var last;

        this.getData = function () {
            return data;
        };

        this.create = function () {
            scroll.render().find('.scroll__body').addClass('items-cards').addClass('mapping--line');
            content.find('.items-line__title').text(data.title);
            this.bind();
            body.append(scroll.render());
        };

        this.bind = function () {
            var slice = light ? data.results.slice(0, 6) : data.results;
            for (var i = 0; i < slice.length; i++) {
                this.append(slice[i]);
            }
            var hasMore = (data.total_pages && data.total_pages > 1) || (light && data.results.length > 6);
            if (hasMore) this.more();
            Lampa.Layer.update();
        };

        this.append = function (element) {
            var card = new Trailer(element, {
                type: data.type,
                onMarathon: function (startCard) {
                    var idx = data.results.indexOf(startCard);
                    launchMarathon(data.results, idx >= 0 ? idx : 0);
                }
            });
            card.create();
            card.visible();

            card.onFocus = function (target, cardData, isMouse) {
                last = target;
                active = items.indexOf(card);
                if (!isMouse && active >= 0) scroll.update(items[active].render(), true);
                if (self.onToggle) self.onToggle();
                if (self.onFocus) self.onFocus(cardData);
            };

            scroll.append(card.render());
            items.push(card);
        };

        this.more = function () {
            more = Lampa.Template.get('more');
            more.addClass('more--free-trailers');
            more.on('hover:enter', function () {
                Lampa.Activity.push({
                    url: data.url,
                    title: data.title,
                    component: 'trailers_free_full',
                    type: data.type,
                    page: light ? 1 : 2
                });
            });
            more.on('hover:focus', function (e) {
                last = e.target;
                scroll.update(more, true);
                if (self.onToggle) self.onToggle();
            });
            scroll.append(more);
        };

        this.toggle = function () {
            Lampa.Controller.add('items_line', {
                toggle: function () {
                    Lampa.Controller.collectionSet(scroll.render());
                    Lampa.Controller.collectionFocus(items.length && last ? last : false, scroll.render());
                },
                right: function () {
                    Navigator.move('right');
                    Lampa.Controller.enable('items_line');
                },
                left: function () {
                    if (Navigator.canmove('left')) Navigator.move('left');
                    else if (self.onLeft) self.onLeft();
                    else Lampa.Controller.toggle('menu');
                },
                down: this.onDown,
                up: this.onUp,
                gone: function () {},
                back: this.onBack
            });
            Lampa.Controller.toggle('items_line');
        };

        this.render = function () {
            return content;
        };

        this.destroy = function () {
            Lampa.Arrays.destroy(items);
            scroll.destroy();
            content.remove();
            if (more) more.remove();
            items = [];
        };
    }

    function FilterBar(activeTab, callbacks) {
        var container = $('<div class="ft-filter-bar"></div>');
        var last = null;
        var tabs = [
            { id: 'all', labelKey: 'ft_tab_all' },
            { id: 'movie', labelKey: 'ft_tab_movie' },
            { id: 'tv', labelKey: 'ft_tab_tv' },
            { id: 'anime', labelKey: 'ft_tab_anime' },
            { id: 'kinocheck', labelKey: 'ft_tab_kinocheck' }
        ];

        function addActionBtn(text, cls, onClick) {
            var btn = $('<div class="ft-filter-btn ' + (cls || '') + ' selector"></div>');
            btn.text(text);
            btn.on('hover:focus', function (e) {
                last = e.target;
            }).on('hover:enter', function () {
                if (onClick) onClick();
            });
            container.append(btn);
        }

        this.build = function () {
            for (var i = 0; i < tabs.length; i++) {
                (function (tab) {
                    var cls = tab.id === activeTab ? 'ft-filter-btn--active' : '';
                    addActionBtn(Lampa.Lang.translate(tab.labelKey), cls, function () {
                        if (callbacks.onTab) callbacks.onTab(tab.id);
                    });
                })(tabs[i]);
            }

            addActionBtn(Lampa.Lang.translate('ft_genres'), 'ft-filter-btn--meta', callbacks.onGenres);
            addActionBtn(Lampa.Lang.translate('ft_marathon'), 'ft-filter-btn--accent', callbacks.onMarathon);
            addActionBtn(Lampa.Lang.translate('ft_random'), 'ft-filter-btn--meta', callbacks.onRandom);
            addActionBtn(Lampa.Lang.translate('ft_lang_short') + ': ' + getContentLang().toUpperCase(), 'ft-filter-btn--meta', callbacks.onLangPick);
            addActionBtn(Lampa.Lang.translate('ft_refresh'), 'ft-filter-btn--meta', callbacks.onRefresh);
        };

        this.toggle = function () {
            Lampa.Controller.add('ft_filter_bar', {
                toggle: function () {
                    Lampa.Controller.collectionSet(container);
                    Lampa.Controller.collectionFocus(last || false, container);
                },
                right: function () {
                    Navigator.move('right');
                },
                left: function () {
                    if (Navigator.canmove('left')) Navigator.move('left');
                    else Lampa.Controller.toggle('menu');
                },
                up: function () {
                    Lampa.Controller.toggle('head');
                },
                down: function () {
                    if (callbacks.onDown) callbacks.onDown();
                },
                back: function () {
                    if (callbacks.onBack) callbacks.onBack();
                }
            });
            Lampa.Controller.toggle('ft_filter_bar');
        };

        this.render = function () {
            return container;
        };

        this.destroy = function () {
            container.remove();
            last = null;
        };
    }

    function MainComponent(object) {
        var self = this;
        var net = new Lampa.Reguest();
        var scroll = new Lampa.Scroll({
            mask: true,
            over: true,
            scroll_by_item: true
        });
        var items = [];
        var loadedShelves = [];
        var html = $('<div></div>');
        var filterBar = null;
        var active = 0;
        var inFilterBar = false;
        var destroyed = false;
        var currentTab = (object && object.tab) ? object.tab : 'all';
        var light = storageField('light_version', false) && window.innerWidth >= 767;

        this.reloadWith = function (tabId, force) {
            var nextAct = {
                url: '',
                title: getMenuTitle(),
                component: 'trailers_free_main',
                tab: tabId,
                force: Boolean(force),
                page: 1
            };
            if (Lampa.Activity && Lampa.Activity.replace) {
                Lampa.Activity.replace(nextAct);
            } else {
                Lampa.Activity.backward();
                Lampa.Activity.push(nextAct);
            }
        };

        this.openGenresPicker = function () {
            var genreItems = [];
            for (var i = 0; i < GENRE_LIST.length; i++) {
                genreItems.push({
                    title: Lampa.Lang.translate(GENRE_LIST[i].key),
                    id: GENRE_LIST[i].id
                });
            }
            Lampa.Select.show({
                title: Lampa.Lang.translate('ft_genres'),
                items: genreItems,
                onSelect: function (item) {
                    Lampa.Activity.push({
                        url: 'tmdb/genre/' + item.id,
                        title: getMenuTitle() + ': ' + item.title,
                        component: 'trailers_free_full',
                        type: 'genre',
                        page: 1
                    });
                },
                onBack: function () {
                    if (filterBar) filterBar.toggle();
                    else Lampa.Controller.toggle('content');
                }
            });
        };

        this.playRandomTrailer = function () {
            var pool = [];
            var unwatched = [];
            for (var i = 0; i < loadedShelves.length; i++) {
                var res = loadedShelves[i].results || [];
                for (var j = 0; j < res.length; j++) {
                    pool.push(res[j]);
                    if (!isWatched(getCardUid(res[j]))) unwatched.push(res[j]);
                }
            }
            var sourcePool = unwatched.length ? unwatched : pool;
            if (!sourcePool.length) {
                Lampa.Noty.show(Lampa.Lang.translate('ft_no_trailers'));
                return;
            }
            var pick = sourcePool[Math.floor(Math.random() * sourcePool.length)];
            if (pick.is_kinocheck) {
                markWatched(getCardUid(pick));
                playVideoList(pick.id, pick.title || pick.name);
                return;
            }
            var req = new Lampa.Reguest();
            Lampa.Loading.start(function () {
                req.clear();
                Lampa.Loading.stop();
            });
            Api.videos(req, pick, function (res) {
                Lampa.Loading.stop();
                var all = res.results || [];
                var best = Api.pickBestVideo(all);
                if (best && best.key) {
                    markWatched(getCardUid(pick));
                    playVideoList(best.key, pick.title || pick.name, Api.sortVideosForPlaylist(all, best));
                } else {
                    Lampa.Noty.show(Lampa.Lang.translate('ft_no_trailers'));
                }
            }, function () {
                Lampa.Loading.stop();
                Lampa.Noty.show(Lampa.Lang.translate('ft_no_trailers'));
            }, false);
        };

        this.openLangPicker = function () {
            var current = storageGet('ft_trailer_lang', 'auto');
            var opts = [
                { title: Lampa.Lang.translate('ft_opt_auto'), val: 'auto' },
                { title: 'Українська (UK)', val: 'uk' },
                { title: 'Русский (RU)', val: 'ru' },
                { title: 'English (EN)', val: 'en' },
                { title: 'Deutsch (DE)', val: 'de' },
                { title: 'Polski (PL)', val: 'pl' }
            ];
            for (var i = 0; i < opts.length; i++) {
                if (opts[i].val === current) opts[i].selected = true;
            }
            Lampa.Select.show({
                title: Lampa.Lang.translate('ft_set_lang'),
                items: opts,
                onSelect: function (item) {
                    storageSet('ft_trailer_lang', item.val);
                    clearAllCaches(false);
                    self.reloadWith(currentTab, true);
                },
                onBack: function () {
                    if (filterBar) filterBar.toggle();
                    else Lampa.Controller.toggle('content');
                }
            });
        };

        this.mountFilterBar = function () {
            if (filterBar) return;
            filterBar = new FilterBar(currentTab, {
                onTab: function (tabId) {
                    if (tabId !== currentTab) self.reloadWith(tabId, false);
                },
                onGenres: function () {
                    self.openGenresPicker();
                },
                onMarathon: function () {
                    var targetShelf = loadedShelves[active] || loadedShelves[0];
                    if (targetShelf && targetShelf.results && targetShelf.results.length) {
                        launchMarathon(targetShelf.results, 0);
                    } else {
                        Lampa.Noty.show(Lampa.Lang.translate('ft_no_trailers'));
                    }
                },
                onRandom: function () {
                    self.playRandomTrailer();
                },
                onLangPick: function () {
                    self.openLangPicker();
                },
                onRefresh: function () {
                    clearAllCaches(false);
                    self.reloadWith(currentTab, true);
                },
                onDown: function () {
                    if (items.length) {
                        inFilterBar = false;
                        active = 0;
                        self.detach();
                        items[0].toggle();
                        scroll.update(items[0].render());
                    }
                },
                onBack: self.back.bind(self)
            });
            filterBar.build();
            scroll.append(filterBar.render());
        };

        this.create = function () {
            Api.main(net, { tab: currentTab, force: Boolean(object && object.force) }, function (data) {
                if (!destroyed) self.build(data);
            }, function () {
                if (!destroyed) self.empty();
            });
            return this.render();
        };

        this.empty = function () {
            loadedShelves = [];
            scroll.minus();
            html.append(scroll.render());
            this.mountFilterBar();
            var empty = new Lampa.Empty();
            scroll.append(empty.render());
            inFilterBar = true;
            this.activity.loader(false);
            this.activity.toggle();
        };

        this.build = function (data) {
            loadedShelves = data || [];
            scroll.minus();
            html.append(scroll.render());
            this.mountFilterBar();

            for (var i = 0; i < data.length; i++) {
                this.append(data[i]);
            }

            if (light) {
                scroll.onWheel = function (step) {
                    if (step > 0) self.down();
                    else self.up();
                };
            }

            this.activity.loader(false);
            this.activity.toggle();
        };

        this.append = function (element) {
            var item = new Line(element);
            item.create();
            item.onDown = this.down.bind(this);
            item.onUp = this.up.bind(this);
            item.onBack = this.back.bind(this);
            item.onToggle = function () {
                inFilterBar = false;
                var idx = items.indexOf(item);
                if (idx >= 0) active = idx;
            };
            item.wrap = $('<div></div>');
            if (light) scroll.append(item.wrap);
            else scroll.append(item.render());
            items.push(item);
        };

        this.back = function () {
            Lampa.Activity.backward();
        };

        this.detach = function () {
            if (light) {
                for (var i = 0; i < items.length; i++) {
                    items[i].render().detach();
                }
                var visible = items.slice(active, active + 2);
                for (var j = 0; j < visible.length; j++) {
                    visible[j].wrap.append(visible[j].render());
                }
            }
        };

        this.down = function () {
            if (!items.length) return;
            if (inFilterBar) {
                inFilterBar = false;
                active = 0;
            } else {
                active++;
                active = Math.min(active, items.length - 1);
            }
            this.detach();
            items[active].toggle();
            scroll.update(items[active].render());
        };

        this.up = function () {
            if (!items.length) {
                if (filterBar) {
                    inFilterBar = true;
                    filterBar.toggle();
                } else {
                    Lampa.Controller.toggle('head');
                }
                return;
            }
            active--;
            if (active < 0) {
                active = 0;
                this.detach();
                if (filterBar) {
                    inFilterBar = true;
                    scroll.update(filterBar.render());
                    filterBar.toggle();
                } else {
                    Lampa.Controller.toggle('head');
                }
            } else {
                this.detach();
                items[active].toggle();
                scroll.update(items[active].render());
            }
        };

        this.start = function () {
            if (destroyed || Lampa.Activity.active().activity !== this.activity) return;
            Lampa.Controller.add('content', {
                toggle: function () {
                    if (inFilterBar && filterBar) {
                        filterBar.toggle();
                    } else if (items.length) {
                        self.detach();
                        items[active].toggle();
                    } else if (filterBar) {
                        filterBar.toggle();
                    }
                },
                left: function () {
                    if (Navigator.canmove('left')) Navigator.move('left');
                    else Lampa.Controller.toggle('menu');
                },
                right: function () {
                    Navigator.move('right');
                },
                up: function () {
                    if (Navigator.canmove('up')) Navigator.move('up');
                    else Lampa.Controller.toggle('head');
                },
                down: function () {
                    if (Navigator.canmove('down')) Navigator.move('down');
                },
                back: this.back
            });
            Lampa.Controller.toggle('content');
        };

        this.pause = function () {
            cancelPrefetch();
        };

        this.stop = function () {
            cancelPrefetch();
        };

        this.render = function () {
            return html;
        };

        this.destroy = function () {
            destroyed = true;
            cancelPrefetch();
            net.clear();
            if (filterBar) filterBar.destroy();
            Lampa.Arrays.destroy(items);
            scroll.destroy();
            html.remove();
            items = [];
            loadedShelves = [];
        };
    }

    function FullComponent(object) {
        var self = this;
        var net = new Lampa.Reguest();
        var scroll = new Lampa.Scroll({
            mask: true,
            over: true,
            step: 250,
            end_ratio: 2
        });
        var items = [];
        var rawItems = [];
        var seenIds = {};
        var html = $('<div></div>');
        var body = $('<div class="category-full category-full--free-trailers"></div>');
        var newlampa = Lampa.Manifest && Lampa.Manifest.app_digital >= 166;
        var light = newlampa ? false : storageField('light_version', false) && window.innerWidth >= 767;
        var totalPages = 0;
        var currentPage = object.page || 1;
        var last;
        var waitload = false;
        var destroyed = false;

        this.create = function () {
            Api.full(net, { url: object.url, page: currentPage }, function (data) {
                if (!destroyed) self.build(data);
            }, function () {
                if (!destroyed) self.empty();
            });
            return this.render();
        };

        this.empty = function () {
            var empty = new Lampa.Empty();
            html.append(empty.render());
            this.start = empty.start;
            this.activity.loader(false);
            this.activity.toggle();
        };

        this.next = function () {
            if (waitload || destroyed) return;
            if (currentPage < 50 && currentPage < totalPages) {
                waitload = true;
                var nextPage = currentPage + 1;
                Api.full(net, { url: object.url, page: nextPage }, function (result) {
                    waitload = false;
                    if (destroyed) return;
                    currentPage = nextPage;
                    object.page = nextPage;
                    self.append(result, true);
                }, function () {
                    waitload = false;
                });
            }
        };

        this.append = function (data, append) {
            if (!data || !data.results) return;
            for (var i = 0; i < data.results.length; i++) {
                var el = data.results[i];
                if (!el || !el.id) continue;
                var uid = (el.media_type || (el.is_kinocheck ? 'kc' : 'm')) + ':' + el.id;
                if (Object.prototype.hasOwnProperty.call(seenIds, uid)) continue;
                seenIds[uid] = true;
                rawItems.push(el);

                (function (element) {
                    var card = new Trailer(element, {
                        type: object.type,
                        onMarathon: function (startCard) {
                            var idx = rawItems.indexOf(startCard);
                            launchMarathon(rawItems, idx >= 0 ? idx : 0);
                        }
                    });
                    card.create();
                    card.visible();

                    card.onFocus = function (target) {
                        last = target;
                        scroll.update(card.render(), true);
                        if (!light && !newlampa && scroll.isEnd()) self.next();
                    };

                    body.append(card.render());
                    items.push(card);
                    if (append) Lampa.Controller.collectionAppend(card.render());
                })(el);
            }
        };

        this.build = function (data) {
            if (data && data.results && data.results.length) {
                totalPages = data.total_pages || 1;
                scroll.minus();
                html.append(scroll.render());
                this.append(data, false);
                if (light && items.length) this.back();
                if (totalPages > currentPage && light && items.length) this.more();
                scroll.append(body);

                if (newlampa) {
                    scroll.onEnd = this.next.bind(this);
                    scroll.onWheel = function (step) {
                        if (!Lampa.Controller.own(self)) self.start();
                        if (step > 0) Navigator.move('down');
                        else if (Navigator.canmove('up')) Navigator.move('up');
                    };
                }

                this.activity.loader(false);
                this.activity.toggle();
            } else {
                this.empty();
            }
        };

        this.more = function () {
            var moreEl = $('<div class="selector" style="width: 100%; height: 5px"></div>');
            moreEl.on('hover:focus', function () {
                Lampa.Controller.collectionFocus(last || false, scroll.render());
                var next = Lampa.Arrays.clone(object);
                delete next.activity;
                next.page = currentPage + 1;
                Lampa.Activity.push(next);
            });
            body.append(moreEl);
        };

        this.back = function () {
            last = items[0].render()[0];
            var backEl = $('<div class="selector" style="width: 100%; height: 5px"></div>');
            backEl.on('hover:focus', function () {
                if (currentPage > 1) Lampa.Activity.backward();
                else Lampa.Controller.toggle('head');
            });
            body.prepend(backEl);
        };

        this.start = function () {
            if (destroyed || Lampa.Activity.active().activity !== this.activity) return;
            Lampa.Controller.add('content', {
                link: this,
                toggle: function () {
                    Lampa.Controller.collectionSet(scroll.render());
                    Lampa.Controller.collectionFocus(last || false, scroll.render());
                },
                left: function () {
                    if (Navigator.canmove('left')) Navigator.move('left');
                    else Lampa.Controller.toggle('menu');
                },
                right: function () {
                    Navigator.move('right');
                },
                up: function () {
                    if (Navigator.canmove('up')) Navigator.move('up');
                    else Lampa.Controller.toggle('head');
                },
                down: function () {
                    if (Navigator.canmove('down')) Navigator.move('down');
                },
                back: function () {
                    Lampa.Activity.backward();
                }
            });
            Lampa.Controller.toggle('content');
        };

        this.pause = function () {
            cancelPrefetch();
        };

        this.stop = function () {
            cancelPrefetch();
        };

        this.render = function () {
            return html;
        };

        this.destroy = function () {
            destroyed = true;
            cancelPrefetch();
            net.clear();
            Lampa.Arrays.destroy(items);
            scroll.destroy();
            html.remove();
            body.remove();
            items = [];
            rawItems = [];
            seenIds = {};
        };
    }

    Lampa.Lang.add({
        ft_menu_title: { ru: 'Трейлеры', uk: 'Трейлери', en: 'Trailers', be: 'Трэйлеры', pl: 'Zwiastuny', de: 'Trailer', zh: '预告片' },
        ft_settings_title: { ru: 'Трейлеры Free', uk: 'Трейлери Free', en: 'Trailers Free', be: 'Трэйлеры Free', pl: 'Zwiastuny Free', de: 'Trailer Free', zh: '免费预告片' },
        ft_trending: { ru: 'В тренде', uk: 'У тренді', en: 'Trending', be: 'У трэндзе', pl: 'Na czasie', de: 'Im Trend', zh: '趋势' },
        ft_anticipated: { ru: 'Скоро в кино', uk: 'Скоро в кіно', en: 'Upcoming', be: 'Хутка ў кіно', pl: 'Wkrótce w kinach', de: 'Demnächst', zh: '即将上映' },
        ft_future: { ru: 'Главные анонсы', uk: 'Головні анонси', en: 'Big Announcements', be: 'Галоўныя анонсы', pl: 'Wielkie zapowiedzi', de: 'Große Ankündigungen', zh: '重磅预告' },
        ft_added: { ru: 'Сейчас в прокате', uk: 'Зараз у прокаті', en: 'Now Playing', be: 'Зараз у пракаце', pl: 'Teraz w kinach', de: 'Aktuell im Kino', zh: '正在热映' },
        ft_tv_new: { ru: 'Новые сериалы', uk: 'Нові серіали', en: 'New TV Shows', be: 'Новыя серыялы', pl: 'Nowe seriale', de: 'Neue Serien', zh: '新剧集' },
        ft_tv_popular: { ru: 'Популярные сериалы', uk: 'Популярні серіали', en: 'Popular TV Shows', be: 'Папулярныя серыялы', pl: 'Popularne seriale', de: 'Beliebte Serien', zh: '热门剧集' },
        ft_popular: { ru: 'Популярные фильмы', uk: 'Популярні фільми', en: 'Popular Movies', be: 'Папулярныя фільмы', pl: 'Popularne filmy', de: 'Beliebte Filme', zh: '热门电影' },
        ft_anime: { ru: 'Аниме', uk: 'Аніме', en: 'Anime', be: 'Анімэ', pl: 'Anime', de: 'Anime', zh: '动漫' },
        ft_kinocheck_trending: { ru: 'KinoCheck: В тренде', uk: 'KinoCheck: У тренді', en: 'KinoCheck: Trending', be: 'KinoCheck: У трэндзе', pl: 'KinoCheck: Na czasie', de: 'KinoCheck: Trend', zh: 'KinoCheck: 热门' },
        ft_kinocheck_latest: { ru: 'KinoCheck: Свежие', uk: 'KinoCheck: Свіжі', en: 'KinoCheck: Latest', be: 'KinoCheck: Новыя', pl: 'KinoCheck: Najnowsze', de: 'KinoCheck: Neu', zh: 'KinoCheck: 最新' },
        ft_no_trailers: { ru: 'Трейлер не найден', uk: 'Трейлер не знайдено', en: 'No trailers found', be: 'Трэйлер не знойдзены', pl: 'Brak zwiastuna', de: 'Kein Trailer gefunden', zh: '未找到预告片' },
        ft_other_langs: { ru: 'На других языках', uk: 'Іншими мовами', en: 'Other languages', be: 'На іншых мовах', pl: 'Inne języki', de: 'Andere Sprachen', zh: '其他语言' },
        ft_view: { ru: 'Подробнее', uk: 'Докладніше', en: 'Details', be: 'Падрабязней', pl: 'Szczegóły', de: 'Details', zh: '详情' },
        ft_play: { ru: 'Смотреть трейлер', uk: 'Дивитися трейлер', en: 'Play trailer', be: 'Глядзець трэйлер', pl: 'Oglądaj zwiastun', de: 'Trailer abspielen', zh: '播放预告片' },
        ft_marathon: { ru: '▶ Марафон', uk: '▶ Марафон', en: '▶ Marathon', be: '▶ Марафон', pl: '▶ Maraton', de: '▶ Marathon', zh: '▶ 连播' },
        ft_marathon_from: { ru: '▶ Марафон с этой карточки', uk: '▶ Марафон з цієї картки', en: '▶ Marathon from here', be: '▶ Марафон з гэтай карткі', pl: '▶ Maraton stąd', de: '▶ Marathon ab hier', zh: '▶ 从此连播' },
        ft_random: { ru: 'Случайный', uk: 'Випадковий', en: 'Random', be: 'Выпадковы', pl: 'Losowy', de: 'Zufällig', zh: '随机' },
        ft_genres: { ru: 'Жанры', uk: 'Жанри', en: 'Genres', be: 'Жанры', pl: 'Gatunki', de: 'Genres', zh: '类型' },
        ft_g_action: { ru: 'Боевик', uk: 'Бойовик', en: 'Action', be: 'Баявік', pl: 'Akcja', de: 'Action', zh: '动作' },
        ft_g_scifi: { ru: 'Фантастика', uk: 'Фантастика', en: 'Sci-Fi', be: 'Фантастыка', pl: 'Sci-Fi', de: 'Sci-Fi', zh: '科幻' },
        ft_g_horror: { ru: 'Ужасы', uk: 'Жахи', en: 'Horror', be: 'Жахі', pl: 'Horror', de: 'Horror', zh: '恐怖' },
        ft_g_comedy: { ru: 'Комедия', uk: 'Комедія', en: 'Comedy', be: 'Камедыя', pl: 'Komedia', de: 'Komödie', zh: '喜剧' },
        ft_g_thriller: { ru: 'Триллер', uk: 'Трилер', en: 'Thriller', be: 'Трылер', pl: 'Thriller', de: 'Thriller', zh: '惊悚' },
        ft_g_drama: { ru: 'Драма', uk: 'Драма', en: 'Drama', be: 'Драма', pl: 'Dramat', de: 'Drama', zh: '剧情' },
        ft_g_fantasy: { ru: 'Фэнтези', uk: 'Фентезі', en: 'Fantasy', be: 'Фэнтэзі', pl: 'Fantasy', de: 'Fantasy', zh: '奇幻' },
        ft_g_animation: { ru: 'Мультфильмы', uk: 'Мультфільми', en: 'Animation', be: 'Мультфільмы', pl: 'Animacja', de: 'Animation', zh: '动画' },
        ft_g_crime: { ru: 'Криминал', uk: 'Кримінал', en: 'Crime', be: 'Крымінал', pl: 'Kryminał', de: 'Krimi', zh: '犯罪' },
        ft_g_adventure: { ru: 'Приключения', uk: 'Пригоди', en: 'Adventure', be: 'Прыгоды', pl: 'Przygodowy', de: 'Abenteuer', zh: '冒险' },
        ft_tab_all: { ru: 'Все', uk: 'Усі', en: 'All', be: 'Усе', pl: 'Wszystko', de: 'Alle', zh: '全部' },
        ft_tab_movie: { ru: 'Фильмы', uk: 'Фільми', en: 'Movies', be: 'Фільмы', pl: 'Filmy', de: 'Filme', zh: '电影' },
        ft_tab_tv: { ru: 'Сериалы', uk: 'Серіали', en: 'TV', be: 'Серыялы', pl: 'Seriale', de: 'Serien', zh: '剧集' },
        ft_tab_anime: { ru: 'Аниме', uk: 'Аніме', en: 'Anime', be: 'Анімэ', pl: 'Anime', de: 'Anime', zh: '动漫' },
        ft_tab_kinocheck: { ru: 'KinoCheck', uk: 'KinoCheck', en: 'KinoCheck', be: 'KinoCheck', pl: 'KinoCheck', de: 'KinoCheck', zh: 'KinoCheck' },
        ft_lang_short: { ru: 'Язык', uk: 'Мова', en: 'Lang', be: 'Мова', pl: 'Język', de: 'Sprache', zh: '语言' },
        ft_refresh: { ru: 'Обновить', uk: 'Оновити', en: 'Refresh', be: 'Абнавіць', pl: 'Odśwież', de: 'Aktualisieren', zh: '刷新' },
        ft_full_btn: { ru: 'Трейлеры+', uk: 'Трейлери+', en: 'Trailers+', be: 'Трэйлеры+', pl: 'Zwiastuny+', de: 'Trailer+', zh: '预告片+' },
        ft_opt_auto: { ru: 'Авто', uk: 'Авто', en: 'Auto', be: 'Аўта', pl: 'Auto', de: 'Auto', zh: '自动' },
        ft_set_lang: { ru: 'Язык трейлеров', uk: 'Мова трейлерів', en: 'Trailer language', be: 'Мова трэйлераў', pl: 'Język zwiastunów', de: 'Trailer-Sprache', zh: '预告片语言' },
        ft_set_lang_mode: { ru: 'Приоритет подбора', uk: 'Пріоритет підбору', en: 'Selection priority', be: 'Прыярытэт падбору', pl: 'Priorytet wyboru', de: 'Auswahlpriorität', zh: '匹配优先级' },
        ft_mode_lang_first: { ru: 'Язык важнее типа', uk: 'Мова важливіша за тип', en: 'Language first', be: 'Мова важней за тып', pl: 'Najpierw język', de: 'Sprache zuerst', zh: '语言优先' },
        ft_mode_type_first: { ru: 'Тип (Trailer) важнее языка', uk: 'Тип (Trailer) важливіший', en: 'Trailer type first', be: 'Тып важней за мову', pl: 'Najpierw typ', de: 'Typ zuerst', zh: '类型优先' },
        ft_mode_strict: { ru: 'Только выбранный язык', uk: 'Тільки вибрана мова', en: 'Selected language only', be: 'Толькі выбраная мова', pl: 'Tylko wybrany język', de: 'Nur gewählte Sprache', zh: '仅所选语言' },
        ft_set_region: { ru: 'Регион проката', uk: 'Регіон прокату', en: 'Release region', be: 'Рэгіён пракату', pl: 'Region premier', de: 'Kinoregion', zh: '发行地区' },
        ft_opt_global: { ru: 'Весь мир', uk: 'Весь світ', en: 'Global', be: 'Увесь свет', pl: 'Globalny', de: 'Weltweit', zh: '全球' },
        ft_set_player: { ru: 'Способ запуска', uk: 'Спосіб запуску', en: 'Playback mode', be: 'Спосаб запуску', pl: 'Tryb odtwarzania', de: 'Wiedergabemodus', zh: '播放方式' },
        ft_player_auto: { ru: 'Плеер Lampa (с плейлистом)', uk: 'Плеєр Lampa (з плейлистом)', en: 'Lampa Player (playlist)', be: 'Плэер Lampa', pl: 'Odtwarzacz Lampa', de: 'Lampa Player', zh: 'Lampa 播放器' },
        ft_player_yt: { ru: 'YouTube напрямую', uk: 'YouTube напряму', en: 'YouTube direct', be: 'YouTube напрамую', pl: 'Bezpośrednio YouTube', de: 'Direkt YouTube', zh: '直接 YouTube' },
        ft_set_prefetch: { ru: 'Предзагрузка и бейдж языка', uk: 'Передзавантаження та бейдж мови', en: 'Focus prefetch & lang badge', be: 'Перадзагрузка і бэйдж мовы', pl: 'Wstępne ładowanie', de: 'Vorladen & Sprach-Badge', zh: '预加载与语言标签' },
        ft_set_dedup: { ru: 'Убирать дубли между полками', uk: 'Прибирати дублі між полицями', en: 'Deduplicate across shelves', be: 'Прыбіраць дублі', pl: 'Usuń duplikaty', de: 'Duplikate entfernen', zh: '去重重复项' },
        ft_set_hide_watched: { ru: 'Скрывать просмотренные', uk: 'Приховувати переглянуті', en: 'Hide watched trailers', be: 'Хаваць прагледжаныя', pl: 'Ukryj obejrzane', de: 'Gesehene ausblenden', zh: '隐藏已观看' },
        ft_set_full_btn: { ru: 'Кнопка в карточке фильма', uk: 'Кнопка в картці фільму', en: 'Button on movie page', be: 'Кнопка ў картцы фільма', pl: 'Przycisk na karcie filmu', de: 'Button auf Filmseite', zh: '影片详情页按钮' },
        ft_set_hide_dup: { ru: 'Скрыть дубликат в меню', uk: 'Сховати дублікат у меню', en: 'Hide duplicate menu item', be: 'Схаваць дублікат у меню', pl: 'Ukryj duplikat w menu', de: 'Duplikat im Menü ausblenden', zh: '隐藏重复菜单项' },
        ft_set_localize_kc: { ru: 'Переводить названия KinoCheck', uk: 'Перекладати назви KinoCheck', en: 'Localize KinoCheck titles', be: 'Перакладаць назвы KinoCheck', pl: 'Tłumacz tytuły KinoCheck', de: 'KinoCheck-Titel übersetzen', zh: '翻译 KinoCheck 标题' },
        ft_set_show_future: { ru: 'Полка «Главные анонсы»', uk: 'Полиця «Головні анонси»', en: 'Big Announcements shelf', be: 'Паліца «Галоўныя анонсы»', pl: 'Półka zapowiedzi', de: 'Ankündigungen-Zeile', zh: '重磅预告栏目' },
        ft_set_show_tv: { ru: 'Полки сериалов', uk: 'Полиці серіалів', en: 'TV Show shelves', be: 'Паліцы серыялаў', pl: 'Półki seriali', de: 'Serien-Zeilen', zh: '剧集栏目' },
        ft_set_show_anime: { ru: 'Полка аниме', uk: 'Полиця аніме', en: 'Anime shelf', be: 'Паліца анімэ', pl: 'Półka anime', de: 'Anime-Zeile', zh: '动漫栏目' },
        ft_set_show_kc: { ru: 'Полки KinoCheck', uk: 'Полиці KinoCheck', en: 'KinoCheck shelves', be: 'Паліцы KinoCheck', pl: 'Półki KinoCheck', de: 'KinoCheck-Zeilen', zh: 'KinoCheck 栏目' },
        ft_set_clear_cache: { ru: 'Очистить кэш и историю', uk: 'Очистити кеш та історію', en: 'Clear cache & history', be: 'Ачысціць кэш і гісторыю', pl: 'Wyczyść pamięć', de: 'Cache leeren', zh: '清除缓存' },
        ft_cache_cleared: { ru: 'Кэш трейлеров очищен', uk: 'Кеш трейлерів очищено', en: 'Trailers cache cleared', be: 'Кэш ачышчаны', pl: 'Pamięć wyczyszczona', de: 'Cache geleert', zh: '缓存已清除' }
    });

    function getMenuTitle() {
        var core = Lampa.Lang.translate('title_trailers');
        if (core && core !== 'title_trailers') return core;
        return Lampa.Lang.translate('ft_menu_title');
    }

    function syncDuplicateMenuVisibility() {
        var hide = isHideCubMenuEnabled();
        var title = getMenuTitle();
        var items = $('.menu .menu__item');
        if (!items || !items.each) return;
        items.each(function () {
            var el = $(this);
            if (el.hasClass('menu__item--free-trailers')) return;
            var txt = el.find('.menu__text').text();
            if (txt && String(txt).trim() === String(title).trim()) {
                if (hide) el.addClass('ft-hidden-dup');
                else el.removeClass('ft-hidden-dup');
            }
        });
    }

    function registerSettings() {
        if (!Lampa.SettingsApi || !Lampa.SettingsApi.addComponent || !Lampa.SettingsApi.addParam) return;

        var iconSvg = '<svg height="36" viewBox="0 0 80 70" fill="none" xmlns="http://www.w3.org/2000/svg">' +
            '<path fill-rule="evenodd" clip-rule="evenodd" d="M71.2555 2.08955C74.6975 3.2397 77.4083 6.62804 78.3283 10.9306C80 18.7291 80 35 80 35C80 35 80 51.2709 78.3283 59.0694C77.4083 63.372 74.6975 66.7603 71.2555 67.9104C65.0167 70 40 70 40 70C40 70 14.9833 70 8.74453 67.9104C5.3025 66.7603 2.59172 63.372 1.67172 59.0694C0 51.2709 0 35 0 35C0 35 0 18.7291 1.67172 10.9306C2.59172 6.62804 5.3025 3.2395 8.74453 2.08955C14.9833 0 40 0 40 0C40 0 65.0167 0 71.2555 2.08955ZM55.5909 35.0004L29.9773 49.5714V20.4286L55.5909 35.0004Z" fill="currentColor"/>' +
            '</svg>';

        Lampa.SettingsApi.addComponent({
            component: 'trailers_free',
            name: Lampa.Lang.translate('ft_settings_title'),
            icon: iconSvg
        });

        Lampa.SettingsApi.addParam({
            component: 'trailers_free',
            param: {
                name: 'ft_trailer_lang',
                type: 'select',
                values: {
                    auto: Lampa.Lang.translate('ft_opt_auto'),
                    uk: 'Українська (uk)',
                    ru: 'Русский (ru)',
                    en: 'English (en)',
                    de: 'Deutsch (de)',
                    pl: 'Polski (pl)',
                    be: 'Беларуская (be)'
                },
                default: 'auto'
            },
            field: { name: Lampa.Lang.translate('ft_set_lang') }
        });

        Lampa.SettingsApi.addParam({
            component: 'trailers_free',
            param: {
                name: 'ft_lang_mode',
                type: 'select',
                values: {
                    lang_first: Lampa.Lang.translate('ft_mode_lang_first'),
                    type_first: Lampa.Lang.translate('ft_mode_type_first'),
                    strict: Lampa.Lang.translate('ft_mode_strict')
                },
                default: 'lang_first'
            },
            field: { name: Lampa.Lang.translate('ft_set_lang_mode') }
        });

        Lampa.SettingsApi.addParam({
            component: 'trailers_free',
            param: {
                name: 'ft_region',
                type: 'select',
                values: {
                    auto: Lampa.Lang.translate('ft_opt_auto'),
                    UA: 'Ukraine (UA)',
                    US: 'USA (US)',
                    GB: 'UK (GB)',
                    DE: 'Germany (DE)',
                    PL: 'Poland (PL)',
                    RU: 'RU',
                    global: Lampa.Lang.translate('ft_opt_global')
                },
                default: 'auto'
            },
            field: { name: Lampa.Lang.translate('ft_set_region') }
        });

        Lampa.SettingsApi.addParam({
            component: 'trailers_free',
            param: {
                name: 'ft_player_mode',
                type: 'select',
                values: {
                    auto: Lampa.Lang.translate('ft_player_auto'),
                    youtube: Lampa.Lang.translate('ft_player_yt')
                },
                default: 'auto'
            },
            field: { name: Lampa.Lang.translate('ft_set_player') }
        });

        var toggles = [
            { name: 'ft_prefetch', label: 'ft_set_prefetch', def: true },
            { name: 'ft_dedup_shelves', label: 'ft_set_dedup', def: true },
            { name: 'ft_hide_watched', label: 'ft_set_hide_watched', def: false },
            { name: 'ft_full_button', label: 'ft_set_full_btn', def: true },
            { name: 'ft_hide_cub_menu', label: 'ft_set_hide_dup', def: true },
            { name: 'ft_localize_kc', label: 'ft_set_localize_kc', def: true },
            { name: 'ft_show_future', label: 'ft_set_show_future', def: true },
            { name: 'ft_show_tv', label: 'ft_set_show_tv', def: true },
            { name: 'ft_show_anime', label: 'ft_set_show_anime', def: true },
            { name: 'ft_show_kinocheck', label: 'ft_set_show_kc', def: true }
        ];

        for (var i = 0; i < toggles.length; i++) {
            Lampa.SettingsApi.addParam({
                component: 'trailers_free',
                param: {
                    name: toggles[i].name,
                    type: 'trigger',
                    default: toggles[i].def
                },
                field: { name: Lampa.Lang.translate(toggles[i].label) }
            });
        }

        Lampa.SettingsApi.addParam({
            component: 'trailers_free',
            param: {
                name: 'ft_clear_cache',
                type: 'button'
            },
            field: { name: Lampa.Lang.translate('ft_set_clear_cache') },
            onChange: function () {
                var stats = getCacheStats();
                clearAllCaches(true);
                if (Lampa.Noty && Lampa.Noty.show) {
                    Lampa.Noty.show(
                        Lampa.Lang.translate('ft_cache_cleared') +
                        ' (' + stats.videos + '/' + stats.watched + ')'
                    );
                }
            }
        });
    }

    function bindFullPageIntegration() {
        if (!Lampa.Listener || !Lampa.Listener.follow) return;
        Lampa.Listener.follow('full', function (e) {
            if (e.type !== 'complite' || !isFullButtonEnabled()) return;
            var rawCard = e.data && e.data.movie ? e.data.movie : null;
            if (!rawCard || !rawCard.id) return;

            var card = {
                id: rawCard.id,
                title: rawCard.title,
                name: rawCard.name,
                media_type: (e.object && e.object.method === 'tv') ? 'tv' : (rawCard.media_type || (rawCard.first_air_date ? 'tv' : 'movie'))
            };

            var render = e.object && e.object.activity && e.object.activity.render ? e.object.activity.render() : null;
            if (!render) return;
            var container = render.find('.full-start-new__buttons');
            if (!container || !container.length) container = render.find('.full-start__buttons');
            if (!container || !container.length) return;
            if (container.find('.button--ft-trailers').length) return;

            var btn = $('<div class="full-start__button selector button--ft-trailers">' +
                '<svg height="24" viewBox="0 0 80 70" fill="none" xmlns="http://www.w3.org/2000/svg">' +
                    '<path fill-rule="evenodd" clip-rule="evenodd" d="M71.2555 2.08955C74.6975 3.2397 77.4083 6.62804 78.3283 10.9306C80 18.7291 80 35 80 35C80 35 80 51.2709 78.3283 59.0694C77.4083 63.372 74.6975 66.7603 71.2555 67.9104C65.0167 70 40 70 40 70C40 70 14.9833 70 8.74453 67.9104C5.3025 66.7603 2.59172 63.372 1.67172 59.0694C0 51.2709 0 35 0 35C0 35 0 18.7291 1.67172 10.9306C2.59172 6.62804 5.3025 3.2395 8.74453 2.08955C14.9833 0 40 0 40 0C40 0 65.0167 0 71.2555 2.08955ZM55.5909 35.0004L29.9773 49.5714V20.4286L55.5909 35.0004Z" fill="currentColor"/>' +
                '</svg>' +
                '<span>' + Lampa.Lang.translate('ft_full_btn') + '</span>' +
            '</div>');

            var busy = false;
            function openVideosList(all) {
                if (!all.length) {
                    Lampa.Noty.show(Lampa.Lang.translate('ft_no_trailers'));
                    return;
                }
                var best = Api.pickBestVideo(all);
                if (all.length === 1 && best) {
                    playVideoList(best.key, card.title || card.name, all);
                    return;
                }
                var items = [];
                var sorted = Api.sortVideosForPlaylist(all, best);
                for (var i = 0; i < sorted.length; i++) {
                    items.push({
                        title: formatVideoTitle(sorted[i], card.title || card.name),
                        id: sorted[i].key,
                        video: sorted[i]
                    });
                }
                Lampa.Select.show({
                    title: Lampa.Lang.translate('ft_full_btn'),
                    items: items,
                    onSelect: function (item) {
                        Lampa.Controller.toggle('full_start');
                        var ordered = Api.sortVideosForPlaylist(all, item.video || { key: item.id });
                        playVideoList(item.id, item.title, ordered);
                    },
                    onBack: function () {
                        Lampa.Controller.toggle('full_start');
                    }
                });
            }

            btn.on('hover:enter', function () {
                if (busy) return;
                var cached = getCachedVideos(card);
                if (cached !== null) {
                    openVideosList(cached);
                    return;
                }
                busy = true;
                var req = new Lampa.Reguest();
                Lampa.Loading.start(function () {
                    busy = false;
                    req.clear();
                    Lampa.Loading.stop();
                });
                Api.videos(req, card, function (res) {
                    busy = false;
                    Lampa.Loading.stop();
                    openVideosList(res.results || []);
                }, function () {
                    busy = false;
                    Lampa.Loading.stop();
                    Lampa.Noty.show(Lampa.Lang.translate('ft_no_trailers'));
                }, false);
            });

            var nativeTrailer = container.find('.view--trailer');
            if (nativeTrailer && nativeTrailer.length && nativeTrailer.after) {
                nativeTrailer.after(btn);
            } else {
                container.append(btn);
            }
        });
    }

    function bindStorageListener() {
        if (!Lampa.Storage || !Lampa.Storage.listener || !Lampa.Storage.listener.follow) return;
        Lampa.Storage.listener.follow('change', function (e) {
            if (!e || !e.name) return;
            if (e.name === 'language' || e.name === 'tmdb_lang' || e.name.indexOf('ft_') === 0) {
                if (e.name !== 'ft_watched_ids') {
                    clearAllCaches(false);
                }
                if (e.name === 'ft_hide_cub_menu') {
                    syncDuplicateMenuVisibility();
                }
            }
        });
    }

    function startPlugin() {
        window.plugin_trailers_free_ready = true;

        if (Lampa.Manifest && Object.prototype.toString.call(Lampa.Manifest.plugins) === '[object Array]') {
            Lampa.Manifest.plugins.push({
                type: 'video',
                version: PLUGIN_VERSION,
                name: 'Trailers Free',
                description: 'Standalone TMDB + KinoCheck trailers plugin without CUB',
                component: 'trailers_free_main'
            });
        }

        Lampa.Component.add('trailers_free_main', MainComponent);
        Lampa.Component.add('trailers_free_full', FullComponent);

        Lampa.Template.add('free_trailer_card', '' +
            '<div class="card selector card--free-trailer layer--render layer--visible">' +
                '<div class="card__view">' +
                    '<img src="./img/img_load.svg" class="card__img">' +
                    '<div class="ft-badges-top">' +
                        '<span class="ft-badge ft-badge-type"></span>' +
                        '<span class="ft-badge ft-badge-rate"></span>' +
                    '</div>' +
                    '<div class="ft-badges-bottom">' +
                        '<span class="ft-badge ft-badge-lang"></span>' +
                        '<span class="ft-badge ft-badge-watched">&#10003;</span>' +
                        '<span class="ft-card-info">&#8942;</span>' +
                    '</div>' +
                    '<div class="card__promo">' +
                        '<div class="card__promo-text">' +
                            '<div class="card__title"></div>' +
                        '</div>' +
                        '<div class="card__details"></div>' +
                    '</div>' +
                '</div>' +
                '<div class="card__play">' +
                    '<img src="./img/icons/player/play.svg">' +
                '</div>' +
            '</div>'
        );

        Lampa.Template.add('free_trailer_style', '' +
            '<style>' +
                '.ft-hidden-dup{display:none!important;}' +
                '.ft-filter-bar{display:-webkit-box;display:-webkit-flex;display:flex;-webkit-flex-wrap:wrap;flex-wrap:wrap;padding:0.4em 1.5em 0.9em 1.5em;}' +
                '.ft-filter-btn{background:#262626;color:#d6d6d6;padding:0.45em 0.95em;margin:0 0.45em 0.45em 0;border-radius:0.4em;font-size:0.92em;cursor:pointer;}' +
                '.ft-filter-btn--active{background:#e50914;color:#ffffff;}' +
                '.ft-filter-btn--accent{background:#22543d;color:#ffffff;}' +
                '.ft-filter-btn--meta{background:#1c2530;color:#b8d4f0;}' +
                '.ft-filter-btn.focus,.ft-filter-btn.hover{background:#ffffff;color:#000000;}' +
                '.card.card--free-trailer,.card-more.more--free-trailers{width:25.7em;}' +
                '.card.card--free-trailer .card__view{padding-bottom:56%;margin-bottom:0;position:relative;}' +
                '.card.card--free-trailer .card__details{margin-top:0.8em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
                '.card.card--free-trailer .card__play{position:absolute;top:1.4em;left:1.5em;background:#000000;opacity:0.75;width:2.2em;height:2.2em;border-radius:100%;text-align:center;padding-top:0.6em;}' +
                '.card.card--free-trailer.focus .card__play{background:#e50914;opacity:1;}' +
                '.card.card--free-trailer .card__play img{width:0.9em;height:1em;}' +
                '.ft-badges-top{position:absolute;top:0.6em;right:0.6em;display:-webkit-box;display:-webkit-flex;display:flex;z-index:2;}' +
                '.ft-badges-bottom{position:absolute;bottom:0.6em;right:0.6em;display:-webkit-box;display:-webkit-flex;display:flex;-webkit-align-items:center;align-items:center;z-index:2;}' +
                '.ft-badge{background:#141414;color:#ffffff;font-size:0.75em;font-weight:700;padding:0.18em 0.45em;border-radius:0.25em;margin-left:0.35em;line-height:1.2;}' +
                '.ft-badge-type{background:#1e4d8c;}' +
                '.ft-badge-rate{background:#1b1b1b;color:#f5c518;}' +
                '.ft-badge-lang:empty{display:none;}' +
                '.ft-badge-lang--ok{background:#1f6f3d;color:#ffffff;}' +
                '.ft-badge-lang--alt{background:#6e5614;color:#ffffff;}' +
                '.ft-badge-lang--none{background:#3a3a3a;color:#999999;}' +
                '.ft-badge-watched{display:none;background:#2e7d32;color:#ffffff;}' +
                '.ft-badge-watched--on{display:inline-block;}' +
                '.ft-card-info{display:none;background:#1a1a1a;color:#ffffff;font-size:0.9em;padding:0.15em 0.45em;border-radius:0.25em;margin-left:0.35em;cursor:pointer;}' +
                '@media (hover:none) and (pointer:coarse){.ft-card-info{display:inline-block;}}' +
                '.card-more.more--free-trailers .card-more__box{padding-bottom:56%;}' +
                '.category-full--free-trailers .card{margin-bottom:1.5em;width:33.3%;}' +
                '@media screen and (max-width:767px){.category-full--free-trailers .card{width:50%;}}' +
                '@media screen and (max-width:400px){.category-full--free-trailers .card{width:100%;}}' +
            '</style>'
        );

        registerSettings();
        bindFullPageIntegration();
        bindStorageListener();

        function add() {
            if ($('.menu .menu__item--free-trailers').length) return;
            var title = getMenuTitle();
            var button = $('<li class="menu__item menu__item--free-trailers selector">' +
                '<div class="menu__ico">' +
                    '<svg height="70" viewBox="0 0 80 70" fill="none" xmlns="http://www.w3.org/2000/svg">' +
                        '<path fill-rule="evenodd" clip-rule="evenodd" d="M71.2555 2.08955C74.6975 3.2397 77.4083 6.62804 78.3283 10.9306C80 18.7291 80 35 80 35C80 35 80 51.2709 78.3283 59.0694C77.4083 63.372 74.6975 66.7603 71.2555 67.9104C65.0167 70 40 70 40 70C40 70 14.9833 70 8.74453 67.9104C5.3025 66.7603 2.59172 63.372 1.67172 59.0694C0 51.2709 0 35 0 35C0 35 0 18.7291 1.67172 10.9306C2.59172 6.62804 5.3025 3.2395 8.74453 2.08955C14.9833 0 40 0 40 0C40 0 65.0167 0 71.2555 2.08955ZM55.5909 35.0004L29.9773 49.5714V20.4286L55.5909 35.0004Z" fill="currentColor"/>' +
                    '</svg>' +
                '</div>' +
                '<div class="menu__text">' + title + '</div>' +
            '</li>');

            button.on('hover:enter', function () {
                Lampa.Activity.push({
                    url: '',
                    title: getMenuTitle(),
                    component: 'trailers_free_main',
                    tab: 'all',
                    page: 1
                });
            });

            $('.menu .menu__list').eq(0).append(button);
            $('body').append(Lampa.Template.get('free_trailer_style', {}, true));
            syncDuplicateMenuVisibility();
            setTimeout(syncDuplicateMenuVisibility, 1500);
            setTimeout(syncDuplicateMenuVisibility, 4000);
        }

        if (window.appready) {
            add();
        } else {
            Lampa.Listener.follow('app', function (e) {
                if (e.type === 'ready') add();
            });
        }
    }

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = { Api: Api, startPlugin: startPlugin };
    }

    if (!window.plugin_trailers_free_ready) startPlugin();
})();
