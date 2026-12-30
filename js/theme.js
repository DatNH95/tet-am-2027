const theme = new URLSearchParams(location.search).get('theme') === 'dark' ? 'dark' : 'light';
document.documentElement.dataset.theme = theme;

const themeToggle = document.querySelector('#theme-toggle');
if (themeToggle && theme === 'dark') {
  themeToggle.textContent = 'Giao diện sáng';
  themeToggle.href = '?theme=light';
  document.querySelector('#home-preview').href = './?theme=dark';
}

// Mouse dragging supplements native touch and trackpad scrolling in mobile preview.
const horizontalMenu = document.querySelector('.tet-header .menu-links');
if (horizontalMenu) {
  let drag = null;
  let suppressClick = false;

  horizontalMenu.addEventListener('pointerdown', (event) => {
    suppressClick = false;
    if (event.pointerType !== 'mouse' || event.button !== 0 || !matchMedia('(max-width: 640px)').matches || horizontalMenu.scrollWidth <= horizontalMenu.clientWidth) return;
    drag = { id: event.pointerId, startX: event.clientX, startScroll: horizontalMenu.scrollLeft };
  });
  horizontalMenu.addEventListener('pointermove', (event) => {
    if (!drag || drag.id !== event.pointerId) return;
    const distance = event.clientX - drag.startX;
    if (!suppressClick && Math.abs(distance) < 5) return;
    if (!suppressClick) {
      suppressClick = true;
      horizontalMenu.setPointerCapture(event.pointerId);
      horizontalMenu.classList.add('is-dragging');
    }
    horizontalMenu.scrollLeft = drag.startScroll - distance;
    event.preventDefault();
  });
  function finishMenuDrag() {
    drag = null;
    horizontalMenu.classList.remove('is-dragging');
  }
  window.addEventListener('pointerup', finishMenuDrag);
  window.addEventListener('pointercancel', finishMenuDrag);
  horizontalMenu.addEventListener('lostpointercapture', finishMenuDrag);
  horizontalMenu.addEventListener('dragstart', (event) => {
    if (drag) event.preventDefault();
  });
  horizontalMenu.addEventListener('click', (event) => {
    if (!suppressClick || event.detail === 0) return;
    suppressClick = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
}
