import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile, copyFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'handoff');
const release = process.env.VDS_RELEASE_DIR;
if (!release) throw new Error('Set VDS_RELEASE_DIR to the extracted VDS 0.5.0 directory.');
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { createVdsTags } = await import(pathToFileURL(path.join(release, 'server/vds-tags.mjs')));
const vds = createVdsTags({ source: release });
const releaseAssetPath = path.join(root, 'assets/vds-0.5.0/fonts');
await mkdir(path.join(output, 'css'), { recursive: true });
await mkdir(releaseAssetPath, { recursive: true });

const read = (file) => readFile(file, 'utf8');
const writeCss = (name, content) => writeFile(path.join(output, 'css', name), content, 'utf8');
const assetUrls = (css) => css.replaceAll('../assets/', '../../assets/');
const releaseFonts = (await read(path.join(release, 'fonts/vds-fonts.css')))
  // The Tết pages do not use the Góc nhìn font.
  .replace(/@font-face\s*\{[^{}]*font-family:\s*['"]?Breakers Slab['"]?[^{}]*\}\s*/g, '');
for (const match of releaseFonts.matchAll(/url\(\.\/([^)]*\.woff2)\)/g)) {
  await copyFile(path.join(release, 'fonts', match[1]), path.join(releaseAssetPath, match[1]));
}
let siteCss = assetUrls(await read(path.join(root, 'css/site.css')));
let designCss = assetUrls(await read(path.join(root, 'css/design-system.css')));
const faces = [];
siteCss = siteCss.replace(/@font-face\s*\{[^{}]*\}/g, (rule) => { faces.push(rule); return ''; });
const fonts = [];
function extractFont(css) {
  return css.replace(/(^[^\n{}]+)\s*\{([^{}]*font-family\s*:[^{}]*)\}/gm, (rule, selector, declarations) => {
    const found = declarations.match(/font-family\s*:[^;]+;/g);
    if (!found) return rule;
    fonts.push(`${selector.trim()} { ${found.join(' ')} }`);
    const remainder = declarations.replace(/font-family\s*:[^;]+;/g, '').trim();
    return remainder ? `${selector.trim()} { ${remainder} }` : '';
  });
}
siteCss = extractFont(siteCss);
designCss = extractFont(designCss);
const icons = [];
siteCss = siteCss.replace(/^(?:\.section-more-arrow|\.story-image\[data-media-format[^\n{]*|\.comment-count img)[^{]*\{[^{}]*\}/gm, (rule) => { icons.push(rule); return ''; });
// VDS token and component CSS are the immutable 0.5.0 release.
await writeCss('vds.css', await read(path.join(release, 'tokens/vds.css')));
await writeCss('vds-components.css', await read(path.join(release, 'components/vds-components.css')));
await writeCss('font.css', `${releaseFonts.replaceAll('url(./', 'url(../../assets/vds-0.5.0/fonts/')}\n${faces.join('\n\n')}\n${fonts.join('\n')}\n`);
await writeCss('icons.css', `${icons.join('\n\n')}\n`);
await writeCss('tokens.css', await read(path.join(root, 'css/tokens.css')));
await writeCss('design-system.css', designCss + `

.masthead-brand .section-divider-vertical { flex: none; width: var(--vds-component-divider-thickness-regular); height: var(--vds-spacing-sm); background: var(--vds-component-divider-fill-subdued); }
.design-system-page .system code { overflow-wrap: anywhere; }
@media (max-width: 640px) {
  .design-system-page .masthead, .design-system-page .masthead-brand { flex-wrap: wrap; gap: 5px 10px; }
  .design-system-page .system-components { grid-template-columns: minmax(0, 1fr); }
  .design-system-page .content-map > div { grid-template-columns: minmax(0, 1fr); }
  .design-system-page .layout-sample { width: 100%; }
  .design-system-page .layout-sample-core { min-width: 0; }
}
`);
await writeCss('site.css', siteCss + `

/* Static handoff: retain the original layout and native HTML controls. */
.handoff-content.layout-container { width: 100%; margin-inline: 0; }
.pagination a { display: grid; place-items: center; width: 40px; height: 40px; border: 1px solid #d0d9e1; border-radius: 3px; background: #fff; color: #757575; font: 14px/1 Arial, sans-serif; text-decoration: none; }
.pagination a[aria-current="page"] { color: #fff; border-color: #b13460; background: #b13460; }
.pagination a:hover:not([aria-current]) { color: #b13460; border-color: #b13460; }
.wish-form .form-note { margin-top: 5px; }
.wish-confirmation-sample::after { content: ""; position: fixed; inset: 0; background: rgb(0 0 0 / 45%); z-index: 15; }
.wish-confirmation-sample .wish-success-dialog[open] { z-index: 16; }
@media (max-width: 640px) {
  /* Match the responsive widget position without moving DOM nodes with JS. */
  #tin-tuc > .story-layout { gap: 0; }
  #tin-tuc > .story-layout > .news-feed { display: contents; }
  #tin-tuc .holiday-widget { order: -2; margin-bottom: calc(2 * var(--tet-space-30)); }
  #tin-tuc .news-feed > article { align-self: stretch; }
  #tin-tuc .news-feed > article:nth-of-type(-n+3) { order: -1; }
  #tin-tuc .news-feed > article:nth-of-type(n+4) { order: 1; }
  #tin-tuc .story-layout .news-feed > article:nth-of-type(4) { margin-top: 0; padding-top: 0; border-top: 0; }
  .wish-layout .wish-feed-panel { order: -1; }
  .wish-expand-content--collapsed .wish-expand-text { display: block; overflow: visible; }
  .wish-expand-content--collapsed .wish-expand-text::after { content: none; }
  .wishes-page:not(.wishes-all) .wish-card:nth-child(n+13) { display: none; }
}
`);

const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const sourcePath = pathname.startsWith('/__vds/') ? path.resolve(release, pathname.slice(7)) : path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
    if (![root, path.resolve(release)].some((base) => sourcePath.startsWith(base + path.sep))) throw new Error('Bad path');
    let content = await readFile(sourcePath);
    if (sourcePath.endsWith('.html') && path.dirname(sourcePath) === root) {
      content = await vds.expand(content.toString('utf8')
        .replace(/<vds-divider-vertical\b[^>]*><\/vds-divider-vertical>/g, '<span class="section-divider-vertical" aria-hidden="true"></span>')
        .replace(/<vds-divider-horizontal\b[^>]*><\/vds-divider-horizontal>/g, '<span class="section-divider" aria-hidden="true"></span>')
        .replaceAll('https://vnexpress-design-system.vne-designops.workers.dev/generated/', '/__vds/')
        .replace(/<script[^>]*src="\/__vds\/components\/vds-components\.js"[^>]*><\/script>/g, ''));
    }
    response.writeHead(200, { 'Content-Type': mime[path.extname(sourcePath)] || 'application/octet-stream' }).end(content);
  } catch { response.writeHead(404).end('Not found'); }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE || undefined, headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 950 }, reducedMotion: 'reduce' });
// Article images keep their original remote URLs in the output. During export,
// do not depend on the news CDN being available to construct the DOM.
await context.route('**/*', (route) => route.request().url().startsWith(origin) ? route.continue() : route.abort());
const page = await context.newPage();
const pages = [];
const runtimeErrors = [];
page.on('pageerror', (error) => runtimeErrors.push(error.message));
const folderName = (category, number = 1) => `news${category === 'all' ? '' : '-' + category}${number > 1 ? '-' + number : ''}.html`;
const homeName = (number = 1, dark = false) => `index${dark ? '-dark' : ''}${number > 1 ? '-' + number : ''}.html`;

async function open(url) {
  await page.goto(origin + url, { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => document.fonts.ready.then(() => true));
}

async function snapshot(name, options = {}) {
  const html = await page.evaluate(({ name, options }) => {
    const doc = document.documentElement.cloneNode(true);
    const find = (selector) => doc.querySelector(selector);
    const all = (selector) => [...doc.querySelectorAll(selector)];
    const element = (tag, attrs = {}) => {
      const value = document.createElement(tag);
      for (const [key, text] of Object.entries(attrs)) value.setAttribute(key, text);
      return value;
    };
    const pageName = (category, page = 1) => `news${category === 'all' ? '' : '-' + category}${page > 1 ? '-' + page : ''}.html`;
    const homeName = (page = 1) => `index${options.dark ? '-dark' : ''}${page > 1 ? '-' + page : ''}.html`;
    const body = find('body');
    body.classList.add('home');
    if (options.design) body.classList.add('design-system-page');
    // Specs is a preview-only overlay, including the markers added by specs.js.
    all('.specs-controls, #specs-panel, .specs-region-tag, template[data-spec-region]').forEach((node) => node.remove());
    all('.specs-mode, .specs-region, .specs-selected').forEach((node) => {
      node.classList.remove('specs-mode', 'specs-region', 'specs-selected');
    });
    all('script').forEach((script) => script.remove());
    all('head link[rel="stylesheet"]').forEach((link) => link.remove());
    const styles = ['vds.css', 'vds-components.css', 'icons.css', 'site.css'];
    if (options.design) styles.push('design-system.css');
    styles.push('font.css');
    styles.forEach((style) => find('head').append(element('link', { rel: 'stylesheet', href: 'css/' + style })));
    find('header.home-header')?.classList.add('header', 'top-header');
    find('footer.home-footer')?.classList.add('footer');
    all('.menu-inner').forEach((node) => node.classList.add('menu-main', 'width_common'));
    all('.masthead, .footer-navigation').forEach((node) => node.classList.add('width_common'));
    const main = find('#main');
    if (main.classList.contains('wrap-homepage')) {
      for (const section of main.children) if (section.localName === 'section') section.classList.add('section');
    } else {
      let section = main;
      if (main.localName !== 'section') {
        section = element('section');
        [...main.attributes].forEach((attr) => section.setAttribute(attr.name, attr.value));
        section.append(...main.childNodes);
        main.replaceWith(section);
      }
      section.classList.add('section');
      section.setAttribute('role', 'main');
      if (options.wishes) section.setAttribute('aria-labelledby', 'wish-form-title');
      const inner = element('div', { class: 'layout-container width_common handoff-content' });
      inner.append(...section.childNodes);
      section.append(inner);
    }
    all('article.story-card').forEach((card) => {
      card.classList.add('item-news', 'item-news-common');
      if (card.classList.contains('story-card--row')) card.classList.add('thumb-left');
      if (card.classList.contains('story-card--lead')) card.classList.add('big');
      card.querySelector('.story-image')?.classList.add('thumb-art');
      card.querySelector('.story-copy')?.classList.add('content');
      card.querySelector('.story-copy h3')?.classList.add('title-news');
      card.querySelector('.story-copy p')?.classList.add('description');
    });
    all('.news-feed').forEach((node) => node.classList.add('list-news-subfolder', 'width_common'));
    all('.topic-box').forEach((node) => node.classList.add('box-category'));
    all('.comment-count').forEach((node) => { if (Number(node.textContent.trim()) <= 5) node.remove(); });

    // Replace pagination handlers with real links between static snapshots.
    for (const button of all('.pagination button')) {
      const current = Number(options.number || 1);
      const number = Number(button.dataset.page || current + 1);
      if (button.disabled || number > (options.pageCount || 1)) continue;
      const link = element('a', { href: options.category ? pageName(options.category, number) + '#folder-stream' : homeName(number) + '#doc-tiep' });
      for (const attr of [...button.attributes]) if (!['type', 'disabled'].includes(attr.name)) link.setAttribute(attr.name, attr.value);
      link.append(...button.childNodes);
      button.replaceWith(link);
    }
    const more = find('.folder-mobile-more');
    if (more && !more.disabled && options.number < options.pageCount) {
      const link = element('a', { class: more.className, href: pageName(options.category, options.number + 1) + '#folder-stream' });
      link.textContent = more.textContent;
      link.style.textDecoration = 'none';
      more.replaceWith(link);
    }
    if (options.wishes) {
      const form = find('#wish-submit-form');
      form.setAttribute('aria-describedby', 'wish-static-note');
      const note = element('p', { class: 'form-note', id: 'wish-static-note' });
      note.textContent = 'Bản giao diện tĩnh. Chức năng gửi lời chúc sẽ được DEV tích hợp.';
      form.append(note);
      const timer = find('.wish-success-timer');
      const countdown = timer.querySelector('#wish-countdown');
      countdown.hidden = true;
      timer.replaceChildren('Minh họa trạng thái xác nhận sau khi hệ thống tiếp nhận.', countdown);
      find('.wish-jump')?.removeAttribute('hidden');
      all('.wish-card').forEach((card) => { card.hidden = false; card.classList.remove('wish-card--enter'); });
      const loadMore = find('.wish-load-more');
      if (loadMore && !options.allWishes && all('.wish-card').length > 12) {
        const link = element('a', { class: loadMore.className, href: 'wishes-all.html#wish-masonry' });
        link.textContent = loadMore.textContent;
        link.style.textDecoration = 'none';
        loadMore.replaceWith(link);
      }
      if (options.allWishes) body.classList.add('wishes-all');
      if (options.confirmation) {
        body.classList.add('wish-confirmation-sample');
        const dialog = find('#wish-success-dialog');
        dialog.setAttribute('open', '');
        const close = element('a', { href: 'wishes.html#wish-form', class: 'widget-source' });
        close.textContent = 'Đóng';
        dialog.append(close);
      }
    }
    // Radio tabs are already CSS-only. Every control requiring a JS handler is locked.
    all('button, input, select, textarea').forEach((control) => {
      if (!control.classList.contains('media-format-choice')) control.disabled = true;
    });
    const references = [
      ...all('a[href], link[href], image[href], img[src]'),
      ...all('template').flatMap((template) => [...template.content.querySelectorAll('a[href], link[href], image[href], img[src]')]),
    ];
    references.forEach((node) => {
      const key = node.hasAttribute('href') ? 'href' : 'src';
      const value = node.getAttribute(key);
      if (!value) return;
      if (value.startsWith('assets/')) node.setAttribute(key, '../' + value);
      if (node.localName !== 'a') return;
      if (value.startsWith('./')) {
        const url = new URL(value, location.origin + '/');
        node.setAttribute('href', (url.searchParams.get('theme') === 'dark' ? 'index-dark.html' : 'index.html') + url.search + url.hash);
      } else if (value.startsWith('news.html?')) {
        const url = new URL(value, location.origin + '/');
        const category = url.searchParams.get('category') || 'all';
        node.setAttribute('href', pageName(category) + url.search + url.hash);
      } else if (value.startsWith('?theme=')) {
        node.setAttribute('href', (value.includes('dark') ? 'design-system-dark.html' : 'design-system.html') + value);
      }
    });
    return '<!doctype html>\n' + doc.outerHTML.replace(/^[ \t]+$/gm, '') + '\n';
  }, { name, options });
  await writeFile(path.join(output, name), html, 'utf8');
  pages.push(name);
}

try {
  await open('/index.html');
  for (let number = 1; number <= 4; number++) {
    if (number !== 1) await page.locator(`.pagination [data-page="${number}"]`).click();
    await snapshot(homeName(number), { number, pageCount: 4 });
  }
  await open('/index.html?theme=dark');
  // Preserve the actual theme toggle and all pagination destinations.
  for (let number = 1; number <= 4; number++) {
    if (number !== 1) await page.locator(`.pagination [data-page="${number}"]`).click();
    await snapshot(homeName(number, true), { number, pageCount: 4, dark: true });
  }
  for (const category of ['all', 'tet-viet', 'cam-nang', 'multimedia', 'photo', 'video', 'podcast', 'giao-thong']) {
    await open('/news.html?category=' + category);
    const pageCount = await page.locator('.pagination [data-page]').count();
    for (let number = 1; number <= Math.max(1, pageCount); number++) {
      if (number !== 1) await page.locator(`.pagination [data-page="${number}"]`).click();
      await snapshot(folderName(category, number), { category, number, pageCount });
    }
  }
  await open('/wishes.html');
  await snapshot('wishes.html', { wishes: true });
  await snapshot('wishes-all.html', { wishes: true, allWishes: true });
  await snapshot('wishes-confirmation.html', { wishes: true, confirmation: true });
  await open('/design-system.html');
  await snapshot('design-system.html', { design: true });
  await open('/design-system.html?theme=dark');
  await snapshot('design-system-dark.html', { design: true });
  if (runtimeErrors.length) throw new Error(runtimeErrors.join('\n'));
  console.log('Exported:', pages.join(', '));

  // Verify every exported document, every internal link, and all local assets.
  const checks = [];
  const issues = [];
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const name of pages) {
      await open('/handoff/' + name);
      const result = await page.evaluate(() => {
        const body = document.body;
        const ids = [...document.querySelectorAll('[id]')].map((node) => node.id);
        const main = document.querySelector('#main');
        const nodes = [...document.querySelectorAll('[href], [src]'), ...[...document.querySelectorAll('template')].flatMap((template) => [...template.content.querySelectorAll('[href], [src]')])];
        const refs = nodes.flatMap((node) => ['href', 'src'].map((key) => node.getAttribute(key)).filter(Boolean));
        return { title: document.title, header: !!body.querySelector(':scope > header.home-header'), footer: !!body.querySelector(':scope > footer.home-footer'), main: main?.getAttribute('role') === 'main' && main.parentElement === body && (main.matches('.wrap-homepage.width_common') ? [...main.children].every((child) => child.tagName === 'SECTION') : main.matches('section') && !!main.querySelector(':scope > .layout-container')), duplicateIds: ids.length - new Set(ids).size, scripts: document.scripts.length, customComponents: [...document.querySelectorAll('*')].filter((node) => node.tagName.toLowerCase().startsWith('vds-')).length, liveControls: document.querySelectorAll('button:not(:disabled), select:not(:disabled), textarea:not(:disabled), input:not(:disabled):not(.media-format-choice)').length, overflow: document.documentElement.scrollWidth > innerWidth + 1, refs, ids };
      });
      if (!result.header || !result.footer || !result.main || result.duplicateIds || result.scripts || result.customComponents || result.liveControls || result.overflow) issues.push(`${width}px ${name}: ${JSON.stringify({ ...result, refs: undefined, ids: undefined })}`);
      if (width === 390 && /^index(?:-|\.)/.test(name)) {
        const widgetsInOrder = await page.evaluate(() => {
          const stories = document.querySelectorAll('#tin-tuc .news-feed > article');
          const holiday = document.querySelector('#tin-tuc .holiday-widget').getBoundingClientRect();
          const fireworks = document.querySelector('#tin-tuc .fireworks-widget').getBoundingClientRect();
          return holiday.bottom <= stories[0].getBoundingClientRect().top &&
            stories[2].getBoundingClientRect().bottom <= fireworks.top &&
            fireworks.bottom <= stories[3].getBoundingClientRect().top;
        });
        if (!widgetsInOrder) issues.push(`${width}px ${name}: mobile widget order differs from preview`);
      }
      if (width === 1440) checks.push({ name, refs: result.refs, ids: result.ids });
    }
  }
  const idsByPage = new Map(checks.map((check) => [check.name, new Set(check.ids)]));
  const seen = new Set();
  for (const { name, refs } of checks) for (const value of refs) {
    if (/^(?:https?:|mailto:|tel:|data:|javascript:|\/\/)/i.test(value)) continue;
    const url = new URL(value, origin + '/handoff/' + name);
    const target = decodeURIComponent(url.pathname);
    if (url.hash && target.startsWith('/handoff/') && idsByPage.has(path.basename(target)) && !idsByPage.get(path.basename(target)).has(decodeURIComponent(url.hash.slice(1)))) issues.push(`${name}: missing anchor ${value}`);
    if (!seen.has(target)) {
      seen.add(target);
      if (!(await context.request.head(origin + target)).ok()) issues.push(`${name}: broken reference ${value}`);
    }
  }
  const cssFiles = await readdir(path.join(output, 'css'));
  const specsArtifacts = /\b(?:specs-[\w-]+|data-spec-region|(?:css|js)\/specs\.(?:css|js))\b/;
  for (const name of pages) {
    if (specsArtifacts.test(await read(path.join(output, name)))) issues.push(`${name}: preview-only Specs content`);
  }
  for (const file of cssFiles) {
    const css = await read(path.join(output, 'css', file));
    if (file === 'specs.css' || specsArtifacts.test(css)) issues.push(`${file}: preview-only Specs CSS`);
    if (/@layer\b|@theme\b/.test(css)) issues.push(`${file}: non-plain CSS`);
    for (const match of css.matchAll(/url\(\s*['"]?([^)'"\s]+)['"]?\s*\)/g)) {
      if (/^(?:https?:|data:|#)/i.test(match[1])) continue;
      const target = new URL(match[1], origin + '/handoff/css/' + file);
      if (!(await context.request.head(target.href)).ok()) issues.push(`${file}: broken CSS reference ${match[1]}`);
    }
  }
  // Compare the shared layout geometry with the source at both breakpoints.
  const comparisons = [
    ['/index.html', 'index.html', ['.masthead', '.menu-inner', '.wrap-homepage', '.story-card--lead .story-image', '.holiday-widget', '.fireworks-widget', '.participation']],
    ['/news.html', 'news.html', ['.masthead', '.menu-inner', '#main', '.folder-top-lead .story-image', '#folder-news-feed']],
    ['/wishes.html', 'wishes.html', ['.masthead', '.menu-inner', '#main', '.wish-form-panel', '.wish-feed-panel']],
  ];
  const layout = async (url, selectors) => {
    await open(url);
    return page.evaluate((selectors) => selectors.map((selector) => {
      const node = document.querySelector(selector);
      return { selector, width: node.getBoundingClientRect().width, display: getComputedStyle(node).display };
    }), selectors);
  };
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const [source, file, selectors] of comparisons) {
      const expected = await layout(source, selectors);
      const actual = await layout('/handoff/' + file, selectors);
      for (let index = 0; index < selectors.length; index++) {
        if (Math.abs(expected[index].width - actual[index].width) > 1 || expected[index].display !== actual[index].display) issues.push(`${width}px ${file}: layout differs at ${selectors[index]}`);
      }
    }
  }
  if (issues.length) throw new Error(issues.join('\n'));
  console.log(`PASS: ${pages.length} HTML, ${cssFiles.length} CSS, ${seen.size} local references; desktop 1440 and mobile 390, source/hand-off geometry matched.`);
} finally {
  await browser.close();
  server.close();
}
