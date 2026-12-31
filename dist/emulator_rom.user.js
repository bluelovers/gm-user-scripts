// ==UserScript==
// @name        haiyong.site ROM 下載浮動區
// @namespace   bluelovers
// @version     2026-12-22
// @author      bluelovers
// @description haiyong.site 遊戲頁右側中間的透明浮動區，hover 顯示遊戲名稱與 ROM 下載連結。
// @homepage    https://github.com/bluelovers/gm-user-scripts
// @icon        https://www.google.com/s2/favicons?sz=64&domain=haiyong.site
// @updateURL   https://raw.githubusercontent.com/bluelovers/gm-user-scripts/v2-202608/dist/emulator_rom.user.js
// @downloadURL https://raw.githubusercontent.com/bluelovers/gm-user-scripts/v2-202608/dist/emulator_rom.user.js
// @match       https://*.haiyong.site/*
// ==/UserScript==
(() => {
  // src/lib/dom/dom.ts
  function GM_addStyle(css) {
    let style = document.createElement("style");
    style.textContent = css, (document.head || document.documentElement).appendChild(style);
  }

  // src/emulator_rom/features/rom-url.ts
  var GAME_PAGE_PATH_PREFIX = "/games/", PAGE_SCRIPT_FILENAME_PATTERN = /loadEvent\(\s*["']([^"']+)["']/;
  function decodePathSegment(segment) {
    try {
      return decodeURIComponent(segment);
    } catch {
      return segment;
    }
  }
  function getRomDirectoryName() {
    return location.pathname.split("/").filter(Boolean).at(-1) ?? "";
  }
  function buildRomFilenameFromDirectory() {
    return encodeURIComponent(decodePathSegment(getRomDirectoryName())) + ".gba";
  }
  function findRomFilenameInPageScript() {
    let scripts = document.querySelectorAll("script:not([src])");
    for (let script of scripts) {
      let match = script.textContent?.match(PAGE_SCRIPT_FILENAME_PATTERN);
      if (match?.[1])
        return match[1];
    }
    return null;
  }
  function resolveRomDownloadTarget() {
    let gameUrl = window.EJS_gameUrl;
    if (typeof gameUrl === "string" && gameUrl) {
      let romUrl = new URL(gameUrl, location.href);
      return {
        url: romUrl.href,
        filename: decodePathSegment(romUrl.pathname.split("/").pop() ?? "")
      };
    }
    let pageScriptFilename = findRomFilenameInPageScript();
    if (pageScriptFilename)
      return {
        url: new URL(pageScriptFilename, location.href).href,
        filename: pageScriptFilename
      };
    let romFilename = buildRomFilenameFromDirectory();
    return {
      url: new URL(romFilename, location.href).href,
      filename: romFilename
    };
  }
  function resolveGameName() {
    let directoryName = decodePathSegment(getRomDirectoryName());
    if (directoryName)
      return directoryName;
    let gameName = window.EJS_gameName;
    return typeof gameName === "string" ? gameName : "";
  }

  // src/emulator_rom/features/download-zone.ts
  var ROM_DOWNLOAD_ZONE_ID = "emulator-rom-download-zone", ROM_DOWNLOAD_ZONE_CSS = `
	#${ROM_DOWNLOAD_ZONE_ID} {
		position: fixed;
		right: 8px;
		top: 50%;
		transform: translateY(-50%);
		z-index: 10000;
		padding: 10px 14px;
		background: rgba(0, 0, 0, 0.75);
		border-radius: 8px;
		font-size: 16px;
		line-height: 1.5;
		opacity: 0;
		transition: opacity 0.25s ease;
	}
	#${ROM_DOWNLOAD_ZONE_ID}:hover {
		opacity: 1;
	}
	#${ROM_DOWNLOAD_ZONE_ID} > span {
		display: block;
		max-width: 260px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: #ffffff;
		font-size: 14px;
		margin-bottom: 4px;
	}
	#${ROM_DOWNLOAD_ZONE_ID} > a {
		color: #ffffff;
		text-decoration: underline;
		white-space: nowrap;
	}
	#${ROM_DOWNLOAD_ZONE_ID} > a:not([href]) {
		color: #999999;
		text-decoration: none;
		cursor: default;
	}
`;
  function createRomDownloadZone() {
    if (document.getElementById(ROM_DOWNLOAD_ZONE_ID))
      return null;
    let zone = document.createElement("div");
    zone.id = ROM_DOWNLOAD_ZONE_ID;
    let gameNameText = document.createElement("span");
    zone.appendChild(gameNameText);
    let downloadLink = document.createElement("a");
    return downloadLink.textContent = "下載 ROM", zone.appendChild(downloadLink), zone.addEventListener("mouseenter", function refreshRomDownloadTarget() {
      let gameName = resolveGameName(), downloadTarget = resolveRomDownloadTarget();
      gameNameText.textContent = gameName, gameNameText.title = gameName, downloadLink.href = downloadTarget.url, downloadLink.setAttribute("download", downloadTarget.filename);
    }), document.body.appendChild(zone), zone;
  }

  // src/emulator_rom/features/list-open-in-new-tab.ts
  var LINK_TARGET = "_blank", LINK_REL = "noopener";
  function openGameListLinksInNewTab() {
    document.querySelectorAll("a[href]").forEach((link) => {
      let rawHref = link.getAttribute("href");
      if (!rawHref || rawHref.startsWith("#"))
        return;
      let linkUrl = new URL(link.href);
      if (!linkUrl.pathname.startsWith(GAME_PAGE_PATH_PREFIX))
        return;
      link.target = LINK_TARGET, link.rel = LINK_REL;
      let thumbnailAlt = link.querySelector("img[alt]")?.alt, directoryName = linkUrl.pathname.split("/").filter(Boolean).pop() ?? "", fullName = thumbnailAlt || decodePathSegment(directoryName);
      if (fullName) {
        let titleHost = link.closest(".card") ?? link;
        titleHost.title = fullName;
      }
    });
  }

  // src/emulator_rom/index.ts
  function main() {
    if (openGameListLinksInNewTab(), !location.pathname.startsWith(GAME_PAGE_PATH_PREFIX))
      return;
    GM_addStyle(ROM_DOWNLOAD_ZONE_CSS), createRomDownloadZone();
  }
  main();
})();
