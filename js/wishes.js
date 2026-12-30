const form = document.querySelector('#wish-submit-form');
const message = document.querySelector('#wish-message');
const nameField = document.querySelector('#wish-name');
const sendButton = document.querySelector('#wish-send');
const successDialog = document.querySelector('#wish-success-dialog');
const countdown = document.querySelector('#wish-countdown');
const count = document.querySelector('#wish-count');
const masonry = document.querySelector('#wish-masonry');
const scrollRegion = document.querySelector('.wish-scroll');
const wishCards = [...masonry.querySelectorAll('.wish-card')];
const sortButtons = [...document.querySelectorAll('[data-wish-sort]')];
const mobileLayout = window.matchMedia('(max-width: 640px)');
const wishLayout = document.querySelector('.wish-layout');
const formPanel = document.querySelector('.wish-form-panel');
const feedPanel = document.querySelector('.wish-feed-panel');
const loadMoreButton = document.querySelector('.wish-load-more');
let visibleWishCount = 12;

function addWishExpansion(card) {
  const content = card.querySelector('p');
  const fullText = content.textContent;
  const characters = Array.from(fullText);
  if (characters.length <= 200) return;

  const displayedText = document.createElement('span');
  displayedText.className = 'wish-expand-text';
  displayedText.textContent = fullText;
  const expandButton = document.createElement('button');
  expandButton.type = 'button';
  expandButton.className = 'wish-expand';
  expandButton.textContent = 'Xem thêm';
  expandButton.setAttribute('aria-expanded', 'false');
  content.classList.add('wish-expand-content', 'wish-expand-content--collapsed');
  content.replaceChildren(displayedText, expandButton);

  expandButton.addEventListener('click', () => {
    const expanded = expandButton.getAttribute('aria-expanded') === 'true';
    content.classList.toggle('wish-expand-content--collapsed', expanded);
    expandButton.textContent = expanded ? 'Xem thêm' : 'Thu gọn';
    expandButton.setAttribute('aria-expanded', String(!expanded));
  });
  if (mobileLayout.matches) expandButton.click();
}

wishCards.forEach(addWishExpansion);

function updateWishPreviewLines() {
  if (mobileLayout.matches) return;
  masonry.querySelectorAll('.wish-expand-content--collapsed').forEach((content) => {
    const text = content.querySelector('.wish-expand-text');
    const boundary = Array.from(text.textContent).slice(0, 200).join('').length;
    content.classList.remove('wish-expand-content--collapsed');
    const range = document.createRange();
    range.setStart(text.firstChild, 0);
    range.setEnd(text.firstChild, boundary);
    const lines = new Set([...range.getClientRects()].map((rect) => rect.top)).size;
    content.style.setProperty('--wish-preview-lines', Math.max(1, lines));
    content.classList.add('wish-expand-content--collapsed');
  });
}

function updateVisibleWishes() {
  [...masonry.children].forEach((card, index) => {
    card.hidden = mobileLayout.matches && index >= visibleWishCount;
  });
  loadMoreButton.hidden = !mobileLayout.matches || visibleWishCount >= wishCards.length;
}

function updateWishLayout() {
  wishLayout.prepend(mobileLayout.matches ? feedPanel : formPanel);
  wishCards.forEach((card) => {
    const expandButton = card.querySelector('.wish-expand');
    if (!expandButton) return;
    if (mobileLayout.matches && expandButton.getAttribute('aria-expanded') === 'false') expandButton.click();
    if (!mobileLayout.matches && expandButton.getAttribute('aria-expanded') === 'true') expandButton.click();
  });
  updateVisibleWishes();
  updateWishPreviewLines();
}

loadMoreButton.addEventListener('click', () => {
  visibleWishCount += 12;
  updateVisibleWishes();
});
mobileLayout.addEventListener('change', updateWishLayout);
updateWishLayout();
window.addEventListener('resize', updateWishPreviewLines);
document.fonts.ready.then(updateWishPreviewLines);

const wishJump = document.querySelector('.wish-jump');
wishJump.addEventListener('click', (event) => {
  event.preventDefault();
  formPanel.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
});
const formVisibilityObserver = new IntersectionObserver(([entry]) => {
  wishJump.hidden = entry.isIntersecting;
}, { threshold: 0 });
formVisibilityObserver.observe(formPanel);

function sortWishes(order) {
  const cards = order === 'oldest' ? [...wishCards].reverse() : wishCards;
  masonry.replaceChildren(...cards);
  visibleWishCount = 12;
  updateVisibleWishes();
  updateWishPreviewLines();
  sortButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.wishSort === order)));
  scrollRegion.scrollTop = 0;
}

sortButtons.forEach((button) => button.addEventListener('click', () => sortWishes(button.dataset.wishSort)));

message.addEventListener('input', () => {
  count.textContent = message.value.length;
  message.setCustomValidity('');
});
nameField.addEventListener('input', () => nameField.setCustomValidity(''));

const observer = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add('wish-card--enter');
    observer.unobserve(entry.target);
  }
}, { threshold: .12 }) : null;

masonry.querySelectorAll('.wish-card').forEach((card) => observer?.observe(card));

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (sendButton.disabled) return;
  const wish = message.value.trim();
  const author = nameField.value.trim();
  message.setCustomValidity(wish ? '' : 'Vui lòng nhập lời chúc.');
  nameField.setCustomValidity(author ? '' : 'Vui lòng nhập tên.');
  if (!form.reportValidity()) return;

  const card = document.createElement('article');
  card.className = 'wish-card wish-card--preview';
  const content = document.createElement('p');
  content.textContent = wish;
  const authorText = document.createElement('p');
  authorText.className = 'wish-author';
  authorText.textContent = author;
  card.append(content, authorText);
  addWishExpansion(card);
  wishCards.unshift(card);
  sortWishes('newest');
  observer?.observe(card);
  form.reset();
  count.textContent = '0';
  message.disabled = true;
  sendButton.disabled = true;
  sendButton.textContent = 'Đã gửi lời chúc';
  let remaining = 5;
  countdown.textContent = remaining;
  successDialog.showModal();
  const countdownTimer = window.setInterval(() => {
    remaining -= 1;
    countdown.textContent = remaining;
    if (remaining === 0) successDialog.close();
  }, 1000);
  successDialog.addEventListener('close', () => window.clearInterval(countdownTimer), { once: true });
});

document.querySelector('[data-copy-footer]').addEventListener('click', async () => {
  const feedback = document.querySelector('.footer-copy-status');
  try {
    await navigator.clipboard.writeText(location.href);
    feedback.textContent = 'Đã sao chép';
  } catch {
    feedback.textContent = 'Không thể sao chép';
  }
});

document.querySelector('[data-facebook-share]').addEventListener('click', () => {
  const shareUrl = new URL('https://www.facebook.com/sharer/sharer.php');
  shareUrl.searchParams.set('u', location.href);
  window.open(shareUrl, '_blank', 'noopener,noreferrer');
});
