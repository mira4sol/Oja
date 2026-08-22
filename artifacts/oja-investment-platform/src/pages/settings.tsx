import { useState } from 'react'
import { LockKeyhole, Mail, Smartphone } from 'lucide-react'
import { PageHeading } from '@/components/PageHeading'
import { SettingToggle } from '@/components/SettingToggle'
import { useAuth } from '@/contexts/AuthContext'
import { userDisplayName } from '@/lib/identity'

const SHOW_PHONE = false
const SHOW_TRUSTED_DEVICES = false
const SHOW_CHANGE_EMAIL = false

export default function Settings() {
  const { appUser } = useAuth()
  const [tab, setTab] = useState('Profile')
  const [toggles, setToggles] = useState({ updates: true, income: true, security: true, digest: false })
  const [currency, setCurrency] = useState('NGN')
  const [appearance, setAppearance] = useState('Light')
  const [notice, setNotice] = useState('')
  const tabs = ['Profile', 'Security', 'Notifications', 'Preferences']
  const toggle = (key: keyof typeof toggles) => setToggles((current) => ({ ...current, [key]: !current[key] }))
  const fullName = userDisplayName(appUser)
  const email = appUser?.email ?? 'No email on this account'

  return (
    <div className="page">
      <PageHeading eyebrow="Your preferences" title={<>Make Oja <em>yours.</em></>} description="Small details that make your wealth space feel like home." />
      <div className="settings-layout reveal delay-1">
        <nav className="settings-nav">
          {tabs.map((item) => (
            <button
              key={item}
              className={`settings-tab ${tab === item ? 'active' : ''}`}
              onClick={() => {
                setTab(item)
                setNotice('')
              }}
              data-testid={`button-settings-${item.toLowerCase()}`}
            >
              {item}
            </button>
          ))}
        </nav>
        <section className="card card-pad settings-section reveal delay-2">
          {notice && (
            <div className="insight" style={{ marginTop: 0, marginBottom: 19 }} data-testid="text-settings-feedback">
              {notice}
            </div>
          )}
          {tab === 'Profile' && (
            <>
              <h2>Profile</h2>
              <p>The basics associated with your personal account.</p>
              <div className="setting-line">
                <div>
                  <strong>Full name</strong>
                  <p>{fullName}</p>
                </div>
              </div>
              <div className="setting-line">
                <div>
                  <strong>Email address</strong>
                  <p>{email}</p>
                </div>
                {appUser?.email && <span className="tag">Verified</span>}
              </div>
              {SHOW_PHONE && (
                <div className="setting-line">
                  <div>
                    <strong>Phone number</strong>
                    <p>+234 803 555 0184</p>
                  </div>
                  <span className="tag">Verified</span>
                </div>
              )}
            </>
          )}
          {tab === 'Security' && (
            <>
              <h2>Security</h2>
              <p>Keep access to your Oja account protected.</p>
              <div className="setting-line">
                <div style={{ display: 'flex', gap: 13 }}>
                  <span className="doc-icon"><LockKeyhole size={16} /></span>
                  <div>
                    <strong>Two-step verification</strong>
                    <p>Use an authenticator whenever you sign in.</p>
                  </div>
                </div>
                <button
                  className={`toggle ${toggles.security ? 'on' : ''}`}
                  onClick={() => toggle('security')}
                  aria-label="Toggle two-step verification"
                  data-testid="toggle-two-step-verification"
                />
              </div>
              {SHOW_TRUSTED_DEVICES && (
                <div className="setting-line">
                  <div style={{ display: 'flex', gap: 13 }}>
                    <span className="doc-icon"><Smartphone size={16} /></span>
                    <div>
                      <strong>Trusted devices</strong>
                      <p>1 device currently trusted.</p>
                    </div>
                  </div>
                  <button
                    className="btn btn-quiet"
                    onClick={() => setNotice('Trusted device review is complete. No unfamiliar devices found.')}
                    data-testid="button-manage-devices"
                  >
                    Manage
                  </button>
                </div>
              )}
              {SHOW_CHANGE_EMAIL && (
                <div className="setting-line">
                  <div style={{ display: 'flex', gap: 13 }}>
                    <span className="doc-icon"><Mail size={16} /></span>
                    <div>
                      <strong>Change email or password</strong>
                      <p>We’ll send a secure link to your inbox.</p>
                    </div>
                  </div>
                  <button
                    className="btn btn-quiet"
                    onClick={() => setNotice('A secure update link would be sent to your verified email.')}
                    data-testid="button-change-password"
                  >
                    Update
                  </button>
                </div>
              )}
            </>
          )}
          {tab === 'Notifications' && (
            <>
              <h2>Notifications</h2>
              <p>Only hear from Oja when it helps.</p>
              <SettingToggle title="Portfolio updates" description="A short note when your portfolio meaningfully moves." on={toggles.updates} onClick={() => toggle('updates')} id="portfolio-updates" />
              <SettingToggle title="Income received" description="Know when dividends or interest arrive." on={toggles.income} onClick={() => toggle('income')} id="income-received" />
              <SettingToggle title="Security alerts" description="Important sign-in and account activity." on={toggles.security} onClick={() => toggle('security')} id="security-alerts" />
              <SettingToggle title="Monthly digest" description="A considered summary of your month with Oja." on={toggles.digest} onClick={() => toggle('digest')} id="monthly-digest" />
            </>
          )}
          {tab === 'Preferences' && (
            <>
              <h2>Preferences</h2>
              <p>Set the way you see your portfolio.</p>
              <div className="setting-line">
                <div>
                  <strong>Display currency</strong>
                  <p>Used for your portfolio totals and reports.</p>
                </div>
                <div className="segmented">
                  {['NGN', 'USD'].map((item) => (
                    <button key={item} className={currency === item ? 'active' : ''} onClick={() => setCurrency(item)} data-testid={`button-currency-${item.toLowerCase()}`}>
                      {item}
                    </button>
                  ))}
                </div>
              </div>
              <div className="setting-line">
                <div>
                  <strong>Appearance</strong>
                  <p>Choose the atmosphere for your Oja space.</p>
                </div>
                <div className="segmented">
                  {['Light', 'Quiet dark'].map((item) => (
                    <button
                      key={item}
                      className={appearance === item ? 'active' : ''}
                      onClick={() => {
                        setAppearance(item)
                        document.documentElement.classList.toggle('dark', item === 'Quiet dark')
                      }}
                      data-testid={`button-appearance-${item.toLowerCase().replace(' ', '-')}`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>
              <div className="insight" style={{ marginTop: 23 }}>
                <strong>{currency}</strong> is your display currency. Oja will continue to show local asset prices in their native currency.
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
