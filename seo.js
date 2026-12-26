import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { parse, parseFragment, serialize } from "parse5";
import { LOCALES, getMessage } from "./src/i18n/index.js";

const origin = "https://" + readFileSync("public/CNAME", "utf8").trim();
export const localeInit = readFileSync("src/locale-init.js", "utf8")
  .replace("__LOCALE_CODES__", JSON.stringify(LOCALES.map(({ code }) => code)));
const variants = [...LOCALES, { code: "x-default" }];
const prefix = code => code === "x-default" ? "" : code.toLowerCase() + "/";

function render(source, page, code) {
  const locale = code === "x-default" ? "zh-CN" : code;
  const message = key => {
    const value = getMessage(locale, key) ?? getMessage("en", key);
    if (typeof value !== "string") throw new Error(`Missing ${locale}: ${key}`);
    return value;
  };
  const url = lang => origin + "/" + prefix(lang) + page;
  const doc = parse(source);
  const text = value => [{ nodeName: "#text", value }];
  function visit(node, picker = false) {
    const attrs = node.attrs ?? [];
    const get = name => attrs.find(a => a.name === name)?.value;
    const set = (name, value) => {
      const attr = attrs.find(a => a.name === name);
      if (attr) attr.value = value;
      else attrs.push({ name, value });
    };
    if (node.tagName === "html") set("lang", locale);
    if (get("data-i18n")) node.childNodes = text(message(get("data-i18n")));
    if (get("data-i18n-html")) node.childNodes = parseFragment(message(get("data-i18n-html"))).childNodes;
    for (const rule of get("data-i18n-attr")?.split("|") ?? []) {
      const [name, key] = rule.split(":");
      set(name, message(key));
    }
    if (get("data-lang-picker") !== undefined) {
      picker = true;
      set("data-current-value", locale);
    }
    if (picker && get("data-dropdown-current") !== undefined)
      node.childNodes = text(LOCALES.find(item => item.code === locale).label);
    if (picker && get("data-dropdown-option"))
      set("aria-selected", String(get("data-dropdown-option") === locale));

    // Keep navigation relative to the language directory, assets at the site root.
    for (const name of ["src", "href"]) {
      const path = get(name);
      if (prefix(code) && path?.startsWith(".") && (node.tagName !== "a" || get("download") !== undefined))
        set(name, "../" + path.replace(/^\.\//, ""));
    }
    for (const child of node.childNodes ?? []) visit(child, picker);
  }
  visit(doc);
  const head = doc.childNodes.find(n => n.tagName === "html").childNodes.find(n => n.tagName === "head");
  const add = (tagName, attributes, childNodes = []) => {
    const element = {
      tagName, nodeName: tagName, namespaceURI: head.namespaceURI, childNodes,
      attrs: Object.entries(attributes).map(([name, value]) => ({ name, value })),
    };
    for (const child of childNodes) child.parentNode = element;
    head.childNodes.push(...text("\n    "), element);
  };
  // Resolve the locale before stylesheets can block the inline script.
  const rest = head.childNodes.splice(head.childNodes.findIndex(n => n.tagName === "title"));
  add("link", { rel: "canonical", href: url(code) });
  for (const { code: lang } of variants)
    add("link", { rel: "alternate", hreflang: lang, href: url(lang) });

  add("script", {}, text(localeInit));
  head.childNodes.push(...rest);

  const key = page ? "meta.docs" : "meta.home";
  const cover = locale === "en" ? "en" : locale === "zh-CN" ? "zh-cn" : "zh-hant";
  const social = {
    title: message(key + "Title"), description: message(key + "Desc"),
    image: `${origin}/images/share-${cover}.png`,
    "image:alt": {
      "zh-cn": "CSLE 在 VS Code 和 JetBrains 中将“网络”转换为“網路”",
      "zh-hant": "CSLE 在 VS Code 和 JetBrains 中將「網路」轉換為「网络」",
      en: "CSLE converts 网络 to 網路 in VS Code and JetBrains IDEs",
    }[cover],
  };
  for (const [name, content] of Object.entries({
    ...social, "image:width": "1200", "image:height": "630", "image:type": "image/png",
    type: "website", url: url(code), site_name: "CSLE", locale: locale === "en" ? "en_US" : locale.replace("-", "_"),
  })) add("meta", { property: "og:" + name, content });
  for (const [name, content] of Object.entries({ ...social, card: "summary_large_image" }))
    add("meta", { name: "twitter:" + name, content });

  if (!page) {
    const apps = {
      vscode: "https://marketplace.visualstudio.com/items?itemName=amlzq.csle-diagnostic",
      jetbrains: "https://plugins.jetbrains.com/plugin/26834-chinese-expression-inspection",
    };
    const graph = Object.entries(apps).map(([id, downloadUrl]) => ({
      "@type": "SoftwareApplication", name: message(`products.${id}.name`),
      applicationCategory: "DeveloperApplication", downloadUrl,
      description: message(`products.${id}.kind`) + " — " + message("hero.desc"),
    }));
    const json = JSON.stringify({ "@context": "https://schema.org", "@graph": graph });
    add("script", { type: "application/ld+json" }, text(json.replaceAll("<", "\\u003c")));
  }
  return serialize(doc);
}

export function generateSite(dir) {
  const entries = [];
  for (const page of ["", "docs/"]) {
    const source = readFileSync(join(dir, page, "index.html"), "utf8");
    for (const { code } of variants) {
      const path = prefix(code) + page;
      mkdirSync(join(dir, path), { recursive: true });
      writeFileSync(join(dir, path, "index.html"), render(source, page, code));
      entries.push(`  <url><loc>${origin}/${path}</loc></url>`);
    }
  }
  writeFileSync(join(dir, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join("\n")}
</urlset>
`);
  writeFileSync(join(dir, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`);
}
