import { useState } from 'react';
import { ExternalLink, ImageOff } from 'lucide-react';
import { ContentBlockDoc } from '../types/cms';
import { sanitizeExternalUrl, sanitizeHtmlContent, scopeCss } from '../lib/sanitize';

interface BlockRendererProps {
  block: ContentBlockDoc;
  accentColor: string;
  onNavigateSlug?: (slug: string) => void;
  compact?: boolean;
}

function ResilientImage({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className: string;
}) {
  const [failed, setFailed] = useState(false);
  const safeSrc = sanitizeExternalUrl(src);

  if (!safeSrc || failed) {
    return (
      <div
        className={`${className} bg-gradient-to-br from-slate-100 to-slate-200 flex flex-col items-center justify-center gap-2 text-slate-500 p-6 text-center`}
      >
        <ImageOff className="w-6 h-6 text-slate-400" />
        <span className="text-xs font-medium max-w-xs">{alt || 'Gambar belum tersedia'}</span>
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt || 'Gambar konten'}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function BlockRenderer({
  block,
  accentColor,
  onNavigateSlug,
  compact = false,
}: BlockRendererProps) {
  const alignClass =
    block.align === 'center'
      ? 'text-center items-center'
      : block.align === 'right'
        ? 'text-right items-end'
        : 'text-left items-start';

  const handleActionClick = (e: React.MouseEvent<HTMLAnchorElement>, url: string) => {
    if (!url) return;
    if (url.startsWith('#') && onNavigateSlug) {
      e.preventDefault();
      onNavigateSlug(url.slice(1));
    }
  };

  const sectionPad = compact ? 'py-10 px-6' : 'py-16 md:py-20 px-6 md:px-10';

  switch (block.type) {
    case 'hero': {
      const safeBg = sanitizeExternalUrl(block.imageUrl);
      return (
        <section className="relative overflow-hidden bg-slate-900 text-white">
          {safeBg && (
            <ResilientImage
              src={safeBg}
              alt={block.imageAlt || block.title}
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/50 to-slate-900/30" />
          <div
            className={`relative max-w-6xl mx-auto flex flex-col ${alignClass} ${
              compact ? 'py-14 px-6' : 'py-24 md:py-32 px-6 md:px-10'
            }`}
          >
            <h1
              className={`font-display font-bold tracking-tight text-white max-w-3xl leading-[1.12] ${
                compact ? 'text-2xl md:text-3xl' : 'text-3xl sm:text-4xl md:text-5xl'
              }`}
              style={{ textWrap: 'balance' }}
            >
              {block.title || 'Judul Utama Halaman'}
            </h1>
            {block.subtitle && (
              <p className="mt-4 text-base md:text-lg text-slate-200 max-w-2xl leading-relaxed">
                {block.subtitle}
              </p>
            )}
            {block.buttonLabel && (
              <a
                href={block.buttonUrl || '#'}
                onClick={(e) => handleActionClick(e, block.buttonUrl)}
                target={block.buttonUrl?.startsWith('http') ? '_blank' : undefined}
                rel={block.buttonUrl?.startsWith('http') ? 'noopener noreferrer' : undefined}
                className="mt-8 inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white rounded-lg transition-opacity hover:opacity-90 whitespace-nowrap"
                style={{ backgroundColor: accentColor }}
              >
                {block.buttonLabel}
              </a>
            )}
          </div>
        </section>
      );
    }

    case 'richtext': {
      const paragraphs = (block.body || '').split(/\n{2,}/).filter(Boolean);
      return (
        <section className={`bg-white ${sectionPad}`}>
          <div
            className={`max-w-3xl mx-auto flex flex-col ${alignClass}`}
          >
            {block.title && (
              <h2 className="font-display text-2xl md:text-3xl font-semibold tracking-tight text-slate-900 mb-5">
                {block.title}
              </h2>
            )}
            <div className="space-y-4 text-[15px] md:text-base text-slate-600 leading-relaxed max-w-[68ch]">
              {paragraphs.length > 0 ? (
                paragraphs.map((p, idx) => (
                  <p key={idx} className="whitespace-pre-line">
                    {p}
                  </p>
                ))
              ) : (
                <p className="text-slate-400">Tambahkan isi paragraf di panel kanan.</p>
              )}
            </div>
          </div>
        </section>
      );
    }

    case 'image':
      return (
        <section className={`bg-white ${sectionPad}`}>
          <figure className={`max-w-5xl mx-auto flex flex-col ${alignClass}`}>
            <div className="w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
              <ResilientImage
                src={block.imageUrl}
                alt={block.imageAlt || block.caption}
                className="w-full aspect-[16/10] object-cover"
              />
            </div>
            {block.caption && (
              <figcaption className="mt-3 text-sm text-slate-500 max-w-2xl">
                {block.caption}
              </figcaption>
            )}
          </figure>
        </section>
      );

    case 'cards':
      return (
        <section className={`bg-[#F8FAFC] border-y border-slate-200/80 ${sectionPad}`}>
          <div className="max-w-6xl mx-auto">
            {(block.title || block.subtitle) && (
              <div className="max-w-2xl mb-10">
                {block.title && (
                  <h2 className="font-display text-2xl md:text-3xl font-semibold tracking-tight text-slate-900">
                    {block.title}
                  </h2>
                )}
                {block.subtitle && (
                  <p className="mt-2.5 text-base text-slate-600 leading-relaxed">
                    {block.subtitle}
                  </p>
                )}
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {(block.cards || []).map((card, idx) => (
                <article
                  key={idx}
                  className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col"
                >
                  <span className="font-mono text-xs text-slate-400 tabular-nums mb-3">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <h3 className="font-display text-lg font-semibold text-slate-900 mb-2">
                    {card.title || 'Judul Kartu'}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {card.description || 'Deskripsi singkat item kartu.'}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
      );

    case 'html': {
      const scopeClass = `cms-custom-${block.id.replace(/[^a-zA-Z0-9_-]/g, '')}`;
      const safeCss = scopeCss(block.cssContent || '', `.${scopeClass}`);
      const safeHtml = sanitizeHtmlContent(block.htmlContent || '');

      return (
        <section className={`bg-white ${sectionPad}`}>
          <div className="max-w-6xl mx-auto">
            {block.title && (
              <h2 className="font-display text-xl font-semibold text-slate-900 mb-5">
                {block.title}
              </h2>
            )}
            {safeCss && <style>{safeCss}</style>}
            {safeHtml ? (
              <div
                className={scopeClass}
                dangerouslySetInnerHTML={{ __html: safeHtml }}
              />
            ) : (
              <div className="p-8 border border-dashed border-slate-300 rounded-xl text-center text-sm text-slate-500">
                Tempel kode HTML dan CSS kustom pada panel editor di sebelah kanan.
              </div>
            )}
          </div>
        </section>
      );
    }

    case 'iframe_embed': {
      const safeUrl = sanitizeExternalUrl(block.iframeUrl);
      const height = Math.min(1400, Math.max(180, Number(block.iframeHeight) || 400));
      return (
        <section className={`bg-white ${sectionPad}`}>
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center justify-between gap-4 mb-4">
              {block.title ? (
                <h2 className="font-display text-xl font-semibold text-slate-900">
                  {block.title}
                </h2>
              ) : (
                <span />
              )}
              {safeUrl && (
                <a
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0"
                >
                  Buka tautan
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
            {safeUrl ? (
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                <iframe
                  src={safeUrl}
                  title={block.title || 'Embed iFrame'}
                  style={{ height: `${height}px` }}
                  className="w-full border-0 block"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                />
              </div>
            ) : (
              <div className="p-10 border border-dashed border-slate-300 rounded-xl text-center text-sm text-slate-500">
                Masukkan URL https:// pada panel editor untuk menampilkan embed iframe.
              </div>
            )}
            {block.caption && (
              <p className="mt-3 text-sm text-slate-500">{block.caption}</p>
            )}
          </div>
        </section>
      );
    }

    case 'cta':
      return (
        <section className={`bg-slate-50 border-t border-slate-200 ${sectionPad}`}>
          <div className={`max-w-4xl mx-auto flex flex-col ${alignClass}`}>
            <h2
              className="font-display text-2xl md:text-3xl font-semibold tracking-tight text-slate-900"
              style={{ textWrap: 'balance' }}
            >
              {block.title || 'Ajakan Bertindak'}
            </h2>
            {block.subtitle && (
              <p className="mt-3 text-base text-slate-600 max-w-xl leading-relaxed">
                {block.subtitle}
              </p>
            )}
            {block.buttonLabel && (
              <a
                href={block.buttonUrl || '#'}
                onClick={(e) => handleActionClick(e, block.buttonUrl)}
                target={block.buttonUrl?.startsWith('http') ? '_blank' : undefined}
                rel={block.buttonUrl?.startsWith('http') ? 'noopener noreferrer' : undefined}
                className="mt-6 inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white rounded-lg transition-opacity hover:opacity-90 whitespace-nowrap"
                style={{ backgroundColor: accentColor }}
              >
                {block.buttonLabel}
              </a>
            )}
          </div>
        </section>
      );
  }
}
