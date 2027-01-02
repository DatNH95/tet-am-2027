const specsPanel = document.querySelector('#specs-panel');
const specsToggle = document.querySelector('#specs-toggle');
const previewToggle = document.querySelector('#specs-preview');
const regionSelect = document.querySelector('#specs-region');
const mediaSelect = document.querySelector('#specs-media-region');
const mediaGroup = document.querySelector('#specs-subfolder');
const mediaRoot = mediaSelect.options[0].value;
let selectedRegion = regionSelect.value;
const specsContent = document.querySelector('#specs-content');
const specTemplates = [...document.querySelectorAll('template[data-spec-region]')];
const regionOptions = [...regionSelect.options].filter((option) => option.value !== mediaRoot);
const regions = [...regionOptions, ...mediaSelect.options].map((option) => {
  const target = document.querySelector(option.value);
  const tag = document.createElement('button');
  tag.type = 'button';
  tag.className = 'specs-region-tag';
  tag.textContent = option.dataset.format ? (option.value === mediaRoot ? 'Box Multimedia' : `Box Multimedia · ${option.textContent}`) : option.textContent;
  tag.hidden = true;
  target.classList.add('specs-region');
  target.prepend(tag);
  tag.addEventListener('click', () => selectRegion(option.value, false));
  return { option, target, tag };
});

function selectRegion(value, scroll = true) {
  selectedRegion = value;
  const region = regions.find((item) => item.option.value === value);
  const isMedia = Boolean(region.option.dataset.format);
  regionSelect.value = isMedia ? mediaRoot : value;
  mediaGroup.hidden = !isMedia;
  if (isMedia) mediaSelect.value = value;
  if (region.option.dataset.format) {
    document.getElementById(region.option.dataset.format).checked = true;
  }
  regions.forEach((item) => item.target.classList.toggle('specs-selected', item === region));
  document.querySelector('#specs-region-name').textContent = isMedia ? 'Box Multimedia' : region.option.textContent;
  const count = region.target.matches('article') ? 1 : region.target.querySelectorAll('article').length;
  document.querySelector('#specs-region-count').textContent = region.option.dataset.layout || (count ? `${count} tin trong vùng minh họa` : 'Vùng tiện ích / nội dung tương tác');
  document.querySelector('#specs-prev').disabled = regionSelect.selectedIndex === 0;
  document.querySelector('#specs-next').disabled = regionSelect.selectedIndex === regionSelect.options.length - 1;
  const template = specTemplates.find((item) => item.dataset.specRegion === selectedRegion);
  specsContent.replaceChildren(template.content.cloneNode(true));
  if (scroll) requestAnimationFrame(() => {
    const headerHeight = document.querySelector('.tet-header').getBoundingClientRect().height;
    const top = window.scrollY + region.target.getBoundingClientRect().top - headerHeight - 20;
    window.scrollTo({ top: Math.max(0, top), behavior: 'instant' });
  });
}

function setSpecs(enabled) {
  document.body.classList.toggle('specs-mode', enabled);
  specsToggle.setAttribute('aria-pressed', String(enabled));
  previewToggle.setAttribute('aria-pressed', String(!enabled));
  specsPanel.hidden = !enabled;
  regions.forEach((region) => { region.tag.hidden = !enabled; });
  if (enabled) selectRegion(selectedRegion, false);
}

specsToggle.addEventListener('click', () => setSpecs(true));
previewToggle.addEventListener('click', () => setSpecs(false));
document.querySelector('#specs-close').addEventListener('click', () => {
  setSpecs(false);
  specsToggle.focus();
});
regionSelect.addEventListener('change', () => selectRegion(regionSelect.value));
mediaSelect.addEventListener('change', () => selectRegion(mediaSelect.value));
document.querySelector('#specs-prev').addEventListener('click', () => selectRegion(regionSelect.options[regionSelect.selectedIndex - 1].value));
document.querySelector('#specs-next').addEventListener('click', () => selectRegion(regionSelect.options[regionSelect.selectedIndex + 1].value));
