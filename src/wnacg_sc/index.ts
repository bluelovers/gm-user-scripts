import { initReaderSettings, adblock, mainPhotoBody, mainImgList, mainViewportContent, mainIndex } from './features/features';

/**
 * 腳本入口
 */
function main(): void
{
	initReaderSettings();

	// 讓清單連結在新分頁開啟
	document.querySelectorAll('.gallary_item a').forEach((a) =>
	{
		(a as HTMLAnchorElement).target = '_blank';
	});

	// 去廣告 / 解除限制
	adblock();

	if (document.querySelector('#photo_body'))
	{
		mainPhotoBody();
	}
	else if (document.querySelector('#img_list'))
	{
		mainImgList();
	}
	else if (document.querySelector('#viewport #content'))
	{
		mainViewportContent();
	}
	else
	{
		mainIndex();
	}
}

main();
