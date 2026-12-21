import { useState } from 'react';
import { Code2, Globe, LayoutGrid, X } from 'lucide-react';
import { IframeMode, PageDoc, PageStatus, PageType } from '../types/cms';
import { generateId, slugify } from '../lib/sanitize';
import { DEFAULT_IFRAME_CODE } from '../data/starterContent';

interface NewPageModalProps {
  siteId: string;
  ownerId: string;
  nextOrderIndex: number;
  onClose: () => void;
  onCreate: (page: PageDoc, withDefaultHero: boolean) => void;
}

export function NewPageModal({
  siteId,
  ownerId,
  nextOrderIndex,
  onClose,
  onCreate,
}: NewPageModalProps) {
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [navLabel, setNavLabel] = useState('');
  const [pageType, setPageType] = useState<PageType>('builder');
  const [status, setStatus] = useState<PageStatus>('published');
  const [iframeMode, setIframeMode] = useState<IframeMode>('url');
  const [iframeUrl, setIframeUrl] = useState('https://example.com');
  const [iframeCode, setIframeCode] = useState(DEFAULT_IFRAME_CODE);
  const [withDefaultHero, setWithDefaultHero] = useState(true);
  const [error, setError] = useState('');

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugTouched) setSlug(slugify(val));
    if (!navLabel || navLabel === title.slice(0, 20)) {
      setNavLabel(val.slice(0, 20));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Judul halaman wajib diisi.');
      return;
    }
    const finalSlug = slugify(slug || cleanTitle);

    if (pageType === 'iframe' && iframeMode === 'url') {
      const trimmedUrl = iframeUrl.trim();
      if (trimmedUrl && !/^https?:\/\//i.test(trimmedUrl)) {
        setError('URL iFrame harus diawali dengan https:// atau http://');
        return;
      }
    }

    const newPage: PageDoc = {
      id: generateId('pg'),
      siteId,
      ownerId,
      title: cleanTitle,
      slug: finalSlug,
      navLabel: (navLabel.trim() || cleanTitle).slice(0, 36),
      seoDescription: '',
      pageType,
      status,
      showInNav: true,
      orderIndex: nextOrderIndex,
      iframeMode,
      iframeUrl: pageType === 'iframe' && iframeMode === 'url' ? iframeUrl.trim() : '',
      iframeCode: pageType === 'iframe' && iframeMode === 'srcdoc' ? iframeCode : '',
      iframeShowBar: true,
    };

    onCreate(newPage, pageType === 'builder' && withDefaultHero);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-page-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg overflow-hidden shadow-xl">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 id="new-page-title" className="font-display text-lg font-semibold text-slate-900">
            Tambah Halaman Dinamis
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto panel-scroll">
          <div>
            <span className="block text-xs font-medium text-slate-700 mb-2">Jenis Halaman</span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPageType('builder')}
                className={`p-3.5 rounded-lg border text-left transition-colors ${
                  pageType === 'builder'
                    ? 'border-[#1D4ED8] bg-[#1D4ED8]/5 text-slate-900'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <LayoutGrid className="w-4 h-4 mb-2 text-[#1D4ED8]" />
                <div className="text-sm font-semibold">Halaman Blok</div>
                <div className="text-xs text-slate-500 mt-0.5">Susun blok drag-and-drop</div>
              </button>

              <button
                type="button"
                onClick={() => setPageType('iframe')}
                className={`p-3.5 rounded-lg border text-left transition-colors ${
                  pageType === 'iframe'
                    ? 'border-[#1D4ED8] bg-[#1D4ED8]/5 text-slate-900'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <Globe className="w-4 h-4 mb-2 text-[#1D4ED8]" />
                <div className="text-sm font-semibold">iFrame Full Page</div>
                <div className="text-xs text-slate-500 mt-0.5">URL atau HTML/CSS/JS penuh</div>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="np-title" className="block text-xs font-medium text-slate-700 mb-1.5">
                Judul Halaman
              </label>
              <input
                id="np-title"
                type="text"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="mis. Portofolio"
                maxLength={100}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
                autoFocus
              />
            </div>

            <div>
              <label htmlFor="np-slug" className="block text-xs font-medium text-slate-700 mb-1.5">
                Slug URL
              </label>
              <input
                id="np-slug"
                type="text"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value.toLowerCase());
                }}
                placeholder="portofolio"
                maxLength={80}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="np-nav" className="block text-xs font-medium text-slate-700 mb-1.5">
                Label Menu Navigasi
              </label>
              <input
                id="np-nav"
                type="text"
                value={navLabel}
                onChange={(e) => setNavLabel(e.target.value)}
                placeholder="Portofolio"
                maxLength={36}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
              />
            </div>

            <div>
              <label htmlFor="np-status" className="block text-xs font-medium text-slate-700 mb-1.5">
                Status Publikasi
              </label>
              <select
                id="np-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as PageStatus)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
              >
                <option value="published">Publik (tampil di situs)</option>
                <option value="draft">Draf (disimpan di CMS)</option>
              </select>
            </div>
          </div>

          {pageType === 'builder' ? (
            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={withDefaultHero}
                onChange={(e) => setWithDefaultHero(e.target.checked)}
                className="rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
              />
              Sertakan blok Hero Banner awal agar siap disunting
            </label>
          ) : (
            <div className="space-y-4 pt-1 border-t border-slate-200">
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
                <button
                  type="button"
                  onClick={() => setIframeMode('url')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    iframeMode === 'url' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" />
                  URL Eksternal
                </button>
                <button
                  type="button"
                  onClick={() => setIframeMode('srcdoc')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    iframeMode === 'srcdoc' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  <Code2 className="w-3.5 h-3.5" />
                  Kode HTML/CSS/JS
                </button>
              </div>

              {iframeMode === 'url' ? (
                <div>
                  <label htmlFor="np-iframe-url" className="block text-xs font-medium text-slate-700 mb-1.5">
                    URL Website Tujuan
                  </label>
                  <input
                    id="np-iframe-url"
                    type="url"
                    value={iframeUrl}
                    onChange={(e) => setIframeUrl(e.target.value)}
                    placeholder="https://example.com"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
                  />
                </div>
              ) : (
                <div>
                  <label htmlFor="np-iframe-code" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Kode HTML/CSS/JS Mandiri (terisolasi dalam sandbox)
                  </label>
                  <textarea
                    id="np-iframe-code"
                    value={iframeCode}
                    onChange={(e) => setIframeCode(e.target.value)}
                    rows={6}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
                  />
                </div>
              )}
            </div>
          )}

          {error && <p className="text-xs font-medium text-red-700">{error}</p>}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors"
            >
              Buat Halaman
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
