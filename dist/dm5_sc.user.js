// ==UserScript==
// @name        DM5漫画阅读器
// @namespace   http://tampermonkey.net/
// @version     2026-01-10
// @description DM5漫画阅读器，支持键盘导航、自动调整图片大小及显示当前页数。
// @author      bluelovers
// @match       https://www.dm5.com/*
// @icon        https://www.google.com/s2/favicons?sz=64&domain=dm5.com
// @grant       unsafeWindow
// ==/UserScript==
(() => {
  var __create = Object.create;
  var __getProtoOf = Object.getPrototypeOf;
  var __defProp = Object.defineProperty;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  function __accessProp(key) {
    return this[key];
  }
  var __toESMCache_node;
  var __toESMCache_esm;
  var __toESM = (mod, isNodeMode, target) => {
    var canCache = mod != null && typeof mod === "object";
    if (canCache) {
      var cache = isNodeMode ? __toESMCache_node ??= new WeakMap : __toESMCache_esm ??= new WeakMap;
      var cached = cache.get(mod);
      if (cached)
        return cached;
    }
    target = mod != null ? __create(__getProtoOf(mod)) : {};
    const to = isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target;
    if (mod && typeof mod === "object" || typeof mod === "function") {
      for (let key of __getOwnPropNames(mod))
        if (!__hasOwnProp.call(to, key))
          __defProp(to, key, {
            get: __accessProp.bind(mod, key),
            enumerable: true
          });
    }
    if (canCache)
      cache.set(mod, to);
    return to;
  };
  var __commonJS = (cb, mod) => () => (mod || cb((mod = { exports: {} }).exports, mod), mod.exports);

  // node_modules/.pnpm/keycodes@1.0.0/node_modules/keycodes/dist/index.js
  var require_dist = __commonJS(function(exports, module) {
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    exports.default = keycodes;
    var keys = {
      ctrl: 17,
      control: 17,
      alt: 18,
      option: 18,
      shift: 16,
      windows: 91,
      command: 91,
      esc: 27,
      escape: 27,
      "`": 192,
      "-": 189,
      "=": 187,
      backspace: 8,
      tab: 9,
      "\\": 220,
      "[": 219,
      "]": 221,
      ";": 186,
      "'": 222,
      enter: 13,
      return: 13,
      ",": 188,
      ".": 190,
      "/": 191,
      space: 32,
      pause: 19,
      break: 19,
      insert: 45,
      delete: 46,
      home: 36,
      end: 35,
      pageup: 33,
      pagedown: 34,
      left: 37,
      up: 38,
      right: 39,
      down: 40,
      capslock: 20,
      numlock: 144,
      scrolllock: 145
    };
    for (f = 1;f < 20; f++) {
      keys["f" + f] = 111 + f;
    }
    var f;
    function keycodes(input) {
      if (typeof input === "string") {
        return code(input);
      }
      if (typeof input === "number") {
        return key(input);
      }
    }
    function code(input) {
      var code2 = keys[input.toLowerCase()];
      if (code2 !== undefined) {
        return code2;
      }
      if (input.length === 1) {
        return input.toUpperCase().charCodeAt(0);
      }
      return;
    }
    function key(input) {
      for (var k in keys) {
        if (keys.hasOwnProperty(k)) {
          if (keys[k] === input) {
            return k;
          }
        }
      }
      return String.fromCharCode(input).toLowerCase();
    }
    module.exports = exports["default"];
  });

  // src/lib/dom.ts
  function toList(element) {
    if (element instanceof NodeList || Array.isArray(element)) {
      return Array.from(element);
    }
    return [element];
  }
  function firstListValue(ls) {
    for (const el of ls) {
      return el;
    }
  }
  function getScrollbarSize() {
    const outer = document.createElement("div");
    outer.style.visibility = "hidden";
    outer.style.width = "100px";
    outer.style.height = "100px";
    outer.style.msOverflowStyle = "scrollbar";
    outer.style.overflow = "scroll";
    document.body.appendChild(outer);
    const widthNoScroll = outer.offsetWidth;
    const heightNoScroll = outer.offsetHeight;
    const inner = document.createElement("div");
    inner.style.width = "100%";
    inner.style.height = "100%";
    outer.appendChild(inner);
    const widthWithScroll = inner.offsetWidth;
    const heightWithScroll = inner.offsetHeight;
    outer.remove();
    return {
      width: widthNoScroll - widthWithScroll,
      height: heightNoScroll - heightWithScroll
    };
  }
  function isVisible(element) {
    if (!element || !(element instanceof HTMLElement)) {
      return false;
    }
    if (element.offsetParent === null && element.style.position !== "fixed") {
      const parent = element.parentElement;
      if (parent && parent !== document.body && parent !== document.documentElement) {
        const parentStyle = window.getComputedStyle(parent);
        if (parentStyle.display === "none" || parentStyle.visibility === "hidden" || parentStyle.opacity === "0") {
          return false;
        }
      }
    }
    const style = window.getComputedStyle(element);
    if (style.display === "none") {
      return false;
    }
    if (style.visibility === "hidden") {
      return false;
    }
    if (style.opacity === "0") {
      return false;
    }
    const rect = element.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      return false;
    }
    if (element.clientWidth === 0 && element.clientHeight === 0) {
      return false;
    }
    if (element.offsetWidth === 0 && element.offsetHeight === 0) {
      return false;
    }
    try {
      const viewportWidth = window.innerWidth || document.documentElement.clientWidth;
      const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
      const isCompletelyOutside = rect.right < -viewportWidth || rect.left > viewportWidth * 2 || rect.bottom < -viewportHeight || rect.top > viewportHeight * 2;
      if (isCompletelyOutside) {
        return false;
      }
    } catch {}
    return true;
  }
  function applyStyles(element, ...styles) {
    if (!element || !styles?.length) {
      return element;
    }
    toList(element).forEach((el) => {
      if (el.style) {
        styles.forEach((style) => {
          if (!style) {
            return;
          }
          for (const key in style) {
            if (Object.prototype.hasOwnProperty.call(style, key)) {
              el.style.setProperty(key, String(style[key]));
            }
          }
        });
      }
    });
    return element;
  }

  // src/lib/event.ts
  var lazyUnsafeWindow = (() => {
    if (typeof unsafeWindow !== "undefined") {
      return unsafeWindow;
    }
    return window;
  })();
  function debounce(wait, func) {
    let timeout;
    return function(...args) {
      clearTimeout(timeout);
      timeout = setTimeout(() => func.apply(this, args), wait);
    };
  }
  function throttle(wait, func) {
    let lastTime = 0;
    return function(...args) {
      const now = Date.now();
      if (now - lastTime >= wait) {
        lastTime = now;
        func.apply(this, args);
      }
    };
  }
  function _uf_done(event, mode) {
    event.stopPropagation();
    if (!mode) {
      event.preventDefault();
    }
  }
  function removeEventListenerAll(element, event, ...args) {
    toList(element).forEach((el) => {
      el.removeEventListener?.(event, () => {}, ...args);
      if (typeof getEventListeners === "function") {
        getEventListeners(el)?.[event]?.forEach((listener) => {
          el.removeEventListener(event, listener, ...args);
        });
      }
    });
  }

  // src/lib/disable.ts
  function _uf_disable_nocontextmenu(mode, selector) {
    const elements = selector ? document.querySelectorAll(selector) : [document.body, document.documentElement];
    elements.forEach((el) => {
      if (!el || !(el instanceof HTMLElement)) {
        return;
      }
      el.removeAttribute("ondragstart");
      el.removeAttribute("oncontextmenu");
      el.removeAttribute("onselectstart");
      el.removeAttribute("onmousedown");
      el.removeAttribute("onmouseup");
      el.removeAttribute("onsource");
      applyStyles(el, {
        "-moz-user-select": "auto",
        "-webkit-user-select": "auto",
        "-ms-user-select": "auto",
        "user-select": "auto"
      });
    });
    if (mode > 1) {
      const fn_events = ["dragstart", "contextmenu", "selectstart", "mousedown", "mouseup"];
      elements.forEach((el) => {
        if (!el || !(el instanceof HTMLElement)) {
          return;
        }
        try {
          el.oncontextmenu = null;
          el.ondragstart = null;
          el.onselectstart = null;
          el.onmousedown = null;
          el.onmouseup = null;
          el.onsource = null;
        } catch (e) {
          console.error(e);
        }
        fn_events.forEach((event) => {
          try {
            removeEventListenerAll(el, event, false);
          } catch (e) {
            console.error(e);
          }
        });
      });
      const $ = lazyUnsafeWindow.$;
      if ($ && $.fn && $.fn.jquery) {
        try {
          let arr = $("body, html");
          if (selector) {
            arr = arr.add(selector);
          }
          arr.removeAttr("ondragstart").removeAttr("oncontextmenu").removeAttr("onselectstart").removeAttr("onmousedown").removeAttr("onmouseup").removeAttr("onsource").css({
            "-moz-user-select": "auto",
            "-webkit-user-select": "auto",
            "-ms-user-select": "auto",
            "user-select": "auto"
          });
          arr.each(function() {
            try {
              this.oncontextmenu = this.ondragstart = this.onselectstart = this.onmousedown = this.onmouseup = this.onsource = null;
            } catch (e) {
              console.error(e);
            }
          });
          ["unbind", "die", "off"].forEach((fn) => {
            if ($.fn[fn]) {
              fn_events.forEach((event) => {
                try {
                  arr[fn].call(arr, event);
                } catch (e) {
                  console.error(e);
                }
              });
            }
          });
        } catch (e) {
          console.error("jQuery error in _uf_disable_nocontextmenu:", e);
        }
      }
    }
  }

  // src/dm5_sc/index.ts
  var import_keycodes2 = __toESM(require_dist(), 1);

  // src/dm5_sc/styles.ts
  var scrollSize = {
    width: null,
    height: null
  };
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

  // src/dm5_sc/features.ts
  var import_keycodes = __toESM(require_dist(), 1);
  function getImages() {
    return document.querySelectorAll("#cp_image2, #cp_image");
  }
  var imgElements = getImages();
  var divPage = null;
  function ensurePageIndicator() {
    if (!divPage) {
      divPage = applyStyles(document.createElement("div"), comic_style.page, comic_style.bg_dark, comic_style.bg_dark_border, comic_style.bg_dark_text, {
        position: "absolute"
      });
      document.body.appendChild(divPage);
    }
    return divPage;
  }
  function handleResize() {
    updateImageStyles();
  }
  var emitResize = throttle(300, handleResize);
  function _getAnchorID() {
    return `ipg${lazyUnsafeWindow.DM5_PAGE + 1}`;
  }
  function scrollToElement(element) {
    if (element) {
      const list = Array.from(element instanceof NodeList || Array.isArray(element) ? element : [element]);
      let target = null;
      for (const el of list) {
        if (isVisible(el)) {
          target = el;
          break;
        }
      }
      if (!target) {
        target = list[0];
      }
      if (target) {
        console.log("scrollToElement", target, target.getBoundingClientRect?.());
        target.scrollIntoView({ behavior: "instant", block: "start" });
      }
    }
  }
  function scrollToImage() {
    let target = document.querySelector(`#showimage, #${_getAnchorID()}`);
    if (!target) {
      target = getImages();
    }
    console.log("scrollToImage", target, window.scrollX, window.scrollY, document.querySelector(`#showimage`));
    scrollToElement(target);
  }
  function calc_scale(width, height) {
    return width / height;
  }
  function _uf_fixsize2(elem, area, force, scrollsize) {
    let ok;
    if (area === true || area === elem) {
      scrollsize = null;
      ok = true;
    } else if (area) {
      ok = area;
    } else {
      ok = window;
    }
    if (!scrollsize || ok === true || scrollsize.width === undefined && scrollsize.height === undefined || !scrollsize.width && !scrollsize.height) {
      scrollsize = null;
    } else {
      if (scrollsize === "auto") {
        scrollsize = { width: "auto", height: "auto" };
      }
      scrollsize.width = scrollsize.width || 0;
      scrollsize.height = scrollsize.height || 0;
    }
    Array.from(elem).forEach((element) => {
      if (!(element instanceof HTMLElement)) {
        return;
      }
      let container = ok === true ? element : ok instanceof HTMLElement ? ok : window;
      let w = element.naturalWidth || element.width;
      let h = element.naturalHeight || element.height;
      let w2, h2;
      if (container === window) {
        w2 = window.innerWidth;
        h2 = window.innerHeight;
      } else {
        w2 = container.offsetWidth;
        h2 = container.offsetHeight;
      }
      if (scrollsize) {
        if (container === window) {
          w2 = scrollsize.width === "auto" ? window.innerWidth : w2 - scrollsize.width;
          h2 = scrollsize.height === "auto" ? window.innerHeight : h2 - scrollsize.height;
        } else {
          w2 = scrollsize.width === "auto" ? container.clientWidth : w2 - scrollsize.width;
          h2 = scrollsize.height === "auto" ? container.clientHeight : h2 - scrollsize.height;
        }
      }
      let w3 = w;
      let h3 = h;
      if (w > w2) {
        w3 = w2;
        h3 = h * (w2 / w);
        if (h3 > h2) {
          w3 = w3 * (h2 / h3);
          h3 = h2;
        }
      } else if (force > 1) {
        let scale = calc_scale(w, h);
        w3 = w2 * scale;
        h3 = h2;
      } else if (force || h > h2) {
        w3 = w * calc_scale(h2, h);
        h3 = h2;
        if (w3 > w2) {
          w3 = w2;
          h3 = h * calc_scale(w2, w);
        }
      }
      element.style.width = `${w3}px`;
      element.style.height = `${h3}px`;
      element.dataset.naturalWidth = w;
      element.dataset.naturalHeight = h;
      element.dataset.width = w3;
      element.dataset.height = h3;
    });
    return elem;
  }
  function updateImageStyles() {
    imgElements = getImages();
    if (imgElements.length > 0) {
      applyStyles(imgElements, comic_style.photo);
      _uf_fixsize2(imgElements, window, 1, scrollSize);
      if (divPage) {
        const img = firstListValue(imgElements);
        const imgRect = img.getBoundingClientRect();
        const scrollLeft = window.scrollX || document.documentElement.scrollLeft;
        const scrollTop = window.scrollY || document.documentElement.scrollTop;
        divPage.style.top = `${scrollTop + imgRect.top + 50}px`;
        divPage.style.left = `${scrollLeft + imgRect.left - divPage.offsetWidth}px`;
      }
      minHeightView();
    }
    updatePageText();
  }
  function updatePageText() {
    if (lazyUnsafeWindow.DM5_PAGE && lazyUnsafeWindow.DM5_IMAGE_COUNT) {
      const text = `${lazyUnsafeWindow.DM5_PAGE}/${lazyUnsafeWindow.DM5_IMAGE_COUNT}`;
      if (divPage && divPage.textContent != text) {
        console.log("更新頁數顯示:", text);
        divPage.textContent = text;
      }
      const anchor_id = _getAnchorID();
      const showimage = document.querySelector("#showimage");
      if (showimage && !document.querySelector(`#showimage #${anchor_id}`)) {
        const anchor = document.createElement("a");
        anchor.id = anchor_id;
        anchor.name = anchor_id;
        showimage.insertBefore(anchor, showimage.firstChild);
      }
    }
    scrollToImage();
  }
  function handleKeydown(event) {
    const key = event.keyCode || event.which;
    let handled = false;
    console.log("handleKeydown", key, typeof lazyUnsafeWindow !== "undefined");
    if (key === import_keycodes.default("pageup") || key === import_keycodes.default("left")) {
      if (lazyUnsafeWindow.ShowPre) {
        _uf_done(event);
        lazyUnsafeWindow.ShowPre();
        handled = true;
      } else {
        const preLink = firstListValue(document.querySelectorAll("#s_pre a, a.s_pre"));
        if (preLink) {
          _uf_done(event);
          preLink.click();
          handled = true;
        }
      }
    } else if (key === import_keycodes.default("pagedown") || key === import_keycodes.default("right")) {
      const lastWin = document.querySelector("#last-win");
      const viewBtnNext = isVisible(lastWin) ? lastWin.querySelector("a.view-btn-next") : null;
      if (!viewBtnNext && lazyUnsafeWindow.ShowNext) {
        _uf_done(event);
        lazyUnsafeWindow.ShowNext();
        handled = true;
      } else {
        const nextLinks = document.querySelectorAll("#s_next a, a.s_next");
        const nextLink = viewBtnNext || firstListValue(nextLinks);
        if (!handled && nextLink) {
          _uf_done(event);
          nextLink.click();
          handled = true;
        }
      }
    }
    if (handled) {
      setTimeout(scrollToImage, 0);
      setTimeout(emitResize, 300);
    }
    return handled;
  }
  function handleImageClick(event) {
    _uf_done(event);
    const keydownEvent = new KeyboardEvent("keydown", {
      key: "PageDown",
      keyCode: import_keycodes.default("pagedown"),
      which: import_keycodes.default("pagedown"),
      bubbles: true,
      cancelable: true
    });
    document.dispatchEvent(keydownEvent);
  }
  function waitForImages() {
    return new Promise((resolve, reject) => {
      imgElements = getImages();
      if (imgElements.length > 0) {
        resolve(imgElements);
        return;
      }
      const observer = new MutationObserver((_mutations, obs) => {
        imgElements = getImages();
        if (imgElements.length > 0) {
          obs.disconnect();
          resolve(imgElements);
        }
      });
      const showimage = document.querySelector("#showimage");
      if (showimage) {
        observer.observe(showimage, {
          childList: true,
          subtree: true
        });
      } else {
        observer.observe(document.body, {
          childList: true,
          subtree: true
        });
      }
      setTimeout(() => {
        observer.disconnect();
        reject(imgElements);
      }, 5000);
    }).catch(() => {
      console.error("Failed to load images");
      return getImages();
    });
  }
  function getImageSize(img) {
    let checkSize;
    return new Promise((resolve, reject) => {
      let resolved = false;
      const my_resolve = (value) => {
        clearInterval(checkSize);
        console.log("getImageSize", "resolve", resolved, value, img);
        resolved = true;
        resolve(value);
      };
      const my_reject = (value) => {
        clearInterval(checkSize);
        console.log("getImageSize", "reject", resolved, value, img);
        resolved = true;
        reject(value);
      };
      if (img.complete && img.naturalWidth > 0) {
        return my_resolve({
          width: img.naturalWidth,
          height: img.naturalHeight,
          method: "cache"
        });
      }
      checkSize = setInterval(() => {
        if (img.naturalWidth > 0 && img.naturalHeight > 0 && !resolved) {
          my_resolve({
            width: img.naturalWidth,
            height: img.naturalHeight,
            method: "polling"
          });
        }
      }, 50);
      img.decode().then(() => {
        if (!resolved) {
          my_resolve({
            width: img.naturalWidth,
            height: img.naturalHeight,
            method: "decode"
          });
        }
      }).catch(() => {});
      img.onload = () => {
        if (!resolved) {
          my_resolve({
            width: img.naturalWidth,
            height: img.naturalHeight,
            method: "onload"
          });
        }
      };
      img.onerror = () => {
        if (!resolved) {
          my_reject(new Error("圖片載入失敗"));
        }
      };
    });
  }
  function minHeightView() {
    const showimage = document.querySelector("#showimage");
    if (showimage) {
      let minHeight = window.innerHeight;
      const img = firstListValue(imgElements = getImages());
      if (img?.height) {
        minHeight = Math.max(img.height, minHeight);
      }
      showimage.style.minHeight = `${minHeight}px`;
    }
  }
  async function dm5() {
    await waitForImages();
    _uf_disable_nocontextmenu(2, "#cp_image2, #cp_image, #cp_img, #showimage, #cp_funtb, .cp_tbimg, .view_bt, #showimage *");
    imgElements.forEach((img) => {
      const el = img;
      el.removeAttribute("oncontextmenu");
      el.removeAttribute("load");
      el.removeAttribute("click");
      el.addEventListener("load", updateImageStyles);
      el.addEventListener("click", handleImageClick);
    });
    const first = imgElements[0];
    await getImageSize(first).catch(() => {});
    updateImageStyles();
    setTimeout(emitResize, 300);
  }

  // src/dm5_sc/index.ts
  if (document.querySelector("#checkAdult")) {
    document.querySelector("#checkAdult").click();
  } else if (window.location.pathname?.match(/-end\//)) {
    document.querySelector('.end_mian .end_top .new_h4 a, .finalPage .topBar .right > a:has(img[src*="finalPage_4_w.png"])')?.click();
  } else if (window.location.pathname?.match(/comichistory|bookmarker|search|manhua-.+/)) {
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
    const txtKeywords = document.querySelector("#txtKeywords")?.value?.trim().toLowerCase();
    const fnLink = debounce(200, () => {
      let ls = document.querySelectorAll(".mh-list .mh-item, .mh-list .mh-itme-top, #sub-manga-1 li");
      ls.forEach((mh) => {
        let a01 = mh.querySelector(".zl a");
        let a02 = mh.querySelector(".chapter a");
        mh.querySelectorAll("a").forEach((a) => {
          a.target = "_blank";
        });
        if (a01 && a01?.textContent?.trim() === a02?.textContent?.trim()) {
          mh.classList.add("uf-mh-item-same");
        }
        if (txtKeywords) {
          if (mh.textContent.trim().toLowerCase().includes(txtKeywords)) {
            mh.classList.add("uf-mh-item-matched");
          }
        }
      });
    });
    requestAnimationFrame(() => {
      fnLink();
      let manhua_detail_area = document.querySelector(".banner_detail_form");
      if (manhua_detail_area) {
        for (let _a of manhua_detail_area.querySelectorAll(".info .subtitle a")) {
          let href = _a.getAttribute("href");
          if (href?.includes("htmlurlencode")) {
            href = href.replace(/(?:%3C|<)%htmlurlencode\((.+)\)%(?:>|%3E)/ig, (_m, p1) => {
              return encodeURIComponent(p1);
            });
            _a.setAttribute("href", href);
          }
          _a.target = "_blank";
        }
        let _a_read = manhua_detail_area.querySelector(".info .bottom .btn-2");
        let _a_read_href = _a_read?.getAttribute("href")?.replace(/-p(\d+)([\\\/]?)$/, (_0, _1, _2) => {
          _a_read.textContent += ` - 第 ${_1} 页`;
          return _2;
        });
        if (_a_read_href) {
          for (let _li of document.querySelectorAll(".view-comment .view-win-list li")) {
            let _a = _li.querySelector("a");
            if (_a.href?.includes(_a_read_href)) {
              _li.classList.add("uf-mh-item-last-read");
              _a.classList.add("active");
            }
          }
        }
      }
      const observer = new MutationObserver(() => {
        fnLink();
      });
      const target = document.querySelector("div.box-body");
      if (target) {
        observer.observe(target, {
          childList: true,
          subtree: true
        });
      }
    });
    window.addEventListener("keydown", (event) => {
      const key = event.keyCode || event.which;
      let _a = null;
      switch (key) {
        case import_keycodes2.default("pageup"):
        case import_keycodes2.default("left"):
          let el = document.querySelector("#search_fy a + .current");
          if (el) {
            let prevA = el.previousElementSibling;
            while (prevA && prevA.tagName !== "A") {
              prevA = prevA.previousElementSibling;
            }
            if (prevA.tagName === "A") {
              _a = prevA;
            }
          }
          if (!_a) {
            _a = null;
            for (let node of document.querySelectorAll(".page-pagination a")) {
              if (node.classList.contains("active")) {
                break;
              }
              _a = node;
            }
          }
          if (_a) {
            _uf_done(event);
            _a.click();
          }
          break;
        case import_keycodes2.default("pagedown"):
        case import_keycodes2.default("right"):
          _a = document.querySelector("#search_fy .current + a, .page-pagination li:has(a.active) + li a");
          if (_a) {
            _uf_done(event);
            _a.click();
          }
          break;
      }
    });
  } else if (!document.querySelector("body.vPage") && !document.querySelector("#showimage")) {} else {
    ensurePageIndicator();
    document.head.insertAdjacentHTML("beforeend", `
		<style>
			.rightToolBar { opacity: 0.1; }
			.rightToolBar:hover { opacity: 1; }
		</style>
	`);
    window.addEventListener("resize", emitResize);
    window.addEventListener("load", () => void dm5());
    window.addEventListener("domcontentloaded", emitResize);
    window.addEventListener("keydown", (event) => {
      handleKeydown(event);
    });
    const showimageObserver = new MutationObserver((mutations) => {
      let hasImageChanges = false;
      for (const mutation of mutations) {
        if (mutation.type === "childList") {
          for (const node of mutation.addedNodes) {
            if (node.nodeType === Node.ELEMENT_NODE) {
              if (node.id === "cp_image" || node.tagName === "IMG" || node.querySelector?.("#cp_image")) {
                hasImageChanges = true;
                break;
              }
            }
          }
        }
        if (hasImageChanges) {
          break;
        }
      }
      if (hasImageChanges) {
        dm5();
        setTimeout(emitResize, 300);
      }
    });
    const showimage = document.querySelector("#showimage");
    if (showimage) {
      showimageObserver.observe(showimage, {
        childList: true,
        subtree: true
      });
    }
    applyStyles(document.body, comic_style.body, comic_style.bg_dark);
    requestAnimationFrame(() => {
      applyStyles(document.body, comic_style.body, comic_style.bg_dark);
      scrollSize.width = getScrollbarSize().width;
      console.log("scrollbar size:", scrollSize);
      minHeightView();
      _uf_disable_nocontextmenu(2, "#cp_image2, #cp_image, #cp_img, #showimage, #cp_funtb, .cp_tbimg, .view_bt, #showimage *");
      dm5();
      updateImageStyles();
      setTimeout(emitResize, 300);
    });
  }
})();
