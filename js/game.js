/* ============================================================
   诗词雅戏 · 交互
   ------------------------------------------------------------
   三个玩法共用一套答题板：猜诗题（四选一）、补诗句（填空）、
   诗谜（四选一）。每题作答后给解析与出处，一局五题。
   另有三件事：
   1. 每日题库：按日期做种子，当天题目固定、隔天自动换新；
   2. 每日次数：每种玩法每天 50 次，跨天 00:00 重置；
   3. 积分与兑换：答对一题加 1 分，2000 / 3000 分可兑书。
   ============================================================ */
(function () {
    "use strict";

    var DATA = window.POEM_GAME || { guess: [], fill: [], riddle: [] };
    var board = document.getElementById("gameBoard");
    if (!board) return;

    var MODES = {
        guess: { name: "猜诗题", tip: "看两句诗，选出它出自哪一篇" },
        fill: { name: "补诗句", tip: "把缺的那一句补完整" },
        riddle: { name: "诗谜", tip: "读谜面，猜出对应的诗篇或诗人" }
    };

    var ROUND = 5;              // 一局五题，与首页「一屏五张」以外的数字无关
    var DAILY_LIMIT = 50;       // 每种玩法每天次数
    var KEY_POINTS = "moyun.points";
    var KEY_QUOTA = "moyun.game.quota";
    var KEY_ORDERS = "moyun.orders";
    var KEY_SHIP = "moyun.shipping";

    var REWARDS = [
        {
            id: "tangshi",
            name: "《唐诗三百首》",
            desc: "蘅塘退士编，通行注本，平装一册",
            cost: 2000,
            tag: "入门共读"
        },
        {
            id: "songci",
            name: "《宋词三百首》+《人间词话》",
            desc: "两册套装：词选一册，词话一册，可对读",
            cost: 3000,
            tag: "进阶细读"
        }
    ];

    /* ------------------------------------------------------------
       本地存储：积分、次数、兑换单、收货信息
       ------------------------------------------------------------ */
    function pad2(n) { return (n < 10 ? "0" : "") + n; }

    function dateKey(date) {
        return date.getFullYear() + "-" + pad2(date.getMonth() + 1) + "-" + pad2(date.getDate());
    }

    function safeGet(key) {
        try { return window.localStorage.getItem(key); } catch (e) { return null; }
    }

    function safeSet(key, value) {
        try { window.localStorage.setItem(key, value); } catch (e) { /* 隐私模式忽略 */ }
    }

    function getPoints() {
        var n = parseInt(safeGet(KEY_POINTS), 10);
        return isNaN(n) || n < 0 ? 0 : n;
    }

    function setPoints(n) {
        safeSet(KEY_POINTS, String(Math.max(0, Math.round(n))));
    }

    function readJSON(key, fallback) {
        try {
            var raw = safeGet(key);
            return raw ? JSON.parse(raw) : fallback;
        } catch (e) {
            return fallback;
        }
    }

    /** 今日剩余次数（跨天自动补满） */
    function quota() {
        var today = dateKey(new Date());
        var q = readJSON(KEY_QUOTA, null);
        if (!q || q.date !== today) {
            q = { date: today, guess: DAILY_LIMIT, fill: DAILY_LIMIT, riddle: DAILY_LIMIT };
            safeSet(KEY_QUOTA, JSON.stringify(q));
        }
        return q;
    }

    function remaining(mode) {
        var n = quota()[mode];
        return typeof n === "number" ? n : DAILY_LIMIT;
    }

    function takeQuota(mode) {
        var q = quota();
        if (q[mode] <= 0) return false;
        q[mode] -= 1;
        safeSet(KEY_QUOTA, JSON.stringify(q));
        return true;
    }

    function addPoints(delta) {
        var v = getPoints() + delta;
        setPoints(v);
        return v;
    }

    /* ------------------------------------------------------------
       每日题库：同一天同一套题，隔天换一批
       ------------------------------------------------------------ */
    function hashCode(str) {
        var hash = 2166136261;
        for (var i = 0; i < str.length; i++) {
            hash ^= str.charCodeAt(i);
            hash = Math.imul(hash, 16777619);
        }
        return hash >>> 0;
    }

    function mulberry32(seed) {
        var a = seed >>> 0;
        return function () {
            a = (a + 0x6D2B79F5) >>> 0;
            var t = a;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function clone(obj) {
        var copy = {};
        for (var key in obj) {
            if (Object.prototype.hasOwnProperty.call(obj, key)) {
                copy[key] = Array.isArray(obj[key]) ? obj[key].slice() : obj[key];
            }
        }
        return copy;
    }

    function dailyList(mode) {
        var rand = mulberry32(hashCode(dateKey(new Date()) + "|" + mode));
        var pool = (DATA[mode] || []).map(function (item) {
            var copy = clone(item);
            if (Array.isArray(copy.options) && copy.options.length > 1) {
                // 选项也按当天种子打乱，避免正解总落在 A
                for (var k = copy.options.length - 1; k > 0; k--) {
                    var m = Math.floor(rand() * (k + 1));
                    var tmp = copy.options[k];
                    copy.options[k] = copy.options[m];
                    copy.options[m] = tmp;
                }
            }
            return copy;
        });
        if (!pool.length) return [];
        for (var i = pool.length - 1; i > 0; i--) {
            var j = Math.floor(rand() * (i + 1));
            var t = pool[i];
            pool[i] = pool[j];
            pool[j] = t;
        }
        return pool.slice(0, Math.min(ROUND, pool.length));
    }

    function dayLabel() {
        var now = new Date();
        return (now.getMonth() + 1) + " 月 " + now.getDate() + " 日";
    }

    /* ------------------------------------------------------------
       答题板状态
       ------------------------------------------------------------ */
    var state = {
        mode: "guess",
        list: [],
        index: 0,
        right: 0,
        answered: 0,
        done: false,
        counted: false
    };

    function escapeHtml(str) {
        return String(str === null || str === undefined ? "" : str)
            .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
    }

    function normalize(text) {
        return String(text || "")
            .replace(/[，。！？、；：""''《》（）()·—…,.!?;:\s"']/g, "")
            .trim();
    }

    function current() {
        return state.list[state.index];
    }

    function startMode(mode) {
        state.mode = MODES[mode] ? mode : "guess";
        state.list = dailyList(state.mode);
        state.index = 0;
        state.right = 0;
        state.answered = 0;
        state.done = false;
        state.counted = false;
        render();
    }

    /* 一局里第一次作答才扣一次次数，避免误点就消耗额度 */
    function ensureCounted() {
        if (state.counted) return true;
        if (!takeQuota(state.mode)) return false;
        state.counted = true;
        return true;
    }

    function scoreRight() {
        state.right += 1;
        addPoints(1);
    }

    /* ------------------------------------------------------------
       渲染：答题板
       ------------------------------------------------------------ */
    function renderTabs() {
        var tabs = Object.keys(MODES).map(function (key) {
            var active = key === state.mode ? " is-active" : "";
            return '<button type="button" class="game-tab' + active +
                '" data-mode="' + key + '">' + MODES[key].name +
                '<span class="game-tab__left">' + remaining(key) + '</span></button>';
        }).join("");
        return '<div class="game-tabs" role="tablist">' + tabs + '</div>';
    }

    function renderQuotaBar() {
        return '<div class="game-quota">' +
                '<span class="game-quota__day">' + dayLabel() + ' · 今日题库</span>' +
                '<span>本玩法今日剩余 <b>' + remaining(state.mode) + '</b> / ' + DAILY_LIMIT + ' 次</span>' +
                '<span class="game-quota__points">累计积分 <b>' + getPoints() + '</b></span>' +
                '<span class="game-quota__hint">每天 00:00 补满；每局 ' + ROUND + ' 题，完成一局记 1 次，答对一题 +1 分</span>' +
            '</div>';
    }

    function renderHead() {
        var total = state.list.length;
        var meta = MODES[state.mode];
        return '<div class="game-head">' +
                '<h2 class="game-title">' + escapeHtml(meta.name) + '</h2>' +
                '<div class="game-stats">' +
                    '<span>答对 <b>' + state.right + '</b></span>' +
                    '<span>已答 <b>' + state.answered + '</b></span>' +
                    '<span>第 <b>' + Math.min(state.index + 1, total) + '</b> / ' + total + ' 题</span>' +
                '</div>' +
            '</div>' +
            '<p class="game-qmeta">' + escapeHtml(meta.tip) + '</p>';
    }

    function renderProgress() {
        var total = state.list.length || 1;
        var percent = Math.round((state.index / total) * 100);
        return '<div class="game-progress"><div class="game-progress__bar" style="width:' +
            percent + '%"></div></div>';
    }

    function renderEmptyQuota() {
        var next = "明日 00:00";
        return '<div class="game-summary game-summary--out">' +
                '<h3>今日次数已用完</h3>' +
                '<p>「' + escapeHtml(MODES[state.mode].name) + '」今天已答满 ' + DAILY_LIMIT +
                ' 次，' + next + ' 自动补满。可以换个玩法，或去兑换页看看积分。</p>' +
                '<div class="game-actions" style="justify-content:center">' +
                    '<a class="btn btn--solid" href="#rewardBoard">看积分与兑换</a>' +
                '</div>' +
            '</div>';
    }

    function optionHtml(options, answered, chosen, answer) {
        return '<div class="game-options">' + options.map(function (opt, i) {
            var cls = "game-option";
            if (answered) {
                if (opt === answer) cls += " is-right";
                else if (opt === chosen) cls += " is-wrong";
            }
            return '<button type="button" class="' + cls + '" data-value="' +
                escapeHtml(opt) + '"' + (answered ? " disabled" : "") + '>' +
                '<span class="game-option__key">' + "ABCD".charAt(i) + '</span>' +
                '<span>' + escapeHtml(opt) + '</span>' +
            '</button>';
        }).join("") + '</div>';
    }

    function questionBody(q, answered, chosen) {
        if (state.mode === "fill") {
            var lines = String(q.lines || "").replace(/______/g,
                '<span class="game-blank">＿＿＿＿＿＿</span>');
            return '<p class="game-lines">' + lines.replace(/\n/g, "<br>") + '</p>' +
                '<div class="game-fill">' +
                    '<input type="text" id="gameAnswer" autocomplete="off" ' +
                        'placeholder="输入缺的那一句，标点可省略"' +
                        (answered ? " disabled" : "") + '>' +
                    '<button type="button" class="btn btn--solid" id="gameSubmit"' +
                        (answered ? " disabled" : "") + '>对　答</button>' +
                    '<button type="button" class="btn btn--ghost" id="gameHint"' +
                        (answered ? " disabled" : "") + '>提　示</button>' +
                '</div>';
        }

        var meta = "";
        if (state.mode === "guess") {
            meta = '<p class="game-qmeta">' + escapeHtml(q.dynasty + " · " + q.author) +
                '　这两句出自哪一篇？</p>';
        } else {
            meta = '<p class="game-qmeta">谜面</p>';
        }
        var prompt = state.mode === "guess" ? q.lines : q.clue;
        return meta +
            '<p class="game-lines">' + escapeHtml(prompt) + '</p>' +
            optionHtml(q.options, answered, chosen, q.answer);
    }

    function feedbackHtml(q, ok, chosen) {
        var head = ok
            ? '<p><strong>答对了，积分 +1。</strong>答案是 ' + escapeHtml(q.answer) + '。</p>'
            : '<p><strong>没猜中。</strong>正确答案是 ' + escapeHtml(q.answer) +
                (chosen ? '，你选的是 ' + escapeHtml(chosen) : "") + '。</p>';
        var note = q.note ? '<p>' + escapeHtml(q.note) + '</p>' : "";
        return '<div class="game-feedback">' + head + note + '</div>';
    }

    function renderSummary() {
        var total = state.list.length;
        var rate = total ? Math.round((state.right / total) * 100) : 0;
        var words = rate >= 90 ? "腹有诗书，可以对坐论道了。"
            : rate >= 70 ? "底子扎实，再读几遍更稳。"
            : rate >= 40 ? "已入门径，把错题的诗再读一遍。"
            : "诗海初航，慢慢来，先读熟这几首。";
        return '<div class="game-summary">' +
                '<h3>本局结束</h3>' +
                '<p>共 ' + total + ' 题，答对 ' + state.right + ' 题，正确率 ' + rate + '%。' +
                '本局得 <strong>' + state.right + '</strong> 分，累计 <strong>' + getPoints() + '</strong> 分。' +
                words + '</p>' +
                '<div class="game-actions" style="justify-content:center">' +
                    '<button type="button" class="btn btn--solid" id="gameRestart">再来一局</button>' +
                    '<a class="btn btn--ghost" href="#rewardBoard">去兑换</a>' +
                '</div>' +
            '</div>';
    }

    function render() {
        if (!board) return;

        if (!state.list.length) {
            board.innerHTML = renderTabs() +
                '<p class="poem-results__empty">题库没有加载成功，请刷新页面再试。</p>';
            return;
        }

        if (remaining(state.mode) <= 0 && !state.done) {
            board.innerHTML = renderTabs() + renderQuotaBar() + renderHead() + renderEmptyQuota();
            return;
        }

        if (state.done) {
            board.innerHTML = renderTabs() + renderQuotaBar() + renderHead() +
                '<div class="game-progress"><div class="game-progress__bar" style="width:100%"></div></div>' +
                renderSummary();
            bindControls();
            return;
        }

        var q = current();
        var answered = !!q.__answered;
        var chosen = q.__chosen || "";
        board.innerHTML = renderTabs() + renderQuotaBar() + renderHead() + renderProgress() +
            questionBody(q, answered, chosen) +
            (answered ? feedbackHtml(q, q.__ok, chosen) : "") +
            (answered
                ? '<div class="game-actions"><button type="button" class="btn btn--solid" id="gameNext">' +
                    (state.index + 1 >= state.list.length ? "看成绩" : "下一题") + '</button></div>'
                : "");

        bindControls();
        var input = document.getElementById("gameAnswer");
        if (input && !answered) input.focus();
    }

    function bindControls() {
        var next = document.getElementById("gameNext");
        if (next) {
            next.addEventListener("click", function () {
                if (state.index + 1 >= state.list.length) {
                    state.done = true;
                    renderRewards();
                } else {
                    state.index += 1;
                }
                render();
            });
        }

        var restart = document.getElementById("gameRestart");
        if (restart) {
            restart.addEventListener("click", function () { startMode(state.mode); });
        }

        var submit = document.getElementById("gameSubmit");
        if (submit) {
            submit.addEventListener("click", checkFill);
        }

        var hint = document.getElementById("gameHint");
        if (hint) {
            hint.addEventListener("click", function () {
                var q = current();
                if (!q || q.__answered) return;
                hint.textContent = "首字：" + String(q.answer).charAt(0);
                hint.disabled = true;
            });
        }

        var input = document.getElementById("gameAnswer");
        if (input) {
            input.addEventListener("keydown", function (event) {
                if (event.key === "Enter") {
                    event.preventDefault();
                    checkFill();
                }
            });
        }
    }

    function checkFill() {
        var q = current();
        if (!q || q.__answered) return;
        var input = document.getElementById("gameAnswer");
        var value = input ? input.value : "";
        if (!normalize(value)) {
            if (input) input.focus();
            return;
        }
        if (!ensureCounted()) { render(); return; }
        var ok = normalize(value) === normalize(q.answer) ||
            normalize(value).indexOf(normalize(q.answer)) !== -1;
        q.__answered = true;
        q.__ok = ok;
        q.__chosen = value;
        state.answered += 1;
        if (ok) scoreRight();
        render();
        renderRewards();
    }

    board.addEventListener("click", function (event) {
        var target = event.target;
        if (!target || typeof target.closest !== "function") return;

        var tab = target.closest(".game-tab");
        if (tab) {
            startMode(tab.dataset.mode);
            return;
        }

        var option = target.closest(".game-option");
        if (option && !option.disabled) {
            var q = current();
            if (!q || q.__answered) return;
            if (!ensureCounted()) { render(); return; }
            var value = option.dataset.value;
            var ok = value === q.answer;
            q.__answered = true;
            q.__ok = ok;
            q.__chosen = value;
            state.answered += 1;
            if (ok) scoreRight();
            render();
            renderRewards();
        }
    });

    document.addEventListener("keydown", function (event) {
        if (!board.contains(document.activeElement) && document.activeElement !== document.body) return;
        var q = current();
        if (!q || q.__answered || state.mode === "fill") return;
        var keys = ["1", "2", "3", "4", "a", "b", "c", "d"];
        var at = keys.indexOf(String(event.key).toLowerCase());
        if (at === -1 || at > 3) return;
        var options = board.querySelectorAll(".game-option");
        if (options[at]) options[at].click();
    });

    /* ------------------------------------------------------------
       积分与兑换
       ------------------------------------------------------------ */
    var rewardBox = document.getElementById("rewardBoard");

    function orders() {
        var arr = readJSON(KEY_ORDERS, []);
        return Array.isArray(arr) ? arr : [];
    }

    function saveOrders(list) {
        safeSet(KEY_ORDERS, JSON.stringify(list.slice(-20)));
    }

    function makeCode() {
        var rand = Math.floor(Math.random() * 46656).toString(36).toUpperCase();
        while (rand.length < 3) rand = "0" + rand;
        var d = new Date();
        return "MYXX-" + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + "-" + rand;
    }

    function progress(percent) {
        var p = Math.max(0, Math.min(100, Math.round(percent)));
        return '<div class="reward-progress"><span style="width:' + p + '%"></span></div>';
    }

    function renderRewards() {
        if (!rewardBox) return;
        var pts = getPoints();
        var list = orders();
        var next = null;
        for (var i = 0; i < REWARDS.length; i++) {
            if (pts < REWARDS[i].cost) { next = REWARDS[i]; break; }
        }

        var cards = REWARDS.map(function (item) {
            var enough = pts >= item.cost;
            var percent = (pts / item.cost) * 100;
            return '<article class="reward-card' + (enough ? " is-ready" : "") + '">' +
                    '<div class="reward-card__head">' +
                        '<span class="reward-card__tag">' + escapeHtml(item.tag) + '</span>' +
                        '<h3>' + escapeHtml(item.name) + '</h3>' +
                    '</div>' +
                    '<p class="reward-card__desc">' + escapeHtml(item.desc) + '</p>' +
                    '<p class="reward-card__cost"><b>' + item.cost + '</b> 分可兑</p>' +
                    progress(percent) +
                    '<p class="reward-card__left">' +
                        (enough ? "积分已够，可以兑换" : "还差 " + (item.cost - pts) + " 分") +
                    '</p>' +
                    '<button type="button" class="btn ' + (enough ? "btn--solid" : "btn--ghost") +
                        '" data-redeem="' + item.id + '"' + (enough ? "" : " disabled") + '>兑换</button>' +
                '</article>';
        }).join("");

        var logs = list.length
            ? '<ul class="reward-log">' + list.slice().reverse().map(function (order) {
                var hasShip = order.ship && order.ship.name;
                return '<li>' +
                        '<span class="reward-log__code">' + escapeHtml(order.code) + '</span>' +
                        '<span>' + escapeHtml(order.name) + ' · -' + order.cost + ' 分</span>' +
                        '<span class="reward-log__state">' + (hasShip ? "地址已登记，待站长确认发货" : "待填收货地址") + '</span>' +
                        '<span class="reward-log__time">' + escapeHtml(order.time) + '</span>' +
                    '</li>';
            }).join("") + '</ul>'
            : '<p class="reward-empty">还没有兑换记录。攒到 2000 分，第一本《唐诗三百首》就到手了。</p>';

        rewardBox.innerHTML =
            '<div class="section-head">' +
                '<h2>积分与兑换</h2>' +
                '<p>答对一题 1 分，三种玩法各 50 次一天；积分长期累计，不清零</p>' +
            '</div>' +
            '<div class="points-panel">' +
                '<div class="points-panel__num"><b>' + pts + '</b><span>当前积分</span></div>' +
                '<div class="points-panel__meta">' +
                    '<p>今日已用次数：猜诗题 ' + (DAILY_LIMIT - remaining("guess")) +
                        ' · 补诗句 ' + (DAILY_LIMIT - remaining("fill")) +
                        ' · 诗谜 ' + (DAILY_LIMIT - remaining("riddle")) + '</p>' +
                    '<p>' + (next
                        ? "距" + escapeHtml(next.name) + "还差 <b>" + (next.cost - pts) + "</b> 分"
                        : "两档书都已可兑，去兑换页挑一本") + '</p>' +
                '</div>' +
            '</div>' +
            '<div class="reward-grid">' + cards + '</div>' +
            '<div class="reward-logbox">' +
                '<h3 class="reward-logbox__title">兑换记录</h3>' + logs +
                '<p class="reward-note">' +
                    '兑换后会生成兑换码，扫码添加站长并发送兑换码与收货地址；本站为静态页面，' +
                    '地址只保存在你本机浏览器，不会上传。' +
                '</p>' +
            '</div>';

        bindRewards();
    }

    function bindRewards() {
        if (!rewardBox) return;
        var btns = rewardBox.querySelectorAll("[data-redeem]");
        for (var i = 0; i < btns.length; i++) {
            btns[i].addEventListener("click", function () {
                redeem(this.getAttribute("data-redeem"));
            });
        }
    }

    function findReward(id) {
        for (var i = 0; i < REWARDS.length; i++) {
            if (REWARDS[i].id === id) return REWARDS[i];
        }
        return null;
    }

    function redeem(id) {
        var item = findReward(id);
        if (!item) return;
        var pts = getPoints();
        if (pts < item.cost) return;
        setPoints(pts - item.cost);

        var now = new Date();
        var order = {
            code: makeCode(),
            id: item.id,
            name: item.name,
            cost: item.cost,
            time: dateKey(now) + " " + pad2(now.getHours()) + ":" + pad2(now.getMinutes()),
            ship: readJSON(KEY_SHIP, null)
        };
        var list = orders();
        list.push(order);
        saveOrders(list);
        renderRewards();
        openRedeemModal(order);
    }

    /* ------------------------------------------------------------
       兑换弹窗：兑换码 + 微信二维码 + 收货信息
       ------------------------------------------------------------ */
    var mask = null;

    function buildModal() {
        if (mask) return mask;
        mask = document.createElement("div");
        mask.className = "redeem-mask";
        mask.setAttribute("hidden", "");
        mask.innerHTML =
            '<div class="redeem-dialog" role="dialog" aria-modal="true" aria-label="兑换与收货信息">' +
                '<button type="button" class="redeem-close" aria-label="关闭">×</button>' +
                '<p class="redeem-kicker">兑换成功</p>' +
                '<h3 class="redeem-title" id="redeemTitle"></h3>' +
                '<p class="redeem-code">兑换码　<b id="redeemCode"></b></p>' +
                '<div class="redeem-body">' +
                    '<div class="redeem-qr">' +
                        '<div class="redeem-qr__box">' +
                            '<img id="redeemQr" src="images/wechat-qr.png" alt="站长微信二维码">' +
                            '<div class="redeem-qr__fallback" hidden>' +
                                '<span>微信二维码位</span>' +
                                '<span>把站长的二维码存为<br>images/wechat-qr.png</span>' +
                            '</div>' +
                        '</div>' +
                        '<p>微信扫码添加站长，发送兑换码与地址</p>' +
                    '</div>' +
                    '<form class="redeem-form" id="redeemForm">' +
                        '<label>收件人<input type="text" name="name" autocomplete="name" required></label>' +
                        '<label>手机号<input type="tel" name="phone" inputmode="numeric" required></label>' +
                        '<label>收货地址<textarea name="addr" rows="3" required></textarea></label>' +
                        '<button type="submit" class="btn btn--solid">保存收货信息</button>' +
                        '<p class="redeem-form__state" id="redeemState"></p>' +
                    '</form>' +
                '</div>' +
                '<div class="redeem-actions">' +
                    '<button type="button" class="btn btn--ghost" id="redeemCopy">复制兑换信息</button>' +
                    '<button type="button" class="btn btn--solid" id="redeemDone">完成</button>' +
                '</div>' +
            '</div>';
        document.body.appendChild(mask);

        var qr = mask.querySelector("#redeemQr");
        qr.addEventListener("error", function () {
            qr.style.display = "none";
            mask.querySelector(".redeem-qr__fallback").hidden = false;
        });

        mask.querySelector(".redeem-close").addEventListener("click", closeRedeemModal);
        mask.querySelector("#redeemDone").addEventListener("click", closeRedeemModal);
        mask.addEventListener("click", function (event) {
            if (event.target === mask) closeRedeemModal();
        });

        mask.querySelector("#redeemForm").addEventListener("submit", function (event) {
            event.preventDefault();
            var data = {
                name: this.name.value.trim(),
                phone: this.phone.value.trim(),
                addr: this.addr.value.trim()
            };
            safeSet(KEY_SHIP, JSON.stringify(data));
            var list = orders();
            if (list.length) {
                list[list.length - 1].ship = data;
                saveOrders(list);
            }
            mask.querySelector("#redeemState").textContent = "地址已保存在本机，复制后发给站长即可。";
            renderRewards();
        });

        mask.querySelector("#redeemCopy").addEventListener("click", function () {
            copyText(buildCopyText(), this);
        });

        return mask;
    }

    var activeOrder = null;

    function buildCopyText() {
        var o = activeOrder;
        if (!o) return "";
        var ship = readJSON(KEY_SHIP, null) || {};
        return [
            "墨韵诗心 · 兑换信息",
            "兑换码：" + o.code,
            "礼品：" + o.name + "（" + o.cost + " 分）",
            "收件人：" + (ship.name || "待填"),
            "手机号：" + (ship.phone || "待填"),
            "地址：" + (ship.addr || "待填")
        ].join("\n");
    }

    function copyText(text, btn) {
        var done = function () {
            var old = btn.textContent;
            btn.textContent = "已复制";
            window.setTimeout(function () { btn.textContent = old; }, 1600);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(done, fallback);
        } else {
            fallback();
        }
        function fallback() {
            var area = document.createElement("textarea");
            area.value = text;
            area.setAttribute("readonly", "");
            area.style.position = "fixed";
            area.style.opacity = "0";
            document.body.appendChild(area);
            area.select();
            try { document.execCommand("copy"); done(); } catch (e) { /* 忽略 */ }
            document.body.removeChild(area);
        }
    }

    function openRedeemModal(order) {
        buildModal();
        activeOrder = order;
        mask.querySelector("#redeemTitle").textContent = order.name;
        mask.querySelector("#redeemCode").textContent = order.code;
        mask.querySelector("#redeemState").textContent = "";

        var ship = readJSON(KEY_SHIP, null);
        var form = mask.querySelector("#redeemForm");
        if (ship) {
            form.name.value = ship.name || "";
            form.phone.value = ship.phone || "";
            form.addr.value = ship.addr || "";
        }
        mask.removeAttribute("hidden");
        document.body.classList.add("is-locked");
    }

    function closeRedeemModal() {
        if (!mask) return;
        mask.setAttribute("hidden", "");
        document.body.classList.remove("is-locked");
    }

    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && mask && !mask.hasAttribute("hidden")) closeRedeemModal();
    });

    /* ------------------------------------------------------------
       启动
       ------------------------------------------------------------ */
    if (board) {
        var initial = /^#(guess|fill|riddle)$/.exec(window.location.hash);
        startMode(initial ? initial[1] : "guess");
        renderRewards();
    }

    // 供调试与自动化测试使用
    window.PoemGame = {
        getPoints: getPoints,
        remaining: remaining,
        rewards: REWARDS,
        redeem: redeem,
        renderRewards: renderRewards,
        setPoints: setPoints,
        resetQuota: function () {
            safeSet(KEY_QUOTA, "");
            renderRewards();
            render();
        }
    };
})();
