import { type ReactNode } from 'react';

export function PageHeading({ eyebrow, title, description, children }: { eyebrow: string; title: ReactNode; description?: string; children?: ReactNode }) {
  return (
    <div className="page-heading reveal">
      <div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1>{description && <p>{description}</p>}</div>
      {children && <div className="actions">{children}</div>}
    </div>
  );
}
