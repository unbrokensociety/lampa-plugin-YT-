(function () {
  'use strict';

  if (window.__skipIntroV4Loaded) return;
  window.__skipIntroV4Loaded = true;
  window.__skipIntroV3Loaded = true;
  window.__skipIntroLoaded = true;
  window.__skipIntroVersion = '5.4';

  try {

    function log() {
      try {
        var a = [].slice.call(arguments);
        a.unshift('[SkipIntro]');
        console.log.apply(console, a);
      } catch (e) {}
    }

    function has(arr, val) {
      if (!arr) return false;
      for (var i = 0; i < arr.length; i++) if (arr[i] === val) return true;
      return false;
    }

    function toInt(v) {
      if (v === undefined || v === null || v === '') return null;
      var n = parseInt(v, 10);
      return isNaN(n) ? null : n;
    }

    function toNum(v) {
      if (v === undefined || v === null || v === '') return NaN;
      var n = Number(v);
      return isNaN(n) ? NaN : n;
    }

    function rnd(v) {
      return Math.max(0, Math.round(v));
    }

    function toast(msg, time) {
      try {
        if (window.Lampa && Lampa.Toast) {
          Lampa.Toast.show({ title: '' + msg, time: time || 4000 });
        } else if (window.Lampa && Lampa.Noty) {
          Lampa.Noty.show('' + msg);
        }
      } catch (e) {}
    }

    function parseClock(str) {
      if (!str) return NaN;
      var s = String(str).trim();
      if (s.indexOf(':') === -1) return NaN;
      var parts = s.split(':');
      var total = 0;
      for (var i = 0; i < parts.length; i++) {
        var v = parseInt(parts[i], 10);
        if (isNaN(v)) return NaN;
        total = total * 60 + v;
      }
      return total;
    }

    function fmtTime(sec) {
      var s = Math.max(0, Math.round(sec));
      var m = Math.floor(s / 60);
      var r = s % 60;
      return m + ':' + (r < 10 ? '0' : '') + r;
    }

    function md5(str) {
      var s = unescape(encodeURIComponent(String(str)));
      var n = s.length;
      var words = [];
      for (var i = 0; i < n; i++) {
        words[i >> 2] |= (s.charCodeAt(i) & 0xff) << ((i % 4) * 8);
      }
      words[n >> 2] |= 0x80 << ((n % 4) * 8);
      var len = (((n + 8) >> 6) + 1) * 16;
      while (words.length < len) words.push(0);
      words[len - 2] = (n * 8) & 0xffffffff;
      words[len - 1] = Math.floor(n / 0x20000000);

      function add(x, y) {
        var l = (x & 0xffff) + (y & 0xffff);
        var m = (x >> 16) + (y >> 16) + (l >> 16);
        return (m << 16) | (l & 0xffff);
      }
      function rol(v, c) { return (v << c) | (v >>> (32 - c)); }
      function cmn(q, a, b, x, s2, t) { return add(rol(add(add(a, q), add(x, t)), s2), b); }
      function ff(a, b, c, d, x, s2, t) { return cmn((b & c) | ((~b) & d), a, b, x, s2, t); }
      function gg(a, b, c, d, x, s2, t) { return cmn((b & d) | (c & (~d)), a, b, x, s2, t); }
      function hh(a, b, c, d, x, s2, t) { return cmn(b ^ c ^ d, a, b, x, s2, t); }
      function ii(a, b, c, d, x, s2, t) { return cmn(c ^ (b | (~d)), a, b, x, s2, t); }

      var a = 1732584193, b = -271733879, c = -1732584194, d = 271733878;
      for (var k = 0; k < len; k += 16) {
        var oa = a, ob = b, oc = c, od = d;
        a = ff(a, b, c, d, words[k + 0], 7, -680876936);
        d = ff(d, a, b, c, words[k + 1], 12, -389564586);
        c = ff(c, d, a, b, words[k + 2], 17, 606105819);
        b = ff(b, c, d, a, words[k + 3], 22, -1044525330);
        a = ff(a, b, c, d, words[k + 4], 7, -176418897);
        d = ff(d, a, b, c, words[k + 5], 12, 1200080426);
        c = ff(c, d, a, b, words[k + 6], 17, -1473231341);
        b = ff(b, c, d, a, words[k + 7], 22, -45705983);
        a = ff(a, b, c, d, words[k + 8], 7, 1770035416);
        d = ff(d, a, b, c, words[k + 9], 12, -1958414417);
        c = ff(c, d, a, b, words[k + 10], 17, -42063);
        b = ff(b, c, d, a, words[k + 11], 22, -1990404162);
        a = ff(a, b, c, d, words[k + 12], 7, 1804603682);
        d = ff(d, a, b, c, words[k + 13], 12, -40341101);
        c = ff(c, d, a, b, words[k + 14], 17, -1502002290);
        b = ff(b, c, d, a, words[k + 15], 22, 1236535329);

        a = gg(a, b, c, d, words[k + 1], 5, -165796510);
        d = gg(d, a, b, c, words[k + 6], 9, -1069501632);
        c = gg(c, d, a, b, words[k + 11], 14, 643717713);
        b = gg(b, c, d, a, words[k + 0], 20, -373897302);
        a = gg(a, b, c, d, words[k + 5], 5, -701558691);
        d = gg(d, a, b, c, words[k + 10], 9, 38016083);
        c = gg(c, d, a, b, words[k + 15], 14, -660478335);
        b = gg(b, c, d, a, words[k + 4], 20, -405537848);
        a = gg(a, b, c, d, words[k + 9], 5, 568446438);
        d = gg(d, a, b, c, words[k + 14], 9, -1019803690);
        c = gg(c, d, a, b, words[k + 3], 14, -187363961);
        b = gg(b, c, d, a, words[k + 8], 20, 1163531501);
        a = gg(a, b, c, d, words[k + 13], 5, -1444681467);
        d = gg(d, a, b, c, words[k + 2], 9, -51403784);
        c = gg(c, d, a, b, words[k + 7], 14, 1735328473);
        b = gg(b, c, d, a, words[k + 12], 20, -1926607734);

        a = hh(a, b, c, d, words[k + 5], 4, -378558);
        d = hh(d, a, b, c, words[k + 8], 11, -2022574463);
        c = hh(c, d, a, b, words[k + 11], 16, 1839030562);
        b = hh(b, c, d, a, words[k + 14], 23, -35309556);
        a = hh(a, b, c, d, words[k + 1], 4, -1530992060);
        d = hh(d, a, b, c, words[k + 4], 11, 1272893353);
        c = hh(c, d, a, b, words[k + 7], 16, -155497632);
        b = hh(b, c, d, a, words[k + 10], 23, -1094730640);
        a = hh(a, b, c, d, words[k + 13], 4, 681279174);
        d = hh(d, a, b, c, words[k + 0], 11, -358537222);
        c = hh(c, d, a, b, words[k + 3], 16, -722521979);
        b = hh(b, c, d, a, words[k + 6], 23, 76029189);
        a = hh(a, b, c, d, words[k + 9], 4, -640364487);
        d = hh(d, a, b, c, words[k + 12], 11, -421815835);
        c = hh(c, d, a, b, words[k + 15], 16, 530742520);
        b = hh(b, c, d, a, words[k + 2], 23, -995338651);

        a = ii(a, b, c, d, words[k + 0], 6, -198630844);
        d = ii(d, a, b, c, words[k + 7], 10, 1126891415);
        c = ii(c, d, a, b, words[k + 14], 15, -1416354905);
        b = ii(b, c, d, a, words[k + 5], 21, -57434055);
        a = ii(a, b, c, d, words[k + 12], 6, 1700485571);
        d = ii(d, a, b, c, words[k + 3], 10, -1894986606);
        c = ii(c, d, a, b, words[k + 10], 15, -1051523);
        b = ii(b, c, d, a, words[k + 1], 21, -2054922799);
        a = ii(a, b, c, d, words[k + 8], 6, 1873313359);
        d = ii(d, a, b, c, words[k + 15], 10, -30611744);
        c = ii(c, d, a, b, words[k + 6], 15, -1560198380);
        b = ii(b, c, d, a, words[k + 13], 21, 1309151649);
        a = ii(a, b, c, d, words[k + 4], 6, -145523070);
        d = ii(d, a, b, c, words[k + 11], 10, -1120210379);
        c = ii(c, d, a, b, words[k + 2], 15, 718787259);
        b = ii(b, c, d, a, words[k + 9], 21, -343485551);

        a = add(a, oa); b = add(b, ob); c = add(c, oc); d = add(d, od);
      }

      var hex = '0123456789abcdef';
      var out = '';
      var arr = [a, b, c, d];
      for (var w = 0; w < 4; w++) {
        for (var j = 0; j < 4; j++) {
          var v = (arr[w] >>> (j * 8)) & 0xff;
          out += hex.charAt((v >>> 4) & 0x0f) + hex.charAt(v & 0x0f);
        }
      }
      return out;
    }

    var OPEN_END = 99999;

    var LABELS = {
      intro: 'Пропустить заставку',
      recap: 'Пропустить рекап',
      credits: 'Пропустить титры',
      preview: 'Пропустить превью',
      ad: 'Пропустить рекламу',
      unknown: 'Пропустить'
    };

    var SUB_KW = {
      recap: [
        'previously on', 'previously in', 'last time on', 'last episode', 'recap',
        'ранее в сериале', 'ранее в', 'в прошлой серии', 'в предыдущей серии', 'в прошлых сериях',
        'раніше в серіалі', 'у попередніх серіях', 'у попередній серії'
      ],
      intro: [
        'intro', 'opening credits', 'main title', 'main titles', 'title sequence',
        'theme song', 'theme music', 'opening theme', 'заставка', 'начальные титры', 'початкові титри'
      ],
      credits: [
        'directed by', 'режиссёр', 'режиссер', 'режисер', 'end credits', 'closing credits',
        'the end', 'конец фильма', 'заключительные титры', 'кінцеві титри'
      ]
    };

    var S = {
      keyMap: {
        enter: [13, 23, 29443, 65385],
        space: [32],
        back: [8, 27, 10009, 461, 4],
        red: [403],
        green: [404],
        yellow: [405],
        blue: [406]
      },

      init: function () {
        try {
          Lampa.SettingsApi.addComponent({
            component: 'skip_intro',
            name: 'Пропуск заставок',
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 4 15 12 5 20 5 4"></polygon><line x1="19" y1="5" x2="19" y2="19"></line></svg>'
          });
        } catch (e) { log('addComponent:', e); }

        function p(o) {
          try { Lampa.SettingsApi.addParam(o); }
          catch (e) { log('addParam:', o.param && o.param.name, e); }
        }

        var modeValues = {
          full: 'Кнопка весь сегмент',
          brief: 'Кнопка на время',
          auto: 'Автопропуск (4 сек)',
          off: 'Выключено'
        };

        p({ component: 'skip_intro', param: { name: 'skip_intro_enabled', type: 'trigger', default: true },
          field: { name: 'Включить плагин' } });

        p({ component: 'skip_intro', param: { name: 'skip_intro_mode_intro', type: 'select', default: 'brief', values: modeValues },
          field: { name: 'Заставка, рекап, превью', description: 'Режим показа кнопки или автопропуска' } });

        p({ component: 'skip_intro', param: { name: 'skip_intro_mode_credits', type: 'select', default: 'brief', values: modeValues },
          field: { name: 'Титры / концовка', description: 'Отдельный режим для финальных титров' } });

        p({ component: 'skip_intro',
          param: { name: 'skip_intro_brief_sec', type: 'select', default: '10',
            values: { '5': '5 сек', '7': '7 сек', '10': '10 сек', '15': '15 сек', '20': '20 сек', '30': '30 сек' } },
          field: { name: 'Время показа кнопки', description: 'Сколько секунд показывать кнопку (и кнопку «Вернуться»)' } });

        p({ component: 'skip_intro', param: { name: 'skip_intro_auto_ad', type: 'trigger', default: true },
          field: { name: 'Автопропуск рекламы (ad)', description: 'Мгновенно пропускать рекламные сегменты от балансера' } });

        p({ component: 'skip_intro', param: { name: 'skip_intro_next_on_credits', type: 'trigger', default: true },
          field: { name: 'Следующая серия на титрах', description: 'Переключать на следующую серию, если титры до конца видео' } });

        p({ component: 'skip_intro', param: { name: 'skip_intro_timeline', type: 'trigger', default: true },
          field: { name: 'Метки на полосе прогресса', description: 'Отображать сегменты на таймлайне плеера' } });

        p({ component: 'skip_intro', param: { name: 'skip_intro_undo', type: 'trigger', default: true },
          field: { name: 'Кнопка «Вернуть» после пропуска', description: 'Откат случайного пропуска (время показа берётся из настройки выше)' } });

        p({ component: 'skip_intro', param: { name: 'skip_intro_movies', type: 'trigger', default: true },
          field: { name: 'Работать с фильмами' } });

        p({ component: 'skip_intro', param: { name: 'skip_intro_subs_fallback', type: 'trigger', default: false },
          field: { name: 'Анализ субтитров (резерв)', description: 'Искать заставку/титры по субтитрам, если базы пусты' } });

        p({ component: 'skip_intro', param: { name: 'skip_intro_type_intro', type: 'trigger', default: true },
          field: { name: 'Сегмент: заставка (intro)' } });
        p({ component: 'skip_intro', param: { name: 'skip_intro_type_recap', type: 'trigger', default: true },
          field: { name: 'Сегмент: рекап (recap)' } });
        p({ component: 'skip_intro', param: { name: 'skip_intro_type_credits', type: 'trigger', default: true },
          field: { name: 'Сегмент: титры (credits)' } });
        p({ component: 'skip_intro', param: { name: 'skip_intro_type_preview', type: 'trigger', default: false },
          field: { name: 'Сегмент: превью (preview)' } });

        p({ component: 'skip_intro',
          param: { name: 'skip_intro_key_skip', type: 'select', default: 'enter',
            values: { enter: 'Enter / OK / Пробел', space: 'Только Пробел', red: 'Красная (403)', green: 'Зелёная (404)', yellow: 'Жёлтая (405)', blue: 'Синяя (406)' } },
          field: { name: 'Кнопка «Пропустить»' } });

        p({ component: 'skip_intro',
          param: { name: 'skip_intro_key_cancel', type: 'select', default: 'back',
            values: { back: 'Назад (Back)', red: 'Красная (403)', green: 'Зелёная (404)', yellow: 'Жёлтая (405)', blue: 'Синяя (406)' } },
          field: { name: 'Кнопка «Отменить / Вернуть»' } });

        p({ component: 'skip_intro', param: { name: 'skip_intro_debug', type: 'trigger', default: false },
          field: { name: 'Отладка', description: 'Показывать уведомления о найденных базах и сегментах' } });

      },

      f: function (name, def) {
        try {
          var v = Lampa.Storage.field(name);
          return (v === undefined || v === null) ? def : v;
        } catch (e) { return def; }
      },
      enabled: function () { return this.f('skip_intro_enabled', true) !== false; },
      modeIntro: function () { return this.f('skip_intro_mode_intro', 'brief') || 'brief'; },
      modeCredits: function () { return this.f('skip_intro_mode_credits', 'brief') || 'brief'; },
      briefSec: function () { var n = parseInt(this.f('skip_intro_brief_sec', '10'), 10); return (n >= 3 && n <= 60) ? n : 10; },
      autoAd: function () { return this.f('skip_intro_auto_ad', true) !== false; },
      nextOnCredits: function () { return this.f('skip_intro_next_on_credits', true) !== false; },
      timeline: function () { return this.f('skip_intro_timeline', true) !== false; },
      undoEnabled: function () { return this.f('skip_intro_undo', true) !== false; },
      movies: function () { return this.f('skip_intro_movies', true) !== false; },
      subsFallback: function () { return this.f('skip_intro_subs_fallback', false) === true; },
      typeOn: function (t) {
        if (t === 'ad' || t === 'unknown') return true;
        return this.f('skip_intro_type_' + t, t !== 'preview') !== false;
      },
      skipKeys: function () { var k = this.f('skip_intro_key_skip', 'enter'); return this.keyMap[k] || this.keyMap.enter; },
      cancelKeys: function () { var k = this.f('skip_intro_key_cancel', 'back'); return this.keyMap[k] || this.keyMap.back; },
      debug: function () { return this.f('skip_intro_debug', false) === true; }
    };

    var Cache = {
      mem: {},
      _queue: [],
      _queued: {},
      _flushTimer: null,
      ttlHit: 7 * 24 * 3600 * 1000,
      ttlMiss: 10 * 60 * 1000,

      get: function (key) {
        var now = Date.now();
        var m = this.mem[key];
        if (m) {
          if (!m.exp || now < m.exp) return m.val;
          delete this.mem[key];
        }
        try {
          var raw = localStorage.getItem('skipv5_' + key);
          if (!raw) return null;
          var parsed = JSON.parse(raw);
          if (!parsed || (parsed.exp && now >= parsed.exp)) {
            localStorage.removeItem('skipv5_' + key);
            return null;
          }
          this.mem[key] = parsed;
          return parsed.val;
        } catch (e) { return null; }
      },

      set: function (key, val, ttlMs) {
        var exp = ttlMs ? (Date.now() + ttlMs) : 0;
        var rec = { val: val, exp: exp };
        var memKeys = Object.keys(this.mem);
        if (memKeys.length > 120) {
          var removed = 0;
          for (var i = 0; i < memKeys.length && removed < 40; i++) {
            var mk = memKeys[i];
            if (!this._queued[mk] && mk !== key) {
              delete this.mem[mk];
              removed++;
            }
          }
        }
        this.mem[key] = rec;
        if (!this._queued[key]) {
          this._queued[key] = true;
          this._queue.push(key);
        }
        this._scheduleFlush();
      },

      _scheduleFlush: function () {
        if (this._flushTimer) return;
        var self = this;
        var run = function () {
          self._flushTimer = null;
          var n = 0;
          while (self._queue.length && n < 2) {
            var k = self._queue.shift();
            delete self._queued[k];
            var rec = self.mem[k];
            if (rec) {
              var payload = '';
              try { payload = JSON.stringify(rec); } catch (e0) { payload = ''; }
              if (payload) {
                try {
                  localStorage.setItem('skipv5_' + k, payload);
                } catch (e) {
                  try {
                    self._evictOldestStorage(8);
                    localStorage.setItem('skipv5_' + k, payload);
                  } catch (e2) {}
                }
              }
            }
            n++;
          }
          if (self._queue.length) self._scheduleFlush();
        };
        if (typeof window.requestIdleCallback === 'function') {
          this._flushTimer = setTimeout(function () {
            try {
              window.requestIdleCallback(run, { timeout: 2000 });
            } catch (e) {
              run();
            }
          }, 1200);
        } else {
          this._flushTimer = setTimeout(run, 1500);
        }
      },

      _evictOldestStorage: function (count) {
        try {
          var now = Date.now();
          var items = [];
          for (var i = 0; i < localStorage.length; i++) {
            var k = localStorage.key(i);
            if (!k || k.indexOf('skipv5_') !== 0) continue;
            var exp = 0;
            try {
              var p = JSON.parse(localStorage.getItem(k) || 'null');
              if (!p || (p.exp && now >= p.exp)) {
                localStorage.removeItem(k);
                continue;
              }
              exp = p.exp || 0;
            } catch (e) {
              localStorage.removeItem(k);
              continue;
            }
            items.push({ k: k, exp: exp });
          }
          items.sort(function (a, b) { return a.exp - b.exp; });
          for (var j = 0; j < items.length && j < (count || 8); j++) {
            localStorage.removeItem(items[j].k);
          }
        } catch (e) {}
      },

      prune: function () {
        try {
          var now = Date.now();
          var keys = [];
          for (var i = 0; i < localStorage.length; i++) {
            var k = localStorage.key(i);
            if (k && (k.indexOf('skipv4_') === 0 || k.indexOf('skipv5_') === 0)) keys.push(k);
          }
          var idx = 0;
          function step() {
            var end = Math.min(keys.length, idx + 8);
            for (; idx < end; idx++) {
              var key = keys[idx];
              if (key.indexOf('skipv4_') === 0) {
                try { localStorage.removeItem(key); } catch (e0) {}
                continue;
              }
              try {
                var raw = localStorage.getItem(key);
                var p = raw ? JSON.parse(raw) : null;
                if (!p || (p.exp && now >= p.exp)) localStorage.removeItem(key);
              } catch (e2) {
                try { localStorage.removeItem(key); } catch (e3) {}
              }
            }
            if (idx < keys.length) setTimeout(step, 150);
          }
          if (keys.length) step();
        } catch (e) {}
      }
    };

    var Net = {
      proxied: function (url) {
        try {
          var fn = window.Lampa && Lampa.Utils && (Lampa.Utils.proxyUrl || Lampa.Utils.proxy);
          if (typeof fn === 'function') {
            var r = fn(url);
            if (r && typeof r === 'string' && r !== url) return r;
          }
        } catch (e) {}
        return null;
      },

      xhr: function (url, opts) {
        opts = opts || {};
        return new Promise(function (resolve, reject) {
          var done = false;
          var x = new XMLHttpRequest();
          var method = opts.method || 'GET';
          var timeout = opts.timeout || 4500;
          var timer = setTimeout(function () {
            if (done) return;
            done = true;
            try { x.abort(); } catch (e) {}
            reject(new Error('timeout'));
          }, timeout);

          try {
            x.open(method, url, true);
            if (!opts.raw) x.setRequestHeader('Accept', 'application/json');
            if (opts.headers) {
              for (var k in opts.headers) {
                if (Object.prototype.hasOwnProperty.call(opts.headers, k)) {
                  try { x.setRequestHeader(k, opts.headers[k]); } catch (he) {}
                }
              }
            }
            x.onreadystatechange = function () {
              if (x.readyState !== 4 || done) return;
              done = true;
              clearTimeout(timer);
              if (x.status >= 200 && x.status < 300) {
                if (opts.raw) {
                  resolve(x.responseText);
                } else {
                  try { resolve(JSON.parse(x.responseText)); }
                  catch (e) { reject(e); }
                }
              } else if (x.status === 204 || x.status === 404) {
                resolve(null);
              } else {
                reject(new Error('HTTP ' + x.status));
              }
            };
            x.onerror = function () {
              if (done) return;
              done = true;
              clearTimeout(timer);
              reject(new Error('network'));
            };
            x.send(opts.body || null);
          } catch (e) {
            if (!done) {
              done = true;
              clearTimeout(timer);
              reject(e);
            }
          }
        });
      },

      reguest: function (url, opts) {
        opts = opts || {};
        return new Promise(function (resolve, reject) {
          if (!window.Lampa || typeof Lampa.Reguest !== 'function') {
            reject(new Error('no_reguest'));
            return;
          }
          var done = false;
          var net = new Lampa.Reguest();
          var timeout = opts.timeout || 4500;
          var timer = setTimeout(function () {
            if (done) return;
            done = true;
            try { net.clear(); } catch (e) {}
            reject(new Error('timeout'));
          }, timeout);

          var params = {
            dataType: opts.raw ? 'text' : 'json',
            headers: opts.headers || {}
          };
          if (opts.method === 'POST') {
            params.type = 'POST';
          }

          try {
            net.timeout(timeout);
            net.silent(
              url,
              function (data) {
                if (done) return;
                done = true;
                clearTimeout(timer);
                try { net.clear(); } catch (e0) {}
                if (!opts.raw && typeof data === 'string') {
                  try { resolve(JSON.parse(data)); } catch (e) { resolve(null); }
                } else {
                  resolve(data);
                }
              },
              function (err) {
                if (done) return;
                done = true;
                clearTimeout(timer);
                try { net.clear(); } catch (e0) {}
                if (err && (err.status === 404 || err.status === 204)) {
                  resolve(null);
                } else {
                  reject(err || new Error('reguest_err'));
                }
              },
              opts.body || false,
              params
            );
          } catch (e) {
            if (!done) {
              done = true;
              clearTimeout(timer);
              reject(e);
            }
          }
        });
      },

      _nativeHosts: {},

      _hostOf: function (url) {
        var m = String(url || '').match(/^https?:\/\/([^\/]+)/i);
        return m ? m[1].toLowerCase() : '';
      },

      request: function (url, opts) {
        var self = this;
        opts = opts || {};
        var host = self._hostOf(url);
        var hasReguest = window.Lampa && typeof Lampa.Reguest === 'function';
        if ((opts.preferNative || (host && self._nativeHosts[host])) && hasReguest) {
          return self.reguest(url, opts).catch(function () {
            var p = self.proxied(url);
            return p ? self.xhr(p, opts) : null;
          });
        }
        return self.xhr(url, opts).catch(function (err) {
          if (host && err && err.message === 'network') self._nativeHosts[host] = true;
          return hasReguest ? self.reguest(url, opts) : Promise.reject(new Error('no_reguest'));
        }).catch(function () {
          var p = self.proxied(url);
          return p ? self.xhr(p, opts) : null;
        });
      },

      getJson: function (url, opts) {
        opts = opts || {};
        opts.method = 'GET';
        opts.raw = false;
        return this.request(url, opts);
      },

      getText: function (url, opts) {
        opts = opts || {};
        opts.method = 'GET';
        opts.raw = true;
        return this.request(url, opts);
      },

      postJson: function (url, payload, headers, extraOpts) {
        var h = { 'Content-Type': 'application/json; charset=utf-8' };
        if (headers) {
          for (var k in headers) {
            if (Object.prototype.hasOwnProperty.call(headers, k)) h[k] = headers[k];
          }
        }
        var reqOpts = {
          method: 'POST',
          raw: false,
          headers: h,
          body: typeof payload === 'string' ? payload : JSON.stringify(payload)
        };
        if (extraOpts) {
          for (var ek in extraOpts) {
            if (Object.prototype.hasOwnProperty.call(extraOpts, ek)) reqOpts[ek] = extraOpts[ek];
          }
        }
        return this.request(url, reqOpts);
      }
    };

    var TMDB = {
      _inflight: {},
      apiUrl: function (path) {
        try {
          if (window.Lampa && Lampa.TMDB && typeof Lampa.TMDB.api === 'function') {
            return Lampa.TMDB.api(path);
          }
        } catch (e) {}
        var key = '4ef0d7355d9ffb5151e987764708ce96';
        try {
          if (window.Lampa && Lampa.TMDB && typeof Lampa.TMDB.key === 'function') {
            key = Lampa.TMDB.key() || key;
          }
        } catch (e) {}
        var sep = path.indexOf('?') !== -1 ? '&' : '?';
        return 'https://api.themoviedb.org/3/' + path + sep + 'api_key=' + encodeURIComponent(key);
      },

      getExternalIds: function (tmdbId, isMovie) {
        if (tmdbId == null) return Promise.resolve({ imdbId: null, tvdbId: null });
        var ck = 'ext2_' + (isMovie ? 'm_' : 't_') + tmdbId;
        var cached = Cache.get(ck);
        if (cached !== null) return Promise.resolve(cached);
        if (this._inflight[ck]) return this._inflight[ck];

        var self = this;
        var path = (isMovie ? 'movie/' : 'tv/') + tmdbId + '/external_ids';
        var p = Net.getJson(this.apiUrl(path)).then(function (j) {
          delete self._inflight[ck];
          var imdb = (j && typeof j.imdb_id === 'string' && j.imdb_id.indexOf('tt') === 0) ? j.imdb_id : null;
          var tvdb = (j && j.tvdb_id != null) ? toInt(j.tvdb_id) : null;
          var res = { imdbId: imdb, tvdbId: tvdb };
          Cache.set(ck, res, (imdb || tvdb != null) ? Cache.ttlHit : Cache.ttlMiss);
          return res;
        }).catch(function () { delete self._inflight[ck]; return { imdbId: null, tvdbId: null }; });
        this._inflight[ck] = p;
        return p;
      },

      getTmdbId: function (imdbId, isMovie) {
        if (!imdbId) return Promise.resolve(null);
        var ck = 'tmdb_' + (isMovie ? 'm_' : 't_') + imdbId;
        var cached = Cache.get(ck);
        if (cached !== null) return Promise.resolve(cached > 0 ? cached : null);
        if (this._inflight[ck]) return this._inflight[ck];

        var self = this;
        var path = 'find/' + encodeURIComponent(imdbId) + '?external_source=imdb_id';
        var p = Net.getJson(this.apiUrl(path)).then(function (j) {
          delete self._inflight[ck];
          var list = j ? (isMovie ? j.movie_results : j.tv_results) : null;
          var id = (list && list.length && list[0] && list[0].id) ? toInt(list[0].id) : -1;
          Cache.set(ck, id || -1, id > 0 ? Cache.ttlHit : Cache.ttlMiss);
          return id > 0 ? id : null;
        }).catch(function () { delete self._inflight[ck]; return null; });
        this._inflight[ck] = p;
        return p;
      },

      getTvInfo: function (tmdbId) {
        if (tmdbId == null) return Promise.resolve(null);
        var ck = 'tvinfo2_' + tmdbId;
        var cached = Cache.get(ck);
        if (cached !== null) return Promise.resolve(cached);
        if (this._inflight[ck]) return this._inflight[ck];

        var self = this;
        var p = Net.getJson(this.apiUrl('tv/' + tmdbId)).then(function (j) {
          delete self._inflight[ck];
          if (!j || typeof j !== 'object') return null;
          var seasons = [];
          if (Array.isArray(j.seasons)) {
            for (var i = 0; i < j.seasons.length; i++) {
              seasons.push({
                season_number: j.seasons[i].season_number,
                episode_count: j.seasons[i].episode_count
              });
            }
          }
          var genres = [];
          if (Array.isArray(j.genres)) {
            for (var g = 0; g < j.genres.length; g++) {
              if (j.genres[g] && j.genres[g].id != null) genres.push(toInt(j.genres[g].id));
            }
          }
          var slim = {
            seasons: seasons,
            original_language: j.original_language || '',
            origin_country: Array.isArray(j.origin_country) ? j.origin_country : [],
            original_name: j.original_name || '',
            genres: genres
          };
          Cache.set(ck, slim, Cache.ttlHit);
          return slim;
        }).catch(function () { delete self._inflight[ck]; return null; });
        this._inflight[ck] = p;
        return p;
      },

      absEpisode: function (tmdbId, season, episode) {
        if (tmdbId == null || season < 1 || episode < 1) return Promise.resolve(-1);
        if (season === 1) return Promise.resolve(episode);
        return this.getTvInfo(tmdbId).then(function (info) {
          if (!info || !info.seasons) return -1;
          var found = 0, total = 0;
          for (var i = 0; i < info.seasons.length; i++) {
            var sn = info.seasons[i].season_number || 0;
            if (sn >= 1 && sn < season) {
              total += (info.seasons[i].episode_count || 0);
              found++;
            }
          }
          return found === season - 1 ? (total + episode) : -1;
        });
      }
    };

    var ARM = {
      _inflight: {},
      resolve: function (imdbId, season, episode, targetField) {
        if (!imdbId) return Promise.resolve(null);
        var ck = 'arm_' + imdbId;
        var cached = Cache.get(ck);
        var p;
        if (cached !== null) {
          p = Promise.resolve(cached);
        } else if (this._inflight[ck]) {
          p = this._inflight[ck];
        } else {
          var self = this;
          p = Net.getJson('https://arm.haglund.dev/api/v2/imdb?id=' + encodeURIComponent(imdbId)).then(function (arr) {
            delete self._inflight[ck];
            var out = Array.isArray(arr) ? arr : [];
            Cache.set(ck, out, out.length ? Cache.ttlHit : Cache.ttlMiss);
            return out;
          }).catch(function () { delete self._inflight[ck]; return []; });
          this._inflight[ck] = p;
        }

        return p.then(function (arr) {
          if (!arr || !arr.length) return null;

          var hasSeasonTags = false;
          var season1Entry = null;
          var untaggedEntry = null;

          for (var i = 0; i < arr.length; i++) {
            var it = arr[i];
            if (!it || it[targetField] == null) continue;

            if (season >= 1) {
              var sn = -1;
              if (it['themoviedb-season'] != null) sn = toInt(it['themoviedb-season']);
              else if (it['thetvdb-season'] != null) sn = toInt(it['thetvdb-season']);
              else if (!untaggedEntry && it.media !== 'MOVIE') untaggedEntry = it;

              if (sn !== null && sn >= 0) hasSeasonTags = true;
              if (sn === season) {
                return { id: toInt(it[targetField]), episode: episode };
              }
              if (sn === 1 && !season1Entry && it.media !== 'MOVIE') {
                season1Entry = it;
              }
            } else {
              if (it.media === 'MOVIE') {
                return { id: toInt(it[targetField]), episode: episode };
              }
            }
          }

          if (season > 1 && season1Entry && season1Entry.themoviedb != null && episode >= 1) {
            return TMDB.getTvInfo(toInt(season1Entry.themoviedb)).then(function (info) {
              if (info && info.seasons) {
                var cnt = 0, epCnt = 0;
                for (var q = 0; q < info.seasons.length; q++) {
                  if ((info.seasons[q].season_number || 0) >= 1) {
                    cnt++;
                    epCnt = info.seasons[q].episode_count || 0;
                  }
                }
                if (cnt === 1 && episode <= epCnt) {
                  return { id: toInt(season1Entry[targetField]), episode: episode };
                }
              }
              return null;
            });
          }

          if (untaggedEntry && !hasSeasonTags) {
            if (season === 1) {
              return { id: toInt(untaggedEntry[targetField]), episode: episode };
            }
            var tmdbRef = toInt(untaggedEntry.themoviedb);
            return TMDB.absEpisode(tmdbRef, season, episode).then(function (absEp) {
              if (absEp >= 1) return { id: toInt(untaggedEntry[targetField]), episode: absEp };
              return null;
            });
          }

          return null;
        });
      }
    };

    function pushSeg(list, start, end, type, priority, source, category) {
      var a = toNum(start);
      var b = toNum(end);
      if (isNaN(a) && !isNaN(b) && type !== 'credits') a = 0;
      if (category !== 'ad' && a < 1) a = 1;
      if (a < 0) a = 0;
      if (isNaN(a) || isNaN(b) || b <= a) return;
      list.push({
        start: a,
        end: b,
        type: type || 'unknown',
        category: category || 'skip',
        priority: priority || 100,
        source: source || '',
        agreed: false,
        skipped: false,
        isEnding: false,
        reachesEnd: false
      });
    }

    var CN = {
      UA: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
      WBI_TAB: [
        46, 47, 18, 2, 53, 8, 23, 32, 15, 50, 10, 31, 58, 3, 45, 35,
        27, 43, 5, 49, 33, 9, 42, 19, 29, 28, 14, 39, 12, 38, 41, 13,
        37, 48, 7, 16, 24, 55, 40, 61, 26, 17, 0, 1, 60, 51, 30, 4,
        22, 25, 54, 21, 56, 59, 6, 63, 57, 62, 11, 36, 20, 34, 44, 52
      ],
      ZH_NUMS: '\u4e00\u4e8c\u4e09\u56db\u4e94\u516d\u4e03\u516b\u4e5d\u5341',

      originInfo: function (meta) {
        if (!meta || meta.tmdbId == null) return Promise.resolve(null);
        if (meta.originalLanguage || (meta.originCountry && meta.originCountry.length)) {
          var knownCn = meta.originalLanguage === 'zh' || has(meta.originCountry, 'CN');
          if (!knownCn) return Promise.resolve(null);
          if (meta.originalName) {
            var knownAnim = meta.genreIds && meta.genreIds.length ? has(meta.genreIds, 16) : null;
            if (knownAnim !== null) return Promise.resolve({ title: meta.originalName, isAnim: knownAnim });
          }
        }
        return TMDB.getTvInfo(meta.tmdbId).then(function (info) {
          if (!info || !info.original_name) return null;
          var isCn = info.original_language === 'zh' || has(info.origin_country, 'CN');
          if (!isCn) return null;
          return { title: info.original_name, isAnim: has(info.genres, 16) };
        }).catch(function () { return null; });
      },

      parseSeasonTag: function (suffix) {
        if (!suffix) return 0;
        var m = String(suffix).match(/\u7b2c([\u4e00\u4e8c\u4e09\u56db\u4e94\u516d\u4e03\u516b\u4e5d\u5341\d]+)\u5b63/);
        if (!m) return 0;
        var raw = m[1];
        if (raw.length === 1) {
          var zi = this.ZH_NUMS.indexOf(raw);
          if (zi >= 0) return zi + 1;
        }
        var n = parseInt(raw, 10);
        return (!isNaN(n) && n > 0) ? n : 0;
      },

      matchSeason: function (suffixes, tmdbId, season) {
        var hasAnyTag = false;
        var baseIdx = -1;
        for (var i = 0; i < suffixes.length; i++) {
          var s = String(suffixes[i] || '').trim();
          var sn = this.parseSeasonTag(s);
          if (sn === season) return Promise.resolve([i, 0]);
          if (sn > 0) hasAnyTag = true;
          if (!s && baseIdx < 0) baseIdx = i;
        }
        if (baseIdx < 0 || (season > 1 && hasAnyTag)) return Promise.resolve(null);
        if (season === 1) return Promise.resolve([baseIdx, 0]);
        return TMDB.absEpisode(tmdbId, season, 1).then(function (absStart) {
          return absStart >= 1 ? [baseIdx, absStart - 1] : null;
        });
      },

      fromMarks: function (marks, dur, allowShift, sourceName) {
        var segs = [];
        if (!marks || marks.length < 5) return { segments: segs, signal: 0, name: sourceName };
        var refDur = marks[0];
        var close = dur > 0 && Math.abs(refDur - dur) <= 5;
        var prio = close ? 270 : 100;
        var sig = close ? 0.9 : 0.4;
        var shift = (allowShift && dur > 0 && !close) ? (refDur - dur) : 0;
        if (shift <= 0 || shift > 60) shift = 0;

        pushSeg(segs, marks[1], marks[2] - shift, 'intro', prio, sourceName, 'skip');
        if (close || dur <= 0 || marks[4] <= dur + 5) {
          pushSeg(segs, marks[3], marks[4], 'credits', prio, sourceName, 'skip');
        }
        return { segments: segs, signal: segs.length ? sig : 0, name: sourceName };
      },

      _wbiInflight: null,

      wbiKey: function () {
        var self = this;
        var cached = Cache.get('bili_wbi');
        if (cached) return Promise.resolve(cached);
        if (this._wbiInflight) return this._wbiInflight;
        this._wbiInflight = Net.getJson('https://api.bilibili.com/x/web-interface/nav', {
          preferNative: true,
          headers: { 'User-Agent': self.UA, 'Referer': 'https://www.bilibili.com/' }
        }).then(function (j) {
          self._wbiInflight = null;
          var img = j && j.data && j.data.wbi_img;
          if (!img || !img.img_url || !img.sub_url) return null;
          function stem(u) {
            var sl = u.lastIndexOf('/');
            var fn = sl >= 0 ? u.substring(sl + 1) : u;
            var dot = fn.indexOf('.');
            return dot >= 0 ? fn.substring(0, dot) : fn;
          }
          var raw = stem(img.img_url) + stem(img.sub_url);
          if (raw.length < 64) return null;
          var key = '';
          for (var i = 0; i < 32; i++) key += raw.charAt(self.WBI_TAB[i]);
          Cache.set('bili_wbi', key, 24 * 3600 * 1000);
          return key;
        }).catch(function () {
          self._wbiInflight = null;
          return null;
        });
        return this._wbiInflight;
      },

      parseJsonp: function (txt) {
        if (!txt) return null;
        var s = String(txt);
        var a = s.indexOf('{');
        var b = s.lastIndexOf('}');
        if (a < 0 || b <= a) return null;
        try { return JSON.parse(s.substring(a, b + 1)); }
        catch (e) { return null; }
      }
    };

    var Sources = {
      theintrodb: function (meta) {
        var keys = [];
        if (meta.tmdbId != null) keys.push('tmdb_id=' + meta.tmdbId);
        if (meta.tvdbId != null) keys.push('tvdb_id=' + meta.tvdbId);
        if (meta.imdbId) keys.push('imdb_id=' + encodeURIComponent(meta.imdbId));
        if (!keys.length) return Promise.resolve({ segments: [], signal: 0, name: 'TheIntroDB' });

        var tail = meta.isMovie ? '' : ('&season=' + meta.season + '&episode=' + meta.episode);

        function parse(j) {
          var segs = [];
          if (j) {
            var map = ['intro', 'recap', 'credits', 'preview'];
            for (var i = 0; i < map.length; i++) {
              var t = map[i];
              var arr = j[t];
              if (!Array.isArray(arr)) continue;
              for (var q = 0; q < arr.length; q++) {
                var it = arr[q];
                if (!it) continue;
                var a = it.start_ms != null ? it.start_ms / 1000 : NaN;
                var endRaw = it.end_ms != null ? it.end_ms : NaN;
                var isOpen = isNaN(endRaw);
                if (!isOpen || t === 'credits' || t === 'preview') {
                  pushSeg(segs, a, isOpen ? OPEN_END : (endRaw / 1000), t, 100, 'TheIntroDB', 'skip');
                }
              }
            }
          }
          return segs;
        }

        function attempt(idx) {
          if (idx >= keys.length) return Promise.resolve({ segments: [], signal: 0, name: 'TheIntroDB' });
          return Net.getJson('https://api.theintrodb.org/v4/media?' + keys[idx] + tail).then(function (j) {
            var segs = parse(j);
            if (segs.length) return { segments: segs, signal: 0.8, name: 'TheIntroDB' };
            if (j && (j.tvdb_id != null || j.tmdb_id != null)) {
              return { segments: [], signal: 0, name: 'TheIntroDB' };
            }
            return attempt(idx + 1);
          }).catch(function () {
            return attempt(idx + 1);
          });
        }

        return attempt(0);
      },

      introhater: function (meta) {
        if (!meta.imdbId) return Promise.resolve({ segments: [], signal: 0, name: 'IntroHater' });
        var segId;
        if (meta.isMovie) {
          segId = encodeURIComponent(meta.imdbId);
        } else {
          if (meta.season < 1 || meta.episode < 1) return Promise.resolve({ segments: [], signal: 0, name: 'IntroHater' });
          segId = encodeURIComponent(meta.imdbId + ':' + meta.season + ':' + meta.episode);
        }

        return Net.getJson('https://introhater.com/api/segments/' + segId).then(function (arr) {
          var segs = [];
          var maxSig = 0;
          if (Array.isArray(arr)) {
            for (var i = 0; i < arr.length; i++) {
              var it = arr[i];
              if (!it) continue;
              var reports = toInt(it.reportCount) || 0;
              if (reports >= 3 && !it.verified) continue;
              var a = toNum(it.start);
              var b = toNum(it.end);
              if (isNaN(a) || isNaN(b) || b <= a) continue;
              var lbl = String(it.label || 'intro').toLowerCase();
              var t = 'intro';
              if (lbl.indexOf('credit') !== -1 || lbl.indexOf('outro') !== -1 || lbl === 'ed') t = 'credits';
              else if (lbl.indexOf('recap') !== -1) t = 'recap';
              else if (lbl.indexOf('preview') !== -1) t = 'preview';
              pushSeg(segs, a, b, t, 100, 'IntroHater', 'skip');
              var votes = toInt(it.votes) || 1;
              var sig = it.verified ? 0.85 : Math.min(0.75, 0.45 + 0.1 * votes);
              if (sig > maxSig) maxSig = sig;
            }
          }
          return { segments: segs, signal: segs.length ? maxSig : 0, name: 'IntroHater' };
        }).catch(function () { return { segments: [], signal: 0, name: 'IntroHater' }; });
      },

      introdb: function (meta) {
        if (!meta.imdbId) return Promise.resolve({ segments: [], signal: 0, name: 'IntroDB' });
        var qs = ['imdb_id=' + encodeURIComponent(meta.imdbId)];
        if (meta.isMovie) {
          qs.push('is_movie=true');
        } else {
          if (meta.season < 1 || meta.episode < 1) return Promise.resolve({ segments: [], signal: 0, name: 'IntroDB' });
          qs.push('season=' + meta.season);
          qs.push('episode=' + meta.episode);
        }

        return Net.getJson('https://api.introdb.app/segments?' + qs.join('&'), { preferNative: true }).then(function (j) {
          var segs = [];
          var maxSig = 0;
          if (j) {
            var pairs = [['intro', 'intro'], ['recap', 'recap'], ['outro', 'credits']];
            for (var i = 0; i < pairs.length; i++) {
              var obj = j[pairs[i][0]];
              if (!obj) continue;
              var a = obj.start_sec != null ? obj.start_sec : (obj.start_ms != null ? obj.start_ms / 1000 : NaN);
              var b = obj.end_sec != null ? obj.end_sec : (obj.end_ms != null ? obj.end_ms / 1000 : NaN);
              pushSeg(segs, a, b, pairs[i][1], 100, 'IntroDB', 'skip');
              var sub = toNum(obj.submission_count); if (isNaN(sub)) sub = 1;
              var conf = toNum(obj.confidence); if (isNaN(conf)) conf = 0.5;
              maxSig = Math.max(maxSig, Math.min(1, sub / 3) * conf);
            }
          }
          return { segments: segs, signal: segs.length ? maxSig : 0, name: 'IntroDB' };
        }).catch(function () { return { segments: [], signal: 0, name: 'IntroDB' }; });
      },

      skipdb: function (meta, dur) {
        if (!meta.imdbId) return Promise.resolve({ segments: [], signal: 0, name: 'SkipDB' });
        if (meta.isMovie && !(dur > 0)) return Promise.resolve({ segments: [], signal: 0, name: 'SkipDB' });

        var qs = ['imdb_id=' + encodeURIComponent(meta.imdbId)];
        if (!meta.isMovie && meta.season >= 1 && meta.episode >= 1) {
          qs.push('season=' + meta.season);
          qs.push('episode=' + meta.episode);
        }
        if (dur > 0) qs.push('duration=' + Math.floor(dur));

        return Net.getJson('https://api.skipdb.tv/api/segments?' + qs.join('&')).then(function (j) {
          var segs = [];
          var sumConf = 0, cnt = 0;
          var box = j && j.segments;
          if (box) {
            var pairs = [['intro', 'intro'], ['recap', 'recap'], ['outro', 'credits']];
            for (var i = 0; i < pairs.length; i++) {
              var obj = box[pairs[i][0]];
              if (!obj) continue;
              var a = obj.start_ms != null ? obj.start_ms / 1000 : NaN;
              var b = obj.end_ms != null ? obj.end_ms / 1000 : NaN;
              pushSeg(segs, a, b, pairs[i][1], 200, 'SkipDB', 'skip');
              var c = toNum(obj.confidence);
              sumConf += isNaN(c) ? 0.5 : c;
              cnt++;
            }
          }
          return { segments: segs, signal: segs.length ? (cnt > 0 ? sumConf / cnt : 0.5) : 0, name: 'SkipDB' };
        }).catch(function () { return { segments: [], signal: 0, name: 'SkipDB' }; });
      },

      aniskip: function (meta, dur) {
        if (!meta.imdbId) return Promise.resolve({ segments: [], signal: 0, name: 'AniSkip' });
        var ep = meta.isMovie ? 1 : meta.episode;
        var sn = meta.isMovie ? -1 : meta.season;
        if (ep < 1) return Promise.resolve({ segments: [], signal: 0, name: 'AniSkip' });

        function queryOne(malId, epNum, len) {
          var u = 'https://api.aniskip.com/v2/skip-times/' + malId + '/' + epNum +
            '?types=op&types=ed&types=recap&episodeLength=' + Math.max(0, len);
          return Net.getJson(u).then(function (j) {
            return (j && Array.isArray(j.results)) ? j.results : null;
          }).catch(function () { return null; });
        }

        function diffLen(item, d) {
          return d > 0 ? Math.abs((item.episodeLength || 0) - d) : 0;
        }

        function absorb(map, arr, d) {
          if (!arr) return;
          for (var i = 0; i < arr.length; i++) {
            var it = arr[i];
            if (!it || !it.interval) continue;
            var st = String(it.skipType || '').toLowerCase();
            var t = 'unknown';
            if (st.indexOf('recap') !== -1) t = 'recap';
            else if (st.indexOf('op') !== -1) t = 'intro';
            else if (st.indexOf('ed') !== -1) t = 'credits';
            var cur = map[t];
            if (!cur || diffLen(it, d) < diffLen(cur, d)) map[t] = it;
          }
        }

        return ARM.resolve(meta.imdbId, sn, ep, 'myanimelist').then(function (arm) {
          if (!arm || !arm.id) return { segments: [], signal: 0, name: 'AniSkip' };
          var pFirst = queryOne(arm.id, arm.episode, dur > 0 ? dur : 0);
          return pFirst.then(function (r0) {
            var byType = {};
            absorb(byType, r0, dur);
            if (dur > 0 && !Object.keys(byType).length) {
              return Promise.all([queryOne(arm.id, arm.episode, dur - 18), queryOne(arm.id, arm.episode, 0)]).then(function (fb) {
                absorb(byType, fb[0], dur);
                if (!Object.keys(byType).length) absorb(byType, fb[1], dur);
                return byType;
              });
            }
            return byType;
          }).then(function (byType) {

            var segs = [];
            var exact = false;
            for (var t in byType) {
              if (!Object.prototype.hasOwnProperty.call(byType, t)) continue;
              var it = byType[t];
              var iv = it.interval;
              var endT = toNum(iv.endTime);
              if (dur > 0 && endT > dur + 5) continue;
              var close = diffLen(it, dur) <= 5;
              if (close) exact = true;
              pushSeg(segs, iv.startTime, endT, t, close ? 250 : 100, 'AniSkip', 'skip');
            }
            return { segments: segs, signal: segs.length ? (exact ? 0.9 : 0.45) : 0, name: 'AniSkip' };
          });
        }).catch(function () { return { segments: [], signal: 0, name: 'AniSkip' }; });
      },

      animeskip: function (meta, dur) {
        if (!meta.imdbId) return Promise.resolve({ segments: [], signal: 0, name: 'AnimeSkip' });
        if (meta.isMovie && !(dur > 0)) return Promise.resolve({ segments: [], signal: 0, name: 'AnimeSkip' });
        var ep = meta.isMovie ? 1 : meta.episode;
        var sn = meta.isMovie ? -1 : meta.season;
        if (ep < 1) return Promise.resolve({ segments: [], signal: 0, name: 'AnimeSkip' });

        function gql(queryStr, field) {
          return Net.postJson(
            'https://api.anime-skip.com/graphql',
            { query: '{ ' + queryStr + ' }' },
            { 'X-Client-ID': 'ZGfO0sMF3eCwLYf8yMSCJjlynwNGRXWE' }
          ).then(function (j) {
            return (j && j.data && Array.isArray(j.data[field])) ? j.data[field] : null;
          }).catch(function () { return null; });
        }

        function durDiff(epObj) {
          return dur > 0 ? Math.abs((epObj.baseDuration || 0) - dur) : 0;
        }

        return ARM.resolve(meta.imdbId, sn, ep, 'anilist').then(function (arm) {
          if (!arm || !arm.id) return { segments: [], signal: 0, name: 'AnimeSkip' };
          var epStr = String(arm.episode);
          var showCk = 'askip_show_' + arm.id;
          var cachedShow = Cache.get(showCk);
          var pShows = cachedShow !== null
            ? Promise.resolve(cachedShow)
            : gql('findShowsByExternalId(service: ANILIST, serviceId: "' + arm.id + '") { episodes { id number name baseDuration } }', 'findShowsByExternalId')
                .then(function (arr) {
                  if (arr) Cache.set(showCk, arr, Cache.ttlHit);
                  return arr;
                });

          return pShows.then(function (shows) {
            if (!shows || !shows.length) return { segments: [], signal: 0, name: 'AnimeSkip' };
            var cands = [];
            for (var i = 0; i < shows.length; i++) {
              var eps = shows[i] && shows[i].episodes;
              if (!Array.isArray(eps)) continue;
              for (var q = 0; q < eps.length; q++) {
                var e = eps[q];
                if (!e) continue;
                if (String(e.number) === epStr || String(e.name) === epStr) {
                  if (!(durDiff(e) > 60 && (e.baseDuration || 0) < dur)) {
                    cands.push(e);
                  }
                }
              }
            }
            if (!cands.length) return { segments: [], signal: 0, name: 'AnimeSkip' };
            cands.sort(function (a, b) { return durDiff(a) - durDiff(b); });
            var top = cands.slice(0, 2);

            function tryCand(idx) {
              if (idx >= top.length) return Promise.resolve({ segments: [], signal: 0, name: 'AnimeSkip' });
              var epObj = top[idx];
              var safeEpId = String(epObj.id || '').replace(/[^A-Za-z0-9_-]/g, '');
              var tsCk = 'askip_ts_' + safeEpId;
              var cachedTs = Cache.get(tsCk);
              var pTs = cachedTs !== null
                ? Promise.resolve(cachedTs)
                : gql('findTimestampsByEpisodeId(episodeId: "' + safeEpId + '") { at type { name } }', 'findTimestampsByEpisodeId')
                    .then(function (arr) {
                      if (arr) Cache.set(tsCk, arr, 24 * 3600 * 1000);
                      return arr;
                    });

              return pTs.then(function (ts) {
                if (!ts || !ts.length) return tryCand(idx + 1);
                var minAt = 0;
                for (var k = 0; k < ts.length; k++) {
                  if (ts[k] && ts[k].at < minAt) minAt = ts[k].at;
                }
                var dF = durDiff(epObj);
                var dAdj = dur > 0 ? Math.abs(((epObj.baseDuration || 0) - minAt) - dur) : dF;
                var shifted = dF > 60 && dAdj <= 5;
                var diff = shifted ? dAdj : dF;
                if (diff > 60) return tryCand(idx + 1);

                var shift = shifted ? -minAt : 0;
                var sorted = ts.slice().sort(function (a, b) { return (a.at || 0) - (b.at || 0); });
                var baseEnd = epObj.baseDuration ? (epObj.baseDuration + shift) : dur;
                var prio = (dur > 0 && diff <= 5) ? 240 : 100;

                var segs = [];
                var curType = null;
                var curStart = 0;
                for (var m = 0; m <= sorted.length; m++) {
                  var isEnd = (m === sorted.length);
                  var nextType = null;
                  if (!isEnd) {
                    var nm = (sorted[m].type && sorted[m].type.name ? sorted[m].type.name : '').toLowerCase();
                    if (nm.indexOf('intro') !== -1) nextType = 'intro';
                    else if (nm.indexOf('recap') !== -1) nextType = 'recap';
                    else if (nm.indexOf('credits') !== -1) nextType = 'credits';
                    else if (nm.indexOf('preview') !== -1) nextType = 'preview';
                  }
                  if (!isEnd && nextType === curType) continue;
                  var atTime = isEnd ? baseEnd : ((sorted[m].at || 0) + shift);
                  if (curType && (!isEnd || curType === 'credits' || curType === 'preview')) {
                    pushSeg(segs, curStart, atTime, curType, prio, 'AnimeSkip', 'skip');
                  }
                  curStart = atTime;
                  curType = nextType;
                }
                return { segments: segs, signal: segs.length ? (diff <= 5 ? 0.8 : 0.4) : 0, name: 'AnimeSkip' };
              });
            }
            return tryCand(0);
          });
        }).catch(function () { return { segments: [], signal: 0, name: 'AnimeSkip' }; });
      },

      kodik: function (meta, dur) {
        if (!meta.imdbId || !(dur > 0)) return Promise.resolve({ segments: [], signal: 0, name: 'Kodik' });
        var ep = meta.isMovie ? 1 : meta.episode;
        var sn = meta.isMovie ? -1 : meta.season;
        if (ep < 1) return Promise.resolve({ segments: [], signal: 0, name: 'Kodik' });

        return ARM.resolve(meta.imdbId, sn, ep, 'myanimelist').then(function (arm) {
          if (!arm || !arm.id) return { segments: [], signal: 0, name: 'Kodik' };
          var ck = 'kodik_' + arm.id + (meta.isMovie ? '' : '_' + arm.episode);
          var cached = Cache.get(ck);
          var pStr;

          if (cached !== null) {
            pStr = Promise.resolve(cached);
          } else {
            var u = 'https://kodik-api.com/get-player?token=447d179e875efe44217f20d1ee2146be&shikimoriID=' + arm.id;
            if (!meta.isMovie) u += '&episode=' + arm.episode;
            pStr = Net.getJson(u).then(function (j) {
              if (!j || !j.found || !j.link) return '';
              var iframeUrl = j.link.indexOf('http') === 0 ? j.link : ('https:' + j.link);
              if (!meta.isMovie) {
                iframeUrl += (iframeUrl.indexOf('?') !== -1 ? '&' : '?') + 'season=1&episode=' + arm.episode;
              }
              return Net.getText(iframeUrl, { preferNative: true }).then(function (html) {
                if (!html) return '';
                var idx = html.indexOf('parseSkipButton("');
                if (idx < 0) return '';
                var s0 = idx + 17;
                var s1 = html.indexOf('"', s0);
                var val = s1 > s0 ? html.substring(s0, s1) : '';
                Cache.set(ck, val, 24 * 3600 * 1000);
                return val;
              });
            }).catch(function () { return ''; });
          }

          return pStr.then(function (skipStr) {
            var segs = [];
            if (skipStr) {
              var parts = skipStr.split(',');
              for (var i = 0; i < parts.length; i++) {
                var dash = parts[i].indexOf('-');
                if (dash < 0) continue;
                var a = parseClock(parts[i].substring(0, dash));
                var b = parseClock(parts[i].substring(dash + 1));
                if (!isNaN(a) && !isNaN(b) && b <= dur + 5) {
                  pushSeg(segs, a, b, a < dur / 2 ? 'intro' : 'credits', 100, 'Kodik', 'skip');
                }
              }
            }
            return { segments: segs, signal: segs.length ? 0.4 : 0, name: 'Kodik' };
          });
        }).catch(function () { return { segments: [], signal: 0, name: 'Kodik' }; });
      },

      bilibili: function (meta, dur, title) {
        if (!title || meta.tmdbId == null || meta.season < 1 || meta.episode < 1) {
          return Promise.resolve({ segments: [], signal: 0, name: 'Bilibili' });
        }
        var epsCk = 'bili_eps_' + meta.tmdbId + '_' + meta.season;
        var cachedEps = Cache.get(epsCk);
        var pEps = cachedEps !== null
          ? Promise.resolve(cachedEps)
          : CN.wbiKey().then(function (wbi) {
              if (!wbi) return null;
              var wts = Math.floor(Date.now() / 1000);
              var cleanKw = title.replace(/[!'()*]/g, '');
              var qs = 'keyword=' + encodeURIComponent(cleanKw) + '&wts=' + wts;
              var url = 'https://api.bilibili.com/x/web-interface/wbi/search/all/v2?' + qs + '&w_rid=' + md5(qs + wbi);
              return Net.getJson(url, {
                preferNative: true,
                headers: { 'User-Agent': CN.UA, 'Referer': 'https://www.bilibili.com/' }
              }).then(function (j) {
                var blocks = j && j.data && Array.isArray(j.data.result) ? j.data.result : null;
                if (!blocks) return null;
                var suffixes = [];
                var epsList = [];
                for (var i = 0; i < blocks.length; i++) {
                  if (!blocks[i] || blocks[i].result_type !== 'media_bangumi' || !Array.isArray(blocks[i].data)) continue;
                  var items = blocks[i].data;
                  for (var q = 0; q < items.length; q++) {
                    var it = items[q];
                    if (!it || (it.media_type !== 1 && it.media_type !== 4) || !Array.isArray(it.eps)) continue;
                    var t = String(it.title || '').replace(/<[^>]+>/g, '').trim();
                    if (t.indexOf(title) === 0) {
                      suffixes.push(t.substring(title.length).trim());
                      epsList.push(it.eps);
                    }
                  }
                }
                return CN.matchSeason(suffixes, meta.tmdbId, meta.season).then(function (matched) {
                  var map = {};
                  if (matched) {
                    var arr = epsList[matched[0]];
                    var off = matched[1];
                    for (var k = 0; k < arr.length; k++) {
                      var epObj = arr[k];
                      if (!epObj || epObj.id == null) continue;
                      var n = parseInt(epObj.title, 10);
                      if (!isNaN(n) && n - off >= 1) map[n - off] = epObj.id;
                    }
                  }
                  Cache.set(epsCk, map, 24 * 3600 * 1000);
                  return map;
                });
              });
            }).catch(function () { return null; });

        return pEps.then(function (map) {
          var epId = map && map[meta.episode];
          if (!epId) return { segments: [], signal: 0, name: 'Bilibili' };
          var mCk = 'bili_m_' + epId;
          var cachedM = Cache.get(mCk);
          if (cachedM !== null) return CN.fromMarks(cachedM, dur, false, 'Bilibili');
          return Net.getJson('https://api.bilibili.com/pgc/player/web/playurl?ep_id=' + epId, {
            preferNative: true,
            headers: { 'User-Agent': CN.UA, 'Referer': 'https://www.bilibili.com/' }
          }).then(function (j) {
            if (!j || j.code !== 0 || !j.result) return { segments: [], signal: 0, name: 'Bilibili' };
            var res = j.result;
            var op0 = 0, op1 = 0, ed0 = 0, ed1 = 0;
            var clips = Array.isArray(res.clip_info_list) ? res.clip_info_list : [];
            for (var i = 0; i < clips.length; i++) {
              var cl = clips[i];
              if (!cl) continue;
              if (cl.clipType === 'CLIP_TYPE_OP') {
                op0 = toNum(cl.start) || 0;
                op1 = toNum(cl.end) || 0;
              } else if (cl.clipType === 'CLIP_TYPE_ED') {
                ed0 = toNum(cl.start) || 0;
                ed1 = toNum(cl.end) || 0;
              }
            }
            var marks = [(res.timelength || 0) / 1000, op0, op1, ed0, ed1];
            Cache.set(mCk, marks, 24 * 3600 * 1000);
            return CN.fromMarks(marks, dur, false, 'Bilibili');
          });
        }).catch(function () { return { segments: [], signal: 0, name: 'Bilibili' }; });
      },

      tencent: function (meta, dur, title, isAnim) {
        if (!title || !isAnim || meta.tmdbId == null || meta.season < 1 || meta.episode < 1) {
          return Promise.resolve({ segments: [], signal: 0, name: 'Tencent' });
        }
        var showCk = 'qq_show_' + meta.tmdbId;
        var cachedShow = Cache.get(showCk);
        var pShow = cachedShow !== null
          ? Promise.resolve(cachedShow)
          : Net.postJson(
              'https://pbaccess.video.qq.com/trpc.videosearch.mobile_search.MultiTerminalSearch/MbSearch?vplatform=2',
              { query: title, pagenum: 0, pagesize: 10, isneedQc: true, extraInfo: { multi_terminal_pc: '1' } },
              { 'Referer': 'https://v.qq.com/', 'Origin': 'https://v.qq.com', 'User-Agent': CN.UA },
              { preferNative: true }
            ).then(function (j) {
              var data = (j && j.ret === 0) ? j.data : null;
              if (!data) return null;
              var items = [];
              if (data.normalList && Array.isArray(data.normalList.itemList)) {
                items = items.concat(data.normalList.itemList);
              }
              if (Array.isArray(data.areaBoxList)) {
                for (var b = 0; b < data.areaBoxList.length; b++) {
                  if (data.areaBoxList[b] && Array.isArray(data.areaBoxList[b].itemList)) {
                    items = items.concat(data.areaBoxList[b].itemList);
                  }
                }
              }
              var out = [];
              var seenIds = {};
              for (var i = 0; i < items.length; i++) {
                var it = items[i];
                if (!it || !it.doc || !it.videoInfo) continue;
                if (it.doc.dataType !== 2 || it.videoInfo.videoType !== 3) continue;
                if (!Array.isArray(it.videoInfo.episodeSites) || !it.videoInfo.episodeSites.length) continue;
                var cid = String(it.doc.id || '');
                if (!cid || seenIds[cid]) continue;
                var t = String(it.videoInfo.title || '').replace(/<[^>]+>/g, '').trim();
                if (t.indexOf(title) === 0) {
                  seenIds[cid] = true;
                  out.push([t.substring(title.length).trim(), cid]);
                }
              }
              Cache.set(showCk, out, 24 * 3600 * 1000);
              return out;
            }).catch(function () { return null; });

        return pShow.then(function (pairs) {
          if (!pairs || !pairs.length) return { segments: [], signal: 0, name: 'Tencent' };
          var suffixes = [];
          for (var i = 0; i < pairs.length; i++) suffixes.push(pairs[i][0]);
          return CN.matchSeason(suffixes, meta.tmdbId, meta.season).then(function (matched) {
            if (!matched) return { segments: [], signal: 0, name: 'Tencent' };
            var cid = pairs[matched[0]][1];
            var targetEp = meta.episode + matched[1];
            var mCk = 'qq_m_' + cid + '_' + targetEp;
            var cachedM = Cache.get(mCk);
            if (cachedM !== null) {
              if (!cachedM.length || (dur > 0 && Math.abs(cachedM[0] - dur) > 60)) {
                return { segments: [], signal: 0, name: 'Tencent' };
              }
              return CN.fromMarks(cachedM, dur, true, 'Tencent');
            }

            var vCk = 'qq_vids_' + cid;
            var cachedV = Cache.get(vCk);
            var pVids = cachedV !== null
              ? Promise.resolve(cachedV)
              : Net.getText(
                  'https://union.video.qq.com/fcgi-bin/data?otype=json&tid=431&appid=20001238&appkey=6c03bbe9658448a4&idlist=' + encodeURIComponent(cid),
                  { preferNative: true }
                ).then(function (txt) {
                  var j = CN.parseJsonp(txt);
                  var vids = j && Array.isArray(j.results) && j.results[0] && j.results[0].fields &&
                    Array.isArray(j.results[0].fields.video_ids) ? j.results[0].fields.video_ids : [];
                  Cache.set(vCk, vids, 24 * 3600 * 1000);
                  return vids;
                });

            return pVids.then(function (vids) {
              if (!vids || !vids.length) return { segments: [], signal: 0, name: 'Tencent' };
              var startIdx = Math.max(0, Math.min(Math.max(0, vids.length - 30), targetEp - 10));
              var batch = vids.slice(startIdx, startIdx + 30);
              if (!batch.length) return { segments: [], signal: 0, name: 'Tencent' };

              return Net.getText(
                'https://union.video.qq.com/fcgi-bin/data?otype=json&tid=682&appid=20001238&appkey=6c03bbe9658448a4&idlist=' + encodeURIComponent(batch.join(',')),
                { preferNative: true }
              ).then(function (txt) {
                var j = CN.parseJsonp(txt);
                var list = j && Array.isArray(j.results) ? j.results : [];
                var found = null;
                for (var r = 0; r < list.length; r++) {
                  var f = list[r] && list[r].fields;
                  if (!f) continue;
                  if (Array.isArray(f.category_map) && f.category_map.length && !has(f.category_map, '\u6b63\u7247')) continue;
                  var epNum = parseInt(f.episode, 10);
                  if (epNum === targetEp) {
                    var d = toNum(f.duration) || 0;
                    var head = Math.max(0, toNum(f.head_time) || 0);
                    var tail = Math.max(0, toNum(f.tail_time) || 0);
                    found = [d, 0, head, (tail > 0 && tail < d) ? (d - tail) : 0, (tail > 0 && tail < d) ? d : 0];
                    break;
                  }
                }
                Cache.set(mCk, found || [], 24 * 3600 * 1000);
                if (!found || (dur > 0 && Math.abs(found[0] - dur) > 60)) {
                  return { segments: [], signal: 0, name: 'Tencent' };
                }
                return CN.fromMarks(found, dur, true, 'Tencent');
              });
            });
          });
        }).catch(function () { return { segments: [], signal: 0, name: 'Tencent' }; });
      },

      iqiyi: function (meta, dur, title) {
        if (!title || meta.tmdbId == null || meta.season < 1 || meta.episode < 1) {
          return Promise.resolve({ segments: [], signal: 0, name: 'iQIYI' });
        }
        var showCk = 'iqiyi_show_' + meta.tmdbId + '_' + meta.season;
        var cachedShow = Cache.get(showCk);
        var pShow = cachedShow !== null
          ? Promise.resolve(cachedShow)
          : Net.getJson(
              'https://mesh.if.iqiyi.com/portal/lw/search/homePageV3?key=' + encodeURIComponent(title) +
              '&current_page=1&mode=1&source=input&pcode=pcw_search&version=13.034.21571',
              { preferNative: true }
            ).then(function (j) {
              var tpls = j && j.data && Array.isArray(j.data.templates) ? j.data.templates : null;
              if (!tpls) return null;
              var suffixes = [];
              var aids = [];
              for (var i = 0; i < tpls.length; i++) {
                var a = tpls[i] && tpls[i].albumInfo;
                if (!a || a.siteId !== 'iqiyi') continue;
                if (String(a.channel || '').indexOf('\u52a8\u6f2b') !== 0) continue;
                var t = String(a.title || '').trim();
                if (t.indexOf(title) === 0 && a.qipuId != null) {
                  suffixes.push(t.substring(title.length).trim());
                  aids.push(a.qipuId);
                }
              }
              return CN.matchSeason(suffixes, meta.tmdbId, meta.season).then(function (matched) {
                var res = matched ? [aids[matched[0]], matched[1]] : [];
                Cache.set(showCk, res, 24 * 3600 * 1000);
                return res;
              });
            }).catch(function () { return null; });

        return pShow.then(function (pair) {
          if (!pair || pair.length < 2) return { segments: [], signal: 0, name: 'iQIYI' };
          var aid = pair[0];
          var targetEp = meta.episode + pair[1];
          var mCk = 'iqiyi_m_' + aid + '_' + targetEp;
          var cachedM = Cache.get(mCk);
          if (cachedM !== null) return CN.fromMarks(cachedM, dur, false, 'iQIYI');

          return Net.getJson(
            'https://pcw-api.iqiyi.com/albums/album/avlistinfo?aid=' + encodeURIComponent(aid) +
            '&page=' + targetEp + '&size=1',
            { preferNative: true }
          ).then(function (j) {
            var list = j && j.data && Array.isArray(j.data.epsodelist) ? j.data.epsodelist : null;
            var epObj = list && list[0];
            if (!epObj || epObj.order !== targetEp || !epObj.tvId) {
              Cache.set(mCk, [], 24 * 3600 * 1000);
              return { segments: [], signal: 0, name: 'iQIYI' };
            }
            var dN = parseClock(epObj.duration);
            if (isNaN(dN)) dN = 0;
            return Net.getJson('https://pcw-api.iqiyi.com/video/video/baseinfo/' + encodeURIComponent(epObj.tvId), {
              preferNative: true
            }).then(function (j2) {
              var d2 = j2 && j2.data;
              if (!d2) return { segments: [], signal: 0, name: 'iQIYI' };
              var st = Math.max(0, toNum(d2.startTime) || 0);
              var en = Math.max(0, toNum(d2.endTime) || 0);
              var marks = [dN, 0, st, en, en > 0 ? dN : 0];
              Cache.set(mCk, marks, 24 * 3600 * 1000);
              return CN.fromMarks(marks, dur, false, 'iQIYI');
            });
          });
        }).catch(function () { return { segments: [], signal: 0, name: 'iQIYI' }; });
      },

      _inflight: {},

      fetchAll: function (meta, dur, onPartial) {
        var self = this;
        var durRound = dur > 0 ? Math.round(dur / 5) * 5 : -1;
        var cacheKey = 'all5_' + (meta.imdbId || '') + '|' + (meta.tmdbId != null ? meta.tmdbId : '') +
          '|' + (meta.tvdbId != null ? meta.tvdbId : '') +
          '|' + (meta.isMovie ? 'm' : ('s' + meta.season + 'e' + meta.episode)) + '|' + durRound;

        var cached = Cache.get(cacheKey);
        if (cached !== null) {
          log('базы: из кэша, сегментов:', cached.length);
          return Promise.resolve(cached);
        }

        if (self._inflight[cacheKey]) {
          if (typeof onPartial === 'function') self._inflight[cacheKey].partials.push(onPartial);
          return self._inflight[cacheKey].promise;
        }

        var inflightRec = { partials: typeof onPartial === 'function' ? [onPartial] : [], promise: null };

        var pMeta = Promise.resolve(meta);
        if ((!meta.imdbId || meta.tvdbId == null) && meta.tmdbId != null) {
          pMeta = TMDB.getExternalIds(meta.tmdbId, meta.isMovie).then(function (ext) {
            if (ext) {
              if (!meta.imdbId && ext.imdbId) {
                meta.imdbId = ext.imdbId;
                log('TMDB -> IMDb:', ext.imdbId);
              }
              if (meta.tvdbId == null && ext.tvdbId != null) {
                meta.tvdbId = ext.tvdbId;
                log('TMDB -> TVDB:', ext.tvdbId);
              }
            }
            return meta;
          });
        } else if (meta.imdbId && meta.tmdbId == null) {
          pMeta = TMDB.getTmdbId(meta.imdbId, meta.isMovie).then(function (tmdb) {
            if (tmdb != null) {
              meta.tmdbId = tmdb;
              log('IMDb -> TMDB:', tmdb);
              return TMDB.getExternalIds(tmdb, meta.isMovie).then(function (ext) {
                if (ext && meta.tvdbId == null && ext.tvdbId != null) meta.tvdbId = ext.tvdbId;
                return meta;
              });
            }
            return meta;
          });
        }

        inflightRec.promise = pMeta.then(function (m) {
          var canSeries = m.season != null && m.episode != null;
          if (!(m.isMovie || canSeries)) return [];

          var mayBeAnime = has(m.genreIds, 16) || m.originalLanguage === 'ja' || (!(m.genreIds && m.genreIds.length) && !m.originalLanguage);
          var knownNonCn = !!(m.originalLanguage || (m.originCountry && m.originCountry.length)) &&
            m.originalLanguage !== 'zh' && !has(m.originCountry, 'CN');

          var tasks = [];
          if (m.tmdbId != null || m.tvdbId != null || m.imdbId) tasks.push(self.theintrodb(m));
          if (m.imdbId) {
            tasks.push(self.introdb(m));
            tasks.push(self.skipdb(m, dur));
            tasks.push(self.introhater(m));
            if (mayBeAnime) {
              tasks.push(self.aniskip(m, dur));
              tasks.push(self.animeskip(m, dur));
              if (dur > 0) tasks.push(self.kodik(m, dur));
            }
          }
          if (!knownNonCn && !m.isMovie && m.tmdbId != null && m.season >= 1 && m.episode >= 1) {
            var pCn = CN.originInfo(m);
            tasks.push(pCn.then(function (cn) {
              return cn ? self.bilibili(m, dur, cn.title) : { segments: [], signal: 0, name: 'Bilibili' };
            }));
            tasks.push(pCn.then(function (cn) {
              return (cn && cn.isAnim) ? self.tencent(m, dur, cn.title, true) : { segments: [], signal: 0, name: 'Tencent' };
            }));
            tasks.push(pCn.then(function (cn) {
              return cn ? self.iqiyi(m, dur, cn.title) : { segments: [], signal: 0, name: 'iQIYI' };
            }));
          }

          if (!tasks.length) return [];

          return new Promise(function (resolve) {
            var results = new Array(tasks.length);
            var finished = 0;
            var settled = false;
            var partialTimer = null;

            function finish() {
              if (settled) return;
              settled = true;
              clearTimeout(cutoff);
              if (partialTimer) { clearTimeout(partialTimer); partialTimer = null; }
              var picked = Consensus.pick(results);
              Cache.set(cacheKey, picked, picked.length ? Cache.ttlHit : Cache.ttlMiss);
              resolve(picked);
            }

            function emitPartial() {
              partialTimer = null;
              if (settled || !inflightRec.partials.length) return;
              var partial = Consensus.pick(results);
              if (partial.length) {
                for (var pi = 0; pi < inflightRec.partials.length; pi++) {
                  try { inflightRec.partials[pi](partial); } catch (e) {}
                }
              }
            }

            var cutoff = setTimeout(finish, 6000);

            for (var i = 0; i < tasks.length; i++) {
              (function (idx) {
                tasks[idx].then(function (res) {
                  results[idx] = res;
                  var hasSegs = !!(res && res.segments && res.segments.length);
                  if (hasSegs) log('база ' + res.name + ':', res.segments.length, 'сегм.');
                  finished++;
                  if (!settled && finished < tasks.length && hasSegs && inflightRec.partials.length && !partialTimer) {
                    partialTimer = setTimeout(emitPartial, 750);
                  }
                  if (finished >= tasks.length) finish();
                }, function () {
                  finished++;
                  if (finished >= tasks.length) finish();
                });
              })(i);
            }
          });
        }).then(function (res) {
          delete self._inflight[cacheKey];
          return res;
        }, function (err) {
          delete self._inflight[cacheKey];
          return [];
        });

        self._inflight[cacheKey] = inflightRec;
        return inflightRec.promise;
      }
    };

    var Consensus = {
      pick: function (sourceResults) {
        var byType = {};
        for (var i = 0; i < sourceResults.length; i++) {
          var sr = sourceResults[i];
          if (!sr || !sr.segments || !sr.segments.length) continue;
          for (var j = 0; j < sr.segments.length; j++) {
            var seg = sr.segments[j];
            if (!byType[seg.type]) byType[seg.type] = [];
            byType[seg.type].push({ seg: seg, signal: sr.signal || 0, srcIdx: i });
          }
        }

        var chosen = [];
        for (var t in byType) {
          if (!Object.prototype.hasOwnProperty.call(byType, t)) continue;
          var list = byType[t];
          if (!list.length) continue;

          list.sort(function (a, b) { return a.seg.start - b.seg.start; });

          var clusters = [];
          var k = 0;
          while (k < list.length) {
            var anchor = list[k].seg.start;
            var group = [];
            while (k < list.length && list[k].seg.start - anchor <= 30) {
              group.push(list[k]);
              k++;
            }

            var maxLen = 0;
            for (var g = 0; g < group.length; g++) {
              var s = group[g].seg;
              if (s.end < OPEN_END) maxLen = Math.max(maxLen, s.end - s.start);
            }

            var allVoters = {};
            var validVoters = {};
            var best = null;

            for (var g2 = 0; g2 < group.length; g2++) {
              var cand = group[g2];
              allVoters[cand.srcIdx] = true;
              if (cand.seg.end - cand.seg.start >= 0.25 * maxLen) {
                validVoters[cand.srcIdx] = true;
                if (!best ||
                  cand.seg.priority > best.seg.priority ||
                  (cand.seg.priority === best.seg.priority && cand.signal > best.signal)) {
                  best = cand;
                }
              }
            }

            if (best) {
              clusters.push({
                best: best,
                totalVoters: Object.keys(allVoters).length,
                validVoters: Object.keys(validVoters).length
              });
            }
          }

          if (!clusters.length) continue;

          var winIdx = 0;
          for (var c = 1; c < clusters.length; c++) {
            var A = clusters[c], B = clusters[winIdx];
            if (A.totalVoters > B.totalVoters ||
              (A.totalVoters === B.totalVoters && A.best.seg.priority > B.best.seg.priority) ||
              (A.totalVoters === B.totalVoters && A.best.seg.priority === B.best.seg.priority && A.best.signal > B.best.signal)) {
              winIdx = c;
            }
          }

          var winPrio = clusters[winIdx].best.seg.priority;
          var finIdx = -1;
          for (var c2 = 0; c2 < clusters.length; c2++) {
            if (clusters[c2].best.seg.priority !== winPrio) continue;
            if (finIdx < 0) { finIdx = c2; continue; }
            var X = clusters[c2], Y = clusters[finIdx];
            if (X.validVoters > Y.validVoters ||
              (X.validVoters === Y.validVoters && X.totalVoters > Y.totalVoters) ||
              (X.validVoters === Y.validVoters && X.totalVoters === Y.totalVoters && X.best.signal > Y.best.signal)) {
              finIdx = c2;
            }
          }

          var winner = clusters[finIdx];
          var ws = winner.best.seg;
          chosen.push({
            start: ws.start,
            end: ws.end,
            type: ws.type,
            category: ws.category,
            priority: ws.priority,
            source: ws.source + (winner.totalVoters >= 2 ? (' +' + (winner.totalVoters - 1)) : ''),
            agreed: winner.totalVoters >= 2,
            skipped: false,
            isEnding: false,
            reachesEnd: false
          });
        }

        chosen.sort(function (a, b) { return a.start - b.start; });
        return chosen;
      }
    };

    var Chapters = {
      RE_SUFFIX: /(\s+[-–—]\s.*|\s*[:(\[|/].*)$/,
      RE_OP: /^(nc)?op\s*\d*$/,
      RE_ED: /^(nc)?ed\s*\d*$/,
      RE_TAIL_NUM: /\s+\d+$/,

      DICT_INTRO: [
        'intro', 'opening', 'opening credits', 'opening titles', 'opening theme',
        'opening song', 'theme song', 'title sequence',
        'вступление', 'заставка', 'интро', 'опенинг', 'начальные титры',
        'вступ', 'інтро', 'опенінг', 'початкові титри'
      ],
      DICT_RECAP: [
        'recap', 'previously', 'previously on',
        'ранее', 'ранее в сериале', 'в предыдущих сериях', 'в предыдущей серии', 'краткое содержание',
        'раніше', 'раніше в серіалі', 'у попередніх серіях', 'у попередній серії'
      ],
      DICT_CREDITS: [
        'credits', 'end credits', 'ending credits', 'closing credits',
        'ending', 'ending theme', 'ending song', 'outro',
        'титры', 'финальные титры', 'конечные титры', 'эндинг',
        'титри', 'фінальні титри', 'кінцеві титри', 'ендінг'
      ],
      DICT_PREVIEW: [
        'preview', 'next episode', 'next episode preview', 'next time',
        'анонс', 'анонс следующей серии', 'в следующей серии', 'превью',
        'анонс наступної серії', 'у наступній серії'
      ],

      classify: function (title) {
        if (!title) return null;
        var s = String(title).trim().toLowerCase().replace(/\u0451/g, '\u0435');
        s = s.replace(this.RE_SUFFIX, '')
          .replace(/[_.-]/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        if (this.RE_OP.test(s)) return 'intro';
        if (this.RE_ED.test(s)) return 'credits';
        s = s.replace(this.RE_TAIL_NUM, '');
        if (has(this.DICT_INTRO, s)) return 'intro';
        if (has(this.DICT_RECAP, s)) return 'recap';
        if (has(this.DICT_CREDITS, s)) return 'credits';
        if (has(this.DICT_PREVIEW, s)) return 'preview';
        return null;
      },

      extract: function (video) {
        var result = { segments: [], boundaries: [] };
        if (!video || !video.textTracks) return result;

        try {
          for (var i = 0; i < video.textTracks.length; i++) {
            var tr = video.textTracks[i];
            if (!tr || tr.kind !== 'chapters') continue;
            if (tr.mode === 'disabled') {
              try { tr.mode = 'hidden'; } catch (e) {}
            }
            if (!tr.cues || !tr.cues.length) continue;

            for (var j = 0; j < tr.cues.length; j++) {
              var c = tr.cues[j];
              if (!c || c.startTime == null) continue;
              result.boundaries.push(c.startTime);
              if (c.endTime != null && c.endTime > c.startTime) {
                result.boundaries.push(c.endTime);
              }
              var type = this.classify(c.text);
              if (type) {
                var endT = (c.endTime != null && c.endTime > c.startTime)
                  ? c.endTime
                  : (j + 1 < tr.cues.length ? tr.cues[j + 1].startTime : OPEN_END);
                pushSeg(result.segments, c.startTime, endT, type, 300, 'Chapters', 'skip');
              }
            }
            if (result.boundaries.length) break;
          }
        } catch (e) { log('Chapters.extract:', e); }

        return result;
      }
    };

    var PayloadSegs = {
      parse: function (raw, actualDur) {
        if (!raw) return [];
        var data = raw;
        if (typeof data === 'string') {
          try { data = JSON.parse(data); } catch (e) { return []; }
        }
        var out = [];

        if (Array.isArray(data)) {
          for (var i = 0; i < data.length; i++) {
            var it = data[i];
            if (!it) continue;
            var t = String(it.type || 'intro').toLowerCase();
            if (t === 'post-credits' || t === 'post_credits') continue;
            var mapped = t === 'ad' ? 'ad'
              : (t === 'outro' || t === 'credits' || t === 'ending' ? 'credits'
              : (t === 'recap' ? 'recap' : (t === 'preview' ? 'preview' : 'intro')));
            pushSeg(out, it.start, it.end, mapped, 280, 'Lampac', mapped === 'ad' ? 'ad' : 'skip');
          }
          return out;
        }

        if (typeof data === 'object') {
          var scale = 1;
          var refDur = data.duration_ms ? (Number(data.duration_ms) / 1000) : 0;
          if (refDur > 60 && actualDur > 60) {
            var ratio = actualDur / refDur;
            if (ratio > 0.8 && ratio < 1.25) scale = ratio;
          }

          if (Array.isArray(data.skip)) {
            for (var s = 0; s < data.skip.length; s++) {
              var sk = data.skip[s];
              if (!sk) continue;
              var st = sk.type ? String(sk.type).toLowerCase() : 'unknown';
              if (st === 'outro' || st === 'ending') st = 'credits';
              pushSeg(out, sk.start * scale, sk.end * scale, st, 280, 'Lampac', 'skip');
            }
          }
          if (Array.isArray(data.ad)) {
            for (var a = 0; a < data.ad.length; a++) {
              var ad = data.ad[a];
              if (!ad) continue;
              pushSeg(out, ad.start * scale, ad.end * scale, 'ad', 300, 'Lampac', 'ad');
            }
          }
        }
        return out;
      }
    };

    var Pipeline = {
      snap: function (t, boundaries) {
        var best = t;
        var bestDiff = 3.0;
        for (var i = 0; i < boundaries.length; i++) {
          var diff = Math.abs(boundaries[i] - t);
          if (diff <= bestDiff) {
            bestDiff = diff;
            best = boundaries[i];
          }
        }
        return best;
      },

      build: function (baseSegs, chapterData, dur, skippedHistory) {
        var list = (baseSegs || []).slice();
        var chSegs = (chapterData && chapterData.segments) ? chapterData.segments : [];
        var bounds = (chapterData && chapterData.boundaries) ? chapterData.boundaries : [];

        if (bounds.length) {
          var snapped = [];
          for (var i = 0; i < list.length; i++) {
            var s = list[i];
            var a = this.snap(s.start, bounds);
            var b = s.end < OPEN_END ? this.snap(s.end, bounds) : s.end;
            if (b > a) {
              snapped.push({
                start: a, end: b, type: s.type, category: s.category,
                priority: s.priority, source: s.source, agreed: s.agreed,
                skipped: s.skipped, isEnding: false, reachesEnd: false
              });
            } else {
              snapped.push(s);
            }
          }
          list = snapped;
        }

        if (chSegs.length) {
          var chTypes = {};
          for (var c = 0; c < chSegs.length; c++) chTypes[chSegs[c].type] = true;

          var filtered = [];
          for (var j = 0; j < list.length; j++) {
            var seg = list[j];
            if (seg.category === 'ad') { filtered.push(seg); continue; }
            var overlaps = false;
            for (var c2 = 0; c2 < chSegs.length; c2++) {
              if (seg.start < chSegs[c2].end && chSegs[c2].start < seg.end) { overlaps = true; break; }
            }
            var effType = seg.type;
            if (effType === 'unknown' && dur > 0) {
              effType = seg.end >= dur * 0.75 ? 'credits' : 'intro';
            }
            if (!overlaps && !chTypes[effType]) filtered.push(seg);
          }
          list = filtered.concat(chSegs);
        }

        var out = [];
        var hasDur = dur > 0 && !isNaN(dur) && isFinite(dur);
        var maxIntroLen = hasDur ? Math.min(dur / 3, 600) : 600;
        var maxCreditsLen = hasDur ? Math.min(dur / 3, 1500) : 1500;

        for (var k = 0; k < list.length; k++) {
          var item = list[k];
          var st = Math.max(0, item.start);
          var en = hasDur ? Math.min(item.end, dur) : item.end;
          if (isNaN(st) || isNaN(en) || en <= st) continue;
          if (!hasDur && en >= 86400) continue;
          if (en - st < 3) continue;
          var capLen = (item.type === 'credits') ? maxCreditsLen : maxIntroLen;
          if (en - st > capLen) continue;

          var effT = item.type;
          if (effT === 'unknown' && hasDur) {
            effT = en >= dur * 0.75 ? 'credits' : 'intro';
          }

          var isEnding = hasDur && item.category === 'skip' && (effT === 'credits' || en >= dur * 0.75);
          var reachesEnd = hasDur && en >= dur - 1.5;

          var alreadySkipped = !!item.skipped;
          if (!alreadySkipped && skippedHistory && skippedHistory.length) {
            for (var h = 0; h < skippedHistory.length; h++) {
              var sh = skippedHistory[h];
              if (sh.type === effT && Math.abs(sh.start - st) <= 30) {
                alreadySkipped = true;
                break;
              }
            }
          }

          out.push({
            start: st,
            end: en,
            type: effT,
            category: item.category || 'skip',
            priority: item.priority || 100,
            source: item.source || '',
            agreed: !!item.agreed,
            skipped: alreadySkipped,
            isEnding: isEnding,
            reachesEnd: reachesEnd
          });
        }

        out.sort(function (a, b) { return a.start - b.start; });
        return out;
      }
    };

    var Subs = {
      find: function (video, extraUrls, cb) {
        var self = this;
        var urls = [];
        if (extraUrls && extraUrls.length) {
          for (var e = 0; e < extraUrls.length; e++) {
            if (extraUrls[e] && extraUrls[e].url) urls.push(extraUrls[e].url);
          }
        }
        try {
          if (video && video.textTracks) {
            for (var t = 0; t < video.textTracks.length; t++) {
              var tt = video.textTracks[t];
              if (tt.kind === 'chapters') continue;
              if (tt.cues && tt.cues.length > 4) {
                var cues = self.fromCues(tt.cues);
                if (cues) { cb(cues); return; }
              }
            }
          }
        } catch (err) {}

        function tryNext(idx) {
          if (idx >= urls.length) { cb(null); return; }
          Net.getText(urls[idx]).then(function (txt) {
            var cues = txt ? self.parse(txt) : null;
            if (cues) cb(cues); else tryNext(idx + 1);
          }).catch(function () { tryNext(idx + 1); });
        }
        if (urls.length) tryNext(0); else cb(null);
      },

      fromCues: function (cl) {
        var out = [];
        for (var i = 0; i < cl.length; i++) {
          var c = cl[i];
          if (c && c.startTime != null && c.endTime != null && c.endTime > c.startTime) {
            out.push({ start: c.startTime, end: c.endTime, text: c.text != null ? String(c.text) : '' });
          }
        }
        return out.length >= 5 ? out : null;
      },

      time: function (s) {
        var m = String(s).trim().match(/(?:(\d+):)?(\d{1,2}):(\d{2})[.,](\d{1,3})/);
        if (!m) return 0;
        return (m[1] ? parseInt(m[1], 10) : 0) * 3600 + parseInt(m[2], 10) * 60 +
          parseInt(m[3], 10) + parseInt((m[4] + '00').slice(0, 3), 10) / 1000;
      },

      parse: function (txt) {
        try {
          var blocks = String(txt).replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').split(/\n\n+/);
          var cues = [];
          var re = /(?:\d{1,2}:)?\d{1,2}:\d{2}[.,]\d{1,3}\s*-->\s*(?:\d{1,2}:)?\d{1,2}:\d{2}[.,]\d{1,3}/;
          for (var i = 0; i < blocks.length; i++) {
            var lines = blocks[i].split('\n');
            for (var j = 0; j < lines.length; j++) {
              if (re.test(lines[j])) {
                var p = lines[j].split('-->');
                var a = this.time(p[0]), b = this.time(p[1]);
                var t = lines.slice(j + 1).join(' ')
                  .replace(/<[^>]+>/g, ' ').replace(/\{[^}]+\}/g, ' ').replace(/\s+/g, ' ').trim();
                if (b > a) cues.push({ start: a, end: b, text: t });
                break;
              }
            }
          }
          return cues.length >= 5 ? cues : null;
        } catch (e) { return null; }
      },

      match: function (txt, list) {
        for (var i = 0; i < list.length; i++) if (txt.indexOf(list[i]) !== -1) return true;
        return false;
      },

      analyze: function (cues, dur, isMovie) {
        if (!cues || cues.length < 5) return [];
        cues.sort(function (a, b) { return a.start - b.start; });
        var segs = [];

        var kw = { recap: null, intro: null, credits: null };
        for (var i = 0; i < cues.length; i++) {
          var c = cues[i], txt = ' ' + (c.text || '').toLowerCase() + ' ';
          if (kw.intro == null && c.start < 300 && this.match(txt, SUB_KW.intro)) kw.intro = c.start;
          if (kw.recap == null && c.start < 60 && (c.text || '').length < 150 && this.match(txt, SUB_KW.recap)) {
            var e = c.end, j = i;
            while (j + 1 < cues.length && cues[j + 1].start - cues[j].end < 8 && cues[j + 1].start - c.start < 240) {
              j++; e = cues[j].end;
            }
            kw.recap = e;
          }
          if (kw.credits == null && dur && c.start > dur * 0.7 && (c.text || '').length < 60 && this.match(txt, SUB_KW.credits)) {
            kw.credits = c.start;
          }
        }

        var intro = null, best = 0, maxGap = isMovie ? 210 : 150;
        if (cues[0].start >= 15 && cues[0].start <= maxGap) {
          best = cues[0].start;
          intro = { start: 1, end: cues[0].start, high: false };
        }
        var lim = isMovie ? Math.min(360, Math.max(60, (dur || 0) * 0.2)) : 360;
        for (var q = 0; q < cues.length - 1; q++) {
          if (cues[q].end > lim) break;
          var g = cues[q + 1].start - cues[q].end;
          if (g >= 15 && g <= maxGap && g > best) {
            best = g;
            intro = { start: cues[q].end, end: cues[q + 1].start, high: false };
          }
        }
        if (intro && kw.intro != null && kw.intro >= intro.start - 5 && kw.intro <= intro.end + 5) intro.high = true;
        if (intro && (!isMovie || intro.high)) {
          pushSeg(segs, intro.start, intro.end, 'intro', 50, 'Subs', 'skip');
        }
        if (kw.recap != null && kw.recap >= 15 && kw.recap <= 240) {
          pushSeg(segs, 1, kw.recap, 'recap', 50, 'Subs', 'skip');
        }
        if (dur > 600) {
          var last = cues[cues.length - 1];
          if (kw.credits != null && kw.credits > dur * 0.7) {
            pushSeg(segs, kw.credits, dur, 'credits', 50, 'Subs', 'skip');
          } else if (!isMovie && dur - last.end >= 30 && dur - last.end <= 420) {
            pushSeg(segs, last.end, dur, 'credits', 50, 'Subs', 'skip');
          }
        }
        return segs;
      }
    };

    var UI = {
      el: null, undoEl: null, markersEl: null,
      visible: false, undoVisible: false, docked: false,
      _lastPress: 0, _suppressUntil: 0, _suppressCode: 0, _lastTimelineSig: '',
      _panelBound: false, _ctrlAdded: false,
      _briefTm: null, _autoTm: null, _undoTm: null,
      label: null, hint: null, undoText: null, undoHint: null,
      SKIPN: { enter: 'OK', space: 'Пробел', red: 'Красная', green: 'Зелёная', yellow: 'Жёлтая', blue: 'Синяя' },
      CANCELN: { back: 'Назад', red: 'Красную', green: 'Зелёную', yellow: 'Жёлтую', blue: 'Синюю' },

      css: function () {
        if (document.getElementById('skip-intro-v4-css')) return;
        var st = document.createElement('style');
        st.id = 'skip-intro-v4-css';
        st.textContent = [
          '.skip-intro-btn{position:absolute;right:40px;bottom:140px;display:none;align-items:center;max-width:calc(100% - 32px);box-sizing:border-box;padding:12px 18px;background:#1a1d24;border:2px solid #555;border-radius:6px;color:#fff;font-size:1em;font-family:inherit;font-weight:600;line-height:1.2;white-space:nowrap;cursor:pointer;z-index:99999;outline:none;user-select:none;-webkit-user-select:none;touch-action:manipulation;-webkit-tap-highlight-color:transparent}',
          '.skip-intro-btn.visible{display:flex}',
          '.skip-intro-btn.docked{bottom:225px}',
          '.skip-intro-btn:hover,.skip-intro-btn.focus{background:#2c3240;border-color:#fff}',
          '.skip-intro-btn .si-icon{width:18px;height:18px;flex:0 0 18px;margin-right:10px}',
          '.skip-intro-btn .si-label{overflow:hidden;text-overflow:ellipsis}',
          '.skip-intro-btn .si-hint{font-size:.74em;font-weight:400;color:#bbb;margin-left:12px;padding-left:12px;border-left:1px solid #444}',
          '.skip-intro-undo{position:absolute;right:40px;bottom:140px;display:none;align-items:center;max-width:calc(100% - 32px);box-sizing:border-box;padding:11px 16px;background:#1a1d24;border:2px solid #555;border-radius:6px;color:#fff;font-size:.94em;font-family:inherit;font-weight:500;white-space:nowrap;cursor:pointer;z-index:99998;outline:none;user-select:none;-webkit-user-select:none;touch-action:manipulation;-webkit-tap-highlight-color:transparent}',
          '.skip-intro-undo.visible{display:flex}',
          '.skip-intro-undo.docked{bottom:225px}',
          '.skip-intro-undo:hover,.skip-intro-undo.focus{background:#2c3240;border-color:#fff}',
          '.skip-intro-undo .si-undo-hint{font-size:.74em;font-weight:400;color:#bbb;margin-left:10px;padding-left:10px;border-left:1px solid #444}',
          '@media (max-width:900px),(max-height:520px){.skip-intro-btn,.skip-intro-undo{right:16px;bottom:88px;padding:10px 14px;font-size:.9em;min-height:40px}.skip-intro-btn.docked,.skip-intro-undo.docked{bottom:138px}}',
          '@media (max-height:440px){.skip-intro-btn,.skip-intro-undo{bottom:64px}.skip-intro-btn.docked,.skip-intro-undo.docked{bottom:108px}}',
          '@media (hover:none) and (pointer:coarse){.skip-intro-btn .si-hint,.skip-intro-undo .si-undo-hint{display:none}}',
          '.skip-intro-markers{position:absolute;left:0;top:0;right:0;bottom:0;pointer-events:none;z-index:1;overflow:hidden}',
          '.skip-intro-marker{position:absolute;top:0;bottom:0;min-width:3px;box-sizing:border-box}',
          '.skip-intro-marker.intro,.skip-intro-marker.recap,.skip-intro-marker.unknown{background:#6ea8fe}',
          '.skip-intro-marker.credits,.skip-intro-marker.preview{background:#a78bfa}',
          '.skip-intro-marker.ad{background:#ffc107}'
        ].join('\n');
        document.head.appendChild(st);
      },

      host: function () {
        return document.querySelector('.player') || document.body;
      },

      attach: function () {
        var h = this.host();
        if (this.el && this.el.parentNode !== h) h.appendChild(this.el);
        if (this.undoEl && this.undoEl.parentNode !== h) h.appendChild(this.undoEl);
      },

      debounce: function () {
        var n = Date.now();
        if (n - this._lastPress < 300) return false;
        this._lastPress = n;
        return true;
      },

      markSuppressed: function (code, ms) {
        this._suppressUntil = Date.now() + (ms || 550);
        this._suppressCode = code || 0;
      },

      isSuppressed: function (code) {
        if (Date.now() >= this._suppressUntil) return false;
        if (!this._suppressCode || !code) return true;
        return this._suppressCode === code ||
          (has(S.keyMap.enter, this._suppressCode) && has(S.keyMap.enter, code)) ||
          (this._suppressCode === 32 && code === 32);
      },

      getCtrlName: function () {
        try {
          if (window.Lampa && Lampa.Controller && typeof Lampa.Controller.enabled === 'function') {
            var en = Lampa.Controller.enabled();
            return (en && en.name) ? en.name : '';
          }
        } catch (e) {}
        return '';
      },

      isMenuFocused: function () {
        if (!this.isPanelVisible()) return false;
        var cn = this.getCtrlName();
        return cn === 'player_panel' || cn === 'player_rewind' || cn === 'player_footer' || cn === 'skip_intro_btn';
      },

      isNativeSkipVisible: function () {
        try {
          var el = document.querySelector('.player-skip');
          return !!(el && el.classList && !el.classList.contains('hide') && !el.classList.contains('player-skip--preview'));
        } catch (e) {}
        return false;
      },

      isNoRewind: function () {
        try {
          var p = document.querySelector('.player-panel');
          return !!(p && p.classList && p.classList.contains('panel--norewind'));
        } catch (e) {}
        return false;
      },

      isPanelVisible: function () {
        try {
          if (window.Lampa && Lampa.PlayerPanel && typeof Lampa.PlayerPanel.visibleStatus === 'function') {
            return !!Lampa.PlayerPanel.visibleStatus();
          }
        } catch (e) {}
        try {
          var p = document.querySelector('.player-panel');
          if (!p || !p.classList) return false;
          return p.classList.contains('panel--visible');
        } catch (e) {}
        return false;
      },

      bindPanelEvents: function () {
        if (this._panelBound) return;
        var self = this;
        try {
          if (window.Lampa && Lampa.PlayerPanel && Lampa.PlayerPanel.listener) {
            this._panelBound = true;
            Lampa.PlayerPanel.listener.follow('visible', function (e) {
              var vis = !!(e && e.status);
              if (!vis && self.getCtrlName() === 'skip_intro_btn') {
                self.blurButton(false);
              }
              C.onPanelChange(vis);
            });
          }
        } catch (e) {}
      },

      ensureController: function () {
        if (this._ctrlAdded) return;
        var self = this;
        try {
          if (window.Lampa && Lampa.Controller && typeof Lampa.Controller.add === 'function') {
            this._ctrlAdded = true;
            Lampa.Controller.add('skip_intro_btn', {
              toggle: function () {
                try {
                  var sels = document.querySelectorAll('.player-panel .selector.focus');
                  for (var i = 0; i < sels.length; i++) sels[i].classList.remove('focus');
                } catch (e) {}
                if (self.el) self.el.classList.remove('focus');
                if (self.undoEl) self.undoEl.classList.remove('focus');
                if (self.visible && self.el) self.el.classList.add('focus');
                else if (self.undoVisible && self.undoEl) self.undoEl.classList.add('focus');
                try {
                  if (Lampa.PlayerPanel && typeof Lampa.PlayerPanel.reveal === 'function') {
                    Lampa.PlayerPanel.reveal();
                  }
                } catch (e) {}
              },
              enter: function () {
                if (self.visible && self.el && typeof self.el._skip === 'function') {
                  self.blurButton(false);
                  self.el._skip();
                } else if (self.undoVisible && self.undoEl && typeof self.undoEl._undo === 'function') {
                  self.blurButton(false);
                  self.undoEl._undo();
                } else {
                  self.blurButton(true);
                }
              },
              down: function () { self.blurButton(true); },
              left: function () { self.blurButton(true); },
              right: function () { self.blurButton(true); },
              up: function () { self.closePanelToPlayer(); },
              back: function () { self.closePanelToPlayer(); },
              gone: function () {
                if (self.el) self.el.classList.remove('focus');
                if (self.undoEl) self.undoEl.classList.remove('focus');
              }
            });
          }
        } catch (e) {}
      },

      focusButton: function () {
        if (!this.visible && !this.undoVisible) return false;
        this.ensureController();
        try {
          if (window.Lampa && Lampa.Controller && typeof Lampa.Controller.toggle === 'function') {
            Lampa.Controller.toggle('skip_intro_btn');
            return true;
          }
        } catch (e) {}
        return false;
      },

      blurButton: function (toPanel) {
        if (this.el) this.el.classList.remove('focus');
        if (this.undoEl) this.undoEl.classList.remove('focus');
        if (this.getCtrlName() !== 'skip_intro_btn') return;
        try {
          if (window.Lampa && Lampa.Controller && typeof Lampa.Controller.toggle === 'function') {
            if (toPanel && this.isPanelVisible()) {
              Lampa.Controller.toggle(this.isNoRewind() ? 'player_panel' : 'player_rewind');
            } else {
              Lampa.Controller.toggle('player');
            }
          }
        } catch (e) {}
      },

      closePanelToPlayer: function () {
        if (this.el) this.el.classList.remove('focus');
        if (this.undoEl) this.undoEl.classList.remove('focus');
        try {
          if (window.Lampa && Lampa.PlayerPanel && typeof Lampa.PlayerPanel.toPlayer === 'function') {
            Lampa.PlayerPanel.toPlayer();
            return;
          }
          if (window.Lampa && Lampa.Controller && typeof Lampa.Controller.toggle === 'function') {
            Lampa.Controller.toggle('player');
          }
        } catch (e) {}
      },

      setDocked: function (isDocked) {
        var d = !!isDocked;
        if (this.docked === d) return;
        this.docked = d;
        if (this.el) {
          if (d) this.el.classList.add('docked');
          else this.el.classList.remove('docked');
        }
        if (this.undoEl) {
          if (d) this.undoEl.classList.add('docked');
          else this.undoEl.classList.remove('docked');
        }
      },

      isUpKey: function (code, ev) {
        if (code === 38 || code === 19) return true;
        return !!(ev && (ev.key === 'ArrowUp' || ev.code === 'ArrowUp'));
      },

      isSpaceKey: function (code, ev) {
        if (code === 32) return true;
        if (ev) {
          var k = ev.key || '';
          var c = ev.code || '';
          if (k === ' ' || k === 'Spacebar' || c === 'Space') return true;
        }
        return false;
      },

      isSkipKey: function (code, ev) {
        var pref = S.f('skip_intro_key_skip', 'enter');
        var sk = S.skipKeys();
        if (has(sk, code)) return true;
        if (pref === 'enter') {
          if (this.isSpaceKey(code, ev)) return true;
          if (ev) {
            var k = ev.key || '';
            var c = ev.code || '';
            if (k === 'Enter' || k === 'Accept' || k === 'Select' || c === 'Enter' || c === 'NumpadEnter') return true;
          }
        } else if (pref === 'space') {
          if (this.isSpaceKey(code, ev)) return true;
        }
        return false;
      },

      isOkKey: function (code, ev) {
        if (has(S.keyMap.enter, code)) return true;
        if (ev) {
          var k = ev.key || '';
          var c = ev.code || '';
          if (k === 'Enter' || k === 'Accept' || k === 'Select' || c === 'Enter' || c === 'NumpadEnter') return true;
        }
        return false;
      },

      isCancelKey: function (code, ev) {
        var ck = S.cancelKeys();
        if (has(ck, code)) return true;
        if (ev && S.f('skip_intro_key_cancel', 'back') === 'back') {
          var k = ev.key || '';
          if (k === 'Escape' || k === 'Backspace' || k === 'GoBack' || k === 'BrowserBack') return true;
        }
        return false;
      },

      create: function () {
        if (this.el) return;
        var self = this;
        this.css();
        this.bindPanelEvents();
        this.ensureController();

        function stopEv(ev) {
          if (!ev) return;
          try { ev.preventDefault(); } catch (x) {}
          try { ev.stopPropagation(); } catch (x) {}
          try { if (ev.stopImmediatePropagation) ev.stopImmediatePropagation(); } catch (x) {}
        }

        function shieldPointer(node, actionFn) {
          var blockEvs = ['mousedown', 'mouseup', 'pointerdown', 'pointerup'];
          for (var i = 0; i < blockEvs.length; i++) {
            node.addEventListener(blockEvs[i], function (e) {
              try { e.stopPropagation(); } catch (x) {}
              try { if (e.stopImmediatePropagation) e.stopImmediatePropagation(); } catch (x) {}
            }, true);
          }
          node.addEventListener('touchstart', function (e) {
            try { e.stopPropagation(); } catch (x) {}
            try { if (e.stopImmediatePropagation) e.stopImmediatePropagation(); } catch (x) {}
            var t = e.touches && e.touches[0];
            node._tX = t ? t.clientX : 0;
            node._tY = t ? t.clientY : 0;
          }, true);
          node.addEventListener('touchend', function (e) {
            stopEv(e);
            var t = e.changedTouches && e.changedTouches[0];
            var dx = t ? Math.abs(t.clientX - (node._tX || 0)) : 0;
            var dy = t ? Math.abs(t.clientY - (node._tY || 0)) : 0;
            if (dx < 25 && dy < 25) actionFn();
          }, true);
          node.addEventListener('click', function (e) {
            stopEv(e);
            actionFn();
          }, true);
        }

        var b = document.createElement('div');
        b.className = 'skip-intro-btn';
        b.innerHTML = '<svg class="si-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5l7 7-7 7"></path><path d="M13 5l7 7-7 7"></path></svg>';

        this.label = document.createElement('span');
        this.label.className = 'si-label';
        b.appendChild(this.label);

        this.hint = document.createElement('span');
        this.hint.className = 'si-hint';
        b.appendChild(this.hint);

        b._skip = function () {
          if (!self.visible || !self.debounce()) return;
          if (typeof b._onSkip === 'function') b._onSkip();
        };
        b._cancel = function () {
          if (!self.visible || !self.debounce()) return;
          if (typeof b._onCancel === 'function') b._onCancel();
        };
        shieldPointer(b, function () { b._skip(); });

        var u = document.createElement('div');
        u.className = 'skip-intro-undo';

        this.undoText = document.createElement('span');
        u.appendChild(this.undoText);

        this.undoHint = document.createElement('span');
        this.undoHint.className = 'si-undo-hint';
        u.appendChild(this.undoHint);

        u._undo = function () {
          if (!self.undoVisible || !self.debounce()) return;
          if (typeof u._onUndo === 'function') u._onUndo();
        };
        shieldPointer(u, function () { u._undo(); });

        function handleKey(code, ev, isUp) {
          if (self.isSuppressed(code)) {
            stopEv(ev);
            return true;
          }

          if (!self.visible && !self.undoVisible) return false;

          if (ev && ev.repeat && (self.isOkKey(code, ev) || self.isSkipKey(code, ev) || self.isSpaceKey(code, ev))) {
            stopEv(ev);
            return true;
          }

          var ctrl = self.getCtrlName();
          var panelVis = self.isPanelVisible();

          if (ctrl === 'player_skip') return false;

          if (ctrl === 'skip_intro_btn') {
            if (self.isOkKey(code, ev) || self.isSkipKey(code, ev) || self.isSpaceKey(code, ev)) {
              stopEv(ev);
              if (!isUp) {
                self.markSuppressed(code, 550);
                self.blurButton(false);
                if (self.visible) b._skip();
                else if (self.undoVisible) u._undo();
              }
              return true;
            }
            return false;
          }

          if (panelVis && (ctrl === 'player_panel' || ctrl === 'player_rewind' || ctrl === 'player_footer')) {
            if (self.isUpKey(code, ev) &&
              (ctrl === 'player_rewind' || (ctrl === 'player_panel' && self.isNoRewind()))) {
              stopEv(ev);
              if (!isUp) {
                self.markSuppressed(code, 250);
                self.focusButton();
              }
              return true;
            }
            return false;
          }

          if (self.visible) {
            if (self.isSkipKey(code, ev)) {
              stopEv(ev);
              if (!isUp) {
                self.markSuppressed(code, 550);
                b._skip();
              }
              return true;
            }
            if (b._withCancel && self.isCancelKey(code, ev)) {
              stopEv(ev);
              if (!isUp) {
                self.markSuppressed(code, 550);
                b._cancel();
              }
              return true;
            }
          } else if (self.undoVisible) {
            if (self.isOkKey(code, ev) || self.isSkipKey(code, ev) || self.isCancelKey(code, ev)) {
              stopEv(ev);
              if (Date.now() < (self._undoReadyAt || 0)) return true;
              if (!isUp) {
                self.markSuppressed(code, 550);
                u._undo();
              }
              return true;
            }
          }
          return false;
        }

        function onDomKey(isUp) {
          return function (e) {
            var tag = e.target && e.target.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA') return;
            handleKey(e.keyCode || e.which || 0, e, isUp);
          };
        }

        window.addEventListener('keydown', onDomKey(false), true);
        window.addEventListener('keypress', onDomKey(true), true);
        window.addEventListener('keyup', onDomKey(true), true);

        try {
          if (Lampa.Keypad && Lampa.Keypad.listener) {
            Lampa.Keypad.listener.follow('keydown', function (e) {
              if (!e) return;
              handleKey(e.code || (e.event && e.event.keyCode) || 0, e.event, false);
            });
            Lampa.Keypad.listener.follow('keyup', function (e) {
              if (!e) return;
              handleKey(e.code || (e.event && e.event.keyCode) || 0, e.event, true);
            });
          }
        } catch (e) {}

        this.el = b;
        this.undoEl = u;
        this.attach();
      },

      stopTimers: function () {
        if (this._briefTm) { clearTimeout(this._briefTm); this._briefTm = null; }
        if (this._autoTm) { clearTimeout(this._autoTm); this._autoTm = null; }
      },

      startBriefTimer: function (onDone) {
        if (this._briefTm) { clearTimeout(this._briefTm); this._briefTm = null; }
        var self = this;
        this._briefTm = setTimeout(function () {
          self._briefTm = null;
          var inMenu = self.isMenuFocused();
          if (typeof onDone === 'function') onDone(inMenu);
          if (!inMenu) self.hide();
        }, S.briefSec() * 1000);
      },

      show: function (label, brief, onSkip, onBriefDone) {
        this.create();
        this.hideUndo();
        this.stopTimers();
        this.el._onSkip = onSkip || null;
        this.el._onCancel = null;
        this.el._withCancel = false;
        this.label.textContent = label || LABELS.intro;
        var k = S.f('skip_intro_key_skip', 'enter');
        this.hint.textContent = this.SKIPN[k] || 'OK';
        this.attach();
        this.visible = true;
        this.setDocked(this.isPanelVisible());
        this.el.classList.add('visible');

        if (brief) {
          this.startBriefTimer(onBriefDone);
        }
      },

      showDocked: function (label, onSkip) {
        this.create();
        this.hideUndo();
        this.stopTimers();
        this.el._onSkip = onSkip || null;
        this.el._onCancel = null;
        this.el._withCancel = false;
        this.label.textContent = label || LABELS.intro;
        var k = S.f('skip_intro_key_skip', 'enter');
        this.hint.textContent = this.SKIPN[k] || 'OK';
        this.attach();
        this.visible = true;
        this.setDocked(true);
        this.el.classList.add('visible');
      },

      showAuto: function (label, onSkip, onCancel) {
        this.create();
        this.hideUndo();
        this.stopTimers();
        this.el._onSkip = onSkip || null;
        this.el._onCancel = onCancel || null;
        this.el._withCancel = true;
        this.label.textContent = label || LABELS.intro;
        var k = S.f('skip_intro_key_cancel', 'back');
        this.hint.textContent = (this.CANCELN[k] || 'Назад') + ' — отмена';
        this.attach();
        this.visible = true;
        this.setDocked(this.isPanelVisible());
        this.el.classList.add('visible');

        var self = this;
        var scheduleAuto = function (delay) {
          self._autoTm = setTimeout(function () {
            self._autoTm = null;
            if (!self.visible || !self.el || typeof self.el._onSkip !== 'function') return;
            if (C.video && C.video.paused && !C.video.ended) {
              scheduleAuto(1000);
              return;
            }
            self.el._onSkip();
          }, delay);
        };
        scheduleAuto(4000);
      },

      showUndo: function (fromSec, onUndo) {
        if (!S.undoEnabled()) return;
        this.create();
        this.hide();
        this.hideUndo();
        this.undoText.textContent = 'Вернуться к ' + fmtTime(fromSec);
        this.undoHint.textContent = 'OK';
        this.undoEl._onUndo = onUndo || null;
        this.attach();
        this._undoReadyAt = Date.now() + 900;
        this.undoVisible = true;
        this.setDocked(this.isPanelVisible());
        this.undoEl.classList.add('visible');

        var self = this;
        this._undoTm = setTimeout(function () {
          self._undoTm = null;
          self.hideUndo();
        }, S.briefSec() * 1000);
      },

      hideUndo: function () {
        if (this._undoTm) { clearTimeout(this._undoTm); this._undoTm = null; }
        this._undoReadyAt = 0;
        this.undoVisible = false;
        if (this.undoEl) this.undoEl.classList.remove('visible', 'focus');
        if (!this.visible && this.getCtrlName() === 'skip_intro_btn') {
          this.blurButton(true);
        }
      },

      hide: function () {
        this.stopTimers();
        this.visible = false;
        if (this.el) this.el.classList.remove('visible', 'focus');
        if (!this.undoVisible && this.getCtrlName() === 'skip_intro_btn') {
          this.blurButton(true);
        }
      },

      findTimelineBar: function () {
        var sels = [
          '.player-panel__timeline .time-line',
          '.player-panel .time-line',
          '.player .time-line',
          '.player-panel__timeline'
        ];
        for (var i = 0; i < sels.length; i++) {
          var el = document.querySelector(sels[i]);
          if (el) return el;
        }
        return null;
      },

      renderTimeline: function (segs, dur) {
        var bar = this.findTimelineBar();
        if (!S.timeline() || !segs || !segs.length || !(dur > 0) || !bar) {
          if (this.markersEl && this.markersEl.parentNode) {
            this.markersEl.parentNode.removeChild(this.markersEl);
            this.markersEl = null;
          }
          this._lastTimelineSig = '';
          return;
        }

        var parts = [Math.round(dur * 10)];
        for (var s0 = 0; s0 < segs.length; s0++) {
          if (!S.typeOn(segs[s0].type)) continue;
          parts.push(segs[s0].type + ':' + segs[s0].start.toFixed(2) + '-' + segs[s0].end.toFixed(2));
        }
        var sig = parts.join('|');
        if (this.markersEl && this.markersEl.parentNode === bar && this._lastTimelineSig === sig) return;

        if (this.markersEl && this.markersEl.parentNode) {
          this.markersEl.parentNode.removeChild(this.markersEl);
          this.markersEl = null;
        }

        this.css();
        var wrap = document.createElement('div');
        wrap.className = 'skip-intro-markers';
        for (var i = 0; i < segs.length; i++) {
          var s = segs[i];
          if (!S.typeOn(s.type)) continue;
          var st = Math.max(0, Math.min(dur, s.start));
          var en = Math.max(st, Math.min(dur, s.end));
          if (en <= st) continue;
          var left = (st / dur) * 100;
          var width = Math.min(100 - left, ((en - st) / dur) * 100);
          var m = document.createElement('div');
          var cls = s.category === 'ad' ? 'ad' : (s.type || 'intro');
          m.className = 'skip-intro-marker ' + cls;
          m.style.left = left.toFixed(4) + '%';
          m.style.width = width.toFixed(4) + '%';
          wrap.appendChild(m);
        }
        if (!bar._siPosChecked) {
          bar._siPosChecked = true;
          try {
            if (window.getComputedStyle && getComputedStyle(bar).position === 'static') {
              bar.style.position = 'relative';
            }
          } catch (e) {}
        }
        bar.appendChild(wrap);
        this.markersEl = wrap;
        this._lastTimelineSig = sig;
      }
    };

    var Meta = {
      parseTitleEp: function (title) {
        if (!title) return null;
        var s = String(title);
        var m = s.match(/[Ss](\d{1,2})[\s._-]*[Ee](\d{1,3})/) ||
          s.match(/(\d{1,2})\s*[xXхХ]\s*(\d{1,3})/) ||
          s.match(/(\d{1,2})\s*(?:сезон|season)[^\d]{1,12}(\d{1,3})\s*(?:серия|серія|ep|episode)/i) ||
          s.match(/(?:сезон|season)\s*(\d{1,2})[^\d]{1,12}(?:серия|серія|ep|episode)\s*(\d{1,3})/i);
        if (!m) return null;
        var sn = toInt(m[1]), ep = toInt(m[2]);
        return (sn >= 1 && ep >= 1) ? { season: sn, episode: ep } : null;
      },

      resolve: function (payload) {
        var r = {
          season: null, episode: null, tvId: null, tmdbId: null, tvdbId: null, imdbId: null,
          cardId: null, cardTv: false, tvMarks: 0, movieMarks: 0, title: '', subs: [], rawSegments: null,
          originalLanguage: '', originCountry: [], originalName: '', genreIds: []
        };
        var seen = [];
        var cands = [];
        var pd = null;

        try {
          if (window.Lampa && Lampa.Player && typeof Lampa.Player.playdata === 'function') {
            pd = Lampa.Player.playdata();
            if (pd && typeof pd === 'object') cands.push(pd);
          }
        } catch (e) {}

        try {
          if (window.Lampa && Lampa.Player) {
            var pl = typeof Lampa.Player.playlist === 'function' ? Lampa.Player.playlist() : null;
            if (pl && pl.length) {
              var it = null;
              if (Lampa.PlayerPlaylist && typeof Lampa.PlayerPlaylist.position === 'function') {
                var pos = Lampa.PlayerPlaylist.position();
                if (typeof pos === 'number' && pl[pos]) it = pl[pos];
              }
              if (!it && typeof Lampa.Player.played === 'function') {
                var pi = Lampa.Player.played();
                it = typeof pi === 'number' ? (pl[pi] || null) : (pi && typeof pi === 'object' ? pi : null);
              }
              if (!it && pd && pd.url) {
                for (var p0 = 0; p0 < pl.length; p0++) {
                  if (pl[p0] && pl[p0].url === pd.url) { it = pl[p0]; break; }
                }
              }
              if (it) cands.push(it);
            }
          }
        } catch (e) {}

        if (payload) cands.push(payload);

        try {
          if (window.Lampa && Lampa.Activity && typeof Lampa.Activity.active === 'function') {
            var a = Lampa.Activity.active();
            if (a) {
              var w = {};
              if (a.movie) w.movie = a.movie;
              if (a.card) w.card = a.card;
              if (a.season != null) w.season = a.season;
              if (a.episode != null) w.episode = a.episode;
              cands.push(w);
            }
          }
        } catch (e) {}

        for (var i = 0; i < cands.length; i++) this.scan(cands[i], 0, r, seen);

        if ((r.season == null || r.episode == null) && r.title) {
          var parsedEp = this.parseTitleEp(r.title);
          if (parsedEp) {
            if (r.season == null) r.season = parsedEp.season;
            if (r.episode == null) r.episode = parsedEp.episode;
          }
        }

        var hasEp = r.season != null && r.episode != null && r.season >= 1 && r.episode >= 1;
        var isTv = hasEp || (r.tvMarks > 0 && r.movieMarks === 0) || (r.cardTv && r.movieMarks === 0);
        var isMovie = !isTv;

        var tmdb = isTv
          ? (r.tvId != null ? r.tvId : (r.tmdbId != null ? r.tmdbId : r.cardId))
          : (r.tmdbId != null ? r.tmdbId : (r.cardId != null ? r.cardId : r.tvId));

        var meta = {
          tmdbId: tmdb,
          tvdbId: r.tvdbId != null ? r.tvdbId : null,
          imdbId: r.imdbId || null,
          season: isMovie ? null : r.season,
          episode: isMovie ? null : r.episode,
          isMovie: isMovie,
          title: r.title || '',
          trackable: !!(tmdb != null || r.tvdbId != null || r.imdbId),
          subs: r.subs,
          rawSegments: r.rawSegments,
          originalLanguage: r.originalLanguage,
          originCountry: r.originCountry,
          originalName: r.originalName,
          genreIds: r.genreIds
        };

        log('мета:', meta.isMovie ? 'фильм' : ('S' + meta.season + 'E' + meta.episode),
          '| tmdb:', meta.tmdbId, '| tvdb:', meta.tvdbId, '| imdb:', meta.imdbId,
          meta.rawSegments ? '| +segments' : '');
        return meta;
      },

      scan: function (node, depth, r, seen) {
        if (!node || typeof node !== 'object' || depth > 3 || node.nodeType || seen.length > 90) return;
        if (seen.indexOf(node) !== -1) return;
        seen.push(node);

        if (Array.isArray(node)) {
          for (var i = 0; i < node.length && i < 30; i++) this.scan(node[i], depth + 1, r, seen);
          return;
        }

        var hasPlayShape = !!(node.url || node.title || node.quality || node.timeline);
        if (r.season == null) {
          var sRaw = node.season != null ? node.season : (node.season_number != null ? node.season_number : (hasPlayShape ? node.s : null));
          var s = toInt(sRaw);
          if (s != null && s >= 1) r.season = s;
        }
        if (r.episode == null) {
          var eRaw = node.episode != null ? node.episode : (node.episode_number != null ? node.episode_number : (hasPlayShape ? node.e : null));
          var ep = toInt(eRaw);
          if (ep != null && ep >= 1) r.episode = ep;
        }
        if (r.tvId == null && node.tv_id != null) { var tv = toInt(node.tv_id); if (tv != null) r.tvId = tv; }
        if (r.tmdbId == null && node.tmdb_id != null) { var tm = toInt(node.tmdb_id); if (tm != null) r.tmdbId = tm; }
        if (r.tvdbId == null && node.tvdb_id != null) { var td = toInt(node.tvdb_id); if (td != null) r.tvdbId = td; }
        if (r.imdbId == null && typeof node.imdb_id === 'string' && node.imdb_id.indexOf('tt') === 0) r.imdbId = node.imdb_id;
        if (r.rawSegments == null && node.segments) r.rawSegments = node.segments;

        if (node.number_of_seasons != null && toInt(node.number_of_seasons) > 0) r.tvMarks++;
        if (node.first_air_date || node.original_name || node.last_episode_to_air || node.next_episode_to_air) r.tvMarks++;
        if (node.seasons && Array.isArray(node.seasons) && node.seasons.length) r.tvMarks++;
        if (node.release_date || node.original_title) r.movieMarks++;

        var epLike = node.episode_number != null || node.season_number != null || node.still_path != null;
        if (r.cardId == null && node.id != null && !node.url && !epLike &&
          (node.title || node.name || node.original_title || node.original_name) &&
          (node.poster_path || node.backdrop_path || node.release_date || node.first_air_date ||
            node.number_of_seasons || node.original_title || node.original_name)) {
          var cid = toInt(node.id);
          if (cid != null) {
            r.cardId = cid;
            r.cardTv = !!(node.number_of_seasons || node.first_air_date || node.original_name ||
              node.last_episode_to_air || node.next_episode_to_air);
          }
        }

        if (!r.title) r.title = node.title || node.name || '';
        if (!r.originalLanguage && typeof node.original_language === 'string') r.originalLanguage = node.original_language;
        if (!r.originalName && typeof node.original_name === 'string') r.originalName = node.original_name;
        if (!r.originCountry.length && Array.isArray(node.origin_country) && node.origin_country.length) {
          r.originCountry = node.origin_country.slice();
        }
        if (!r.genreIds.length) {
          if (Array.isArray(node.genre_ids) && node.genre_ids.length) {
            for (var gi = 0; gi < node.genre_ids.length; gi++) {
              var gn = toInt(node.genre_ids[gi]);
              if (gn != null) r.genreIds.push(gn);
            }
          } else if (Array.isArray(node.genres) && node.genres.length) {
            for (var gi2 = 0; gi2 < node.genres.length; gi2++) {
              var gn2 = node.genres[gi2] && toInt(node.genres[gi2].id);
              if (gn2 != null) r.genreIds.push(gn2);
            }
          }
        }

        var sk = ['customSubs', 'subtitles', 'subs', 'subtitle'];
        for (var q = 0; q < sk.length; q++) {
          var sv = node[sk[q]];
          if (sv && typeof sv === 'object') {
            var arr2 = Array.isArray(sv) ? sv : [sv];
            for (var w2 = 0; w2 < arr2.length && r.subs.length < 20; w2++) {
              if (arr2[w2] && arr2[w2].url) r.subs.push(arr2[w2]);
            }
          }
        }

        for (var k in node) {
          if (!Object.prototype.hasOwnProperty.call(node, k)) continue;
          if (k === 'segments') continue;
          var v = node[k];
          if (v && typeof v === 'object') this.scan(v, depth + 1, r, seen);
        }
      }
    };

    var C = {
      video: null, src: '', meta: null, metaKey: '', payload: null,
      rawDbSegs: [], subSegs: [], payloadSegs: [], segs: [], skippedHistory: [],
      dismissed: {}, briefShown: {}, activeKey: null, lastUndo: null,
      onTime: null, onDur: null, activeMode: null, playerActive: false,
      subsTried: false, fetchedDur: 0, _fetchGen: 0, _fetchTimer: null, _durTimer: null,
      _startTimer: null, _switchTimer: null,
      _tickIv: null,

      metaSig: function (m) {
        if (!m) return '';
        return (m.tmdbId != null ? m.tmdbId : '') + '|' + (m.imdbId || '') + '|' +
          (m.isMovie ? 'm' : ('s' + m.season + 'e' + m.episode));
      },

      validDur: function (v) {
        if (!v) return 0;
        var d = v.duration;
        return (d >= 60 && isFinite(d)) ? d : 0;
      },

      startWatchdog: function () {
        if (this._tickIv) return;
        var self = this;
        this._tickIv = setInterval(function () { self.tick(); }, 2500);
      },

      stopWatchdog: function () {
        if (this._tickIv) { clearInterval(this._tickIv); this._tickIv = null; }
      },

      findVideo: function () {
        try {
          if (window.Lampa && Lampa.PlayerVideo && typeof Lampa.PlayerVideo.video === 'function') {
            var pv = Lampa.PlayerVideo.video();
            if (pv && pv.tagName === 'VIDEO') return pv;
          }
        } catch (e) {}
        if (this.video && this.video.parentNode) return this.video;
        var v = document.querySelector('.player video');
        if (v) return v;
        if (this.video) {
          var all = document.querySelectorAll('video');
          for (var i = 0; i < all.length; i++) {
            if (isNaN(all[i].duration) || all[i].duration > 240) return all[i];
          }
        }
        return null;
      },

      rebindVideo: function (v) {
        if (!v || v === this.video) return;
        if (this.video) {
          if (this.onTime) { try { this.video.removeEventListener('timeupdate', this.onTime); } catch (e) {} }
          if (this.onDur) {
            try { this.video.removeEventListener('durationchange', this.onDur); } catch (e) {}
            try { this.video.removeEventListener('loadedmetadata', this.onDur); } catch (e) {}
          }
        }
        this.video = v;
        try { this.src = v.currentSrc || v.src || this.src; } catch (e) {}
        if (this.onTime) { try { v.addEventListener('timeupdate', this.onTime); } catch (e) {} }
        if (this.onDur) {
          try { v.addEventListener('durationchange', this.onDur); } catch (e) {}
          try { v.addEventListener('loadedmetadata', this.onDur); } catch (e) {}
        }
        this.rebuild();
      },

      init: function () {
        var self = this;
        var hasPlayerEv = false;

        try {
          if (Lampa.Player && Lampa.Player.listener) {
            hasPlayerEv = true;
            Lampa.Player.listener.follow('start', function (e) {
              self.playerActive = true;
              self.payload = e;
              if (self.video && self.metaKey) {
                var ns = self.metaSig(Meta.resolve(e));
                if (ns && ns !== self.metaKey) {
                  self.metaKey = '__reload__';
                }
              }
              UI.bindPanelEvents();
              self.startWatchdog();
              if (self._startTimer) clearTimeout(self._startTimer);
              self._startTimer = setTimeout(function () {
                self._startTimer = null;
                if (self.playerActive) self.tick();
              }, 150);
              log('Player.start');
            });
            Lampa.Player.listener.follow('destroy', function () {
              self.playerActive = false;
              self.stopWatchdog();
              log('Player.destroy');
              self.reset();
            });
          }
        } catch (e) {}
        try {
          if (Lampa.PlayerVideo && Lampa.PlayerVideo.listener) {
            Lampa.PlayerVideo.listener.follow('loadeddata', function () {
              if (!self.playerActive) return;
              var pv = self.findVideo();
              if (pv && self.video && pv !== self.video) {
                var curMeta = Meta.resolve(self.payload);
                var curSig = self.metaSig(curMeta);
                if (curSig && self.metaKey && curSig === self.metaKey) {
                  self.rebindVideo(pv);
                  return;
                }
              }
              self.tick();
            });
          }
        } catch (e) {}
        try {
          if (Lampa.PlayerPanel && Lampa.PlayerPanel.listener) {
            var onStreamSwitch = function () {
              if (self._switchTimer) clearTimeout(self._switchTimer);
              self._switchTimer = setTimeout(function () {
                self._switchTimer = null;
                if (!self.playerActive || !self.video) return;
                var pv = self.findVideo();
                if (pv && pv !== self.video) self.rebindVideo(pv);
              }, 350);
            };
            Lampa.PlayerPanel.listener.follow('quality', onStreamSwitch);
            Lampa.PlayerPanel.listener.follow('flow', onStreamSwitch);
          }
        } catch (e) {}
        try {
          if (Lampa.Storage && Lampa.Storage.listener && typeof Lampa.Storage.listener.follow === 'function') {
            Lampa.Storage.listener.follow('change', function (e) {
              if (!e || !e.name || e.name.indexOf('skip_intro_') !== 0) return;
              if (!S.enabled()) {
                if (self.video) self.reset();
                return;
              }
              if (self.video) {
                var d = self.validDur(self.video);
                UI.renderTimeline(self.segs, d);
                self.check();
              }
            });
          }
        } catch (e) {}
        if (!hasPlayerEv) {
          try {
            if (Lampa.Listener) {
              Lampa.Listener.follow('player', function (e) {
              if (!e || typeof e !== 'object') return;
              if (e.type === 'start') {
                self.playerActive = true;
                self.payload = e.data || e;
                UI.bindPanelEvents();
                self.startWatchdog();
              } else if (e.type === 'destroy') {
                self.playerActive = false;
                self.stopWatchdog();
                self.reset();
                }
              });
            }
          } catch (e) {}
          this.startWatchdog();
        }
        setTimeout(function () { Cache.prune(); }, 15000);
        log('готов, v' + window.__skipIntroVersion);
      },

      clearTimers: function () {
        if (this._fetchTimer) { clearTimeout(this._fetchTimer); this._fetchTimer = null; }
        if (this._durTimer) { clearTimeout(this._durTimer); this._durTimer = null; }
        if (this._startTimer) { clearTimeout(this._startTimer); this._startTimer = null; }
        if (this._switchTimer) { clearTimeout(this._switchTimer); this._switchTimer = null; }
      },

      reset: function () {
        this.clearTimers();
        this._fetchGen++;
        if (this.video) {
          if (this.onTime) { try { this.video.removeEventListener('timeupdate', this.onTime); } catch (e) {} }
          if (this.onDur) {
            try { this.video.removeEventListener('durationchange', this.onDur); } catch (e) {}
            try { this.video.removeEventListener('loadedmetadata', this.onDur); } catch (e) {}
          }
        }
        this.video = null; this.onTime = null; this.onDur = null; this.activeMode = null;
        this.src = ''; this.meta = null; this.metaKey = ''; this.payload = null;
        this.rawDbSegs = []; this.subSegs = []; this.payloadSegs = []; this.segs = []; this.skippedHistory = [];
        this.dismissed = {}; this.briefShown = {}; this.activeKey = null; this.activeSeg = null; this.lastUndo = null;
        this.subsTried = false; this.fetchedDur = 0;
        UI.hide();
        UI.hideUndo();
        UI.renderTimeline([], 0);
      },

      onPanelChange: function (panelOpen) {
        if (!this.video) return;
        if (UI.visible || UI.undoVisible) UI.setDocked(panelOpen);
        if (panelOpen) {
          if (this.segs.length && S.timeline() && (!UI.markersEl || !UI.markersEl.parentNode)) {
            var dur = this.validDur(this.video);
            if (dur > 0) UI.renderTimeline(this.segs, dur);
          }
          this.check();
        } else {
          if (UI.visible && this.activeMode === 'docked') {
            UI.hide();
            this.activeMode = null;
          } else if (UI.visible && this.activeMode === 'panel_wait') {
            var self2 = this;
            var seg = this.activeSeg;
            var key = this.activeKey;
            var mode = seg ? this.modeFor(seg) : 'brief';
            UI.setDocked(false);
            if (mode === 'full') {
              this.activeMode = 'full';
            } else if (mode === 'auto' && key && !this.dismissed[key] && seg) {
              this.activeMode = 'auto';
              UI.showAuto(UI.label ? UI.label.textContent : LABELS.intro,
                function () { self2.performSkipCurrent(); },
                function () { self2.dismissed[key] = true; self2.activeKey = null; self2.activeSeg = null; self2.activeMode = null; UI.hide(); }
              );
            } else {
              this.activeMode = 'brief';
              UI.startBriefTimer(function (inMenu) { if (key) self2.briefShown[key] = true; if (inMenu) self2.activeMode = 'docked'; });
            }
          }
        }
      },

      tick: function () {
        try {
          if (!S.enabled()) { if (this.video) this.reset(); return; }

          var v = this.findVideo();
          if (!v) { if (this.video) this.reset(); return; }

          var src = '';
          try { src = v.currentSrc || v.src || ''; } catch (e) {}

          if (v === this.video && src && this.src && src !== this.src) {
            var curMeta = Meta.resolve(this.payload);
            var curSig = this.metaSig(curMeta);
            if (curSig && this.metaKey && curSig !== this.metaKey) {
              this.begin(v, src);
              return;
            }
            if (v.currentTime > 60) {
              this.src = src;
              return;
            }
          }

          var same = v === this.video && (!src || !this.src || src === this.src) && this.metaKey !== '__reload__';
          if (!same) {
            if (this.video && v !== this.video) {
              var m2 = Meta.resolve(this.payload);
              var s2 = this.metaSig(m2);
              if (s2 && this.metaKey && s2 === this.metaKey) {
                this.rebindVideo(v);
                return;
              }
            }
            if ((!v.paused && v.currentTime > 0.2 && !v.ended) || (this.playerActive && v.readyState >= 1 && !v.ended)) {
              this.begin(v, src);
            }
            return;
          }

          if (this.video) {
            var dur = this.validDur(v);
            if (dur > 0 && this.fetchedDur > 0 && Math.abs(dur - this.fetchedDur) > 30) {
              this.scheduleFetch(v, 500);
            } else if (dur > 0 && this.fetchedDur <= 0 && !this._fetchTimer && this.meta && this.meta.trackable) {
              this.scheduleFetch(v, 600);
            }

          }
        } catch (e) { log('tick:', e); }
      },

      scheduleFetch: function (v, delayMs) {
        var self = this;
        if (this._fetchTimer) { clearTimeout(this._fetchTimer); this._fetchTimer = null; }
        this._fetchTimer = setTimeout(function () {
          self._fetchTimer = null;
          if (self.video !== v || !self.meta) return;
          var dur = self.validDur(v);
          if (self.meta.rawSegments && dur > 0) {
            self.payloadSegs = PayloadSegs.parse(self.meta.rawSegments, dur);
            self.rebuild();
          }
          if (self.meta.trackable) {
            self.fetchOnline(v, self.meta, dur);
          } else if (S.subsFallback() && !self.subsTried) {
            self.trySubs(v, self.meta);
          }
        }, delayMs);
      },

      begin: function (v, src) {
        this.clearTimers();
        this._fetchGen++;
        if (this.video) {
          if (this.onTime) { try { this.video.removeEventListener('timeupdate', this.onTime); } catch (e) {} }
          if (this.onDur) {
            try { this.video.removeEventListener('durationchange', this.onDur); } catch (e) {}
            try { this.video.removeEventListener('loadedmetadata', this.onDur); } catch (e) {}
          }
        }
        this.video = v; this.src = src || '';
        this.rawDbSegs = []; this.subSegs = []; this.payloadSegs = []; this.segs = []; this.skippedHistory = [];
        this.dismissed = {}; this.briefShown = {}; this.activeKey = null; this.activeSeg = null; this.activeMode = null; this.lastUndo = null;
        this.subsTried = false; this.fetchedDur = 0;
        UI.hide();
        UI.hideUndo();
        UI.renderTimeline([], 0);
        UI.bindPanelEvents();

        var meta = Meta.resolve(this.payload);
        this.meta = meta;
        this.metaKey = this.metaSig(meta);

        if (S.debug()) {
          toast('SkipIntro: ' + (meta.isMovie ? 'фильм' : 'S' + meta.season + 'E' + meta.episode) +
            ' | tmdb:' + meta.tmdbId + (meta.imdbId ? ' | ' + meta.imdbId : ''));
        }

        if (meta.isMovie && !S.movies()) return;

        var self = this;
        this._lastCheck = 0;
        this.onTime = function () {
          var n = Date.now();
          if (n - self._lastCheck < 600) return;
          self._lastCheck = n;
          self.check();
        };
        this.onDur = function () {
          if (self.video !== v) return;
          if (self._durTimer) clearTimeout(self._durTimer);
          self._durTimer = setTimeout(function () {
            self._durTimer = null;
            if (self.video !== v) return;
            var d = self.validDur(v);
            if (d > 0 && self.meta && self.meta.rawSegments) {
              self.payloadSegs = PayloadSegs.parse(self.meta.rawSegments, d);
            }
            self.rebuild();
            if (d > 0 && ((self.fetchedDur > 0 && Math.abs(d - self.fetchedDur) > 30) || self.fetchedDur < 0)) {
              self.scheduleFetch(v, 400);
            }
          }, 300);
        };
        try { v.addEventListener('timeupdate', this.onTime); } catch (e) {}
        try { v.addEventListener('durationchange', this.onDur); } catch (e) {}
        try { v.addEventListener('loadedmetadata', this.onDur); } catch (e) {}

        var dur = this.validDur(v);
        if (meta.rawSegments) {
          this.payloadSegs = PayloadSegs.parse(meta.rawSegments, dur);
          this.rebuild();
        }

        this.scheduleFetch(v, 600);
      },

      fetchOnline: function (v, meta, dur) {
        var self = this;
        var gen = ++this._fetchGen;
        this.fetchedDur = dur > 0 ? dur : -1;

        Sources.fetchAll(meta, dur, function (partial) {
          if (gen !== self._fetchGen || self.video !== v || self.meta !== meta) return;
          self.rawDbSegs = partial;
          self.rebuild();
        }).then(function (finalSegs) {
          if (gen !== self._fetchGen || self.video !== v || self.meta !== meta) return;
          if (finalSegs && finalSegs.length) {
            self.rawDbSegs = finalSegs;
          }
          self.rebuild();
          if (S.debug()) {
            var summary = [];
            for (var i = 0; i < self.segs.length; i++) {
              summary.push(self.segs[i].type + ' ' + fmtTime(self.segs[i].start) + '-' + fmtTime(self.segs[i].end) +
                ' (' + self.segs[i].source + ')');
            }
            toast('SkipIntro: ' + (summary.length ? summary.join(', ') : 'сегменты не найдены'), 5000);
          }
          if (!self.segs.length && S.subsFallback() && !self.subsTried) {
            self.trySubs(v, meta);
          }
        });
      },

      trySubs: function (v, meta) {
        var self = this;
        this.subsTried = true;
        Subs.find(v, meta.subs, function (cues) {
          if (self.video !== v || self.meta !== meta || !cues) return;
          var dur = self.validDur(v);
          var found = Subs.analyze(cues, dur, meta.isMovie);
          if (found.length) {
            self.subSegs = found;
            self.rebuild();
            log('субтитры: найдено сегментов:', found.length);
          }
        });
      },

      rebuild: function () {
        if (!this.video) return;
        var dur = this.validDur(this.video);
        var chData = Chapters.extract(this.video);
        var combined;

        if (this.payloadSegs.length) {
          var pTypes = {};
          for (var p0 = 0; p0 < this.payloadSegs.length; p0++) {
            if (this.payloadSegs[p0].category !== 'ad') pTypes[this.payloadSegs[p0].type] = true;
          }
          combined = [];
          for (var d0 = 0; d0 < this.rawDbSegs.length; d0++) {
            var ds = this.rawDbSegs[d0];
            var ov = false;
            for (var p1 = 0; p1 < this.payloadSegs.length; p1++) {
              var ps = this.payloadSegs[p1];
              if (ds.start < ps.end && ps.start < ds.end) { ov = true; break; }
            }
            if (!ov && !pTypes[ds.type]) combined.push(ds);
          }
          combined = combined.concat(this.payloadSegs);
        } else if (this.rawDbSegs.length) {
          combined = this.rawDbSegs.slice();
        } else {
          combined = this.subSegs.slice();
        }

        this.segs = Pipeline.build(combined, chData, dur, this.skippedHistory);
        UI.renderTimeline(this.segs, dur);
        this.check();
        log('сегменты:', this.segs.map(function (seg) {
          return seg.type + ' ' + rnd(seg.start) + '-' + rnd(seg.end) + 's [' + seg.source + ']';
        }).join(', ') || 'нет');
      },

      modeFor: function (seg) {
        if (seg.category === 'ad') return S.autoAd() ? 'auto_instant' : 'full';
        return seg.isEnding ? S.modeCredits() : S.modeIntro();
      },

      performSkipCurrent: function () {
        if (!this.video) return;
        var t = this.video.currentTime;
        var seg = null;
        for (var i = 0; i < this.segs.length; i++) {
          var s = this.segs[i];
          if (!s.skipped && t >= s.start - 1 && t < s.end - 0.5 && S.typeOn(s.type)) {
            seg = s;
            break;
          }
        }
        if (!seg) seg = this.activeSeg;
        if (seg) this.performSkip(seg);
      },

      check: function () {
        if (!this.video || this.video.seeking) return;
        var panelOpen = UI.isPanelVisible();
        if (UI.undoVisible) {
          if (!UI._undoTm) {
            this.lastUndo = null;
            UI.hideUndo();
          } else if (this.lastUndo && Math.abs(this.video.currentTime - this.lastUndo.targetTime) > 60) {
            this.lastUndo = null;
            UI.hideUndo();
          }
        } else if (this.lastUndo) {
          this.lastUndo = null;
        }
        if (UI.visible || UI.undoVisible) UI.setDocked(panelOpen);
        if (!this.segs.length) return;

        var t = this.video.currentTime;
        var seg = null;

        for (var i = 0; i < this.segs.length; i++) {
          var s = this.segs[i];
          var sk = s.type + ':' + rnd(s.start) + ':' + rnd(s.end);
          if (t < s.start - 5 && this.briefShown[sk]) {
            delete this.briefShown[sk];
          }
          if (!s.skipped && t >= s.start && t < s.end - 1 && S.typeOn(s.type)) {
            seg = s;
            break;
          }
        }

        if (!seg || seg.end - t < 1.5) {
          if (this.activeKey !== null || UI.visible) {
            this.activeKey = null;
            this.activeSeg = null;
            this.activeMode = null;
            UI.hide();
          }
          return;
        }

        if (UI.isNativeSkipVisible()) {
          if (this.activeKey !== null || UI.visible) {
            this.activeKey = null;
            this.activeSeg = null;
            this.activeMode = null;
            UI.hide();
          }
          return;
        }

        var mode = this.modeFor(seg);
        if (mode === 'off') {
          if (this.activeKey !== null || UI.visible) {
            this.activeKey = null;
            this.activeSeg = null;
            this.activeMode = null;
            UI.hide();
          }
          return;
        }

        if (mode === 'auto_instant') {
          this.performSkip(seg);
          return;
        }

        var key = seg.type + ':' + rnd(seg.start) + ':' + rnd(seg.end);
        var self = this;
        var label = LABELS[seg.type] || LABELS.unknown;
        var isSeries = !(this.meta && this.meta.isMovie);
        if (isSeries && seg.reachesEnd && seg.isEnding && S.nextOnCredits() && this.hasNextEpisode()) {
          label = 'Следующая серия';
        }
        this.activeSeg = seg;

        if (key === this.activeKey) {
          if (UI.visible) {
            if (this.activeMode === 'docked' && !panelOpen) {
              UI.hide();
              this.activeMode = null;
            } else if (this.activeMode === 'panel_wait' && !panelOpen) {
              UI.setDocked(false);
              if (mode === 'full') {
                this.activeMode = 'full';
              } else if (mode === 'auto' && !this.dismissed[key]) {
                this.activeMode = 'auto';
                UI.showAuto(label,
                  function () { self.performSkipCurrent(); },
                  function () { self.dismissed[key] = true; self.activeKey = null; self.activeSeg = null; self.activeMode = null; UI.hide(); }
                );
              } else {
                this.activeMode = 'brief';
                UI.startBriefTimer(function (inMenu) { self.briefShown[key] = true; if (inMenu) self.activeMode = 'docked'; });
              }
            }
          } else if (panelOpen) {
            this.activeMode = 'docked';
            UI.showDocked(label, function () { self.performSkipCurrent(); });
          }
          return;
        }

        if (mode === 'brief' && this.briefShown[key]) {
          if (panelOpen && !UI.visible) {
            this.activeKey = key;
            this.activeMode = 'docked';
            UI.showDocked(label, function () { self.performSkipCurrent(); });
          }
          return;
        }

        this.activeKey = key;
        if (mode === 'auto' && !this.dismissed[key] && !panelOpen) {
          this.activeMode = 'auto';
          UI.showAuto(label,
            function () { self.performSkipCurrent(); },
            function () { self.dismissed[key] = true; self.activeKey = null; self.activeSeg = null; self.activeMode = null; UI.hide(); }
          );
        } else if (panelOpen) {
          this.activeMode = 'panel_wait';
          UI.showDocked(label, function () { self.performSkipCurrent(); });
        } else {
          this.activeMode = mode === 'brief' ? 'brief' : 'full';
          UI.show(label, mode === 'brief', function () { self.performSkipCurrent(); }, function (inMenu) {
            self.briefShown[key] = true;
            if (inMenu) self.activeMode = 'docked';
          });
        }
      },

      hasNextEpisode: function () {
        try {
          if (window.Lampa && Lampa.Player && typeof Lampa.Player.playlist === 'function') {
            var pl = Lampa.Player.playlist();
            if (pl && pl.length > 1) {
              if (Lampa.PlayerPlaylist && typeof Lampa.PlayerPlaylist.position === 'function') {
                var pos = Lampa.PlayerPlaylist.position();
                if (typeof pos === 'number' && pos >= 0) return pos < pl.length - 1;
              }
              var cur = typeof Lampa.Player.played === 'function' ? Lampa.Player.played() : -1;
              if (typeof cur === 'number' && cur >= 0) return cur < pl.length - 1;
              if (cur && typeof cur === 'object') {
                var idx = pl.indexOf(cur);
                if (idx >= 0) return idx < pl.length - 1;
              }
              if (typeof Lampa.Player.playdata === 'function') {
                var pd = Lampa.Player.playdata();
                if (pd && pd.url) {
                  for (var i = 0; i < pl.length; i++) {
                    if (pl[i] && pl[i].url === pd.url) return i < pl.length - 1;
                  }
                }
              }
            }
          }
        } catch (e) {}
        return false;
      },

      doUndo: function (fromTime) {
        if (!this.video || !isFinite(fromTime) || fromTime < 0) return;
        var self = this;
        var vRef = this.video;
        var wasPlaying = !vRef.paused && !vRef.ended;
        this.lastUndo = null;
        UI.hideUndo();
        try { vRef.currentTime = fromTime; } catch (e) {}
        if (wasPlaying) {
          setTimeout(function () {
            if (self.video === vRef && vRef.paused && !vRef.ended) {
              try { var pr = vRef.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {}
            }
          }, 150);
        }
        log('откат к', rnd(fromTime) + 's');
      },

      performSkip: function (seg) {
        if (!this.video) return;
        var self = this;
        var fromTime = this.video.currentTime;
        seg.skipped = true;
        this.skippedHistory.push({ type: seg.type, start: seg.start, end: seg.end });
        this.activeKey = null;
        this.activeSeg = null;
        this.activeMode = null;
        UI.hide();

        var isSeries = !(this.meta && this.meta.isMovie);
        if (isSeries && seg.reachesEnd && seg.isEnding && S.nextOnCredits() && this.hasNextEpisode()) {
          try {
            if (Lampa.PlayerPlaylist && typeof Lampa.PlayerPlaylist.next === 'function') {
              log('титры до конца -> следующая серия');
              Lampa.PlayerPlaylist.next();
              return;
            }
            if (Lampa.Player && typeof Lampa.Player.next === 'function') {
              log('титры до конца -> следующая серия');
              Lampa.Player.next();
              return;
            }
          } catch (e) {}
        }

        var vRef = this.video;
        var wasPlaying = !vRef.paused && !vRef.ended;
        var d = this.validDur(vRef);
        var target = d ? Math.min(seg.end, Math.max(0, d - 0.5)) : seg.end;
        if (!isFinite(target) || target < 0) return;
        try { vRef.currentTime = target; } catch (e) {}
        if (wasPlaying) {
          setTimeout(function () {
            if (self.video === vRef && vRef.paused && !vRef.ended) {
              try { var pr = vRef.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {}
            }
          }, 150);
        }
        log('пропущено:', seg.type, rnd(fromTime) + 's -> ' + rnd(target) + 's [' + seg.source + ']');

        this.lastUndo = { fromTime: fromTime, targetTime: target };
        UI.showUndo(fromTime, function () { self.doUndo(fromTime); });
      },

      dump: function () {
        var info = {
          version: window.__skipIntroVersion,
          video: !!this.video,
          currentTime: this.video ? this.video.currentTime : null,
          duration: this.video ? this.video.duration : null,
          meta: this.meta,
          segments: this.segs
        };
        console.log('[SkipIntro] dump:', info);
        return info;
      }
    };

    function startPlugin() {
      try { S.init(); } catch (e) { log('Settings:', e); }
      try { C.init(); } catch (e) { log('Controller:', e); }
      window.__skipIntro = C;
    }

    if (window.appready) {
      startPlugin();
    } else if (window.Lampa && Lampa.Listener) {
      Lampa.Listener.follow('app', function (e) {
        if (e.type === 'ready') startPlugin();
      });
    } else {
      startPlugin();
    }

  } catch (e) {
    try { console.error('[SkipIntro] ошибка:', e); } catch (e2) {}
  }
})();
