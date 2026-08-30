// ==UserScript==
// @name        Google Search Tweak
// @namespace   bluelovers
// @version     2026-08-31
// @author      bluelovers
// @description Google 搜尋頁面增強：搜尋結果新分頁開啟、中文搜尋篩選、日本搜尋切換、翻譯連結
// @icon        https://www.google.com/s2/favicons?sz=64&domain=google.com
// @match       http*://encrypted.google.com/*
// @match       http*://www.google.co.jp/*
// @match       http*://*.google.*/blank.html
// @match       http*://*.google.*/search*
// @exclude     http*://notifications.google.com/*
// @grant       unsafeWindow
// ==/UserScript==
(() => {
  // src/lib/dom.ts
  function c(t, i = document) {
    let n = [];
    return i.querySelectorAll(t).forEach((r) => {
      let e = r.getAttribute("href");
      if (e && !e.startsWith("javascript:") && !e.startsWith("#") && e !== "")
        r.target = "_blank", n.push(r);
    }), n;
  }

  // src/google_search/index.ts
  var o = new URL(window.location.href), h = o.hostname, d = o.pathname;
  if (!h.match(/\.google\./) || !d.match(/\/blank\.html/) && !d.match(/\/search/))
    ;
  else if (!document.querySelector("body#gsr"))
    ;
  else
    l();
  function l() {
    c([
      "#ires .g h3 a",
      "#ires .g .s .th a",
      "._qgd a",
      "#topstuff .gl a"
    ].join(", ")), f(), y();
  }
  function f() {
    let t = document.querySelector("#topstuff .std.card-section") ?? document.querySelector("#taw > div:nth-child(1)") ?? document.querySelector("#ucs");
    if (!t)
      return;
    let i = document.createElement("div");
    i.style.marginTop = "0.5em", t.appendChild(i);
    let n = document.createElement("a"), r = o.search.replace(/\&(?:tbs|lr)=[^&]*($|\&|\#)/ig, "$1");
    if (n.href = o.pathname + "?" + r + "&tbs=lr:lang_1zh-CN%7Clang_1zh-TW&lr=lang_zh-CN%7Clang_zh-TW", n.innerHTML = "只顯示<em>中文</em>搜尋結果。", i.appendChild(n), h !== "www.google.co.jp") {
      let e = document.createElement("a"), a = o.search.replace(/\&(?:tbs|lr|hl)=[^&]*($|\&|\#)/ig, "$1");
      e.href = "https://www.google.co.jp" + o.pathname + "?" + a + "&hl=ja", e.innerHTML = "以<em>日本</em>作為搜尋。", i.appendChild(e);
    }
  }
  var u = {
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
  function g() {
    let t = h.split(".");
    if (t.length >= 2)
      return t.slice(-2).join(".");
    return h;
  }
  function m(t, i) {
    return `https://translate.${g()}/#auto/${i}/${t}`;
  }
  function p(t) {
    return u[t]?.messages.translate ?? u["zh-TW"].messages.translate;
  }
  function y() {
    let t = document.querySelector("#hdtb-msb-vis");
    if (!t)
      return;
    let n = document.querySelector("#lst-ib")?.value ?? "";
    if (!n)
      return;
    let r = document.documentElement.lang || "zh-TW", e = t.querySelector(".hdtb-mitem.hdtb-imb");
    if (!e)
      return;
    let a = e.cloneNode(!0), s = a.querySelector("a.q");
    if (s)
      s.setAttribute("href", m(n, r)), s.textContent = p(r);
    t.appendChild(a);
  }
})();
