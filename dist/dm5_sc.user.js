// ==UserScript==
// @name        DM5漫画阅读器
// @namespace   bluelovers
// @version     2026-01-10
// @author      bluelovers
// @description DM5漫画阅读器，支持键盘导航、自动调整图片大小及显示当前页数。
// @homepage    https://github.com/bluelovers/gm-user-scripts
// @icon        https://www.google.com/s2/favicons?sz=64&domain=dm5.com
// @updateURL   https://raw.githubusercontent.com/bluelovers/gm-user-scripts/v2-202608/dist/dm5_sc.user.js
// @downloadURL https://raw.githubusercontent.com/bluelovers/gm-user-scripts/v2-202608/dist/dm5_sc.user.js
// @match       https://www.dm5.com/*
// @grant       unsafeWindow
// ==/UserScript==
(() => {
  // src/lib/dom/dom.ts
  function toList(element) {
    if (typeof NodeList < "u" && element instanceof NodeList || Array.isArray(element))
      return Array.from(element);
    return [element];
  }
  function firstListValue(ls) {
    for (let el of ls)
      return el;
  }
  function getScrollbarSize() {
    let outer = document.createElement("div");
    outer.style.visibility = "hidden", outer.style.width = "100px", outer.style.height = "100px", outer.style.msOverflowStyle = "scrollbar", outer.style.overflow = "scroll", document.body.appendChild(outer);
    let { offsetWidth: widthNoScroll, offsetHeight: heightNoScroll } = outer, inner = document.createElement("div");
    inner.style.width = "100%", inner.style.height = "100%", outer.appendChild(inner);
    let { offsetWidth: widthWithScroll, offsetHeight: heightWithScroll } = inner;
    return outer.remove(), {
      width: widthNoScroll - widthWithScroll,
      height: heightNoScroll - heightWithScroll
    };
  }
  function isVisible(element) {
    if (!element || !(element instanceof HTMLElement))
      return !1;
    if (element.offsetParent === null && element.style.position !== "fixed") {
      let parent = element.parentElement;
      if (parent && parent !== document.body && parent !== document.documentElement) {
        let parentStyle = window.getComputedStyle(parent);
        if (parentStyle.display === "none" || parentStyle.visibility === "hidden" || parentStyle.opacity === "0")
          return !1;
      }
    }
    let style = window.getComputedStyle(element);
    if (style.display === "none")
      return !1;
    if (style.visibility === "hidden")
      return !1;
    if (style.opacity === "0")
      return !1;
    let rect = element.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0)
      return !1;
    if (element.clientWidth === 0 && element.clientHeight === 0)
      return !1;
    if (element.offsetWidth === 0 && element.offsetHeight === 0)
      return !1;
    try {
      let viewportWidth = window.innerWidth || document.documentElement.clientWidth, viewportHeight = window.innerHeight || document.documentElement.clientHeight;
      if (rect.right < -viewportWidth || rect.left > viewportWidth * 2 || rect.bottom < -viewportHeight || rect.top > viewportHeight * 2)
        return !1;
    } catch {}
    return !0;
  }
  function applyStyles(element, ...styles) {
    if (!element || !styles?.length)
      return element;
    return toList(element).forEach((el) => {
      if (el.style)
        styles.forEach((style) => {
          if (!style)
            return;
          for (let key in style)
            if (Object.prototype.hasOwnProperty.call(style, key))
              el.style.setProperty(key, String(style[key]));
        });
    }), element;
  }
  function scrollToElement(element) {
    if (!element)
      return;
    let list = toList(element), target = null;
    for (let el of list)
      if (isVisible(el)) {
        target = el;
        break;
      }
    if (!target)
      target = list[0];
    if (target)
      target.scrollIntoView({ behavior: "instant", block: "start" });
  }
  function calc_scale(width, height) {
    return width / height;
  }
  function _uf_fixsize2(elem, area, force, scrollsize) {
    let ok;
    if (force = force || 0, area === !0 || area === elem)
      scrollsize = null, ok = !0;
    else if (area)
      ok = area;
    else
      ok = window;
    if (!scrollsize || ok === !0 || scrollsize.width === void 0 && scrollsize.height === void 0 || !scrollsize.width && !scrollsize.height)
      scrollsize = null;
    else {
      if (scrollsize === "auto")
        scrollsize = { width: "auto", height: "auto" };
      scrollsize.width = scrollsize.width || 0, scrollsize.height = scrollsize.height || 0;
    }
    return toList(elem).forEach((element) => {
      if (!(element instanceof HTMLElement))
        return;
      let img = element, container = ok === !0 ? element : ok instanceof HTMLElement ? ok : window, w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, w2, h2;
      if (container === window)
        w2 = window.innerWidth, h2 = window.innerHeight;
      else {
        let c = container;
        w2 = c.offsetWidth, h2 = c.offsetHeight;
      }
      if (scrollsize)
        if (container === window)
          w2 = scrollsize.width === "auto" ? window.innerWidth : w2 - scrollsize.width, h2 = scrollsize.height === "auto" ? window.innerHeight : h2 - scrollsize.height;
        else {
          let c = container;
          w2 = scrollsize.width === "auto" ? c.clientWidth : w2 - scrollsize.width, h2 = scrollsize.height === "auto" ? c.clientHeight : h2 - scrollsize.height;
        }
      let w3 = w, h3 = h;
      if (w > w2) {
        if (w3 = w2, h3 = h * (w2 / w), h3 > h2)
          w3 = w3 * (h2 / h3), h3 = h2;
      } else if (force > 1) {
        let scale = calc_scale(w, h);
        w3 = w2 * scale, h3 = h2;
      } else if (force || h > h2) {
        if (w3 = w * calc_scale(h2, h), h3 = h2, w3 > w2)
          w3 = w2, h3 = h * calc_scale(w2, w);
      }
      element.style.width = `${w3}px`, element.style.height = `${h3}px`, element.dataset.naturalWidth = String(w), element.dataset.naturalHeight = String(h), element.dataset.width = String(w3), element.dataset.height = String(h3);
    }), elem;
  }

  // src/lib/event/event.ts
  var eventRegistry = /* @__PURE__ */ new WeakMap;
  function getEntries(target, type) {
    let typeMap = eventRegistry.get(target);
    if (!typeMap)
      typeMap = /* @__PURE__ */ new Map, eventRegistry.set(target, typeMap);
    let entries = typeMap.get(type);
    if (!entries)
      entries = [], typeMap.set(type, entries);
    return entries;
  }
  function resolveListeners(el, event) {
    if (typeof getEventListeners === "function") {
      let raw = getEventListeners(el)?.[event];
      if (raw?.length)
        return raw.map((item) => ({
          listener: item.listener,
          options: item.useCapture ?? item.capture ?? !1
        }));
    }
    return eventRegistry.get(el)?.get(event) ?? [];
  }
  function patchAddEventListener(target) {
    if (target.__eventRegistryPatched)
      return;
    let original = target.addEventListener.bind(target);
    target.addEventListener = function(type, listener, options) {
      original(type, listener, options), getEntries(this, type).push({ listener, options });
    }, target.__eventRegistryPatched = !0;
  }
  function patchRemoveEventListener(target) {
    if (target.__eventRegistryRemovePatched)
      return;
    let original = target.removeEventListener.bind(target);
    target.removeEventListener = function(type, listener, options) {
      original(type, listener, options);
      let entries = eventRegistry.get(this)?.get(type);
      if (entries) {
        let idx = entries.findIndex((e) => e.listener === listener && e.options === options);
        if (idx !== -1)
          entries.splice(idx, 1);
      }
    }, target.__eventRegistryRemovePatched = !0;
  }
  function ensurePatched(target) {
    patchAddEventListener(target), patchRemoveEventListener(target);
  }
  function debounce(wait, func) {
    let timeout;
    return function(...args) {
      clearTimeout(timeout), timeout = setTimeout(() => func.apply(this, args), wait);
    };
  }
  function throttle(wait, func) {
    let lastTime = 0;
    return function(...args) {
      let now = Date.now();
      if (now - lastTime >= wait)
        lastTime = now, func.apply(this, args);
    };
  }
  function _uf_done(event, mode) {
    if (event.stopPropagation(), !mode)
      event.preventDefault();
  }
  function removeEventListenerAll(element, event, ...args) {
    toList(element).forEach((el) => {
      ensurePatched(el), [...resolveListeners(el, event)].forEach(({ listener, options }) => {
        try {
          el.removeEventListener(event, listener, options ?? args[0]);
        } catch {}
      });
      let typeMap = eventRegistry.get(el);
      if (typeMap)
        typeMap.set(event, []);
    });
  }

  // src/lib/env/window.ts
  var lazyUnsafeWindow = (() => {
    try {
      if (typeof unsafeWindow < "u")
        return unsafeWindow;
    } catch {}
    return window;
  })();

  // src/lib/env/jquery.ts
  function tryResolve(source) {
    try {
      if (source?.fn?.jquery)
        return source;
    } catch {}
    return;
  }
  function resolveJQueryAll() {
    let uw = lazyUnsafeWindow, list = [], seen = /* @__PURE__ */ new Set;
    function collect(source) {
      let jq = tryResolve(source);
      if (jq && !seen.has(jq))
        seen.add(jq), list.push(jq);
    }
    if (collect(uw?.jQuery), collect(uw?.$), collect(window.jQuery), collect(window.$), typeof globalThis < "u")
      collect(globalThis.$);
    return list;
  }

  // src/lib/event/disable.ts
  function _uf_disable_nocontextmenu(mode, selector, options = {}) {
    let fn_events = [
      "dragstart",
      "contextmenu",
      "selectstart",
      "mousedown",
      "mouseup",
      "source",
      "copy",
      "select",
      ...options.types ?? []
    ], elements = selector ? document.querySelectorAll(selector) : [document.body, document.documentElement];
    if (elements.forEach((el) => {
      if (!el || !(el instanceof HTMLElement))
        return;
      el.removeAttribute("ondragstart"), el.removeAttribute("oncontextmenu"), el.removeAttribute("onselectstart"), el.removeAttribute("onmousedown"), el.removeAttribute("onmouseup"), el.removeAttribute("onsource"), applyStyles(el, {
        "-moz-user-select": "auto",
        "-webkit-user-select": "auto",
        "-ms-user-select": "auto",
        "user-select": "auto"
      });
    }), mode > 1)
      elements.forEach((el) => {
        if (!el || !(el instanceof HTMLElement))
          return;
        try {
          el.oncontextmenu = null, el.ondragstart = null, el.onselectstart = null, el.onmousedown = null, el.onmouseup = null, el.onsource = null;
        } catch (e) {
          console.error(e);
        }
        fn_events.forEach((event) => {
          try {
            removeEventListenerAll(el, event, !1);
          } catch (e) {
            console.error(e);
          }
        });
      }), resolveJQueryAll().forEach((jq) => {
        try {
          let arr = jq(selector ?? "body, html");
          if (selector)
            arr = arr.add("body, html");
          arr.removeAttr("ondragstart").removeAttr("oncontextmenu").removeAttr("onselectstart").removeAttr("onmousedown").removeAttr("onmouseup").removeAttr("onsource").css({
            "-moz-user-select": "auto",
            "-webkit-user-select": "auto",
            "-ms-user-select": "auto",
            "user-select": "auto"
          }), arr.each(function() {
            try {
              this.oncontextmenu = this.ondragstart = this.onselectstart = this.onmousedown = this.onmouseup = this.onsource = null;
            } catch (e) {
              console.error(e);
            }
          }), ["unbind", "die", "off"].forEach((fn) => {
            if (jq.fn[fn])
              fn_events.forEach((event) => {
                try {
                  arr[fn].call(arr, event);
                } catch (e) {
                  console.error(e);
                }
              });
          });
        } catch (e) {
          console.error("jQuery error in _uf_disable_nocontextmenu:", e);
        }
      });
  }

  // src/lib/style/comic-style.ts
  var comic_style = {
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
  var scrollSize = {
    width: null,
    height: null
  };

  // src/lib/cookie.ts
  function parseCookies() {
    let result = {};
    return document.cookie.split(";").forEach((pair) => {
      let [key, ...rest] = pair.split("="), name = key.trim();
      if (name)
        result[name] = decodeURIComponent(rest.join("="));
    }), result;
  }
  function getCookie(name) {
    return parseCookies()[name];
  }
  function setCookie(name, value, options) {
    let parts = [
      `${name}=${encodeURIComponent(value)}`,
      `path=${options?.path ?? "/"}`,
      `max-age=${options?.maxAge ?? 31536000}`
    ];
    if (options?.domain)
      parts.push(`domain=${options.domain}`);
    if (options?.secure)
      parts.push("secure");
    if (options?.sameSite)
      parts.push(`SameSite=${options.sameSite}`);
    document.cookie = parts.join("; ");
  }
  function initCookie(name, defaultValue, options) {
    let existing = getCookie(name), resolved = typeof defaultValue === "function" ? defaultValue(existing) : existing !== void 0 ? existing : defaultValue;
    if (resolved === void 0)
      return existing;
    let value = typeof resolved === "string" ? resolved : JSON.stringify(resolved);
    return setCookie(name, value, options), value;
  }
  function deleteCookie(name, options) {
    setCookie(name, "", { ...options, maxAge: 0 });
  }

  // src/dm5_sc/features.ts
  function initDm5Cookies() {
    if (getCookie("frombot") !== void 0)
      deleteCookie("frombot");
    initCookie("isLight", "off"), initCookie("ad-r", "1"), initCookie("show-h-num", "3"), initCookie("isAdult", "1");
  }
  function getImages() {
    return document.querySelectorAll("#cp_image2, #cp_image");
  }
  var imgElements = getImages(), divPage = null;
  function ensurePageIndicator() {
    if (!divPage)
      divPage = applyStyles(document.createElement("div"), comic_style.page, comic_style.bg_dark, comic_style.bg_dark_border, comic_style.bg_dark_text, {
        position: "absolute"
      }), document.body.appendChild(divPage);
    return divPage;
  }
  function handleResize() {
    updateImageStyles();
  }
  var emitResize = throttle(300, handleResize);
  function _getAnchorID() {
    return `ipg${lazyUnsafeWindow.DM5_PAGE + 1}`;
  }
  function scrollToImage() {
    let target = document.querySelector(`#showimage, #${_getAnchorID()}`);
    if (!target)
      target = getImages();
    console.log("scrollToImage", target, window.scrollX, window.scrollY, document.querySelector("#showimage")), scrollToElement(target);
  }
  function updateImageStyles() {
    if (imgElements = getImages(), imgElements.length > 0) {
      if (applyStyles(imgElements, comic_style.photo), _uf_fixsize2(imgElements, window, 1, scrollSize), divPage) {
        let imgRect = firstListValue(imgElements).getBoundingClientRect(), scrollLeft = window.scrollX || document.documentElement.scrollLeft, scrollTop = window.scrollY || document.documentElement.scrollTop;
        divPage.style.top = `${scrollTop + imgRect.top + 50}px`, divPage.style.left = `${scrollLeft + imgRect.left - divPage.offsetWidth}px`;
      }
      minHeightView();
    }
    updatePageText();
  }
  function updatePageText() {
    if (lazyUnsafeWindow.DM5_PAGE && lazyUnsafeWindow.DM5_IMAGE_COUNT) {
      let text = `${lazyUnsafeWindow.DM5_PAGE}/${lazyUnsafeWindow.DM5_IMAGE_COUNT}`;
      if (divPage && divPage.textContent != text)
        console.log("更新頁數顯示:", text), divPage.textContent = text;
      let anchor_id = _getAnchorID(), showimage = document.querySelector("#showimage");
      if (showimage && !document.querySelector(`#showimage #${anchor_id}`)) {
        let anchor = document.createElement("a");
        anchor.id = anchor_id, anchor.name = anchor_id, showimage.insertBefore(anchor, showimage.firstChild);
      }
    }
    scrollToImage();
  }
  function handleKeydown(event) {
    let key = event.keyCode || event.which, handled = !1;
    if (console.log("handleKeydown", key, typeof lazyUnsafeWindow < "u"), key === 33 /* PageUp */ || key === 37 /* Left */)
      if (lazyUnsafeWindow.ShowPre)
        _uf_done(event), lazyUnsafeWindow.ShowPre(), handled = !0;
      else {
        let preLink = firstListValue(document.querySelectorAll("#s_pre a, a.s_pre"));
        if (preLink)
          _uf_done(event), preLink.click(), handled = !0;
      }
    else if (key === 34 /* PageDown */ || key === 39 /* Right */) {
      let lastWin = document.querySelector("#last-win"), viewBtnNext = isVisible(lastWin) ? lastWin.querySelector("a.view-btn-next") : null;
      if (!viewBtnNext && lazyUnsafeWindow.ShowNext)
        _uf_done(event), lazyUnsafeWindow.ShowNext(), handled = !0;
      else {
        let nextLinks = document.querySelectorAll("#s_next a, a.s_next"), nextLink = viewBtnNext || firstListValue(nextLinks);
        if (!handled && nextLink)
          _uf_done(event), nextLink.click(), handled = !0;
      }
    }
    if (handled)
      setTimeout(scrollToImage, 0), setTimeout(emitResize, 300);
    return handled;
  }
  function handleImageClick(event) {
    _uf_done(event);
    let keydownEvent = new KeyboardEvent("keydown", {
      key: "PageDown",
      keyCode: 34 /* PageDown */,
      which: 34 /* PageDown */,
      bubbles: !0,
      cancelable: !0
    });
    document.dispatchEvent(keydownEvent);
  }
  function waitForImages() {
    return new Promise((resolve, reject) => {
      if (imgElements = getImages(), imgElements.length > 0) {
        resolve(imgElements);
        return;
      }
      let observer = new MutationObserver((_mutations, obs) => {
        if (imgElements = getImages(), imgElements.length > 0)
          obs.disconnect(), resolve(imgElements);
      }), showimage = document.querySelector("#showimage");
      if (showimage)
        observer.observe(showimage, {
          childList: !0,
          subtree: !0
        });
      else
        observer.observe(document.body, {
          childList: !0,
          subtree: !0
        });
      setTimeout(() => {
        observer.disconnect(), reject(imgElements);
      }, 5000);
    }).catch(() => (console.error("Failed to load images"), getImages()));
  }
  function getImageSize(img) {
    let checkSize;
    return new Promise((resolve, reject) => {
      let resolved = !1, my_resolve = (value) => {
        clearInterval(checkSize), console.log("getImageSize", "resolve", resolved, value, img), resolved = !0, resolve(value);
      }, my_reject = (value) => {
        clearInterval(checkSize), console.log("getImageSize", "reject", resolved, value, img), resolved = !0, reject(value);
      };
      if (img.complete && img.naturalWidth > 0)
        return my_resolve({
          width: img.naturalWidth,
          height: img.naturalHeight,
          method: "cache"
        });
      checkSize = setInterval(() => {
        if (img.naturalWidth > 0 && img.naturalHeight > 0 && !resolved)
          my_resolve({
            width: img.naturalWidth,
            height: img.naturalHeight,
            method: "polling"
          });
      }, 50), img.decode().then(() => {
        if (!resolved)
          my_resolve({
            width: img.naturalWidth,
            height: img.naturalHeight,
            method: "decode"
          });
      }).catch(() => {}), img.onload = () => {
        if (!resolved)
          my_resolve({
            width: img.naturalWidth,
            height: img.naturalHeight,
            method: "onload"
          });
      }, img.onerror = () => {
        if (!resolved)
          my_reject(Error("圖片載入失敗"));
      };
    });
  }
  function minHeightView() {
    let showimage = document.querySelector("#showimage");
    if (showimage) {
      let minHeight = window.innerHeight, img = firstListValue(imgElements = getImages());
      if (img?.height)
        minHeight = Math.max(img.height, minHeight);
      showimage.style.minHeight = `${minHeight}px`;
    }
  }
  async function dm5() {
    await waitForImages(), _uf_disable_nocontextmenu(2, "#cp_image2, #cp_image, #cp_img, #showimage, #cp_funtb, .cp_tbimg, .view_bt, #showimage *"), imgElements.forEach((img) => {
      let el = img;
      el.removeAttribute("oncontextmenu"), el.removeAttribute("load"), el.removeAttribute("click"), el.addEventListener("load", updateImageStyles), el.addEventListener("click", handleImageClick);
    });
    let first = imgElements[0];
    await getImageSize(first).catch(() => {}), updateImageStyles(), setTimeout(emitResize, 300);
  }

  // src/dm5_sc/index.ts
  initDm5Cookies();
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
    let txtKeywords = document.querySelector("#txtKeywords")?.value?.trim().toLowerCase(), fnLink = debounce(200, () => {
      document.querySelectorAll(".mh-list .mh-item, .mh-list .mh-itme-top, #sub-manga-1 li").forEach((mh) => {
        let a01 = mh.querySelector(".zl a"), a02 = mh.querySelector(".chapter a");
        if (mh.querySelectorAll("a").forEach((a) => {
          a.target = "_blank";
        }), a01 && a01?.textContent?.trim() === a02?.textContent?.trim())
          mh.classList.add("uf-mh-item-same");
        if (txtKeywords) {
          if (mh.textContent.trim().toLowerCase().includes(txtKeywords))
            mh.classList.add("uf-mh-item-matched");
        }
      });
    });
    requestAnimationFrame(() => {
      fnLink();
      let manhua_detail_area = document.querySelector(".banner_detail_form");
      if (manhua_detail_area) {
        for (let _a of manhua_detail_area.querySelectorAll(".info .subtitle a")) {
          let href = _a.getAttribute("href");
          if (href?.includes("htmlurlencode"))
            href = href.replace(/(?:%3C|<)%htmlurlencode\((.+)\)%(?:>|%3E)/ig, (_m, p1) => encodeURIComponent(p1)), _a.setAttribute("href", href);
          _a.target = "_blank";
        }
        let _a_read = manhua_detail_area.querySelector(".info .bottom .btn-2"), _a_read_href_raw = _a_read?.getAttribute("href"), _a_read_href = _a_read_href_raw?.replace(/-p(\d+)([\\\/]?)$/, (_0, _1, _2) => (_a_read.textContent += ` - 第 ${_1} 页`, _2));
        if (_a_read_href) {
          _a_read.addEventListener("click", (event) => {
            _uf_done(event), window.location.href = _a_read_href_raw;
          });
          for (let _li of document.querySelectorAll(".view-comment .view-win-list li")) {
            let _a = _li.querySelector("a");
            if (_a.href?.includes(_a_read_href))
              _li.classList.add("uf-mh-item-last-read"), _a.classList.add("active");
          }
        }
      }
      let observer = new MutationObserver(() => {
        fnLink();
      }), target = document.querySelector("div.box-body");
      if (target)
        observer.observe(target, {
          childList: !0,
          subtree: !0
        });
    }), window.addEventListener("keydown", (event) => {
      let key = event.keyCode || event.which, _a = null;
      switch (key) {
        case 33 /* PageUp */:
        case 37 /* Left */:
          let el = document.querySelector("#search_fy a + .current");
          if (el) {
            let prevA = el.previousElementSibling;
            while (prevA && prevA.tagName !== "A")
              prevA = prevA.previousElementSibling;
            if (prevA.tagName === "A")
              _a = prevA;
          }
          if (!_a) {
            _a = null;
            for (let node of document.querySelectorAll(".page-pagination a")) {
              if (node.classList.contains("active"))
                break;
              _a = node;
            }
          }
          if (_a)
            _uf_done(event), _a.click();
          break;
        case 34 /* PageDown */:
        case 39 /* Right */:
          if (_a = document.querySelector("#search_fy .current + a, .page-pagination li:has(a.active) + li a"), _a)
            _uf_done(event), _a.click();
          break;
      }
    });
  } else if (!document.querySelector("body.vPage") && !document.querySelector("#showimage"))
    ;
  else {
    ensurePageIndicator(), document.head.insertAdjacentHTML("beforeend", `
		<style>
			.rightToolBar { opacity: 0.1; }
			.rightToolBar:hover { opacity: 1; }
		</style>
	`), window.addEventListener("resize", emitResize), window.addEventListener("load", () => void dm5()), window.addEventListener("domcontentloaded", emitResize), window.addEventListener("keydown", (event) => {
      handleKeydown(event);
    });
    let showimageObserver = new MutationObserver((mutations) => {
      let hasImageChanges = !1;
      for (let mutation of mutations) {
        if (mutation.type === "childList") {
          for (let node of mutation.addedNodes)
            if (node.nodeType === Node.ELEMENT_NODE) {
              if (node.id === "cp_image" || node.tagName === "IMG" || node.querySelector?.("#cp_image")) {
                hasImageChanges = !0;
                break;
              }
            }
        }
        if (hasImageChanges)
          break;
      }
      if (hasImageChanges)
        dm5(), setTimeout(emitResize, 300);
    }), showimage = document.querySelector("#showimage");
    if (showimage)
      showimageObserver.observe(showimage, {
        childList: !0,
        subtree: !0
      });
    applyStyles(document.body, comic_style.body, comic_style.bg_dark), requestAnimationFrame(() => {
      applyStyles(document.body, comic_style.body, comic_style.bg_dark), scrollSize.width = getScrollbarSize().width, console.log("scrollbar size:", scrollSize), minHeightView(), _uf_disable_nocontextmenu(2, "#cp_image2, #cp_image, #cp_img, #showimage, #cp_funtb, .cp_tbimg, .view_bt, #showimage *"), dm5(), updateImageStyles(), setTimeout(emitResize, 300);
    });
  }
})();
