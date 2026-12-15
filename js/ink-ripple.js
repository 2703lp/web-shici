/* ============================================================
   墨韵诗心 · 点击空白处的水墨涟漪
   ------------------------------------------------------------
   说明：
   1. 只在“空白处”落笔——点链接、按钮、输入框、翻转卡片时不出墨，
      避免遮住本来要看的文字；
   2. 墨圈追加在背景层（.ink-scene）里，处于正文之下，像宣纸上晕开的一团水痕；
   3. 支持触屏，动画结束后自动移除节点，连点也不会堆积；
   4. 系统开启“减少动态效果”时自动停用。
   ============================================================ */
(function () {
    "use strict";

    var reduceMotion = window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) return;

    // 背景层：首页有 .ink-scene，其它页面没有就造一个
    var scene = document.querySelector(".ink-scene");
    if (!scene) {
        scene = document.createElement("div");
        scene.className = "ink-scene ink-scene--plain";
        scene.setAttribute("aria-hidden", "true");
        document.body.insertBefore(scene, document.body.firstChild);
    }

    var layer = document.createElement("div");
    layer.className = "ink-ripples ink-ripples--top";
    layer.setAttribute("aria-hidden", "true");
    document.body.appendChild(layer);

    var INTERACTIVE = "a, button, input, textarea, select, label, summary, " +
        ".poem-flip, .poet-bio, .poet-chip, .nav-toggle, .site-header, .btn";

    function isBlank(target) {
        if (!target || typeof target.closest !== "function") return false;
        return !target.closest(INTERACTIVE);
    }

    function paint(x, y) {
        var viewport = Math.min(window.innerWidth, window.innerHeight);
        var size = Math.max(120, Math.min(340, Math.round(viewport * 0.34)));

        var drop = document.createElement("span");
        drop.className = "ink-ripple";
        drop.style.left = x + "px";
        drop.style.top = y + "px";
        drop.style.width = size + "px";
        drop.style.height = size + "px";
        // 每一滴的扩散方向略有差别，多按几次也不会完全重合
        drop.style.setProperty("--spin", (Math.random() * 60 - 30).toFixed(1) + "deg");
        drop.style.setProperty("--delay", "0ms");

        layer.appendChild(drop);
        window.setTimeout(function () {
            if (drop.parentNode) drop.parentNode.removeChild(drop);
        }, 1300);
    }

    document.addEventListener("pointerdown", function (event) {
        if (event.button !== undefined && event.button !== 0) return;
        if (!isBlank(event.target)) return;
        paint(event.clientX, event.clientY);
    }, { passive: true });

    // 供调试：window.InkRipple.paint(120, 200)
    window.InkRipple = { paint: paint };
})();
