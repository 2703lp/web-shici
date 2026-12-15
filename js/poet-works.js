/* ============================================================
   代表作 chips 的点击效果
   ------------------------------------------------------------
   生平卡里的“代表作”标签点一下就展开这首诗的正文：
   1) 先查本站常备短诗文本（点开即见，不依赖网络）；
   2) 没有就向诗泉检索诗名，命中同名作品即用；
   3) 仍未取到就按作者取随机作品比对诗题；
   4) 都失败，给出赏析页检索入口，不编造诗文。
   ============================================================ */
(function () {
    "use strict";

    var API_BASE = "https://poetry.palemoky.com/api";

    /* ---------- 本站常备短诗（只收通行版本，逐字核对） ---------- */
    var TEXT_BANK = {
        "对酒": "不惜千金买宝刀，貂裘换酒也堪豪。\n一腔热血勤珍重，洒去犹能化碧涛。",
        "本事诗": "春雨楼头尺八箫，何时归看浙江潮？\n芒鞋破钵无人识，踏过樱花第几桥。",
        "长相思·山一程": "山一程，水一程，身向榆关那畔行，夜深千帐灯。\n" +
            "风一更，雪一更，聒碎乡心梦不成，故园无此声。",
        "竹石": "咬定青山不放松，立根原在破岩中。\n千磨万击还坚劲，任尔东西南北风。",
        "苔": "白日不到处，青春恰自来。\n苔花如米小，也学牡丹开。",
        "己亥杂诗": "浩荡离愁白日斜，吟鞭东指即天涯。\n落红不是无情物，化作春泥更护花。",
        "石灰吟": "千锤万凿出深山，烈火焚烧若等闲。\n粉骨碎身浑不怕，要留清白在人间。",
        "画鸡": "头上红冠不用裁，满身雪白走将来。\n平生不敢轻言语，一叫千门万户开。",
        "天净沙·秋思": "枯藤老树昏鸦，小桥流水人家，古道西风瘦马。\n夕阳西下，断肠人在天涯。",
        "墨梅": "我家洗砚池头树，朵朵花开淡墨痕。\n不要人夸好颜色，只留清气满乾坤。",
        "泊船瓜洲": "京口瓜洲一水间，钟山只隔数重山。\n春风又绿江南岸，明月何时照我还。",
        "梅花": "墙角数枝梅，凌寒独自开。\n遥知不是雪，为有暗香来。",
        "示儿": "死去元知万事空，但悲不见九州同。\n王师北定中原日，家祭无忘告乃翁。",
        "游山西村": "莫笑农家腊酒浑，丰年留客足鸡豚。\n山重水复疑无路，柳暗花明又一村。",
        "小池": "泉眼无声惜细流，树阴照水爱晴柔。\n小荷才露尖尖角，早有蜻蜓立上头。",
        "咏柳": "碧玉妆成一树高，万条垂下绿丝绦。\n不知细叶谁裁出，二月春风似剪刀。",
        "回乡偶书": "少小离家老大回，乡音无改鬓毛衰。\n儿童相见不相识，笑问客从何处来。",
        "登鹳雀楼": "白日依山尽，黄河入海流。\n欲穷千里目，更上一层楼。",
        "凉州词": "黄河远上白云间，一片孤城万仞山。\n羌笛何须怨杨柳，春风不度玉门关。",
        "春晓": "春眠不觉晓，处处闻啼鸟。\n夜来风雨声，花落知多少。",
        "过故人庄": "故人具鸡黍，邀我至田家。\n绿树村边合，青山郭外斜。\n" +
            "开轩面场圃，把酒话桑麻。\n待到重阳日，还来就菊花。",
        "出塞": "秦时明月汉时关，万里长征人未还。\n但使龙城飞将在，不教胡马度阴山。",
        "芙蓉楼送辛渐": "寒雨连江夜入吴，平明送客楚山孤。\n洛阳亲友如相问，一片冰心在玉壶。",
        "竹里馆": "独坐幽篁里，弹琴复长啸。\n深林人不知，明月来相照。",
        "山居秋暝": "空山新雨后，天气晚来秋。\n明月松间照，清泉石上流。\n" +
            "竹喧归浣女，莲动下渔舟。\n随意春芳歇，王孙自可留。",
        "静夜思": "床前明月光，疑是地上霜。\n举头望明月，低头思故乡。",
        "春望": "国破山河在，城春草木深。\n感时花溅泪，恨别鸟惊心。\n" +
            "烽火连三月，家书抵万金。\n白头搔更短，浑欲不胜簪。",
        "登高": "风急天高猿啸哀，渚清沙白鸟飞回。\n无边落木萧萧下，不尽长江滚滚来。\n" +
            "万里悲秋常作客，百年多病独登台。\n艰难苦恨繁霜鬓，潦倒新停浊酒杯。",
        "枫桥夜泊": "月落乌啼霜满天，江枫渔火对愁眠。\n姑苏城外寒山寺，夜半钟声到客船。",
        "秋词": "自古逢秋悲寂寥，我言秋日胜春朝。\n晴空一鹤排云上，便引诗情到碧霄。",
        "江雪": "千山鸟飞绝，万径人踪灭。\n孤舟蓑笠翁，独钓寒江雪。",
        "山行": "远上寒山石径斜，白云生处有人家。\n停车坐爱枫林晚，霜叶红于二月花。",
        "泊秦淮": "烟笼寒水月笼沙，夜泊秦淮近酒家。\n商女不知亡国恨，隔江犹唱后庭花。",
        "夜雨寄北": "君问归期未有期，巴山夜雨涨秋池。\n何当共剪西窗烛，却话巴山夜雨时。",
        "七步诗": "煮豆持作羹，漉豉以为汁。\n萁在釜下燃，豆在釜中泣。\n本自同根生，相煎何太急？",
        "归园田居": "种豆南山下，草盛豆苗稀。\n晨兴理荒秽，带月荷锄归。\n" +
            "道狭草木长，夕露沾我衣。\n衣沾不足惜，但使愿无违。",
        "饮酒": "结庐在人境，而无车马喧。\n问君何能尔？心远地自偏。\n" +
            "采菊东篱下，悠然见南山。\n山气日夕佳，飞鸟相与还。\n此中有真意，欲辨已忘言。"
    };

    var cache = {};

    function escapeHtml(str) {
        return String(str === null || str === undefined ? "" : str)
            .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
    }

    function bareTitle(str) {
        return String(str || "").replace(/《|》/g, "").replace(/\s+/g, "").trim();
    }

    function pickName(value) {
        if (!value) return "";
        return typeof value === "string" ? value : (value.name || "");
    }

    function linesOf(poem) {
        var content = poem && poem.content;
        if (Array.isArray(content)) return content.join("\n");
        if (typeof content === "string") return content.replace(/\r\n/g, "\n").trim();
        return "";
    }

    function getJson(path, params, timeout) {
        var url = API_BASE + path;
        if (params) {
            var query = Object.keys(params).map(function (key) {
                return key + "=" + encodeURIComponent(params[key]);
            }).join("&");
            url += "?" + query;
        }
        var controller = new AbortController();
        var timer = window.setTimeout(function () { controller.abort(); }, timeout || 6000);
        return fetch(url, { signal: controller.signal })
            .then(function (res) { return res.text(); })
            .then(function (text) {
                window.clearTimeout(timer);
                try { return JSON.parse(text); } catch (err) { return null; }
            }, function (err) {
                window.clearTimeout(timer);
                throw err;
            });
    }

    function extractList(payload) {
        if (!payload) return [];
        var data = payload.data !== undefined ? payload.data : payload;
        if (Array.isArray(data)) return data;
        if (!data || typeof data !== "object") return [];
        if (Array.isArray(data.list)) return data.list;
        if (Array.isArray(data.records)) return data.records;
        if (Array.isArray(data.items)) return data.items;
        if (Array.isArray(data.content)) return data.content;
        return data.title ? [data] : [];
    }

    /** 诗泉检索：先按诗名全文搜，再按作者随机比对 */
    function fetchFromApi(title, author) {
        var tasks = [];
        if (title.length >= 3) {
            tasks.push(getJson("/search", { q: title }).then(function (payload) {
                var list = extractList(payload);
                for (var i = 0; i < list.length; i++) {
                    if (bareTitle(list[i].title) === title) return list[i];
                }
                return null;
            }).catch(function () { return null; }));
        }
        tasks.push(getJson("/poems/random", { author: author }).then(function (payload) {
            var list = extractList(payload);
            for (var i = 0; i < list.length; i++) {
                if (bareTitle(list[i].title) === title) return list[i];
            }
            return null;
        }).catch(function () { return null; }));

        return Promise.all(tasks).then(function (list) {
            for (var i = 0; i < list.length; i++) {
                if (list[i]) return list[i];
            }
            return null;
        });
    }

    function renderPanel(panel, title, author, html) {
        panel.innerHTML = html;
        panel.hidden = false;
    }

    function showPoem(panel, title, author) {
        var key = title + "|" + author;

        if (cache[key]) {
            renderPanel(panel, title, author, cache[key]);
            return;
        }

        var local = TEXT_BANK[title];
        if (local) {
            var html = '<div class="poet-work-panel__head">《' + escapeHtml(title) + '》' +
                '<span>' + escapeHtml(author) + '</span></div>' +
                '<p class="poet-work-panel__text">' + escapeHtml(local) + '</p>' +
                '<p class="poet-work-panel__src">文本：本站校订（通行版本）</p>';
            cache[key] = html;
            renderPanel(panel, title, author, html);
            return;
        }

        renderPanel(panel, title, author,
            '<p class="poet-work-panel__loading">正在取《' + escapeHtml(title) + '》的原文……</p>');

        fetchFromApi(title, author).then(function (poem) {
            if (poem && linesOf(poem)) {
                var lines = linesOf(poem);
                var stamp = typeof poem.dynasty === "string" ? poem.dynasty
                    : (poem.dynasty && poem.dynasty.name) || "";
                var head = '<div class="poet-work-panel__head">《' +
                    escapeHtml(bareTitle(poem.title) || title) + '》<span>' +
                    escapeHtml(stamp ? stamp + " · " : "") + escapeHtml(author) + '</span></div>';
                var html = head +
                    '<p class="poet-work-panel__text">' + escapeHtml(lines) + '</p>' +
                    '<p class="poet-work-panel__src">文本：诗泉诗库</p>';
                cache[key] = html;
                renderPanel(panel, title, author, html);
                return;
            }
            renderPanel(panel, title, author,
                '<p class="poet-work-panel__empty">诗泉暂未取到《' + escapeHtml(title) +
                '》的全文，可到赏析页检索同名篇目。</p>' +
                '<a class="poet-work-panel__link" href="poems.html?q=' +
                encodeURIComponent(title) + '">去诗词赏析页检索 →</a>');
        }).catch(function () {
            renderPanel(panel, title, author,
                '<p class="poet-work-panel__empty">联网取原文失败，可到赏析页检索同名篇目。</p>' +
                '<a class="poet-work-panel__link" href="poems.html?q=' +
                encodeURIComponent(title) + '">去诗词赏析页检索 →</a>');
        });
    }

    document.addEventListener("click", function (event) {
        var target = event.target;
        if (!target || typeof target.closest !== "function") return;
        var chip = target.closest(".poet-work");
        if (!chip) return;

        var card = chip.closest(".poet-bio");
        var panel = card && card.querySelector(".poet-work-panel");
        if (!panel) return;

        var title = bareTitle(chip.dataset.title);
        var author = chip.dataset.author || "";
        var same = !panel.hidden && panel.dataset.title === title;

        Array.prototype.forEach.call(card.querySelectorAll(".poet-work"), function (btn) {
            btn.classList.remove("is-active");
        });

        if (same) {
            panel.hidden = true;
            panel.dataset.title = "";
            return;
        }

        chip.classList.add("is-active");
        panel.dataset.title = title;
        showPoem(panel, title, author);
        panel.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
})();
