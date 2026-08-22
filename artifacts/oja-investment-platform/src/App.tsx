import { type ReactNode, useMemo, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  Activity as ActivityIcon,
  ArrowLeft,
  ArrowUpRight,
  Bell,
  Check,
  ChevronRight,
  CircleHelp,
  Compass,
  Download,
  Eye,
  FileText,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  Mail,
  Plus,
  Search,
  Settings2,
  Smartphone,
  SlidersHorizontal,
  WalletCards,
  X,
} from 'lucide-react';
import { Link, Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';

const queryClient = new QueryClient();

type Asset = {
  id: string;
  symbol: string;
  name: string;
  category: string;
  type: 'Nigerian equities' | 'US equities' | 'Fixed income' | 'Real-world assets';
  price: string;
  return: string;
  description: string;
  risk: string;
  accent?: 'sand';
};

type Holding = {
  symbol: string;
  name: string;
  units: string;
  value: string;
  change: string;
  positive: boolean;
  color: string;
};

const assets: Asset[] = [
  { id: 'seplat', symbol: 'SEPLAT', name: 'Seplat Energy', category: 'Energy', type: 'Nigerian equities', price: '₦4,980.00', return: '+12.84%', description: 'A leading independent energy producer in Nigeria.', risk: 'Moderate' },
  { id: 'dangote', symbol: 'DANGCEM', name: 'Dangote Cement', category: 'Industrials', type: 'Nigerian equities', price: '₦612.50', return: '+8.43%', description: 'West Africa’s largest cement manufacturer.', risk: 'Moderate' },
  { id: 'microsoft', symbol: 'MSFT', name: 'Microsoft', category: 'Technology', type: 'US equities', price: '$415.72', return: '+21.09%', description: 'Cloud, productivity, and intelligent computing.', risk: 'Moderate' },
  { id: 'vanguard', symbol: 'VTI', name: 'Vanguard Total Market', category: 'Index fund', type: 'US equities', price: '$287.14', return: '+16.27%', description: 'Broad exposure to the entire US equity market.', risk: 'Lower' },
  { id: 'fgb', symbol: 'FGN 2029', name: 'FGN Bond 2029', category: 'Government bond', type: 'Fixed income', price: '14.55% yield', return: '+14.55%', description: 'Naira-denominated federal government bond.', risk: 'Lower' },
  { id: 'money-market', symbol: 'MMF', name: 'Oja Money Market', category: 'Cash management', type: 'Fixed income', price: '16.20% yield', return: '+16.20%', description: 'A steadier place for capital between opportunities.', risk: 'Lower' },
  { id: 'agri', symbol: '01', name: 'Kwara Farm Notes', category: 'Agriculture', type: 'Real-world assets', price: 'Coming soon', return: 'Coming soon', description: 'Patient capital for a 2,400-acre grain operation.', risk: 'Moderate', accent: 'sand' },
  { id: 'solar', symbol: '02', name: 'Lagos Solar Co-op', category: 'Infrastructure', type: 'Real-world assets', price: 'Coming soon', return: 'Coming soon', description: 'Distributed solar infrastructure with local impact.', risk: 'Moderate', accent: 'sand' },
];

const holdings: Holding[] = [
  { symbol: 'SEPLAT', name: 'Seplat Energy', units: '18 shares', value: '₦89,640', change: '+₦10,212', positive: true, color: '#6256e8' },
  { symbol: 'VTI', name: 'Vanguard Total Market', units: '4.2 shares', value: '$1,205', change: '+$168', positive: true, color: '#aaa0ff' },
  { symbol: 'FGN', name: 'FGN Bond 2029', units: '₦52,000 face', value: '₦51,480', change: '+₦1,480', positive: true, color: '#d8b878' },
  { symbol: 'MSFT', name: 'Microsoft', units: '0.8 shares', value: '$333', change: '+$58', positive: true, color: '#36a878' },
];

const navItems = [
  { href: '/', label: 'Overview', icon: LayoutDashboard },
  { href: '/market', label: 'Market', icon: Compass },
  { href: '/wallet', label: 'Wallet', icon: WalletCards },
  { href: '/activity', label: 'Activity', icon: ActivityIcon },
  { href: '/documents', label: 'Documents', icon: FileText },
];

function AppShell({ children }: { children: ReactNode }) {
  const [location, setLocation] = useLocation();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const activeItem = navItems.find((item) => item.href === location);
  const pageName = activeItem?.label ?? (location === '/settings' ? 'Settings' : 'Oja');

  return (
    <div className="oja-app">
      <aside className="sidebar">
        <Link href="/" className="brand" data-testid="link-brand">
          <span className="brand-mark">oj</span>
          <span className="brand-name">oja</span>
        </Link>
        <div className="sidebar-label">Your wealth</div>
        <nav className="nav-stack" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className={`nav-link ${location === item.href ? 'active' : ''}`} data-testid={`link-nav-${item.label.toLowerCase()}`}>
                <Icon size={16} strokeWidth={1.8} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-note">
          <strong>Invest with perspective</strong>
          <p>Small, consistent decisions are how wealth becomes a place to stand.</p>
        </div>
        <Link href="/settings" className={`nav-link ${location === '/settings' ? 'active' : ''}`} data-testid="link-nav-settings">
          <Settings2 size={16} strokeWidth={1.8} />
          <span>Settings</span>
        </Link>
        <div className="profile-mini">
          <span className="avatar">AM</span>
          <div><strong>Ahmad M.</strong><span>Personal account</span></div>
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <span className="eyebrow">Personal wealth /</span>
            <span className="breadcrumb">{pageName}</span>
          </div>
          <div className="top-actions">
            <button className="icon-btn" aria-label="Search" onClick={() => setLocation('/market')} data-testid="button-global-search"><Search size={17} /></button>
            <div style={{ position: 'relative' }}>
              <button className="icon-btn" aria-label="Notifications" onClick={() => setNotificationsOpen((open) => !open)} data-testid="button-notifications"><Bell size={17} /></button>
              {notificationsOpen && (
                <div className="notification-pop card" style={{ position: 'absolute', right: 0, top: 44, width: 245, padding: 14, zIndex: 40 }}>
                  <div className="label">Today</div>
                  <p style={{ margin: '9px 0 0', color: '#403d54', fontSize: 11, lineHeight: 1.45 }}>Your monthly portfolio note is ready to read.</p>
                  <button className="text-button" style={{ marginTop: 10 }} onClick={() => setNotificationsOpen(false)} data-testid="button-dismiss-notification">Dismiss</button>
                </div>
              )}
            </div>
            <button className="avatar top-avatar" aria-label="Open profile" onClick={() => setLocation('/settings')} data-testid="button-profile-menu">AM</button>
          </div>
        </header>
        {children}
        {location === '/settings' && <div className="settings-signout-shell"><div><strong>Sign out</strong><span>Leave your Oja account on this device.</span></div><button className="btn btn-signout" type="button" data-testid="button-sign-out"><LogOut size={15} /> Sign out</button></div>}
      </main>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {[...navItems.slice(0, 4), { href: '/settings', label: 'Settings', icon: Settings2 }].map((item) => {
          const Icon = item.icon;
          return <Link key={item.href} href={item.href} className={location === item.href ? 'active' : ''} data-testid={`link-mobile-${item.label.toLowerCase()}`}><Icon size={18} strokeWidth={1.8} /><span>{item.label}</span></Link>;
        })}
      </nav>
    </div>
  );
}

function PageHeading({ eyebrow, title, description, children }: { eyebrow: string; title: ReactNode; description?: string; children?: ReactNode }) {
  return (
    <div className="page-heading reveal">
      <div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1>{description && <p>{description}</p>}</div>
      {children && <div className="actions">{children}</div>}
    </div>
  );
}

function BalanceChart() {
  return (
    <div className="balance-chart" aria-label="Portfolio value rising over six months" data-testid="chart-portfolio-value">
      <svg viewBox="0 0 700 90" preserveAspectRatio="none" role="img">
        <defs><linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="white" stopOpacity=".18" /><stop offset="100%" stopColor="white" stopOpacity="0" /></linearGradient></defs>
        <path className="area" d="M0,75 C80,73 103,58 157,63 S227,50 280,57 S348,41 402,47 S460,20 507,29 S566,9 620,19 S669,7 700,3 L700,90 L0,90 Z" />
        <path d="M0,75 C80,73 103,58 157,63 S227,50 280,57 S348,41 402,47 S460,20 507,29 S566,9 620,19 S669,7 700,3" />
      </svg>
      <div className="chart-axis"><span>Apr</span><span>May</span><span>Jun</span><span>Jul</span><span>Aug</span><span>Sep</span></div>
    </div>
  );
}

function InvestModal({ asset, onClose }: { asset: Asset; onClose: () => void }) {
  const [stage, setStage] = useState<1 | 2 | 3>(1);
  const [amount, setAmount] = useState('');
  const numericAmount = Number(amount || 0);
  return (
    <div className="modal-wrap" role="dialog" aria-modal="true" aria-label={`Invest in ${asset.name}`} data-testid="modal-invest">
      <div className="modal">
        {stage === 3 ? (
          <div className="success-state">
            <div className="success-check"><Check size={27} /></div>
            <h2>Investment confirmed</h2>
            <p>Your order for {asset.name} has been placed. We’ll let you know when it settles.</p>
            <button className="btn btn-primary btn-block" style={{ marginTop: 22 }} onClick={onClose} data-testid="button-close-invest-success">Return to market</button>
          </div>
        ) : (
          <>
            <div className="modal-head">
              <div>
                <div className="eyebrow">{stage === 1 ? 'Set your position' : 'Review order'}</div>
                <h2>{stage === 1 ? `Invest in ${asset.name}` : 'One calm check'}</h2>
                <p>{stage === 1 ? 'Choose an amount you’re comfortable holding for the long term.' : 'Please make sure everything looks right before placing your order.'}</p>
              </div>
              <button className="close-btn" onClick={onClose} aria-label="Close investment modal" data-testid="button-close-invest"><X size={15} /></button>
            </div>
            {stage === 1 ? (
              <>
                <div className="field"><label htmlFor="invest-amount">Investment amount</label><div className="amount-input"><span>{asset.type === 'Nigerian equities' || asset.type === 'Fixed income' ? '₦' : '$'}</span><input id="invest-amount" type="number" min="1" placeholder="0.00" value={amount} onChange={(event) => setAmount(event.target.value)} data-testid="input-invest-amount" /></div></div>
                <div className="review-box"><div className="review-line"><span>Available to invest</span><strong>₦246,380</strong></div><div className="review-line"><span>Estimated platform fee</span><strong>{numericAmount ? '₦' + Math.round(numericAmount * .005).toLocaleString() : '₦0'}</strong></div></div>
                <button className="btn btn-primary btn-block" disabled={!numericAmount} onClick={() => setStage(2)} style={{ opacity: numericAmount ? 1 : .52 }} data-testid="button-review-investment">Review investment <ChevronRight size={15} /></button>
              </>
            ) : (
              <>
                <div className="review-box"><div className="review-line"><span>Asset</span><strong>{asset.symbol}</strong></div><div className="review-line"><span>Amount</span><strong>{asset.type === 'Nigerian equities' || asset.type === 'Fixed income' ? '₦' : '$'}{numericAmount.toLocaleString()}</strong></div><div className="review-line"><span>Portfolio after order</span><strong>Balanced</strong></div></div>
                <div className="modal-actions"><button className="btn btn-quiet" onClick={() => setStage(1)} data-testid="button-edit-investment"><ArrowLeft size={14} /> Edit</button><button className="btn btn-primary" onClick={() => setStage(3)} data-testid="button-confirm-investment">Confirm investment</button></div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function DepositModal({ onClose }: { onClose: () => void }) {
  const [stage, setStage] = useState<1 | 2 | 3>(1);
  const [method, setMethod] = useState('Bank transfer');
  const [amount, setAmount] = useState('');
  return (
    <div className="modal-wrap" role="dialog" aria-modal="true" aria-label="Fund Oja wallet" data-testid="modal-deposit">
      <div className="modal">
        {stage === 3 ? (
          <div className="success-state"><div className="success-check"><Check size={27} /></div><h2>Funding request created</h2><p>Your {method.toLowerCase()} details are ready. We’ll update your wallet when the funds arrive.</p><button className="btn btn-primary btn-block" style={{ marginTop: 22 }} onClick={onClose} data-testid="button-close-deposit-success">Done</button></div>
        ) : (
          <>
            <div className="modal-head"><div><div className="eyebrow">Add to your wallet</div><h2>{stage === 1 ? 'Fund Oja' : 'Confirm deposit'}</h2><p>{stage === 1 ? 'Choose a familiar way to move money into your investment account.' : 'Review the funding method and amount.'}</p></div><button className="close-btn" onClick={onClose} aria-label="Close deposit modal" data-testid="button-close-deposit"><X size={15} /></button></div>
            {stage === 1 ? <><div className="field"><label>Funding method</label><div className="filter-row"><button className={`filter-btn ${method === 'Bank transfer' ? 'active' : ''}`} onClick={() => setMethod('Bank transfer')} data-testid="button-method-bank">Bank transfer</button><button className={`filter-btn ${method === 'Debit card' ? 'active' : ''}`} onClick={() => setMethod('Debit card')} data-testid="button-method-card">Debit card</button></div></div><div className="field"><label htmlFor="deposit-amount">Amount</label><div className="amount-input"><span>₦</span><input id="deposit-amount" type="number" min="1" placeholder="0.00" value={amount} onChange={(event) => setAmount(event.target.value)} data-testid="input-deposit-amount" /></div></div><button className="btn btn-primary btn-block" disabled={!Number(amount)} onClick={() => setStage(2)} style={{ opacity: Number(amount) ? 1 : .52 }} data-testid="button-review-deposit">Review deposit <ChevronRight size={15} /></button></> : <><div className="review-box"><div className="review-line"><span>Funding method</span><strong>{method}</strong></div><div className="review-line"><span>Amount</span><strong>₦{Number(amount).toLocaleString()}</strong></div><div className="review-line"><span>Expected arrival</span><strong>{method === 'Bank transfer' ? 'Within 10 minutes' : 'Instant'}</strong></div></div><div className="modal-actions"><button className="btn btn-quiet" onClick={() => setStage(1)} data-testid="button-edit-deposit">Edit</button><button className="btn btn-primary" onClick={() => setStage(3)} data-testid="button-confirm-deposit">Confirm deposit</button></div></>}
          </>
        )}
      </div>
    </div>
  );
}

function Overview() {
  const [investAsset, setInvestAsset] = useState<Asset | null>(null);
  const [healthInfo, setHealthInfo] = useState(false);
  return (
    <div className="page">
      <PageHeading eyebrow="Tuesday, 24 September 2024" title={<>Good evening, <em>Ahmad.</em></>} description="Here's how your investments are doing.">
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

function TimelineItem({ title, description, date, amount, positive }: { title: string; description: string; date: string; amount: string; positive?: boolean }) {
  return <div className="timeline-item"><span className="timeline-dot" /><div><h3>{title}</h3><p>{description}</p></div><time className={positive ? 'positive' : ''}>{date}<br /><b>{amount}</b></time></div>;
}

function Market() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [selected, setSelected] = useState<Asset | null>(null);
  const [investAsset, setInvestAsset] = useState<Asset | null>(null);
  const filters = ['All', 'Nigerian equities', 'US equities', 'Fixed income', 'Real-world assets'];
  const filteredAssets = useMemo(() => assets.filter((asset) => (filter === 'All' || asset.type === filter) && `${asset.name} ${asset.symbol} ${asset.category}`.toLowerCase().includes(query.toLowerCase())), [filter, query]);
  return (
    <div className="page">
      <PageHeading eyebrow="The market" title={<>Find your <em>next hold.</em></>} description="Curated assets for a life lived across places, plans, and time." />
      <div className="market-controls reveal delay-1"><div className="search-box"><Search size={16} /><input type="search" placeholder="Search assets, sectors, or symbols" value={query} onChange={(event) => setQuery(event.target.value)} data-testid="input-market-search" /></div><div className="filter-row">{filters.map((item) => <button key={item} className={`filter-btn ${filter === item ? 'active' : ''}`} onClick={() => setFilter(item)} data-testid={`button-filter-${item.toLowerCase().replaceAll(' ', '-')}`}>{item}</button>)}</div></div>
      {filteredAssets.length ? <div className="market-grid">{filteredAssets.map((asset, index) => <AssetCard key={asset.id} asset={asset} index={index} onSelect={setSelected} />)}</div> : <div className="card empty"><Search size={25} /><strong>No assets found</strong><span>Try a different symbol, sector, or category.</span></div>}
      {selected && <AssetDetail asset={selected} onClose={() => setSelected(null)} onInvest={() => { setSelected(null); setInvestAsset(selected); }} />}
      {investAsset && <InvestModal asset={investAsset} onClose={() => setInvestAsset(null)} />}
    </div>
  );
}

function AssetCard({ asset, index, onSelect }: { asset: Asset; index: number; onSelect: (asset: Asset) => void }) {
  const isComing = asset.accent === 'sand';
  return <button className={`card asset-card reveal delay-${Math.min(index + 1, 4)} ${isComing ? 'coming-card' : ''}`} onClick={() => onSelect(asset)} data-testid={`card-asset-${asset.id}`}><div className="asset-top"><span className="asset-symbol">{asset.symbol.slice(0, 5)}</span><span className="tag">{asset.category}</span></div><h3>{asset.name}</h3><div className="description">{asset.description}</div><div className="asset-meta"><div><div className="label">Current value</div><div className="asset-price">{asset.price}</div></div><div className="asset-return">{asset.return}</div></div></button>;
}

function AssetDetail({ asset, onClose, onInvest }: { asset: Asset; onClose: () => void; onInvest: () => void }) {
  const coming = asset.accent === 'sand';
  return <div className="modal-wrap" role="dialog" aria-modal="true" aria-label={`${asset.name} details`} data-testid="modal-asset-detail"><div className="modal"><div className="modal-head"><div><div className="eyebrow">{asset.type}</div><h2>{asset.name}</h2><p>{asset.description}</p></div><button className="close-btn" onClick={onClose} aria-label="Close asset details" data-testid="button-close-asset-detail"><X size={15} /></button></div><div className="review-box"><div className="review-line"><span>Symbol</span><strong>{asset.symbol}</strong></div><div className="review-line"><span>Indicative price</span><strong>{asset.price}</strong></div><div className="review-line"><span>Risk profile</span><strong>{asset.risk}</strong></div><div className="review-line"><span>12-month view</span><strong className={coming ? '' : 'positive'}>{asset.return}</strong></div></div>{coming ? <><div className="tag sand" style={{ marginBottom: 18 }}>Coming soon</div><button className="btn btn-quiet btn-block" onClick={onClose} data-testid="button-close-coming-soon">Keep exploring</button></> : <button className="btn btn-primary btn-block" onClick={onInvest} data-testid={`button-invest-${asset.id}`}>Invest in {asset.symbol} <ArrowUpRight size={15} /></button>}</div></div>;
}

function Wallet() {
  const [depositOpen, setDepositOpen] = useState(false);
  const [currency, setCurrency] = useState<'NGN' | 'USD'>('NGN');
  const [allocationHint, setAllocationHint] = useState(false);
  return (
    <div className="page">
      <PageHeading eyebrow="Your wallet" title={<>Capital, <em>in place.</em></>} description="A clear view of what you own and where it sits."><button className="btn btn-primary" onClick={() => setDepositOpen(true)} data-testid="button-open-deposit"><Plus size={15} /> Fund wallet</button></PageHeading>
      <section className="card wallet-hero reveal delay-1"><div><div className="label">Total portfolio value</div><span className="money">{currency === 'NGN' ? '₦1,248,360' : '$1,543.20'}</span><span className="change" style={{ color: '#dcd8ff' }}>+7.23% since you started</span></div><div className="actions"><button className="btn btn-white" onClick={() => setCurrency(currency === 'NGN' ? 'USD' : 'NGN')} data-testid="button-toggle-wallet-currency">{currency === 'NGN' ? 'Show USD view' : 'Show NGN view'}</button><button className="btn" style={{ color: 'white', background: 'rgba(255,255,255,.12)' }} onClick={() => setDepositOpen(true)} data-testid="button-wallet-deposit"><Plus size={15} /> Deposit</button></div></section>
      <div className="grid grid-two subsection"><section className="card card-pad reveal delay-2"><div className="section-title"><h2>Allocation</h2><button className="icon-btn" aria-label="Allocation settings" onClick={() => setAllocationHint((open) => !open)} data-testid="button-allocation-settings"><SlidersHorizontal size={16} /></button></div><div className="allocation" data-testid="chart-allocation"><span style={{ width: '41%', background: '#6256e8' }} /><span style={{ width: '29%', background: '#aaa0ff' }} /><span style={{ width: '12%', background: '#d8b878' }} /><span style={{ width: '18%', background: '#e4e1f1' }} /></div><div className="legend" style={{ marginTop: 23 }}><div className="legend-row"><span><i className="dot" style={{ background: '#6256e8' }} />Nigerian equities</span><b>₦511,828</b></div><div className="legend-row"><span><i className="dot" style={{ background: '#aaa0ff' }} />US equities</span><b>₦361,023</b></div><div className="legend-row"><span><i className="dot" style={{ background: '#d8b878' }} />Fixed income</span><b>₦149,803</b></div><div className="legend-row"><span><i className="dot" style={{ background: '#e4e1f1' }} />Cash</span><b>₦225,706</b></div></div>{allocationHint && <div className="insight" style={{ marginTop: 20 }} data-testid="text-allocation-explanation">Your allocation is intentionally growth-led, with a reserve for near-term plans.</div>}</section><section className="card card-pad reveal delay-3"><div className="section-title"><h2>Available to invest</h2><Eye size={16} color="#aaa0ff" /></div><div className="money" data-testid="text-available-balance">₦246,380</div><p className="muted" style={{ fontSize: 11, lineHeight: 1.5, margin: '8px 0 19px' }}>Unallocated capital ready for your next considered move.</p><button className="btn btn-light btn-block" onClick={() => setDepositOpen(true)} data-testid="button-add-cash">Add cash to wallet <ArrowUpRight size={14} /></button></section></div>
      <section className="card card-pad subsection reveal delay-4"><div className="section-title"><h2>Holdings</h2><span className="label">4 positions</span></div><div className="holding-row label"><span>Asset</span><span>Units</span><span>Value</span><span>Return</span><span /></div>{holdings.map((holding) => <div className="holding-row" key={holding.symbol} data-testid={`row-holding-${holding.symbol.toLowerCase()}`}><div className="holding-name"><span className="asset-symbol" style={{ background: `${holding.color}18`, color: holding.color }}>{holding.symbol.slice(0, 2)}</span><div><strong>{holding.name}</strong><span>{holding.symbol}</span></div></div><span className="small-mono muted">{holding.units}</span><span className="small-mono">{holding.value}</span><span className={`small-mono ${holding.positive ? 'positive' : 'negative'}`}>{holding.change}</span><button className="icon-btn" aria-label={`View ${holding.name}`} data-testid={`button-view-holding-${holding.symbol.toLowerCase()}`}><ChevronRight size={15} /></button></div>)}</section>
      {depositOpen && <DepositModal onClose={() => setDepositOpen(false)} />}
    </div>
  );
}

function Activity() {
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

function Stat({ label, value, positive }: { label: string; value: string; positive?: boolean }) {
  return <div style={{ padding: '14px 15px', background: '#f6f4fb', borderRadius: 13 }}><div className="label">{label}</div><div className={`money-sm ${positive ? 'positive' : ''}`} style={{ marginTop: 9 }}>{value}</div></div>;
}

function Documents() {
  const [downloaded, setDownloaded] = useState<string | null>(null);
  const documents = [
    { id: 'statement-sep', title: 'September 2024 account statement', meta: 'PDF · 248 KB · 30 Sep 2024' },
    { id: 'confirmation-fgn', title: 'FGN Bond 2029 trade confirmation', meta: 'PDF · 112 KB · 04 Sep 2024' },
    { id: 'confirmation-vti', title: 'Vanguard Total Market trade confirmation', meta: 'PDF · 108 KB · 18 Sep 2024' },
    { id: 'tax-2023', title: '2023 annual tax summary', meta: 'PDF · 390 KB · 12 Jan 2024' },
  ];
  return <div className="page"><PageHeading eyebrow="Your records" title={<>A clear paper trail, <em>always.</em></>} description="Statements and confirmations, kept close and easy to find." /><div className="grid grid-two"><section className="card card-pad reveal delay-1"><div className="section-title"><h2>Documents</h2><span className="label">{documents.length} files</span></div>{documents.map((document) => <div className="doc-row" key={document.id} data-testid={`row-document-${document.id}`}><div className="doc-info"><span className="doc-icon"><FileText size={17} /></span><div><strong>{document.title}</strong><span>{document.meta}</span></div></div><button className="btn btn-quiet" onClick={() => setDownloaded(document.id)} data-testid={`button-download-${document.id}`}><Download size={14} /> {downloaded === document.id ? 'Saved' : 'Download'}</button></div>)}</section><section className="card card-pad reveal delay-2"><div className="section-title"><h2>Need a hand?</h2><CircleHelp size={16} color="#aaa0ff" /></div><p className="muted" style={{ fontSize: 12, lineHeight: 1.6, margin: '0 0 20px' }}>If a document doesn’t look right, our team can walk through every line with you.</p><button className="btn btn-light" onClick={() => setDownloaded('support')} data-testid="button-contact-support">{downloaded === 'support' ? 'Request noted' : 'Contact support'} <ArrowUpRight size={14} /></button></section></div></div>;
}

function Settings() {
  const [tab, setTab] = useState('Profile');
  const [toggles, setToggles] = useState({ updates: true, income: true, security: true, digest: false });
  const [currency, setCurrency] = useState('NGN');
  const [appearance, setAppearance] = useState('Light');
  const [notice, setNotice] = useState('');
  const tabs = ['Profile', 'Security', 'Notifications', 'Preferences'];
  const toggle = (key: keyof typeof toggles) => setToggles((current) => ({ ...current, [key]: !current[key] }));
  return <div className="page"><PageHeading eyebrow="Your preferences" title={<>Make Oja <em>yours.</em></>} description="Small details that make your wealth space feel like home." /><div className="settings-layout reveal delay-1"><nav className="settings-nav">{tabs.map((item) => <button key={item} className={`settings-tab ${tab === item ? 'active' : ''}`} onClick={() => { setTab(item); setNotice(''); }} data-testid={`button-settings-${item.toLowerCase()}`}>{item}</button>)}</nav><section className="card card-pad settings-section reveal delay-2">{notice && <div className="insight" style={{ marginTop: 0, marginBottom: 19 }} data-testid="text-settings-feedback">{notice}</div>}{tab === 'Profile' && <><h2>Profile</h2><p>The basics associated with your personal account.</p><div className="setting-line"><div><strong>Full name</strong><p>Amara Mensah</p></div><button className="btn btn-quiet" onClick={() => setNotice('Profile editing is ready. Your verified details stay protected until you confirm changes.')} data-testid="button-edit-profile">Edit</button></div><div className="setting-line"><div><strong>Email address</strong><p>amara.mensah@email.com</p></div><span className="tag">Verified</span></div><div className="setting-line"><div><strong>Phone number</strong><p>+234 803 555 0184</p></div><span className="tag">Verified</span></div></>}{tab === 'Security' && <><h2>Security</h2><p>Keep access to your Oja account protected.</p><div className="setting-line"><div style={{ display: 'flex', gap: 13 }}><span className="doc-icon"><LockKeyhole size={16} /></span><div><strong>Two-step verification</strong><p>Use an authenticator whenever you sign in.</p></div></div><button className={`toggle ${toggles.security ? 'on' : ''}`} onClick={() => toggle('security')} aria-label="Toggle two-step verification" data-testid="toggle-two-step-verification" /></div><div className="setting-line"><div style={{ display: 'flex', gap: 13 }}><span className="doc-icon"><Smartphone size={16} /></span><div><strong>Trusted devices</strong><p>1 device currently trusted.</p></div></div><button className="btn btn-quiet" onClick={() => setNotice('Trusted device review is complete. No unfamiliar devices found.')} data-testid="button-manage-devices">Manage</button></div><div className="setting-line"><div style={{ display: 'flex', gap: 13 }}><span className="doc-icon"><Mail size={16} /></span><div><strong>Change email or password</strong><p>We’ll send a secure link to your inbox.</p></div></div><button className="btn btn-quiet" onClick={() => setNotice('A secure update link would be sent to your verified email.')} data-testid="button-change-password">Update</button></div></>}{tab === 'Notifications' && <><h2>Notifications</h2><p>Only hear from Oja when it helps.</p><SettingToggle title="Portfolio updates" description="A short note when your portfolio meaningfully moves." on={toggles.updates} onClick={() => toggle('updates')} id="portfolio-updates" /><SettingToggle title="Income received" description="Know when dividends or interest arrive." on={toggles.income} onClick={() => toggle('income')} id="income-received" /><SettingToggle title="Security alerts" description="Important sign-in and account activity." on={toggles.security} onClick={() => toggle('security')} id="security-alerts" /><SettingToggle title="Monthly digest" description="A considered summary of your month with Oja." on={toggles.digest} onClick={() => toggle('digest')} id="monthly-digest" /></>}{tab === 'Preferences' && <><h2>Preferences</h2><p>Set the way you see your portfolio.</p><div className="setting-line"><div><strong>Display currency</strong><p>Used for your portfolio totals and reports.</p></div><div className="segmented">{['NGN', 'USD'].map((item) => <button key={item} className={currency === item ? 'active' : ''} onClick={() => setCurrency(item)} data-testid={`button-currency-${item.toLowerCase()}`}>{item}</button>)}</div></div><div className="setting-line"><div><strong>Appearance</strong><p>Choose the atmosphere for your Oja space.</p></div><div className="segmented">{['Light', 'Quiet dark'].map((item) => <button key={item} className={appearance === item ? 'active' : ''} onClick={() => { setAppearance(item); document.documentElement.classList.toggle('dark', item === 'Quiet dark'); }} data-testid={`button-appearance-${item.toLowerCase().replace(' ', '-')}`}>{item}</button>)}</div></div><div className="insight" style={{ marginTop: 23 }}><strong>{currency}</strong> is your display currency. Oja will continue to show local asset prices in their native currency.</div></>}</section></div></div>;
}

function SettingToggle({ title, description, on, onClick, id }: { title: string; description: string; on: boolean; onClick: () => void; id: string }) {
  return <div className="setting-line"><div><strong>{title}</strong><p>{description}</p></div><button className={`toggle ${on ? 'on' : ''}`} onClick={onClick} aria-label={`Toggle ${title}`} data-testid={`toggle-${id}`} /></div>;
}

function Login() {
  return (
    <main className="login-page">
      <div className="login-glow login-glow-one" />
      <div className="login-glow login-glow-two" />
      <section className="login-card reveal" aria-labelledby="login-title">
        <div className="login-brand"><span className="brand-mark">oj</span><span className="brand-name">oja</span></div>
        <div className="login-copy">
          <div className="eyebrow">Personal wealth</div>
          <h1 id="login-title">Welcome back.</h1>
          <p>Continue to your considered view of wealth.</p>
        </div>
        <button className="btn btn-primary btn-block privy-button" data-testid="button-login-privy">
          <span className="privy-mark">P</span>
          Log in with Privy
          <ArrowUpRight size={15} />
        </button>
        <div className="login-divider"><span>Secure access</span></div>
        <p className="login-footnote">Your account is protected by Privy.</p>
      </section>
    </main>
  );
}

function Router() {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}><Switch><Route path="/login" component={Login} /><Route><AppShell><Switch><Route path="/" component={Overview} /><Route path="/market" component={Market} /><Route path="/wallet" component={Wallet} /><Route path="/activity" component={Activity} /><Route path="/documents" component={Documents} /><Route path="/settings" component={Settings} /><Route component={NotFound} /></Switch></AppShell></Route></Switch></ErrorBoundary>;
}

function App() {
  return <QueryClientProvider client={queryClient}><TooltipProvider><WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}><Router /></WouterRouter><Toaster /></TooltipProvider></QueryClientProvider>;
}

export default App;