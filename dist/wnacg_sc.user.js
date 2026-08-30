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
  function toList(element) {
    if (element instanceof NodeList || Array.isArray(element)) {
      return Array.from(element);
    }
    return [element];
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
  function GM_addStyle(css) {
    const style = document.createElement("style");
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
  }
  function scrollToElement(element) {
    if (!element) {
      return;
    }
    const list = toList(element);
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
      target.scrollIntoView({ behavior: "instant", block: "start" });
    }
  }
  function calc_scale(width, height) {
    return width / height;
  }
  function _uf_fixsize2(elem, area, force, scrollsize) {
    let ok;
    force = force || 0;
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
    toList(elem).forEach((element) => {
      if (!(element instanceof HTMLElement)) {
        return;
      }
      const img = element;
      let container = ok === true ? element : ok instanceof HTMLElement ? ok : window;
      let w = img.naturalWidth || img.width;
      let h = img.naturalHeight || img.height;
      let w2, h2;
      if (container === window) {
        w2 = window.innerWidth;
        h2 = window.innerHeight;
      } else {
        const c = container;
        w2 = c.offsetWidth;
        h2 = c.offsetHeight;
      }
      if (scrollsize) {
        if (container === window) {
          w2 = scrollsize.width === "auto" ? window.innerWidth : w2 - scrollsize.width;
          h2 = scrollsize.height === "auto" ? window.innerHeight : h2 - scrollsize.height;
        } else {
          const c = container;
          w2 = scrollsize.width === "auto" ? c.clientWidth : w2 - scrollsize.width;
          h2 = scrollsize.height === "auto" ? c.clientHeight : h2 - scrollsize.height;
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
      element.dataset.naturalWidth = String(w);
      element.dataset.naturalHeight = String(h);
      element.dataset.width = String(w3);
      element.dataset.height = String(h3);
    });
    return elem;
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

  // src/lib/comic-style.ts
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

  // src/wnacg_sc/features.ts
  function adblock() {
    try {
      lazyUnsafeWindow.open = function(url, ...argv) {
        console.log("window.open", url, ...argv);
        if (url && url.toString().match(/wnacg/)) {
          return window.open(url, ...argv);
        }
      };
    } catch (e) {
      console.error(e);
    }
    _uf_disable_nocontextmenu(2, ".gallary_wrap a, body, #bodywrap, a, img, input");
    document.querySelectorAll("iframe").forEach((el) => el.remove());
    try {
      lazyUnsafeWindow.Advisor = null;
      lazyUnsafeWindow.adsbyjuicy = null;
    } catch {}
  }
  function lzyLoad() {
    const imgs = document.querySelectorAll(".pic_box img[data-original], .uwthumb img[data-original]");
    imgs.forEach((img) => {
      const el = img;
      const old = el.getAttribute("src") || "";
      const src = el.getAttribute("data-original") || "";
      if (old.indexOf("loading.jpg") !== -1 && src.length) {
        el.src = src;
      }
    });
  }
  function mainPhotoBody() {
    const photoBody = document.querySelector("#photo_body, .photo_body, #imgarea");
    const img = document.querySelector("#photo_body .photo");
    applyStyles(document.body, comic_style.bg_dark, comic_style.bg_dark_text);
    applyStyles(photoBody, comic_style.body);
    GM_addStyle(`a { color: ${comic_style.bg_dark_text.color}; }`);
    if (img) {
      applyStyles(img, comic_style.photo);
      img.addEventListener("load", () => {
        window.dispatchEvent(new Event("resize"));
      });
    }
    const divPage = document.createElement("div");
    applyStyles(divPage, comic_style.page, comic_style.bg_dark, comic_style.bg_dark_border, comic_style.bg_dark_text);
    document.body.appendChild(divPage);
    const tuzaoblock = document.querySelector("#tuzaoblock");
    if (tuzaoblock) {
      tuzaoblock.style.display = "none";
    }
    scrollToElement(img);
    function updatePage() {
      if (img) {
        applyStyles(img, comic_style.photo);
        _uf_fixsize2(img, window, 1);
      }
      const label = (document.querySelector(".newpagelabel")?.textContent || "").replace(/[\n\s]/ig, "");
      divPage.textContent = label;
      if (img) {
        const rect = img.getBoundingClientRect();
        divPage.style.top = `${window.scrollY + rect.top + 50}px`;
        divPage.style.left = `${window.scrollX + rect.left - divPage.offsetWidth}px`;
      }
      scrollToElement(img);
    }
    window.addEventListener("resize", updatePage);
    window.addEventListener("keydown", (event) => {
      const key = event.keyCode || event.which;
      if (key === 33 /* PageUp */ || key === 37 /* Left */) {
        const btns = document.querySelectorAll(".newpage a.btntuzao");
        const a = btns[0];
        _uf_done(event);
        if (a) {
          a.click();
        }
      } else if (key === 34 /* PageDown */ || key === 39 /* Right */) {
        const btns = document.querySelectorAll(".newpage a.btntuzao");
        const a = btns[btns.length - 1];
        _uf_done(event);
        if (a) {
          a.click();
        }
      }
    });
    setTimeout(updatePage, 500);
  }
  function mainImgList() {
    const imgArea = document.querySelector("#img_list");
    if (!imgArea) {
      return;
    }
    const imgSelector = "#img_list img";
    function getImgs() {
      return Array.from(document.querySelectorAll(imgSelector));
    }
    const m = window.location.search.match(/page=(\d+)/);
    if (m) {
      const page = parseInt(m[1], 10);
      window.addEventListener("load", debounce(1000, () => {
        const imgs = getImgs();
        const target = imgs[page - 1];
        scrollToElement(target?.parentElement || target);
      }));
    }
    GM_addStyle([
      "#img_list img { vertical-align: middle; display: inline-block; }",
      "#img_list > div { padding: 0 !important; overflow: hidden; }",
      `#img_list > div:before { content: ''; display: inline-block; vertical-align: middle; height: 100%; }`
    ].join(`
`));
    applyStyles(document.body, comic_style.body, comic_style.bg_dark);
    const divPage = document.createElement("div");
    applyStyles(divPage, comic_style.page, comic_style.bg_dark, comic_style.bg_dark_border, comic_style.bg_dark_text, {
      top: "50px",
      position: "fixed"
    });
    document.body.appendChild(divPage);
    function resizeImg(el) {
      _uf_fixsize2(el, window, 1);
      applyStyles(el, comic_style.photo);
    }
    divPage.addEventListener("click", (event) => {
      window.open(window.location.href.replace(/photos-slide-aid/, "photos-index-aid"), "_blank");
      _uf_done(event);
    });
    function updateDivPageTo(target) {
      divPage.textContent = `${parseInt(target.dataset.index || "0") + 1}/${getImgs().length}`;
      divPage.style.left = `${window.scrollX + target.getBoundingClientRect().left - divPage.offsetWidth}px`;
    }
    function setupImages() {
      const imgs = getImgs();
      imgs.forEach((im, i) => {
        if (im.dataset.bound) {
          return;
        }
        im.dataset.bound = "1";
        im.dataset.index = String(i);
        im.setAttribute("name", "img" + i);
        im.addEventListener("load", () => {
          if (im.parentElement) {
            im.parentElement.style.height = `${window.innerHeight}px`;
          }
          resizeImg(im);
        });
      });
      updateDivPage();
    }
    function updateDivPage() {
      const imgs = getImgs();
      const onScreen = imgs.filter(isVisible);
      const target = onScreen[onScreen.length - 1] || imgs[0];
      if (!target) {
        return;
      }
      divPage.textContent = `${parseInt(target.dataset.index || "0") + 1}/${imgs.length}`;
      divPage.style.left = `${window.scrollX + target.getBoundingClientRect().left - divPage.offsetWidth}px`;
    }
    const observer = new MutationObserver(() => {
      setupImages();
    });
    observer.observe(imgArea, {
      childList: true,
      subtree: true
    });
    window.addEventListener("load", () => {
      setupImages();
      window.dispatchEvent(new Event("resize"));
    });
    window.addEventListener("resize", () => {
      const imgs = getImgs();
      imgs.forEach((im) => {
        if (im.parentElement) {
          im.parentElement.style.height = `${window.innerHeight}px`;
        }
        resizeImg(im);
      });
    });
    window.addEventListener("resize", debounce(100, () => {
      const imgs = getImgs();
      const onScreen = imgs.filter(isVisible);
      const target = onScreen[onScreen.length - 1] || imgs[0];
      updateDivPage();
      scrollToElement(target?.parentElement || target);
    }));
    window.addEventListener("scroll", debounce(1000, () => {
      window.dispatchEvent(new Event("resize"));
    }));
    window.addEventListener("keydown", (event) => {
      const imgs = getImgs();
      let i = imgs.findIndex((im) => isVisible(im));
      if (i < 0) {
        i = 0;
      }
      const key = event.keyCode || event.which;
      if (key === 33 /* PageUp */ || key === 37 /* Left */) {
        if (i > 0) {
          i--;
        }
        const a = imgs[i];
        _uf_done(event);
        if (a) {
          updateDivPageTo(a);
          scrollToElement(a.parentElement || a);
        }
      } else if (key === 34 /* PageDown */ || key === 39 /* Right */) {
        if (i < imgs.length - 1) {
          i++;
        }
        const a = imgs[i];
        _uf_done(event);
        if (a) {
          updateDivPageTo(a);
          scrollToElement(a.parentElement || a);
        }
      }
    });
    window.dispatchEvent(new Event("resize"));
  }
  function mainViewportContent() {
    applyStyles(document.body, comic_style.bg_dark, comic_style.bg_dark_text);
    const divPage = document.createElement("div");
    applyStyles(divPage, comic_style.page, comic_style.bg_dark, comic_style.bg_dark_border, comic_style.bg_dark_text);
    document.body.appendChild(divPage);
    function updatePosition(img2) {
      const rect = img2.getBoundingClientRect();
      let visX = rect.left;
      let visY = rect.top;
      let visW = rect.width;
      let visH = rect.height;
      if (img2.naturalWidth && img2.naturalHeight) {
        const style = window.getComputedStyle(img2);
        if (style.objectFit === "contain") {
          const imgAR = img2.naturalWidth / img2.naturalHeight;
          const boxAR = rect.width / rect.height;
          if (imgAR > boxAR) {
            visH = rect.width / imgAR;
            visY = rect.top + (rect.height - visH) / 2;
          } else {
            visW = rect.height * imgAR;
            visX = rect.left + (rect.width - visW) / 2;
          }
        }
      }
      divPage.style.top = `${window.scrollY + visY + 50}px`;
      divPage.style.left = `${window.scrollX + visX - divPage.offsetWidth}px`;
    }
    function updateText() {
      const counter = document.querySelector("#page-counter");
      const text = counter?.textContent?.trim() || "";
      if (text) {
        divPage.textContent = text;
      }
    }
    const throttledUpdateText = throttle(300, updateText);
    function updatePage(img2) {
      updateText();
      updatePosition(img2);
      scrollToElement(img2);
    }
    let rafId = 0;
    function scheduleUpdatePosition(img2) {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => updatePosition(img2));
    }
    function initImg(img2) {
      img2.addEventListener("load", () => {
        Promise.resolve(img2.decode()).then(() => scheduleUpdatePosition(img2)).catch(() => scheduleUpdatePosition(img2));
      });
      updatePage(img2);
      const counter = document.querySelector("#page-counter");
      if (counter) {
        let lastText = counter.textContent?.trim() || "";
        new MutationObserver(() => {
          const newText = counter.textContent?.trim() || "";
          if (newText && newText !== lastText) {
            lastText = newText;
            throttledUpdateText();
          }
        }).observe(counter, {
          childList: true,
          subtree: true,
          characterData: true
        });
      }
    }
    function findImg() {
      return document.querySelector("#viewport #content img");
    }
    const img = findImg();
    if (img) {
      initImg(img);
    } else {
      const observer = new MutationObserver(() => {
        const img2 = findImg();
        if (img2) {
          observer.disconnect();
          initImg(img2);
        }
      });
      const content = document.querySelector("#viewport #content");
      if (content) {
        observer.observe(content, {
          childList: true,
          subtree: true
        });
      }
    }
    window.addEventListener("keydown", (event) => {
      const key = event.keyCode || event.which;
      const reader = lazyUnsafeWindow.reader;
      if (key === 33 /* PageUp */ || key === 37 /* Left */) {
        _uf_done(event);
        if (reader?.clickLeft) {
          reader.clickLeft();
          throttledUpdateText();
        }
      } else if (key === 34 /* PageDown */ || key === 39 /* Right */) {
        _uf_done(event);
        if (reader?.clickRight) {
          reader.clickRight();
          throttledUpdateText();
        }
      }
    });
  }
  function mainIndex() {
    const stopClick = (event) => {
      event.stopImmediatePropagation();
    };
    window.addEventListener("click", stopClick);
    const path = window.location.pathname;
    if (path.match(/photos-index(?:-page-\d+)?-aid-(\d+)/)) {
      const firstItem = document.querySelector(".gallary_wrap .gallary_item");
      if (firstItem) {
        const nameEl = firstItem.querySelector(".info .title .name");
        const num = nameEl ? parseInt(nameEl.textContent || "", 10) : NaN;
        firstItem.querySelectorAll("a").forEach((a) => {
          a.href = path.replace(/photos-index(?:-page-\d+)?-aid-/, "photos-slide-aid-").concat(isNaN(num) ? "" : "?page=" + num);
        });
      }
    }
    if (path.match(/albums|/)) {
      lzyLoad();
    }
    scrollToElement(document.querySelector(".gallary_wrap"));
    window.addEventListener("load", debounce(500, () => {
      adblock();
      lzyLoad();
    }));
    window.addEventListener("keydown", (event) => {
      const key = event.keyCode || event.which;
      if (key === 33 /* PageUp */ || key === 37 /* Left */) {
        const a = document.querySelector(".paginator .prev a");
        if (a) {
          _uf_done(event);
          a.click();
        }
      } else if (key === 34 /* PageDown */ || key === 39 /* Right */) {
        const a = document.querySelector(".paginator .next a");
        if (a) {
          _uf_done(event);
          a.click();
        }
      }
    });
    window.dispatchEvent(new Event("load"));
  }
  function initReaderSettings() {
    if (!document.cookie.includes("wnacg_reader_settings=")) {
      document.cookie = `wnacg_reader_settings=${encodeURIComponent('{"mode":"single","vWidthIdx":1,"direction":"ltr","theme":"dark","anim":"slide","savedVerticalSpeed":180,"savedPageSpeed":10}')}; path=/; max-age=31536000`;
    }
  }
  function main() {
    initReaderSettings();
    document.querySelectorAll(".gallary_item a").forEach((a) => {
      a.target = "_blank";
    });
    adblock();
    if (document.querySelector("#photo_body")) {
      mainPhotoBody();
    } else if (document.querySelector("#img_list")) {
      mainImgList();
    } else if (document.querySelector("#viewport #content")) {
      mainViewportContent();
    } else {
      mainIndex();
    }
  }

  // src/wnacg_sc/index.ts
  main();
})();
