export function SettingToggle({ title, description, on, onClick, id }: { title: string; description: string; on: boolean; onClick: () => void; id: string }) {
  return <div className="setting-line"><div><strong>{title}</strong><p>{description}</p></div><button className={`toggle ${on ? 'on' : ''}`} onClick={onClick} aria-label={`Toggle ${title}`} data-testid={`toggle-${id}`} /></div>;
}
