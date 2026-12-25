'use strict';

const $ = selector => document.querySelector(selector);
const icon = name => `<svg aria-hidden="true"><use href="#${name}"/></svg>`;
const publicSite = $('link[rel=canonical]').href;
const local = ['127.0.0.1', 'localhost'].includes(location.hostname);
const dialog = $('dialog');
const panel = $('#panel');
const burger = $('#burger');
const dateFormat = new Intl.DateTimeFormat('ru', {day:'numeric', month:'long', year:'numeric'});
const dateLabel = day => dateFormat.format(new Date(day+'T12:00:00')).replace(/\s*г\.$/, '');
const normalize = text => text.toLowerCase().replaceAll('ё','е');
const matches = (text, query) => normalize(query.trim()).split(/\s+/).every(word => normalize(text).includes(word));
const fixMatches = (fix, query) => matches([fix.title,fix.topic,fix.version,fix.summary,fix.detail].join(' '),query);

function showTactic(index) {
  const item = tactics[index];
  for (const [i, button] of [...$('.tabs').children].entries()) button.setAttribute('aria-pressed',i===index);
  $('#case').innerHTML = `<h3>${item.action}</h3><p>${item.lead}</p><p class="hint">${item.tip}</p>`;
}
tactics.forEach((item, index) => {
  const button = document.createElement('button');
  button.textContent = item.label;
  button.onclick = () => showTactic(index);
  $('.tabs').append(button);
});
showTactic(0);

function meta(fix) {
  return `<div class="meta"><time datetime="${fix.date}">${dateLabel(fix.date)}</time><span>${fix.version}</span></div>`;
}
function fixLink(fix, compact = false) {
  return `<a href="#post/${fix.id}" class="fix ${compact ? 'compact' : ''}">
    <img src="images/${fix.image}" loading="lazy" alt="">
    <div>${meta(fix)}<h3>${fix.title}</h3>${compact ? '' : '<p>'+fix.summary+'</p>'}</div>
    ${icon('arrow')}</a>`;
}
$('#highlights').innerHTML = fixes.slice(0,3).map(f => fixLink(f,true)).join('');

const query = $('#query-fixes');
const topic = $('#topic');
const order = $('#order');
const topics = new Set(fixes.map(f => f.topic));
for (const name of [...topics].sort((a,b) => a.localeCompare(b,'ru'))) topic.add(new Option(name,name));
function renderBlog() {
  const q = query.value.trim();
  const exact = fixes.some(f => f.version === q);
  const items = fixes.filter(f => (!topic.value || topic.value === f.topic || (f.id==='interface' && topic.value==='Create'))
    && (exact ? f.version === q : fixMatches(f,q)));
  if (order.value==='first') items.reverse();
  $('#total').textContent = 'Исправления · ' + items.length + ' из ' + fixes.length;
  $('#clear').hidden = !q && !topic.value && order.value==='recent';
  $('#entries').innerHTML = items.map(f=>fixLink(f)).join('') || '<p class="empty">Ничего не найдено. Измените запрос или выберите другой раздел.</p>';
}
query.oninput = topic.onchange = order.onchange = renderBlog;
function resetBlog() {
  query.value = topic.value = '';
  order.value = 'recent';
  renderBlog();
}
$('#clear').onclick = () => { resetBlog(); query.focus(); };
resetBlog();

function enableSharing(button, hash) {
  const url = new URL(hash, publicSite).href;
  const initial = button.innerHTML;
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(url);
      button.innerHTML = icon('tick') + 'Ссылка скопирована';
      setTimeout(() => {button.innerHTML = initial;},2200);
    } catch {
      const field = document.createElement('input');
      field.readOnly = true;
      field.value = url;
      field.setAttribute('aria-label','Публичная ссылка');
      button.replaceWith(field);
      field.select();
    }
  };
}
function renderArticle(fix) {
  const comparison = fix.id === 'weapons' ? `
    <figure><img src="images/delta.png" alt="Метка прицела видна на фоне мишени"><figcaption>Прицел Delta на M4A1 после исправления.</figcaption></figure>
    <details><summary>До исправления</summary><figure><img src="images/delta-before.png" alt="Часть модели перекрывает прицел" loading="lazy"></figure></details>` : '';
  const route = {flora:['map','Открыть карту «Кольца»'],weapons:['wiki/weapons','Справочник по оружию'],beta:['wiki/armor','Броня и защита']}[fix.id];
  $('#article').innerHTML = `
    <div class="story-bar"><a href="#blog" class="more">${icon('arrow')} Все исправления</a>
      <button class="more" id="copy-url">${icon('copy')}Копировать ссылку</button></div>
    <div class="eyebrow">${fix.topic}</div><h1 class="display" tabindex="-1">${fix.title}</h1>
    ${meta(fix)}
    <img class="story-img" src="images/${fix.image}" alt="">
    <p>${fix.summary}</p>${fix.detail ? '<p>'+fix.detail+'</p>' : ''}
    ${comparison}
    ${route ? `<a class="more related" href="#${route[0]}">${route[1]}${icon('arrow')}</a>` : ''}`;
  enableSharing($('#copy-url'),'#post/'+fix.id);
  $('#article h1').focus({preventScroll:true});
}

function search() {
  const links = [
    ['hive','Как ИИ управляет заражением','улей spore brain заражение нейросеть осада сервер CUDA тактика аэростат баррикада дорога'],
    ['map','Интерактивная карта «Кольца»','rings карта мира 4923 город промзона'],
    ['map/hive','Ядро улья на карте','споры заражение очаг север'],
    ['map/spawn','Точка появления','спавн старт'],
    ['wiki','Вики FERRO','руководство схемы рецепты'],
    ['wiki/armor','Броня и защита','снаряжение плитоноска броня'],
    ['wiki/packs','Рюкзаки','снаряжение инвентарь'],
    ['wiki/pouches','Подсумки','снаряжение магазины'],
    ['wiki/weapons','Оружие Point Blank','арсенал крафт прицелы'],
    ['wiki/create','Производство Create','сырьё сталь материалы оружие механизмы'],
    ['blog','Девблог','история версии исправления бета']
  ];
  panel.innerHTML = '<input id="query" type="search" aria-label="Поиск по сайту" placeholder="Например, улей или снаряжение" autocomplete="off"><div id="results"></div>';
  const input = $('#query');
  input.oninput = () => {
    const q = input.value.trim();
    const pages = links.filter(a => matches(a.slice(1).join(' '),q))
      .map(([id,title]) => `<a class="search-link" href="#${id}">${title}${icon('arrow')}</a>`);
    const hits = q ? fixes.filter(f => fixMatches(f,q)).map(f => fixLink(f,true)) : [];
    $('#results').innerHTML = pages.join('') + hits.join('') || '<p class="empty">Ничего не найдено.</p>';
  };
  input.onkeydown = e => { if(e.key==='Enter') $('#results a')?.click(); };
  input.oninput();
  input.focus();
}

async function downloads() {
  panel.innerHTML = '<p>Проверяем файлы…</p>';
  try {
    const response = await fetch(local ? '/downloads/info' : 'release.json');
    if (!response.ok) throw new Error();
    const info = await response.json();
    if (dialog.dataset.view !== 'downloads') return;
    const descriptions = local ? [
      ['friend','Сборка для друга','Лаунчер, Java 21 и профиль сборки в ZIP.'],
      ['server','Серверная сборка','Выделенный сервер для Windows x64. Требуется Java 21.'],
      ['launcher','Лаунчер','Положите FERRO.exe рядом с папкой FERRO-runtime и файлом .mrpack.']
    ] : [['friend','Скачать бету FERRO','ZIP с лаунчером, Java 21 и профилем клиента.']];
    const size = n => n >= 1e9 ? (n/1e9).toLocaleString('ru',{maximumFractionDigits:2})+' ГБ' : Math.round(n/1e6)+' МБ';
    panel.innerHTML = `
      <div class="eyebrow">Бета-версия · ${info.version}</div>
      <p>На этой странице доступна предыдущая бета для Windows x64. Карта «Кольца» и возможности ИИ описаны для релиза 1.0. Для подключения к серверу выбирайте клиент той же версии.</p>
      ${descriptions.map(([key,title,description]) => info[key] ?
        `<a class="package" href="${local ? '/downloads/'+key : info.url}" download>
          <div><strong>${title}</strong><small>${description}</small></div>
          <span>${size(info[key])}</span>${icon('download')}</a>` :
        `<p>${title} · файл отсутствует</p>`).join('')}
      <h3>Как запустить</h3>
      <p>Распакуйте ZIP в отдельную папку. Для первой установки импортируйте файл .mrpack в Modrinth App, войдите в свой аккаунт Minecraft и запустите профиль FERRO. Если FERRO уже установлена, откройте FERRO.exe.</p>
      <p class="small">Нужны Minecraft Java Edition 1.21.1 и интернет для загрузки модов.</p>
      <button class="more share" id="share-download">${icon('copy')}Скопировать ссылку на публичную бету</button>`;
    enableSharing($('#share-download'),'#install');
  } catch {
    if (dialog.dataset.view==='downloads') panel.innerHTML = '<p>Список файлов недоступен. <a class="more" href="https://github.com/zxsempxi/FERRO/releases/tag/friend-v1.1.0-beta.4">Открыть бету на GitHub</a></p>';
  }
}
function showDialog(view) {
  dialog.dataset.view = view;
  $('#dialog-title').textContent = view==='searchbox' ? 'Поиск по сайту' : 'Скачать бету';
  panel.replaceChildren();
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  if (view==='searchbox') return search();
  $('#dismiss').focus();
  downloads();
}
function menu(open) {
  $('#navigation').classList.toggle('expanded',open);
  burger.setAttribute('aria-expanded',open);
  burger.querySelector('use').setAttribute('href', open ? '#close' : '#menu');
}
burger.onclick = () => menu(burger.getAttribute('aria-expanded')!=='true');
$('#dismiss').onclick = () => dialog.close();
dialog.onclose = () => {
  if (!dialog.open && location.hash==='#install') history.replaceState(null,'','#home');
};
dialog.onclick = e => {
  if (e.target!==dialog) return;
  const r = dialog.getBoundingClientRect();
  if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) dialog.close();
};
const wikiTopics = ['weapons','parts','create','packs','pouches','armor','keys','ammo','magazines','workshop','loading','bench','cbc','faq'];
function route() {
  dialog.close();
  menu(false);
  const [section,id] = location.hash.slice(1).split('/');
  const fix = fixes.find(f => (section==='post' && f.id===id) || (section==='versions' && f.version===id));
  const redirects = {spore:'hive', light:'equipment', walker:'wiki/create', create:'wiki/create'};
  if(section==='post' && !fix && Object.hasOwn(redirects,id)) {
    history.replaceState(null,'','#'+redirects[id]);
    return route();
  }
  const page = fix ? 'article' : ['blog','versions','post','content'].includes(section) ? 'blog' :
    ['wiki','map'].includes(section) ? section : 'home';
  document.querySelectorAll('main > [id]').forEach(el => {el.hidden = el.id!==page;});
  document.querySelectorAll('nav a').forEach(el => {
    if (el.hash==='#'+(fix ? 'blog':page)) el.setAttribute('aria-current','page');
    else el.removeAttribute('aria-current');
  });
  document.title = fix ? fix.title+' — FERRO' : 'FERRO — '+{home:'Релиз 1.0',wiki:'Вики',map:'Карта мира «Кольца»',blog:'Девблог'}[page];
  const frame = $('#'+page+' iframe');
  $('footer').hidden = Boolean(frame);
  if (frame) {
    const allowed = page==='map' ? ['spawn','hive'] : wikiTopics;
    const src = page+'.html?v=rings10'+(allowed.includes(id) ? '#'+id : '');
    if (frame.getAttribute('src')!==src) frame.src = src;
  }
  if (fix) renderArticle(fix);
  if (page==='home' && ['equipment','hive','world'].includes(section)) $('#'+section).scrollIntoView();
  else window.scrollTo(0,0);
  if (section==='install') showDialog('downloads');
}
document.addEventListener('click', e => {
  if (!burger.contains(e.target) && burger.getAttribute('aria-expanded')==='true') menu(false);
  const control = e.target.closest('[data-dialog]');
  if (control) showDialog(control.dataset.dialog);
  const link = e.target.closest('a[href^="#"]');
  if (link) {
    dialog.close();
    if (link.hash===location.hash) { e.preventDefault(); route(); }
  }
});
document.addEventListener('keydown', e => {
  if (e.key==='Escape' && burger.getAttribute('aria-expanded')==='true') {menu(false);burger.focus();}
  if (e.key==='/' && !dialog.open && !e.target.matches('input, textarea, select') && !e.ctrlKey && !e.altKey && !e.metaKey) {
    e.preventDefault();
    menu(false);
    showDialog('searchbox');
  }
});
addEventListener('hashchange', route);
route();
