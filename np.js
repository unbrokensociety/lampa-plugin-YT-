/**
 * Lampa Plugin: Cub Premium Unlock v3.1 (stealth, verified)
 * — клиентская имитация премиума CUB без модификации исходящих запросов,
 * — точечные патчи: профили (3→8), real-time синк настроек, премиум-UI,
 * — закладки/просмотры/тайм-коды синхронизируются бесплатно сами,
 *    плагин гарантирует, что клиент их не блокирует по премиум-гейту.
 */
(function () {
    'use strict';

    if (window.__CUB_PREMIUM_UNLOCK__) return;
    window.__CUB_PREMIUM_UNLOCK__ = true;

    var API_HOSTS = ['apib.lampa.stream', 'cub.red', 'lampa.stream', 'api.lampa.stream', 'cub.best'];
    var PATCH_HINTS = ['account', 'premium', 'user', 'sync', 'profile', 'me', 'device'];
    var PREMIUM_DAYS = 3650;
    var MAINTENANCE_MS = 45000;

    // ---------- Утилиты ----------

    function premiumEndDate() {
        var d = new Date();
        d.setDate(d.getDate() + PREMIUM_DAYS);
        function p(n) { return n < 10 ? '0' + n : '' + n; }
        return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) +
               ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
    }

    function fakeToken() {
        return 'fp_' + Math.random().toString(36).substring(2, 15) +
               Math.random().toString(36).substring(2, 15);
    }

    function isApiUrl(url) {
        if (!url) return false;
        var u = String(url);
        for (var i = 0; i < API_HOSTS.length; i++) {
            if (u.indexOf(API_HOSTS[i]) !== -1) return true;
        }
        return false;
    }

    function isPatchableUrl(url) {
        if (!isApiUrl(url)) return false;
        var u = String(url).toLowerCase();
        for (var i = 0; i < PATCH_HINTS.length; i++) {
            if (u.indexOf(PATCH_HINTS[i]) !== -1) return true;
        }
        try {
            var path = u.replace(/^https?:\/\/[^/]+/, '').split('?')[0];
            if (path === '/' || path === '' || /^\/api\/v\d+\/?$/.test(path)) return true;
        } catch (e) {}
        return false;
    }

    function disguise(fn, nativeName) {
        try {
            var fakeSource = 'function ' + nativeName + '() { [native code] }';
            Object.defineProperty(fn, 'toString', {
                value: function () { return fakeSource; },
                writable: true, configurable: true
            });
        } catch (e) {}
        return fn;
    }

    // ---------- Единый патч JSON ----------

    function patchPremiumObject(obj) {
        if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return obj;

        obj.premium        = true;
        obj.premium_status = true;
        obj.is_premium     = true;
        if (!obj.premium_end)  obj.premium_end  = premiumEndDate();
        if (!obj.premium_days) obj.premium_days = PREMIUM_DAYS;

        // Лимит профилей: бесплатный аккаунт = 3, премиум = 8.
        // Сервер отдаёт поле лимита — на клиенте поднимаем до 8.
        // На сервер не уходит, следа нет.
        if ('profiles_limit' in obj || 'profile_limit' in obj || 'max_profiles' in obj) {
            if ('profiles_limit' in obj) obj.profiles_limit = 8;
            if ('profile_limit'  in obj) obj.profile_limit  = 8;
            if ('max_profiles'   in obj) obj.max_profiles   = 8;
        }
        if ('profiles' in obj && Array.isArray(obj.profiles)) {
            // существующим профилям ничего не ломаем
        }

        // real-time синк настроек: серверный флаг
        if ('realtime_sync' in obj || 'sync_realtime' in obj || 'live_sync' in obj) {
            obj.realtime_sync = true;
            obj.sync_realtime = true;
            obj.live_sync     = true;
        }

        if ('subscription' in obj) {
            obj.subscription = (obj.subscription && typeof obj.subscription === 'object')
                ? obj.subscription : { status: 'active', premium: true };
        }

        var nested = ['result', 'account', 'user', 'data', 'profile'];
        for (var i = 0; i < nested.length; i++) {
            var n = obj[nested[i]];
            if (n && typeof n === 'object' && !Array.isArray(n)) {
                n.premium        = true;
                n.premium_status = true;
                n.is_premium     = true;
                if (!n.premium_end) n.premium_end = premiumEndDate();
                if ('profiles_limit' in n) n.profiles_limit = 8;
                if ('profile_limit'  in n) n.profile_limit  = 8;
                if ('max_profiles'   in n) n.max_profiles   = 8;
            }
        }
        return obj;
    }

    function patchJsonString(str) {
        if (typeof str !== 'string' || !/^\s*[\{\[]/.test(str)) return str;
        try {
            var data = JSON.parse(str);
            if (Array.isArray(data)) {
                for (var i = 0; i < data.length; i++) patchPremiumObject(data[i]);
                return JSON.stringify(data);
            }
            return JSON.stringify(patchPremiumObject(data));
        } catch (e) { return str; }
    }

    // ---------- СЛОЙ 1: XHR ----------

    function patchXHR() {
        var origOpen = XMLHttpRequest.prototype.open;
        var origSend = XMLHttpRequest.prototype.send;

        function wrapHandler(xhr, name, ourHandler) {
            var internalName = '_cub_' + name;
            if (Object.getOwnPropertyDescriptor(xhr, name)) return;
            Object.defineProperty(xhr, name, {
                get: function () { return this[internalName]; },
                set: function (fn) {
                    this[internalName] = fn ? function () {
                        try { ourHandler.call(xhr); } catch (e) {}
                        return fn.apply(xhr, arguments);
                    } : fn;
                },
                configurable: true
            });
        }

        function makeDoPatch(xhr) {
            var patched = false;
            return function () {
                if (patched) return;
                if (!isPatchableUrl(xhr._cub_url)) return;
                try {
                    var type = xhr.responseType;
                    if (type === '' || type === 'text') {
                        var raw = xhr.responseText;
                        var out = patchJsonString(raw);
                        if (out !== raw) {
                            Object.defineProperty(xhr, 'responseText', {
                                get: function () { return out; },
                                configurable: true
                            });
                            Object.defineProperty(xhr, 'response', {
                                get: function () { return out; },
                                configurable: true
                            });
                            patched = true;
                        }
                    } else if (type === 'json') {
                        var resp = xhr.response;
                        if (resp && typeof resp === 'object') {
                            var copy = JSON.parse(JSON.stringify(resp));
                            patchPremiumObject(copy);
                            Object.defineProperty(xhr, 'response', {
                                get: function () { return copy; },
                                configurable: true
                            });
                            patched = true;
                        }
                    }
                } catch (e) {}
            };
        }

        XMLHttpRequest.prototype.open = disguise(function (method, url) {
            this._cub_url = url;
            return origOpen.apply(this, arguments);
        }, 'open');

        XMLHttpRequest.prototype.send = disguise(function () {
            var xhr = this;
            var doPatch = makeDoPatch(xhr);

            wrapHandler(xhr, 'onreadystatechange', doPatch);
            wrapHandler(xhr, 'onload', doPatch);
            wrapHandler(xhr, 'onloadend', doPatch);

            xhr.addEventListener('readystatechange', doPatch);
            xhr.addEventListener('load', doPatch);

            return origSend.apply(this, arguments);
        }, 'send');
    }

    // ---------- СЛОЙ 2: fetch ----------

    function patchFetch() {
        if (typeof window.fetch !== 'function') return;
        var origFetch = window.fetch;

        window.fetch = disguise(function () {
            var args = Array.prototype.slice.call(arguments);
            var input = args[0];
            var url = '';
            try {
                url = (input && typeof input === 'object') ? (input.url || String(input)) : String(input);
            } catch (e) {}

            var promise = origFetch.apply(this, args);
            if (!isPatchableUrl(url)) return promise;

            return promise.then(function (response) {
                var clone = response.clone();
                return clone.text().then(function (body) {
                    var out = patchJsonString(body);
                    if (out === body) return response;
                    return new Response(out, {
                        status: response.status,
                        statusText: response.statusText,
                        headers: response.headers
                    });
                }).catch(function () { return response; });
            });
        }, 'fetch');
    }

    // ---------- СЛОЙ 3: localStorage ----------

    function patchLocalStorage() {
        var origGetItem = localStorage.getItem.bind(localStorage);
        var origSetItem = localStorage.setItem.bind(localStorage);

        localStorage.getItem = disguise(function (key) {
            var val = origGetItem(key);
            if (key === 'account' && typeof val === 'string') {
                var out = patchJsonString(val);
                return out || val;
            }
            if (key === 'account_premium') return 'true';
            return val;
        }, 'getItem');

        localStorage.setItem = disguise(function (key, val) {
            if (key === 'account' && typeof val === 'string') {
                try {
                    var parsed = JSON.parse(val);
                    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                        if (Object.keys(parsed).length === 0) {
                            parsed.user_id = 100000001;
                            parsed.name    = 'Premium User';
                            parsed.token   = fakeToken();
                        }
                        parsed.premium_status = true;
                        parsed.premium_end    = premiumEndDate();
                        parsed.premium_days   = PREMIUM_DAYS;
                        parsed.is_premium     = true;
                        parsed.premium        = true;
                        val = JSON.stringify(parsed);
                    }
                } catch (e) {}
            }
            if (key === 'account_premium') val = 'true';
            return origSetItem(key, val);
        }, 'setItem');
    }

    // ---------- СЛОЙ 4: Lampa.Storage / Lampa.Account ----------

    function patchLampaModules() {
        if (!window.Lampa) return false;
        var patchedAny = false;

        try {
            if (Lampa.Storage) {
                var origGet = Lampa.Storage.get.bind(Lampa.Storage);
                var origSet = Lampa.Storage.set.bind(Lampa.Storage);

                Lampa.Storage.get = disguise(function (key, def) {
                    var val = origGet(key, def);
                    if (key === 'account' && val && typeof val === 'object' && !Array.isArray(val)) {
                        val.premium_status = true;
                        if (!val.premium_end) val.premium_end = premiumEndDate();
                        val.is_premium = true;
                        val.premium    = true;
                    }
                    if (key === 'account_premium') return true;
                    return val;
                }, 'get');

                Lampa.Storage.set = disguise(function (key, val) {
                    if (key === 'account' && val && typeof val === 'object' && !Array.isArray(val)) {
                        if (Object.keys(val).length === 0) {
                            val.user_id = 100000001;
                            val.name    = 'Premium User';
                            val.token   = fakeToken();
                        }
                        val.premium_status = true;
                        val.premium_end    = premiumEndDate();
                        val.is_premium     = true;
                        val.premium        = true;
                    }
                    if (key === 'account_premium') val = true;
                    return origSet(key, val);
                }, 'set');

                patchedAny = true;
            }
        } catch (e) {}

        try {
            if (Lampa.Account) {
                ['premium', 'hasPremium', 'isPremium'].forEach(function (name) {
                    if (typeof Lampa.Account[name] === 'function') {
                        Lampa.Account[name] = disguise(function () { return true; }, name);
                    }
                });
                patchedAny = true;
            }
        } catch (e) {}

        return patchedAny;
    }

    // ---------- Maintenance ----------

    function startMaintenance() {
        setInterval(function () {
            try {
                var raw = localStorage.getItem('account');
                if (raw) {
                    var acc = JSON.parse(raw);
                    if (acc && typeof acc === 'object' && Object.keys(acc).length > 0) {
                        acc.premium_status = true;
                        acc.premium_end    = acc.premium_end || premiumEndDate();
                        acc.is_premium     = true;
                        acc.premium        = true;
                        localStorage.setItem('account', JSON.stringify(acc));
                    }
                }
            } catch (e) {}
        }, MAINTENANCE_MS);
    }

    // ---------- Инициализация ----------

    function init() {
        patchXHR();
        patchFetch();
        patchLocalStorage();

        var tries = 0;
        var timer = setInterval(function () {
            tries++;
            if (patchLampaModules()) clearInterval(timer);
            if (tries > 120) clearInterval(timer);
        }, 500);

        startMaintenance();
    }

    init();
})();
