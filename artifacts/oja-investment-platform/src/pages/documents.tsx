import { useState } from 'react';
import { ArrowUpRight, CircleHelp, Download, FileText } from 'lucide-react';
import { PageHeading } from '@/components/PageHeading';

export default function Documents() {
  const [downloaded, setDownloaded] = useState<string | null>(null);
  const documents = [
    { id: 'statement-sep', title: 'September 2024 account statement', meta: 'PDF · 248 KB · 30 Sep 2024' },
    { id: 'confirmation-fgn', title: 'FGN Bond 2029 trade confirmation', meta: 'PDF · 112 KB · 04 Sep 2024' },
    { id: 'confirmation-vti', title: 'Vanguard Total Market trade confirmation', meta: 'PDF · 108 KB · 18 Sep 2024' },
    { id: 'tax-2023', title: '2023 annual tax summary', meta: 'PDF · 390 KB · 12 Jan 2024' },
  ];
  return <div className="page"><PageHeading eyebrow="Your records" title={<>A clear paper trail, <em>always.</em></>} description="Statements and confirmations, kept close and easy to find." /><div className="grid grid-two"><section className="card card-pad reveal delay-1"><div className="section-title"><h2>Documents</h2><span className="label">{documents.length} files</span></div>{documents.map((document) => <div className="doc-row" key={document.id} data-testid={`row-document-${document.id}`}><div className="doc-info"><span className="doc-icon"><FileText size={17} /></span><div><strong>{document.title}</strong><span>{document.meta}</span></div></div><button className="btn btn-quiet" onClick={() => setDownloaded(document.id)} data-testid={`button-download-${document.id}`}><Download size={14} /> {downloaded === document.id ? 'Saved' : 'Download'}</button></div>)}</section><section className="card card-pad reveal delay-2"><div className="section-title"><h2>Need a hand?</h2><CircleHelp size={16} color="#aaa0ff" /></div><p className="muted" style={{ fontSize: 12, lineHeight: 1.6, margin: '0 0 20px' }}>If a document doesn’t look right, our team can walk through every line with you.</p><button className="btn btn-light" onClick={() => setDownloaded('support')} data-testid="button-contact-support">{downloaded === 'support' ? 'Request noted' : 'Contact support'} <ArrowUpRight size={14} /></button></section></div></div>;
}
