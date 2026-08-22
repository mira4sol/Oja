export function TimelineItem({ title, description, date, amount, positive }: { title: string; description: string; date: string; amount: string; positive?: boolean }) {
  return <div className="timeline-item"><span className="timeline-dot" /><div><h3>{title}</h3><p>{description}</p></div><time className={positive ? 'positive' : ''}>{date}<br /><b>{amount}</b></time></div>;
}
