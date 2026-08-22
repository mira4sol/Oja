export function Stat({ label, value, positive }: { label: string; value: string; positive?: boolean }) {
  return <div style={{ padding: '14px 15px', background: '#f6f4fb', borderRadius: 13 }}><div className="label">{label}</div><div className={`money-sm ${positive ? 'positive' : ''}`} style={{ marginTop: 9 }}>{value}</div></div>;
}
