(function () {
    'use strict';

    var kinocheck_api = 'https://api.kinocheck.com/trailers';
    var video_cache = {};
    var video_cache_keys = [];
    var VIDEO_CACHE_LIMIT = 80;

    function getLang() {
        var lang = Lampa.Storage.get('language', 'ru');
        if (!lang || typeof lang !== 'string') return 'ru';
        return lang.split('-')[0].toLowerCase();
    }

    function getKinocheckLang() {
        return getLang() === 'de' ? 'de' : 'en';
    }

    function buildIncludeLangs(lang) {
        var base = [lang, 'ru', 'uk', 'en', 'zh'];
        var out = [];
        for (var i = 0; i < base.length; i++) {
            if (base[i] && out.indexOf(base[i]) === -1) out.push(base[i]);
        }
        out.push('null');
        return out.join(',');
    }

    function tmdbUrl(path, page) {
        var sep = path.indexOf('?') === -1 ? '?' : '&';
        var url = path + sep + 'language=' + getLang() + '&api_key=' + Lampa.TMDB.key();
        if (page) url += '&page=' + page;
        return Lampa.TMDB.api(url);
    }

    function filterTmdbResults(results) {
        var out = [];
        if (!results || !results.length) return out;
        for (var i = 0; i < results.length; i++) {
            var item = results[i];
            if (!item || !item.id) continue;
            if (item.media_type === 'person') continue;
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

    function parseKinocheckVideos(json) {
        var list = [];
        var i, cat;
        if (!json || json.error) return list;

        function convert(raw) {
            if (!raw || !raw.youtube_video_id) return null;
            cat = raw.categories && raw.categories.length ? String(raw.categories[0]) : 'Trailer';
            var type = cat.toLowerCase().indexOf('teaser') !== -1 ? 'Teaser' : 'Trailer';
            return {
                name: raw.title || 'Trailer',
                key: raw.youtube_video_id,
                site: 'YouTube',
                type: type,
                iso_639_1: raw.language || 'en',
                official: true
            };
        }

        if (Object.prototype.toString.call(json) === '[object Array]') {
            for (i = 0; i < json.length; i++) {
                pushUniqueVideo(list, convert(json[i]));
            }
        } else if (typeof json === 'object') {
            if (json.trailer) pushUniqueVideo(list, convert(json.trailer));
            if (json.videos && json.videos.length) {
                for (i = 0; i < json.videos.length; i++) {
                    pushUniqueVideo(list, convert(json.videos[i]));
                }
            }
        }
        return list;
    }

    function cacheSet(key, value) {
        if (!Object.prototype.hasOwnProperty.call(video_cache, key)) {
            video_cache_keys.push(key);
            if (video_cache_keys.length > VIDEO_CACHE_LIMIT) {
                var oldest = video_cache_keys.shift();
                delete video_cache[oldest];
            }
        }
        video_cache[key] = value;
    }

    function fetchSource(net, url, page, resolve, reject) {
        var p = page || 1;
        if (url === 'kinocheck/trending' || url === 'kinocheck/latest') {
            var kcType = url === 'kinocheck/trending' ? 'trending' : 'latest';
            var kcUrl = kinocheck_api + '/' + kcType + '?language=' + getKinocheckLang() + '&page=' + p + '&limit=20';
            net.silent(kcUrl, function (json) {
                var parsed = parseKinocheckList(json, p);
                resolve(parsed);
            }, reject, false, {
                timeout: 12000
            });
            return;
        }

        var path = '';
        if (url === 'tmdb/trending') path = 'trending/all/week';
        else if (url === 'tmdb/upcoming') path = 'movie/upcoming';
        else if (url === 'tmdb/popular') path = 'movie/popular';
        else if (url === 'tmdb/now_playing') path = 'movie/now_playing';
        else {
            reject();
            return;
        }

        net.silent(tmdbUrl(path, p), function (json) {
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

    function main(net, oncomplite, onerror) {
        var req = net || new Lampa.Reguest();
        var status = new Lampa.Status(6);

        status.onComplite = function () {
            var order = ['trending', 'anticipated', 'added', 'popular', 'kinocheck_trending', 'kinocheck_latest'];
            var fulldata = [];
            for (var i = 0; i < order.length; i++) {
                var bucket = status.data[order[i]];
                if (bucket && bucket.results && bucket.results.length) {
                    fulldata.push(bucket);
                }
            }
            if (fulldata.length) oncomplite(fulldata);
            else onerror();
        };

        function append(title, name, url, json) {
            json.title = title;
            json.type = name;
            json.url = url;
            status.append(name, json);
        }

        function load(titleKey, name, url) {
            fetchSource(req, url, 1, function (json) {
                append(Lampa.Lang.translate(titleKey), name, url, json);
            }, function () {
                status.error(name);
            });
        }

        load('ft_trending', 'trending', 'tmdb/trending');
        load('ft_anticipated', 'anticipated', 'tmdb/upcoming');
        load('ft_added', 'added', 'tmdb/now_playing');
        load('ft_popular', 'popular', 'tmdb/popular');
        load('ft_kinocheck_trending', 'kinocheck_trending', 'kinocheck/trending');
        load('ft_kinocheck_latest', 'kinocheck_latest', 'kinocheck/latest');
    }

    function full(net, params, oncomplite, onerror) {
        var req = net || new Lampa.Reguest();
        fetchSource(req, params.url, params.page, oncomplite, onerror);
    }

    function videos(net, card, oncomplite, onerror) {
        var req = net || new Lampa.Reguest();
        var isTv = card.media_type === 'tv' || (!card.title && Boolean(card.name));
        var tmdbType = isTv ? 'tv' : 'movie';
        var lang = getLang();
        var cacheKey = tmdbType + ':' + card.id + ':' + lang;

        if (Object.prototype.hasOwnProperty.call(video_cache, cacheKey)) {
            oncomplite({ results: video_cache[cacheKey] });
            return;
        }

        function finish(list) {
            if (list && list.length) cacheSet(cacheKey, list);
            oncomplite({ results: list || [] });
        }

        function fallbackKinocheck(onFail) {
            if (isTv || !card.id) {
                if (onFail) onFail();
                else finish([]);
                return;
            }
            var kcUrl = kinocheck_api + '?tmdb_id=' + card.id + '&language=' + getKinocheckLang();
            req.silent(kcUrl, function (kcJson) {
                finish(parseKinocheckVideos(kcJson));
            }, function () {
                if (onFail) onFail();
                else finish([]);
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
                finish(list);
            } else {
                fallbackKinocheck();
            }
        }, function () {
            fallbackKinocheck(onerror);
        }, false, {
            timeout: 10000
        });
    }

    function pickBestVideo(results) {
        if (!results || !results.length) return null;
        var lang = getLang();
        var langList = [lang, 'ru', 'uk', 'en'];
        var priorities = [];
        for (var k = 0; k < langList.length; k++) {
            if (langList[k] && priorities.indexOf(langList[k]) === -1) priorities.push(langList[k]);
        }
        var types = ['Trailer', 'Teaser', null];
        var officialPrefs = [true, false];
        var t, p, o, i, v;

        for (t = 0; t < types.length; t++) {
            for (p = 0; p < priorities.length; p++) {
                for (o = 0; o < officialPrefs.length; o++) {
                    for (i = 0; i < results.length; i++) {
                        v = results[i];
                        var vLang = v.iso_639_1 ? String(v.iso_639_1).toLowerCase() : '';
                        var vOfficial = Boolean(v.official);
                        if (vLang === priorities[p] &&
                            (!types[t] || v.type === types[t]) &&
                            vOfficial === officialPrefs[o]) {
                            return v;
                        }
                    }
                }
            }
        }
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

    var Api = {
        main: main,
        full: full,
        videos: videos,
        pickBestVideo: pickBestVideo,
        sortVideosForPlaylist: sortVideosForPlaylist,
        parseKinocheckList: parseKinocheckList,
        parseKinocheckVideos: parseKinocheckVideos,
        filterTmdbResults: filterTmdbResults,
        buildIncludeLangs: buildIncludeLangs,
        getKinocheckLang: getKinocheckLang
    };

    function isKinocheckType(type) {
        return type === 'kinocheck_trending' || type === 'kinocheck_latest' || type === 'kinocheck';
    }

    function buildPlayerItem(id, titleText) {
        return {
            title: Lampa.Utils.shortText(titleText || 'Trailer', 50),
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

    function Trailer(data, params) {
        var self = this;
        var videoNet = new Lampa.Reguest();
        var busy = false;
        var destroyed = false;

        this.build = function () {
            this.card = Lampa.Template.get('free_trailer_card', {});
            this.img = this.card.find('img')[0];
            this.is_kinocheck = isKinocheckType(params.type) || Boolean(data.is_kinocheck);
            this.fallback_step = 0;

            if (!this.is_kinocheck) {
                var year = String(data.release_date || data.first_air_date || '').slice(0, 4);
                var orig = data.original_title || data.original_name || '';
                var detail = year && orig ? year + ' - ' + orig : (year || orig);
                this.card.find('.card__title').text(data.title || data.name || '');
                if (detail) this.card.find('.card__details').text(detail);
                else this.card.find('.card__details').remove();
            } else {
                var pubYear = data.release_date ? data.release_date.slice(0, 4) : '';
                this.card.find('.card__title').text(data.title || data.name || '');
                this.card.find('.card__details').text(pubYear ? pubYear + ' - KinoCheck' : 'KinoCheck');
            }
        };

        this.cardImgBackground = function (cardData) {
            if (!Lampa.Storage.field('background')) return '';
            var isPoster = Lampa.Storage.get('background_type', 'complex') === 'poster' && window.innerWidth > 790;
            if (this.is_kinocheck) {
                return cardData.thumbnail || cardData.youtube_thumbnail || ('https://img.youtube.com/vi/' + cardData.id + '/hqdefault.jpg');
            }
            if (cardData.backdrop_path) {
                return Lampa.Api.img(cardData.backdrop_path, isPoster ? 'original' : 'w500');
            }
            return '';
        };

        this.image = function () {
            this.img.onload = function () {
                if (self.card) self.card.addClass('card--loaded');
            };
            this.img.onerror = function () {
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
                self.img.src = './img/img_broken.svg';
            };
        };

        this.play = function (id, titleText, allVideos) {
            if (destroyed || !id) return;
            var label = titleText || data.title || data.name || '';
            var appVer = Lampa.Manifest && Lampa.Manifest.app_digital ? Lampa.Manifest.app_digital : 0;

            if (appVer >= 183 && Lampa.Player && Lampa.Player.play) {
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

                Lampa.Player.play(playlist[0]);
                if (Lampa.Player.playlist) Lampa.Player.playlist(playlist);
            } else if (Lampa.YouTube && Lampa.YouTube.play) {
                Lampa.YouTube.play(id);
            }
        };

        this.openCard = function () {
            if (destroyed) return;
            var cardId = this.is_kinocheck ? data.tmdb_id : data.id;
            if (!cardId) return;
            var isTv = data.media_type === 'tv' || (!this.is_kinocheck && !data.title && Boolean(data.name));
            Lampa.Activity.push({
                url: '',
                component: 'full',
                id: cardId,
                method: isTv ? 'tv' : 'movie',
                card: this.is_kinocheck ? { id: cardId, title: data.title } : data,
                source: 'tmdb'
            });
        };

        this.create = function () {
            this.build();

            this.card.on('hover:focus', function (e, isMouse) {
                if (destroyed) return;
                Lampa.Background.change(self.cardImgBackground(data));
                if (self.onFocus) self.onFocus(e.target, data, isMouse);
            }).on('hover:enter', function () {
                if (destroyed || busy) return;
                if (self.is_kinocheck) {
                    self.play(data.id, data.title);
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
                    var video = Api.pickBestVideo(res.results);
                    if (video && video.key) {
                        var ordered = Api.sortVideosForPlaylist(res.results, video);
                        self.play(video.key, data.title || data.name, ordered);
                    } else {
                        Lampa.Noty.show(Lampa.Lang.translate('ft_no_trailers'));
                    }
                }, function () {
                    busy = false;
                    if (destroyed) return;
                    Lampa.Loading.stop();
                    Lampa.Noty.show(Lampa.Lang.translate('ft_no_trailers'));
                });
            }).on('hover:long', function () {
                if (destroyed || busy) return;
                if (self.is_kinocheck) {
                    var kcItems = [{
                        title: Lampa.Lang.translate('ft_play'),
                        play: true
                    }];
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
                            else if (item.view) self.openCard();
                            else if (item.search) Lampa.Search.open({ input: data.title || data.name });
                        },
                        onBack: function () {
                            Lampa.Controller.toggle('content');
                        }
                    });
                    return;
                }

                var items = [{
                    title: Lampa.Lang.translate('ft_view'),
                    view: true
                }];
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
                    if (all.length) {
                        items.push({
                            title: Lampa.Lang.translate('title_trailers'),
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
                            } else if (item.id) {
                                var ordered = Api.sortVideosForPlaylist(all, item.video || { key: item.id });
                                self.play(item.id, item.title, ordered);
                            }
                        },
                        onBack: function () {
                            Lampa.Controller.toggle('content');
                        }
                    });
                }, function () {
                    busy = false;
                    if (destroyed) return;
                    Lampa.Loading.stop();
                    self.openCard();
                });
            });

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
        var light = Lampa.Storage.field('light_version') && window.innerWidth >= 767;
        var items = [];
        var active = 0;
        var more;
        var last;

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
                type: data.type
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

    function MainComponent() {
        var self = this;
        var net = new Lampa.Reguest();
        var scroll = new Lampa.Scroll({
            mask: true,
            over: true,
            scroll_by_item: true
        });
        var items = [];
        var html = $('<div></div>');
        var active = 0;
        var destroyed = false;
        var light = Lampa.Storage.field('light_version') && window.innerWidth >= 767;

        this.create = function () {
            Api.main(net, function (data) {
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

        this.build = function (data) {
            scroll.minus();
            html.append(scroll.render());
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
            active++;
            active = Math.min(active, items.length - 1);
            this.detach();
            items[active].toggle();
            scroll.update(items[active].render());
        };

        this.up = function () {
            if (!items.length) {
                Lampa.Controller.toggle('head');
                return;
            }
            active--;
            if (active < 0) {
                active = 0;
                this.detach();
                Lampa.Controller.toggle('head');
            } else {
                this.detach();
                items[active].toggle();
            }
            scroll.update(items[active].render());
        };

        this.start = function () {
            if (destroyed || Lampa.Activity.active().activity !== this.activity) return;
            Lampa.Controller.add('content', {
                toggle: function () {
                    if (items.length) {
                        self.detach();
                        items[active].toggle();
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

        this.pause = function () {};
        this.stop = function () {};

        this.render = function () {
            return html;
        };

        this.destroy = function () {
            destroyed = true;
            net.clear();
            Lampa.Arrays.destroy(items);
            scroll.destroy();
            html.remove();
            items = [];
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
        var seenIds = {};
        var html = $('<div></div>');
        var body = $('<div class="category-full category-full--free-trailers"></div>');
        var newlampa = Lampa.Manifest && Lampa.Manifest.app_digital >= 166;
        var light = newlampa ? false : Lampa.Storage.field('light_version') && window.innerWidth >= 767;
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
            if (currentPage < 30 && currentPage < totalPages) {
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

                (function (element) {
                    var card = new Trailer(element, {
                        type: object.type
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

        this.pause = function () {};
        this.stop = function () {};

        this.render = function () {
            return html;
        };

        this.destroy = function () {
            destroyed = true;
            net.clear();
            Lampa.Arrays.destroy(items);
            scroll.destroy();
            html.remove();
            body.remove();
            items = [];
            seenIds = {};
        };
    }

    Lampa.Lang.add({
        ft_menu_title: {
            ru: 'Трейлеры',
            uk: 'Трейлери',
            en: 'Trailers',
            zh: '预告片'
        },
        ft_trending: {
            ru: 'В тренде',
            uk: 'У тренді',
            en: 'Trending',
            zh: '趋势'
        },
        ft_anticipated: {
            ru: 'Скоро в кино',
            uk: 'Скоро в кіно',
            en: 'Upcoming',
            zh: '即将上映'
        },
        ft_added: {
            ru: 'Сейчас в прокате',
            uk: 'Зараз у прокаті',
            en: 'Now Playing',
            zh: '正在热映'
        },
        ft_popular: {
            ru: 'Популярные',
            uk: 'Популярні',
            en: 'Popular',
            zh: '热门'
        },
        ft_kinocheck_trending: {
            ru: 'KinoCheck: В тренде',
            uk: 'KinoCheck: У тренді',
            en: 'KinoCheck: Trending',
            zh: 'KinoCheck: 热门预告'
        },
        ft_kinocheck_latest: {
            ru: 'KinoCheck: Свежие',
            uk: 'KinoCheck: Свіжі',
            en: 'KinoCheck: Latest',
            zh: 'KinoCheck: 最新预告'
        },
        ft_no_trailers: {
            ru: 'Трейлер не найден',
            uk: 'Трейлер не знайдено',
            en: 'No trailers found',
            zh: '未找到预告片'
        },
        ft_view: {
            ru: 'Подробнее',
            uk: 'Докладніше',
            en: 'Details',
            zh: '详情'
        },
        ft_play: {
            ru: 'Смотреть трейлер',
            uk: 'Дивитися трейлер',
            en: 'Play trailer',
            zh: '播放预告片'
        }
    });

    function getMenuTitle() {
        var core = Lampa.Lang.translate('title_trailers');
        if (core && core !== 'title_trailers') return core;
        return Lampa.Lang.translate('ft_menu_title');
    }

    function startPlugin() {
        window.plugin_trailers_free_ready = true;

        Lampa.Component.add('trailers_free_main', MainComponent);
        Lampa.Component.add('trailers_free_full', FullComponent);

        Lampa.Template.add('free_trailer_card', '' +
            '<div class="card selector card--free-trailer layer--render layer--visible">' +
                '<div class="card__view">' +
                    '<img src="./img/img_load.svg" class="card__img">' +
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
                '.card.card--free-trailer,.card-more.more--free-trailers{width:25.7em;}' +
                '.card.card--free-trailer .card__view{padding-bottom:56%;margin-bottom:0;}' +
                '.card.card--free-trailer .card__details{margin-top:0.8em;}' +
                '.card.card--free-trailer .card__play{position:absolute;top:1.4em;left:1.5em;background:#000000;opacity:0.75;width:2.2em;height:2.2em;border-radius:100%;text-align:center;padding-top:0.6em;}' +
                '.card.card--free-trailer .card__play img{width:0.9em;height:1em;}' +
                '.card-more.more--free-trailers .card-more__box{padding-bottom:56%;}' +
                '.category-full--free-trailers .card{margin-bottom:1.5em;width:33.3%;}' +
                '@media screen and (max-width:767px){.category-full--free-trailers .card{width:50%;}}' +
                '@media screen and (max-width:400px){.category-full--free-trailers .card{width:100%;}}' +
            '</style>'
        );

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
                    page: 1
                });
            });

            $('.menu .menu__list').eq(0).append(button);
            $('body').append(Lampa.Template.get('free_trailer_style', {}, true));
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