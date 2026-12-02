/* Great Church AI — home page: today's passage + share/copy. */

(() => {
  "use strict";

  const { $, $$, api, el, copyText, toast, describeError, icons } = window.GCA;

  /* --- 3D scroll depth --------------------------------------------------
     Landing page only. Each marked block starts pushed back in depth and
     rises to its resting place as it scrolls into view. Presentational:
     skipped entirely for reduced motion, and CSS keeps things flat without
     JS, on narrow screens, and in browsers without 3D transforms. */
  const initScrollDepth = () => {
    const layers = $$("[data-depth]");
    if (!layers.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    layers.forEach((node) => {
      node.style.setProperty("--depth", String(Number(node.dataset.depthStrength) || 1));
    });

    document.documentElement.classList.add("stage-3d");

    let frame = 0;

    const paint = () => {
      frame = 0;
      const viewport = window.innerHeight;
      const travel = viewport * 0.78;
      // Settles once the block's midpoint passes 60% of the viewport height.
      const settleAt = viewport * 0.6;

      // Read all rects before writing, so the whole pass costs one layout.
      const values = layers.map((node) => {
        const rect = node.getBoundingClientRect();
        const centre = rect.top + rect.height / 2;
        const progress = 1 - (centre - settleAt) / travel;
        return Math.min(1, Math.max(0, progress));
      });

      layers.forEach((node, index) => {
        node.style.setProperty("--p", values[index].toFixed(3));
      });
    };

    const queue = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };

    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    paint();
  };

  initScrollDepth();

  const target = $("[data-votd]");
  if (!target) return;

  const render = (data) => {
    target.textContent = "";

    target.append(
      el("p", { class: "hero__verse", text: `“${data.text}”` }),
      el("p", { class: "hero__ref", text: data.reference })
    );

    // Keep the reference in the DOM so the copy button has something to read.
    target.dataset.text = `${data.text} — ${data.reference} (${data.translation_short})`;
  };

  const fail = (error) => {
    target.textContent = "";
    target.append(
      el("p", {
        class: "small muted",
        text: "Today's passage could not be loaded. The Bible reader still works without a connection.",
      })
    );
    const note = $("[data-votd-note]");
    if (note) note.textContent = describeError(error);
  };

  api
    .verseOfTheDay()
    .then(render)
    .catch(fail);

  const copyBtn = $("[data-copy-target='votd']");
  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      const text = target.dataset.text;
      if (!text) {
        toast("There is nothing to copy yet.");
        return;
      }
      const ok = await copyText(text);
      if (ok) {
        copyBtn.innerHTML = `${icons.check(15)}<span>Copied</span>`;
        copyBtn.classList.add("is-done");
        setTimeout(() => {
          copyBtn.innerHTML = `${icons.copy(15)}<span>Copy</span>`;
          copyBtn.classList.remove("is-done");
        }, 1800);
      } else {
        toast("Your browser blocked copying. Select the text and copy it manually.");
      }
    });
  }
})();
