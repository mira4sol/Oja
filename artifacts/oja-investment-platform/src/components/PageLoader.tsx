export function PageLoader({
  title,
  description,
  rows = 4,
}: {
  title: string
  description?: string
  rows?: number
}) {
  return (
    <section className="card card-pad page-loader" role="status" aria-live="polite" aria-busy="true">
      <div className="page-loader-head">
        <span className="page-loader-mark">oj</span>
        <div>
          <div className="eyebrow">A moment</div>
          <strong>{title}</strong>
          {description ? <p>{description}</p> : null}
        </div>
      </div>
      <div className="page-loader-rail" aria-hidden="true">
        <span />
      </div>
      <div className="page-loader-rows" aria-hidden="true">
        {Array.from({ length: rows }, (_, index) => (
          <div className="page-loader-row" key={index} style={{ animationDelay: `${index * 70}ms` }}>
            <span className="skel skel-avatar" />
            <span className="skel skel-line" />
            <span className="skel skel-chip" />
            <span className="skel skel-num" />
          </div>
        ))}
      </div>
    </section>
  )
}
