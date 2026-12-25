import { LOCALES, getMessage } from "./i18n/index.js";

const LANG_KEY = "csle-lang";
const PRODUCT_KEY = "csle-doc-product";
const THEME_KEY = "csle-theme";

const DEMO_GLYPHS = {
  cn: { program: "程序", error: "异常", please: "请", check: "检查", network: "网络" },
  hk: { program: "程式", error: "異常", please: "請", check: "檢查", network: "網絡" },
  tw: { program: "程式", error: "異常", please: "請", check: "檢查", network: "網路" },
  t: { program: "程式", error: "異常", please: "請", check: "檢查", network: "網路" },
};

function demoPhrase(glyph) {
  const words = DEMO_GLYPHS[glyph] || DEMO_GLYPHS.cn;
  return `${words.program}${words.error}，${words.please}${words.check}${words.network}`;
}

function detectLocale() {
  const fromUrl = new URLSearchParams(window.location.search).get("lang");
  if (LOCALES.some((item) => item.code === fromUrl)) return fromUrl;

  const pathLocale = LOCALES.find(({ code }) => window.location.pathname.startsWith("/" + code.toLowerCase() + "/"));
  if (pathLocale) return pathLocale.code;

  const saved = window.localStorage.getItem(LANG_KEY);
  if (LOCALES.some((item) => item.code === saved)) return saved;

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

let currentLocale = detectLocale();

function translateValue(locale, key) {
  const value = getMessage(locale, key);
  return value === undefined ? getMessage("en", key) : value;
}

const DROPDOWN_CHANGE = "dropdown:change";

function syncDropdownSelection(picker, value) {
  if (!picker) return null;
  const options = Array.from(picker.querySelectorAll("[data-dropdown-option]"));
  const selected = options.find((option) => option.dataset.dropdownOption === value) || null;
  options.forEach((option) => option.setAttribute("aria-selected", String(option === selected)));
  picker.dataset.currentValue = selected ? selected.dataset.dropdownOption : value;

  const current = picker.querySelector("[data-dropdown-current]");
  if (current && selected) {
    current.textContent = selected.textContent;
    if (selected.dataset.i18n) current.dataset.i18n = selected.dataset.i18n;
    else delete current.dataset.i18n;
  }
  return selected;
}

function initDropdowns() {
  const pickers = Array.from(document.querySelectorAll("[data-dropdown]"));
  if (!pickers.length) return;

  const closeAll = (except) => {
    pickers.forEach((picker) => {
      if (picker === except) return;
      picker.classList.remove("is-open");
      const menu = picker.querySelector("[data-dropdown-menu]");
      const toggle = picker.querySelector("[data-dropdown-toggle]");
      if (menu) menu.classList.remove("is-open");
      if (toggle) toggle.setAttribute("aria-expanded", "false");
    });
  };

  pickers.forEach((picker) => {
    const toggle = picker.querySelector("[data-dropdown-toggle]");
    const menu = picker.querySelector("[data-dropdown-menu]");
    if (!toggle || !menu) return;

    toggle.addEventListener("click", (event) => {
      event.stopPropagation();
      const open = !menu.classList.contains("is-open");
      closeAll(picker);
      picker.classList.toggle("is-open", open);
      menu.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
    });

    menu.addEventListener("click", (event) => event.stopPropagation());
    menu.querySelectorAll("[data-dropdown-option]").forEach((option) => {
      option.addEventListener("click", () => {
        syncDropdownSelection(picker, option.dataset.dropdownOption);
        closeAll();
        toggle.focus();
        picker.dispatchEvent(new CustomEvent(DROPDOWN_CHANGE, {
          bubbles: true,
          detail: { value: option.dataset.dropdownOption, picker },
        }));
      });
    });
  });

  document.addEventListener("click", () => closeAll());
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeAll();
  });
}

const THEME_MODES = ["system", "light", "dark"];

function storedTheme() {
  const saved = window.localStorage.getItem(THEME_KEY);
  return THEME_MODES.includes(saved) ? saved : "system";
}

function resolveTheme(mode) {
  if (mode !== "system") return mode;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(mode) {
  document.documentElement.dataset.theme = resolveTheme(mode);
  syncDropdownSelection(document.querySelector("[data-theme-picker]"), mode);
}

function initTheme() {
  applyTheme(storedTheme());

  const picker = document.querySelector("[data-theme-picker]");
  if (picker) {
    picker.addEventListener(DROPDOWN_CHANGE, (event) => {
      const mode = event.detail.value;
      if (!THEME_MODES.includes(mode)) return;
      window.localStorage.setItem(THEME_KEY, mode);
      applyTheme(mode);
    });
  }

  const media = window.matchMedia?.("(prefers-color-scheme: dark)");
  if (media) {
    const listener = () => {
      if (storedTheme() === "system") applyTheme("system");
    };
    if (media.addEventListener) media.addEventListener("change", listener);
    else media.addListener(listener);
  }
}

function addSearchCopyButton(element, locale) {
  const term = element.dataset.copyTerm;
  const text = element.textContent;
  const start = text.indexOf(term);
  if (start < 0) return;

  const button = document.createElement("button");
  button.type = "button";
  button.className = "search-copy";
  button.innerHTML = `<svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <g><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h1"/></g>
    <path class="check" d="m4 12 5 5L20 6"/>
  </svg>`;
  function setCopied(copied) {
    button.classList.toggle("copied", copied);
    button.title = translateValue(locale, copied ? "common.copied" : "common.copy");
    button.setAttribute("aria-label", `${button.title} ${term}`);
  }
  setCopied(false);
  let timer;
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(term);
      setCopied(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  });
  const end = start + term.length;
  element.replaceChildren(text.slice(0, end), button, text.slice(end));
}

function applyI18n(locale) {
  document.documentElement.lang = locale;

  document.querySelectorAll("[data-i18n]").forEach((element) => {
    const value = translateValue(locale, element.dataset.i18n);
    if (value !== undefined) element.textContent = value;
    if (element.dataset.copyTerm) addSearchCopyButton(element, locale);
  });

  document.querySelectorAll("[data-i18n-html]").forEach((element) => {
    const value = translateValue(locale, element.dataset.i18nHtml);
    if (value !== undefined) element.innerHTML = value;
  });

  document.querySelectorAll("[data-i18n-attr]").forEach((element) => {
    element.dataset.i18nAttr.split("|").forEach((rule) => {
      const [attr, key] = rule.split(":");
      const value = translateValue(locale, key);
      if (attr && value !== undefined) element.setAttribute(attr, value);
    });
  });

  syncDropdownSelection(document.querySelector("[data-lang-picker]"), locale);
}

function localizedUrl(locale) {
  const link = document.querySelector(`link[hreflang="${locale}"]`);
  if (!link) return null;
  const url = new URL(window.location.href);
  url.pathname = new URL(link.href).pathname;
  url.searchParams.delete("lang");
  return url;
}

function setLocale(locale) {
  if (!LOCALES.some((item) => item.code === locale)) return;
  currentLocale = locale;
  window.localStorage.setItem(LANG_KEY, locale);

  const target = localizedUrl(locale);
  if (target) {
    window.location.assign(target);
    return;
  }

  // The Vite dev server only serves the two source templates.
  const url = new URL(window.location.href);
  url.searchParams.set("lang", locale);
  window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);

  applyI18n(locale);
  applyTheme(storedTheme());
  const productPicker = document.querySelector("[data-product-picker]");
  if (productPicker) {
    syncDropdownSelection(productPicker, productPicker.dataset.currentValue || "vscode");
  }
}

function initLanguageSwitcher() {
  const target = localizedUrl(currentLocale);
  if (target && (document.documentElement.lang !== currentLocale || new URLSearchParams(location.search).has("lang"))) {
    window.location.replace(target);
    return;
  }
  const picker = document.querySelector("[data-lang-picker]");
  if (picker) {
    picker.addEventListener(DROPDOWN_CHANGE, (event) => setLocale(event.detail.value));
  }
  applyI18n(currentLocale);
}

function initNavToggle() {
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector(".site-nav");
  if (!toggle || !nav) return;

  const close = () => {
    nav.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
  };

  toggle.addEventListener("click", () => {
    const open = !nav.classList.contains("is-open");
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
  });

  nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", close));
  document.addEventListener("click", (event) => {
    if (!nav.contains(event.target) && !toggle.contains(event.target)) close();
  });
}

function initDemo() {
  const sourcePicker = document.querySelector("[data-demo-source]");
  const targetPicker = document.querySelector("[data-demo-target]");
  const before = document.querySelector("[data-demo-before]");
  const after = document.querySelector("[data-demo-after]");
  if (!sourcePicker || !targetPicker || !before || !after) return;

  const params = new URLSearchParams(window.location.search);
  const readGlyph = (name, legacyName, fallback) => {
    const value = params.get(name) || params.get(legacyName);
    return value && DEMO_GLYPHS[value] ? value : fallback;
  };
  const updateUrl = (source, target) => {
    const url = new URL(window.location.href);
    url.searchParams.delete("source");
    url.searchParams.delete("target");
    url.searchParams.set("s", source);
    url.searchParams.set("t", target);
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  };

  sourcePicker.dataset.currentValue = readGlyph("s", "source", sourcePicker.dataset.currentValue || "cn");
  targetPicker.dataset.currentValue = readGlyph("t", "target", targetPicker.dataset.currentValue || "hk");

  const renderDemo = () => {
    const source = sourcePicker.dataset.currentValue || "cn";
    const target = targetPicker.dataset.currentValue || "hk";
    syncDropdownSelection(sourcePicker, source);
    syncDropdownSelection(targetPicker, target);
    before.innerHTML = `const message = '<span class="demo-warning">${demoPhrase(source)}</span>';`;
    after.textContent = `const message = '${demoPhrase(target)}';`;
    updateUrl(source, target);
  };

  [sourcePicker, targetPicker].forEach((picker) => {
    picker.addEventListener(DROPDOWN_CHANGE, renderDemo);
  });
  renderDemo();
}

function initScreenshotFallbacks() {
  const prefix = "https://raw.githubusercontent.com/amlzq/";
  for (const img of document.querySelectorAll(`.doc-figure img[src^="${prefix}"]`)) {
    const [repo, branch, ...path] = img.src.slice(prefix.length).split("/");
    const fallback = `https://cdn.jsdelivr.net/gh/amlzq/${repo}@${branch}/${path.join("/")}`;
    const useFallback = () => {
      img.removeEventListener("error", useFallback);
      const link = img.closest("a");
      if (link?.href === img.src) link.href = fallback;
      img.src = fallback;
    };

    img.addEventListener("error", useFallback);
    // An eager request can fail before the module runs.
    if (img.complete && !img.naturalWidth) useFallback();
  }
}

function initProductSwitch() {
  const picker = document.querySelector("[data-product-picker]");
  if (!picker) return;

  const setProduct = (product) => {
    if (product !== "jetbrains" && product !== "vscode") return;
    syncDropdownSelection(picker, product);
    document.querySelectorAll("[data-product]").forEach((element) => {
      element.hidden = element.dataset.product !== product;
    });
    window.sessionStorage.setItem(PRODUCT_KEY, product);

    const url = new URL(window.location.href);
    url.searchParams.delete("product");
    url.searchParams.set("p", product === "vscode" ? "vse" : "jbp");
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  };

  picker.addEventListener(DROPDOWN_CHANGE, (event) => setProduct(event.detail.value));

  const params = new URLSearchParams(window.location.search);
  const normalizeProduct = (value) => {
    if (value === "vse") return "vscode";
    if (value === "jbp" || value === "intellij") return "jetbrains";
    return value === "jetbrains" || value === "vscode" ? value : null;
  };
  const fromUrl = normalizeProduct(params.get("p") || params.get("product"));
  const saved = normalizeProduct(window.sessionStorage.getItem(PRODUCT_KEY));
  setProduct(fromUrl ?? saved ?? "vscode");
}

function initCopyButtons() {
  document.querySelectorAll("[data-copy]").forEach((button) => {
    button.addEventListener("click", async () => {
      const code = button.parentElement.querySelector("pre code");
      if (!code) return;
      try {
        await navigator.clipboard.writeText(code.textContent);
        button.textContent = translateValue(currentLocale, "common.copied");
        window.setTimeout(() => {
          button.textContent = translateValue(currentLocale, "common.copy");
        }, 1600);
      } catch {
        button.textContent = translateValue(currentLocale, "common.copy");
      }
    });
  });
}

function initScrollSpy() {
  const links = Array.from(document.querySelectorAll(".toc-link"));
  if (!links.length) return;

  const sections = links
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);
  if (!sections.length) return;

  const resolveLegacyAnchor = () => {
    if (window.location.hash !== "#scan") return;
    window.history.replaceState(window.history.state, "", "#checkall");
    document.getElementById("checkall").scrollIntoView({ behavior: "instant" });
  };
  window.addEventListener("hashchange", resolveLegacyAnchor);
  resolveLegacyAnchor();

  let current;
  const update = () => {
    const root = document.documentElement;
    const threshold = (parseFloat(getComputedStyle(root).scrollPaddingTop) || 0) + 1;
    const atBottom = window.scrollY > 0 && window.scrollY + window.innerHeight >= root.scrollHeight - 1;
    const active = atBottom
      ? sections.at(-1)
      : sections.findLast((section) => section.getBoundingClientRect().top <= threshold) ?? sections[0];
    if (active === current) return;
    current = active;
    links.forEach((link) => {
      const selected = link.hash === `#${active.id}`;
      link.classList.toggle("is-active", selected);
      if (selected) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  };

  let frame;
  const scheduleUpdate = () => {
    if (frame) return;
    frame = window.requestAnimationFrame(() => {
      frame = null;
      update();
    });
  };
  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate);
  const observer = new ResizeObserver(scheduleUpdate);
  sections.forEach((section) => observer.observe(section));

  update();
}

initTheme();
initLanguageSwitcher();
initNavToggle();
initDropdowns();
initDemo();
initScreenshotFallbacks();
initProductSwitch();
initCopyButtons();
initScrollSpy();
