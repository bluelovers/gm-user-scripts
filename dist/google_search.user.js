// ==UserScript==
// @name        Google Search Tweak
// @namespace   bluelovers
// @version     2026-08-31
// @author      bluelovers
// @description Google 搜尋頁面增強：搜尋結果新分頁開啟、中文搜尋篩選、日本搜尋切換、翻譯連結
// @homepage    https://github.com/bluelovers/gm-user-scripts
// @icon        https://www.google.com/s2/favicons?sz=64&domain=google.com
// @updateURL   https://raw.githubusercontent.com/bluelovers/gm-user-scripts/v2-202608/dist/google_search.user.js
// @downloadURL https://raw.githubusercontent.com/bluelovers/gm-user-scripts/v2-202608/dist/google_search.user.js
// @include     http*://encrypted.google.com/*
// @include     http*://www.google.co.jp/*
// @include     http*://*.google.*/blank.html
// @include     http*://*.google.*/search*
// @exclude     http*://notifications.google.com/*
// @grant       unsafeWindow
// ==/UserScript==
(() => {
  // src/lib/dom/dom.ts
  function filterLinks(selectors, root = document) {
    let links = [];
    if (typeof selectors !== "string")
      selectors = selectors.join(", ");
    return root.querySelectorAll(selectors).forEach((a) => {
      let href = a.getAttribute("href");
      if (href && !href.startsWith("javascript:") && !href.startsWith("#") && href !== "")
        a.target = "_blank", links.push(a);
    }), links;
  }

  // src/lib/dom/query-selector.ts
  function querySelectorSome(selectors, doc) {
    doc ??= document;
    for (let selector of selectors) {
      let element = doc.querySelector(selector);
      if (element)
        return element;
    }
    return null;
  }

  // src/lib/url.ts
  function appendQuery(pathname, query) {
    if (!query?.length)
      return pathname;
    return query.startsWith("?") || pathname.endsWith("?") ? pathname + query : pathname + "?" + query;
  }

  // src/google_search/index.ts
  var url = new URL(window.location.href), { hostname: host, pathname: path } = url;
  if (!host.match(/\.google\./) || !path.match(/\/blank\.html/) && !path.match(/\/search/))
    ;
  else if (!document.querySelector("body#gsr"))
    ;
  else
    initSearchTweak();
  function initSearchTweak() {
    filterLinks([
      "#search a h3",
      "#search a.zReHs",
      "#ires .g h3 a",
      "#ires .g .s .th a",
      "._qgd a",
      "#topstuff .gl a"
    ]), addSearchFilters(), addSearchBarTranslate();
  }
  function addSearchFilters() {
    let area = querySelectorSome([
      "#topstuff .std.card-section",
      "#topstuff",
      "#taw > div:nth-child(1)",
      "#ucs"
    ]);
    if (!area)
      return;
    let container = document.createElement("div");
    container.style.marginTop = "0.5em", container.style.marginBottom = "1em", area.appendChild(container);
    let zhLink = document.createElement("a"), cleanQuery = url.search.replace(/\&(?:tbs|lr)=[^&]*($|\&|\#)/ig, "$1");
    if (zhLink.href = appendQuery(url.pathname, cleanQuery) + "&tbs=lr:lang_1zh-CN%7Clang_1zh-TW&lr=lang_zh-CN%7Clang_zh-TW", zhLink.innerHTML = "只顯示<em>中文</em>搜尋結果。", container.appendChild(zhLink), host !== "www.google.co.jp") {
      let jpLink = document.createElement("a"), jpQuery = url.search.replace(/\&(?:tbs|lr|hl)=[^&]*($|\&|\#)/ig, "$1");
      jpLink.href = "https://www.google.co.jp" + appendQuery(url.pathname, jpQuery) + "&hl=ja", jpLink.innerHTML = "以<em>日本</em>作為搜尋。", container.appendChild(jpLink);
    }
  }
  var catalogs = {
    ja: {
      messages: {
        translate: "翻訳"
      }
    },
    "zh-TW": {
      messages: {
        translate: "翻譯"
      }
    }
  };
  function getDomain() {
    let parts = host.split(".");
    if (parts.length >= 2)
      return parts.slice(-2).join(".");
    return host;
  }
  function translateLink(text, lang) {
    return `https://translate.${getDomain()}/#auto/${lang}/${text}`;
  }
  function getTranslateText(lang) {
    return catalogs[lang]?.messages.translate ?? catalogs["zh-TW"].messages.translate;
  }
  function addSearchBarTranslate() {
    let area = document.querySelector("#hdtb-msb-vis");
    if (!area)
      return;
    let keyword = document.querySelector("#lst-ib")?.value ?? "";
    if (!keyword)
      return;
    let lang = document.documentElement.lang || "zh-TW", templateItem = area.querySelector(".hdtb-mitem.hdtb-imb");
    if (!templateItem)
      return;
    let clonedItem = templateItem.cloneNode(!0), link = clonedItem.querySelector("a.q");
    if (link)
      link.setAttribute("href", translateLink(keyword, lang)), link.textContent = getTranslateText(lang);
    area.appendChild(clonedItem);
  }
})();
