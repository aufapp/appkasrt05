import { useMemo, useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import { ContentBlockDoc, PageDoc, SiteConfig } from '../types/cms';
import { downloadTextFile, generateStandaloneWebsiteHtml } from '../lib/exportHtml';
import { generateHostingCmsHtml } from '../lib/exportHostingApp';

interface ExportModalProps {
  site: SiteConfig;
  pages: PageDoc[];
  blocksByPage: Record<string, ContentBlockDoc[]>;
  activePageId: string;
  onClose: () => void;
}

type ExportScope = 'hosting' | 'all' | 'current';

export function ExportModal({
  site,
  pages,
  blocksByPage,
  activePageId,
  onClose,
}: ExportModalProps) {
  const [scope, setScope] = useState<ExportScope>('hosting');
  const [copied, setCopied] = useState(false);

  const activePage = pages.find((p) => p.id === activePageId);

  const htmlCode = useMemo(() => {
    if (scope === 'hosting') {
      return generateHostingCmsHtml(site, pages, blocksByPage);
    }
    return generateStandaloneWebsiteHtml(
      site,
      pages,
      blocksByPage,
      scope === 'current' && activePage ? activePage.id : undefined
    );
  }, [site, pages, blocksByPage, scope, activePage]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(htmlCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleDownload = () => {
    const filename =
      scope === 'hosting'
        ? 'index.html'
        : scope === 'current' && activePage
          ? `${activePage.slug}.html`
          : `${site.siteName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'website'}.html`;
    downloadTextFile(filename, htmlCode);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl overflow-hidden shadow-xl flex flex-col max-h-[88vh]">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div>
            <h2 id="export-title" className="font-display text-lg font-semibold text-slate-900">
              Unduh File Siap Hosting (HTML, CSS & JS)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {scope === 'hosting'
                ? 'Berisi aplikasi CMS lengkap + drag-and-drop + iframe penuh + opsional Firebase. Langsung unggah index.html ke public_html / cPanel / GitHub Pages.'
                : 'File HTML publik bersih tanpa panel editor, siap dijalankan di browser atau hosting statis.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0 bg-slate-50">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto">
            <button
              type="button"
              onClick={() => setScope('hosting')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                scope === 'hosting' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              CMS Siap Hosting (index.html)
            </button>
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                scope === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Situs Publik ({pages.filter((p) => p.status === 'published').length})
            </button>
            <button
              type="button"
              onClick={() => setScope('current')}
              disabled={!activePage}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                scope === 'current' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Halaman Aktif{activePage ? `: ${activePage.navLabel}` : ''}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Tersalin' : 'Salin Kode'}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              {scope === 'hosting' ? 'Unduh index.html' : 'Unduh .html'}
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-[#0F172A] p-5 panel-scroll">
          <pre className="text-xs font-mono text-slate-200 leading-relaxed whitespace-pre-wrap break-all">
            {htmlCode}
          </pre>
        </div>
      </div>
    </div>
  );
}
