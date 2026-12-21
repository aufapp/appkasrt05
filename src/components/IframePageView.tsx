import { useState } from 'react';
import { ExternalLink, Maximize2, Minimize2, RotateCw, ShieldAlert } from 'lucide-react';
import { PageDoc } from '../types/cms';
import { sanitizeExternalUrl } from '../lib/sanitize';

interface IframePageViewProps {
  page: PageDoc;
  compact?: boolean;
  onEditPage?: () => void;
}

export function IframePageView({ page, compact = false, onEditPage }: IframePageViewProps) {
  const [reloadKey, setReloadKey] = useState(0);
  const [expanded, setExpanded] = useState(false);

  const isSrcdoc = page.iframeMode === 'srcdoc';
  const safeUrl = sanitizeExternalUrl(page.iframeUrl);

  const hasContent = isSrcdoc ? Boolean(page.iframeCode.trim()) : Boolean(safeUrl);

  const frameHeightClass = expanded
    ? 'h-[calc(100vh-44px)]'
    : compact
      ? 'h-[520px]'
      : 'h-[calc(100vh-105px)]';

  const containerClass = expanded
    ? 'fixed inset-0 z-50 bg-white flex flex-col'
    : 'w-full flex flex-col bg-white';

  return (
    <div className={containerClass}>
      {(page.iframeShowBar || expanded) && (
        <div className="h-11 px-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2 min-w-0 text-xs text-slate-600">
            <span className="font-medium text-slate-900 truncate">{page.title}</span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="font-mono truncate max-w-[260px] hidden sm:inline">
              {isSrcdoc ? 'HTML/CSS/JS Sandbox' : safeUrl || 'URL belum diatur'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onEditPage && !expanded && (
              <button
                type="button"
                onClick={onEditPage}
                className="px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200/70 rounded-md transition-colors whitespace-nowrap"
              >
                Sunting
              </button>
            )}
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              title="Muat ulang iframe"
              aria-label="Muat ulang iframe"
              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 rounded-md transition-colors"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
            {!isSrcdoc && safeUrl && (
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Buka di tab baru"
                aria-label="Buka di tab baru"
                className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 rounded-md transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              title={expanded ? 'Keluar layar penuh' : 'Layar penuh'}
              aria-label={expanded ? 'Keluar layar penuh' : 'Layar penuh'}
              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 rounded-md transition-colors"
            >
              {expanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      )}

      {hasContent ? (
        <div className={`relative w-full ${frameHeightClass} bg-white`}>
          {isSrcdoc ? (
            <iframe
              key={reloadKey}
              title={page.title}
              srcDoc={page.iframeCode}
              // No allow-same-origin for srcdoc so custom scripts stay strictly isolated from CMS auth/storage
              sandbox="allow-scripts allow-forms allow-modals"
              className="w-full h-full border-0 block"
            />
          ) : (
            <iframe
              key={reloadKey}
              title={page.title}
              src={safeUrl}
              referrerPolicy="no-referrer"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
              className="w-full h-full border-0 block"
            />
          )}
        </div>
      ) : (
        <div className="min-h-[420px] flex flex-col items-center justify-center p-8 text-center bg-slate-50">
          <ShieldAlert className="w-7 h-7 text-slate-400 mb-3" />
          <h2 className="font-display text-lg font-semibold text-slate-900 mb-1">
            Sumber iFrame Belum Diisi
          </h2>
          <p className="text-sm text-slate-600 max-w-md mb-5">
            {isSrcdoc
              ? 'Tempel kode HTML, CSS, dan JavaScript mandiri di Editor CMS untuk menampilkannya secara penuh.'
              : 'Masukkan tautan https:// yang valid di Editor CMS. Pastikan situs tujuan mengizinkan embed iframe (tidak memblokir X-Frame-Options).'}
          </p>
          {onEditPage && (
            <button
              type="button"
              onClick={onEditPage}
              className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
            >
              Atur di Editor CMS
            </button>
          )}
        </div>
      )}
    </div>
  );
}
