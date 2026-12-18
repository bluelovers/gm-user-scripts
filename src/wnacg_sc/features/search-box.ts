
/**
 * 索引頁搜尋框 (Search Box)
 *
 * 站方清單頁自帶 `#album_search` 表單（GET /search/，欄位 q，隱藏參數 f / s / syn），
 * 但相簿詳情頁 (photos-index) 僅預留空的 `.cc.filter` 容器；
 * 此處偵測空容器並注入結構一致的表單，樣式沿用站方 `.search` CSS。
 */
export function mainIndexSearchBox(): void
{
	const filter = document.querySelector('.cc.filter');

	/** 無預留容器，或站方已自帶表單（如清單頁）時跳過 */
	if (!filter || filter.children.length)
	{
		return;
	}

	const search = document.createElement('div');
	search.className = 'search';

	const form = document.createElement('form');
	form.id = 'album_search q-form';
	form.action = '/search/';
	form.method = 'get';

	const inputAppend = document.createElement('div');
	inputAppend.id = 'q-input';
	inputAppend.className = 'input-append';

	const query = document.createElement('input');
	query.type = 'text';
	query.name = 'q';
	query.className = 'search-query tips ui-autocomplete-input';
	query.title = '搜索漫畫';
	query.placeholder = '搜索漫畫';
	query.autocomplete = 'off';
	inputAppend.appendChild(query);

	// 站方表單的隱藏預設參數，結構照抄清單頁的 #album_search
	const filterAll = document.createElement('input');
	filterAll.type = 'radio';
	filterAll.name = 'f';
	filterAll.value = '_all';
	filterAll.checked = true;
	filterAll.style.display = 'none';
	inputAppend.appendChild(filterAll);

	const sortBy = document.createElement('input');
	sortBy.name = 's';
	sortBy.value = 'create_time_DESC';
	sortBy.style.display = 'none';
	inputAppend.appendChild(sortBy);

	const syn = document.createElement('input');
	syn.name = 'syn';
	syn.value = 'yes';
	syn.style.display = 'none';
	inputAppend.appendChild(syn);

	const button = document.createElement('button');
	button.setAttribute('type', '');
	button.setAttribute('name', '');
	inputAppend.appendChild(button);

	form.appendChild(inputAppend);
	search.appendChild(form);
	filter.appendChild(search);
}
