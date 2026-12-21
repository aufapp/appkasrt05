import { ContentBlockDoc, PageDoc, SiteConfig } from '../types/cms';

/**
 * Generates a single, zero-build, upload-ready HTML + CSS + Vanilla JS file
 * containing the full LamanCMS dynamic website builder, drag-and-drop pages
 * and blocks, full-page iframe support, localStorage persistence, optional
 * Firebase Firestore v11 CDN sync, and built-in Indonesian tutorial.
 */
export function generateHostingCmsHtml(
  site: SiteConfig,
  pages: PageDoc[],
  blocksByPage: Record<string, ContentBlockDoc[]>
): string {
  const safeInitialData = JSON.stringify({
    site: {
      siteName: site.siteName,
      tagline: site.tagline,
      accentColor: site.accentColor,
      footerText: site.footerText,
      customCss: site.customCss || '',
    },
    pages: pages.map((p) => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      navLabel: p.navLabel,
      seoDescription: p.seoDescription || '',
      pageType: p.pageType,
      status: p.status,
      showInNav: p.showInNav,
      orderIndex: p.orderIndex,
      iframeMode: p.iframeMode,
      iframeUrl: p.iframeUrl || '',
      iframeCode: p.iframeCode || '',
      iframeShowBar: p.iframeShowBar !== false,
    })),
    blocksByPage: Object.fromEntries(
      Object.entries(blocksByPage).map(([pid, list]) => [
        pid,
        list.map((b) => ({
          id: b.id,
          type: b.type,
          orderIndex: b.orderIndex,
          title: b.title || '',
          subtitle: b.subtitle || '',
          body: b.body || '',
          imageUrl: b.imageUrl?.startsWith('/src/assets/') ? '' : b.imageUrl || '',
          imageAlt: b.imageAlt || '',
          caption: b.caption || '',
          buttonLabel: b.buttonLabel || '',
          buttonUrl: b.buttonUrl || '',
          htmlContent: b.htmlContent || '',
          cssContent: b.cssContent || '',
          iframeUrl: b.iframeUrl || '',
          iframeHeight: b.iframeHeight || 420,
          align: b.align || 'left',
          cards: b.cards || [],
        })),
      ])
    ),
  }).replace(/<\/script/gi, '<\\/script');

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>LamanCMS — Siap Hosting (HTML, CSS, JS & Firebase)</title>
  <style>
    :root {
      --accent: ${site.accentColor || '#1D4ED8'};
      --ink: #0f172a;
      --muted: #475569;
      --soft: #f8fafc;
      --line: #e2e8f0;
      --surface: #ffffff;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: var(--ink);
      background: var(--soft);
      line-height: 1.55;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }
    .topbar {
      position: sticky;
      top: 0;
      z-index: 40;
      height: 60px;
      background: #fff;
      border-bottom: 1px solid var(--line);
      padding: 0 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
    }
    .brand { font-size: 18px; font-weight: 700; letter-spacing: -0.02em; background: none; border: 0; cursor: pointer; color: var(--ink); white-space: nowrap; }
    .top-nav { display: flex; gap: 22px; overflow-x: auto; }
    .top-nav button {
      background: none;
      border: 0;
      border-bottom: 2px solid transparent;
      padding: 18px 0;
      font: inherit;
      font-size: 14px;
      font-weight: 500;
      color: var(--muted);
      cursor: pointer;
      white-space: nowrap;
    }
    .top-nav button.active, .top-nav button:hover { color: var(--ink); border-bottom-color: var(--accent); }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 8px 14px;
      font: inherit;
      font-size: 13px;
      font-weight: 600;
      border-radius: 8px;
      border: 1px solid var(--line);
      background: #fff;
      color: var(--ink);
      cursor: pointer;
      white-space: nowrap;
    }
    .btn:hover { background: #f1f5f9; }
    .btn-primary { background: var(--accent); border-color: var(--accent); color: #fff; }
    .btn-primary:hover { opacity: 0.92; background: var(--accent); }
    .btn-danger { color: #b91c1c; border-color: #fecaca; background: #fef2f2; }
    .btn-danger:hover { background: #fee2e2; }
    .btn-sm { padding: 5px 10px; font-size: 12px; }

    /* Sub-nav for public site */
    .site-subnav {
      background: #fff;
      border-bottom: 1px solid var(--line);
      padding: 0 24px;
      display: flex;
      align-items: center;
      gap: 24px;
      height: 48px;
      overflow-x: auto;
    }
    .site-subnav .site-title { font-weight: 700; font-size: 14px; white-space: nowrap; }
    .site-subnav button {
      background: none;
      border: 0;
      border-bottom: 2px solid transparent;
      padding: 12px 0;
      font: inherit;
      font-size: 14px;
      color: var(--muted);
      cursor: pointer;
      white-space: nowrap;
    }
    .site-subnav button.active { color: var(--accent); border-bottom-color: var(--accent); font-weight: 600; }

    /* Public content blocks */
    .container { max-width: 1120px; margin: 0 auto; padding: 0 24px; }
    .sec { padding: 56px 0; background: #fff; }
    .sec-alt { background: var(--soft); border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
    .hero { background: linear-gradient(135deg, #0f172a, #1e293b); color: #fff; padding: 92px 24px; background-size: cover; background-position: center; }
    .hero h1 { font-size: clamp(28px, 4vw, 48px); line-height: 1.15; margin-bottom: 14px; max-width: 720px; }
    .hero p { font-size: 17px; color: rgba(255,255,255,0.86); max-width: 600px; margin-bottom: 24px; }
    .cards-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 20px; margin-top: 24px; }
    .card { background: #fff; border: 1px solid var(--line); border-radius: 10px; padding: 22px; }
    .card h3 { font-size: 17px; margin-bottom: 8px; }
    .card p { font-size: 14px; color: var(--muted); }
    .prose { max-width: 700px; }
    .prose h2 { font-size: 28px; margin-bottom: 14px; }
    .prose p { margin-bottom: 14px; color: #334155; white-space: pre-line; }
    .full-iframe { width: 100%; height: calc(100vh - 108px); border: 0; display: block; background: #fff; }
    .iframe-bar { height: 42px; padding: 0 16px; background: #f8fafc; border-bottom: 1px solid var(--line); display: flex; align-items: center; justify-content: space-between; font-size: 12px; color: var(--muted); }
    footer.site-footer { background: #fff; border-top: 1px solid var(--line); padding: 24px; text-align: center; font-size: 13px; color: #64748b; margin-top: auto; }

    /* Editor Layout */
    .editor-layout { flex: 1; display: grid; grid-template-columns: 270px 1fr 310px; min-height: calc(100vh - 60px); }
    @media (max-width: 1024px) {
      .editor-layout { grid-template-columns: 1fr; }
    }
    .sidebar { background: var(--soft); border-right: 1px solid var(--line); padding: 16px; display: flex; flex-direction: column; gap: 12px; }
    .canvas-area { background: #f1f5f9; display: flex; flex-direction: column; min-width: 0; }
    .palette-bar { background: #fff; border-bottom: 1px solid var(--line); padding: 10px 16px; display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
    .canvas-scroll { padding: 24px; flex: 1; overflow-y: auto; }
    .canvas-inner { max-width: 820px; margin: 0 auto; display: flex; flex-direction: column; gap: 14px; }
    .inspector { background: #fff; border-left: 1px solid var(--line); padding: 16px; overflow-y: auto; }

    .page-item {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 9px 10px;
      border-radius: 8px;
      border: 1px solid transparent;
      cursor: pointer;
      user-select: none;
    }
    .page-item:hover { background: #fff; }
    .page-item.active { background: #fff; border-color: #cbd5e1; box-shadow: 0 1px 2px rgba(15,23,42,0.06); }
    .page-item.dragging, .block-wrap.dragging { opacity: 0.45; border-style: dashed; border-color: var(--accent); }
    .drag-handle { color: #94a3b8; cursor: grab; font-size: 14px; padding: 2px 4px; }
    .page-meta { font-size: 11px; color: #64748b; }

    .block-wrap { background: #fff; border: 1px solid var(--line); border-radius: 10px; overflow: hidden; }
    .block-wrap.active { border-color: var(--accent); box-shadow: 0 0 0 2px rgba(29,78,216,0.12); }
    .block-head { background: #f8fafc; border-bottom: 1px solid var(--line); padding: 6px 12px; display: flex; align-items: center; justify-content: space-between; font-size: 12px; font-weight: 600; color: #334155; }
    .block-preview { padding: 18px; font-size: 14px; cursor: pointer; }

    .field { margin-bottom: 14px; }
    .field label { display: block; font-size: 12px; font-weight: 600; color: #334155; margin-bottom: 5px; }
    .field input, .field textarea, .field select {
      width: 100%;
      padding: 8px 10px;
      border: 1px solid #cbd5e1;
      border-radius: 7px;
      font: inherit;
      font-size: 13px;
      background: #fff;
    }
    .field textarea.code { font-family: ui-monospace, SFMono-Regular, monospace; background: #0f172a; color: #e2e8f0; border-color: #1e293b; font-size: 12px; }

    .tutorial-wrap { max-width: 820px; margin: 0 auto; padding: 48px 24px; background: #fff; min-height: calc(100vh - 60px); }
    .tutorial-wrap h1 { font-size: 30px; margin-bottom: 12px; }
    .tutorial-wrap h2 { font-size: 20px; margin: 28px 0 10px; padding-top: 20px; border-top: 1px solid var(--line); }
    .tutorial-wrap p, .tutorial-wrap li { font-size: 15px; color: #334155; margin-bottom: 8px; }
    .tutorial-wrap ol, .tutorial-wrap ul { padding-left: 20px; }
    pre.codebox { background: #0f172a; color: #e2e8f0; padding: 16px; border-radius: 10px; font-size: 12px; overflow-x: auto; font-family: ui-monospace, SFMono-Regular, monospace; }

    .toast { position: fixed; bottom: 20px; right: 20px; background: #0f172a; color: #fff; padding: 10px 16px; border-radius: 8px; font-size: 13px; z-index: 80; display: none; }
    .modal-bg { position: fixed; inset: 0; background: rgba(15,23,42,0.45); display: none; align-items: center; justify-content: center; padding: 16px; z-index: 70; }
    .modal-bg.open { display: flex; }
    .modal { background: #fff; border-radius: 12px; width: 100%; max-width: 520px; padding: 24px; border: 1px solid var(--line); max-height: 90vh; overflow-y: auto; }
  </style>
</head>
<body>
  <header class="topbar">
    <button class="brand" id="btnBrand">LamanCMS</button>
    <nav class="top-nav">
      <button data-view="site" class="active">Situs</button>
      <button data-view="editor">Editor CMS</button>
      <button data-view="tutorial">Tutorial & Firebase</button>
    </nav>
    <button class="btn btn-primary btn-sm" id="btnExportStatic">Unduh Situs Statis</button>
  </header>

  <main id="appRoot"></main>

  <!-- Modal Tambah Halaman -->
  <div class="modal-bg" id="newPageModal">
    <div class="modal">
      <h2 style="font-size:18px;margin-bottom:14px;">Tambah Halaman Dinamis</h2>
      <div class="field">
        <label for="npType">Tipe Halaman</label>
        <select id="npType">
          <option value="builder">Halaman Blok (Drag-and-Drop)</option>
          <option value="iframe">iFrame Full Page (URL / HTML+CSS+JS)</option>
        </select>
      </div>
      <div class="field">
        <label for="npTitle">Judul Halaman</label>
        <input id="npTitle" type="text" placeholder="mis. Portofolio" />
      </div>
      <div class="field">
        <label for="npNav">Label Menu</label>
        <input id="npNav" type="text" placeholder="Portofolio" />
      </div>
      <div id="npIframeFields" style="display:none;">
        <div class="field">
          <label for="npIframeMode">Sumber iFrame</label>
          <select id="npIframeMode">
            <option value="url">URL Eksternal (https://)</option>
            <option value="srcdoc">Kode HTML/CSS/JS Mandiri</option>
          </select>
        </div>
        <div class="field">
          <label for="npIframeUrl">URL iFrame (untuk mode URL)</label>
          <input id="npIframeUrl" type="url" placeholder="https://example.com" />
        </div>
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:18px;">
        <button class="btn" id="btnCancelNewPage">Batal</button>
        <button class="btn btn-primary" id="btnConfirmNewPage">Buat Halaman</button>
      </div>
    </div>
  </div>

  <div class="toast" id="toast"></div>

  <script type="module">
    // --- Initial Seed Data exported from LamanCMS ---
    const STORAGE_KEY = 'lamancms_hosting_data_v1';
    const FB_CONFIG_KEY = 'lamancms_firebase_config_v1';
    const INITIAL_DATA = ${safeInitialData};

    let state = loadState();
    let currentView = 'site';
    let activePageId = state.pages[0]?.id || '';
    let selectedBlockId = null;
    let showSiteSettings = false;
    let firebaseDb = null;
    let fbModules = null;

    function uid(prefix) {
      return prefix + '-' + Math.random().toString(36).slice(2, 10);
    }
    function slugify(str) {
      return (str || 'halaman').toLowerCase().replace(/[^a-z0-9\\s-]/g, '').trim().replace(/\\s+/g, '-') || 'halaman';
    }
    function esc(s) {
      return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    }
    function safeUrl(u) {
      const t = (u || '').trim();
      if (!t) return '';
      return /^https?:\\/\\//i.test(t) ? t : '';
    }
    function toast(msg) {
      const el = document.getElementById('toast');
      el.textContent = msg;
      el.style.display = 'block';
      clearTimeout(window.__toastTimer);
      window.__toastTimer = setTimeout(() => { el.style.display = 'none'; }, 2800);
    }
    function loadState() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) return JSON.parse(raw);
      } catch (e) {}
      return JSON.parse(JSON.stringify(INITIAL_DATA));
    }
    function saveLocal() {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      document.documentElement.style.setProperty('--accent', state.site.accentColor || '#1D4ED8');
    }
    async function syncToFirebaseIfReady() {
      if (!firebaseDb || !fbModules) return;
      try {
        const ref = fbModules.doc(firebaseDb, 'cms_hosting', 'main');
        await fbModules.setDoc(ref, {
          site: state.site,
          pages: state.pages,
          blocksByPage: state.blocksByPage,
          updatedAt: new Date().toISOString()
        });
      } catch (e) {
        console.error('Firebase sync error:', e);
        toast('Gagal sinkron ke Firebase: ' + e.message);
      }
    }
    async function persistState(message) {
      saveLocal();
      await syncToFirebaseIfReady();
      if (message) toast(message);
    }

    async function initFirebaseFromSavedConfig() {
      try {
        const raw = localStorage.getItem(FB_CONFIG_KEY);
        if (!raw) return;
        const cfg = JSON.parse(raw);
        if (!cfg || !cfg.apiKey || !cfg.projectId) return;
        const appMod = await import('https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js');
        const fsMod = await import('https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js');
        const app = appMod.initializeApp(cfg);
        firebaseDb = fsMod.getFirestore(app);
        fbModules = fsMod;
        const snap = await fsMod.getDoc(fsMod.doc(firebaseDb, 'cms_hosting', 'main'));
        if (snap.exists()) {
          const remote = snap.data();
          if (remote.site && Array.isArray(remote.pages)) {
            state = remote;
            saveLocal();
            activePageId = state.pages[0]?.id || '';
            render();
            toast('Data dimuat dari Firebase Firestore.');
          }
        }
      } catch (e) {
        console.error('Firebase init error:', e);
      }
    }

    // --- Block Renderers ---
    function renderBlockHtml(b) {
      const accent = state.site.accentColor || '#1D4ED8';
      const align = b.align || 'left';
      if (b.type === 'hero') {
        const bg = safeUrl(b.imageUrl) ? "linear-gradient(to top, rgba(15,23,42,.82), rgba(15,23,42,.38)), url('" + esc(safeUrl(b.imageUrl)) + "')" : 'linear-gradient(135deg, #0f172a, #1e293b)';
        return '<section class="hero" style="background-image:' + bg + ';text-align:' + align + ';"><div class="container">' +
          '<h1 style="margin-inline:' + (align === 'center' ? 'auto' : '0') + ';">' + esc(b.title) + '</h1>' +
          '<p style="margin-inline:' + (align === 'center' ? 'auto' : '0') + ';">' + esc(b.subtitle) + '</p>' +
          (b.buttonLabel ? '<a class="btn btn-primary" style="background:' + accent + ';border-color:' + accent + ';" href="' + esc(b.buttonUrl || '#') + '">' + esc(b.buttonLabel) + '</a>' : '') +
          '</div></section>';
      }
      if (b.type === 'richtext') {
        return '<section class="sec" style="text-align:' + align + ';"><div class="container prose" style="margin-inline:' + (align === 'center' ? 'auto' : '0') + ';">' +
          (b.title ? '<h2>' + esc(b.title) + '</h2>' : '') +
          '<p>' + esc(b.body) + '</p></div></section>';
      }
      if (b.type === 'image') {
        const u = safeUrl(b.imageUrl);
        return '<section class="sec" style="text-align:' + align + ';"><div class="container">' +
          (u ? '<img src="' + esc(u) + '" alt="' + esc(b.imageAlt) + '" style="max-width:100%;border-radius:10px;border:1px solid #e2e8f0;" />' : '<div style="padding:40px;background:#f1f5f9;border-radius:10px;color:#64748b;">Tambahkan URL gambar https:// di panel kanan.</div>') +
          (b.caption ? '<p style="margin-top:8px;font-size:13px;color:#64748b;">' + esc(b.caption) + '</p>' : '') +
          '</div></section>';
      }
      if (b.type === 'cards') {
        const items = (b.cards || []).map((c) => '<div class="card"><h3>' + esc(c.title) + '</h3><p>' + esc(c.description) + '</p></div>').join('');
        return '<section class="sec sec-alt"><div class="container">' +
          (b.title ? '<h2 style="font-size:26px;">' + esc(b.title) + '</h2>' : '') +
          (b.subtitle ? '<p style="color:#475569;margin-top:6px;">' + esc(b.subtitle) + '</p>' : '') +
          '<div class="cards-grid">' + items + '</div></div></section>';
      }
      if (b.type === 'html') {
        const safeCss = (b.cssContent || '').replace(/@import[^;]*;/gi, '');
        return '<section class="sec"><div class="container">' +
          (b.title ? '<h2 style="font-size:22px;margin-bottom:12px;">' + esc(b.title) + '</h2>' : '') +
          (safeCss ? '<style>' + safeCss + '</style>' : '') +
          '<div>' + (b.htmlContent || '') + '</div></div></section>';
      }
      if (b.type === 'iframe_embed') {
        const u = safeUrl(b.iframeUrl);
        return '<section class="sec"><div class="container">' +
          (b.title ? '<h2 style="font-size:22px;margin-bottom:12px;">' + esc(b.title) + '</h2>' : '') +
          (u ? '<iframe src="' + esc(u) + '" style="width:100%;height:' + (b.iframeHeight || 400) + 'px;border:1px solid #e2e8f0;border-radius:10px;" loading="lazy"></iframe>' : '<div style="padding:32px;background:#f8fafc;border:1px dashed #cbd5e1;border-radius:10px;text-align:center;">URL embed belum diisi</div>') +
          '</div></section>';
      }
      if (b.type === 'cta') {
        return '<section class="sec sec-alt" style="text-align:' + align + ';"><div class="container">' +
          '<h2 style="font-size:26px;margin-bottom:8px;">' + esc(b.title) + '</h2>' +
          '<p style="color:#475569;margin-bottom:20px;">' + esc(b.subtitle) + '</p>' +
          (b.buttonLabel ? '<a class="btn btn-primary" style="background:' + accent + ';border-color:' + accent + ';" href="' + esc(b.buttonUrl || '#') + '">' + esc(b.buttonLabel) + '</a>' : '') +
          '</div></section>';
      }
      return '';
    }

    // --- Main Views ---
    function render() {
      document.documentElement.style.setProperty('--accent', state.site.accentColor || '#1D4ED8');
      document.querySelectorAll('.top-nav button').forEach((b) => {
        b.classList.toggle('active', b.dataset.view === currentView);
      });
      const root = document.getElementById('appRoot');
      if (currentView === 'site') renderPublicSite(root);
      else if (currentView === 'editor') renderEditor(root);
      else renderTutorial(root);
    }

    function renderPublicSite(root) {
      const pubPages = [...state.pages].filter((p) => p.status === 'published').sort((a, b) => a.orderIndex - b.orderIndex);
      const active = pubPages.find((p) => p.id === activePageId) || pubPages[0] || state.pages[0];
      if (!active) {
        root.innerHTML = '<div class="container" style="padding:60px 24px;text-align:center;"><h2>Belum ada halaman publik.</h2></div>';
        return;
      }
      activePageId = active.id;
      const navBtns = pubPages.filter((p) => p.showInNav).map((p) =>
        '<button data-pid="' + esc(p.id) + '" class="' + (p.id === active.id ? 'active' : '') + '">' + esc(p.navLabel || p.title) + '</button>'
      ).join('');
      let content = '';
      if (active.pageType === 'iframe') {
        content = '<div class="iframe-bar"><span><strong>' + esc(active.title) + '</strong> · ' + (active.iframeMode === 'srcdoc' ? 'HTML/CSS/JS Sandbox' : esc(active.iframeUrl)) + '</span>' +
          '<button class="btn btn-sm" id="btnEditCurrent">Sunting</button></div>';
        if (active.iframeMode === 'srcdoc') {
          content += '<iframe class="full-iframe" sandbox="allow-scripts allow-forms allow-modals" srcdoc="' + esc(active.iframeCode) + '"></iframe>';
        } else {
          content += '<iframe class="full-iframe" src="' + esc(safeUrl(active.iframeUrl)) + '"></iframe>';
        }
      } else {
        const blocks = (state.blocksByPage[active.id] || []).slice().sort((a, b) => a.orderIndex - b.orderIndex);
        content = blocks.map(renderBlockHtml).join('') +
          '<footer class="site-footer">' + esc(state.site.footerText) + '</footer>';
      }
      root.innerHTML = '<div class="site-subnav"><span class="site-title">' + esc(state.site.siteName) + '</span>' + navBtns + '</div>' + content;
      root.querySelectorAll('.site-subnav button[data-pid]').forEach((btn) => {
        btn.onclick = () => { activePageId = btn.dataset.pid; render(); };
      });
      const editBtn = document.getElementById('btnEditCurrent');
      if (editBtn) editBtn.onclick = () => { currentView = 'editor'; render(); };
    }

    function renderEditor(root) {
      const sorted = [...state.pages].sort((a, b) => a.orderIndex - b.orderIndex);
      const active = sorted.find((p) => p.id === activePageId) || sorted[0];
      if (active) activePageId = active.id;

      const pageItems = sorted.map((p) =>
        '<div class="page-item ' + (!showSiteSettings && p.id === activePageId ? 'active' : '') + '" draggable="true" data-drag-page="' + esc(p.id) + '">' +
        '<span class="drag-handle" title="Seret untuk mengurutkan">⋮⋮</span>' +
        '<div style="flex:1;min-width:0;" data-select-page="' + esc(p.id) + '">' +
        '<div style="font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(p.navLabel || p.title) + '</div>' +
        '<div class="page-meta">' + (p.pageType === 'iframe' ? 'iFrame' : 'Blok') + ' · ' + (p.status === 'published' ? 'Publik' : 'Draf') + '</div></div></div>'
      ).join('');

      let centerHtml = '';
      let inspectorHtml = '';

      if (showSiteSettings) {
        centerHtml = '<div class="canvas-scroll"><div class="canvas-inner" style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:24px;">' +
          '<h2 style="font-size:20px;margin-bottom:14px;">Pengaturan Situs</h2>' +
          '<div class="field"><label>Nama Website</label><input id="stName" value="' + esc(state.site.siteName) + '" /></div>' +
          '<div class="field"><label>Tagline</label><input id="stTag" value="' + esc(state.site.tagline) + '" /></div>' +
          '<div class="field"><label>Warna Aksen</label><select id="stColor">' +
          ['#1D4ED8','#0F172A','#15803D','#4338CA','#B45309'].map((c) => '<option value="' + c + '"' + (state.site.accentColor === c ? ' selected' : '') + '>' + c + '</option>').join('') +
          '</select></div>' +
          '<div class="field"><label>Teks Footer</label><input id="stFooter" value="' + esc(state.site.footerText) + '" /></div>' +
          '<button class="btn btn-primary" id="btnSaveSite">Simpan Pengaturan</button></div></div>';
      } else if (active && active.pageType === 'iframe') {
        centerHtml = '<div class="canvas-scroll"><div class="canvas-inner" style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:24px;">' +
          '<h2 style="font-size:20px;margin-bottom:12px;">Editor iFrame Full Page: ' + esc(active.title) + '</h2>' +
          '<div class="field"><label>Mode</label><select id="ifMode"><option value="url"' + (active.iframeMode === 'url' ? ' selected' : '') + '>URL Eksternal</option><option value="srcdoc"' + (active.iframeMode === 'srcdoc' ? ' selected' : '') + '>Kode HTML/CSS/JS Mandiri</option></select></div>' +
          '<div class="field"><label>URL iFrame (HTTPS)</label><input id="ifUrl" value="' + esc(active.iframeUrl) + '" placeholder="https://example.com" /></div>' +
          '<div class="field"><label>Kode HTML/CSS/JS (untuk mode srcdoc)</label><textarea id="ifCode" rows="12" class="code">' + esc(active.iframeCode) + '</textarea></div>' +
          '<button class="btn btn-primary" id="btnSaveIframe">Simpan Halaman iFrame</button></div></div>';
        inspectorHtml = renderPageInspector(active);
      } else if (active) {
        const blocks = (state.blocksByPage[active.id] || []).slice().sort((a, b) => a.orderIndex - b.orderIndex);
        if (!blocks.find((b) => b.id === selectedBlockId)) selectedBlockId = blocks[0]?.id || null;
        const palette = [
          ['hero','Hero'],['richtext','Teks'],['image','Gambar'],['cards','Kartu'],['html','HTML/CSS'],['iframe_embed','iFrame'],['cta','CTA']
        ].map(([t, label]) => '<button class="btn btn-sm" data-add-block="' + t + '">+ ' + label + '</button>').join('');
        const blockList = blocks.map((b) =>
          '<div class="block-wrap ' + (b.id === selectedBlockId ? 'active' : '') + '" draggable="true" data-drag-block="' + esc(b.id) + '">' +
          '<div class="block-head"><span><span class="drag-handle">⋮⋮</span> ' + esc(b.type.toUpperCase()) + '</span>' +
          '<button class="btn btn-danger btn-sm" data-del-block="' + esc(b.id) + '">Hapus</button></div>' +
          '<div class="block-preview" data-sel-block="' + esc(b.id) + '"><strong>' + esc(b.title || '(Tanpa judul)') + '</strong><div style="font-size:12px;color:#64748b;margin-top:4px;">' + esc((b.subtitle || b.body || b.caption || b.iframeUrl || '').slice(0, 120)) + '</div></div></div>'
        ).join('');
        centerHtml = '<div class="palette-bar"><span style="font-size:12px;color:#64748b;margin-right:4px;">Tambah Blok:</span>' + palette + '</div>' +
          '<div class="canvas-scroll"><div class="canvas-inner">' + (blockList || '<div style="text-align:center;padding:48px;color:#64748b;border:1px dashed #cbd5e1;border-radius:10px;background:#fff;">Belum ada blok. Klik salah satu tombol di atas.</div>') + '</div></div>';

        const sel = blocks.find((b) => b.id === selectedBlockId);
        inspectorHtml = sel ? renderBlockInspector(sel) + '<hr style="margin:20px 0;border:0;border-top:1px solid #e2e8f0;" />' + renderPageInspector(active) : renderPageInspector(active);
      }

      root.innerHTML = '<div class="editor-layout">' +
        '<aside class="sidebar">' +
          '<button class="btn btn-primary" id="btnOpenNewPage">+ Tambah Halaman Baru</button>' +
          '<div style="font-size:11px;color:#64748b;">Seret ikon ⋮⋮ untuk ubah urutan menu</div>' +
          '<div style="display:flex;flex-direction:column;gap:4px;flex:1;">' + pageItems + '</div>' +
          '<button class="btn" id="btnShowSettings">Pengaturan Situs</button>' +
          '<button class="btn" id="btnPreviewSite">Lihat Situs Publik</button>' +
        '</aside>' +
        '<section class="canvas-area">' + centerHtml + '</section>' +
        '<aside class="inspector">' + inspectorHtml + '</aside>' +
      '</div>';

      bindEditorEvents(active, sorted);
    }

    function renderPageInspector(p) {
      return '<h3 style="font-size:14px;margin-bottom:10px;">Pengaturan Halaman</h3>' +
        '<div class="field"><label>Judul</label><input id="pgTitle" value="' + esc(p.title) + '" /></div>' +
        '<div class="field"><label>Label Menu</label><input id="pgNav" value="' + esc(p.navLabel) + '" /></div>' +
        '<div class="field"><label>Status</label><select id="pgStatus"><option value="published"' + (p.status === 'published' ? ' selected' : '') + '>Publik</option><option value="draft"' + (p.status === 'draft' ? ' selected' : '') + '>Draf</option></select></div>' +
        '<div style="display:flex;gap:8px;"><button class="btn btn-primary btn-sm" style="flex:1;" id="btnSavePageMeta">Simpan</button>' +
        '<button class="btn btn-danger btn-sm" id="btnDeletePage">Hapus</button></div>';
    }

    function renderBlockInspector(b) {
      return '<h3 style="font-size:14px;margin-bottom:10px;">Edit Blok: ' + esc(b.type.toUpperCase()) + '</h3>' +
        '<div class="field"><label>Judul</label><input id="blkTitle" value="' + esc(b.title) + '" /></div>' +
        '<div class="field"><label>Subjudul</label><input id="blkSub" value="' + esc(b.subtitle) + '" /></div>' +
        (b.type === 'richtext' ? '<div class="field"><label>Isi Teks</label><textarea id="blkBody" rows="5">' + esc(b.body) + '</textarea></div>' : '') +
        (b.type === 'hero' || b.type === 'image' ? '<div class="field"><label>URL Gambar (https://)</label><input id="blkImg" value="' + esc(b.imageUrl) + '" /></div>' : '') +
        (b.type === 'html' ? '<div class="field"><label>HTML</label><textarea id="blkHtml" rows="5" class="code">' + esc(b.htmlContent) + '</textarea></div><div class="field"><label>CSS</label><textarea id="blkCss" rows="4" class="code">' + esc(b.cssContent) + '</textarea></div>' : '') +
        (b.type === 'iframe_embed' ? '<div class="field"><label>URL Embed iFrame</label><input id="blkIfUrl" value="' + esc(b.iframeUrl) + '" /></div>' : '') +
        (b.type === 'hero' || b.type === 'cta' ? '<div class="field"><label>Label Tombol</label><input id="blkBtnLbl" value="' + esc(b.buttonLabel) + '" /></div><div class="field"><label>Tautan Tombol</label><input id="blkBtnUrl" value="' + esc(b.buttonUrl) + '" /></div>' : '') +
        '<button class="btn btn-primary btn-sm" style="width:100%;" id="btnSaveBlock">Simpan Blok</button>';
    }

    function bindEditorEvents(active, sortedPages) {
      document.getElementById('btnOpenNewPage').onclick = () => document.getElementById('newPageModal').classList.add('open');
      document.getElementById('btnShowSettings').onclick = () => { showSiteSettings = true; render(); };
      document.getElementById('btnPreviewSite').onclick = () => { currentView = 'site'; render(); };

      document.querySelectorAll('[data-select-page]').forEach((el) => {
        el.onclick = () => { showSiteSettings = false; activePageId = el.dataset.selectPage; selectedBlockId = null; render(); };
      });

      // Drag-and-drop reorder pages
      let dragPageId = null;
      document.querySelectorAll('[data-drag-page]').forEach((el) => {
        el.ondragstart = () => { dragPageId = el.dataset.dragPage; el.classList.add('dragging'); };
        el.ondragend = () => { el.classList.remove('dragging'); };
        el.ondragover = (e) => e.preventDefault();
        el.ondrop = async (e) => {
          e.preventDefault();
          const targetId = el.dataset.dragPage;
          if (!dragPageId || dragPageId === targetId) return;
          const arr = [...sortedPages];
          const from = arr.findIndex((p) => p.id === dragPageId);
          const to = arr.findIndex((p) => p.id === targetId);
          const [moved] = arr.splice(from, 1);
          arr.splice(to, 0, moved);
          arr.forEach((p, i) => { p.orderIndex = i; });
          state.pages = arr;
          await persistState('Urutan menu halaman diperbarui.');
          render();
        };
      });

      // Save site settings
      const btnSite = document.getElementById('btnSaveSite');
      if (btnSite) btnSite.onclick = async () => {
        state.site.siteName = document.getElementById('stName').value;
        state.site.tagline = document.getElementById('stTag').value;
        state.site.accentColor = document.getElementById('stColor').value;
        state.site.footerText = document.getElementById('stFooter').value;
        await persistState('Pengaturan situs disimpan.');
        render();
      };

      // Save iframe page
      const btnIf = document.getElementById('btnSaveIframe');
      if (btnIf && active) btnIf.onclick = async () => {
        active.iframeMode = document.getElementById('ifMode').value;
        active.iframeUrl = document.getElementById('ifUrl').value;
        active.iframeCode = document.getElementById('ifCode').value;
        await persistState('Halaman iFrame disimpan.');
        render();
      };

      // Add block
      document.querySelectorAll('[data-add-block]').forEach((btn) => {
        btn.onclick = async () => {
          if (!active) return;
          const type = btn.dataset.addBlock;
          const list = state.blocksByPage[active.id] || [];
          const newBlk = {
            id: uid('blk'), type, orderIndex: list.length,
            title: 'Judul ' + type, subtitle: 'Deskripsi singkat blok baru.',
            body: 'Tulis isi paragraf Anda di sini.', imageUrl: '', imageAlt: '', caption: '',
            buttonLabel: 'Pelajari', buttonUrl: '#', htmlContent: '<div>Blok HTML Kustom</div>', cssContent: '',
            iframeUrl: 'https://www.openstreetmap.org/export/embed.html?bbox=106.79%2C-6.24%2C106.86%2C-6.17&layer=mapnik',
            iframeHeight: 400, align: 'left',
            cards: [{ title: 'Fitur 1', description: 'Deskripsi fitur.' }, { title: 'Fitur 2', description: 'Deskripsi fitur.' }]
          };
          list.push(newBlk);
          state.blocksByPage[active.id] = list;
          selectedBlockId = newBlk.id;
          await persistState('Blok ditambahkan.');
          render();
        };
      });

      // Select & delete block
      document.querySelectorAll('[data-sel-block]').forEach((el) => {
        el.onclick = () => { selectedBlockId = el.dataset.selBlock; render(); };
      });
      document.querySelectorAll('[data-del-block]').forEach((el) => {
        el.onclick = async () => {
          if (!active) return;
          const bid = el.dataset.delBlock;
          state.blocksByPage[active.id] = (state.blocksByPage[active.id] || []).filter((b) => b.id !== bid);
          if (selectedBlockId === bid) selectedBlockId = null;
          await persistState('Blok dihapus.');
          render();
        };
      });

      // Drag-and-drop reorder blocks
      let dragBlockId = null;
      document.querySelectorAll('[data-drag-block]').forEach((el) => {
        el.ondragstart = () => { dragBlockId = el.dataset.dragBlock; el.classList.add('dragging'); };
        el.ondragend = () => { el.classList.remove('dragging'); };
        el.ondragover = (e) => e.preventDefault();
        el.ondrop = async (e) => {
          e.preventDefault();
          if (!active || !dragBlockId || dragBlockId === el.dataset.dragBlock) return;
          const list = [...(state.blocksByPage[active.id] || [])].sort((a, b) => a.orderIndex - b.orderIndex);
          const from = list.findIndex((b) => b.id === dragBlockId);
          const to = list.findIndex((b) => b.id === el.dataset.dragBlock);
          const [moved] = list.splice(from, 1);
          list.splice(to, 0, moved);
          list.forEach((b, i) => { b.orderIndex = i; });
          state.blocksByPage[active.id] = list;
          await persistState('Urutan blok diperbarui.');
          render();
        };
      });

      // Save block edits
      const btnSaveBlk = document.getElementById('btnSaveBlock');
      if (btnSaveBlk && active) btnSaveBlk.onclick = async () => {
        const list = state.blocksByPage[active.id] || [];
        const b = list.find((item) => item.id === selectedBlockId);
        if (!b) return;
        const g = (id) => document.getElementById(id);
        if (g('blkTitle')) b.title = g('blkTitle').value;
        if (g('blkSub')) b.subtitle = g('blkSub').value;
        if (g('blkBody')) b.body = g('blkBody').value;
        if (g('blkImg')) b.imageUrl = g('blkImg').value;
        if (g('blkHtml')) b.htmlContent = g('blkHtml').value;
        if (g('blkCss')) b.cssContent = g('blkCss').value;
        if (g('blkIfUrl')) b.iframeUrl = g('blkIfUrl').value;
        if (g('blkBtnLbl')) b.buttonLabel = g('blkBtnLbl').value;
        if (g('blkBtnUrl')) b.buttonUrl = g('blkBtnUrl').value;
        await persistState('Blok disimpan.');
        render();
      };

      // Save / delete page meta
      const btnPg = document.getElementById('btnSavePageMeta');
      if (btnPg && active) btnPg.onclick = async () => {
        active.title = document.getElementById('pgTitle').value;
        active.navLabel = document.getElementById('pgNav').value;
        active.status = document.getElementById('pgStatus').value;
        await persistState('Metadata halaman disimpan.');
        render();
      };
      const btnDelPg = document.getElementById('btnDeletePage');
      if (btnDelPg && active) btnDelPg.onclick = async () => {
        if (state.pages.length <= 1) return toast('Minimal harus ada 1 halaman.');
        if (!confirm('Hapus halaman "' + active.title + '"?')) return;
        state.pages = state.pages.filter((p) => p.id !== active.id);
        delete state.blocksByPage[active.id];
        activePageId = state.pages[0]?.id || '';
        await persistState('Halaman dihapus.');
        render();
      };
    }

    function renderTutorial(root) {
      const savedCfg = localStorage.getItem(FB_CONFIG_KEY) || '';
      root.innerHTML = '<div class="tutorial-wrap">' +
        '<h1>Tutorial Lengkap & Koneksi Firebase (Versi Hosting)</h1>' +
        '<p>File <strong>index.html</strong> ini berdiri sendiri (HTML + CSS + JavaScript murni) tanpa proses build atau Node.js. Cukup unggah ke folder <code>public_html</code> di cPanel, GitHub Pages, Netlify, atau Vercel.</p>' +
        '<h2>1. Hubungkan ke Database Firebase (Opsional)</h2>' +
        '<p>Secara bawaan, perubahan disimpan otomatis ke <code>localStorage</code> browser. Untuk menyimpan ke database cloud Firebase Firestore, tempel objek JSON <code>firebaseConfig</code> dari Firebase Console Anda di bawah ini:</p>' +
        '<div class="field"><label for="fbCfgInput">Konfigurasi Firebase (format JSON)</label>' +
        '<textarea id="fbCfgInput" rows="7" class="code" placeholder=\'{ "apiKey": "...", "authDomain": "...", "projectId": "..." }\'>' + esc(savedCfg) + '</textarea></div>' +
        '<div style="display:flex;gap:8px;margin-bottom:20px;"><button class="btn btn-primary" id="btnSaveFb">Simpan & Hubungkan Firebase</button>' +
        '<button class="btn" id="btnClearFb">Gunakan Mode Lokal</button></div>' +
        '<h2>2. Cara Upload ke Hosting (cPanel / GitHub Pages)</h2>' +
        '<ol><li>Ganti nama file ini menjadi <strong>index.html</strong>.</li><li>Unggah ke folder <code>public_html/</code> (cPanel) atau ke branch utama repositori GitHub Pages.</li><li>Buka domain Anda di browser — website dan CMS langsung aktif.</li></ol>' +
        '<h2>3. Cara Mengelola Halaman & iFrame</h2>' +
        '<ul><li>Buka tab <strong>Editor CMS</strong> lalu klik <strong>+ Tambah Halaman Baru</strong>.</li><li>Pilih <strong>Halaman Blok</strong> untuk menyusun blok drag-and-drop atau <strong>iFrame Full Page</strong> untuk tautan URL eksternal maupun skrip HTML/CSS/JS mandiri.</li><li>Seret ikon <strong>⋮⋮</strong> untuk mengubah urutan menu navigasi atau posisi blok.</li></ul>' +
        '<h2>4. Backup / Unduh Situs Statis</h2>' +
        '<p>Klik tombol <strong>Unduh Situs Statis</strong> di kanan atas kapan saja untuk menghasilkan file HTML publik yang bersih tanpa antarmuka editor.</p>' +
      '</div>';

      document.getElementById('btnSaveFb').onclick = async () => {
        try {
          const parsed = JSON.parse(document.getElementById('fbCfgInput').value);
          localStorage.setItem(FB_CONFIG_KEY, JSON.stringify(parsed));
          toast('Menghubungkan ke Firebase...');
          await initFirebaseFromSavedConfig();
        } catch (e) {
          toast('Format JSON tidak valid. Pastikan memakai tanda kutip ganda (").');
        }
      };
      document.getElementById('btnClearFb').onclick = () => {
        localStorage.removeItem(FB_CONFIG_KEY);
        firebaseDb = null;
        fbModules = null;
        toast('Beralih ke mode penyimpanan lokal.');
      };
    }

    // Export static website HTML
    document.getElementById('btnExportStatic').onclick = () => {
      const pub = [...state.pages].filter((p) => p.status === 'published').sort((a, b) => a.orderIndex - b.orderIndex);
      const nav = pub.filter((p) => p.showInNav).map((p, i) => '<button onclick="show(' + i + ')">' + esc(p.navLabel || p.title) + '</button>').join('');
      const body = pub.map((p, i) => {
        const inner = p.pageType === 'iframe'
          ? (p.iframeMode === 'srcdoc' ? '<iframe class="full-iframe" sandbox="allow-scripts allow-forms" srcdoc="' + esc(p.iframeCode) + '"></iframe>' : '<iframe class="full-iframe" src="' + esc(safeUrl(p.iframeUrl)) + '"></iframe>')
          : (state.blocksByPage[p.id] || []).slice().sort((a,b) => a.orderIndex - b.orderIndex).map(renderBlockHtml).join('');
        return '<div class="pg" style="display:' + (i === 0 ? 'block' : 'none') + ';">' + inner + '</div>';
      }).join('');
      const docHtml = '<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>' + esc(state.site.siteName) + '</title><style>' +
        '*{box-sizing:border-box;margin:0;padding:0}body{font-family:system-ui,sans-serif;color:#0f172a}.hdr{padding:14px 24px;border-bottom:1px solid #e2e8f0;display:flex;gap:20px;align-items:center}.hdr button{background:0;border:0;font-weight:600;color:#475569;cursor:pointer}.container{max-width:1100px;margin:0 auto;padding:0 24px}.sec{padding:56px 0}.sec-alt{background:#f8fafc}.hero{padding:92px 24px;color:#fff;background:#0f172a}.cards-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:20px;margin-top:20px}.card{padding:20px;border:1px solid #e2e8f0;border-radius:10px}.btn{display:inline-block;padding:10px 18px;border-radius:8px;color:#fff;text-decoration:none;background:' + state.site.accentColor + '}.full-iframe{width:100%;height:calc(100vh - 54px);border:0}' +
        '</style></head><body><header class="hdr"><strong>' + esc(state.site.siteName) + '</strong><nav>' + nav + '</nav></header>' + body +
        '<script>function show(n){document.querySelectorAll(".pg").forEach((el,i)=>el.style.display=i===n?"block":"none")}<\\/script></body></html>';
      const blob = new Blob([docHtml], { type: 'text/html;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'website-statis.html';
      a.click();
    };

    // Global nav & modal listeners
    document.querySelectorAll('.top-nav button').forEach((b) => {
      b.onclick = () => { currentView = b.dataset.view; render(); };
    });
    document.getElementById('btnBrand').onclick = () => { currentView = 'site'; render(); };
    document.getElementById('npType').onchange = (e) => {
      document.getElementById('npIframeFields').style.display = e.target.value === 'iframe' ? 'block' : 'none';
    };
    document.getElementById('btnCancelNewPage').onclick = () => document.getElementById('newPageModal').classList.remove('open');
    document.getElementById('btnConfirmNewPage').onclick = async () => {
      const title = document.getElementById('npTitle').value.trim();
      if (!title) return toast('Judul halaman wajib diisi.');
      const pageType = document.getElementById('npType').value;
      const newPage = {
        id: uid('pg'),
        title,
        slug: slugify(title),
        navLabel: document.getElementById('npNav').value.trim() || title,
        seoDescription: '',
        pageType,
        status: 'published',
        showInNav: true,
        orderIndex: state.pages.length,
        iframeMode: document.getElementById('npIframeMode').value,
        iframeUrl: document.getElementById('npIframeUrl').value.trim(),
        iframeCode: pageType === 'iframe' ? '<!DOCTYPE html><html lang="id"><body style="font-family:sans-serif;padding:40px;"><h1>Halaman iFrame Baru</h1><p>Edit kode HTML/CSS/JS ini di Editor CMS.</p></body></html>' : '',
        iframeShowBar: true
      };
      state.pages.push(newPage);
      if (pageType === 'builder') {
        state.blocksByPage[newPage.id] = [{
          id: uid('blk'), type: 'hero', orderIndex: 0, title, subtitle: 'Halaman dinamis baru Anda.',
          body: '', imageUrl: '', imageAlt: '', caption: '', buttonLabel: 'Beranda', buttonUrl: '#',
          htmlContent: '', cssContent: '', iframeUrl: '', iframeHeight: 400, align: 'left', cards: []
        }];
      }
      activePageId = newPage.id;
      showSiteSettings = false;
      document.getElementById('newPageModal').classList.remove('open');
      document.getElementById('npTitle').value = '';
      document.getElementById('npNav').value = '';
      await persistState('Halaman baru berhasil dibuat.');
      render();
    };

    render();
    initFirebaseFromSavedConfig();
  </script>
</body>
</html>`;
}
