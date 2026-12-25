const dialog = document.querySelector('#preview-dialog');
const dialogTitle = document.querySelector('#dialog-title');
const dialogCategory = document.querySelector('#dialog-category');
const dialogBody = document.querySelector('#dialog-body');
const stories = JSON.parse(document.querySelector('#story-preview-data').textContent);

const contribution = {
  photo: ['Gửi ảnh Tết', 'Chú thích ảnh'],
  wish: ['Gửi lời chúc', 'Lời chúc của bạn'],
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

function showStory(key) {
  const [category, title, summary, imageName] = stories[key];
  const image = document.createElement('img');
  image.src = `assets/${imageName}.webp`;
  image.alt = '';
  openDialog(category, title, image, paragraph(summary), paragraph('Bài và ảnh minh họa cho bản duyệt giao diện.', 'form-note'));
}

function showContribution(type) {
  const [title, messageLabel] = contribution[type];
  const fields = document.createElement('div');
  fields.className = 'preview-form';
  const nameInput = document.createElement('vds-input-text-field');
  nameInput.setAttribute('label', 'Tên hiển thị');
  fields.append(nameInput);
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
  const send = document.createElement('vds-button');
  send.setAttribute('variant', 'accent');
  send.setAttribute('disabled', '');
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
  const link = event.target.closest('[data-story]');
  if (link && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    showStory(link.dataset.story);
    return;
  }
  const contribute = event.target.closest('[data-contribute]');
  if (contribute) showContribution(contribute.dataset.contribute);
});

dialog.addEventListener('close', () => dialogBody.replaceChildren());

const menu = document.querySelector('.section-menu');
const menuLinks = Array.from(menu.querySelectorAll('a[href^="#"]'));
const linkedSections = [...new Set([
  ...menuLinks.map((link) => document.querySelector(link.hash)),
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
    if (link.hash === `#${currentMenuId}`) link.setAttribute('aria-current', 'location');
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

function openStoryFromHash() {
  const key = location.hash.startsWith('#bai-') ? location.hash.slice(5) : '';
  if (Object.hasOwn(stories, key) && !dialog.open) showStory(key);
}

window.addEventListener('hashchange', openStoryFromHash);
openStoryFromHash();
