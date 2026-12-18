// ==UserScript==
// @name        movieffm 動漫已完成標記
// @namespace   bluelovers
// @version     2026-09-07
// @author      bluelovers
// @description movieffm 動漫列表頁：為已完結（全XX集）的項目加上醒目邊框。
// @icon        https://www.google.com/s2/favicons?sz=64&domain=mvffm.net
// @match       https://www.movieffm.net/*
// @match       https://www.mvffm.net/*
// ==/UserScript==
(() => {
  // src/lib/dom/dom.ts
  function GM_addStyle(css) {
    let style = document.createElement("style");
    style.textContent = css, (document.head || document.documentElement).appendChild(style);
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
    document.querySelectorAll(".module .content .items .item").forEach((item) => {
      let upinfo = item.querySelector(".upinfo");
      if (!upinfo)
        return;
      if ((upinfo.textContent?.trim() ?? "").startsWith("全")) {
        let target = item;
        if (target)
          target.classList.add("item--completed");
        else
          console.warn("未找到掛載樣式的目標元素", item);
      }
    });
  }

  // src/movieffm/features/video/state.ts
  var VideoPlaybackState = Object.freeze({
    LOADING: "loading",
    LOADED: "loaded",
    PLAYING: "playing",
    PAUSED: "paused",
    ENDED: "ended",
    NO_VIDEO: "no-video"
  });
  function getVideoElement() {
    return document.querySelector("video.art-video");
  }
  function watchVideoState(onStateChange) {
    let EVENT_STATE_MAP = Object.freeze({
      canplay: VideoPlaybackState.LOADED,
      playing: VideoPlaybackState.PLAYING,
      pause: VideoPlaybackState.PAUSED,
      ended: VideoPlaybackState.ENDED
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
  var PLAYER_WRAPPER_SELECTOR = ".art-video-player", PLAYER_CONTROL_AREA_SELECTORS = [".art-control-progress", ".art-controls"];
  function rectsOverlap(a, b) {
    return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  }
  function getPlayerRect() {
    let player = document.querySelector(".art-video-player");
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
  var registeredOverlays = /* @__PURE__ */ new Map, lastPointerX = 0, lastPointerY = 0, hasPointerPosition = !1, isWatching = !1, pollTimer = null;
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
  function startWatching() {
    if (isWatching)
      return;
    isWatching = !0, document.addEventListener("mousemove", handlePointerMove), pollTimer = setInterval(refreshAllOverlays, 300);
  }
  function stopWatching() {
    if (!isWatching)
      return;
    if (isWatching = !1, document.removeEventListener("mousemove", handlePointerMove), pollTimer !== null)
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
    startWatching(), refreshAllOverlays();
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
  function applyCheckboxPlacement(overlay) {
    let controlAreaRect = getPlayerControlAreaRect(), defaultRect = getOverlayRectAtBottom(overlay, 16);
    if (controlAreaRect && rectsOverlap(defaultRect, controlAreaRect))
      overlay.style.bottom = window.innerHeight - controlAreaRect.top + 16 + "px";
    else
      overlay.style.bottom = "16px";
  }
  function resetCheckboxPlacement(overlay) {
    overlay.style.bottom = "";
  }
  var overlayPlacementController = {
    register: function registerOverlayPlacement(element) {
      watchOverlayState(element, applyCheckboxPlacement, resetCheckboxPlacement);
    },
    unregister: function unregisterOverlayPlacement(element) {
      unwatchOverlayState(element, applyCheckboxPlacement);
    }
  };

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
  var overlayVisibilityController = {
    register: function registerOverlayVisibility(element) {
      watchOverlayState(element, applyOverlayVisibility, resetOverlayVisibility);
    },
    unregister: function unregisterOverlayVisibility(element) {
      unwatchOverlayState(element, applyOverlayVisibility);
    }
  };

  // src/movieffm/features/player/source-navigation.ts
  var SOURCE_BUTTON_SELECTOR = "a.ctuijian", SOURCE_SELECTED_CLASS = "selected";
  function getSourceButtons() {
    return Array.from(document.querySelectorAll("a.ctuijian")).map((button, index) => ({
      index,
      selected: button.classList.contains("selected")
    }));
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
  function nextSequenceIndex(current, count) {
    if (current === -1 || count === 0)
      return -1;
    return (current + 1) % count;
  }
  function getNextEpisodeIndex() {
    let activeGroup = findActiveEpisodeGroup();
    return activeGroup ? nextSequenceIndex(activeGroup.activeIndex, activeGroup.buttonCount) : -1;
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
  function setEpisodeInfoPanelVisible(visible) {
    let panel = document.getElementById(EPISODE_INFO_PANEL_ID);
    if (panel)
      panel.style.display = visible ? "block" : "none";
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
    let currentEpisodeValue = createInfoRow("目前集數"), nextEpisodeValue = createInfoRow("下一集"), sourceNameValue = createInfoRow("片源");
    function updateEpisodeInfo() {
      currentEpisodeValue.textContent = getButtonName(getEpisodeButtonInActiveGroup(getCurrentEpisodeIndex())), nextEpisodeValue.textContent = getButtonName(getEpisodeButtonInActiveGroup(getNextEpisodeIndex())), sourceNameValue.textContent = getButtonName(document.querySelector(SOURCE_BUTTON_SELECTOR + "." + SOURCE_SELECTED_CLASS));
    }
    document.body.appendChild(panel), updateEpisodeInfo(), overlayVisibilityController.register(panel);
    let classObserver = new MutationObserver(updateEpisodeInfo);
    return classObserver.observe(document.body, { attributes: !0, attributeFilter: ["class"], subtree: !0 }), {
      panel,
      dispose: function disposeEpisodeInfoPanel() {
        classObserver.disconnect(), overlayVisibilityController.unregister(panel), panel.remove();
      }
    };
  }

  // src/movieffm/features/player/auto-next-episode.ts
  var AUTO_NEXT_CONTROL_ID = "vsd-auto-next-control", AUTO_NEXT_COUNTDOWN_ID = "vsd-auto-next-countdown", AUTO_NEXT_COUNTDOWN_SECONDS = 10;
  function createAutoNextEpisodeControl() {
    if (document.getElementById(AUTO_NEXT_CONTROL_ID))
      return null;
    let countdownTimer = null, countdownDisplay = document.createElement("div");
    countdownDisplay.id = AUTO_NEXT_COUNTDOWN_ID, countdownDisplay.style.cssText = "position: fixed; right: 32px; top: 50%; transform: translateY(-50%); z-index: 10000; background: #ff3b30; color: #ffffff; font-size: 32px; font-weight: bold; padding: 24px 32px; border-radius: 8px; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35); text-align: center; user-select: none;", countdownDisplay.style.display = "none";
    let countdownText = document.createElement("span");
    countdownDisplay.appendChild(countdownText);
    let cancelButton = document.createElement("button");
    cancelButton.type = "button", cancelButton.textContent = "取消", cancelButton.style.cssText = "display: block; margin: 16px auto 0; padding: 8px 24px; font-size: 16px; font-weight: normal; background: #ffffff; color: #ff3b30; border: none; border-radius: 4px; cursor: pointer;", countdownDisplay.appendChild(cancelButton);
    let checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    let control = document.createElement("div");
    control.id = AUTO_NEXT_CONTROL_ID, control.style.cssText = "position: fixed; right: 16px; z-index: 9999; background: rgba(0, 0, 0, 0.75); color: #ffffff; padding: 8px 12px; border-radius: 4px; font-size: 14px; user-select: none;";
    let checkboxLabel = document.createElement("label");
    checkboxLabel.appendChild(checkbox), checkboxLabel.appendChild(document.createTextNode(" 播放結束後自動切換下一集")), control.appendChild(checkboxLabel), document.body.appendChild(control), document.body.appendChild(countdownDisplay), overlayPlacementController.register(control), overlayVisibilityController.register(control);
    function hideCountdown() {
      if (countdownTimer !== null)
        clearInterval(countdownTimer), countdownTimer = null;
      countdownDisplay.style.display = "none", setEpisodeInfoPanelVisible(!0);
    }
    function startCountdown() {
      hideCountdown();
      let remaining = AUTO_NEXT_COUNTDOWN_SECONDS;
      countdownText.textContent = remaining + " 秒後自動切換下一集", countdownDisplay.style.display = "block", setEpisodeInfoPanelVisible(!1), countdownTimer = setInterval(() => {
        if (remaining -= 1, remaining <= 0)
          hideCountdown(), clickEpisodeButtonInActiveGroup(getNextEpisodeIndex());
        else
          countdownText.textContent = remaining + " 秒後自動切換下一集";
      }, 1000);
    }
    cancelButton.addEventListener("click", hideCountdown), checkbox.addEventListener("change", () => {
      if (!checkbox.checked)
        hideCountdown();
    });
    let disposeWatch = watchVideoState((state) => {
      if (state === VideoPlaybackState.ENDED && checkbox.checked)
        startCountdown();
    });
    return {
      checkbox,
      dispose: function disposeAutoNextEpisode() {
        hideCountdown(), disposeWatch(), overlayPlacementController.unregister(control), overlayVisibilityController.unregister(control), control.remove(), countdownDisplay.remove();
      }
    };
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
    if (!await waitForSourceSwitch(targetSourceIndex) || episodeIndex === -1)
      return !1;
    let buttons = getEpisodeButtonsInActiveGroup();
    if (episodeIndex >= buttons.length)
      return !1;
    return buttons[episodeIndex].click(), !0;
  }
  function watchSourceClickKeepEpisode(onEpisodeRestored) {
    let handleClick = (event) => {
      if (!event.isTrusted || !(event.target instanceof Element))
        return;
      let button = event.target.closest(SOURCE_BUTTON_SELECTOR);
      if (!button)
        return;
      if (button.classList.contains(SOURCE_SELECTED_CLASS))
        return;
      let targetIndex = Array.from(document.querySelectorAll(SOURCE_BUTTON_SELECTOR)).indexOf(button);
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

  // src/movieffm/index.ts
  var LIST_ITEMS_SELECTOR = ".module .content .items";
  function setupCompletedItemsHighlight() {
    highlightCompletedItems();
    let container = document.querySelector(LIST_ITEMS_SELECTOR);
    if (!container)
      return;
    new MutationObserver(() => {
      highlightCompletedItems();
    }).observe(container, {
      childList: !0,
      subtree: !0
    });
  }
  function setupPlayerFeatures() {
    let mountPlayerFeatures = () => {
      createEpisodeInfoPanel(), createAutoNextEpisodeControl(), watchSourceClickKeepEpisode();
    };
    if (document.querySelector(PLAYER_WRAPPER_SELECTOR)) {
      mountPlayerFeatures();
      return;
    }
    let playerObserver = new MutationObserver(() => {
      if (!document.querySelector(PLAYER_WRAPPER_SELECTOR))
        return;
      playerObserver.disconnect(), mountPlayerFeatures();
    });
    playerObserver.observe(document.body, { childList: !0, subtree: !0 });
  }
  function main() {
    GM_addStyle(HIGHLIGHT_CSS), setupCompletedItemsHighlight(), setupPlayerFeatures();
  }
  main();
})();
