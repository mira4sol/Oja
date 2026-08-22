import { useState } from 'react';
import { ArrowUpRight, ChevronRight, CircleHelp } from 'lucide-react';
import { Link } from 'wouter';
import { BalanceChart } from '@/components/BalanceChart';
import { InvestModal } from '@/components/InvestModal';
import { PageHeading } from '@/components/PageHeading';
import { TimelineItem } from '@/components/TimelineItem';
import { useAuth } from '@/contexts/AuthContext';
import { assets } from '@/data/mock-data';
import { userFirstName } from '@/lib/identity';
import type { Asset } from '@/types/asset';

export default function Overview() {
  const { appUser } = useAuth();
  const [investAsset, setInvestAsset] = useState<Asset | null>(null);
  const [healthInfo, setHealthInfo] = useState(false);
  return (
    <div className="page">
      <PageHeading eyebrow="Tuesday, 24 September 2024" title={<>Good evening, <em>{userFirstName(appUser)}.</em></>} description="Here's how your investments are doing.">
        <Link href="/market" className="btn btn-primary" data-testid="link-explore-market">Explore market <ArrowUpRight size={15} /></Link>
      </PageHeading>
      <div className="grid grid-overview">
        <section className="card hero-balance reveal delay-1">
          <div className="label">Portfolio value</div><span className="money">$128,420.84</span><span className="change">+$9,842.12 · +8.42%</span>
          <BalanceChart />
        </section>
        <section className="card card-pad health-card reveal delay-2">
          <div className="section-title"><h2>Portfolio health</h2><button className="icon-btn" aria-label="Portfolio health help" onClick={() => setHealthInfo((open) => !open)} data-testid="button-health-help"><CircleHelp size={16} /></button></div>
          <div className="health-content"><div className="health-ring" data-testid="metric-portfolio-health"><div><strong>82</strong><small>/ 100</small></div></div><div className="legend"><div className="legend-row"><span><i className="dot" style={{ background: '#6256e8' }} />Nigerian equities</span><b>41%</b></div><div className="legend-row"><span><i className="dot" style={{ background: '#aaa0ff' }} />US equities</span><b>29%</b></div><div className="legend-row"><span><i className="dot" style={{ background: '#d8b878' }} />Fixed income</span><b>12%</b></div><div className="legend-row"><span><i className="dot" style={{ background: '#e9e7f5' }} />Cash</span><b>18%</b></div></div></div>
          <div className="insight"><strong>One thought.</strong> You’re well diversified by region. Your next contribution could build a little more ballast.</div>
          {healthInfo && <div className="insight" style={{ marginTop: 8 }} data-testid="text-health-explanation">Your score considers diversification, available cash, and the balance between growth and stability.</div>}
        </section>
      </div>
      <div className="subsection reveal delay-3"><div className="section-title"><h2>Next opportunities</h2><Link href="/market" data-testid="link-view-all-opportunities">View all <ChevronRight size={13} style={{ verticalAlign: 'middle' }} /></Link></div><div className="opportunity-grid">
        <button className="card opportunity featured" onClick={() => setInvestAsset(assets[4])} data-testid="card-opportunity-fgn"><span className="asset-symbol">FG</span><span className="rate">14.55% yield</span><h3>FGN Bond 2029</h3><p>A steadier counterweight for your equity exposure.</p><span className="tag" style={{ position: 'absolute', left: 20, bottom: 18, color: '#dcd8ff', background: 'rgba(255,255,255,.1)' }}>Fixed income</span><svg className="micro-chart" viewBox="0 0 90 40"><path d="M1 30 C18 31,20 16,33 21 S50 27,58 13 S72 14,89 2" /></svg></button>
        <button className="card opportunity" onClick={() => setInvestAsset(assets[2])} data-testid="card-opportunity-microsoft"><span className="asset-symbol">MS</span><span className="rate">+21.09%</span><h3>Microsoft</h3><p>Global technology, in a considered dose.</p><span className="tag" style={{ position: 'absolute', left: 20, bottom: 18 }}>US equities</span><svg className="micro-chart" viewBox="0 0 90 40"><path d="M1 32 C18 28,20 27,34 29 S50 9,62 19 S75 12,89 4" /></svg></button>
        <button className="card opportunity" onClick={() => setInvestAsset(assets[5])} data-testid="card-opportunity-money-market"><span className="asset-symbol">MM</span><span className="rate">16.20% yield</span><h3>Oja Money Market</h3><p>Keep near-term plans working quietly.</p><span className="tag" style={{ position: 'absolute', left: 20, bottom: 18 }}>Fixed income</span><svg className="micro-chart" viewBox="0 0 90 40"><path d="M1 22 C19 20,27 22,39 20 S58 21,72 12 S80 11,89 11" /></svg></button>
      </div></div>
      <div className="grid grid-two subsection reveal delay-4">
        <section className="card card-pad"><div className="section-title"><h2>Available to invest</h2><span className="label">Ready when you are</span></div><div className="money-sm" style={{ fontSize: 28, marginTop: 16 }}>$18,240.00</div><p className="muted" style={{ fontSize: 12, margin: '8px 0 18px' }}>≈ ₦27,360,000 · Available cash, separate from your portfolio value.</p><button className="btn btn-light" onClick={() => setInvestAsset(assets[2])} data-testid="button-overview-invest">Invest in the market <ArrowUpRight size={14} /></button></section>
        <section className="card card-pad"><div className="section-title"><h2>Income this year</h2><span className="positive small-mono">+18.2%</span></div><div className="money-sm" style={{ fontSize: 28, marginTop: 16 }}>$4,281.24</div><p className="muted" style={{ fontSize: 12, margin: '8px 0 18px' }}>Generated from your investments.</p><svg className="sparkline" viewBox="0 0 240 32" preserveAspectRatio="none"><path d="M0 28 C24 27 34 20 54 22 S80 10 101 17 S130 9 151 14 S182 3 202 9 S225 5 240 2" /></svg></section>
      </div>
      <div className="subsection reveal delay-4"><div className="section-title"><h2>Recent movement</h2><Link href="/activity" data-testid="link-view-activity">See activity <ChevronRight size={13} style={{ verticalAlign: 'middle' }} /></Link></div><div className="card card-pad"><div className="timeline"><TimelineItem title="Monthly dividend received" description="Seplat Energy · Income" date="Today" amount="+₦4,820" positive /><TimelineItem title="Vanguard Total Market purchased" description="0.4 shares · Completed" date="18 Sep" amount="−$114" /><TimelineItem title="Wallet funded" description="Bank transfer · Completed" date="12 Sep" amount="+₦120,000" positive /></div></div></div>
      {investAsset && <InvestModal asset={investAsset} onClose={() => setInvestAsset(null)} />}
    </div>
  );
}
