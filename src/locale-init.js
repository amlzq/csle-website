// Inlined in the head by Vite, before the page body is parsed.
((codes) => {
  function detectLocale() {
    const fromUrl = new URLSearchParams(window.location.search).get("lang");
    if (codes.includes(fromUrl)) return fromUrl;

    const pathLocale = codes.find((code) => window.location.pathname.startsWith("/" + code.toLowerCase() + "/"));
    if (pathLocale) return pathLocale;

    try {
      const saved = localStorage.getItem("csle-lang");
      if (codes.includes(saved)) return saved;
    } catch {
      // Storage can be disabled.
    }

    const candidates = navigator.languages?.length ? navigator.languages : [navigator.language || ""];
    for (const candidate of candidates) {
      const browser = candidate.toLowerCase();
      if (browser.startsWith("zh-hk") || browser.startsWith("zh-mo")) return "zh-HK";
      if (browser.startsWith("zh-tw") || browser.startsWith("zh-hant")) return "zh-TW";
      if (browser.startsWith("zh")) return "zh-CN";
      if (browser.startsWith("en")) return "en";
    }
    return "en";
  }

  const root = document.documentElement;
  const locale = detectLocale();
  root.dataset.locale = locale;
  const link = document.querySelector(`link[hreflang="${locale}"]`);
  const url = new URL(location.href);
  if (root.lang === locale && !(link && url.searchParams.has("lang"))) return;

  // Only hide mismatched markup. Recover if the module or navigation fails.
  root.style.visibility = "hidden";
  setTimeout(() => { root.style.visibility = ""; }, 3000);
  if (link) {
    url.pathname = new URL(link.href).pathname;
    url.searchParams.delete("lang");
    location.replace(url);
  }
})(__LOCALE_CODES__);
