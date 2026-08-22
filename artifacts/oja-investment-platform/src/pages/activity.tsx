import { useState } from 'react';
import { PageHeading } from '@/components/PageHeading';
import { Stat } from '@/components/Stat';
import { TimelineItem } from '@/components/TimelineItem';

export default function Activity() {
  const [tab, setTab] = useState('All activity');
  const tabs = ['All activity', 'Investments', 'Income', 'Deposits'];
  const events = [
    { kind: 'Income', title: 'Dividend received', desc: 'Seplat Energy · 18 shares', date: '24 Sep 2024', amount: '+₦4,820', positive: true },
    { kind: 'Investments', title: 'Vanguard Total Market purchased', desc: '0.4 shares at $285.20', date: '18 Sep 2024', amount: '−$114.08' },
    { kind: 'Deposits', title: 'Wallet funded', desc: 'Bank transfer · Reference OJA-8472', date: '12 Sep 2024', amount: '+₦120,000', positive: true },
    { kind: 'Investments', title: 'FGN Bond 2029 purchased', desc: '₦50,000 face value', date: '04 Sep 2024', amount: '−₦50,000' },
    { kind: 'Income', title: 'Interest payment', desc: 'Oja Money Market · August', date: '31 Aug 2024', amount: '+₦1,932', positive: true },
  ];
  const visible = events.filter((item) => tab === 'All activity' || item.kind === tab);
  return <div className="page"><PageHeading eyebrow="Your activity" title={<>The story of your <em>decisions.</em></>} description="Every deposit, investment, and income payment in one quiet trail." /><div className="filter-row reveal delay-1" style={{ marginBottom: 20 }}>{tabs.map((item) => <button key={item} className={`filter-btn ${tab === item ? 'active' : ''}`} onClick={() => setTab(item)} data-testid={`button-activity-${item.toLowerCase().replaceAll(' ', '-')}`}>{item}</button>)}</div><section className="card card-pad reveal delay-2"><div className="section-title"><h2>{tab}</h2><span className="label">September 2024</span></div><div className="timeline">{visible.map((event, index) => <TimelineItem key={`${event.title}-${index}`} title={event.title} description={event.desc} date={event.date} amount={event.amount} positive={event.positive} />)}</div></section><section className="card card-pad subsection reveal delay-3"><div className="section-title"><h2>September snapshot</h2><span className="label">This month</span></div><div className="grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}><Stat label="Invested" value="₦50,000" /><Stat label="Income received" value="₦4,820" positive /><Stat label="Contributed" value="₦120,000" /></div></section></div>;
}
