// ==UserScript==
// @name        wnacg 漫畫閱讀增強
// @namespace   bluelovers
// @version     2026-08-30
// @author      bluelovers
// @description wnacg 漫畫站增強：深色背景、圖片自動縮放、頁數指示器、鍵盤導覽與去廣告。
// @homepage    https://github.com/bluelovers/gm-user-scripts
// @icon        https://www.google.com/s2/favicons?sz=64&domain=wnacg.com
// @updateURL   https://raw.githubusercontent.com/bluelovers/gm-user-scripts/v2-202608/dist/wnacg_sc.user.js
// @downloadURL https://raw.githubusercontent.com/bluelovers/gm-user-scripts/v2-202608/dist/wnacg_sc.user.js
// @include     http*://*.wnacg.com/*
// @include     http*://*.wnacg.org/*
// @include     http*://wnacg.com/*
// @include     http*://wnacg.org/*
// @exclude     
// @grant       unsafeWindow
// ==/UserScript==
(() => {
  // src/lib/dom/dom.ts
  function toList(element) {
    if (typeof NodeList < "u" && element instanceof NodeList || Array.isArray(element))
      return Array.from(element);
    return [element];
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
  function GM_addStyle(css) {
    let style = document.createElement("style");
    style.textContent = css, (document.head || document.documentElement).appendChild(style);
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

  // src/wnacg_sc/features/search-box.ts
  function mainIndexSearchBox() {
    let filter = document.querySelector(".cc.filter");
    if (!filter || filter.children.length)
      return;
    let search = document.createElement("div");
    search.className = "search";
    let form = document.createElement("form");
    form.id = "album_search q-form", form.action = "/search/", form.method = "get";
    let inputAppend = document.createElement("div");
    inputAppend.id = "q-input", inputAppend.className = "input-append";
    let query = document.createElement("input");
    query.type = "text", query.name = "q", query.className = "search-query tips ui-autocomplete-input", query.title = "搜索漫畫", query.placeholder = "搜索漫畫", query.autocomplete = "off", inputAppend.appendChild(query);
    let filterAll = document.createElement("input");
    filterAll.type = "radio", filterAll.name = "f", filterAll.value = "_all", filterAll.checked = !0, filterAll.style.display = "none", inputAppend.appendChild(filterAll);
    let sortBy = document.createElement("input");
    sortBy.name = "s", sortBy.value = "create_time_DESC", sortBy.style.display = "none", inputAppend.appendChild(sortBy);
    let syn = document.createElement("input");
    syn.name = "syn", syn.value = "yes", syn.style.display = "none", inputAppend.appendChild(syn);
    let button = document.createElement("button");
    button.setAttribute("type", ""), button.setAttribute("name", ""), inputAppend.appendChild(button), form.appendChild(inputAppend), search.appendChild(form), filter.appendChild(search);
  }

  // src/wnacg_sc/features/features.ts
  function adblock() {
    try {
      lazyUnsafeWindow.open = function(url, ...argv) {
        if (console.log("window.open", url, ...argv), url && url.toString().match(/wnacg/))
          return window.open(url, ...argv);
      };
    } catch (e) {
      console.error(e);
    }
    _uf_disable_nocontextmenu(2, ".gallary_wrap a, body, #bodywrap, a, img, input"), document.querySelectorAll("iframe").forEach((el) => el.remove());
    try {
      lazyUnsafeWindow.Advisor = null, lazyUnsafeWindow.adsbyjuicy = null;
    } catch {}
  }
  function lzyLoad() {
    document.querySelectorAll(".pic_box img[data-original], .uwthumb img[data-original]").forEach((img) => {
      let el = img, old = el.getAttribute("src") || "", src = el.getAttribute("data-original") || "";
      if (old.indexOf("loading.jpg") !== -1 && src.length)
        el.src = src;
    });
  }
  function mainPhotoBody() {
    let photoBody = document.querySelector("#photo_body, .photo_body, #imgarea"), img = document.querySelector("#photo_body .photo");
    if (applyStyles(document.body, comic_style.bg_dark, comic_style.bg_dark_text), applyStyles(photoBody, comic_style.body), GM_addStyle(`a { color: ${comic_style.bg_dark_text.color}; }`), img)
      applyStyles(img, comic_style.photo), img.addEventListener("load", () => {
        window.dispatchEvent(new Event("resize"));
      });
    let divPage = document.createElement("div");
    applyStyles(divPage, comic_style.page, comic_style.bg_dark, comic_style.bg_dark_border, comic_style.bg_dark_text), document.body.appendChild(divPage);
    let tuzaoblock = document.querySelector("#tuzaoblock");
    if (tuzaoblock)
      tuzaoblock.style.display = "none";
    scrollToElement(img);
    function updatePage() {
      if (img)
        applyStyles(img, comic_style.photo), _uf_fixsize2(img, window, 1);
      let label = (document.querySelector(".newpagelabel")?.textContent || "").replace(/[\n\s]/ig, "");
      if (divPage.textContent = label, img) {
        let rect = img.getBoundingClientRect();
        divPage.style.top = `${window.scrollY + rect.top + 50}px`, divPage.style.left = `${window.scrollX + rect.left - divPage.offsetWidth}px`;
      }
      scrollToElement(img);
    }
    window.addEventListener("resize", updatePage), window.addEventListener("keydown", (event) => {
      let key = event.keyCode || event.which;
      if (key === 33 /* PageUp */ || key === 37 /* Left */) {
        let a = document.querySelectorAll(".newpage a.btntuzao")[0];
        if (_uf_done(event), a)
          a.click();
      } else if (key === 34 /* PageDown */ || key === 39 /* Right */) {
        let btns = document.querySelectorAll(".newpage a.btntuzao"), a = btns[btns.length - 1];
        if (_uf_done(event), a)
          a.click();
      }
    }), setTimeout(updatePage, 500);
  }
  function mainImgList() {
    let imgArea = document.querySelector("#img_list");
    if (!imgArea)
      return;
    let imgSelector = "#img_list img";
    function getImgs() {
      return Array.from(document.querySelectorAll(imgSelector));
    }
    let m = window.location.search.match(/page=(\d+)/);
    if (m) {
      let page = parseInt(m[1], 10);
      window.addEventListener("load", debounce(1000, () => {
        let target = getImgs()[page - 1];
        scrollToElement(target?.parentElement || target);
      }));
    }
    GM_addStyle([
      "#img_list img { vertical-align: middle; display: inline-block; }",
      "#img_list > div { padding: 0 !important; overflow: hidden; }",
      "#img_list > div:before { content: ''; display: inline-block; vertical-align: middle; height: 100%; }"
    ].join(`
`)), applyStyles(document.body, comic_style.body, comic_style.bg_dark);
    let divPage = document.createElement("div");
    applyStyles(divPage, comic_style.page, comic_style.bg_dark, comic_style.bg_dark_border, comic_style.bg_dark_text, {
      top: "50px",
      position: "fixed"
    }), document.body.appendChild(divPage);
    function resizeImg(el) {
      _uf_fixsize2(el, window, 1), applyStyles(el, comic_style.photo);
    }
    divPage.addEventListener("click", (event) => {
      window.open(window.location.href.replace(/photos-slide-aid/, "photos-index-aid"), "_blank"), _uf_done(event);
    });
    function updateDivPageTo(target) {
      divPage.textContent = `${parseInt(target.dataset.index || "0") + 1}/${getImgs().length}`, divPage.style.left = `${window.scrollX + target.getBoundingClientRect().left - divPage.offsetWidth}px`;
    }
    function setupImages() {
      getImgs().forEach((im, i) => {
        if (im.dataset.bound)
          return;
        im.dataset.bound = "1", im.dataset.index = String(i), im.setAttribute("name", "img" + i), im.addEventListener("load", () => {
          if (im.parentElement)
            im.parentElement.style.height = `${window.innerHeight}px`;
          resizeImg(im);
        });
      }), updateDivPage();
    }
    function updateDivPage() {
      let imgs = getImgs(), onScreen = imgs.filter(isVisible), target = onScreen[onScreen.length - 1] || imgs[0];
      if (!target)
        return;
      divPage.textContent = `${parseInt(target.dataset.index || "0") + 1}/${imgs.length}`, divPage.style.left = `${window.scrollX + target.getBoundingClientRect().left - divPage.offsetWidth}px`;
    }
    new MutationObserver(() => {
      setupImages();
    }).observe(imgArea, {
      childList: !0,
      subtree: !0
    }), window.addEventListener("load", () => {
      setupImages(), window.dispatchEvent(new Event("resize"));
    }), window.addEventListener("resize", () => {
      getImgs().forEach((im) => {
        if (im.parentElement)
          im.parentElement.style.height = `${window.innerHeight}px`;
        resizeImg(im);
      });
    }), window.addEventListener("resize", debounce(100, () => {
      let imgs = getImgs(), onScreen = imgs.filter(isVisible), target = onScreen[onScreen.length - 1] || imgs[0];
      updateDivPage(), scrollToElement(target?.parentElement || target);
    })), window.addEventListener("scroll", debounce(1000, () => {
      window.dispatchEvent(new Event("resize"));
    })), window.addEventListener("keydown", (event) => {
      let imgs = getImgs(), i = imgs.findIndex((im) => isVisible(im));
      if (i < 0)
        i = 0;
      let key = event.keyCode || event.which;
      if (key === 33 /* PageUp */ || key === 37 /* Left */) {
        if (i > 0)
          i--;
        let a = imgs[i];
        if (_uf_done(event), a)
          updateDivPageTo(a), scrollToElement(a.parentElement || a);
      } else if (key === 34 /* PageDown */ || key === 39 /* Right */) {
        if (i < imgs.length - 1)
          i++;
        let a = imgs[i];
        if (_uf_done(event), a)
          updateDivPageTo(a), scrollToElement(a.parentElement || a);
      }
    }), window.dispatchEvent(new Event("resize"));
  }
  function mainViewportContent() {
    applyStyles(document.body, comic_style.bg_dark, comic_style.bg_dark_text);
    let divPage = document.createElement("div");
    applyStyles(divPage, comic_style.page, comic_style.bg_dark, comic_style.bg_dark_border, comic_style.bg_dark_text), document.body.appendChild(divPage);
    function updatePosition(img) {
      let rect = img.getBoundingClientRect(), { left: visX, top: visY, width: visW, height: visH } = rect;
      if (img.naturalWidth && img.naturalHeight) {
        if (window.getComputedStyle(img).objectFit === "contain") {
          let imgAR = img.naturalWidth / img.naturalHeight, boxAR = rect.width / rect.height;
          if (imgAR > boxAR)
            visH = rect.width / imgAR, visY = rect.top + (rect.height - visH) / 2;
          else
            visW = rect.height * imgAR, visX = rect.left + (rect.width - visW) / 2;
        }
      }
      divPage.style.top = `${window.scrollY + visY + 50}px`, divPage.style.left = `${window.scrollX + visX - divPage.offsetWidth}px`;
    }
    function updateText() {
      let text = document.querySelector("#page-counter")?.textContent?.trim() || "";
      if (text)
        divPage.textContent = text;
    }
    let throttledUpdateText = throttle(300, updateText);
    function updatePage(img) {
      updateText(), updatePosition(img), scrollToElement(img);
    }
    let rafId = 0;
    function scheduleUpdatePosition(img) {
      cancelAnimationFrame(rafId), rafId = requestAnimationFrame(() => updatePosition(img));
    }
    function initImg(img) {
      img.addEventListener("load", () => {
        Promise.resolve(img.decode()).then(() => scheduleUpdatePosition(img)).catch(() => scheduleUpdatePosition(img));
      }), updatePage(img);
      let counter = document.querySelector("#page-counter");
      if (counter) {
        let lastText = counter.textContent?.trim() || "";
        new MutationObserver(() => {
          let newText = counter.textContent?.trim() || "";
          if (newText && newText !== lastText)
            lastText = newText, throttledUpdateText();
        }).observe(counter, {
          childList: !0,
          subtree: !0,
          characterData: !0
        });
      }
    }
    function findImg() {
      return document.querySelector("#viewport #content img");
    }
    let img = findImg();
    if (img)
      initImg(img);
    else {
      let observer = new MutationObserver(() => {
        let img = findImg();
        if (img)
          observer.disconnect(), initImg(img);
      }), content = document.querySelector("#viewport #content");
      if (content)
        observer.observe(content, {
          childList: !0,
          subtree: !0
        });
    }
    window.addEventListener("keydown", (event) => {
      let key = event.keyCode || event.which, reader = lazyUnsafeWindow.reader;
      if (key === 33 /* PageUp */ || key === 37 /* Left */) {
        if (_uf_done(event), reader?.clickLeft)
          reader.clickLeft(), throttledUpdateText();
      } else if (key === 34 /* PageDown */ || key === 39 /* Right */) {
        if (_uf_done(event), reader?.clickRight)
          reader.clickRight(), throttledUpdateText();
      }
    });
  }
  function mainIndex() {
    let stopClick = (event) => {
      event.stopImmediatePropagation();
    };
    window.addEventListener("click", stopClick), mainIndexSearchBox();
    let path = window.location.pathname;
    if (path.match(/photos-index(?:-page-\d+)?-aid-(\d+)/)) {
      let firstItem = document.querySelector(".gallary_wrap .gallary_item");
      if (firstItem) {
        let nameEl = firstItem.querySelector(".info .title .name"), num = nameEl ? parseInt(nameEl.textContent || "", 10) : NaN;
        firstItem.querySelectorAll("a").forEach((a) => {
          a.href = path.replace(/photos-index(?:-page-\d+)?-aid-/, "photos-slide-aid-").concat(isNaN(num) ? "" : "?page=" + num);
        });
      }
    }
    if (path.match(/albums|/))
      lzyLoad();
    scrollToElement(document.querySelector(".gallary_wrap")), window.addEventListener("load", debounce(500, () => {
      adblock(), lzyLoad();
    })), window.addEventListener("keydown", (event) => {
      let key = event.keyCode || event.which;
      if (key === 33 /* PageUp */ || key === 37 /* Left */) {
        let a = document.querySelector(".paginator .prev a");
        if (a)
          _uf_done(event), a.click();
      } else if (key === 34 /* PageDown */ || key === 39 /* Right */) {
        let a = document.querySelector(".paginator .next a");
        if (a)
          _uf_done(event), a.click();
      }
    }), window.dispatchEvent(new Event("load"));
  }
  function initReaderSettings() {
    initCookie("wnacg_reader_settings", {
      mode: "single",
      vWidthIdx: 1,
      direction: "ltr",
      theme: "dark",
      anim: "slide",
      savedVerticalSpeed: 180,
      savedPageSpeed: 10
    });
  }

  // src/wnacg_sc/index.ts
  function main() {
    if (initReaderSettings(), document.querySelectorAll(".gallary_item a").forEach((a) => {
      a.target = "_blank";
    }), adblock(), document.querySelector("#photo_body"))
      mainPhotoBody();
    else if (document.querySelector("#img_list"))
      mainImgList();
    else if (document.querySelector("#viewport #content"))
      mainViewportContent();
    else
      mainIndex();
  }
  main();
})();
