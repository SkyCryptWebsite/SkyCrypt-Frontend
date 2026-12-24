// Run in the browser on a page with sample ads. See "Ads" in docs/agents/ui.md.
(async () => {
  const ADS = ".skycrypt-ad, #skycrypt-anchor, #skycrypt-video, [id^='skycrypt-'][id$='-content']";
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const name = (el) =>
    `${el.tagName.toLowerCase()} "${(el.innerText || el.ariaLabel || el.getAttribute("class") || "").trim().slice(0, 40)}"`;
  const adOf = (el) => el?.closest(ADS);
  const filled = new Set();
  const coveredAds = {};

  function sample(position) {
    for (const ad of document.querySelectorAll(ADS)) {
      const frame = [...ad.querySelectorAll("iframe, video")].find((el) => el.getBoundingClientRect().height > 1);
      if (!frame || !frame.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const id = ad.id || ad.className;
      filled.add(id);
      const box = frame.getBoundingClientRect();
      const covers = {};
      let onScreen = 0;
      for (let column = 0.5; column < 10; column++) {
        for (let row = 0.5; row < 10; row++) {
          const top = document.elementFromPoint(box.x + (box.width * column) / 10, box.y + (box.height * row) / 10);
          if (!top) continue;
          onScreen++;
          if (adOf(top) || top.localName === "devframes-dock-embedded") continue;
          const cover = name(top.closest("[data-sonner-toast], [role=dialog], header, nav, footer") ?? top);
          covers[cover] = (covers[cover] ?? 0) + 1;
        }
      }
      for (const [cover, points] of Object.entries(covers)) {
        coveredAds[`${id} at ${position}: ${cover}`] = `${Math.round((points / onScreen) * 100)}%`;
      }
    }
  }

  const scroll = async (top) => {
    window.scrollTo({ top, behavior: "instant" });
    await wait(1200);
  };

  await wait(6000);
  await scroll(0);
  sample("top");
  for (const ad of document.querySelectorAll("[id^='skycrypt-'][id$='-content']")) {
    ad.scrollIntoView({ block: "center", behavior: "instant" });
    // In-content ads load once visible.
    await wait(3500);
    sample("ad centered");
    ad.scrollIntoView({ block: "end", behavior: "instant" });
    window.scrollBy({ top: 140, behavior: "instant" });
    await wait(500);
    sample("ad near bottom");
  }
  // Lazy content makes the page grow while scrolling.
  for (let height = 0; height !== document.documentElement.scrollHeight;) {
    height = document.documentElement.scrollHeight;
    await scroll(height);
  }
  sample("bottom");

  // At the bottom of the page nothing can be scrolled out from under a fixed ad.
  const hiddenControls = [...document.querySelectorAll("a, button, input")].flatMap((el) => {
    const box = el.getBoundingClientRect();
    if (adOf(el) || box.width < 3) return [];
    const y = box.y + box.height / 2;
    const ad = [0.1, 0.5, 0.9].map((x) => adOf(document.elementFromPoint(box.x + box.width * x, y))).find(Boolean);
    return ad ? [`${name(el)} under ${ad.id || ad.className}`] : [];
  });

  return {
    path: location.pathname,
    width: innerWidth,
    toastShown: document.querySelector("[data-sonner-toast]") !== null,
    filledAds: [...filled],
    coveredAds,
    hiddenControls
  };
})();
