/* ============================================================
   墨韵诗心 · 交互脚本
   诗泉 API 文档：https://poetry.palemoky.com
   可用接口（其余路径都会 404）：
     /api/poems/random?author=李白&type=五言绝句&dynasty=唐&char=春
     /api/poems?authorId=2045&pageSize=10
     /api/search?q=关键词（至少 3 个字）
     /api/authors、/api/dynasties、/api/types、/api/stats
   ============================================================ */
(function () {
    "use strict";

    /* ========================================================
       一、通用交互：移动端导航与滚动动画
       ======================================================== */
    var navToggle = document.getElementById("navToggle");
    var mainNav = document.getElementById("mainNav");

    if (navToggle && mainNav) {
        navToggle.addEventListener("click", function () {
            var isOpen = mainNav.classList.toggle("is-open");
            navToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
        });
        mainNav.addEventListener("click", function (event) {
            if (event.target.tagName === "A") {
                mainNav.classList.remove("is-open");
                navToggle.setAttribute("aria-expanded", "false");
            }
        });
        window.addEventListener("resize", function () {
            if (window.innerWidth > 760) {
                mainNav.classList.remove("is-open");
                navToggle.setAttribute("aria-expanded", "false");
            }
        });
    }

    var revealItems = document.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window && revealItems.length) {
        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add("is-visible");
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12 });
        revealItems.forEach(function (item) { observer.observe(item); });
    } else {
        revealItems.forEach(function (item) { item.classList.add("is-visible"); });
    }

    /* ========================================================
       翻转卡片：点击正面绕 Y 轴翻转，背面显示创作背景
       （用事件委托，检索结果里动态生成的卡片同样生效）
       ======================================================== */
    function toggleFlipCard(card) {
        var flipped = card.classList.toggle("is-flipped");
        card.setAttribute("aria-pressed", flipped ? "true" : "false");
        // 第一次翻到背面时再去取创作背景（本地库没收录的篇目才联网）
        if (flipped) fillBackground(card);
    }

    document.addEventListener("click", function (event) {
        var target = event.target;
        if (!target || typeof target.closest !== "function") return;
        var card = target.closest(".poem-flip");
        if (!card) return;
        if (target.closest("a")) return;   // 卡片上的链接照常跳转
        toggleFlipCard(card);
    });

    document.addEventListener("keydown", function (event) {
        if (event.key !== "Enter" && event.key !== " " && event.key !== "Spacebar") return;
        var target = event.target;
        if (!target || !target.classList || !target.classList.contains("poem-flip")) return;
        event.preventDefault();
        toggleFlipCard(target);
    });

    /* ========================================================
       二、API 基础配置与工具函数
       ======================================================== */
    // 诗泉只有 /api 这一层，没有 /api/v1（写 /api/v1/... 一定 404）
    var API_BASE = "https://poetry.palemoky.com/api";

    /**
     * 通用请求封装：接口报错时把服务端返回的 error.message 提出来，方便页面展示
     * @param {string} path 接口路径（相对 API_BASE），如 "/search"、"/poems"
     * @param {object} params 查询参数（空值会自动忽略）
     * @param {AbortSignal} signal
     */
    function apiFetch(path, params, signal) {
        var url = new URL(API_BASE + path);
        if (params) {
            Object.keys(params).forEach(function (key) {
                var value = params[key];
                if (value === undefined || value === null || value === "") return;
                url.searchParams.set(key, value);
            });
        }
        return fetch(url.toString(), {
            signal: signal,
            headers: { "Accept": "application/json" }
        }).then(function (res) {
            return res.text().then(function (text) {
                var payload = null;
                if (text) {
                    try { payload = JSON.parse(text); } catch (e) { payload = null; }
                }
                if (!res.ok) {
                    var reason = payload && payload.error && payload.error.message;
                    var error = new Error(reason ? translateApiError(reason) : "接口返回 " + res.status);
                    error.status = res.status;
                    throw error;
                }
                return payload;
            });
        });
    }

    /**
     * 把接口的技术性报错转成中文提示
     */
    function translateApiError(message) {
        if (/at least 3 characters/i.test(message)) {
            return "全文检索的关键词至少需要 3 个字";
        }
        if (/not found/i.test(message)) {
            return "接口没有找到对应的数据";
        }
        return message;
    }

    /**
     * 从多种可能的结构中提取诗词数组
     * 注意：/api/poems/random 返回的是单首，data 是对象而不是数组
     */
    function extractPoems(payload) {
        if (!payload) return [];
        var root = (payload.data === undefined || payload.data === null) ? payload : payload.data;
        if (Array.isArray(root)) return root;
        if (root && Array.isArray(root.poems)) return root.poems;
        if (root && Array.isArray(root.items)) return root.items;
        if (root && Array.isArray(root.list)) return root.list;
        if (root && typeof root === "object" && (root.title || root.content)) return [root];
        if (Array.isArray(payload.poems)) return payload.poems;
        if (Array.isArray(payload.items)) return payload.items;
        return [];
    }

    /**
     * 接口里 author / dynasty / type 都是对象，这里统一取名字
     */
    function pickName(value) {
        if (!value) return "";
        if (typeof value === "string") return value;
        if (typeof value === "object" && value.name) return String(value.name);
        return "";
    }

    /**
     * 统一成页面使用的扁平结构
     */
    function normalizePoem(raw) {
        if (!raw || typeof raw !== "object") return null;

        var content = raw.content;
        var text;
        if (Array.isArray(content)) text = content.join("\n");
        else if (typeof content === "string") text = content;
        else text = raw.text || "";

        return {
            id: raw.id,
            title: raw.title || "无题",
            author: pickName(raw.author) || pickName(raw.author_name) || "佚名",
            dynasty: pickName(raw.dynasty),
            genre: pickName(raw.type),
            content: text
        };
    }

    /**
     * HTML 转义
     */
    function escapeHtml(str) {
        if (str === null || str === undefined) return "";
        return String(str)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    /**
     * 本站整理的名篇创作背景（js/poem-backgrounds.js）
     * 命中则直接显示，不再联网；未命中返回 null，翻面时再去网上检索
     */
    function localBackground(poem) {
        var lib = window.POEM_BACKGROUNDS || {};
        var entry = lib[poem.title + "|" + poem.author] || lib[poem.title];

        if (typeof entry === "string" && entry) return entry;
        if (entry && typeof entry === "object" && entry.text &&
            (!entry.author || entry.author === poem.author)) {
            return entry.text;
        }
        return null;
    }

    /* ------------------------------------------------------------
       联网检索创作背景
       诗泉接口只有诗文本身，没有背景字段，所以未收录的篇目去公开
       资料里现查：先查百度百科词条摘要（里面常直接写着“创作背景”），
       没有命中再直连中文维基百科，直连不通走一次 CORS 代理。
       几条路都取不到资料，就如实显示“暂无该诗词写作背景”。
       ------------------------------------------------------------ */
    var BG_CACHE = {};          // 诗名|作者 -> { time, value }
    var BG_CACHE_TTL = 10 * 60 * 1000;

    function fetchJsonWithTimeout(url, timeout) {
        var controller = new AbortController();
        var timer = window.setTimeout(function () { controller.abort(); }, timeout);
        return fetch(url, {
            signal: controller.signal,
            headers: { "Accept": "application/json" }
        }).then(function (res) {
            if (!res.ok) throw new Error("HTTP " + res.status);
            return res.json();
        }).then(function (data) {
            window.clearTimeout(timer);
            return data;
        }, function (err) {
            window.clearTimeout(timer);
            throw err;
        });
    }

    /** 维基百科条目摘要：直连与代理并行发出，谁先拿到就用谁 */
    function wikiSummary(title) {
        var target = "https://zh.wikipedia.org/api/rest_v1/page/summary/" +
            encodeURIComponent(title);
        var proxied = "https://api.codetabs.com/v1/proxy?quest=" + encodeURIComponent(target);

        var direct = fetchJsonWithTimeout(target, 4500).catch(function () { return null; });
        var viaProxy = fetchJsonWithTimeout(proxied, 6500).catch(function () { return null; });

        return Promise.all([direct, viaProxy]).then(function (list) {
            var data = null;
            for (var i = 0; i < list.length; i++) {
                if (list[i] && typeof list[i].extract === "string") { data = list[i]; break; }
            }
            if (!data) return null;

            var text = data.extract.replace(/\s+/g, " ").trim();
            if (text.length < 40) return null;
            if (looksLikeWrongEntry(text, title)) return null;
            if (text.length > 320) {
                text = text.slice(0, 320);
                var stop = text.lastIndexOf("。");
                if (stop > 180) text = text.slice(0, stop + 1);
            }
            return {
                text: text,
                source: "维基百科 · " + (data.title || title)
            };
        }).catch(function () { return null; });
    }

    /**
     * 百度百科词条摘要（JSONP，不受 CORS 限制）
     * 摘要里常带“创作背景：”一段，正好是卡片背面要的内容
     * @returns {Promise<{text:string, source:string}|null>}
     */
    var BAIKE_STOP = ["艺术特点：", "思想内涵：", "内容简介：", "作品特色：", "作品赏析：",
        "作品影响：", "名家点评：", "版本源流：", "注释译文：", "后世影响：", "作者简介："];

    /** 同名词条（画家关山月、词牌名等）不能当诗歌背景用，先做一次甄别 */
    function looksLikeWrongEntry(text, title) {
        if (!text || text.indexOf(title) === -1) return true;
        var head = text.slice(0, 90);
        if (/（[^）]{0,32}\d{3,4}\s*年/.test(head)) return true;       // “关山月（1912年…）”
        if (/原名|笔名|国籍|职业/.test(head) && !/[诗词语曲]/.test(head)) return true;
        if (!/[诗词语曲]/.test(text)) return true;                     // 与文学无关
        return false;
    }

    function baikeBackground(title) {
        return new Promise(function (resolve) {
            var cbName = "__baikeCb" + Math.random().toString(36).slice(2);
            var script = document.createElement("script");
            var done = false;

            function finish(value) {
                if (done) return;
                done = true;
                window.clearTimeout(timer);
                try { delete window[cbName]; } catch (e) { window[cbName] = null; }
                if (script.parentNode) script.parentNode.removeChild(script);
                resolve(value);
            }

            var timer = window.setTimeout(function () { finish(null); }, 6000);

            window[cbName] = function (data) {
                var raw = data && typeof data.abstract === "string" ? data.abstract : "";
                if (!raw) { finish(null); return; }

                var text = raw.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
                // 同名词条可能是画家、地名、词牌，先确认讲的是这首诗
                if (looksLikeWrongEntry(text, title)) { finish(null); return; }

                var start = text.indexOf("创作背景：");
                if (start !== -1) {
                    start += "创作背景：".length;
                    var end = text.length;
                    for (var i = 0; i < BAIKE_STOP.length; i++) {
                        var at = text.indexOf(BAIKE_STOP[i], start);
                        if (at !== -1 && at < end) end = at;
                    }
                    var body = text.slice(start, end).trim();
                    if (body.length >= 30) {
                        if (body.length > 300) {
                            body = body.slice(0, 300);
                            var stop = body.lastIndexOf("。");
                            if (stop > 150) body = body.slice(0, stop + 1);
                        }
                        finish({ text: body, source: "百度百科 · " + title });
                        return;
                    }
                }

                // 词条没写创作背景，就退一步用开头两句话当作品简介，并如实标注
                var introEnd = text.length;
                for (var j = 0; j < BAIKE_STOP.length; j++) {
                    var at2 = text.indexOf(BAIKE_STOP[j]);
                    if (at2 > 20 && at2 < introEnd) introEnd = at2;
                }
                var intro = text.slice(0, introEnd).trim();
                intro = intro.replace(/^.*?（[^）]*）[，,]/, "").trim();   // 去掉开头的人物生卒括注
                if (intro.length > 190) {
                    intro = intro.slice(0, 190);
                    var dot = intro.lastIndexOf("。");
                    if (dot > 90) intro = intro.slice(0, dot + 1);
                }
                if (intro.length >= 60) {
                    finish({ text: intro, source: "百度百科 · " + title + "（作品简介）" });
                } else {
                    finish(null);
                }
            };

            script.src = "https://baike.baidu.com/api/openapi/BaikeLemmaCardApi" +
                "?scope=103&format=json&appid=379020&bk_key=" + encodeURIComponent(title) +
                "&bk_length=2000&callback=" + cbName;
            script.onerror = function () { finish(null); };
            script.async = true;
            document.head.appendChild(script);
        }).catch(function () { return null; });
    }

    /**
     * 联网取一篇诗的创作背景
     * @returns {Promise<{text:string, source:string}|null>}
     */
    function fetchOnlineBackground(poem) {
        var key = poem.title + "|" + poem.author;
        var cached = BG_CACHE[key];
        if (cached && Date.now() - cached.time < BG_CACHE_TTL) {
            return Promise.resolve(cached.value);
        }

        // 先查百度百科（中文诗题命中率高、摘要里就有创作背景），查不到再退回维基百科
        return baikeBackground(poem.title).then(function (result) {
            if (result && result.text) return result;
            return wikiSummary(poem.title);
        }).then(function (result) {
            BG_CACHE[key] = { time: Date.now(), value: result };
            return result;
        });
    }

    /**
     * 给卡片背面填充背景：本地资料 → 联网检索 → 暂无提示
     * 只在用户第一次把卡片翻到背面时触发，避免一页几十张卡同时发请求
     */
    function fillBackground(card) {
        if (!card || card.dataset.bgState !== "pending") return;
        var poem = card.__poem;
        var body = card.querySelector(".poem-flip__back-body");
        if (!poem || !body) return;

        var local = localBackground(poem);
        if (local) {
            body.innerHTML =
                '<p class="poem-flip__back-text">' + escapeHtml(local) + '</p>' +
                '<p class="poem-flip__back-src">资料：本站整理</p>';
            card.dataset.bgState = "done";
            return;
        }

        card.dataset.bgState = "loading";
        body.innerHTML = '<p class="poem-flip__back-text poem-flip__back-text--loading">' +
            "正在联网检索《" + escapeHtml(poem.title) + "》的创作背景……</p>";

        fetchOnlineBackground(poem).then(function (result) {
            if (result && result.text) {
                var titleEl = card.querySelector(".poem-flip__back-title");
                if (titleEl) {
                    titleEl.textContent = result.source.indexOf("作品简介") !== -1
                        ? "作品简介" : "创作背景";
                }
                body.innerHTML =
                    '<p class="poem-flip__back-text">' + escapeHtml(result.text) + '</p>' +
                    '<p class="poem-flip__back-src">联网资料：' + escapeHtml(result.source) + '</p>';
                card.dataset.bgState = "done";
                return;
            }
            body.innerHTML =
                '<p class="poem-flip__back-text poem-flip__back-text--empty">暂无该诗词写作背景。</p>' +
                '<p class="poem-flip__back-src">已联网检索（百度百科、中文维基百科两条通道），' +
                '这一篇暂时没有取到可用资料。诗泉接口只提供诗文本身，' +
                '《' + escapeHtml(poem.title) + '》的背景欢迎在赏析页自行补充。</p>';
            card.dataset.bgState = "empty";
        });
    }

    /**
     * 生成一张可翻转的诗词卡片
     * @param {object} poem normalizePoem 之后的诗词
     */
    function createPoemCard(poem) {
        var metaParts = [];
        if (poem.dynasty) metaParts.push(poem.dynasty);
        if (poem.author) metaParts.push(poem.author);
        if (poem.genre) metaParts.push(poem.genre);
        var meta = metaParts.join(" · ");

        var local = localBackground(poem);

        var card = document.createElement("div");
        card.className = "poem-flip";
        card.setAttribute("tabindex", "0");
        card.setAttribute("role", "button");
        card.setAttribute("aria-pressed", "false");
        card.setAttribute("aria-label", "《" + poem.title + "》：点击翻转查看创作背景");
        card.__poem = poem;
        card.dataset.bgState = local ? "done" : "pending";

        var backHtml = local
            ? '<p class="poem-flip__back-text">' + escapeHtml(local) + '</p>' +
              '<p class="poem-flip__back-src">资料：本站整理</p>'
            : '<p class="poem-flip__back-text poem-flip__back-text--idle">' +
              "这一篇本站资料库尚未收录，翻面后会实时联网检索它的创作背景。</p>";

        card.innerHTML =
            '<div class="poem-flip__inner">' +
                '<article class="poem-flip__face poem-flip__face--front">' +
                    '<div class="poem-flip__head">' +
                        '<p class="poem-flip__meta">' + escapeHtml(meta) + '</p>' +
                        '<h3 class="poem-flip__title">' + escapeHtml(poem.title) + '</h3>' +
                    '</div>' +
                    '<p class="poem-flip__content">' + escapeHtml(poem.content) + '</p>' +
                    '<span class="poem-flip__hint">点击翻面 · 看创作背景</span>' +
                '</article>' +
                '<article class="poem-flip__face poem-flip__face--back">' +
                    '<h4 class="poem-flip__back-title">创作背景</h4>' +
                    '<div class="poem-flip__back-body">' + backHtml + '</div>' +
                    '<p class="poem-flip__back-meta">' + escapeHtml(meta) + '</p>' +
                    '<span class="poem-flip__back-hint">点击返回诗句</span>' +
                '</article>' +
            '</div>';

        return card;
    }

    /**
     * 按诗人检索时，结果上方先放一张「生平速览」小卡片
     * 数据来自 js/poets-data.js（诗泉只给作品，生平由本站档案提供）
     * 内容常驻展开，不再折叠
     */
    function findPoetInArchive(name) {
        var list = window.POETS || [];
        for (var i = 0; i < list.length; i++) {
            if (list[i].name === name) return list[i];
        }
        return null;
    }

    function createAuthorBio(name) {
        var poet = findPoetInArchive(name);
        if (!poet) return null;

        var card = document.createElement("div");
        card.className = "poet-bio poet-bio--inline is-open";
        card.innerHTML =
            '<div class="poet-bio__head">' +
                '<span class="poet-bio__name">' + escapeHtml(poet.name) + '</span>' +
                '<span class="poet-bio__sub">' + escapeHtml(poet.dynasty) + " · " +
                    escapeHtml(poet.years) + " · " + escapeHtml(poet.zi) + '</span>' +
                '<span class="poet-bio__tag">生平速览</span>' +
            '</div>' +
            '<div class="poet-bio__body">' +
                (typeof window.poetBioBodyHtml === "function"
                    ? window.poetBioBodyHtml(poet)
                    : '<p class="poet-bio__text">' + escapeHtml(poet.bio) + '</p>') +
            '</div>';
        return card;
    }

    /* ========================================================
       三、诗词赏析页（poems.html）
       ======================================================== */
    var poemSearchForm = document.getElementById("poemSearchForm");
    var poemSearchInput = document.getElementById("poemSearchInput");
    var poemResults = document.getElementById("poemResults");
    var poemSearchBtn = document.getElementById("poemSearchBtn");

    if (poemResults) {
        var currentController = null;
        var SEARCH_MIN_LENGTH = 3;   // /api/search 要求关键词至少 3 个字
        var AUTHOR_SHOW_LIMIT = 8;   // 诗人作品只展示两排八首
        var authorIdCache = {};      // 诗人名 -> { id, name }，避免重复查询

        function startRequest() {
            if (currentController) currentController.abort();
            currentController = new AbortController();
            return currentController.signal;
        }

        function showMessage(kind, text) {
            var cls = kind === "error" ? "poem-results__error"
                : kind === "loading" ? "poem-results__loading"
                : "poem-results__empty";
            poemResults.classList.remove("poem-results--grid");
            poemResults.innerHTML = '<p class="' + cls + '">' + escapeHtml(text) + '</p>';
        }

        function preparePoems(raws) {
            return (raws || []).map(normalizePoem).filter(function (poem) {
                return poem && (poem.title || poem.content);
            });
        }

        /**
         * 渲染结果列表
         * @param {Array} poems 已规范化的诗词
         * @param {string} tipText 列表上方的统计提示
         * @param {string} emptyText 没有结果时的提示
         */
        function renderList(poems, tipText, emptyText) {
            poemResults.innerHTML = "";

            if (!poems.length) {
                showMessage("empty", emptyText);
                return false;
            }

            // 一列三个卡片
            poemResults.classList.add("poem-results--grid");

            if (tipText) {
                var tip = document.createElement("p");
                tip.className = "poem-search__hint";
                tip.textContent = tipText;
                poemResults.appendChild(tip);
            }

            poems.forEach(function (poem) {
                poemResults.appendChild(createPoemCard(poem));
            });

            // 发牌：检索结果从「诗海寻章」标题处逐张落下
            if (window.CardDeal) {
                window.CardDeal.deal(poemResults, {
                    anchor: "#search-section .section-head h2",
                    fade: ["#search-section .section-head", "#search-section .poem-search"]
                });
            }

            return true;
        }

        function handleRequestError(err) {
            if (err && err.name === "AbortError") return;
            var msg = (err && err.message) || "网络异常";
            showMessage("error", "加载失败：" + msg + "。请检查网络后重试。");
        }

        function setPoemLoading(loading) {
            if (loading) {
                poemResults.classList.remove("poem-results--grid");
                poemResults.innerHTML = '<p class="poem-results__loading">正在检索诗海……</p>';
                if (poemSearchBtn) {
                    poemSearchBtn.disabled = true;
                    poemSearchBtn.textContent = "检索中…";
                }
            } else {
                if (poemSearchBtn) {
                    poemSearchBtn.disabled = false;
                    poemSearchBtn.textContent = "搜　索";
                }
            }
        }

        /**
         * 按关键词全文检索
         * 接口：GET /api/search?q=关键词（q 至少 3 个字，否则返回 400）
         */
        function searchPoems(keyword) {
            keyword = (keyword || "").trim();
            if (!keyword) {
                showMessage("empty", "请输入诗词名、作者或诗句进行搜索。");
                return;
            }

            var signal = startRequest();
            setPoemLoading(true);

            // 本站诗人档案里有这个名字，直接按作者取作品，顺带给出生平速览卡
            // （否则「孟浩然」这种三字名字会被当成全文检索，只出诗不出人）
            if (findPoetInArchive(keyword)) {
                fetchAuthorPoems(keyword, AUTHOR_SHOW_LIMIT, signal)
                    .then(function (result) { renderAuthorResult(result, keyword, true); })
                    .catch(handleRequestError)
                    .finally(function () { setPoemLoading(false); });
                return;
            }

            // 1~2 个字时全文检索会被拒，先把它当诗人名去查作品（李白、杜甫都是两个字）
            if (keyword.length < SEARCH_MIN_LENGTH) {
                fetchAuthorPoems(keyword, AUTHOR_SHOW_LIMIT, signal)
                    .then(function (result) { renderAuthorResult(result, keyword, true); })
                    .catch(handleRequestError)
                    .finally(function () { setPoemLoading(false); });
                return;
            }

            apiFetch("/search", { q: keyword }, signal)
                .then(function (data) {
                    var poems = preparePoems(extractPoems(data));
                    // 诗名完全命中、部分命中的排前面，方便直接看到要找的那首
                    poems.sort(function (a, b) {
                        return matchRank(b, keyword) - matchRank(a, keyword);
                    });
                    poems = poems.slice(0, 30);
                    renderList(
                        poems,
                        "共找到 " + poems.length + " 首与“" + keyword + "”相关的作品",
                        "未找到与“" + keyword + "”相关的诗词，换一个更具体的诗句或诗名再试试。"
                    );
                })
                .catch(handleRequestError)
                .finally(function () { setPoemLoading(false); });
        }

        /**
         * 诗名匹配度：完全一样 > 包含关键词 > 只在诗文中出现
         */
        function matchRank(poem, keyword) {
            if (poem.title === keyword) return 2;
            if (poem.title.indexOf(keyword) !== -1) return 1;
            return 0;
        }

        /**
         * 按诗人名取作品（两步走）
         * 1) GET /api/poems/random?author=李白 —— 只用它拿到 author.id
         * 2) GET /api/poems?authorId=xxx&pageSize=N —— 用作者 ID 拉作品列表
         * 因为 /api/poems?author=李白 里的 author 参数会被服务端忽略，必须用 authorId
         */
        function fetchAuthorPoems(author, limit, signal) {
            var resolveId = authorIdCache[author]
                ? Promise.resolve(authorIdCache[author])
                : apiFetch("/poems/random", { author: author }, signal).then(function (payload) {
                    var first = extractPoems(payload)[0];
                    var info = first && first.author;
                    if (!info || !info.id) return null;
                    var hit = { id: info.id, name: info.name || author };
                    authorIdCache[author] = hit;
                    return hit;
                });

            return resolveId.then(function (hit) {
                if (!hit) return null;
                return apiFetch("/poems", { authorId: hit.id, pageSize: limit }, signal)
                    .then(function (data) {
                        var poems = preparePoems(extractPoems(data));
                        if (poems.length) return poems;
                        return collectRandomPoems(hit.name, limit, signal);  // 兜底
                    })
                    .then(function (poems) {
                        return { author: hit.name, poems: poems };
                    });
            });
        }

        /**
         * 兜底方案：多次调用随机接口并按 id 去重，凑够需要的首数
         */
        function collectRandomPoems(author, limit, signal) {
            var seen = {};
            var result = [];
            var maxTry = limit * 3;

            function once() {
                if (result.length >= limit || maxTry <= 0) {
                    return Promise.resolve(result);
                }
                maxTry--;
                return apiFetch("/poems/random", { author: author }, signal)
                    .then(function (payload) {
                        var poem = normalizePoem(extractPoems(payload)[0]);
                        if (poem && !seen[poem.id]) {
                            seen[poem.id] = true;
                            result.push(poem);
                        }
                        return once();
                    })
                    .catch(function (err) {
                        if (err && err.name === "AbortError") throw err;
                        return result;   // 偶发失败就用已取到的部分
                    });
            }

            return once();
        }

        function renderAuthorResult(result, author, fromSearch) {
            if (!result) {
                var inArchive = !!findPoetInArchive(author);
                if (inArchive) {
                    showMessage("empty",
                        "诗泉暂未收录「" + author + "」的作品（该库以唐诗、宋诗为主），" +
                        "下面是本站整理的他的生平，可以先读其人。");
                } else if (fromSearch) {
                    showMessage("empty",
                        "诗泉的全文检索要求关键词至少 3 个字；「" + author + "」也不在诗泉的诗人库里。" +
                        "可以改搜三字以上的诗名或诗句，例如“静夜思”“登鹳雀楼”“床前明月光”。");
                } else {
                    showMessage("empty",
                        "诗泉暂未收录「" + author + "」的作品（该库以唐诗、宋诗为主），" +
                        "可以换一位诗人试试，或直接搜索诗句关键词。");
                }
                // 作品没取到也要把生平卡摆上，别让访客白跑一趟
                var bioEmpty = createAuthorBio(author);
                if (bioEmpty) poemResults.insertBefore(bioEmpty, poemResults.firstChild);
                return;
            }
            var shown = (result.poems || []).slice(0, AUTHOR_SHOW_LIMIT);
            renderList(
                shown,
                result.author + " · 共取到 " + result.poems.length + " 首 · 展示前 " +
                    shown.length + " 首",
                "「" + author + "」的作品暂时没有取到，请稍后重试。"
            );

            // 第一排放一张生平速览小卡片（档案里有这位诗人才会插入）
            var bio = createAuthorBio(result.author);
            if (bio && poemResults.classList.contains("poem-results--grid")) {
                poemResults.insertBefore(bio, poemResults.firstChild);
            }
        }

        /**
         * 按作者加载（poems.html?author=孟浩然 进入时调用）
         */
        function loadPoemsByAuthor(author, limit) {
            author = (author || "").trim();
            if (!author) return;

            var signal = startRequest();
            setPoemLoading(true);
            poemResults.scrollIntoView({ behavior: "smooth", block: "center" });

            fetchAuthorPoems(author, limit || AUTHOR_SHOW_LIMIT, signal)
                .then(function (result) { renderAuthorResult(result, author); })
                .catch(handleRequestError)
                .finally(function () { setPoemLoading(false); });
        }

        if (poemSearchForm && poemSearchInput) {
            poemSearchForm.addEventListener("submit", function (e) {
                e.preventDefault();
                searchPoems(poemSearchInput.value);
            });
        }

        // 页面初始化：解析 URL 中的 author 参数
        var params = new URLSearchParams(window.location.search);
        var authorParam = params.get("author");
        if (authorParam) {
            if (poemSearchInput) poemSearchInput.value = authorParam;
            loadPoemsByAuthor(authorParam, AUTHOR_SHOW_LIMIT);
        }
    }

    /* ========================================================
       四、诗人页（poets.html）：流派卡片的展开与诗人标签
       「查找诗人」「诗人简表」由 js/poets-page.js 接管
       ======================================================== */
    var schoolGrid = document.getElementById("schoolGrid");

    var SCHOOL_POETS = {
        romantic:  ["李白", "屈原", "李贺", "苏轼"],
        realist:   ["杜甫", "白居易", "元稹", "陆游"],
        landscape: ["王维", "孟浩然", "陶渊明", "柳宗元"],
        frontier:  ["高适", "岑参", "王昌龄", "王之涣"]
    };

    if (schoolGrid) {
        Object.keys(SCHOOL_POETS).forEach(function (school) {
            var card = schoolGrid.querySelector('[data-school="' + school + '"]');
            if (!card) return;
            var poetsBox = card.querySelector(".school-card__poets");
            if (!poetsBox) return;

            SCHOOL_POETS[school].forEach(function (poetName) {
                var chip = document.createElement("button");
                chip.type = "button";
                chip.className = "poet-chip";
                chip.textContent = poetName;
                chip.addEventListener("click", function (e) {
                    e.stopPropagation();
                    window.location.href =
                        "poems.html?author=" + encodeURIComponent(poetName);
                });
                poetsBox.appendChild(chip);
            });
        });

        schoolGrid.addEventListener("click", function (e) {
            var card = e.target.closest(".school-card");
            if (!card) return;
            if (e.target.closest(".poet-chip")) return;

            var poetsBox = card.querySelector(".school-card__poets");
            var isOpen = card.classList.toggle("is-open");
            if (poetsBox) {
                poetsBox.hidden = !isOpen;
            }
        });
    }
})();