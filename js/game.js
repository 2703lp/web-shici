/* ============================================================
   诗词雅戏 · 交互
   三个玩法共用一套答题板：猜诗题（四选一）、补诗句（填空）、
   诗谜（四选一）。每题作答后给解析与出处，最后出成绩。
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

    var state = {
        mode: "guess",
        list: [],
        index: 0,
        right: 0,
        answered: 0,
        done: false
    };

    function escapeHtml(str) {
        return String(str === null || str === undefined ? "" : str)
            .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
    }

    function shuffle(list) {
        var arr = list.slice();
        for (var i = arr.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var tmp = arr[i];
            arr[i] = arr[j];
            arr[j] = tmp;
        }
        return arr;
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
        state.mode = mode;
        state.list = shuffle(DATA[mode] || []);
        state.index = 0;
        state.right = 0;
        state.answered = 0;
        state.done = false;
        render();
    }

    function renderTabs() {
        var tabs = Object.keys(MODES).map(function (key) {
            var active = key === state.mode ? " is-active" : "";
            return '<button type="button" class="game-tab' + active +
                '" data-mode="' + key + '">' + MODES[key].name + '</button>';
        }).join("");
        return '<div class="game-tabs" role="tablist">' + tabs + '</div>';
    }

    function renderHead() {
        var total = state.list.length;
        var meta = MODES[state.mode];
        return '<div class="game-head">' +
                '<h2 class="game-title">' + escapeHtml(meta.name) + '</h2>' +
                '<div class="game-stats">' +
                    '<span>答对 <b>' + state.right + '</b></span>' +
                    '<span>已答 <b>' + state.answered + '</b></span>' +
                    '<span>共 <b>' + total + '</b> 题</span>' +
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
            ? '<p><strong>答对了。</strong>答案是 ' + escapeHtml(q.answer) + '。</p>'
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
                words + '</p>' +
                '<div class="game-actions" style="justify-content:center">' +
                    '<button type="button" class="btn btn--solid" id="gameRestart">再来一局</button>' +
                '</div>' +
            '</div>';
    }

    var chosenValue = "";

    function render() {
        if (!state.list.length) {
            board.innerHTML = renderTabs() +
                '<p class="poem-results__empty">题库没有加载成功，请刷新页面再试。</p>';
            return;
        }

        if (state.done) {
            board.innerHTML = renderTabs() + renderHead() +
                '<div class="game-progress"><div class="game-progress__bar" style="width:100%"></div></div>' +
                renderSummary();
            bindControls();
            return;
        }

        var q = current();
        var answered = !!q.__answered;
        var chosen = q.__chosen || "";
        board.innerHTML = renderTabs() + renderHead() + renderProgress() +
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
        var ok = normalize(value) === normalize(q.answer) ||
            normalize(value).indexOf(normalize(q.answer)) !== -1;
        q.__answered = true;
        q.__ok = ok;
        q.__chosen = value;
        state.answered += 1;
        if (ok) state.right += 1;
        render();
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
            var value = option.dataset.value;
            var ok = value === q.answer;
            q.__answered = true;
            q.__ok = ok;
            q.__chosen = value;
            state.answered += 1;
            if (ok) state.right += 1;
            render();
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

    var initial = /^#(guess|fill|riddle)$/.exec(window.location.hash);
    startMode(initial ? initial[1] : "guess");
})();
