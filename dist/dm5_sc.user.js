// ==UserScript==
// @name        DM5漫画阅读器
// @namespace   bluelovers
// @version     2026-01-10
// @author      bluelovers
// @description DM5漫画阅读器，支持键盘导航、自动调整图片大小及显示当前页数。
// @icon        https://www.google.com/s2/favicons?sz=64&domain=dm5.com
// @match       https://www.dm5.com/*
// @grant       unsafeWindow
// ==/UserScript==
(() => {
  // src/lib/dom.ts
  function S(t) {
    if (t instanceof NodeList || Array.isArray(t))
      return Array.from(t);
    return [t];
  }
  function y(t) {
    for (let i of t)
      return i;
  }
  function P() {
    let t = document.createElement("div");
    t.style.visibility = "hidden", t.style.width = "100px", t.style.height = "100px", t.style.msOverflowStyle = "scrollbar", t.style.overflow = "scroll", document.body.appendChild(t);
    let { offsetWidth: i, offsetHeight: n } = t, e = document.createElement("div");
    e.style.width = "100%", e.style.height = "100%", t.appendChild(e);
    let { offsetWidth: r, offsetHeight: o } = e;
    return t.remove(), {
      width: i - r,
      height: n - o
    };
  }
  function q(t) {
    if (!t || !(t instanceof HTMLElement))
      return !1;
    if (t.offsetParent === null && t.style.position !== "fixed") {
      let e = t.parentElement;
      if (e && e !== document.body && e !== document.documentElement) {
        let r = window.getComputedStyle(e);
        if (r.display === "none" || r.visibility === "hidden" || r.opacity === "0")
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
      let e = window.innerWidth || document.documentElement.clientWidth, r = window.innerHeight || document.documentElement.clientHeight;
      if (n.right < -e || n.left > e * 2 || n.bottom < -r || n.top > r * 2)
        return !1;
    } catch {}
    return !0;
  }
  function v(t, ...i) {
    if (!t || !i?.length)
      return t;
    return S(t).forEach((n) => {
      if (n.style)
        i.forEach((e) => {
          if (!e)
            return;
          for (let r in e)
            if (Object.prototype.hasOwnProperty.call(e, r))
              n.style.setProperty(r, String(e[r]));
        });
    }), t;
  }
  function O(t) {
    if (!t)
      return;
    let i = S(t), n = null;
    for (let e of i)
      if (q(e)) {
        n = e;
        break;
      }
    if (!n)
      n = i[0];
    if (n)
      n.scrollIntoView({ behavior: "instant", block: "start" });
  }
  function I(t, i) {
    return t / i;
  }
  function D(t, i, n, e) {
    let r;
    if (n = n || 0, i === !0 || i === t)
      e = null, r = !0;
    else if (i)
      r = i;
    else
      r = window;
    if (!e || r === !0 || e.width === void 0 && e.height === void 0 || !e.width && !e.height)
      e = null;
    else {
      if (e === "auto")
        e = { width: "auto", height: "auto" };
      e.width = e.width || 0, e.height = e.height || 0;
    }
    return S(t).forEach((o) => {
      if (!(o instanceof HTMLElement))
        return;
      let s = o, a = r === !0 ? o : r instanceof HTMLElement ? r : window, c = s.naturalWidth || s.width, d = s.naturalHeight || s.height, l, h;
      if (a === window)
        l = window.innerWidth, h = window.innerHeight;
      else {
        let L = a;
        l = L.offsetWidth, h = L.offsetHeight;
      }
      if (e)
        if (a === window)
          l = e.width === "auto" ? window.innerWidth : l - e.width, h = e.height === "auto" ? window.innerHeight : h - e.height;
        else {
          let L = a;
          l = e.width === "auto" ? L.clientWidth : l - e.width, h = e.height === "auto" ? L.clientHeight : h - e.height;
        }
      let w = c, m = d;
      if (c > l) {
        if (w = l, m = d * (l / c), m > h)
          w = w * (h / m), m = h;
      } else if (n > 1) {
        let L = I(c, d);
        w = l * L, m = h;
      } else if (n || d > h) {
        if (w = c * I(h, d), m = h, w > l)
          w = l, m = d * I(l, c);
      }
      o.style.width = `${w}px`, o.style.height = `${m}px`, o.dataset.naturalWidth = String(c), o.dataset.naturalHeight = String(d), o.dataset.width = String(w), o.dataset.height = String(m);
    }), t;
  }

  // src/lib/event.ts
  var k = /* @__PURE__ */ new WeakMap;
  function V(t, i) {
    let n = k.get(t);
    if (!n)
      n = /* @__PURE__ */ new Map, k.set(t, n);
    let e = n.get(i);
    if (!e)
      e = [], n.set(i, e);
    return e;
  }
  function z(t, i) {
    if (typeof getEventListeners === "function") {
      let n = getEventListeners(t)?.[i];
      if (n?.length)
        return n.map((e) => ({
          listener: e.listener,
          options: e.useCapture ?? e.capture ?? !1
        }));
    }
    return k.get(t)?.get(i) ?? [];
  }
  function X(t) {
    if (t.__eventRegistryPatched)
      return;
    let i = t.addEventListener.bind(t);
    t.addEventListener = function(n, e, r) {
      i(n, e, r), V(this, n).push({ listener: e, options: r });
    }, t.__eventRegistryPatched = !0;
  }
  function Y(t) {
    if (t.__eventRegistryRemovePatched)
      return;
    let i = t.removeEventListener.bind(t);
    t.removeEventListener = function(n, e, r) {
      i(n, e, r);
      let o = k.get(this)?.get(n);
      if (o) {
        let s = o.findIndex((a) => a.listener === e && a.options === r);
        if (s !== -1)
          o.splice(s, 1);
      }
    }, t.__eventRegistryRemovePatched = !0;
  }
  function E(t) {
    X(t), Y(t);
  }
  function R(t, i) {
    let n;
    return function(...e) {
      clearTimeout(n), n = setTimeout(() => i.apply(this, e), t);
    };
  }
  function j(t, i) {
    let n = 0;
    return function(...e) {
      let r = Date.now();
      if (r - n >= t)
        n = r, i.apply(this, e);
    };
  }
  function b(t, i) {
    if (t.stopPropagation(), !i)
      t.preventDefault();
  }
  function F(t, i, ...n) {
    S(t).forEach((e) => {
      E(e), [...z(e, i)].forEach(({ listener: a, options: c }) => {
        try {
          e.removeEventListener(i, a, c ?? n[0]);
        } catch {}
      });
      let s = k.get(e);
      if (s)
        s.set(i, []);
    });
  }

  // src/lib/env/window.ts
  var u = (() => {
    try {
      if (typeof unsafeWindow < "u")
        return unsafeWindow;
    } catch {}
    return window;
  })();

  // src/lib/env/jquery.ts
  function Z(t) {
    try {
      if (t?.fn?.jquery)
        return t;
    } catch {}
    return;
  }
  function Q() {
    let t = u, i = [], n = /* @__PURE__ */ new Set;
    function e(r) {
      let o = Z(r);
      if (o && !n.has(o))
        n.add(o), i.push(o);
    }
    if (e(t?.jQuery), e(t?.$), e(window.jQuery), e(window.$), typeof globalThis < "u")
      e(globalThis.$);
    return i;
  }

  // src/lib/disable.ts
  function H(t, i, n = {}) {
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
    ], r = i ? document.querySelectorAll(i) : [document.body, document.documentElement];
    if (r.forEach((o) => {
      if (!o || !(o instanceof HTMLElement))
        return;
      o.removeAttribute("ondragstart"), o.removeAttribute("oncontextmenu"), o.removeAttribute("onselectstart"), o.removeAttribute("onmousedown"), o.removeAttribute("onmouseup"), o.removeAttribute("onsource"), v(o, {
        "-moz-user-select": "auto",
        "-webkit-user-select": "auto",
        "-ms-user-select": "auto",
        "user-select": "auto"
      });
    }), t > 1)
      r.forEach((s) => {
        if (!s || !(s instanceof HTMLElement))
          return;
        try {
          s.oncontextmenu = null, s.ondragstart = null, s.onselectstart = null, s.onmousedown = null, s.onmouseup = null, s.onsource = null;
        } catch (a) {
          console.error(a);
        }
        e.forEach((a) => {
          try {
            F(s, a, !1);
          } catch (c) {
            console.error(c);
          }
        });
      }), Q().forEach((s) => {
        try {
          let a = s(i ?? "body, html");
          if (i)
            a = a.add("body, html");
          a.removeAttr("ondragstart").removeAttr("oncontextmenu").removeAttr("onselectstart").removeAttr("onmousedown").removeAttr("onmouseup").removeAttr("onsource").css({
            "-moz-user-select": "auto",
            "-webkit-user-select": "auto",
            "-ms-user-select": "auto",
            "user-select": "auto"
          }), a.each(function() {
            try {
              this.oncontextmenu = this.ondragstart = this.onselectstart = this.onmousedown = this.onmouseup = this.onsource = null;
            } catch (c) {
              console.error(c);
            }
          }), ["unbind", "die", "off"].forEach((c) => {
            if (s.fn[c])
              e.forEach((d) => {
                try {
                  a[c].call(a, d);
                } catch (l) {
                  console.error(l);
                }
              });
          });
        } catch (a) {
          console.error("jQuery error in _uf_disable_nocontextmenu:", a);
        }
      });
  }

  // src/lib/comic-style.ts
  var p = {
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

  // src/dm5_sc/styles.ts
  var T = {
    width: null,
    height: null
  };

  // src/dm5_sc/features.ts
  function _() {
    return document.querySelectorAll("#cp_image2, #cp_image");
  }
  var f = _(), g = null;
  function B() {
    if (!g)
      g = v(document.createElement("div"), p.page, p.bg_dark, p.bg_dark_border, p.bg_dark_text, {
        position: "absolute"
      }), document.body.appendChild(g);
    return g;
  }
  function C() {
    A();
  }
  var x = j(300, C);
  function J() {
    return `ipg${u.DM5_PAGE + 1}`;
  }
  function U() {
    let t = document.querySelector(`#showimage, #${J()}`);
    if (!t)
      t = _();
    console.log("scrollToImage", t, window.scrollX, window.scrollY, document.querySelector("#showimage")), O(t);
  }
  function A() {
    if (f = _(), f.length > 0) {
      if (v(f, p.photo), D(f, window, 1, T), g) {
        let i = y(f).getBoundingClientRect(), n = window.scrollX || document.documentElement.scrollLeft, e = window.scrollY || document.documentElement.scrollTop;
        g.style.top = `${e + i.top + 50}px`, g.style.left = `${n + i.left - g.offsetWidth}px`;
      }
      W();
    }
    K();
  }
  function K() {
    if (u.DM5_PAGE && u.DM5_IMAGE_COUNT) {
      let t = `${u.DM5_PAGE}/${u.DM5_IMAGE_COUNT}`;
      if (g && g.textContent != t)
        console.log("更新頁數顯示:", t), g.textContent = t;
      let i = J(), n = document.querySelector("#showimage");
      if (n && !document.querySelector(`#showimage #${i}`)) {
        let e = document.createElement("a");
        e.id = i, e.name = i, n.insertBefore(e, n.firstChild);
      }
    }
    U();
  }
  function G(t) {
    let i = t.keyCode || t.which, n = !1;
    if (console.log("handleKeydown", i, typeof u < "u"), i === 33 /* PageUp */ || i === 37 /* Left */)
      if (u.ShowPre)
        b(t), u.ShowPre(), n = !0;
      else {
        let e = y(document.querySelectorAll("#s_pre a, a.s_pre"));
        if (e)
          b(t), e.click(), n = !0;
      }
    else if (i === 34 /* PageDown */ || i === 39 /* Right */) {
      let e = document.querySelector("#last-win"), r = q(e) ? e.querySelector("a.view-btn-next") : null;
      if (!r && u.ShowNext)
        b(t), u.ShowNext(), n = !0;
      else {
        let o = document.querySelectorAll("#s_next a, a.s_next"), s = r || y(o);
        if (!n && s)
          b(t), s.click(), n = !0;
      }
    }
    if (n)
      setTimeout(U, 0), setTimeout(x, 300);
    return n;
  }
  function tt(t) {
    b(t);
    let i = new KeyboardEvent("keydown", {
      key: "PageDown",
      keyCode: 34 /* PageDown */,
      which: 34 /* PageDown */,
      bubbles: !0,
      cancelable: !0
    });
    document.dispatchEvent(i);
  }
  function et() {
    return new Promise((t, i) => {
      if (f = _(), f.length > 0) {
        t(f);
        return;
      }
      let n = new MutationObserver((r, o) => {
        if (f = _(), f.length > 0)
          o.disconnect(), t(f);
      }), e = document.querySelector("#showimage");
      if (e)
        n.observe(e, {
          childList: !0,
          subtree: !0
        });
      else
        n.observe(document.body, {
          childList: !0,
          subtree: !0
        });
      setTimeout(() => {
        n.disconnect(), i(f);
      }, 5000);
    }).catch(() => (console.error("Failed to load images"), _()));
  }
  function nt(t) {
    let i;
    return new Promise((n, e) => {
      let r = !1, o = (a) => {
        clearInterval(i), console.log("getImageSize", "resolve", r, a, t), r = !0, n(a);
      }, s = (a) => {
        clearInterval(i), console.log("getImageSize", "reject", r, a, t), r = !0, e(a);
      };
      if (t.complete && t.naturalWidth > 0)
        return o({
          width: t.naturalWidth,
          height: t.naturalHeight,
          method: "cache"
        });
      i = setInterval(() => {
        if (t.naturalWidth > 0 && t.naturalHeight > 0 && !r)
          o({
            width: t.naturalWidth,
            height: t.naturalHeight,
            method: "polling"
          });
      }, 50), t.decode().then(() => {
        if (!r)
          o({
            width: t.naturalWidth,
            height: t.naturalHeight,
            method: "decode"
          });
      }).catch(() => {}), t.onload = () => {
        if (!r)
          o({
            width: t.naturalWidth,
            height: t.naturalHeight,
            method: "onload"
          });
      }, t.onerror = () => {
        if (!r)
          s(Error("圖片載入失敗"));
      };
    });
  }
  function W() {
    let t = document.querySelector("#showimage");
    if (t) {
      let i = window.innerHeight, n = y(f = _());
      if (n?.height)
        i = Math.max(n.height, i);
      t.style.minHeight = `${i}px`;
    }
  }
  async function M() {
    await et(), H(2, "#cp_image2, #cp_image, #cp_img, #showimage, #cp_funtb, .cp_tbimg, .view_bt, #showimage *"), f.forEach((i) => {
      let n = i;
      n.removeAttribute("oncontextmenu"), n.removeAttribute("load"), n.removeAttribute("click"), n.addEventListener("load", A), n.addEventListener("click", tt);
    });
    let t = f[0];
    await nt(t).catch(() => {}), A(), setTimeout(x, 300);
  }

  // src/dm5_sc/index.ts
  if (document.querySelector("#checkAdult"))
    document.querySelector("#checkAdult").click();
  else if (window.location.pathname?.match(/-end\//))
    document.querySelector('.end_mian .end_top .new_h4 a, .finalPage .topBar .right > a:has(img[src*="finalPage_4_w.png"])')?.click();
  else if (window.location.pathname?.match(/comichistory|bookmarker|search|manhua-.+/)) {
    document.head.insertAdjacentHTML("beforeend", `
		<style>
			.uf-mh-item-same { opacity: 0.5; }
			.uf-mh-item-same:hover { opacity: 1; }

			.view-comment .view-win-list li.uf-mh-item-last-read { color: #9209e9; background: #e5cdfc; }
			.view-comment .view-win-list li:hover.uf-mh-item-last-read { background: #ffeef1; }

			.view-comment .view-win-list li.uf-mh-item-last-read a { }

			.uf-mh-item-matched {
				background-color: rgba(226 0 255 / 50%);
			}

			.uf-mh-item-matched, .uf-mh-item-matched .mh-tip-wrap.active {
				border: 3px solid rgba(226 0 255 / 25%);
				box-shadow: 1px 1px 3px rgba(226 0 255 / 50%);
			}
		</style>
	`);
    let t = document.querySelector("#txtKeywords")?.value?.trim().toLowerCase(), i = R(200, () => {
      document.querySelectorAll(".mh-list .mh-item, .mh-list .mh-itme-top, #sub-manga-1 li").forEach((e) => {
        let r = e.querySelector(".zl a"), o = e.querySelector(".chapter a");
        if (e.querySelectorAll("a").forEach((s) => {
          s.target = "_blank";
        }), r && r?.textContent?.trim() === o?.textContent?.trim())
          e.classList.add("uf-mh-item-same");
        if (t) {
          if (e.textContent.trim().toLowerCase().includes(t))
            e.classList.add("uf-mh-item-matched");
        }
      });
    });
    requestAnimationFrame(() => {
      i();
      let n = document.querySelector(".banner_detail_form");
      if (n) {
        for (let a of n.querySelectorAll(".info .subtitle a")) {
          let c = a.getAttribute("href");
          if (c?.includes("htmlurlencode"))
            c = c.replace(/(?:%3C|<)%htmlurlencode\((.+)\)%(?:>|%3E)/ig, (d, l) => encodeURIComponent(l)), a.setAttribute("href", c);
          a.target = "_blank";
        }
        let o = n.querySelector(".info .bottom .btn-2"), s = o?.getAttribute("href")?.replace(/-p(\d+)([\\\/]?)$/, (a, c, d) => (o.textContent += ` - 第 ${c} 页`, d));
        if (s)
          for (let a of document.querySelectorAll(".view-comment .view-win-list li")) {
            let c = a.querySelector("a");
            if (c.href?.includes(s))
              a.classList.add("uf-mh-item-last-read"), c.classList.add("active");
          }
      }
      let e = new MutationObserver(() => {
        i();
      }), r = document.querySelector("div.box-body");
      if (r)
        e.observe(r, {
          childList: !0,
          subtree: !0
        });
    }), window.addEventListener("keydown", (n) => {
      let e = n.keyCode || n.which, r = null;
      switch (e) {
        case 33 /* PageUp */:
        case 37 /* Left */:
          let o = document.querySelector("#search_fy a + .current");
          if (o) {
            let s = o.previousElementSibling;
            while (s && s.tagName !== "A")
              s = s.previousElementSibling;
            if (s.tagName === "A")
              r = s;
          }
          if (!r) {
            r = null;
            for (let s of document.querySelectorAll(".page-pagination a")) {
              if (s.classList.contains("active"))
                break;
              r = s;
            }
          }
          if (r)
            b(n), r.click();
          break;
        case 34 /* PageDown */:
        case 39 /* Right */:
          if (r = document.querySelector("#search_fy .current + a, .page-pagination li:has(a.active) + li a"), r)
            b(n), r.click();
          break;
      }
    });
  } else if (!document.querySelector("body.vPage") && !document.querySelector("#showimage"))
    ;
  else {
    B(), document.head.insertAdjacentHTML("beforeend", `
		<style>
			.rightToolBar { opacity: 0.1; }
			.rightToolBar:hover { opacity: 1; }
		</style>
	`), window.addEventListener("resize", x), window.addEventListener("load", () => void M()), window.addEventListener("domcontentloaded", x), window.addEventListener("keydown", (n) => {
      G(n);
    });
    let t = new MutationObserver((n) => {
      let e = !1;
      for (let r of n) {
        if (r.type === "childList") {
          for (let o of r.addedNodes)
            if (o.nodeType === Node.ELEMENT_NODE) {
              if (o.id === "cp_image" || o.tagName === "IMG" || o.querySelector?.("#cp_image")) {
                e = !0;
                break;
              }
            }
        }
        if (e)
          break;
      }
      if (e)
        M(), setTimeout(x, 300);
    }), i = document.querySelector("#showimage");
    if (i)
      t.observe(i, {
        childList: !0,
        subtree: !0
      });
    v(document.body, p.body, p.bg_dark), requestAnimationFrame(() => {
      v(document.body, p.body, p.bg_dark), T.width = P().width, console.log("scrollbar size:", T), W(), H(2, "#cp_image2, #cp_image, #cp_img, #showimage, #cp_funtb, .cp_tbimg, .view_bt, #showimage *"), M(), A(), setTimeout(x, 300);
    });
  }
})();
