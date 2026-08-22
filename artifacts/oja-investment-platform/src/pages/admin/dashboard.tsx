import { useEffect, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { Link } from 'wouter'
import { BalanceChart } from '@/components/BalanceChart'
import { PageHeading } from '@/components/PageHeading'
import { Stat } from '@/components/Stat'
import { TimelineItem } from '@/components/TimelineItem'
import { UserAvatar } from '@/components/UserAvatar'
import { adminAnalytics, adminAssets, adminUsers } from '@/data/admin-mock'
import { auditAPI, type ApiAuditEvent } from '@/lib/http_requests/audit.api'

export default function AdminDashboard() {
  const live = adminAssets.filter((asset) => asset.status === 'live').length
  const coming = adminAssets.filter((asset) => asset.status === 'coming').length
  const drafts = adminAssets.filter((asset) => asset.status === 'draft').length
  const [recent, setRecent] = useState<ApiAuditEvent[]>([])
  const newPeople = adminUsers.filter((user) => user.joined.includes('Sep') || user.joined.includes('Aug')).slice(0, 4)

  useEffect(() => {
    auditAPI.list().then((events) => setRecent(events.slice(0, 4))).catch(() => undefined)
  }, [])

  return (
    <div className="page">
      <PageHeading
        eyebrow="Saturday, 22 August 2026"
        title={<>How the house is <em>holding.</em></>}
        description="A quiet read of capital, people, and movement across Oja."
      />
      <div className="grid grid-overview">
        <section className="card hero-balance reveal delay-1">
          <div className="label">Capital across the house</div>
          <span className="money">{adminAnalytics.aum}</span>
          <span className="change">{adminAnalytics.aumChange}</span>
          <BalanceChart />
        </section>
        <section className="card card-pad health-card reveal delay-2">
          <div className="section-title">
            <h2>Listing health</h2>
            <span className="label">This quarter</span>
          </div>
          <div className="health-content">
            <div className="health-ring admin-health-ring" data-testid="metric-listing-health">
              <div>
                <strong>{live}</strong>
                <small>live</small>
              </div>
            </div>
            <div className="legend">
              <div className="legend-row"><span><i className="dot" style={{ background: '#6256e8' }} />Live</span><b>{live}</b></div>
              <div className="legend-row"><span><i className="dot" style={{ background: '#d8b878' }} />Coming soon</span><b>{coming}</b></div>
              <div className="legend-row"><span><i className="dot" style={{ background: '#e9e7f5' }} />Drafts</span><b>{drafts}</b></div>
              <div className="legend-row"><span><i className="dot" style={{ background: '#aaa0ff' }} />Investors</span><b>{adminAnalytics.investors}</b></div>
            </div>
          </div>
          <div className="insight">
            <strong>One thought.</strong> The house is listing-led. Two real-world notes are waiting for a careful launch.
          </div>
        </section>
      </div>
      <div className="admin-stat-grid subsection reveal delay-3">
        <Stat label="Investors" value={adminAnalytics.investors} />
        <Stat label="Deposits this month" value={adminAnalytics.depositsMonth} positive />
        <Stat label="Investments placed" value={adminAnalytics.investmentsMonth} />
        <Stat label="New this week" value={adminAnalytics.newThisWeek} />
      </div>
      <div className="grid grid-two subsection reveal delay-4">
        <section className="card card-pad">
          <div className="section-title">
            <h2>Recent movement</h2>
            <Link href="/admin/audit" data-testid="link-admin-view-audit">
              Audit log <ChevronRight size={13} style={{ verticalAlign: 'middle' }} />
            </Link>
          </div>
          <div className="timeline">
            {recent.length ? recent.map((event) => (
              <TimelineItem
                key={event.id}
                title={event.action}
                description={`${event.actor} · ${event.target}`}
                date={new Date(event.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                amount={event.kind}
              />
            )) : (
              <p className="muted" style={{ fontSize: 12 }}>Admin launches, mints, and burns will show up here.</p>
            )}
          </div>
        </section>
        <section className="card card-pad">
          <div className="section-title">
            <h2>People arriving</h2>
            <Link href="/admin/users" data-testid="link-admin-view-users">
              All users <ChevronRight size={13} style={{ verticalAlign: 'middle' }} />
            </Link>
          </div>
          {newPeople.map((user) => (
            <div className="doc-row" key={user.id}>
              <div className="doc-info">
                <UserAvatar seed={user.id} initials={user.initials} />
                <div>
                  <strong>{user.name}</strong>
                  <span>{user.email}</span>
                </div>
              </div>
              <span className="tag">{user.joined}</span>
            </div>
          ))}
        </section>
      </div>
    </div>
  )
}
