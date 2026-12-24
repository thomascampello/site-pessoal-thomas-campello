'use client';

import { useEffect, useState } from 'react';
import { Check, Copy, Download, ExternalLink, FileText, X } from 'lucide-react';
import { formatABNT, formatAPA, formatBibTeX, formatIEEE } from '@/lib/citations';
import { pickText } from '@/lib/i18n';
import type { Dictionary } from '@/lib/i18n';
import type { Locale, Publication } from '@/lib/types';

type CitationFormat = 'bibtex' | 'ieee' | 'abnt' | 'apa';

interface PreviewModalProps {
  pub: Publication;
  locale: Locale;
  dict: Dictionary;
  onClose: () => void;
}

export function PublicationPreviewModal({ pub, locale, dict, onClose }: PreviewModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  const authorsDisplay = pub.authors.map((a) => `${a.first} ${a.last}`).join(', ');
  const rgUrl = pub.researchGateUrl || 'https://www.researchgate.net/profile/Thomas-Campello-3';

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div
        className="modal-dialog modal-preview"
        role="dialog"
        aria-modal="true"
        aria-labelledby="preview-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <span className="modal-eyebrow">
              {dict.publications.previewModalTitle} · {dict.publications.readOnlyBadge}
            </span>
            <h2 id="preview-modal-title">{pub.title}</h2>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label={dict.publications.closeModal}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div
          className="modal-body preview-readonly-zone"
          onContextMenu={(e) => e.preventDefault()}
        >
          {pub.previewImageUrl ? (
            <div className="preview-pdf-frame">
              <img
                src={pub.previewImageUrl}
                alt={`${dict.publications.previewModalTitle}: ${pub.title}`}
                draggable={false}
              />
            </div>
          ) : pub.previewPdfUrl ? (
            <div className="preview-pdf-frame">
              <iframe
                src={`${pub.previewPdfUrl}#toolbar=0&navpanes=0&scrollbar=0`}
                title={`${dict.publications.previewModalTitle}: ${pub.title}`}
                style={{ width: '100%', height: '65vh', border: 0, display: 'block' }}
              />
            </div>
          ) : (
            <div className="preview-paper-sheet">
              <div className="paper-sheet-top">
                <FileText size={16} aria-hidden="true" />
                <span>
                  {pub.venue} · {pub.year}
                </span>
              </div>
              <h3 className="paper-sheet-title">{pub.title}</h3>
              <p className="paper-sheet-authors">{authorsDisplay}</p>
              <div className="paper-sheet-divider" />
              <p className="paper-sheet-summary">{pickText(pub.summary, locale)}</p>
              <div className="paper-sheet-meta">
                {pub.volume && <span>vol. {pub.volume}</span>}
                {pub.issue && <span>no. {pub.issue}</span>}
                {pub.pages && <span>pp. {pub.pages}</span>}
                {pub.doi && <span>DOI: {pub.doi}</span>}
              </div>
              <p className="paper-sheet-note">{dict.publications.previewFallbackNote}</p>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <a href={pub.url} target="_blank" rel="noreferrer" className="btn-primary-link">
            <ExternalLink size={14} aria-hidden="true" />
            <span>{dict.publications.openOfficial}</span>
          </a>
          <a href={rgUrl} target="_blank" rel="noreferrer" className="btn-outline">
            <ExternalLink size={14} aria-hidden="true" />
            <span>{dict.publications.openResearchGate}</span>
          </a>
          {pub.openAccessUrl && pub.openAccessUrl !== pub.url && (
            <a href={pub.openAccessUrl} target="_blank" rel="noreferrer" className="btn-outline">
              <ExternalLink size={14} aria-hidden="true" />
              <span>{dict.publications.openAccess}</span>
            </a>
          )}
          {pub.codeUrl && (
            <a href={pub.codeUrl} target="_blank" rel="noreferrer" className="btn-outline">
              <ExternalLink size={14} aria-hidden="true" />
              <span>{dict.publications.openCode}</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

interface CiteModalProps {
  pub: Publication;
  dict: Dictionary;
  onClose: () => void;
}

export function PublicationCitationModal({ pub, dict, onClose }: CiteModalProps) {
  const [format, setFormat] = useState<CitationFormat>('bibtex');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  const citationText = (() => {
    if (format === 'ieee') return formatIEEE(pub);
    if (format === 'abnt') return formatABNT(pub);
    if (format === 'apa') return formatAPA(pub);
    return formatBibTeX(pub);
  })();

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(citationText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  function handleDownloadBib() {
    const blob = new Blob([formatBibTeX(pub) + '\n'], { type: 'application/x-bibtex;charset=utf-8' });
    const href = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = href;
    a.download = `${pub.citeKey}.bib`;
    a.click();
    URL.revokeObjectURL(href);
  }

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div
        className="modal-dialog modal-cite"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cite-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <span className="modal-eyebrow">{dict.publications.citeModalTitle}</span>
            <h2 id="cite-modal-title">{pub.title}</h2>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label={dict.publications.closeModal}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="modal-body">
          <div className="cite-tabs">
            {(
              [
                ['bibtex', 'LaTeX (BibTeX)'],
                ['ieee', 'IEEE'],
                ['abnt', 'ABNT'],
                ['apa', 'APA'],
              ] as [CitationFormat, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`filter-pill ${format === key ? 'active' : ''}`}
                onClick={() => {
                  setFormat(key);
                  setCopied(false);
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <pre className="cite-pre" style={{ marginTop: 14 }}>
            {citationText}
          </pre>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn-primary-link" onClick={handleCopy}>
            {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            <span>{copied ? dict.publications.copiedBtn : dict.publications.copyBtn}</span>
          </button>
          <button type="button" className="btn-outline" onClick={handleDownloadBib}>
            <Download size={14} aria-hidden="true" />
            <span>{dict.publications.downloadBib}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
