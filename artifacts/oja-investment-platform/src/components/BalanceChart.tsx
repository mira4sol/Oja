export function BalanceChart() {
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
