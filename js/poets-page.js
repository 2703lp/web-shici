
/* ============================================================
   墨韵诗心 · 诗人页（poets.html）
   ------------------------------------------------------------
   1. 查找诗人：第一排先给一张「生平速览」小卡片，默认收起，
      点右侧下拉箭头才展开全文，不占版面；
   2. 诗人简表：按近现代 → 先秦由近及远排列，最左一列是朝代，
      点击朝代即只看该朝诗人；点击姓名在表上方展开生平与作品。
   ============================================================ */
(function () {
    "use strict";

    var poets = window.POETS || [];

    

    function escapeHtml(str) {
        return String(str === null || str === undefined ? "" : str)
            .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
    }

    function findPoet(name) {
        for (var i = 0; i < poets.length; i++) {
            if (poets[i].name === name) return poets[i];
        }
        return null;
    }

    var ERA_ORDER = ["近现代", "清", "明", "元", "宋", "唐", "魏晋南北朝", "汉", "先秦"];

    /* ============================================================
       一、诗人简表
       ============================================================ */
    var rosterBody = document.getElementById("rosterBody");
    var rosterHint = document.getElementById("rosterHint");
    var rosterReset = document.getElementById("rosterReset");
    var poetDetail = document.getElementById("poetDetail");
    var currentDynasty = "";

    var sorted = poets.slice().sort(function (a, b) {
        if (a.era !== b.era) return a.era - b.era;
        return a.birth - b.birth;
    });

    function renderRoster() {
        if (!rosterBody) return;
        rosterBody.innerHTML = "";

        sorted.forEach(function (poet) {
            if (currentDynasty && poet.dynasty !== currentDynasty) return;

            var tr = document.createElement("tr");
            tr.dataset.name = poet.name;
            tr.dataset.dynasty = poet.dynasty;
            tr.innerHTML =
                '<td class="roster-dyn"><button type="button" class="dyn-cell" data-dynasty="' +
                    escapeHtml(poet.dynasty) + '">' + escapeHtml(poet.dynasty) + '</button></td>' +
                '<td><button type="button" class="poet-name" data-name="' +
                    escapeHtml(poet.name) + '">' + escapeHtml(poet.name) + '</button></td>' +
                '<td class="roster-years">' + escapeHtml(poet.years) + '</td>' +
                '<td class="roster-zi">' + escapeHtml(poet.zi) + '</td>' +
                '<td class="roster-style">' + escapeHtml(poet.style) + '</td>' +
                '<td class="roster-works">' + escapeHtml(poet.works.join("　")) + '</td>';
            rosterBody.appendChild(tr);
        });

        var count = rosterBody.children.length;
        if (rosterHint) {
            rosterHint.textContent = currentDynasty
                ? "当前：" + currentDynasty + "代诗人 · 共 " + count + " 位（仍按年代由近及远）"
                : "当前：全部诗人 · 共 " + count + " 位（按年代由近及远）";
        }
        if (rosterReset) {
            rosterReset.hidden = !currentDynasty;
        }
    }

    function filterByDynasty(dynasty) {
        currentDynasty = dynasty;
        renderRoster();
        if (poetDetail) poetDetail.hidden = true;
    }

    function showDetail(name) {
        var poet = findPoet(name);
        if (!poet || !poetDetail) return;

        poetDetail.innerHTML =
            '<article class="poet-detail__card">' +
                '<button type="button" class="poet-detail__close" aria-label="收起生平">×</button>' +
                '<div class="poet-detail__head">' +
                    '<h3>' + escapeHtml(poet.name) +
                        '<span class="poet-detail__years">' + escapeHtml(poet.dynasty) + ' · ' +
                        escapeHtml(poet.years) + '</span></h3>' +
                    '<p class="poet-detail__sub">' + escapeHtml(poet.zi) + '　|　' +
                        escapeHtml(poet.style) + '</p>' +
                '</div>' +
                '<p class="poet-detail__bio">' + escapeHtml(poet.bio) + '</p>' +
                '<p class="poet-detail__works"><strong>代表作</strong>　' +
                    poet.works.map(function (work) {
                        return '<span class="poet-work">' + escapeHtml(work) + '</span>';
                    }).join("") + '</p>' +
                '<div class="poet-detail__acts">' +
                    '<a class="poet-detail__link" href="poems.html?author=' +
                        encodeURIComponent(poet.name) + '">在诗词赏析中读' +
                        escapeHtml(poet.name) + '的作品 →</a>' +
                '</div>' +
            '</article>';
        poetDetail.hidden = false;

        Array.prototype.forEach.call(rosterBody.querySelectorAll("tr"), function (tr) {
            tr.classList.toggle("is-selected", tr.dataset.name === poet.name);
        });

        poetDetail.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    if (rosterBody) {
        renderRoster();

        rosterBody.addEventListener("click", function (event) {
            var target = event.target;
            if (!target || typeof target.closest !== "function") return;

            var dynBtn = target.closest(".dyn-cell");
            if (dynBtn) {
                filterByDynasty(dynBtn.dataset.dynasty);
                return;
            }

            var row = target.closest("tr");
            if (row && row.dataset.name) {
                showDetail(row.dataset.name);
            }
        });

        if (rosterReset) {
            rosterReset.addEventListener("click", function () {
                currentDynasty = "";
                renderRoster();
            });
        }

        if (poetDetail) {
            poetDetail.addEventListener("click", function (event) {
                if (event.target.closest(".poet-detail__close")) {
                    poetDetail.hidden = true;
                    Array.prototype.forEach.call(rosterBody.querySelectorAll("tr.is-selected"), function (tr) {
                        tr.classList.remove("is-selected");
                    });
                }
            });
        }
    }

    /* ============================================================
       二、查找诗人：生平速览小卡片（可展开）
       ============================================================ */
    var poetSearchForm = document.getElementById("poetSearchForm");
    var poetSearchInput = document.getElementById("poetSearchInput");
    var poetSearchResult = document.getElementById("poetSearchResult");

    var bioSeq = 0;

    function bioCardHtml(poet) {
        bioSeq += 1;
        var bodyId = "poetBioBody" + bioSeq;
        return '<div class="poet-bio" data-name="' + escapeHtml(poet.name) + '">' +
            '<button type="button" class="poet-bio__toggle" aria-expanded="false" aria-controls="' + bodyId + '">' +
                '<span class="poet-bio__name">' + escapeHtml(poet.name) + '</span>' +
                '<span class="poet-bio__sub">' + escapeHtml(poet.dynasty) + ' · ' +
                    escapeHtml(poet.years) + ' · ' + escapeHtml(poet.zi) + '</span>' +
                '<span class="poet-bio__open">展开生平 ▾</span>' +
            '</button>' +
            '<div class="poet-bio__body" id="' + bodyId + '" hidden>' +
                (typeof window.poetBioBodyHtml === "function"
                    ? window.poetBioBodyHtml(poet)
                    : '<p class="poet-bio__text">' + escapeHtml(poet.bio) + '</p>') +
            '</div>' +
        '</div>';
    }

    var lastMatches = [];

    function renderSearchResult(activeName) {
        if (!lastMatches.length) return;

        var head = lastMatches.filter(function (poet) {
            return poet.name === activeName;
        })[0] || lastMatches[0];

        var rest = lastMatches.filter(function (poet) {
            return poet.name !== head.name;
        });

        poetSearchResult.innerHTML =
            bioCardHtml(head) +
            (rest.length
                ? '<div class="poet-bio__others"><span>同一字也找到：</span>' +
                    rest.map(function (poet) {
                        return '<button type="button" class="poet-chip" data-name="' +
                            escapeHtml(poet.name) + '">' + escapeHtml(poet.name) + '</button>';
                    }).join("") + '</div>'
                : "");
    }

    if (poetSearchForm && poetSearchInput && poetSearchResult) {
        poetSearchForm.addEventListener("submit", function (event) {
            event.preventDefault();
            var keyword = poetSearchInput.value.trim();
            if (!keyword) {
                poetSearchResult.innerHTML =
                    '<p class="poem-results__empty">请输入诗人姓名进行查找。</p>';
                return;
            }

            lastMatches = poets.filter(function (poet) {
                return poet.name.indexOf(keyword) !== -1 ||
                    poet.works.join("").indexOf(keyword) !== -1;
            });

            if (!lastMatches.length) {
                poetSearchResult.innerHTML =
                    '<p class="poem-results__empty">本站的诗人档案里没有找到“' + escapeHtml(keyword) +
                    '”。<a class="poet-bio__link" href="poems.html">去诗词赏析页按名字搜一搜 →</a></p>';
                return;
            }

            renderSearchResult();
        });

        poetSearchResult.addEventListener("click", function (event) {
            var target = event.target;
            if (!target || typeof target.closest !== "function") return;

            var toggle = target.closest(".poet-bio__toggle");
            if (toggle) {
                var card = toggle.closest(".poet-bio");
                var body = card.querySelector(".poet-bio__body");
                var open = toggle.getAttribute("aria-expanded") !== "true";
                toggle.setAttribute("aria-expanded", open ? "true" : "false");
                body.hidden = !open;
                card.classList.toggle("is-open", open);
                var label = toggle.querySelector(".poet-bio__open");
                if (label) label.textContent = open ? "收起生平 ▴" : "展开生平 ▾";
                return;
            }

            var chip = target.closest(".poet-chip");
            if (chip && chip.dataset.name) {
                renderSearchResult(chip.dataset.name);
            }
        });
    }
})();
