const dialog = document.querySelector('#preview-dialog');
const dialogTitle = document.querySelector('#dialog-title');
const dialogCategory = document.querySelector('#dialog-category');
const dialogBody = document.querySelector('#dialog-body');
const stories = JSON.parse(document.querySelector('#story-preview-data').textContent);

const contribution = {
  photo: ['Gửi ảnh Tết', 'Chú thích ảnh'],
  wish: ['Gửi lời chúc Tết', 'Lời chúc của bạn'],
  story: ['Chia sẻ câu chuyện', 'Câu chuyện của bạn'],
};

function openDialog(category, title, ...contents) {
  dialogCategory.textContent = category;
  dialogTitle.textContent = title;
  dialogBody.replaceChildren(...contents);
  dialog.showModal();
}

function paragraph(text, className = '') {
  const element = document.createElement('p');
  element.className = className;
  element.textContent = text;
  return element;
}

function showContribution(type) {
  const [title, messageLabel] = contribution[type];
  const fields = document.createElement('div');
  fields.className = 'preview-form';
  const nameLabel = document.createElement('label');
  nameLabel.append('Tên hiển thị');
  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.name = 'display-name';
  nameLabel.append(nameInput);
  fields.append(nameLabel);
  if (type === 'photo') {
    const photo = document.createElement('label');
    photo.append('Ảnh của bạn');
    const file = document.createElement('input');
    file.type = 'file';
    file.accept = 'image/*';
    photo.append(file);
    fields.append(photo);
  }
  const message = document.createElement('label');
  message.append(messageLabel);
  const textarea = document.createElement('textarea');
  textarea.maxLength = type === 'story' ? 4000 : 500;
  message.append(textarea);
  const send = document.createElement('button');
  send.type = 'button';
  send.className = 'tet-button tet-button--accent';
  send.disabled = true;
  send.textContent = 'Gửi nội dung';
  fields.append(message, paragraph('Bản xem trước. Nội dung nhập ở đây chưa được gửi hoặc lưu.', 'form-note'), send);
  openDialog('Tết của tôi', title, fields);
}

document.addEventListener('click', (event) => {
  const copy = event.target.closest('[data-copy-footer]');
  if (copy) {
    const status = document.querySelector('.footer-copy-status');
    navigator.clipboard.writeText(location.origin + '/').then(() => {
      status.textContent = 'Đã sao chép';
    }).catch(() => {
      status.textContent = 'Không thể sao chép';
    });
    return;
  }
  if (event.target.closest('[data-facebook-share]')) {
    const shareUrl = new URL('https://www.facebook.com/sharer/sharer.php');
    shareUrl.searchParams.set('u', location.origin + '/');
    window.open(shareUrl, '_blank', 'noopener,noreferrer');
    return;
  }
  if (event.target.closest('[data-dialog-close]')) {
    dialog.close();
    return;
  }
  const contribute = event.target.closest('[data-contribute]');
  if (contribute) showContribution(contribute.dataset.contribute);
});

dialog.addEventListener('close', () => dialogBody.replaceChildren());

const menu = document.querySelector('.section-menu');
const menuLinks = Array.from(menu.querySelectorAll('a[href^="#"], a[data-menu-section]'));
const linkedSections = [...new Set([
  ...menuLinks.map((link) => document.getElementById(link.dataset.menuSection || link.hash.slice(1))),
  ...document.querySelectorAll('[data-menu-parent]'),
])];
const sections = linkedSections.sort((first, second) => {
  return first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_PRECEDING ? 1 : -1;
});

function syncMenu() {
  const stickyEnd = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) + 1;
  const current = sections.findLast((section) => section.getBoundingClientRect().top <= stickyEnd);
  const currentMenuId = current?.dataset.menuParent ?? current?.id;
  for (const link of menuLinks) {
    if ((link.dataset.menuSection || link.hash.slice(1)) === currentMenuId) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}

let menuFrame = 0;
window.addEventListener('scroll', () => {
  if (menuFrame) return;
  menuFrame = requestAnimationFrame(() => {
    menuFrame = 0;
    syncMenu();
  });
}, { passive: true });
window.addEventListener('resize', syncMenu);
syncMenu();

const moreNewsFeed = document.querySelector('#more-news-feed');
const pagination = moreNewsFeed.querySelector('.pagination');
const firstPageCards = [...moreNewsFeed.querySelectorAll('.story-card')];
const firstPageItems = [...moreNewsFeed.querySelectorAll('.story-card, .native-ad')];
const firstPageKeys = new Set(firstPageCards.map((card) => card.querySelector('[data-article-id]').dataset.articleId));
firstPageKeys.add('5107830');
const nextPageKeys = Object.keys(stories).filter((key) => !firstPageKeys.has(key)).sort((a, b) => Number(b) - Number(a));
let currentPage = 1;

function createPreviewCard(key) {
  const { title, lead, url, image: imageUrl, comments, mediaFormat } = stories[key];
  const card = document.createElement('article');
  card.className = 'story-card story-card--row';
  const imageWrapper = document.createElement('div');
  imageWrapper.className = 'story-image';
  if (mediaFormat) imageWrapper.dataset.mediaFormat = mediaFormat;
  const image = document.createElement('img');
  image.src = imageUrl;
  image.alt = '';
  image.width = 720;
  image.height = 432;
  image.loading = 'lazy';
  imageWrapper.append(image);
  const copy = document.createElement('div');
  copy.className = 'story-copy';
  const heading = document.createElement('h3');
  const link = document.createElement('a');
  link.className = 'story-link';
  link.href = url;
  link.dataset.articleId = key;
  link.textContent = title;
  heading.append(link);
  const description = paragraph(lead);
  if (comments > 5) {
    const count = document.createElement('span');
    count.className = 'comment-count';
    count.setAttribute('aria-label', `${comments} bình luận`);
    const icon = document.createElement('img');
    icon.src = 'assets/comment.svg';
    icon.width = 20;
    icon.height = 20;
    icon.alt = '';
    count.append(icon, String(comments));
    description.append(' ', count);
  }
  copy.append(heading, description);
  card.append(imageWrapper, copy);
  return card;
}

pagination.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const page = button.hasAttribute('data-page-next') ? currentPage + 1 : Number(button.dataset.page);
  if (page === currentPage || page < 1 || page > 4) return;
  currentPage = page;
  const pageSize = firstPageItems.length;
  const start = (page - 2) * pageSize;
  const cards = page === 1 ? firstPageItems : nextPageKeys.slice(start, start + pageSize).map(createPreviewCard);
  moreNewsFeed.querySelectorAll('.story-card, .native-ad').forEach((card) => card.remove());
  pagination.before(...cards);
  pagination.querySelectorAll('[data-page]').forEach((item) => {
    if (Number(item.dataset.page) === page) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  });
  pagination.querySelector('[data-page-next]').disabled = page === 4;
  document.querySelector('#doc-tiep').scrollIntoView({ block: 'start' });
});

// Dates follow the published VnExpress 2027 holiday infographic.
const holidayPeriods = {
  tet: { start: '2027-02-04', end: '2027-02-10', main: '2027-02-06', note: '', compensatory: 2 },
  'hung-kings': { start: '2027-04-16', end: '2027-04-18', main: '2027-04-16', note: '' },
  'april-may': { start: '2027-04-30', end: '2027-05-03', main: '2027-04-30', note: '', compensatory: 1 },
  'national-day': { start: '2027-09-02', end: '2027-09-05', note: '' },
  'culture-day': { start: '2027-11-24', end: '2027-11-24', note: '' },
};

const holidaySelect = document.querySelector('#holiday-period');
const tetCalendar = [...document.querySelector('#holiday-days').children].map(day => day.cloneNode(true));
const hungKingsCalendar = document.querySelector('#hung-kings-calendar');
const aprilMayCalendar = document.querySelector('#april-may-calendar');
const holidayDayMs = 86400000;

function holidayDateLabel(date) {
  return `${String(date.getUTCDate()).padStart(2, '0')}/${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

function renderHoliday(key) {
  const period = holidayPeriods[key];
  const start = Date.parse(period.start);
  const end = Date.parse(period.end);
  const count = (end - start) / holidayDayMs + 1;
  const first = new Date(start);
  const last = new Date(end);
  const firstMonth = first.getUTCMonth();
  const lastMonth = last.getUTCMonth();
  const hasLunar = key === 'tet' || key === 'hung-kings';
  document.querySelector('#holiday-calendar-type').hidden = hasLunar;
  const compensatoryCount = period.compensatory || 0;
  document.querySelector('#holiday-duration').textContent = `${count - compensatoryCount} ngày nghỉ`;
  const compensatory = document.querySelector('#holiday-compensatory');
  compensatory.textContent = `${compensatoryCount} ngày nghỉ bù`;
  compensatory.hidden = !compensatoryCount;
  const note = document.querySelector('#holiday-note');
  note.textContent = period.note;
  note.hidden = !period.note;
  const dayList = document.querySelector('#holiday-days');
  dayList.classList.toggle('has-lunar', hasLunar);
  dayList.classList.toggle('has-month-groups', key === 'april-may');
  dayList.setAttribute('aria-label', firstMonth === lastMonth ? `Lịch tháng ${firstMonth + 1}/2027` : `Lịch tháng ${firstMonth + 1} đến ${lastMonth + 1}/2027`);
  if (key === 'april-may') {
    dayList.replaceChildren(aprilMayCalendar.content.cloneNode(true));
    return;
  }
  const days = [];
  const crossesMonth = firstMonth !== lastMonth;
  const monthStart = crossesMonth ? first : new Date(Date.UTC(first.getUTCFullYear(), firstMonth, 1));
  const monthEnd = crossesMonth ? last : new Date(Date.UTC(last.getUTCFullYear(), lastMonth + 1, 0));
  const weekStart = monthStart.getTime() - ((monthStart.getUTCDay() + 6) % 7) * holidayDayMs;
  const weekEnd = monthEnd.getTime() + ((7 - monthEnd.getUTCDay()) % 7) * holidayDayMs;
  for (let timestamp = weekStart; timestamp <= weekEnd; timestamp += holidayDayMs) {
    const date = new Date(timestamp);
    const tile = document.createElement('span');
    if (!crossesMonth && (timestamp < monthStart.getTime() || timestamp > monthEnd.getTime())) {
      tile.className = 'calendar-blank';
      tile.setAttribute('aria-hidden', 'true');
      days.push(tile);
      continue;
    }
    const isHoliday = timestamp >= start && timestamp <= end;
    if (isHoliday) tile.classList.add('is-holiday');
    tile.setAttribute('aria-label', `${holidayDateLabel(date)}/${date.getUTCFullYear()}${isHoliday ? ', nghỉ lễ' : ''}`);
    tile.textContent = date.getUTCDate();
    days.push(tile);
  }
  dayList.replaceChildren(...(key === 'tet' ? tetCalendar.map(day => day.cloneNode(true)) : key === 'hung-kings' ? [hungKingsCalendar.content.cloneNode(true)] : days));
}

holidaySelect.value = 'tet';
renderHoliday(holidaySelect.value);
holidaySelect.addEventListener('change', () => renderHoliday(holidaySelect.value));

const fireworksLocations = {
  'ha-tinh': { status: 'Dự kiến 3 địa bàn', locations: ['Phường Thành Sen', 'Xã Nghi Xuân', 'Phường Hoành Sơn'], source: 'https://hatinh.gov.vn/vi/bai-viet/ha-tinh-du-kien-ban-phao-hoa-tai-3-diem-chao-don-nam-moi-dinh-mui-2027', linkText: 'Xem kế hoạch địa phương' },
  'lam-dong': { status: '18 điểm đã thống nhất chủ trương', locations: ['Khu vực Công viên Yersin, Đà Lạt', 'Bến du thuyền hồ Xuân Hương', 'Cầu Lê Hồng Phong, Phan Thiết'], source: 'https://tuoitre.vn/lam-dong-ban-phao-hoa-tet-nguyen-dan-2027-tai-18-diem-100261224155503533.htm', linkText: 'Xem đầy đủ 18 điểm' },
  'tay-ninh': { status: '13 điểm theo kế hoạch tỉnh', locations: ['Quảng trường khu hành chính, phường Long An', 'Quảng trường Tô Quyền, phường Tân Ninh', 'Khu đô thị Waterpoint, xã Bến Lức'], source: 'https://dantri.com.vn/thoi-su/tay-ninh-ban-phao-hoa-tai-13-diem-dem-giao-thua-tet-dinh-mui-20261214160105845.htm', linkText: 'Xem đầy đủ 13 điểm' },
  'ha-noi': { status: 'Chưa có dữ liệu chính thức', locations: [] },
  'tp-hcm': { status: 'Chưa có dữ liệu chính thức', locations: [], source: 'https://vnexpress.net/topic/tet-dinh-mui-2027-29322', linkText: 'Theo dõi tin Tết' }
};

const fireworksSelect = document.querySelector('#fireworks-place');
const fireworksResult = document.querySelector('#fireworks-result');
const fireworksSource = document.querySelector('#fireworks-source');

fireworksSelect.addEventListener('change', () => {
  const data = fireworksLocations[fireworksSelect.value];
  const status = paragraph(data.status, 'widget-status');
  if (!data.locations.length) status.classList.add('is-unavailable');
  const locations = document.createElement('ul');
  data.locations.forEach((name) => {
    const item = document.createElement('li');
    item.textContent = name;
    locations.append(item);
  });
  fireworksResult.replaceChildren(status, locations);
  fireworksSource.hidden = !data.source;
  if (data.source) {
    fireworksSource.href = data.source;
    fireworksSource.textContent = `${data.linkText} ›`;
  } else {
    fireworksSource.removeAttribute('href');
    fireworksSource.textContent = '';
  }
});

// Keep the fireworks widget after the third stream story on mobile, and in its desktop rail otherwise.
const fireworksWidget = document.querySelector('#tin-tuc .fireworks-widget');
const firstNewsFeed = document.querySelector('#tin-tuc .news-feed');
if (fireworksWidget && firstNewsFeed) {
  const desktopWidgetParent = fireworksWidget.parentElement;
  const mobileLayout = matchMedia('(max-width: 640px)');
  const positionFireworksWidget = () => {
    const thirdStory = firstNewsFeed.querySelectorAll(':scope > article')[2];
    if (mobileLayout.matches && thirdStory) thirdStory.after(fireworksWidget);
    else desktopWidgetParent.append(fireworksWidget);
  };
  positionFireworksWidget();
  mobileLayout.addEventListener('change', positionFireworksWidget);
}
