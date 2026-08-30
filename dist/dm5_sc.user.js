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
    for (let n of t)
      return n;
  }
  function P() {
    let t = document.createElement("div");
    t.style.visibility = "hidden", t.style.width = "100px", t.style.height = "100px", t.style.msOverflowStyle = "scrollbar", t.style.overflow = "scroll", document.body.appendChild(t);
    let { offsetWidth: n, offsetHeight: i } = t, e = document.createElement("div");
    e.style.width = "100%", e.style.height = "100%", t.appendChild(e);
    let { offsetWidth: r, offsetHeight: o } = e;
    return t.remove(), {
      width: n - r,
      height: i - o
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
    let n = window.getComputedStyle(t);
    if (n.display === "none")
      return !1;
    if (n.visibility === "hidden")
      return !1;
    if (n.opacity === "0")
      return !1;
    let i = t.getBoundingClientRect();
    if (i.width === 0 || i.height === 0)
      return !1;
    if (t.clientWidth === 0 && t.clientHeight === 0)
      return !1;
    if (t.offsetWidth === 0 && t.offsetHeight === 0)
      return !1;
    try {
      let e = window.innerWidth || document.documentElement.clientWidth, r = window.innerHeight || document.documentElement.clientHeight;
      if (i.right < -e || i.left > e * 2 || i.bottom < -r || i.top > r * 2)
        return !1;
    } catch {}
    return !0;
  }
  function v(t, ...n) {
    if (!t || !n?.length)
      return t;
    return S(t).forEach((i) => {
      if (i.style)
        n.forEach((e) => {
          if (!e)
            return;
          for (let r in e)
            if (Object.prototype.hasOwnProperty.call(e, r))
              i.style.setProperty(r, String(e[r]));
        });
    }), t;
  }
  function O(t) {
    if (!t)
      return;
    let n = S(t), i = null;
    for (let e of n)
      if (q(e)) {
        i = e;
        break;
      }
    if (!i)
      i = n[0];
    if (i)
      i.scrollIntoView({ behavior: "instant", block: "start" });
  }
  function M(t, n) {
    return t / n;
  }
  function R(t, n, i, e) {
    let r;
    if (i = i || 0, n === !0 || n === t)
      e = null, r = !0;
    else if (n)
      r = n;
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
      let a = o, s = r === !0 ? o : r instanceof HTMLElement ? r : window, c = a.naturalWidth || a.width, u = a.naturalHeight || a.height, l, h;
      if (s === window)
        l = window.innerWidth, h = window.innerHeight;
      else {
        let _ = s;
        l = _.offsetWidth, h = _.offsetHeight;
      }
      if (e)
        if (s === window)
          l = e.width === "auto" ? window.innerWidth : l - e.width, h = e.height === "auto" ? window.innerHeight : h - e.height;
        else {
          let _ = s;
          l = e.width === "auto" ? _.clientWidth : l - e.width, h = e.height === "auto" ? _.clientHeight : h - e.height;
        }
      let w = c, m = u;
      if (c > l) {
        if (w = l, m = u * (l / c), m > h)
          w = w * (h / m), m = h;
      } else if (i > 1) {
        let _ = M(c, u);
        w = l * _, m = h;
      } else if (i || u > h) {
        if (w = c * M(h, u), m = h, w > l)
          w = l, m = u * M(l, c);
      }
      o.style.width = `${w}px`, o.style.height = `${m}px`, o.dataset.naturalWidth = String(c), o.dataset.naturalHeight = String(u), o.dataset.width = String(w), o.dataset.height = String(m);
    }), t;
  }

  // src/lib/event.ts
  var k = /* @__PURE__ */ new WeakMap;
  function V(t, n) {
    let i = k.get(t);
    if (!i)
      i = /* @__PURE__ */ new Map, k.set(t, i);
    let e = i.get(n);
    if (!e)
      e = [], i.set(n, e);
    return e;
  }
  function z(t, n) {
    if (typeof getEventListeners === "function") {
      let i = getEventListeners(t)?.[n];
      if (i?.length)
        return i.map((e) => ({
          listener: e.listener,
          options: e.useCapture ?? e.capture ?? !1
        }));
    }
    return k.get(t)?.get(n) ?? [];
  }
  function X(t) {
    if (t.__eventRegistryPatched)
      return;
    let n = t.addEventListener.bind(t);
    t.addEventListener = function(i, e, r) {
      n(i, e, r), V(this, i).push({ listener: e, options: r });
    }, t.__eventRegistryPatched = !0;
  }
  function Y(t) {
    if (t.__eventRegistryRemovePatched)
      return;
    let n = t.removeEventListener.bind(t);
    t.removeEventListener = function(i, e, r) {
      n(i, e, r);
      let o = k.get(this)?.get(i);
      if (o) {
        let a = o.findIndex((s) => s.listener === e && s.options === r);
        if (a !== -1)
          o.splice(a, 1);
      }
    }, t.__eventRegistryRemovePatched = !0;
  }
  function Z(t) {
    X(t), Y(t);
  }
  function D(t, n) {
    let i;
    return function(...e) {
      clearTimeout(i), i = setTimeout(() => n.apply(this, e), t);
    };
  }
  function F(t, n) {
    let i = 0;
    return function(...e) {
      let r = Date.now();
      if (r - i >= t)
        i = r, n.apply(this, e);
    };
  }
  function b(t, n) {
    if (t.stopPropagation(), !n)
      t.preventDefault();
  }
  function Q(t, n, ...i) {
    S(t).forEach((e) => {
      Z(e), [...z(e, n)].forEach(({ listener: s, options: c }) => {
        try {
          e.removeEventListener(n, s, c ?? i[0]);
        } catch {}
      });
      let a = k.get(e);
      if (a)
        a.set(n, []);
    });
  }

  // src/lib/env/window.ts
  var d = (() => {
    try {
      if (typeof unsafeWindow < "u")
        return unsafeWindow;
    } catch {}
    return window;
  })();

  // src/lib/env/jquery.ts
  function E(t) {
    try {
      if (t?.fn?.jquery)
        return t;
    } catch {}
    return;
  }
  function j() {
    let t = d, n = [], i = /* @__PURE__ */ new Set;
    function e(r) {
      let o = E(r);
      if (o && !i.has(o))
        i.add(o), n.push(o);
    }
    if (e(t?.jQuery), e(t?.$), e(window.jQuery), e(window.$), typeof globalThis < "u")
      e(globalThis.$);
    return n;
  }

  // src/lib/disable.ts
  function H(t, n, i = {}) {
    let e = [
      "dragstart",
      "contextmenu",
      "selectstart",
      "mousedown",
      "mouseup",
      "source",
      "copy",
      "select",
      ...i.types ?? []
    ], r = n ? document.querySelectorAll(n) : [document.body, document.documentElement];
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
      r.forEach((a) => {
        if (!a || !(a instanceof HTMLElement))
          return;
        try {
          a.oncontextmenu = null, a.ondragstart = null, a.onselectstart = null, a.onmousedown = null, a.onmouseup = null, a.onsource = null;
        } catch (s) {
          console.error(s);
        }
        e.forEach((s) => {
          try {
            Q(a, s, !1);
          } catch (c) {
            console.error(c);
          }
        });
      }), j().forEach((a) => {
        try {
          let s = a(n ?? "body, html");
          if (n)
            s = s.add("body, html");
          s.removeAttr("ondragstart").removeAttr("oncontextmenu").removeAttr("onselectstart").removeAttr("onmousedown").removeAttr("onmouseup").removeAttr("onsource").css({
            "-moz-user-select": "auto",
            "-webkit-user-select": "auto",
            "-ms-user-select": "auto",
            "user-select": "auto"
          }), s.each(function() {
            try {
              this.oncontextmenu = this.ondragstart = this.onselectstart = this.onmousedown = this.onmouseup = this.onsource = null;
            } catch (c) {
              console.error(c);
            }
          }), ["unbind", "die", "off"].forEach((c) => {
            if (a.fn[c])
              e.forEach((u) => {
                try {
                  s[c].call(s, u);
                } catch (l) {
                  console.error(l);
                }
              });
          });
        } catch (s) {
          console.error("jQuery error in _uf_disable_nocontextmenu:", s);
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
  function L() {
    return document.querySelectorAll("#cp_image2, #cp_image");
  }
  var f = L(), g = null;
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
  var x = F(300, C);
  function J() {
    return `ipg${d.DM5_PAGE + 1}`;
  }
  function U() {
    let t = document.querySelector(`#showimage, #${J()}`);
    if (!t)
      t = L();
    console.log("scrollToImage", t, window.scrollX, window.scrollY, document.querySelector("#showimage")), O(t);
  }
  function A() {
    if (f = L(), f.length > 0) {
      if (v(f, p.photo), R(f, window, 1, T), g) {
        let n = y(f).getBoundingClientRect(), i = window.scrollX || document.documentElement.scrollLeft, e = window.scrollY || document.documentElement.scrollTop;
        g.style.top = `${e + n.top + 50}px`, g.style.left = `${i + n.left - g.offsetWidth}px`;
      }
      W();
    }
    K();
  }
  function K() {
    if (d.DM5_PAGE && d.DM5_IMAGE_COUNT) {
      let t = `${d.DM5_PAGE}/${d.DM5_IMAGE_COUNT}`;
      if (g && g.textContent != t)
        console.log("更新頁數顯示:", t), g.textContent = t;
      let n = J(), i = document.querySelector("#showimage");
      if (i && !document.querySelector(`#showimage #${n}`)) {
        let e = document.createElement("a");
        e.id = n, e.name = n, i.insertBefore(e, i.firstChild);
      }
    }
    U();
  }
  function G(t) {
    let n = t.keyCode || t.which, i = !1;
    if (console.log("handleKeydown", n, typeof d < "u"), n === 33 /* PageUp */ || n === 37 /* Left */)
      if (d.ShowPre)
        b(t), d.ShowPre(), i = !0;
      else {
        let e = y(document.querySelectorAll("#s_pre a, a.s_pre"));
        if (e)
          b(t), e.click(), i = !0;
      }
    else if (n === 34 /* PageDown */ || n === 39 /* Right */) {
      let e = document.querySelector("#last-win"), r = q(e) ? e.querySelector("a.view-btn-next") : null;
      if (!r && d.ShowNext)
        b(t), d.ShowNext(), i = !0;
      else {
        let o = document.querySelectorAll("#s_next a, a.s_next"), a = r || y(o);
        if (!i && a)
          b(t), a.click(), i = !0;
      }
    }
    if (i)
      setTimeout(U, 0), setTimeout(x, 300);
    return i;
  }
  function tt(t) {
    b(t);
    let n = new KeyboardEvent("keydown", {
      key: "PageDown",
      keyCode: 34 /* PageDown */,
      which: 34 /* PageDown */,
      bubbles: !0,
      cancelable: !0
    });
    document.dispatchEvent(n);
  }
  function et() {
    return new Promise((t, n) => {
      if (f = L(), f.length > 0) {
        t(f);
        return;
      }
      let i = new MutationObserver((r, o) => {
        if (f = L(), f.length > 0)
          o.disconnect(), t(f);
      }), e = document.querySelector("#showimage");
      if (e)
        i.observe(e, {
          childList: !0,
          subtree: !0
        });
      else
        i.observe(document.body, {
          childList: !0,
          subtree: !0
        });
      setTimeout(() => {
        i.disconnect(), n(f);
      }, 5000);
    }).catch(() => (console.error("Failed to load images"), L()));
  }
  function it(t) {
    let n;
    return new Promise((i, e) => {
      let r = !1, o = (s) => {
        clearInterval(n), console.log("getImageSize", "resolve", r, s, t), r = !0, i(s);
      }, a = (s) => {
        clearInterval(n), console.log("getImageSize", "reject", r, s, t), r = !0, e(s);
      };
      if (t.complete && t.naturalWidth > 0)
        return o({
          width: t.naturalWidth,
          height: t.naturalHeight,
          method: "cache"
        });
      n = setInterval(() => {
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
          a(Error("圖片載入失敗"));
      };
    });
  }
  function W() {
    let t = document.querySelector("#showimage");
    if (t) {
      let n = window.innerHeight, i = y(f = L());
      if (i?.height)
        n = Math.max(i.height, n);
      t.style.minHeight = `${n}px`;
    }
  }
  async function I() {
    await et(), H(2, "#cp_image2, #cp_image, #cp_img, #showimage, #cp_funtb, .cp_tbimg, .view_bt, #showimage *"), f.forEach((n) => {
      let i = n;
      i.removeAttribute("oncontextmenu"), i.removeAttribute("load"), i.removeAttribute("click"), i.addEventListener("load", A), i.addEventListener("click", tt);
    });
    let t = f[0];
    await it(t).catch(() => {}), A(), setTimeout(x, 300);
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
    let t = document.querySelector("#txtKeywords")?.value?.trim().toLowerCase(), n = D(200, () => {
      document.querySelectorAll(".mh-list .mh-item, .mh-list .mh-itme-top, #sub-manga-1 li").forEach((e) => {
        let r = e.querySelector(".zl a"), o = e.querySelector(".chapter a");
        if (e.querySelectorAll("a").forEach((a) => {
          a.target = "_blank";
        }), r && r?.textContent?.trim() === o?.textContent?.trim())
          e.classList.add("uf-mh-item-same");
        if (t) {
          if (e.textContent.trim().toLowerCase().includes(t))
            e.classList.add("uf-mh-item-matched");
        }
      });
    });
    requestAnimationFrame(() => {
      n();
      let i = document.querySelector(".banner_detail_form");
      if (i) {
        for (let s of i.querySelectorAll(".info .subtitle a")) {
          let c = s.getAttribute("href");
          if (c?.includes("htmlurlencode"))
            c = c.replace(/(?:%3C|<)%htmlurlencode\((.+)\)%(?:>|%3E)/ig, (u, l) => encodeURIComponent(l)), s.setAttribute("href", c);
          s.target = "_blank";
        }
        let o = i.querySelector(".info .bottom .btn-2"), a = o?.getAttribute("href")?.replace(/-p(\d+)([\\\/]?)$/, (s, c, u) => (o.textContent += ` - 第 ${c} 页`, u));
        if (a)
          for (let s of document.querySelectorAll(".view-comment .view-win-list li")) {
            let c = s.querySelector("a");
            if (c.href?.includes(a))
              s.classList.add("uf-mh-item-last-read"), c.classList.add("active");
          }
      }
      let e = new MutationObserver(() => {
        n();
      }), r = document.querySelector("div.box-body");
      if (r)
        e.observe(r, {
          childList: !0,
          subtree: !0
        });
    }), window.addEventListener("keydown", (i) => {
      let e = i.keyCode || i.which, r = null;
      switch (e) {
        case 33 /* PageUp */:
        case 37 /* Left */:
          let o = document.querySelector("#search_fy a + .current");
          if (o) {
            let a = o.previousElementSibling;
            while (a && a.tagName !== "A")
              a = a.previousElementSibling;
            if (a.tagName === "A")
              r = a;
          }
          if (!r) {
            r = null;
            for (let a of document.querySelectorAll(".page-pagination a")) {
              if (a.classList.contains("active"))
                break;
              r = a;
            }
          }
          if (r)
            b(i), r.click();
          break;
        case 34 /* PageDown */:
        case 39 /* Right */:
          if (r = document.querySelector("#search_fy .current + a, .page-pagination li:has(a.active) + li a"), r)
            b(i), r.click();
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
	`), window.addEventListener("resize", x), window.addEventListener("load", () => void I()), window.addEventListener("domcontentloaded", x), window.addEventListener("keydown", (i) => {
      G(i);
    });
    let t = new MutationObserver((i) => {
      let e = !1;
      for (let r of i) {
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
        I(), setTimeout(x, 300);
    }), n = document.querySelector("#showimage");
    if (n)
      t.observe(n, {
        childList: !0,
        subtree: !0
      });
    v(document.body, p.body, p.bg_dark), requestAnimationFrame(() => {
      v(document.body, p.body, p.bg_dark), T.width = P().width, console.log("scrollbar size:", T), W(), H(2, "#cp_image2, #cp_image, #cp_img, #showimage, #cp_funtb, .cp_tbimg, .view_bt, #showimage *"), I(), A(), setTimeout(x, 300);
    });
  }
})();
