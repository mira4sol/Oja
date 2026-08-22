import { useEffect, useMemo, useState } from 'react'
import { ClipboardList } from 'lucide-react'
import { FormAlert } from '@/components/FormAlert'
import { PageHeading } from '@/components/PageHeading'
import { PageLoader } from '@/components/PageLoader'
import { auditAPI, type ApiAuditEvent } from '@/lib/http_requests/audit.api'
import { getOjaErrorMessage } from '@/lib/http_requests'
import type { AuditKind } from '@/types/admin'

const tabs: Array<'All' | AuditKind> = ['All', 'Users', 'Assets', 'Access', 'Investments', 'System']

function formatWhen(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

export default function AdminAudit() {
  const [tab, setTab] = useState<(typeof tabs)[number]>('All')
  const [events, setEvents] = useState<ApiAuditEvent[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    auditAPI.list()
      .then((rows) => {
        setEvents(rows)
        setError('')
      })
      .catch((caught) => setError(getOjaErrorMessage(caught)))
      .finally(() => setLoading(false))
  }, [])

  const visible = useMemo(
    () => events.filter((event) => tab === 'All' || event.kind === tab),
    [events, tab],
  )

  return (
    <div className="page">
      <PageHeading
        eyebrow="The paper trail"
        title={<>Every action, <em>kept.</em></>}
        description="Who moved, what changed, and when — in one quiet log."
      />
      <div className="filter-row reveal delay-1" style={{ marginBottom: 20 }}>
        {tabs.map((item) => (
          <button
            key={item}
            className={`filter-btn ${tab === item ? 'active' : ''}`}
            type="button"
            onClick={() => setTab(item)}
            data-testid={`button-audit-${item.toLowerCase()}`}
          >
            {item}
          </button>
        ))}
      </div>
      {error && <FormAlert>{error}</FormAlert>}
      {loading ? (
        <PageLoader title="Unrolling the paper trail." description="Every recorded action is being gathered." rows={5} />
      ) : visible.length ? (
        <section className="card card-pad reveal delay-2">
          <div className="section-title">
            <h2>{tab === 'All' ? 'All activity' : tab}</h2>
            <span className="label">{visible.length} events</span>
          </div>
          <div className="timeline">
            {visible.map((event) => (
              <div className="timeline-item" key={event.id} data-testid={`row-audit-${event.id}`}>
                <span className="timeline-dot" />
                <div>
                  <h3>{event.action}</h3>
                  <p>{event.actor} · {event.target}</p>
                  <p>{event.detail}</p>
                  {event.txHash && <p className="small-mono">{event.txHash.slice(0, 10)}…{event.txHash.slice(-6)}</p>}
                </div>
                <time>
                  {formatWhen(event.createdAt)}
                  <br />
                  <b>{event.kind}</b>
                </time>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <div className="card empty reveal delay-2">
          <ClipboardList size={25} />
          <strong>Nothing in this trail</strong>
          <span>{error ? 'The audit log could not be loaded.' : `No ${tab.toLowerCase()} events have been recorded yet.`}</span>
        </div>
      )}
    </div>
  )
}
