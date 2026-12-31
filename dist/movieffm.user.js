// ==UserScript==
// @name        movieffm 動漫已完成標記
// @namespace   bluelovers
// @version     2026-09-07
// @author      bluelovers
// @description movieffm 動漫列表頁：為已完結（全XX集／已完結）的項目加上醒目邊框。
// @homepage    https://github.com/bluelovers/gm-user-scripts
// @icon        https://www.google.com/s2/favicons?sz=64&domain=mvffm.net
// @updateURL   https://raw.githubusercontent.com/bluelovers/gm-user-scripts/v2-202608/dist/movieffm.user.js
// @downloadURL https://raw.githubusercontent.com/bluelovers/gm-user-scripts/v2-202608/dist/movieffm.user.js
// @match       https://www.movieffm.net/*
// @match       https://www.mvffm.net/*
// @match       https://mvffm.com/
// ==/UserScript==
(() => {
  // src/lib/dom/dom.ts
  function GM_addStyle(css) {
    let style = document.createElement("style");
    style.textContent = css, (document.head || document.documentElement).appendChild(style);
  }

  // src/lib/env/window.ts
  var lazyUnsafeWindow = (() => {
    try {
      if (typeof unsafeWindow < "u")
        return unsafeWindow;
    } catch {}
    return window;
  })();

  // src/movieffm/features/ad-blocker.ts
  function adBlocker() {
    try {
      lazyUnsafeWindow.hexcb = () => {}, lazyUnsafeWindow.cl__abcngfg__d = null;
    } catch (error) {
      console.error("adBlocker error:", error);
    }
  }

  // src/movieffm/features/list-item-info.ts
  var LIST_ITEMS_SELECTOR = ".module .content .items", LIST_ITEM_SELECTOR = ".module .content .items .item";
  var YEAR_PATTERN = /^\d{4}$/, DATE_PATTERN = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/, COMPLETED_PREFIXES = ["全", "已完結"];
  function firstText(item, selector) {
    return item.querySelector(selector)?.textContent?.trim() || void 0;
  }
  function isCompletedEpisodeInfo(episodeInfo) {
    let text = episodeInfo ?? "";
    return COMPLETED_PREFIXES.some((prefix) => text.startsWith(prefix));
  }
  function isCompletedItem(item) {
    return isCompletedEpisodeInfo(firstText(item, ".upinfo"));
  }
  function detectYear(item, metadata, dateMatch) {
    for (let text of metadata)
      if (YEAR_PATTERN.test(text))
        return Number(text);
    let badge = firstText(item, ".update.upyear");
    if (badge && YEAR_PATTERN.test(badge))
      return Number(badge);
    return dateMatch ? Number(dateMatch[1]) : void 0;
  }
  function dateToNumber(date) {
    let match = date?.match(DATE_PATTERN);
    return match ? Number(match[1]) * 1e4 + Number(match[2]) * 100 + Number(match[3]) : void 0;
  }
  function detectItemInfo(item) {
    let titleLink = item.querySelector(".data h3 a"), dateMatch = item.querySelector(".data span")?.textContent?.trim().match(DATE_PATTERN), metadata = Array.from(item.querySelectorAll(".metadata span")).map((span) => span.textContent?.trim() ?? "").filter((text) => text !== ""), genres = Array.from(item.querySelectorAll(".genres .mta a")).map((anchor) => anchor.textContent?.trim() ?? "").filter((text) => text !== ""), parsedRating = Number.parseFloat(firstText(item, ".rating") ?? ""), rating = Number.isNaN(parsedRating) ? void 0 : parsedRating, synopsis = item.querySelector(".texto")?.textContent?.replace(/\s+/g, " ").trim();
    return {
      name: titleLink?.textContent?.trim() || void 0,
      url: titleLink?.href,
      year: detectYear(item, metadata, dateMatch),
      date: dateMatch?.[0],
      episodeInfo: firstText(item, ".upinfo"),
      completed: isCompletedEpisodeInfo(firstText(item, ".upinfo")),
      seasonInfo: firstText(item, ".update:not(.upyear)"),
      quality: firstText(item, ".mepo .quality"),
      rating,
      metadata,
      genres,
      synopsis: synopsis || void 0
    };
  }

  // src/movieffm/features/features.ts
  var HIGHLIGHT_CSS = `
	.item--completed {
		border: 2px solid #e74c3c !important;
		box-shadow: 0 0 8px rgba(231, 76, 60, 0.45) !important;
	}
	.module .content .items .item {
		/*
		 * DOM 元素注入 item--completed 樣式後，
		 * 會產生不明原因的排版破壞，
		 * 導致無法維持既有的每列 6 項目，
		 * 所以改用 display: inline-block; 維持行內排版流。
		 */
		display: inline-block;
		float: unset;
		border-radius: 7px;
	}
`;
  function highlightCompletedItems() {
    document.querySelectorAll(LIST_ITEM_SELECTOR).forEach((item) => {
      if (isCompletedItem(item))
        item.classList.add("item--completed");
    });
  }

  // src/lib/event/event.ts
  function _uf_done(event, mode) {
    if (event.stopPropagation(), !mode)
      event.preventDefault();
  }

  // src/movieffm/features/list-keyboard-navigation.ts
  var PREV_PAGE_ARROW_ID = "prevpagination", NEXT_PAGE_ARROW_ID = "nextpagination", EDITABLE_TARGET_SELECTOR = "input, select, textarea, [contenteditable]";
  function isEditableTarget(target) {
    return target instanceof Element && target.closest(EDITABLE_TARGET_SELECTOR) !== null;
  }
  function findPageArrow(arrowId) {
    return document.getElementById(arrowId)?.closest("a") ?? null;
  }
  function resolvePageArrow(key) {
    if (key === 33 /* PageUp */ || key === 37 /* Left */)
      return findPageArrow(PREV_PAGE_ARROW_ID);
    if (key === 34 /* PageDown */ || key === 39 /* Right */)
      return findPageArrow(NEXT_PAGE_ARROW_ID);
    return null;
  }
  function mountListKeyboardNavigation() {
    window.addEventListener("keydown", (event) => {
      if (isEditableTarget(event.target))
        return;
      let link = resolvePageArrow(event.keyCode || event.which);
      if (!link)
        return;
      _uf_done(event), link.click();
    });
  }

  // src/movieffm/features/list-open-in-new-tab.ts
  var LINK_TARGET = "_blank", LINK_REL = "noopener";
  function openListLinksInNewTab() {
    document.querySelectorAll(LIST_ITEM_SELECTOR).forEach((item) => {
      item.querySelectorAll("a").forEach((link) => {
        link.target = LINK_TARGET, link.rel = LINK_REL;
      });
    });
  }

  // src/movieffm/features/list-sort-filter.ts
  var SORT_BAR_SELECTOR = "ul.filter", SORT_BAR_LABEL_PREFIX = "排序";
  function findSortBar() {
    return Array.from(document.querySelectorAll(SORT_BAR_SELECTOR)).find((bar) => bar.querySelector("span")?.textContent?.trim().startsWith(SORT_BAR_LABEL_PREFIX));
  }
  var LIST_CONTROLS_STYLE = "display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 8px 0; font-size: 14px;", FILTER_ALL_VALUE = "";
  var SORT_OPTIONS = [
    { value: "" /* DEFAULT */, label: "預設" },
    { value: "year-desc" /* YEAR_DESC */, label: "年份 由新到舊" },
    { value: "year-asc" /* YEAR_ASC */, label: "年份 由舊到新" },
    { value: "date-desc" /* DATE_DESC */, label: "日期 由新到舊" },
    { value: "date-asc" /* DATE_ASC */, label: "日期 由舊到新" },
    { value: "title-asc" /* TITLE_ASC */, label: "標題 由A到Z" },
    { value: "title-desc" /* TITLE_DESC */, label: "標題 由Z到A" },
    { value: "completed-first" /* COMPLETED_FIRST */, label: "已完結 優先" },
    { value: "incomplete-first" /* INCOMPLETE_FIRST */, label: "未完結 優先" }
  ];
  var COMPLETED_FILTER_OPTIONS = [
    { value: "" /* ALL */, label: "全部狀態" },
    { value: "completed" /* COMPLETED */, label: "已完結" },
    { value: "incomplete" /* INCOMPLETE */, label: "未完結" }
  ];
  function collectEntries(container) {
    return Array.from(container.querySelectorAll(LIST_ITEM_SELECTOR)).map((item) => ({
      item,
      info: detectItemInfo(item)
    }));
  }
  function compareSortValues(a, b, descending) {
    if (a === void 0 && b === void 0)
      return 0;
    if (a === void 0)
      return 1;
    if (b === void 0)
      return -1;
    return descending ? b - a : a - b;
  }
  function compareTitleValues(a, b, descending) {
    if (a === void 0 && b === void 0)
      return 0;
    if (a === void 0)
      return 1;
    if (b === void 0)
      return -1;
    let result = a.localeCompare(b, "zh-Hant");
    return descending ? -result : result;
  }
  function getSortKey(entry, useDate) {
    return useDate ? dateToNumber(entry.info.date) : entry.info.year;
  }
  function createSelect(controls, labelText, options) {
    let label = document.createElement("label");
    label.textContent = labelText;
    let select = document.createElement("select");
    return options.forEach(({ value, label: optionLabel }) => {
      let option = document.createElement("option");
      option.value = value, option.textContent = optionLabel, select.appendChild(option);
    }), label.appendChild(select), controls.appendChild(label), select;
  }
  function mountListSortFilter() {
    let sortBar = findSortBar(), container = document.querySelector(LIST_ITEMS_SELECTOR);
    if (!sortBar || !container)
      return;
    let itemsContainer = container, entries = collectEntries(itemsContainer), originalOrder = entries.map((entry) => entry.item), years = [...new Set(entries.map((entry) => entry.info.year))].filter((year) => year !== void 0).sort((a, b) => b - a), genres = [...new Set(entries.flatMap((entry) => entry.info.genres))], controls = document.createElement("div");
    controls.style.cssText = LIST_CONTROLS_STYLE;
    let sortSelect = createSelect(controls, "本頁排序：", SORT_OPTIONS), completedSelect = createSelect(controls, "完結狀態：", COMPLETED_FILTER_OPTIONS), yearSelect = createSelect(controls, "年份過濾：", [
      { value: FILTER_ALL_VALUE, label: "全部年份" },
      ...years.map((year) => ({ value: String(year), label: String(year) }))
    ]), genreSelect = createSelect(controls, "類型過濾：", [
      { value: FILTER_ALL_VALUE, label: "全部類型" },
      ...genres.map((genre) => ({ value: genre, label: genre }))
    ]), countDisplay = document.createElement("span");
    controls.appendChild(countDisplay);
    let sortMode = "" /* DEFAULT */, completedFilter = "" /* ALL */, yearFilter = FILTER_ALL_VALUE, genreFilter = FILTER_ALL_VALUE;
    function apply() {
      let current = collectEntries(itemsContainer), useDate = sortMode === "date-desc" /* DATE_DESC */ || sortMode === "date-asc" /* DATE_ASC */, useTitle = sortMode === "title-asc" /* TITLE_ASC */ || sortMode === "title-desc" /* TITLE_DESC */, descending = sortMode === "year-desc" /* YEAR_DESC */ || sortMode === "date-desc" /* DATE_DESC */ || sortMode === "title-desc" /* TITLE_DESC */, ordered;
      if (sortMode === "" /* DEFAULT */) {
        let originalSet = new Set(originalOrder), lateItems = current.map((entry) => entry.item).filter((item) => !originalSet.has(item));
        ordered = [...originalOrder.filter((item) => itemsContainer.contains(item)), ...lateItems];
      } else if (sortMode === "completed-first" /* COMPLETED_FIRST */ || sortMode === "incomplete-first" /* INCOMPLETE_FIRST */) {
        let completedFirst = sortMode === "completed-first" /* COMPLETED_FIRST */;
        ordered = [...current].sort((a, b) => {
          let aRank = a.info.completed ? 0 : 1, bRank = b.info.completed ? 0 : 1;
          return completedFirst ? aRank - bRank : bRank - aRank;
        }).map((entry) => entry.item);
      } else if (useTitle)
        ordered = [...current].sort((a, b) => compareTitleValues(a.info.name, b.info.name, descending)).map((entry) => entry.item);
      else
        ordered = [...current].sort((a, b) => compareSortValues(getSortKey(a, useDate), getSortKey(b, useDate), descending)).map((entry) => entry.item);
      ordered.forEach((item) => itemsContainer.appendChild(item));
      let matched = 0;
      current.forEach(({ item, info }) => {
        let matchCompleted = completedFilter === "" /* ALL */ || completedFilter === "completed" /* COMPLETED */ === info.completed, matchYear = yearFilter === FILTER_ALL_VALUE || info.year !== void 0 && String(info.year) === yearFilter, matchGenre = genreFilter === FILTER_ALL_VALUE || info.genres.includes(genreFilter), isMatched = matchCompleted && matchYear && matchGenre;
        if (item.style.display = isMatched ? "" : "none", isMatched)
          matched += 1;
      }), countDisplay.textContent = "共 " + current.length + "：符合 " + matched + "、隱藏 " + (current.length - matched);
    }
    sortSelect.addEventListener("change", () => {
      sortMode = sortSelect.value, apply();
    }), completedSelect.addEventListener("change", () => {
      completedFilter = completedSelect.value, apply();
    }), yearSelect.addEventListener("change", () => {
      yearFilter = yearSelect.value, apply();
    }), genreSelect.addEventListener("change", () => {
      genreFilter = genreSelect.value, apply();
    }), apply(), sortBar.insertAdjacentElement("afterend", controls);
  }

  // src/lib/event/user-activity.ts
  var USER_ACTIVITY_EVENT_NAMES = ["keydown", "mousedown", "mousemove", "wheel"], lastActivityTime = 0, isWatching = !1, activityListeners = /* @__PURE__ */ new Set;
  function handleUserActivity() {
    lastActivityTime = Date.now(), activityListeners.forEach((listener) => listener());
  }
  function startWatching() {
    if (isWatching)
      return;
    isWatching = !0, lastActivityTime = Date.now(), USER_ACTIVITY_EVENT_NAMES.forEach((eventName) => document.addEventListener(eventName, handleUserActivity));
  }
  function watchUserActivity(onActivity) {
    return startWatching(), activityListeners.add(onActivity), function disposeWatchUserActivity() {
      activityListeners.delete(onActivity);
    };
  }
  function getLastUserActivityTime() {
    return lastActivityTime;
  }

  // src/lib/storage/local-storage.ts
  function readStoredValue(key, fallback) {
    try {
      let raw = window.localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  }
  function writeStoredValue(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  }

  // src/movieffm/features/video/state.ts
  function getVideoElement() {
    return document.querySelector("video.art-video");
  }
  function watchVideoState(onStateChange) {
    let EVENT_STATE_MAP = Object.freeze({
      canplay: "loaded" /* LOADED */,
      playing: "playing" /* PLAYING */,
      pause: "paused" /* PAUSED */,
      ended: "ended" /* ENDED */
    }), boundElement = null, disposed = !1;
    function bindCurrentElement() {
      let video = getVideoElement();
      if (!video || video === boundElement || disposed)
        return;
      boundElement = video, Object.keys(EVENT_STATE_MAP).forEach((eventName) => {
        video.addEventListener(eventName, () => {
          if (!disposed)
            onStateChange(EVENT_STATE_MAP[eventName]);
        });
      });
    }
    bindCurrentElement();
    let elementObserver = new MutationObserver(bindCurrentElement);
    return elementObserver.observe(document.body, { childList: !0, subtree: !0 }), function disposeWatch() {
      disposed = !0, elementObserver.disconnect(), boundElement = null;
    };
  }

  // src/movieffm/features/player/overlay-geometry.ts
  var PLAYER_CONTROL_AREA_SELECTORS = [".art-control-progress", ".art-controls"];
  function rectsOverlap(a, b) {
    return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  }
  function getPlayerElement() {
    return document.querySelector(".art-video-player");
  }
  function getPlayerRect() {
    let player = getPlayerElement();
    return player ? player.getBoundingClientRect() : null;
  }
  function getPlayerControlAreaRect() {
    let bounds = null;
    for (let selector of PLAYER_CONTROL_AREA_SELECTORS) {
      let element = document.querySelector(selector);
      if (!element)
        continue;
      let rect = element.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0)
        continue;
      if (bounds === null)
        bounds = { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
      else
        bounds.left = Math.min(bounds.left, rect.left), bounds.right = Math.max(bounds.right, rect.right), bounds.top = Math.min(bounds.top, rect.top), bounds.bottom = Math.max(bounds.bottom, rect.bottom);
    }
    return bounds;
  }
  function getOverlayRectAtBottom(overlay, bottomPx) {
    let rect = overlay.getBoundingClientRect();
    return {
      left: rect.left,
      right: rect.right,
      top: window.innerHeight - bottomPx - rect.height,
      bottom: window.innerHeight - bottomPx
    };
  }
  var registeredOverlays = /* @__PURE__ */ new Map, lastPointerX = 0, lastPointerY = 0, hasPointerPosition = !1, isWatching2 = !1, pollTimer = null;
  function getOverlayPointerState() {
    return {
      hasPosition: hasPointerPosition,
      x: lastPointerX,
      y: lastPointerY
    };
  }
  function refreshAllOverlays() {
    let pointer = getOverlayPointerState();
    registeredOverlays.forEach((registrations, element) => {
      registrations.forEach((entry) => {
        entry.apply(element, pointer);
      });
    });
  }
  function handlePointerMove(event) {
    lastPointerX = event.clientX, lastPointerY = event.clientY, hasPointerPosition = !0, refreshAllOverlays();
  }
  function startWatching2() {
    if (isWatching2)
      return;
    isWatching2 = !0, document.addEventListener("mousemove", handlePointerMove), pollTimer = setInterval(refreshAllOverlays, 300);
  }
  function stopWatching() {
    if (!isWatching2)
      return;
    if (isWatching2 = !1, document.removeEventListener("mousemove", handlePointerMove), pollTimer !== null)
      clearInterval(pollTimer), pollTimer = null;
    hasPointerPosition = !1;
  }
  function watchOverlayState(element, apply, reset) {
    let registrations = registeredOverlays.get(element);
    if (!registrations)
      registrations = [], registeredOverlays.set(element, registrations);
    let existing = registrations.findIndex((entry) => entry.apply === apply);
    if (existing === -1)
      registrations.push({ apply, reset });
    else
      registrations[existing] = { apply, reset };
    startWatching2(), refreshAllOverlays();
  }
  function unwatchOverlayState(element, apply) {
    let registrations = registeredOverlays.get(element);
    if (!registrations)
      return;
    let registration = registrations.find((entry) => entry.apply === apply);
    if (!registration)
      return;
    if (registrations.splice(registrations.indexOf(registration), 1), registration.reset(element), registrations.length === 0)
      registeredOverlays.delete(element);
    if (registeredOverlays.size === 0)
      stopWatching();
  }
  var BOTTOM_MENU_ID = "wp-bottom-menu";
  function getBottomMenuHeight() {
    let menu = document.getElementById(BOTTOM_MENU_ID);
    return menu ? menu.getBoundingClientRect().height : 0;
  }
  function applyCheckboxPlacement(overlay) {
    let controlAreaRect = getPlayerControlAreaRect(), bottomPx = getBottomMenuHeight() + 16, defaultRect = getOverlayRectAtBottom(overlay, bottomPx);
    if (controlAreaRect && rectsOverlap(defaultRect, controlAreaRect))
      bottomPx = Math.max(bottomPx, window.innerHeight - controlAreaRect.top + 16);
    overlay.style.bottom = bottomPx + "px";
  }
  function resetCheckboxPlacement(overlay) {
    overlay.style.bottom = "";
  }
  function createOverlayStateController(apply, reset) {
    return {
      register: function registerOverlayState(element) {
        watchOverlayState(element, apply, reset);
      },
      unregister: function unregisterOverlayState(element) {
        unwatchOverlayState(element, apply);
      }
    };
  }
  var overlayPlacementController = createOverlayStateController(applyCheckboxPlacement, resetCheckboxPlacement);

  // src/movieffm/features/player/page-fullscreen.ts
  var PLAYER_PAGE_FULLSCREEN_CLASS = "art-fullscreen-web", PAGE_FULLSCREEN_CONTROL_SELECTOR = ".art-control-fullscreenWeb";
  function isPlayerPageFullscreen() {
    let player = getPlayerElement();
    return player !== null && player.classList.contains(PLAYER_PAGE_FULLSCREEN_CLASS);
  }
  function enterPlayerPageFullscreen() {
    if (isPlayerPageFullscreen())
      return;
    document.querySelector(PAGE_FULLSCREEN_CONTROL_SELECTOR)?.click();
  }

  // src/movieffm/features/player/fullscreen-restore.ts
  function captureFullscreenState() {
    return {
      fullscreenElement: document.fullscreenElement,
      pageFullscreen: isPlayerPageFullscreen()
    };
  }
  function mergeFullscreenSnapshot(existing, current) {
    if (!existing)
      return current;
    return {
      fullscreenElement: existing.fullscreenElement ?? current.fullscreenElement,
      pageFullscreen: existing.pageFullscreen || current.pageFullscreen
    };
  }
  function restoreFullscreenState(snapshot) {
    if (snapshot.fullscreenElement && !document.fullscreenElement) {
      let target = document.contains(snapshot.fullscreenElement) ? snapshot.fullscreenElement : getPlayerElement();
      if (target)
        target.requestFullscreen().catch(() => {
          return;
        });
    }
    if (snapshot.pageFullscreen && !isPlayerPageFullscreen())
      enterPlayerPageFullscreen();
  }
  function restoreFullscreenStateWhenReady(snapshot) {
    let disposed = !1, disposeWatch = watchVideoState((state) => {
      if (disposed || state !== "loaded" /* LOADED */)
        return;
      disposed = !0, disposeWatch(), restoreFullscreenState(snapshot);
    });
    return disposeWatch;
  }

  // src/movieffm/features/player/overlay-visibility.ts
  function pointerIsInside(element, x, y) {
    let rect = element.getBoundingClientRect();
    return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
  }
  function applyOverlayVisibility(overlay, pointer) {
    let playerRect = getPlayerRect(), overlayRect = overlay.getBoundingClientRect();
    if (!(playerRect !== null && rectsOverlap(playerRect, overlayRect)))
      overlay.style.opacity = "", overlay.style.pointerEvents = "";
    else if (pointer.hasPosition && pointerIsInside(overlay, pointer.x, pointer.y))
      overlay.style.opacity = "1", overlay.style.pointerEvents = "auto";
    else
      overlay.style.opacity = "0", overlay.style.pointerEvents = "none";
  }
  function resetOverlayVisibility(overlay) {
    overlay.style.opacity = "", overlay.style.pointerEvents = "";
  }
  var overlayVisibilityController = createOverlayStateController(applyOverlayVisibility, resetOverlayVisibility);

  // src/movieffm/features/player/source-navigation.ts
  var SOURCE_BUTTON_SELECTOR = "a.ctuijian, #playeroptionsul > li[data-idx]";
  function getSelectedSourceButton() {
    return document.querySelector("a.ctuijian.selected, #playeroptionsul > li[data-idx].on");
  }
  function isSourceSelected(button) {
    return button.matches("a.ctuijian.selected, #playeroptionsul > li[data-idx].on");
  }
  function getSourceButtons() {
    return Array.from(document.querySelectorAll("a.ctuijian, #playeroptionsul > li[data-idx]")).map((button, index) => ({
      index,
      selected: isSourceSelected(button)
    }));
  }
  function getSourceButton(index) {
    return document.querySelectorAll("a.ctuijian, #playeroptionsul > li[data-idx]")[index] ?? null;
  }
  function getSourceButtonIndex(button) {
    return Array.from(document.querySelectorAll("a.ctuijian, #playeroptionsul > li[data-idx]")).indexOf(button);
  }
  function getEpisodeButtonGroups() {
    return Array.from(document.querySelectorAll(".sourcelist")).map((group, groupIndex) => {
      let buttons = group.querySelectorAll("a.dooplay_player_option"), activeIndex = -1;
      return buttons.forEach((button, index) => {
        if (button.classList.contains("active"))
          activeIndex = index;
      }), {
        groupIndex,
        buttonCount: buttons.length,
        activeIndex
      };
    });
  }
  function getCurrentSourceIndex() {
    let selected = getSourceButtons().find((button) => button.selected);
    return selected ? selected.index : -1;
  }
  function findActiveEpisodeGroup() {
    return getEpisodeButtonGroups().find((group) => group.activeIndex !== -1);
  }
  function getCurrentEpisodeIndex() {
    let activeGroup = findActiveEpisodeGroup();
    return activeGroup ? activeGroup.activeIndex : -1;
  }
  function shiftSequenceIndex(current, count, offset) {
    if (current === -1 || count === 0)
      return -1;
    return (current + offset + count) % count;
  }
  function getFollowingEpisodeIndex() {
    let activeGroup = findActiveEpisodeGroup();
    if (!activeGroup)
      return -1;
    return activeGroup.activeIndex < activeGroup.buttonCount - 1 ? activeGroup.activeIndex + 1 : -1;
  }
  function getPrecedingEpisodeIndex() {
    let activeGroup = findActiveEpisodeGroup();
    if (!activeGroup)
      return -1;
    return activeGroup.activeIndex > 0 ? activeGroup.activeIndex - 1 : -1;
  }
  function getEpisodeButtonsInActiveGroup() {
    let activeEpisode = document.querySelector("a.dooplay_player_option.active"), group = activeEpisode ? activeEpisode.closest(".sourcelist") : null;
    return group ? Array.from(group.querySelectorAll("a.dooplay_player_option")) : [];
  }
  function getEpisodeButtonInActiveGroup(index) {
    let buttons = getEpisodeButtonsInActiveGroup();
    return index >= 0 && index < buttons.length ? buttons[index] : null;
  }
  function clickEpisodeButtonInActiveGroup(index) {
    let button = getEpisodeButtonInActiveGroup(index);
    if (!button)
      return !1;
    return button.click(), !0;
  }

  // src/movieffm/features/player/episode-info-panel.ts
  var EPISODE_INFO_PANEL_ID = "vsd-episode-info-panel", EPISODE_INFO_PANEL_STYLE = "position: fixed; right: 32px; top: 50%; transform: translateY(-50%); z-index: 10000; background: rgba(0, 0, 0, 0.75); color: #ffffff; font-size: 16px; line-height: 1.9; padding: 16px 20px; border-radius: 8px; user-select: none; transition: opacity 0.25s ease;";
  var panelVisibility = "auto" /* AUTO */, isYieldedForCountdown = !1, visibilityListeners = /* @__PURE__ */ new Set;
  function syncPanelDisplay() {
    let panel = document.getElementById(EPISODE_INFO_PANEL_ID);
    if (panel)
      panel.style.display = panelVisibility === "hidden" /* HIDDEN */ || isYieldedForCountdown ? "none" : "block";
  }
  function syncPanelOverlayBehavior() {
    let panel = document.getElementById(EPISODE_INFO_PANEL_ID);
    if (!panel)
      return;
    if (panelVisibility === "auto" /* AUTO */)
      overlayVisibilityController.register(panel);
    else
      overlayVisibilityController.unregister(panel);
  }
  var EPISODE_NAV_BUTTON_STYLE = "padding: 4px 12px; font-size: 14px; cursor: pointer; border-radius: 4px;";
  function setEpisodeInfoPanelVisible(visible) {
    isYieldedForCountdown = !visible, syncPanelDisplay();
  }
  function getEpisodeInfoPanelVisibility() {
    return panelVisibility;
  }
  function setEpisodeInfoPanelVisibility(visibility) {
    if (panelVisibility === visibility)
      return;
    panelVisibility = visibility, syncPanelOverlayBehavior(), syncPanelDisplay(), visibilityListeners.forEach((listener) => listener(panelVisibility));
  }
  function watchEpisodeInfoPanelVisibility(listener) {
    return visibilityListeners.add(listener), function disposeWatchEpisodeInfoPanelVisibility() {
      visibilityListeners.delete(listener);
    };
  }
  function getButtonName(button) {
    if (!button)
      return "";
    for (let child of button.childNodes) {
      let text = child.textContent?.trim();
      if (child.nodeType === Node.TEXT_NODE && text)
        return text;
    }
    return button.textContent?.trim() ?? "";
  }
  function createEpisodeInfoPanel() {
    if (document.getElementById(EPISODE_INFO_PANEL_ID))
      return null;
    let panel = document.createElement("div");
    panel.id = EPISODE_INFO_PANEL_ID, panel.style.cssText = EPISODE_INFO_PANEL_STYLE;
    function createInfoRow(labelText) {
      let row = document.createElement("div");
      row.appendChild(document.createTextNode(labelText + "："));
      let value = document.createElement("span");
      return row.appendChild(value), panel.appendChild(row), value;
    }
    let currentEpisodeValue = createInfoRow("目前集數"), nextEpisodeValue = createInfoRow("下一集"), sourceNameValue = createInfoRow("片源"), navRow = document.createElement("div");
    navRow.style.cssText = "display: flex; gap: 8px; margin-top: 8px;";
    let previousButton = document.createElement("button");
    previousButton.type = "button", previousButton.textContent = "上一集", previousButton.style.cssText = EPISODE_NAV_BUTTON_STYLE;
    let nextButton = document.createElement("button");
    nextButton.type = "button", nextButton.textContent = "下一集", nextButton.style.cssText = EPISODE_NAV_BUTTON_STYLE, navRow.appendChild(previousButton), navRow.appendChild(nextButton), panel.appendChild(navRow);
    let pendingFullscreenRestore = null;
    function switchEpisode(targetIndex) {
      if (targetIndex === -1)
        return;
      if (pendingFullscreenRestore)
        pendingFullscreenRestore(), pendingFullscreenRestore = null;
      let snapshot = captureFullscreenState();
      clickEpisodeButtonInActiveGroup(targetIndex), pendingFullscreenRestore = restoreFullscreenStateWhenReady(snapshot);
    }
    previousButton.addEventListener("click", () => {
      switchEpisode(getPrecedingEpisodeIndex());
    }), nextButton.addEventListener("click", () => {
      switchEpisode(getFollowingEpisodeIndex());
    });
    function updateEpisodeInfo() {
      let followingIndex = getFollowingEpisodeIndex();
      currentEpisodeValue.textContent = getButtonName(getEpisodeButtonInActiveGroup(getCurrentEpisodeIndex())), nextEpisodeValue.textContent = followingIndex === -1 ? "已是最後一集" : getButtonName(getEpisodeButtonInActiveGroup(followingIndex)), sourceNameValue.textContent = getButtonName(getSelectedSourceButton()), previousButton.disabled = getPrecedingEpisodeIndex() === -1, nextButton.disabled = followingIndex === -1;
    }
    document.body.appendChild(panel), updateEpisodeInfo(), syncPanelOverlayBehavior(), syncPanelDisplay();
    let classObserver = new MutationObserver(updateEpisodeInfo);
    return classObserver.observe(document.body, { attributes: !0, attributeFilter: ["class"], subtree: !0 }), {
      panel,
      dispose: function disposeEpisodeInfoPanel() {
        if (classObserver.disconnect(), pendingFullscreenRestore)
          pendingFullscreenRestore(), pendingFullscreenRestore = null;
        overlayVisibilityController.unregister(panel), panel.remove();
      }
    };
  }

  // src/movieffm/features/player/auto-next-episode.ts
  var AUTO_NEXT_CONTROL_ID = "vsd-auto-next-control", AUTO_NEXT_COUNTDOWN_ID = "vsd-auto-next-countdown", AUTO_NEXT_COUNTDOWN_SECONDS = 10, INACTIVITY_PAUSE_EPISODE_COUNT = 2, AUTO_NEXT_CHECKED_STORAGE_KEY = "movieffm:auto-next-checked", AUTO_NEXT_AUTOPLAY_STORAGE_KEY = "movieffm:auto-next-autoplay", AUTO_NEXT_LABEL_CSS = `
	#vsd-auto-next-control label {
		display: block;
		padding: 4px 0;
		cursor: pointer;
	}
	#vsd-auto-next-control label:hover {
		color: #9ed8ff;
		background: rgba(255, 255, 255, 0.12);
		border-radius: 3px;
	}
`, PANEL_TOGGLE_BUTTON_STYLE = "display: block; width: 100%; margin-bottom: 4px; padding: 4px 8px; font-size: 14px; cursor: pointer; border-radius: 4px;";
  function createAutoNextEpisodeControl() {
    if (document.getElementById(AUTO_NEXT_CONTROL_ID))
      return null;
    GM_addStyle(AUTO_NEXT_LABEL_CSS);
    let countdownTimer = null, isPausedForInactivity = !1, hasActivitySincePause = !1, inactiveEpisodeStreak = 0, activityWindowStart = Date.now(), pendingAutoplayWatch = null, pendingFullscreenSnapshot = null, countdownDisplay = document.createElement("div");
    countdownDisplay.id = AUTO_NEXT_COUNTDOWN_ID, countdownDisplay.style.cssText = "position: fixed; right: 32px; top: 50%; transform: translateY(-50%); z-index: 10000; background: #ff3b30; color: #ffffff; font-size: 32px; font-weight: bold; padding: 24px 32px; border-radius: 8px; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35); text-align: center; user-select: none;", countdownDisplay.style.display = "none";
    let countdownText = document.createElement("span");
    countdownDisplay.appendChild(countdownText);
    let cancelButton = document.createElement("button");
    cancelButton.type = "button", cancelButton.textContent = "取消", cancelButton.style.cssText = "display: block; margin: 16px auto 0; padding: 8px 24px; font-size: 16px; font-weight: normal; background: #ffffff; color: #ff3b30; border: none; border-radius: 4px; cursor: pointer;", countdownDisplay.appendChild(cancelButton);
    let checkbox = document.createElement("input");
    checkbox.type = "checkbox", checkbox.checked = readStoredValue(AUTO_NEXT_CHECKED_STORAGE_KEY, !1);
    let autoplayCheckbox = document.createElement("input");
    autoplayCheckbox.type = "checkbox", autoplayCheckbox.checked = readStoredValue(AUTO_NEXT_AUTOPLAY_STORAGE_KEY, !1);
    let control = document.createElement("div");
    control.id = AUTO_NEXT_CONTROL_ID, control.style.cssText = "position: fixed; right: 16px; z-index: 9999; background: rgba(0, 0, 0, 0.75); color: #ffffff; padding: 8px 12px; border-radius: 4px; font-size: 14px; user-select: none;";
    let panelToggleButton = document.createElement("button");
    panelToggleButton.type = "button", panelToggleButton.style.cssText = PANEL_TOGGLE_BUTTON_STYLE, control.appendChild(panelToggleButton);
    function renderPanelToggleButton() {
      let visibility = getEpisodeInfoPanelVisibility();
      if (visibility === "forced-visible" /* FORCED_VISIBLE */)
        panelToggleButton.textContent = "隱藏資訊";
      else if (visibility === "hidden" /* HIDDEN */)
        panelToggleButton.textContent = "回到自動";
      else
        panelToggleButton.textContent = "顯示資訊";
    }
    renderPanelToggleButton();
    let disposePanelVisibilityWatch = watchEpisodeInfoPanelVisibility(renderPanelToggleButton);
    function getNextPanelVisibility() {
      let current = getEpisodeInfoPanelVisibility();
      if (current === "auto" /* AUTO */)
        return "forced-visible" /* FORCED_VISIBLE */;
      return current === "forced-visible" /* FORCED_VISIBLE */ ? "hidden" /* HIDDEN */ : "auto" /* AUTO */;
    }
    panelToggleButton.addEventListener("click", () => {
      setEpisodeInfoPanelVisibility(getNextPanelVisibility());
    });
    let checkboxLabel = document.createElement("label");
    checkboxLabel.appendChild(checkbox), checkboxLabel.appendChild(document.createTextNode(" 播放結束後自動切換下一集")), control.appendChild(checkboxLabel);
    let autoplayLabel = document.createElement("label");
    autoplayLabel.appendChild(autoplayCheckbox), autoplayLabel.appendChild(document.createTextNode(" 切換後影片就緒時自動播放")), control.appendChild(autoplayLabel), document.body.appendChild(control), document.body.appendChild(countdownDisplay), overlayPlacementController.register(control), overlayVisibilityController.register(control);
    function hideCountdown() {
      if (countdownTimer !== null)
        clearInterval(countdownTimer), countdownTimer = null;
      countdownDisplay.style.display = "none", setEpisodeInfoPanelVisible(!0);
    }
    function renderCountdownText(remaining, nextEpisodeLabel) {
      countdownText.textContent = remaining + " 秒後自動切換下一集" + nextEpisodeLabel;
    }
    function showLastEpisodeNotice() {
      countdownText.textContent = "已經是最後一集", countdownDisplay.style.display = "block", setEpisodeInfoPanelVisible(!1);
    }
    function pauseForInactivity() {
      isPausedForInactivity = !0, hasActivitySincePause = !1, countdownText.textContent = "連續" + INACTIVITY_PAUSE_EPISODE_COUNT + "集無活動，已暫停自動切換", countdownDisplay.style.display = "block", setEpisodeInfoPanelVisible(!1);
    }
    function playVideoWhenReady() {
      if (pendingAutoplayWatch)
        pendingAutoplayWatch(), pendingAutoplayWatch = null;
      pendingAutoplayWatch = watchVideoState((state) => {
        if (state !== "loaded" /* LOADED */)
          return;
        let dispose = pendingAutoplayWatch;
        if (pendingAutoplayWatch = null, dispose)
          dispose();
        let video = getVideoElement();
        if (pendingFullscreenSnapshot)
          restoreFullscreenState(pendingFullscreenSnapshot), pendingFullscreenSnapshot = null;
        if (video && video.paused)
          video.play().catch(() => {
            return;
          });
      });
    }
    function startCountdown() {
      if (isPausedForInactivity && !hasActivitySincePause)
        return;
      if (hideCountdown(), isPausedForInactivity)
        isPausedForInactivity = !1, hasActivitySincePause = !1, inactiveEpisodeStreak = 0, activityWindowStart = getLastUserActivityTime();
      let followingIndex = getFollowingEpisodeIndex();
      if (followingIndex === -1) {
        showLastEpisodeNotice();
        return;
      }
      if (inactiveEpisodeStreak = getLastUserActivityTime() >= activityWindowStart ? 0 : inactiveEpisodeStreak + 1, activityWindowStart = Date.now(), inactiveEpisodeStreak >= INACTIVITY_PAUSE_EPISODE_COUNT) {
        pauseForInactivity();
        return;
      }
      pendingFullscreenSnapshot = captureFullscreenState();
      let nextEpisodeName = getButtonName(getEpisodeButtonInActiveGroup(followingIndex)), nextEpisodeLabel = nextEpisodeName ? "（" + nextEpisodeName + "）" : "", remaining = AUTO_NEXT_COUNTDOWN_SECONDS;
      renderCountdownText(remaining, nextEpisodeLabel), countdownDisplay.style.display = "block", setEpisodeInfoPanelVisible(!1), countdownTimer = setInterval(() => {
        if (remaining -= 1, remaining <= 0) {
          hideCountdown();
          let targetIndex = getFollowingEpisodeIndex();
          if (targetIndex === -1) {
            showLastEpisodeNotice();
            return;
          }
          if (pendingFullscreenSnapshot = mergeFullscreenSnapshot(pendingFullscreenSnapshot, captureFullscreenState()), clickEpisodeButtonInActiveGroup(targetIndex), autoplayCheckbox.checked)
            playVideoWhenReady();
        } else
          renderCountdownText(remaining, nextEpisodeLabel);
      }, 1000);
    }
    cancelButton.addEventListener("click", hideCountdown), checkbox.addEventListener("change", () => {
      hideCountdown(), isPausedForInactivity = !1, hasActivitySincePause = !1, inactiveEpisodeStreak = 0, activityWindowStart = Date.now(), writeStoredValue(AUTO_NEXT_CHECKED_STORAGE_KEY, checkbox.checked);
    }), autoplayCheckbox.addEventListener("change", () => {
      writeStoredValue(AUTO_NEXT_AUTOPLAY_STORAGE_KEY, autoplayCheckbox.checked);
    });
    let disposeActivityWatch = watchUserActivity(() => {
      hasActivitySincePause = !0;
    }), disposeWatch = watchVideoState((state) => {
      if (state === "ended" /* ENDED */ && checkbox.checked)
        startCountdown();
    });
    return {
      checkbox,
      autoplayCheckbox,
      dispose: function disposeAutoNextEpisode() {
        if (hideCountdown(), pendingAutoplayWatch)
          pendingAutoplayWatch(), pendingAutoplayWatch = null;
        disposeWatch(), disposeActivityWatch(), disposePanelVisibilityWatch(), overlayPlacementController.unregister(control), overlayVisibilityController.unregister(control), control.remove(), countdownDisplay.remove();
      }
    };
  }

  // src/movieffm/features/player/source-load-status.ts
  var SOURCE_LOAD_TIMEOUT_MS = 30000, SOURCE_RESET_GRACE_MS = 1000, LOAD_CHECK_INTERVAL_MS = 500, SOURCE_LOAD_STYLE_ID = "vsd-source-load-style", SOURCE_LOAD_OK_CLASS = "vsd-source-load-ok", SOURCE_LOAD_FAILED_CLASS = "vsd-source-load-failed", SOURCE_LOAD_STATUS_CSS = `
	a.ctuijian.vsd-source-load-ok,
	#playeroptionsul > li[data-idx].vsd-source-load-ok {
		border: 2px solid #3b82f6 !important;
	}
	a.ctuijian.vsd-source-load-failed,
	#playeroptionsul > li[data-idx].vsd-source-load-failed {
		border: 2px dashed #ef4444 !important;
	}
`, evaluationSequence = 0, pendingTargetIndex = null, isMounted = !1;
  function isVideoLoaded() {
    let video = getVideoElement();
    return video !== null && Number.isFinite(video.duration) && video.duration > 0;
  }
  function hasVideoError() {
    let video = getVideoElement();
    return video !== null && video.error !== null;
  }
  function waitUntilVideoLoaded(timeoutMs, sequence) {
    return new Promise((resolve) => {
      let startTime = Date.now(), check = () => {
        if (sequence !== evaluationSequence) {
          resolve(!1);
          return;
        }
        if (isVideoLoaded()) {
          resolve(!0);
          return;
        }
        if (hasVideoError() || Date.now() - startTime > timeoutMs) {
          resolve(!1);
          return;
        }
        setTimeout(check, LOAD_CHECK_INTERVAL_MS);
      };
      check();
    });
  }
  async function waitForSourceReset(graceMs, sequence) {
    let startTime = Date.now();
    while (sequence === evaluationSequence && !hasVideoError() && isVideoLoaded() && Date.now() - startTime <= graceMs)
      await new Promise((resolve) => setTimeout(resolve, LOAD_CHECK_INTERVAL_MS));
  }
  var sourceLoadStatusRecord = /* @__PURE__ */ new Map;
  function applySourceLoadStatus(button, loaded) {
    button.classList.remove(SOURCE_LOAD_OK_CLASS, SOURCE_LOAD_FAILED_CLASS), button.classList.add(loaded ? SOURCE_LOAD_OK_CLASS : SOURCE_LOAD_FAILED_CLASS);
    let index = getSourceButtonIndex(button);
    if (index !== -1)
      sourceLoadStatusRecord.set(index, loaded);
  }
  function restoreRecordedSourceLoadStatus() {
    sourceLoadStatusRecord.forEach((loaded, index) => {
      let button = getSourceButton(index);
      if (!button)
        return;
      let expectedClass = loaded ? SOURCE_LOAD_OK_CLASS : SOURCE_LOAD_FAILED_CLASS;
      if (!button.classList.contains(expectedClass))
        applySourceLoadStatus(button, loaded);
    });
  }
  function hasSourceLoadStatus(button) {
    return button.classList.contains(SOURCE_LOAD_OK_CLASS) || button.classList.contains(SOURCE_LOAD_FAILED_CLASS);
  }
  function finalizeSourceBeforeSwitch() {
    evaluationSequence++;
    let previousIndex = pendingTargetIndex, previousButton = previousIndex !== null ? getSourceButton(previousIndex) : getSelectedSourceButton();
    if (pendingTargetIndex = null, previousButton && !hasSourceLoadStatus(previousButton))
      applySourceLoadStatus(previousButton, isVideoLoaded());
  }
  async function evaluateSelectedSource(targetIndex, timeoutMs) {
    let sequence = ++evaluationSequence;
    if (pendingTargetIndex = targetIndex, !getSourceButton(targetIndex))
      return pendingTargetIndex = null, !1;
    await waitForSourceReset(SOURCE_RESET_GRACE_MS, sequence);
    let loaded = await waitUntilVideoLoaded(Math.max(timeoutMs - SOURCE_RESET_GRACE_MS, 0), sequence);
    if (sequence !== evaluationSequence)
      return !1;
    pendingTargetIndex = null;
    let button = getSourceButton(targetIndex);
    if (button)
      applySourceLoadStatus(button, loaded);
    return loaded;
  }
  function checkSelectedSourceOnPlayback() {
    if (pendingTargetIndex !== null)
      return;
    let button = getSelectedSourceButton();
    if (button && isVideoLoaded())
      applySourceLoadStatus(button, !0);
  }
  function mountSourceLoadStatus() {
    if (isMounted)
      return;
    if (isMounted = !0, !document.getElementById(SOURCE_LOAD_STYLE_ID)) {
      let style = document.createElement("style");
      style.id = SOURCE_LOAD_STYLE_ID, style.textContent = SOURCE_LOAD_STATUS_CSS, (document.head ?? document.documentElement).appendChild(style);
    }
    setInterval(restoreRecordedSourceLoadStatus, LOAD_CHECK_INTERVAL_MS);
    let handleClick = (event) => {
      if (!event.isTrusted || !(event.target instanceof Element))
        return;
      let button = event.target.closest(SOURCE_BUTTON_SELECTOR);
      if (!button || isSourceSelected(button))
        return;
      finalizeSourceBeforeSwitch();
      let targetIndex = getSourceButtonIndex(button);
      if (targetIndex === -1)
        return;
      evaluateSelectedSource(targetIndex, SOURCE_LOAD_TIMEOUT_MS);
    };
    document.addEventListener("click", handleClick, !0), watchVideoState((state) => {
      if (state === "playing" /* PLAYING */ || state === "loaded" /* LOADED */)
        checkSelectedSourceOnPlayback();
    });
  }

  // src/movieffm/features/player/source-switch.ts
  var SOURCE_SWITCH_TIMEOUT_MS = 1e4, SWITCH_CHECK_INTERVAL_MS = 100;
  function waitForSourceSwitch(targetSourceIndex) {
    return new Promise((resolve) => {
      let startTime = Date.now(), check = () => {
        if (getCurrentSourceIndex() === targetSourceIndex) {
          resolve(!0);
          return;
        }
        if (Date.now() - startTime > SOURCE_SWITCH_TIMEOUT_MS) {
          resolve(!1);
          return;
        }
        setTimeout(check, SWITCH_CHECK_INTERVAL_MS);
      };
      check();
    });
  }
  async function restoreEpisodeAfterSwitch(episodeIndex, targetSourceIndex) {
    if (!await waitForSourceSwitch(targetSourceIndex))
      return !1;
    return clickEpisodeButtonInActiveGroup(episodeIndex);
  }
  async function switchSourceKeepEpisode(targetSourceIndex) {
    let episodeIndex = getCurrentEpisodeIndex(), sources = document.querySelectorAll(SOURCE_BUTTON_SELECTOR);
    if (targetSourceIndex < 0 || targetSourceIndex >= sources.length)
      return !1;
    return finalizeSourceBeforeSwitch(), sources[targetSourceIndex].click(), restoreEpisodeAfterSwitch(episodeIndex, targetSourceIndex);
  }
  function watchSourceClickKeepEpisode(onEpisodeRestored) {
    let handleClick = (event) => {
      if (!event.isTrusted || !(event.target instanceof Element))
        return;
      let button = event.target.closest(SOURCE_BUTTON_SELECTOR);
      if (!button)
        return;
      if (isSourceSelected(button))
        return;
      let targetIndex = getSourceButtonIndex(button);
      if (targetIndex === -1)
        return;
      let episodeIndex = getCurrentEpisodeIndex();
      restoreEpisodeAfterSwitch(episodeIndex, targetIndex).then((restored) => {
        if (onEpisodeRestored)
          onEpisodeRestored(restored);
      });
    };
    return document.addEventListener("click", handleClick, !0), function disposeWatchSourceClick() {
      document.removeEventListener("click", handleClick, !0);
    };
  }

  // src/movieffm/features/player/auto-source-switch.ts
  var AUTO_SOURCE_SWITCH_CONTROL_ID = "vsd-auto-source-switch-control", SOURCE_TABS_SELECTOR = ".single_tabs", AUTO_SOURCE_SWITCH_STYLE = "display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 8px 0; font-size: 14px; user-select: none;", AUTO_SOURCE_SWITCH_BUTTON_STYLE = "padding: 4px 10px; cursor: pointer;", AUTO_SOURCE_WAIT_SELECT_STYLE = "cursor: pointer;";
  var AUTO_SOURCE_WAIT_OPTIONS = [
    { value: 10 /* SECONDS_10 */, label: "10 秒" },
    { value: 20 /* SECONDS_20 */, label: "20 秒" },
    { value: 30 /* SECONDS_30 */, label: "30 秒" },
    { value: 60 /* SECONDS_60 */, label: "60 秒" }
  ], AUTO_SOURCE_WAIT_DEFAULT = 30 /* SECONDS_30 */, AUTO_SOURCE_WAIT_STORAGE_KEY = "movieffm:auto-source-switch-wait";
  function resolveStoredWaitSeconds() {
    let stored = readStoredValue(AUTO_SOURCE_WAIT_STORAGE_KEY, AUTO_SOURCE_WAIT_DEFAULT);
    return AUTO_SOURCE_WAIT_OPTIONS.some((option) => option.value === stored) ? stored : AUTO_SOURCE_WAIT_DEFAULT;
  }
  function createWaitSelect(onChange) {
    let select = document.createElement("select");
    return select.style.cssText = AUTO_SOURCE_WAIT_SELECT_STYLE, AUTO_SOURCE_WAIT_OPTIONS.forEach(({ value, label }) => {
      let option = document.createElement("option");
      option.value = String(value), option.textContent = label, select.appendChild(option);
    }), select.value = String(resolveStoredWaitSeconds()), select.addEventListener("change", () => {
      onChange(Number(select.value)), writeStoredValue(AUTO_SOURCE_WAIT_STORAGE_KEY, Number(select.value));
    }), select;
  }
  function placeControlAboveSourceTabs(control) {
    let sourceTabs = document.querySelector(SOURCE_TABS_SELECTOR);
    if (sourceTabs && sourceTabs.parentElement) {
      sourceTabs.parentElement.insertBefore(control, sourceTabs);
      return;
    }
    document.body.appendChild(control);
  }
  function buildAttemptOrder(startIndex, count) {
    if (startIndex === -1)
      return Array.from({ length: count }, (_, offset) => offset);
    return Array.from({ length: Math.max(count - 1, 0) }, (_, offset) => shiftSequenceIndex(startIndex, count, offset + 1));
  }
  function createAutoSourceSwitchControl() {
    if (document.getElementById(AUTO_SOURCE_SWITCH_CONTROL_ID))
      return;
    let control = document.createElement("div");
    control.id = AUTO_SOURCE_SWITCH_CONTROL_ID, control.style.cssText = AUTO_SOURCE_SWITCH_STYLE;
    let toggleButton = document.createElement("button");
    toggleButton.type = "button", toggleButton.textContent = "自動切換分流", toggleButton.style.cssText = AUTO_SOURCE_SWITCH_BUTTON_STYLE;
    let statusText = document.createElement("span"), waitSeconds = resolveStoredWaitSeconds(), waitSelect = createWaitSelect((seconds) => {
      waitSeconds = seconds;
    }), waitLabel = document.createElement("label");
    waitLabel.appendChild(document.createTextNode("等待：")), waitLabel.appendChild(waitSelect), control.appendChild(toggleButton), control.appendChild(waitLabel), control.appendChild(statusText), placeControlAboveSourceTabs(control);
    let isRunning = !1;
    function setStatus(message) {
      statusText.textContent = message;
    }
    function stop() {
      isRunning = !1, toggleButton.textContent = "自動切換分流";
    }
    async function runAutoSwitch() {
      let sourceCount = getSourceButtons().length;
      if (sourceCount === 0) {
        setStatus("找不到分流"), stop();
        return;
      }
      let attemptOrder = buildAttemptOrder(getCurrentSourceIndex(), sourceCount);
      if (attemptOrder.length === 0) {
        setStatus("沒有其他可切換的分流"), stop();
        return;
      }
      for (let position = 0;position < attemptOrder.length && isRunning; position += 1) {
        let targetIndex = attemptOrder[position];
        if (setStatus("切換分流 " + (targetIndex + 1) + "/" + sourceCount + "（" + (position + 1) + "/" + attemptOrder.length + "）"), finalizeSourceBeforeSwitch(), await switchSourceKeepEpisode(targetIndex), !isRunning)
          break;
        setStatus("等待分流 " + (targetIndex + 1) + "/" + sourceCount + " 載入…");
        let loaded = await evaluateSelectedSource(targetIndex, waitSeconds * 1000);
        if (!isRunning)
          break;
        if (loaded) {
          setStatus("載入成功"), stop();
          return;
        }
        setStatus("分流 " + (targetIndex + 1) + "/" + sourceCount + " 載入逾時");
      }
      if (isRunning)
        setStatus("所有分流皆未載入成功"), stop();
    }
    toggleButton.addEventListener("click", () => {
      if (isRunning) {
        stop(), setStatus("已停止");
        return;
      }
      isRunning = !0, toggleButton.textContent = "停止自動切換", runAutoSwitch();
    });
  }

  // src/movieffm/index.ts
  function setupListFeatures() {
    let rescanListItems = () => {
      highlightCompletedItems(), openListLinksInNewTab();
    };
    rescanListItems();
    let container = document.querySelector(LIST_ITEMS_SELECTOR);
    if (!container)
      return;
    mountListKeyboardNavigation(), new MutationObserver(rescanListItems).observe(container, {
      childList: !0,
      subtree: !0
    });
  }
  function setupPlayerFeatures() {
    let mountPlayerFeatures = () => {
      createEpisodeInfoPanel(), createAutoNextEpisodeControl(), mountSourceLoadStatus(), createAutoSourceSwitchControl(), watchSourceClickKeepEpisode();
    };
    if (getPlayerElement()) {
      mountPlayerFeatures();
      return;
    }
    let playerObserver = new MutationObserver(() => {
      if (!getPlayerElement())
        return;
      playerObserver.disconnect(), mountPlayerFeatures();
    });
    playerObserver.observe(document.body, { childList: !0, subtree: !0 });
  }
  function main() {
    GM_addStyle(HIGHLIGHT_CSS), adBlocker(), setupListFeatures(), mountListSortFilter(), setupPlayerFeatures();
  }
  main();
})();
