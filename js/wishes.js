const form = document.querySelector('#wish-submit-form');
const message = document.querySelector('#wish-message');
const nameField = document.querySelector('#wish-name');
const email = document.querySelector('#wish-email');
const count = document.querySelector('#wish-count');
const status = document.querySelector('#wish-form-status');
const masonry = document.querySelector('#wish-masonry');
const scrollRegion = document.querySelector('.wish-scroll');
const wishCards = [...masonry.querySelectorAll('.wish-card')];
const sortButtons = [...document.querySelectorAll('[data-wish-sort]')];

function sortWishes(order) {
  const cards = order === 'oldest' ? [...wishCards].reverse() : wishCards;
  masonry.replaceChildren(...cards);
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
  wishCards.unshift(card);
  sortWishes('newest');
  observer?.observe(card);
  form.reset();
  count.textContent = '0';
  email.value = '';
  status.textContent = 'Lời chúc đã xuất hiện trong bản xem trước. Chưa gửi tới VnExpress.';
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
