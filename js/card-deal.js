/* ============================================================
   发牌动效：卡片从区块标题处落下，逐张发到网格里
   用法：CardDeal.deal(容器, { anchor: 标题元素或选择器 })
   容器滚动到可视区才播放；减少动态效果的系统设置下自动跳过。
   ============================================================ */
(function () {
    if (window.CardDeal) return;

    var reduce = false;
    try {
        reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch (e) {
        reduce = false;
    }

    function pickAnchor(container, opt) {
        if (opt && opt.anchor) {
            return typeof opt.anchor === "string" ? document.querySelector(opt.anchor) : opt.anchor;
        }
        return container.previousElementSibling || container;
    }

    function play(container, opt) {
        opt = opt || {};
        var selector = opt.selector || ".poem-flip";
        var cards = Array.prototype.filter.call(container.children, function (el) {
            return el.matches && el.matches(selector);
        });
        if (!cards.length) return;

        var anchor = pickAnchor(container, opt);
        if (!anchor) return;

        var ar = anchor.getBoundingClientRect();
        var ox = ar.left + ar.width / 2;
        var oy = ar.bottom + 12;
        if (oy < 40) oy = 40;
        if (oy > window.innerHeight - 40) oy = window.innerHeight - 40;
        var stagger = typeof opt.stagger === "number" ? opt.stagger : 72;
        var dur = typeof opt.duration === "number" ? opt.duration : 640;

        var n = cards.length;
        var mid = (n - 1) / 2;

        // 发牌时把标题旁的说明块压暗，免得卡牌边缘透出文字显得乱
        var fadeList = [];
        if (opt.fade) {
            var fs = Array.isArray(opt.fade) ? opt.fade : [opt.fade];
            fs.forEach(function (f) {
                var el = typeof f === "string" ? document.querySelector(f) : f;
                if (!el) return;
                el.style.transition = "opacity 260ms ease-out";
                el.style.opacity = "0.35";
                fadeList.push(el);
            });
        }

        cards.forEach(function (el, i) {
            var r = el.getBoundingClientRect();
            var fan = i - mid;
            var rot = Math.max(-13, Math.min(13, fan * 2.6));
            var tx = ox - (r.left + r.width / 2) + fan * 6;
            var ty = oy - (r.top + r.height / 2) - Math.abs(fan) * 1.4;

            el.style.transformOrigin = "50% 50%";
            el.style.transition = "none";
            el.style.transform = "translate3d(" + tx.toFixed(1) + "px," + ty.toFixed(1) +
                "px,0) rotate(" + rot.toFixed(1) + "deg) scale(.82)";
            el.style.opacity = "1";
            el.style.zIndex = String(60 - i);
            el.style.willChange = "transform, opacity";
            el.style.pointerEvents = "none";
        });

        var launch = function () {
            cards.forEach(function (el, i) {
                window.setTimeout(function () {
                    el.style.transition = "transform " + dur +
                        "ms cubic-bezier(.18,.86,.28,1.04), opacity 220ms ease-out";
                    el.style.transform = "translate3d(0,0,0) rotate(0deg) scale(1)";
                    el.style.opacity = "1";
                    if (i === cards.length - 1) {
                        window.setTimeout(function () {
                            cards.forEach(function (c) {
                                c.style.transition = "";
                                c.style.transform = "";
                                c.style.opacity = "";
                                c.style.zIndex = "";
                                c.style.willChange = "";
                                c.style.pointerEvents = "";
                            });
                            fadeList.forEach(function (f) {
                                f.style.opacity = "";
                                window.setTimeout(function () { f.style.transition = ""; }, 300);
                            });
                        }, dur + 120);
                    }
                }, i * stagger);
            });
        };

        // opt.hold：先亮出这手牌停一会儿，再开始发
        var hold = typeof opt.hold === "number" ? opt.hold : 0;
        if (hold > 0) {
            window.setTimeout(launch, hold);
        } else {
            requestAnimationFrame(function () {
                void container.offsetWidth;
                launch();
            });
        }
    }

    function deal(container, opt) {
        if (!container || reduce) return;
        opt = opt || {};

        var start = function () {
            container.setAttribute("data-dealt", "1");
            play(container, opt);
        };

        if (opt.defer === false) {
            start();
            return;
        }

        if (!("IntersectionObserver" in window)) {
            start();
            return;
        }

        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
                if (en.isIntersecting) {
                    io.disconnect();
                    start();
                }
            });
        }, { threshold: 0.12, rootMargin: "0px 0px -60px 0px" });
        io.observe(container);
    }

    window.CardDeal = { deal: deal, play: play };

    /* 静态区块：容器上标 data-deal 即可，懒到滚进视野时发牌 */
    function autoInit() {
        Array.prototype.forEach.call(document.querySelectorAll("[data-deal]"), function (c) {
            var head = c.parentElement ? c.parentElement.querySelector(".section-head") : null;
            var anchor = head ? (head.querySelector("h2") || head) : c.previousElementSibling;
            deal(c, { anchor: anchor, fade: head });
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", autoInit);
    } else {
        autoInit();
    }
})();
