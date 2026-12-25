'use strict';

const $ = selector => document.querySelector(selector);
const icon = name => `<svg aria-hidden="true"><use href="#${name}"/></svg>`;
const dateFormat = new Intl.DateTimeFormat('ru', {day: 'numeric', month: 'long', year: 'numeric'});
const dateLabel = date => dateFormat.format(new Date(date + 'T12:00:00')).replace(/\s*г\.$/, '');
const timestamp = date => `<time datetime="${date}">${dateLabel(date)}</time>`;
const categories = {'Обновления': 'layers', 'Механики': 'cube', 'Снаряжение': 'crosshair'};
const tag = p => `<span class="tag">${icon(categories[p.category])}${p.category}</span>`;
const postById = id => posts.find(p => p.id === id);
const dialog = $('dialog');
const panel = $('#panel');
const burger = $('#burger');
const hero = $('.hero');
const local = ['127.0.0.1', 'localhost'].includes(location.hostname);
const publicSite = $('link[rel="canonical"]').href;
let slide = 0;

// The carousel only changes in response to an explicit action.
$('.markers').innerHTML = featured.map((item, index) =>
  `<button data-index="${index}" aria-label="${postById(item.id).title}"></button>`
).join('');

function showSlide(index) {
  slide = (index + featured.length) % featured.length;
  const item = featured[slide];
  const post = postById(item.id);
  const image = hero.querySelector('.key-art');
  if (image.getAttribute('src') !== `images/${item.id}.png`) {
    image.style.animation = 'none';
    image.onload = () => { image.style.animation = 'reveal .3s ease-out'; };
    image.src = `images/${item.id}.png`;
  }
  hero.dataset.slide = item.id;
  $('.hero .overline time').outerHTML = timestamp(post.date);
  $('.feature h1').innerHTML = `${item.heading} <span>${item.accent}</span>`;
  $('.feature p').textContent = item.intro;
  $('.hero .read').href = `#post/${post.id}`;
  for (const button of $('.markers').children) {
    button.setAttribute('aria-pressed', Number(button.dataset.index) === slide);
  }
}
showSlide(0);
$('#prev-slide').onclick = () => showSlide(slide - 1);
$('#next-slide').onclick = () => showSlide(slide + 1);
$('.markers').onclick = e => {
  const button = e.target.closest('button');
  if (button) showSlide(Number(button.dataset.index));
};
hero.onkeydown = e => {
  if (e.key === 'ArrowLeft') showSlide(slide - 1);
  if (e.key === 'ArrowRight') showSlide(slide + 1);
};
let swipeStart;
hero.addEventListener('touchstart', e => { swipeStart = e.touches[0]; }, {passive: true});
hero.addEventListener('touchend', e => {
  if (!swipeStart) return;
  const dx = swipeStart.clientX - e.changedTouches[0].clientX;
  const dy = swipeStart.clientY - e.changedTouches[0].clientY;
  if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 1.5)) showSlide(slide + Math.sign(dx));
  swipeStart = undefined;
}, {passive: true});

function renderFeed(category) {
  for (const button of $('#blog .filters').children) {
    button.setAttribute('aria-pressed', button.textContent === category);
  }
  $('#blog .grid').innerHTML = posts.filter(p => category === 'Все' || p.category === category)
    .map(p => `
      <a class="card" href="#post/${p.id}">
        <div class="art"><img src="images/${p.id}.png" loading="lazy" alt="">${tag(p)}</div>
        <div class="card-text">
          <div class="meta">${icon('calendar')}${timestamp(p.date)} <span class="card-version">${p.version}</span></div>
          <h3>${p.title}</h3>
          <p>${p.teaser}</p>
        </div>
      </a>`).join('');
}
$('#blog .filters').innerHTML = ['Все', ...Object.keys(categories)].map(c => `<button>${c}</button>`).join('');
$('#blog .filters').onclick = event => {
  if (event.target.matches('button')) renderFeed(event.target.textContent);
};
renderFeed('Все');

const distance = $('#distance');
function estimate() {
  const ticks = Number($('.estimate [aria-pressed=true]').dataset.speed);
  const blocks = Number(distance.value);
  const seconds = blocks * ticks / 20;
  const form = new Intl.PluralRules('ru').select(blocks);
  $('#blocks').textContent = blocks + ' ' + ({one: 'блок', few: 'блока', many: 'блоков'})[form];
  $('#duration').textContent = Math.floor(seconds/60) + ' мин ' + seconds % 60 + ' с';
}
distance.addEventListener('input', estimate);
const modes = document.querySelectorAll('.estimate button');
for (const mode of modes) {
  mode.onclick = () => {
    for (const button of modes) button.setAttribute('aria-pressed', button === mode);
    estimate();
  };
}
estimate();

function nav(open) {
  $('#navigation').classList.toggle('expanded', open);
  burger.setAttribute('aria-expanded', open);
  burger.querySelector('use').setAttribute('href', open ? '#close' : '#menu');
}
burger.onclick = () => nav(burger.getAttribute('aria-expanded') === 'false');

function renderArticle(post) {
  const related = posts[(posts.indexOf(post) + 1) % posts.length];
  $('#article').innerHTML = `
    <div class="reading">
      <div class="story-bar">
        <a class="text-action" href="#content">${icon('prev')}Все записи</a>
        <button class="text-action" id="copy-url" aria-live="polite">${icon('copy')}Копировать ссылку</button>
      </div>
      <div class="article-head">
        ${tag(post)}
        <h1 tabindex="-1">${post.title}</h1>
        <div class="meta">${timestamp(post.date)}<span>FERRO ${post.version}</span></div>
      </div>
      <img class="cover" src="images/${post.id}.png" alt="">
      <div class="prose">${post.body}</div>
      <div class="story-end">
        <a href="#post/${related.id}"><small>Читайте также</small>${related.title}</a>
        <button class="button" data-dialog="downloads">${icon('download')}Скачать сборку</button>
      </div>
    </div>`;
  enableSharing($('#copy-url'), '#post/' + post.id);
}

function enableSharing(copy, hash) {
  const url = new URL(hash, publicSite).href;
  const initial = copy.innerHTML;
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(url);
      copy.innerHTML = icon('tick') + 'Ссылка скопирована';
      setTimeout(() => { copy.innerHTML = initial; }, 2200);
    } catch {
      const field = document.createElement('input');
      field.readOnly = true;
      field.value = url;
      field.setAttribute('aria-label', 'Публичная ссылка');
      copy.replaceWith(field);
      field.select();
    }
  };
}

const normalize = text => text.toLowerCase().replaceAll('ё', 'е');
const journalQuery = $('#journal-query');
const journalSection = $('#journal-section');
const journalOrder = $('#journal-order');
const latest = releaseNotes[0];
$('#latest-release').href = '#versions/' + latest.version;
$('#latest-release').innerHTML = `${icon('layers')}<b>${latest.version}</b> <span>${latest.title}</span>`;
for (const name of [...new Set(releaseNotes.flatMap(r => r.sections))].sort((a,b) => a.localeCompare(b,'ru'))) {
  journalSection.add(new Option(name, name));
}
function releaseMatches(r, words) {
  const text = normalize([r.version, r.title, r.text, ...r.sections].join(' '));
  return words.every(w => text.includes(w));
}
function renderJournal() {
  const query = normalize(journalQuery.value.trim());
  const words = query.split(/\s+/);
  const exact = releaseNotes.find(r => r.version === query);
  const result = releaseNotes.filter(r =>
    (!journalSection.value || r.sections.includes(journalSection.value)) &&
    (exact ? r === exact : releaseMatches(r, words)));
  if (journalOrder.value === 'first') result.reverse();
  $('#journal-total').textContent = 'Выпуски · ' + result.length + ' из ' + releaseNotes.length;
  $('#journal-clear').hidden = !query && !journalSection.value && journalOrder.value === 'recent';
  $('#journal-entries').innerHTML = result.map(r => {
    const article = postById(r.article);
    return `<article class="change">
      <div class="change-version"><a href="#versions/${r.version}">${r.version}</a>${timestamp(r.date)}</div>
      <div class="change-content">
        <h2>${r.title}</h2>
        ${r.text.split('\n').map(line => `<p>${line}</p>`).join('')}
        <div class="change-links">
          <small>${r.sections.join(' · ')}</small>
          ${article ? `<a class="text-action" href="#post/${article.id}">${icon('book')}${article.title}</a>` : ''}
        </div>
      </div>
    </article>`;
  }).join('') || '<p class="journal-empty">Нет подходящих выпусков. Попробуйте другое слово или раздел.</p>';
}
function resetJournal(version = '') {
  journalQuery.value = version;
  journalSection.value = '';
  journalOrder.value = 'recent';
  renderJournal();
}
async function showPublishedVersion() {
  const link = $('#journal-package');
  if (!link.hidden) return;
  try {
    const response = await fetch(local ? '/downloads/info' : 'release.json');
    if (!response.ok) return;
    const info = await response.json();
    if (!info.friend || !info.version) return;
    link.textContent = 'Для скачивания доступна FERRO ' + info.version;
    link.hidden = false;
  } catch {
    // The local archive stays readable even when the download service is offline.
  }
}
function updateJournal() {
  if (location.hash.startsWith('#versions/')) history.replaceState(null, '', '#versions');
  renderJournal();
}
journalQuery.oninput = journalSection.onchange = journalOrder.onchange = updateJournal;
$('#journal-clear').onclick = () => {
  history.replaceState(null, '', '#versions');
  resetJournal();
  journalQuery.focus();
};

function route() {
  const post = posts.find(p => location.hash === '#post/' + p.id);
  dialog.close();
  nav(false);
  const section = location.hash.slice(1).split('/')[0];
  const page = post ? 'article' : section === 'content' ? 'blog' :
    ['wiki','map','blog','versions'].includes(section) ? section : 'home';
  for (const element of document.querySelectorAll('main > [id]')) element.hidden = element.id !== page;
  const tab = post || page === 'versions' ? 'blog' : page;
  for (const link of document.querySelectorAll('nav a')) {
    const active = link.hash === '#' + tab;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  const titles = {home: 'Выживание в Minecraft', wiki: 'Вики', blog: 'Девблог', versions: 'Журнал изменений', map: 'Карта мира Cities'};
  if (page === 'versions') {
    showPublishedVersion();
    const release = releaseNotes.find(r => location.hash === '#versions/' + r.version);
    resetJournal(release?.version);
    if (release) titles.versions = release.version + ' · ' + release.title;
  }
  document.title = post ? post.title + ' — FERRO' : 'FERRO — ' + titles[page];
  const frame = $('#' + page + ' iframe');
  $('footer').hidden = Boolean(frame);
  if (frame) {
    const topic = location.hash === '#wiki/weapons' ? '#weapons' : '';
    const src = frame.dataset.src + topic;
    if (frame.getAttribute('src') !== src) frame.src = src;
  }
  if (post) {
    renderArticle(post);
    $('#article h1').focus({preventScroll: true});
    window.scrollTo(0, 0);
  } else if (location.hash === '#content' || location.hash === '#equipment') {
    $(location.hash).scrollIntoView();
  } else {
    if (location.hash === '#blog') showSlide(0);
    window.scrollTo(0, 0);
    if (location.hash === '#install') showDialog('downloads');
  }
}
addEventListener('hashchange', route);
dialog.addEventListener('close', () => {
  if (!dialog.open && location.hash === '#install') history.replaceState(null, '', '#home');
});
route();

function entryLink(p) {
  return `<a href="#post/${p.id}" class="result">
    <img src="images/${p.id}.png" alt="">
    <div><small>${dateLabel(p.date)} · ${p.version}</small><strong>${p.title}</strong></div>
  </a>`;
}

// Search a plain text copy, including the body without markup.
const index = posts.map(p => {
  const template = document.createElement('template');
  template.innerHTML = p.body;
  return normalize([p.title,p.teaser,p.version,p.category,template.content.textContent].join(' '));
});

function search() {
  panel.innerHTML = `<input id="query" type="search" aria-label="Поиск по сайту" placeholder="Раздел, механика или версия" autocomplete="off">
    <div id="results" aria-live="polite"></div>`;
  const input = $('#query');
  input.oninput = () => {
    const words = normalize(input.value.trim()).split(/\s+/);
    const matches = posts.filter((post, i) => words.every(word => index[i].includes(word)));
    const pages = [
      ['wiki', 'Вики FERRO', 'оружие создание крафт схемы рецепты', 'weapons'],
      ['versions', 'Журнал изменений', 'выпуски версии обновления', 'create'],
      ['map', 'Карта мира Cities', 'города станции лагеря координаты карта', 'beta'],
      ['equipment', 'Снаряжение FERRO', 'плитоноска шлем подсумки рюкзак', 'equipment'],
      ['blog', 'Девблог', 'история версии', 'create']
    ];
    const links = pages.filter(([,title,description]) => words.every(w => normalize(title+' '+description).includes(w)))
      .map(([id,title,,image]) => `<a href="#${id}" class="result"><img src="images/${image}.png" alt=""><strong>${title}</strong></a>`);
    const releases = input.value.trim() ? releaseNotes.filter(r => releaseMatches(r, words))
      .map(r => `<a class="result" href="#versions/${r.version}"><div><small>${r.version} · ${dateLabel(r.date)}</small><strong>${r.title}</strong></div></a>`) : [];
    $('#results').innerHTML = links.join('') + matches.map(p => entryLink(p)).join('') + releases.join('') || '<p>Ничего не нашлось. Попробуйте другое слово или номер версии.</p>';
  };
  input.onkeydown = e => {
    if (e.key === 'Enter') $('#results a')?.click();
  };
  input.oninput();
  input.focus();
}

async function showDownloads() {
  panel.innerHTML = '<p>Проверяем файлы выпуска…</p>';
  try {
    const response = await fetch(local ? '/downloads/info' : 'release.json');
    if (!response.ok) throw new Error();
    const info = await response.json();
    if (dialog.dataset.view !== 'downloads') return;
    const note = releaseNotes.find(item => item.version === info.version);
    const descriptions = info.guest ? [
      ['friend', 'Скачать FERRO', 'ZIP с лаунчером, профилем сборки и Java 21']
    ] : [
      ['friend', 'Сборка для друга', 'Комплект для игры с лаунчером и профилем. Распакуйте ZIP в отдельную папку.'],
      ['server', 'Серверная сборка', 'Сервер с готовым миром Cities. Потребуется Java 21 x64.'],
      ['launcher', 'Лаунчер', 'Только FERRO.exe. Для запуска рядом нужны папка FERRO-runtime и файл сборки .mrpack.']
    ];
    const format = size => size >= 1e9 ? (size/1e9).toLocaleString('ru', {maximumFractionDigits: 2}) + ' ГБ' : Math.round(size/1e6) + ' МБ';
    panel.innerHTML = `
      <p class="subtle">FERRO ${info.version} · Windows x64 · Minecraft 1.21.1</p>
      ${note ? `<p>${note.text}</p>` : ''}
      ${descriptions.map(([key,title,description]) => {
        const label = `<div><strong>${title}</strong><small>${description}</small></div>`;
        const href = local ? '/downloads/' + key : info.url;
        return info[key] ? `<a class="package" href="${href}" download>${label}<span class="size">${format(info[key])}</span>${icon('download')}</a>`
          : `<div class="package">${label}<small>Файл отсутствует</small></div>`;
      }).join('')}
      ${info.guest ? `
        <h3>Как запустить</h3>
        <p>Распакуйте ZIP в отдельную папку. На новом компьютере импортируйте файл FERRO-1.1-Beta.mrpack в Modrinth App, войдите в свой аккаунт Minecraft и запустите профиль FERRO.</p>
        <p>Если FERRO уже установлена, откройте FERRO.exe из распакованной папки. Нажмите «Подготовить сборку», если кнопка доступна, затем «Играть».</p>
        <p class="subtle">Понадобятся Minecraft Java Edition и интернет для загрузки модов.</p>`
        : '<p class="subtle">Перед обновлением сохраните копию мира. У клиента и сервера должна быть одна версия. Для загрузки дополнительных модов понадобится интернет.</p>'}
      <button class="text-action share" id="share-download">${icon('copy')}Копировать ссылку для друга</button>`;
    enableSharing($('#share-download'), '#install');
  } catch {
    if (dialog.dataset.view === 'downloads') {
      panel.innerHTML = local
        ? '<p>Не удалось проверить файлы выпуска. Откройте сайт через Start.cmd и повторите попытку.</p>'
        : '<p>Не удалось загрузить список файлов. Откройте <a class="text-action" href="https://github.com/zxsempxi/FERRO/releases">выпуски на GitHub</a>.</p>';
    }
  }
}

function showDialog(view) {
  const title = { searchbox: 'Поиск по сайту', downloads: 'Скачать сборку' };
  dialog.dataset.view = view;
  $('#dialog-title').innerHTML = '<i class="slash"></i>' + title[view];
  panel.replaceChildren();
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  if (view === 'searchbox') return search();
  $('#dismiss').focus();
  if (view === 'downloads') return showDownloads();
}
$('#dismiss').onclick = () => dialog.close();
dialog.onclick = e => {
  if (e.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
};
document.addEventListener('click', e => {
  if (!e.composedPath().includes(burger) && burger.getAttribute('aria-expanded') === 'true') nav(false);
  const control = e.target.closest('[data-dialog]');
  if (control) showDialog(control.dataset.dialog);
  const link = e.target.closest('a[href^="#"]');
  if (link) {
    dialog.close();
    if (link.hash === location.hash) route();
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') {
    nav(false);
    burger.focus();
  }
  if (e.key === '/' && !dialog.open && !e.target.matches('input, textarea, select') && !e.ctrlKey && !e.altKey && !e.metaKey) {
    e.preventDefault();
    nav(false);
    showDialog('searchbox');
  }
});
