import { useEffect, useMemo, useState } from 'react'
import { Search, Users } from 'lucide-react'
import { FormAlert } from '@/components/FormAlert'
import { PageHeading } from '@/components/PageHeading'
import { PageLoader } from '@/components/PageLoader'
import { getOjaErrorMessage } from '@/lib/http_requests'
import { usersAPI, type ApiAdminUser } from '@/lib/http_requests/users.api'
import { userDisplayName, userInitials } from '@/lib/identity'
import { UserAvatar } from '@/components/UserAvatar'
import type { AdminUser, UserRole, UserStatus } from '@/types/admin'

const roleFilters: Array<'All' | UserRole> = ['All', 'admin', 'user']
const statusFilters: Array<'All' | UserStatus> = ['All', 'active', 'restricted']

function shortWallet(value: string | null) {
  if (!value) return '—'
  if (value.length < 12) return value
  return `${value.slice(0, 6)}…${value.slice(-4)}`
}

function toAdminUser(user: ApiAdminUser): AdminUser {
  return {
    id: user.id,
    name: userDisplayName(user),
    email: user.email ?? '—',
    initials: userInitials(user),
    role: user.role,
    status: 'active',
    wallet: shortWallet(user.walletAddress),
    joined: user.createdAt
      ? new Date(user.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' })
      : '—',
    holdings: '—',
  }
}

export default function AdminUsers() {
  const [people, setPeople] = useState<AdminUser[]>([])
  const [query, setQuery] = useState('')
  const [role, setRole] = useState<(typeof roleFilters)[number]>('All')
  const [status, setStatus] = useState<(typeof statusFilters)[number]>('All')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    setLoading(true)
    usersAPI.list()
      .then((rows) => {
        setPeople(rows.map(toAdminUser))
        setLoadError('')
      })
      .catch((error) => setLoadError(getOjaErrorMessage(error, 'Could not load the directory.')))
      .finally(() => setLoading(false))
  }, [])

  const filtered = useMemo(
    () =>
      people.filter((user) => {
        const matchesQuery = `${user.name} ${user.email} ${user.wallet}`.toLowerCase().includes(query.toLowerCase())
        const matchesRole = role === 'All' || user.role === role
        const matchesStatus = status === 'All' || user.status === status
        return matchesQuery && matchesRole && matchesStatus
      }),
    [people, query, role, status],
  )

  return (
    <div className="page">
      <PageHeading
        eyebrow="People in the house"
        title={<>Everyone who <em>belongs.</em></>}
        description="Investors and stewards, in one considered list."
      />
      <div className="market-controls reveal delay-1">
        <div className="search-box">
          <Search size={16} />
          <input
            type="search"
            placeholder="Search name, email, or wallet"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            data-testid="input-admin-user-search"
          />
        </div>
        <div className="filter-row">
          {roleFilters.map((item) => (
            <button
              key={item}
              className={`filter-btn ${role === item ? 'active' : ''}`}
              type="button"
              onClick={() => setRole(item)}
              data-testid={`button-user-role-${item}`}
            >
              {item === 'All' ? 'All roles' : item === 'admin' ? 'Admin' : 'User'}
            </button>
          ))}
          {statusFilters.map((item) => (
            <button
              key={item}
              className={`filter-btn ${status === item ? 'active' : ''}`}
              type="button"
              onClick={() => setStatus(item)}
              data-testid={`button-user-status-${item}`}
            >
              {item === 'All' ? 'All status' : item === 'active' ? 'Active' : 'Restricted'}
            </button>
          ))}
        </div>
      </div>
      {loadError && <FormAlert>{loadError}</FormAlert>}
      {loading ? (
        <PageLoader title="Opening the directory." description="Fetching everyone who has a place in the house." />
      ) : filtered.length ? (
        <section className="card card-pad reveal delay-2">
          <div className="section-title">
            <h2>Directory</h2>
            <span className="label">{filtered.length} people</span>
          </div>
          <div className="admin-row admin-row-users admin-row-head label">
            <span>Person</span>
            <span>Role</span>
            <span>Status</span>
            <span>Wallet</span>
            <span>Holdings</span>
            <span>Joined</span>
          </div>
          {filtered.map((user) => (
            <article className="admin-row admin-row-users" key={user.id} data-testid={`row-admin-user-${user.id}`}>
              <div className="holding-name">
                <UserAvatar seed={user.id} initials={user.initials} />
                <div>
                  <strong>{user.name}</strong>
                  <span>{user.email}</span>
                </div>
              </div>
              <span className={`status-pill ${user.role === 'admin' ? 'status-admin' : 'status-user'}`}>
                {user.role === 'admin' ? 'Admin' : 'User'}
              </span>
              <span className={`status-pill status-${user.status}`}>
                {user.status === 'active' ? 'Active' : 'Restricted'}
              </span>
              <span className="small-mono muted">{user.wallet}</span>
              <span className="small-mono">{user.holdings}</span>
              <span className="small-mono muted">{user.joined}</span>
            </article>
          ))}
        </section>
      ) : (
        <div className="card empty reveal delay-2">
          <Users size={25} />
          <strong>{people.length ? 'No one matches' : 'No one here yet'}</strong>
          <span>
            {people.length
              ? 'Try a different name, role, or status.'
              : 'People appear here after they sign in.'}
          </span>
        </div>
      )}
    </div>
  )
}
