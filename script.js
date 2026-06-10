/* =========================================================
   RYOTA Portfolio . script.js
   1. カーソル追従（dot + lerp で遅れて追うリング / アイドル時は停止）
   2. カーソルに連動するヒーロー図形のパララックス
   3. スクロール連動（進捗バー / 出現アニメ / 数字カウントアップ / ナビ）
   4. マグネティックボタン / 作品カードの傾き（rect はキャッシュ）
   reduced-motion 設定時は重い演出をすべて止めます。
   ========================================================= */

(function () {
  "use strict";

  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const reduceMotion = motionQuery.matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const lerp = (a, b, t) => a + (b - a) * t;

  // OS のモーション設定が途中で変わったら作り直す（古い状態で動き続けないように）
  if (motionQuery.addEventListener) {
    motionQuery.addEventListener("change", () => location.reload());
  }

  /* 年号を自動表示 */
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ============ 1 & 2. カーソル追従 + 図形パララックス ============ */
  const dot = document.getElementById("cursorDot");
  const ring = document.getElementById("cursorRing");
  const shapes = Array.from(document.querySelectorAll("#heroShapes .shape"));

  const mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  const ringPos = { x: mouse.x, y: mouse.y };
  let lastMove = 0;
  let rafId = null;

  if (finePointer && !reduceMotion) {
    document.body.classList.add("cursor-on");

    // 初期位置を中央に置く（最初の移動まで原点に出ないように）
    if (dot) { dot.style.left = mouse.x + "px"; dot.style.top = mouse.y + "px"; }
    if (ring) { ring.style.left = mouse.x + "px"; ring.style.top = mouse.y + "px"; }

    const renderCursor = () => {
      ringPos.x = lerp(ringPos.x, mouse.x, 0.16);
      ringPos.y = lerp(ringPos.y, mouse.y, 0.16);
      if (ring) {
        ring.style.left = ringPos.x + "px";
        ring.style.top = ringPos.y + "px";
      }

      // ヒーロー図形：中心からのカーソルのズレに合わせて動かす
      // transform ではなく translate プロパティを使い、CSS の rotate を壊さない
      const dx = (mouse.x - window.innerWidth / 2) / window.innerWidth;
      const dy = (mouse.y - window.innerHeight / 2) / window.innerHeight;
      shapes.forEach((shape) => {
        const depth = parseFloat(shape.dataset.depth || "0.05");
        shape.style.translate = (dx * depth * 240) + "px " + (dy * depth * 240) + "px";
      });

      // 動きが落ち着いてカーソルもしばらく止まっていたらループを停止（無駄な描画を避ける）
      const settled = Math.abs(mouse.x - ringPos.x) < 0.2 && Math.abs(mouse.y - ringPos.y) < 0.2;
      if (settled && performance.now() - lastMove > 250) {
        rafId = null;
        return;
      }
      rafId = requestAnimationFrame(renderCursor);
    };
    const ensureLoop = () => { if (rafId === null) rafId = requestAnimationFrame(renderCursor); };

    window.addEventListener("pointermove", (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      lastMove = performance.now();
      if (dot) {
        dot.style.left = mouse.x + "px";
        dot.style.top = mouse.y + "px";
      }
      ensureLoop();
    });

    document.querySelectorAll("a, button, [data-magnetic], [data-tilt]").forEach((el) => {
      el.addEventListener("pointerenter", () => ring && ring.classList.add("is-hover"));
      el.addEventListener("pointerleave", () => ring && ring.classList.remove("is-hover"));
    });

    ensureLoop();
  }

  /* ============ 3. スクロール連動 ============ */
  const progress = document.getElementById("scrollProgress");
  const nav = document.getElementById("nav");
  let scrollTicking = false;

  const onScroll = () => {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;

    if (progress) progress.style.width = pct + "%";
    if (nav) nav.classList.toggle("is-scrolled", scrollTop > 40);

    scrollTicking = false;
  };

  // rAF でスロットリング（毎フレーム重い処理をしない）
  window.addEventListener("scroll", () => {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(onScroll);
    }
  }, { passive: true });
  onScroll();

  /* 出現アニメ（IntersectionObserver） */
  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const parent = entry.target.parentElement;
        if (parent) {
          // 同じ親の中で少しずつ遅らせて、順番に出す
          const siblings = Array.from(parent.querySelectorAll(".reveal"));
          const idx = siblings.indexOf(entry.target);
          entry.target.style.transitionDelay = Math.max(0, idx) * 0.07 + "s";
        }
        entry.target.classList.add("is-visible");
        io.unobserve(entry.target);
      });
    }, { threshold: 0.18 });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  /* 数字のカウントアップ（画面に入ったら 0 から目標値へ） */
  const counters = document.querySelectorAll("[data-count]");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const countIO = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const target = parseInt(el.dataset.count, 10);
        const duration = 1200;
        const start = performance.now();
        const step = (now) => {
          const t = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - t, 3); // ease-out
          el.textContent = Math.round(target * eased);
          if (t < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
        countIO.unobserve(el);
      });
    }, { threshold: 0.6 });
    counters.forEach((el) => countIO.observe(el));
  } else {
    counters.forEach((el) => (el.textContent = el.dataset.count));
  }

  /* ============ 4. マグネティックボタン & 傾き（rect はキャッシュ） ============ */
  if (finePointer && !reduceMotion) {
    document.querySelectorAll("[data-magnetic]").forEach((el) => {
      let rect = null;
      el.addEventListener("pointerenter", () => { rect = el.getBoundingClientRect(); });
      el.addEventListener("pointermove", (e) => {
        if (!rect) rect = el.getBoundingClientRect();
        const mx = e.clientX - rect.left - rect.width / 2;
        const my = e.clientY - rect.top - rect.height / 2;
        // translate プロパティで動かす（CSS の transform: scale と取り合わない）
        el.style.translate = (mx * 0.3) + "px " + (my * 0.3) + "px";
      });
      el.addEventListener("pointerleave", () => { el.style.translate = "0 0"; rect = null; });
    });

    document.querySelectorAll("[data-tilt]").forEach((card) => {
      let rect = null;
      card.addEventListener("pointerenter", () => { rect = card.getBoundingClientRect(); });
      card.addEventListener("pointermove", (e) => {
        if (!rect) rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width - 0.5;
        const py = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(900px) rotateY(${px * 6}deg) rotateX(${-py * 6}deg)`;
      });
      card.addEventListener("pointerleave", () => {
        card.style.transform = "perspective(900px) rotateY(0) rotateX(0)";
        rect = null;
      });
    });
  }
})();
