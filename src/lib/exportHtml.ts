import { ContentBlockDoc, PageDoc, SiteConfig } from '../types/cms';
import { sanitizeExternalUrl, sanitizeHtmlContent, scopeCss } from './sanitize';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderBlockToStaticHtml(block: ContentBlockDoc, accentColor: string): string {
  const alignStyle = `text-align:${block.align || 'left'};`;

  switch (block.type) {
    case 'hero': {
      const img = sanitizeExternalUrl(block.imageUrl);
      const btn = block.buttonLabel
        ? `<a href="${escapeHtml(block.buttonUrl || '#')}" class="cms-btn" style="background:${accentColor};">${escapeHtml(block.buttonLabel)}</a>`
        : '';
      return `<section class="cms-hero" style="${img ? `background-image:linear-gradient(to top, rgba(15,23,42,0.82), rgba(15,23,42,0.35)), url('${escapeHtml(img)}');` : `background:#0f172a;`}">
        <div class="cms-container">
          <h1>${escapeHtml(block.title)}</h1>
          ${block.subtitle ? `<p>${escapeHtml(block.subtitle)}</p>` : ''}
          ${btn}
        </div>
      </section>`;
    }
    case 'richtext': {
      const paragraphs = (block.body || '')
        .split(/\n{2,}/)
        .filter(Boolean)
        .map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br/>')}</p>`)
        .join('\n');
      return `<section class="cms-section" style="${alignStyle}">
        <div class="cms-container cms-prose">
          ${block.title ? `<h2>${escapeHtml(block.title)}</h2>` : ''}
          ${paragraphs}
        </div>
      </section>`;
    }
    case 'image': {
      const img = sanitizeExternalUrl(block.imageUrl);
      if (!img) return '';
      return `<section class="cms-section" style="${alignStyle}">
        <div class="cms-container">
          <figure class="cms-figure">
            <img src="${escapeHtml(img)}" alt="${escapeHtml(block.imageAlt || block.caption)}" />
            ${block.caption ? `<figcaption>${escapeHtml(block.caption)}</figcaption>` : ''}
          </figure>
        </div>
      </section>`;
    }
    case 'cards': {
      const cardsHtml = (block.cards || [])
        .map(
          (c) => `<article class="cms-card">
            <h3>${escapeHtml(c.title)}</h3>
            <p>${escapeHtml(c.description)}</p>
          </article>`
        )
        .join('\n');
      return `<section class="cms-section">
        <div class="cms-container">
          ${block.title ? `<h2>${escapeHtml(block.title)}</h2>` : ''}
          ${block.subtitle ? `<p class="cms-subtitle">${escapeHtml(block.subtitle)}</p>` : ''}
          <div class="cms-grid">${cardsHtml}</div>
        </div>
      </section>`;
    }
    case 'html': {
      const scopeClass = `custom-${block.id.replace(/[^a-zA-Z0-9_-]/g, '')}`;
      const css = scopeCss(block.cssContent || '', `.${scopeClass}`);
      const html = sanitizeHtmlContent(block.htmlContent || '');
      return `<section class="cms-section">
        <div class="cms-container">
          ${css ? `<style>${css}</style>` : ''}
          <div class="${scopeClass}">${html}</div>
        </div>
      </section>`;
    }
    case 'iframe_embed': {
      const url = sanitizeExternalUrl(block.iframeUrl);
      if (!url) return '';
      return `<section class="cms-section">
        <div class="cms-container">
          ${block.title ? `<h2>${escapeHtml(block.title)}</h2>` : ''}
          <iframe src="${escapeHtml(url)}" title="${escapeHtml(block.title || 'Embed iFrame')}" style="width:100%;height:${block.iframeHeight || 420}px;border:1px solid #e2e8f0;border-radius:10px;" loading="lazy"></iframe>
          ${block.caption ? `<p class="cms-caption">${escapeHtml(block.caption)}</p>` : ''}
        </div>
      </section>`;
    }
    case 'cta': {
      const btn = block.buttonLabel
        ? `<a href="${escapeHtml(block.buttonUrl || '#')}" class="cms-btn" style="background:${accentColor};">${escapeHtml(block.buttonLabel)}</a>`
        : '';
      return `<section class="cms-section cms-cta" style="${alignStyle}">
        <div class="cms-container">
          <h2>${escapeHtml(block.title)}</h2>
          ${block.subtitle ? `<p class="cms-subtitle">${escapeHtml(block.subtitle)}</p>` : ''}
          ${btn}
        </div>
      </section>`;
    }
  }
}

export function generateStandaloneWebsiteHtml(
  site: SiteConfig,
  pages: PageDoc[],
  blocksByPage: Record<string, ContentBlockDoc[]>,
  onlyPageId?: string
): string {
  const targetPages = onlyPageId
    ? pages.filter((p) => p.id === onlyPageId)
    : pages.filter((p) => p.status === 'published');

  const list = targetPages.length > 0 ? targetPages : pages.slice(0, 1);

  const navLinks = list
    .filter((p) => p.showInNav || list.length === 1)
    .map(
      (p, idx) =>
        `<button type="button" class="nav-link${idx === 0 ? ' active' : ''}" data-page="${escapeHtml(p.slug)}">${escapeHtml(p.navLabel || p.title)}</button>`
    )
    .join('\n        ');

  const pageSections = list
    .map((page, idx) => {
      let body = '';
      if (page.pageType === 'iframe') {
        if (page.iframeMode === 'srcdoc' && page.iframeCode.trim()) {
          body = `<iframe class="full-iframe" sandbox="allow-scripts allow-forms allow-modals" title="${escapeHtml(page.title)}" srcdoc="${escapeHtml(page.iframeCode)}"></iframe>`;
        } else {
          const safeUrl = sanitizeExternalUrl(page.iframeUrl);
          body = safeUrl
            ? `<iframe class="full-iframe" title="${escapeHtml(page.title)}" src="${escapeHtml(safeUrl)}" referrerpolicy="no-referrer"></iframe>`
            : `<div class="cms-container cms-section"><p>URL iframe belum diatur.</p></div>`;
        }
      } else {
        const blocks = (blocksByPage[page.id] || []).sort((a, b) => a.orderIndex - b.orderIndex);
        body = blocks.map((b) => renderBlockToStaticHtml(b, site.accentColor)).join('\n');
      }
      return `<article class="page-view${idx === 0 ? ' active' : ''}" id="page-${escapeHtml(page.slug)}">\n${body}\n</article>`;
    })
    .join('\n\n');

  const safeCustomCss = (site.customCss || '').replace(/@import[^;]*;/gi, '');

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(site.siteName)}</title>
  <meta name="description" content="${escapeHtml(site.tagline)}" />
  <style>
    :root { --accent: ${site.accentColor}; --ink: #0f172a; --muted: #475569; --line: #e2e8f0; --bg: #ffffff; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: var(--ink); background: var(--bg); line-height: 1.6; }
    .site-header { position: sticky; top: 0; z-index: 20; background: rgba(255,255,255,0.96); border-bottom: 1px solid var(--line); }
    .header-inner { max-width: 1160px; margin: 0 auto; padding: 14px 24px; display: flex; align-items: center; justify-content: space-between; gap: 24px; }
    .brand { font-size: 18px; font-weight: 700; color: var(--ink); text-decoration: none; white-space: nowrap; }
    nav { display: flex; gap: 20px; overflow-x: auto; }
    .nav-link { background: none; border: none; font: inherit; font-size: 14px; font-weight: 500; color: var(--muted); cursor: pointer; padding: 4px 0; border-bottom: 2px solid transparent; white-space: nowrap; }
    .nav-link.active, .nav-link:hover { color: var(--accent); border-bottom-color: var(--accent); }
    .page-view { display: none; }
    .page-view.active { display: block; }
    .cms-container { max-width: 1160px; margin: 0 auto; padding: 0 24px; }
    .cms-section { padding: 64px 0; }
    .cms-prose { max-width: 720px; }
    .cms-hero { padding: 112px 0; color: #ffffff; background-size: cover; background-position: center; }
    .cms-hero h1 { font-size: clamp(2rem, 4vw, 3.25rem); line-height: 1.15; margin-bottom: 16px; max-width: 760px; }
    .cms-hero p { font-size: 18px; max-width: 620px; color: rgba(255,255,255,0.88); margin-bottom: 28px; }
    h2 { font-size: 28px; margin-bottom: 12px; letter-spacing: -0.02em; }
    .cms-subtitle { font-size: 16px; color: var(--muted); margin-bottom: 28px; max-width: 640px; }
    .cms-prose p { margin-bottom: 16px; color: #334155; }
    .cms-btn { display: inline-block; padding: 12px 24px; border-radius: 8px; color: #fff; text-decoration: none; font-weight: 600; font-size: 14px; }
    .cms-figure img { width: 100%; border-radius: 10px; display: block; }
    .cms-figure figcaption, .cms-caption { margin-top: 10px; font-size: 13px; color: #64748b; }
    .cms-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 24px; }
    .cms-card { padding: 24px; border: 1px solid var(--line); border-radius: 10px; background: #fff; }
    .cms-card h3 { font-size: 17px; margin-bottom: 8px; }
    .cms-card p { font-size: 14px; color: var(--muted); }
    .cms-cta { background: #f8fafc; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
    .full-iframe { width: 100%; height: calc(100vh - 57px); border: none; display: block; }
    footer { padding: 28px 24px; text-align: center; font-size: 13px; color: #64748b; border-top: 1px solid var(--line); }
    ${safeCustomCss}
  </style>
</head>
<body>
  <header class="site-header">
    <div class="header-inner">
      <span class="brand">${escapeHtml(site.siteName)}</span>
      <nav aria-label="Navigasi utama">
        ${navLinks}
      </nav>
    </div>
  </header>

  <main>
    ${pageSections}
  </main>

  <footer>${escapeHtml(site.footerText)}</footer>

  <script>
    (function () {
      const buttons = document.querySelectorAll('.nav-link');
      const pages = document.querySelectorAll('.page-view');
      function showPage(slug) {
        buttons.forEach((b) => b.classList.toggle('active', b.dataset.page === slug));
        pages.forEach((p) => p.classList.toggle('active', p.id === 'page-' + slug));
        window.location.hash = slug;
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      buttons.forEach((btn) => {
        btn.addEventListener('click', () => showPage(btn.dataset.page));
      });
      document.addEventListener('click', (e) => {
        const anchor = e.target.closest('a[href^="#"]');
        if (!anchor) return;
        const target = anchor.getAttribute('href').slice(1);
        if (document.getElementById('page-' + target)) {
          e.preventDefault();
          showPage(target);
        }
      });
      const initial = window.location.hash.replace('#', '');
      if (initial && document.getElementById('page-' + initial)) {
        showPage(initial);
      }
    })();
  </script>
</body>
</html>`;
}

export function downloadTextFile(filename: string, content: string, mime = 'text/html;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
