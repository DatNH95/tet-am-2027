const theme = new URLSearchParams(location.search).get('theme') === 'dark' ? 'dark' : 'light';
document.documentElement.dataset.theme = theme;

const themeToggle = document.querySelector('#theme-toggle');
if (themeToggle && theme === 'dark') {
  themeToggle.textContent = 'Giao diện sáng';
  themeToggle.href = '?theme=light';
  document.querySelector('#home-preview').href = './?theme=dark';
}
