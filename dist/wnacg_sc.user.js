// ==UserScript==
// @name        wnacg 漫畫閱讀增強
// @namespace   bluelovers
// @version     2026-08-30
// @author      bluelovers
// @description wnacg 漫畫站增強：深色背景、圖片自動縮放、頁數指示器、鍵盤導覽與去廣告。
// @icon        https://www.google.com/s2/favicons?sz=64&domain=wnacg.com
// @include     http*://*.wnacg.com/*
// @include     http*://*.wnacg.org/*
// @include     http*://wnacg.com/*
// @include     http*://wnacg.org/*
// @exclude     
// @grant       unsafeWindow
// ==/UserScript==
(() => {
  // src/lib/dom.ts
  function m(t) {
    if (t instanceof NodeList || Array.isArray(t))
      return Array.from(t);
    return [t];
  }
  function x(t) {
    if (!t || !(t instanceof HTMLElement))
      return !1;
    if (t.offsetParent === null && t.style.position !== "fixed") {
      let e = t.parentElement;
      if (e && e !== document.body && e !== document.documentElement) {
        let a = window.getComputedStyle(e);
        if (a.display === "none" || a.visibility === "hidden" || a.opacity === "0")
          return !1;
      }
    }
    let i = window.getComputedStyle(t);
    if (i.display === "none")
      return !1;
    if (i.visibility === "hidden")
      return !1;
    if (i.opacity === "0")
      return !1;
    let n = t.getBoundingClientRect();
    if (n.width === 0 || n.height === 0)
      return !1;
    if (t.clientWidth === 0 && t.clientHeight === 0)
      return !1;
    if (t.offsetWidth === 0 && t.offsetHeight === 0)
      return !1;
    try {
      let e = window.innerWidth || document.documentElement.clientWidth, a = window.innerHeight || document.documentElement.clientHeight;
      if (n.right < -e || n.left > e * 2 || n.bottom < -a || n.top > a * 2)
        return !1;
    } catch {}
    return !0;
  }
  function w(t, ...i) {
    if (!t || !i?.length)
      return t;
    return m(t).forEach((n) => {
      if (n.style)
        i.forEach((e) => {
          if (!e)
            return;
          for (let a in e)
            if (Object.prototype.hasOwnProperty.call(e, a))
              n.style.setProperty(a, String(e[a]));
        });
    }), t;
  }
  function T(t) {
    let i = document.createElement("style");
    i.textContent = t, (document.head || document.documentElement).appendChild(i);
  }
  function b(t) {
    if (!t)
      return;
    let i = m(t), n = null;
    for (let e of i)
      if (x(e)) {
        n = e;
        break;
      }
    if (!n)
      n = i[0];
    if (n)
      n.scrollIntoView({ behavior: "instant", block: "start" });
  }
  function S(t, i) {
    return t / i;
  }
  function A(t, i, n, e) {
    let a;
    if (n = n || 0, i === !0 || i === t)
      e = null, a = !0;
    else if (i)
      a = i;
    else
      a = window;
    if (!e || a === !0 || e.width === void 0 && e.height === void 0 || !e.width && !e.height)
      e = null;
    else {
      if (e === "auto")
        e = { width: "auto", height: "auto" };
      e.width = e.width || 0, e.height = e.height || 0;
    }
    return m(t).forEach((s) => {
      if (!(s instanceof HTMLElement))
        return;
      let l = s, d = a === !0 ? s : a instanceof HTMLElement ? a : window, f = l.naturalWidth || l.width, u = l.naturalHeight || l.height, r, o;
      if (d === window)
        r = window.innerWidth, o = window.innerHeight;
      else {
        let p = d;
        r = p.offsetWidth, o = p.offsetHeight;
      }
      if (e)
        if (d === window)
          r = e.width === "auto" ? window.innerWidth : r - e.width, o = e.height === "auto" ? window.innerHeight : o - e.height;
        else {
          let p = d;
          r = e.width === "auto" ? p.clientWidth : r - e.width, o = e.height === "auto" ? p.clientHeight : o - e.height;
        }
      let c = f, g = u;
      if (f > r) {
        if (c = r, g = u * (r / f), g > o)
          c = c * (o / g), g = o;
      } else if (n > 1) {
        let p = S(f, u);
        c = r * p, g = o;
      } else if (n || u > o) {
        if (c = f * S(o, u), g = o, c > r)
          c = r, g = u * S(r, f);
      }
      s.style.width = `${c}px`, s.style.height = `${g}px`, s.dataset.naturalWidth = String(f), s.dataset.naturalHeight = String(u), s.dataset.width = String(c), s.dataset.height = String(g);
    }), t;
  }

  // src/lib/event.ts
  var y = /* @__PURE__ */ new WeakMap;
  function D(t, i) {
    let n = y.get(t);
    if (!n)
      n = /* @__PURE__ */ new Map, y.set(t, n);
    let e = n.get(i);
    if (!e)
      e = [], n.set(i, e);
    return e;
  }
  function j(t, i) {
    if (typeof getEventListeners === "function") {
      let n = getEventListeners(t)?.[i];
      if (n?.length)
        return n.map((e) => ({
          listener: e.listener,
          options: e.useCapture ?? e.capture ?? !1
        }));
    }
    return y.get(t)?.get(i) ?? [];
  }
  function Q(t) {
    if (t.__eventRegistryPatched)
      return;
    let i = t.addEventListener.bind(t);
    t.addEventListener = function(n, e, a) {
      i(n, e, a), D(this, n).push({ listener: e, options: a });
    }, t.__eventRegistryPatched = !0;
  }
  function F(t) {
    if (t.__eventRegistryRemovePatched)
      return;
    let i = t.removeEventListener.bind(t);
    t.removeEventListener = function(n, e, a) {
      i(n, e, a);
      let s = y.get(this)?.get(n);
      if (s) {
        let l = s.findIndex((d) => d.listener === e && d.options === a);
        if (l !== -1)
          s.splice(l, 1);
      }
    }, t.__eventRegistryRemovePatched = !0;
  }
  function B(t) {
    Q(t), F(t);
  }
  function k(t, i) {
    let n;
    return function(...e) {
      clearTimeout(n), n = setTimeout(() => i.apply(this, e), t);
    };
  }
  function I(t, i) {
    let n = 0;
    return function(...e) {
      let a = Date.now();
      if (a - n >= t)
        n = a, i.apply(this, e);
    };
  }
  function v(t, i) {
    if (t.stopPropagation(), !i)
      t.preventDefault();
  }
  function M(t, i, ...n) {
    m(t).forEach((e) => {
      B(e), [...j(e, i)].forEach(({ listener: d, options: f }) => {
        try {
          e.removeEventListener(i, d, f ?? n[0]);
        } catch {}
      });
      let l = y.get(e);
      if (l)
        l.set(i, []);
    });
  }

  // src/lib/env/window.ts
  var L = (() => {
    try {
      if (typeof unsafeWindow < "u")
        return unsafeWindow;
    } catch {}
    return window;
  })();

  // src/lib/env/jquery.ts
  function U(t) {
    try {
      if (t?.fn?.jquery)
        return t;
    } catch {}
    return;
  }
  function W() {
    let t = L, i = [], n = /* @__PURE__ */ new Set;
    function e(a) {
      let s = U(a);
      if (s && !n.has(s))
        n.add(s), i.push(s);
    }
    if (e(t?.jQuery), e(t?.$), e(window.jQuery), e(window.$), typeof globalThis < "u")
      e(globalThis.$);
    return i;
  }

  // src/lib/disable.ts
  function P(t, i, n = {}) {
    let e = [
      "dragstart",
      "contextmenu",
      "selectstart",
      "mousedown",
      "mouseup",
      "source",
      "copy",
      "select",
      ...n.types ?? []
    ], a = i ? document.querySelectorAll(i) : [document.body, document.documentElement];
    if (a.forEach((s) => {
      if (!s || !(s instanceof HTMLElement))
        return;
      s.removeAttribute("ondragstart"), s.removeAttribute("oncontextmenu"), s.removeAttribute("onselectstart"), s.removeAttribute("onmousedown"), s.removeAttribute("onmouseup"), s.removeAttribute("onsource"), w(s, {
        "-moz-user-select": "auto",
        "-webkit-user-select": "auto",
        "-ms-user-select": "auto",
        "user-select": "auto"
      });
    }), t > 1)
      a.forEach((l) => {
        if (!l || !(l instanceof HTMLElement))
          return;
        try {
          l.oncontextmenu = null, l.ondragstart = null, l.onselectstart = null, l.onmousedown = null, l.onmouseup = null, l.onsource = null;
        } catch (d) {
          console.error(d);
        }
        e.forEach((d) => {
          try {
            M(l, d, !1);
          } catch (f) {
            console.error(f);
          }
        });
      }), W().forEach((l) => {
        try {
          let d = l(i ?? "body, html");
          if (i)
            d = d.add("body, html");
          d.removeAttr("ondragstart").removeAttr("oncontextmenu").removeAttr("onselectstart").removeAttr("onmousedown").removeAttr("onmouseup").removeAttr("onsource").css({
            "-moz-user-select": "auto",
            "-webkit-user-select": "auto",
            "-ms-user-select": "auto",
            "user-select": "auto"
          }), d.each(function() {
            try {
              this.oncontextmenu = this.ondragstart = this.onselectstart = this.onmousedown = this.onmouseup = this.onsource = null;
            } catch (f) {
              console.error(f);
            }
          }), ["unbind", "die", "off"].forEach((f) => {
            if (l.fn[f])
              e.forEach((u) => {
                try {
                  d[f].call(d, u);
                } catch (r) {
                  console.error(r);
                }
              });
          });
        } catch (d) {
          console.error("jQuery error in _uf_disable_nocontextmenu:", d);
        }
      });
  }

  // src/lib/comic-style.ts
  var h = {
    page: {
      position: "absolute",
      padding: "10px",
      "z-index": 100,
      "min-width": "80px",
      "text-align": "center"
    },
    bg_dark: {
      background: "#34353b"
    },
    bg_dark_border: {
      border: "1px solid #000000"
    },
    bg_dark_text: {
      color: "#DDDDDD"
    },
    body: {
      "min-width": "auto",
      margin: 0,
      padding: 0,
      outline: 0
    },
    photo: {
      filter: "contrast(115%)",
      padding: 0,
      margin: "auto",
      border: "0px none #fff",
      outline: 0,
      "max-width": "initial",
      "max-height": "initial",
      "min-width": "initial",
      "min-height": "initial",
      "border-spacing": 0
    }
  };

  // src/wnacg_sc/features.ts
  function R() {
    try {
      L.open = function(t, ...i) {
        if (console.log("window.open", t, ...i), t && t.toString().match(/wnacg/))
          return window.open(t, ...i);
      };
    } catch (t) {
      console.error(t);
    }
    P(2, ".gallary_wrap a, body, #bodywrap, a, img, input"), document.querySelectorAll("iframe").forEach((t) => t.remove());
    try {
      L.Advisor = null, L.adsbyjuicy = null;
    } catch {}
  }
  function q() {
    document.querySelectorAll(".pic_box img[data-original], .uwthumb img[data-original]").forEach((i) => {
      let n = i, e = n.getAttribute("src") || "", a = n.getAttribute("data-original") || "";
      if (e.indexOf("loading.jpg") !== -1 && a.length)
        n.src = a;
    });
  }
  function J() {
    let t = document.querySelector("#photo_body, .photo_body, #imgarea"), i = document.querySelector("#photo_body .photo");
    if (w(document.body, h.bg_dark, h.bg_dark_text), w(t, h.body), T(`a { color: ${h.bg_dark_text.color}; }`), i)
      w(i, h.photo), i.addEventListener("load", () => {
        window.dispatchEvent(new Event("resize"));
      });
    let n = document.createElement("div");
    w(n, h.page, h.bg_dark, h.bg_dark_border, h.bg_dark_text), document.body.appendChild(n);
    let e = document.querySelector("#tuzaoblock");
    if (e)
      e.style.display = "none";
    b(i);
    function a() {
      if (i)
        w(i, h.photo), A(i, window, 1);
      let s = (document.querySelector(".newpagelabel")?.textContent || "").replace(/[\n\s]/ig, "");
      if (n.textContent = s, i) {
        let l = i.getBoundingClientRect();
        n.style.top = `${window.scrollY + l.top + 50}px`, n.style.left = `${window.scrollX + l.left - n.offsetWidth}px`;
      }
      b(i);
    }
    window.addEventListener("resize", a), window.addEventListener("keydown", (s) => {
      let l = s.keyCode || s.which;
      if (l === 33 /* PageUp */ || l === 37 /* Left */) {
        let f = document.querySelectorAll(".newpage a.btntuzao")[0];
        if (v(s), f)
          f.click();
      } else if (l === 34 /* PageDown */ || l === 39 /* Right */) {
        let d = document.querySelectorAll(".newpage a.btntuzao"), f = d[d.length - 1];
        if (v(s), f)
          f.click();
      }
    }), setTimeout(a, 500);
  }
  function V() {
    let t = document.querySelector("#img_list");
    if (!t)
      return;
    let i = "#img_list img";
    function n() {
      return Array.from(document.querySelectorAll(i));
    }
    let e = window.location.search.match(/page=(\d+)/);
    if (e) {
      let r = parseInt(e[1], 10);
      window.addEventListener("load", k(1000, () => {
        let c = n()[r - 1];
        b(c?.parentElement || c);
      }));
    }
    T([
      "#img_list img { vertical-align: middle; display: inline-block; }",
      "#img_list > div { padding: 0 !important; overflow: hidden; }",
      "#img_list > div:before { content: ''; display: inline-block; vertical-align: middle; height: 100%; }"
    ].join(`
`)), w(document.body, h.body, h.bg_dark);
    let a = document.createElement("div");
    w(a, h.page, h.bg_dark, h.bg_dark_border, h.bg_dark_text, {
      top: "50px",
      position: "fixed"
    }), document.body.appendChild(a);
    function s(r) {
      A(r, window, 1), w(r, h.photo);
    }
    a.addEventListener("click", (r) => {
      window.open(window.location.href.replace(/photos-slide-aid/, "photos-index-aid"), "_blank"), v(r);
    });
    function l(r) {
      a.textContent = `${parseInt(r.dataset.index || "0") + 1}/${n().length}`, a.style.left = `${window.scrollX + r.getBoundingClientRect().left - a.offsetWidth}px`;
    }
    function d() {
      n().forEach((o, c) => {
        if (o.dataset.bound)
          return;
        o.dataset.bound = "1", o.dataset.index = String(c), o.setAttribute("name", "img" + c), o.addEventListener("load", () => {
          if (o.parentElement)
            o.parentElement.style.height = `${window.innerHeight}px`;
          s(o);
        });
      }), f();
    }
    function f() {
      let r = n(), o = r.filter(x), c = o[o.length - 1] || r[0];
      if (!c)
        return;
      a.textContent = `${parseInt(c.dataset.index || "0") + 1}/${r.length}`, a.style.left = `${window.scrollX + c.getBoundingClientRect().left - a.offsetWidth}px`;
    }
    new MutationObserver(() => {
      d();
    }).observe(t, {
      childList: !0,
      subtree: !0
    }), window.addEventListener("load", () => {
      d(), window.dispatchEvent(new Event("resize"));
    }), window.addEventListener("resize", () => {
      n().forEach((o) => {
        if (o.parentElement)
          o.parentElement.style.height = `${window.innerHeight}px`;
        s(o);
      });
    }), window.addEventListener("resize", k(100, () => {
      let r = n(), o = r.filter(x), c = o[o.length - 1] || r[0];
      f(), b(c?.parentElement || c);
    })), window.addEventListener("scroll", k(1000, () => {
      window.dispatchEvent(new Event("resize"));
    })), window.addEventListener("keydown", (r) => {
      let o = n(), c = o.findIndex((p) => x(p));
      if (c < 0)
        c = 0;
      let g = r.keyCode || r.which;
      if (g === 33 /* PageUp */ || g === 37 /* Left */) {
        if (c > 0)
          c--;
        let p = o[c];
        if (v(r), p)
          l(p), b(p.parentElement || p);
      } else if (g === 34 /* PageDown */ || g === 39 /* Right */) {
        if (c < o.length - 1)
          c++;
        let p = o[c];
        if (v(r), p)
          l(p), b(p.parentElement || p);
      }
    }), window.dispatchEvent(new Event("resize"));
  }
  function X() {
    w(document.body, h.bg_dark, h.bg_dark_text);
    let t = document.createElement("div");
    w(t, h.page, h.bg_dark, h.bg_dark_border, h.bg_dark_text), document.body.appendChild(t);
    function i(r) {
      let o = r.getBoundingClientRect(), c = o.left, g = o.top, p = o.width, H = o.height;
      if (r.naturalWidth && r.naturalHeight) {
        if (window.getComputedStyle(r).objectFit === "contain") {
          let _ = r.naturalWidth / r.naturalHeight, E = o.width / o.height;
          if (_ > E)
            H = o.width / _, g = o.top + (o.height - H) / 2;
          else
            p = o.height * _, c = o.left + (o.width - p) / 2;
        }
      }
      t.style.top = `${window.scrollY + g + 50}px`, t.style.left = `${window.scrollX + c - t.offsetWidth}px`;
    }
    function n() {
      let o = document.querySelector("#page-counter")?.textContent?.trim() || "";
      if (o)
        t.textContent = o;
    }
    let e = I(300, n);
    function a(r) {
      n(), i(r), b(r);
    }
    let s = 0;
    function l(r) {
      cancelAnimationFrame(s), s = requestAnimationFrame(() => i(r));
    }
    function d(r) {
      r.addEventListener("load", () => {
        Promise.resolve(r.decode()).then(() => l(r)).catch(() => l(r));
      }), a(r);
      let o = document.querySelector("#page-counter");
      if (o) {
        let c = o.textContent?.trim() || "";
        new MutationObserver(() => {
          let g = o.textContent?.trim() || "";
          if (g && g !== c)
            c = g, e();
        }).observe(o, {
          childList: !0,
          subtree: !0,
          characterData: !0
        });
      }
    }
    function f() {
      return document.querySelector("#viewport #content img");
    }
    let u = f();
    if (u)
      d(u);
    else {
      let r = new MutationObserver(() => {
        let c = f();
        if (c)
          r.disconnect(), d(c);
      }), o = document.querySelector("#viewport #content");
      if (o)
        r.observe(o, {
          childList: !0,
          subtree: !0
        });
    }
    window.addEventListener("keydown", (r) => {
      let o = r.keyCode || r.which, c = L.reader;
      if (o === 33 /* PageUp */ || o === 37 /* Left */) {
        if (v(r), c?.clickLeft)
          c.clickLeft(), e();
      } else if (o === 34 /* PageDown */ || o === 39 /* Right */) {
        if (v(r), c?.clickRight)
          c.clickRight(), e();
      }
    });
  }
  function Y() {
    let t = (n) => {
      n.stopImmediatePropagation();
    };
    window.addEventListener("click", t);
    let i = window.location.pathname;
    if (i.match(/photos-index(?:-page-\d+)?-aid-(\d+)/)) {
      let n = document.querySelector(".gallary_wrap .gallary_item");
      if (n) {
        let e = n.querySelector(".info .title .name"), a = e ? parseInt(e.textContent || "", 10) : NaN;
        n.querySelectorAll("a").forEach((s) => {
          s.href = i.replace(/photos-index(?:-page-\d+)?-aid-/, "photos-slide-aid-").concat(isNaN(a) ? "" : "?page=" + a);
        });
      }
    }
    if (i.match(/albums|/))
      q();
    b(document.querySelector(".gallary_wrap")), window.addEventListener("load", k(500, () => {
      R(), q();
    })), window.addEventListener("keydown", (n) => {
      let e = n.keyCode || n.which;
      if (e === 33 /* PageUp */ || e === 37 /* Left */) {
        let a = document.querySelector(".paginator .prev a");
        if (a)
          v(n), a.click();
      } else if (e === 34 /* PageDown */ || e === 39 /* Right */) {
        let a = document.querySelector(".paginator .next a");
        if (a)
          v(n), a.click();
      }
    }), window.dispatchEvent(new Event("load"));
  }
  function G() {
    if (!document.cookie.includes("wnacg_reader_settings="))
      document.cookie = `wnacg_reader_settings=${encodeURIComponent('{"mode":"single","vWidthIdx":1,"direction":"ltr","theme":"dark","anim":"slide","savedVerticalSpeed":180,"savedPageSpeed":10}')}; path=/; max-age=31536000`;
  }
  function O() {
    if (G(), document.querySelectorAll(".gallary_item a").forEach((t) => {
      t.target = "_blank";
    }), R(), document.querySelector("#photo_body"))
      J();
    else if (document.querySelector("#img_list"))
      V();
    else if (document.querySelector("#viewport #content"))
      X();
    else
      Y();
  }

  // src/wnacg_sc/index.ts
  O();
})();
