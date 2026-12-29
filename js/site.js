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
  if (comments) {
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
  'new-year': { start: '2027-01-01', end: '2027-01-03', note: '' },
  tet: { start: '2027-02-04', end: '2027-02-10', main: '2027-02-06', note: '28 tháng Chạp – mùng 5 · Công chức, viên chức' },
  'hung-kings': { start: '2027-04-16', end: '2027-04-18', main: '2027-04-16', note: 'Giỗ Tổ 10/3 âm lịch · Gồm cuối tuần' },
  'april-may': { start: '2027-04-30', end: '2027-05-03', main: '2027-04-30', note: 'Nghỉ bù ngày 03/05' },
  'national-day': { start: '2027-09-02', end: '2027-09-05', note: '' },
  'culture-day': { start: '2027-11-24', end: '2027-11-24', note: 'Không hoán đổi' },
};

const holidaySelect = document.querySelector('#holiday-period');
const holidayDayMs = 86400000;

function holidayDateLabel(date) {
  return `${String(date.getUTCDate()).padStart(2, '0')}/${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

function todayInVietnam() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

function renderHoliday(key, today = todayInVietnam()) {
  const period = holidayPeriods[key];
  const start = Date.parse(period.start);
  const end = Date.parse(period.end);
  const count = (end - start) / holidayDayMs + 1;
  const first = new Date(start);
  const last = new Date(end);
  const firstMonth = first.getUTCMonth();
  const lastMonth = last.getUTCMonth();
  document.querySelector('#holiday-dates').textContent = firstMonth === lastMonth ? `Tháng ${firstMonth + 1}` : `Tháng ${firstMonth + 1}–${lastMonth + 1}`;
  document.querySelector('#holiday-duration').textContent = `${count} ngày nghỉ`;
  document.querySelector('#holiday-status').textContent = today > period.end ? 'Đã qua' : today >= period.start ? 'Đang diễn ra' : 'Sắp tới';
  const note = document.querySelector('#holiday-note');
  note.textContent = period.note;
  note.hidden = !period.note;
  const days = [];
  const weekStart = start - ((first.getUTCDay() + 6) % 7) * holidayDayMs;
  const weekEnd = end + ((7 - last.getUTCDay()) % 7) * holidayDayMs;
  for (let timestamp = weekStart; timestamp <= weekEnd; timestamp += holidayDayMs) {
    const date = new Date(timestamp);
    const tile = document.createElement('span');
    const isHoliday = timestamp >= start && timestamp <= end;
    const otherMonth = date.getUTCMonth() !== firstMonth;
    if (isHoliday) tile.classList.add('is-holiday');
    if (otherMonth) tile.classList.add('is-other-month');
    tile.setAttribute('aria-label', `${holidayDateLabel(date)}/${date.getUTCFullYear()}${isHoliday ? ', nghỉ lễ' : ''}`);
    tile.textContent = otherMonth ? holidayDateLabel(date) : date.getUTCDate();
    days.push(tile);
  }
  const dayList = document.querySelector('#holiday-days');
  dayList.replaceChildren(...days);
}

const currentHolidayDate = todayInVietnam();
const holidayKeys = Object.keys(holidayPeriods);
// Keep an ongoing holiday selected through its final day, then move to the next.
holidaySelect.value = holidayKeys.find((key) => holidayPeriods[key].end >= currentHolidayDate) ?? holidayKeys.at(-1);
renderHoliday(holidaySelect.value, currentHolidayDate);
holidaySelect.addEventListener('change', () => renderHoliday(holidaySelect.value));

const fireworksLocations = {
  'ha-tinh': { status: 'Dự kiến 3 địa bàn', locations: ['Phường Thành Sen', 'Xã Nghi Xuân', 'Phường Hoành Sơn'], source: 'https://hatinh.gov.vn/vi/bai-viet/ha-tinh-du-kien-ban-phao-hoa-tai-3-diem-chao-don-nam-moi-dinh-mui-2027', linkText: 'Xem kế hoạch địa phương' },
  'lam-dong': { status: '18 điểm đã thống nhất chủ trương', locations: ['Khu vực Công viên Yersin, Đà Lạt', 'Bến du thuyền hồ Xuân Hương', 'Cầu Lê Hồng Phong, Phan Thiết'], source: 'https://tuoitre.vn/lam-dong-ban-phao-hoa-tet-nguyen-dan-2027-tai-18-diem-100261224155503533.htm', linkText: 'Xem đầy đủ 18 điểm' },
  'tay-ninh': { status: '13 điểm theo kế hoạch tỉnh', locations: ['Quảng trường khu hành chính, phường Long An', 'Quảng trường Tô Quyền, phường Tân Ninh', 'Khu đô thị Waterpoint, xã Bến Lức'], source: 'https://dantri.com.vn/thoi-su/tay-ninh-ban-phao-hoa-tai-13-diem-dem-giao-thua-tet-dinh-mui-20261214160105845.htm', linkText: 'Xem đầy đủ 13 điểm' },
  'ha-noi': { status: 'Đang chờ xác nhận danh sách điểm bắn Tết Âm lịch.', locations: [] },
  'tp-hcm': { status: 'Chưa có dữ liệu xác nhận trong danh sách hiện tại.', locations: [], source: 'https://vnexpress.net/topic/tet-dinh-mui-2027-29322', linkText: 'Theo dõi tin Tết' }
};

const fireworksSelect = document.querySelector('#fireworks-place');
const fireworksResult = document.querySelector('#fireworks-result');
const fireworksSource = document.querySelector('#fireworks-source');

fireworksSelect.addEventListener('change', () => {
  const data = fireworksLocations[fireworksSelect.value];
  const status = paragraph(data.status, 'widget-status');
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
