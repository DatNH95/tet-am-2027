const params = new URLSearchParams(location.search);
const folderTitles = { all: 'Tin tức', 'giao-thong': 'Giao thông', 'tet-viet': 'Tết Việt muôn phương', 'cam-nang': 'Cẩm nang Tết', multimedia: 'Multimedia', photo: 'Ảnh', video: 'Video', podcast: 'Podcast' };
const category = Object.hasOwn(folderTitles, params.get('category')) ? params.get('category') : 'all';
const folderHeading = document.querySelector('#folder-title');
const cards = [...document.querySelectorAll('.folder-top article[data-category], #folder-news-feed article[data-category]')];
const folderTop = document.querySelector('.folder-top');
const folderTopLead = document.querySelector('.folder-top-lead');
const folderTopSupport = document.querySelector('.folder-top-support');
const folderStream = document.querySelector('#folder-stream');
const folderNewsFeed = document.querySelector('#folder-news-feed');
const folderPagination = document.querySelector('#folder-news-feed .pagination');
const nativeAdTemplate = document.querySelector('#native-ad-template');
const filteredCards = cards.filter((card) => category === 'all' || card.dataset.category.split(' ').includes(category));
if (category === 'tet-viet') {
  filteredCards.sort((first, second) => Number(second.dataset.category.startsWith('tet-viet')) - Number(first.dataset.category.startsWith('tet-viet')));
}
const featuredCards = filteredCards.slice(0, 4);
const streamCards = filteredCards.slice(4);
const pageSize = 18;
const pageCount = Math.ceil(streamCards.length / pageSize);
let currentPage = 1;

folderHeading.textContent = folderTitles[category];
document.title = `${folderTitles[category]} – Tết Đinh Mùi 2027 – VnExpress`;
const menuCategory = ['photo', 'video', 'podcast'].includes(category) ? 'multimedia' : category === 'giao-thong' ? 'all' : category;
if (menuCategory === 'multimedia') {
  const mediaLabels = { photo: 'Ảnh', video: 'Video', podcast: 'Podcast', infographic: 'Infographic', data: 'Dữ liệu' };
  for (const card of filteredCards) {
    const thumb = card.querySelector('.story-image');
    const label = mediaLabels[thumb?.dataset.mediaFormat];
    if (!label) continue;
    const badge = document.createElement('span');
    badge.className = 'folder-media-label';
    badge.textContent = label;
    thumb.append(badge);
  }
}
document.querySelectorAll('.section-menu .menu-links a').forEach((link) => {
  const url = new URL(link.href);
  if (url.pathname.endsWith('/news.html') && (url.searchParams.get('category') || 'all') === menuCategory) link.setAttribute('aria-current', 'page');
  else link.removeAttribute('aria-current');
});
document.querySelector('.folder-empty').hidden = filteredCards.length > 0;

function renderFeatured() {
  const [lead, ...support] = featuredCards;
  folderTop.hidden = !lead;
  if (!lead) return;
  lead.hidden = false;
  lead.className = 'story-card story-card--lead';
  folderTopLead.replaceChildren(lead);
  support.forEach((card) => {
    card.hidden = false;
    card.className = 'story-card';
  });
  folderTopSupport.replaceChildren(...support);
  folderTopSupport.hidden = support.length === 0;
  folderTopSupport.style.setProperty('--folder-support-columns', support.length || 1);
}

function renderPage(page) {
  currentPage = page;
  const visibleCards = streamCards.slice((page - 1) * pageSize, page * pageSize);
  const pageItems = [];
  visibleCards.forEach((card, index) => {
    card.hidden = false;
    card.className = 'story-card story-card--row';
    if (index === 0) card.classList.add('folder-page-first');
    pageItems.push(card);
    if ((index + 1) % 5 === 0) pageItems.push(nativeAdTemplate.content.cloneNode(true));
  });
  const mainFolder = ['all', 'tet-viet', 'cam-nang', 'multimedia'].includes(category);
  if (mainFolder && filteredCards.length > 0 && visibleCards.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'folder-stream-empty';
    empty.textContent = 'Các tin tiếp theo sẽ được cập nhật tại đây.';
    pageItems.push(empty);
  }
  folderNewsFeed.replaceChildren(...pageItems, folderPagination);
  folderStream.hidden = pageItems.length === 0;
  const buttons = [];
  for (let number = 1; number <= pageCount; number += 1) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.page = number;
    button.textContent = number;
    button.setAttribute('aria-label', `Trang ${number}`);
    if (number === page) button.setAttribute('aria-current', 'page');
    buttons.push(button);
  }
  const next = document.createElement('button');
  next.type = 'button';
  next.dataset.pageNext = '';
  const arrow = document.createElement('span');
  arrow.className = 'section-more-arrow';
  arrow.setAttribute('aria-hidden', 'true');
  next.append(arrow);
  next.setAttribute('aria-label', 'Trang sau');
  next.disabled = page >= pageCount;
  buttons.push(next);
  folderPagination.replaceChildren(...buttons);
  folderPagination.hidden = pageCount <= 1;
}

folderPagination.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  const page = button.hasAttribute('data-page-next') ? currentPage + 1 : Number(button.dataset.page);
  if (page === currentPage || page < 1 || page > pageCount) return;
  renderPage(page);
  folderStream.scrollIntoView({ block: 'start' });
});

document.querySelector('[data-copy-footer]').addEventListener('click', async () => {
  const status = document.querySelector('.footer-copy-status');
  try {
    await navigator.clipboard.writeText(location.href);
    status.textContent = 'Đã sao chép';
  } catch {
    status.textContent = 'Không thể sao chép';
  }
});

document.querySelector('[data-facebook-share]').addEventListener('click', () => {
  const shareUrl = new URL('https://www.facebook.com/sharer/sharer.php');
  shareUrl.searchParams.set('u', location.href);
  window.open(shareUrl, '_blank', 'noopener,noreferrer');
});

renderFeatured();
renderPage(currentPage);
