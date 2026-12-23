import { SOURCE_LOAD_TIMEOUT_MS, evaluateSelectedSource, finalizeSourceBeforeSwitch } from './source-load-status.js';
import { getCurrentSourceIndex, getSourceButtons, shiftSequenceIndex } from './source-navigation.js';
import { switchSourceKeepEpisode } from './source-switch.js';

/** 自動切換分流控制項的唯一 ID：避免重複掛載 */
const AUTO_SOURCE_SWITCH_CONTROL_ID = 'vsd-auto-source-switch-control';

/** 片源區塊選擇器：站方片源分頁容器（.jujilist 內），控制項掛載於其上方 */
const SOURCE_TABS_SELECTOR = '.single_tabs';

/** 控制項樣式：置於片源區塊上方的行內工具列，配色沿用頁面繼承 */
const AUTO_SOURCE_SWITCH_STYLE = 'display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 8px 0; font-size: 14px; user-select: none;';

/** 切換按鈕樣式：行內工具列內的一般按鈕 */
const AUTO_SOURCE_SWITCH_BUTTON_STYLE = 'padding: 4px 10px; cursor: pointer;';

/**
 * 掛載控制項：置於片源區塊（.single_tabs）之前，使其位於片源按鈕上方；
 * 片源區塊尚未渲染時退回 document.body。
 *
 * @param control - 控制項元素
 */
function placeControlAboveSourceTabs(control: HTMLElement): void
{
	const sourceTabs = document.querySelector(SOURCE_TABS_SELECTOR);

	if (sourceTabs && sourceTabs.parentElement)
	{
		sourceTabs.parentElement.insertBefore(control, sourceTabs);

		return;
	}

	document.body.appendChild(control);
}

/**
 * 嘗試序列：由起點的下一個開始、不含起點本身，依循環序排至起點的前一個，
 * 使每個分流恰好嘗試一次（起點 4 → 5…結尾 → 1…3 後結束）。
 * 無選中分流（-1）時由第一個分流開始，包含全部分流。
 *
 * @param startIndex - 起點分流索引；-1 為無選中分流
 * @param count - 分流總數
 * @returns 待嘗試的分流索引序列
 */
function buildAttemptOrder(startIndex: number, count: number): number[]
{
	if (startIndex === -1)
	{
		return Array.from({ length: count }, (_, offset) => offset);
	}

	return Array.from({ length: Math.max(count - 1, 0) }, (_, offset) => shiftSequenceIndex(startIndex, count, offset + 1));
}

/**
 * 自動切換分流控制項：由目前分流位置的下一個開始，往後逐一嘗試切換，
 * 每個分流等待載入判定（SOURCE_LOAD_TIMEOUT_MS，以影片時間長度可取得為成功），
 * 載入成功即停止；一輪（其餘每個分流各嘗試一次）結束仍未成功亦停止，
 * 除非使用者再次按下按鈕重新開始一輪。
 *
 * 每次切換沿用 switchSourceKeepEpisode 恢復相同集數；
 * 載入狀態邊框由 source-load-status 統一檢查與套用。
 */
export function createAutoSourceSwitchControl(): void
{
	/** 避免重複掛載：頁面上已存在控制項時不再建立 */
	if (document.getElementById(AUTO_SOURCE_SWITCH_CONTROL_ID))
	{
		return;
	}

	const control = document.createElement('div');
	control.id = AUTO_SOURCE_SWITCH_CONTROL_ID;
	control.style.cssText = AUTO_SOURCE_SWITCH_STYLE;

	const toggleButton = document.createElement('button');
	toggleButton.type = 'button';
	toggleButton.textContent = '自動切換分流';
	toggleButton.style.cssText = AUTO_SOURCE_SWITCH_BUTTON_STYLE;

	const statusText = document.createElement('span');

	control.appendChild(toggleButton);
	control.appendChild(statusText);
	placeControlAboveSourceTabs(control);

	let isRunning = false;

	/** 更新狀態文字 */
	function setStatus(message: string): void
	{
		statusText.textContent = message;
	}

	/** 停止自動切換並還原按鈕文字（狀態文字由呼叫端決定） */
	function stop(): void
	{
		isRunning = false;
		toggleButton.textContent = '自動切換分流';
	}

	/**
	 * 自動切換主流程：由目前分流位置的下一個開始逐一嘗試，
	 * 每個分流切換後等待載入判定，成功即停止並顯示結果；
	 * 一輪嘗試（其餘每個分流各一次）結束仍未成功亦停止。
	 */
	async function runAutoSwitch(): Promise<void>
	{
		const sourceCount = getSourceButtons().length;

		if (sourceCount === 0)
		{
			setStatus('找不到分流');
			stop();

			return;
		}

		const attemptOrder = buildAttemptOrder(getCurrentSourceIndex(), sourceCount);

		/** 僅剩目前分流：無可嘗試目標，直接停止 */
		if (attemptOrder.length === 0)
		{
			setStatus('沒有其他可切換的分流');
			stop();

			return;
		}

		for (let position = 0; position < attemptOrder.length && isRunning; position += 1)
		{
			const targetIndex = attemptOrder[position];

			setStatus('切換分流 ' + (targetIndex + 1) + '/' + sourceCount + '（' + (position + 1) + '/' + attemptOrder.length + '）');

			/** 程式觸發的切換不經點擊監聽，須於換位選中態前收束前一片源狀態並取消其評估 */
			finalizeSourceBeforeSwitch();

			await switchSourceKeepEpisode(targetIndex);

			if (!isRunning)
			{
				break;
			}

			setStatus('等待分流 ' + (targetIndex + 1) + '/' + sourceCount + ' 載入…');

			const loaded = await evaluateSelectedSource(targetIndex, SOURCE_LOAD_TIMEOUT_MS);

			if (!isRunning)
			{
				break;
			}

			if (loaded)
			{
				setStatus('載入成功');
				stop();

				return;
			}

			setStatus('分流 ' + (targetIndex + 1) + '/' + sourceCount + ' 載入逾時');
		}

		/** 使用者中途停止時維持「已停止」狀態文字，不覆蓋為結束訊息 */
		if (isRunning)
		{
			setStatus('所有分流皆未載入成功');
			stop();
		}
	}

	toggleButton.addEventListener('click', () =>
	{
		if (isRunning)
		{
			stop();
			setStatus('已停止');

			return;
		}

		isRunning = true;
		toggleButton.textContent = '停止自動切換';
		void runAutoSwitch();
	});
}
