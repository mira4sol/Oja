import { useState, type FormEvent } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { FormAlert } from '@/components/FormAlert'
import { applyApiFormError } from '@/lib/http_requests'
import type { UserGender } from '@/types/api'

const genders: Array<{ value: UserGender; label: string }> = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'other', label: 'Other' },
]

type FieldErrors = Partial<Record<'firstName' | 'lastName' | 'gender' | 'form', string>>

function validate(firstName: string, lastName: string, gender: UserGender | ''): FieldErrors {
  const errors: FieldErrors = {}
  if (!firstName.trim()) errors.firstName = 'Add your first name.'
  if (!lastName.trim()) errors.lastName = 'Add your last name.'
  if (!gender) errors.gender = 'Choose a gender.'
  return errors
}

export default function Onboard() {
  const { completeSetup, logout } = useAuth()
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [gender, setGender] = useState<UserGender | ''>('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [submitting, setSubmitting] = useState(false)

  function clearField(key: keyof FieldErrors) {
    if (!errors[key]) return
    setErrors((current) => {
      const next = { ...current }
      delete next[key]
      return next
    })
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const nextErrors = validate(firstName, lastName, gender)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length || !gender) {
      const first = Object.keys(nextErrors)[0]
      document.getElementById(`onboard-${first}`)?.focus()
      return
    }

    setSubmitting(true)
    try {
      await completeSetup({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        gender,
      })
    } catch (error) {
      const { message, fields } = applyApiFormError(error, 'We could not save your details.')
      setErrors({
        ...fields,
        form: message,
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="login-page">
      <div className="login-glow login-glow-one" />
      <div className="login-glow login-glow-two" />
      <section className="login-card onboard-card reveal" aria-labelledby="onboard-title">
        <div className="login-brand">
          <span className="brand-mark">oj</span>
          <span className="brand-name">oja</span>
        </div>
        <div className="login-copy">
          <div className="eyebrow">Your place here</div>
          <h1 id="onboard-title">
            Tell us <em>who</em> you are.
          </h1>
          <p>A few details so this house feels like yours.</p>
        </div>
        <form onSubmit={handleSubmit} noValidate>
          <FormAlert>{errors.form ?? ''}</FormAlert>
          <div className="field-grid">
            <div className="field">
              <label htmlFor="onboard-firstName">First name</label>
              <input
                id="onboard-firstName"
                name="firstName"
                autoComplete="given-name"
                spellCheck={false}
                value={firstName}
                onChange={(event) => {
                  setFirstName(event.target.value)
                  clearField('firstName')
                }}
                placeholder="Amara"
                aria-invalid={Boolean(errors.firstName)}
                aria-describedby={errors.firstName ? 'onboard-firstName-error' : undefined}
                data-testid="input-onboard-first-name"
              />
              {errors.firstName && (
                <span id="onboard-firstName-error" className="field-error">{errors.firstName}</span>
              )}
            </div>
            <div className="field">
              <label htmlFor="onboard-lastName">Last name</label>
              <input
                id="onboard-lastName"
                name="lastName"
                autoComplete="family-name"
                spellCheck={false}
                value={lastName}
                onChange={(event) => {
                  setLastName(event.target.value)
                  clearField('lastName')
                }}
                placeholder="Mensah"
                aria-invalid={Boolean(errors.lastName)}
                aria-describedby={errors.lastName ? 'onboard-lastName-error' : undefined}
                data-testid="input-onboard-last-name"
              />
              {errors.lastName && (
                <span id="onboard-lastName-error" className="field-error">{errors.lastName}</span>
              )}
            </div>
          </div>
          <fieldset className="field">
            <legend>Gender</legend>
            <div className="segmented onboard-gender" role="radiogroup" aria-labelledby="onboard-gender-label">
              <span id="onboard-gender-label" className="sr-only">Gender</span>
              {genders.map((option) => (
                <button
                  key={option.value}
                  id={option.value === genders[0].value ? 'onboard-gender' : undefined}
                  type="button"
                  className={gender === option.value ? 'active' : ''}
                  aria-pressed={gender === option.value}
                  onClick={() => {
                    setGender(option.value)
                    clearField('gender')
                  }}
                  data-testid={`button-onboard-gender-${option.value}`}
                >
                  {option.label}
                </button>
              ))}
            </div>
            {errors.gender && (
              <span id="onboard-gender-error" className="field-error">{errors.gender}</span>
            )}
          </fieldset>
          <button
            className="btn btn-primary btn-block login-button"
            type="submit"
            disabled={submitting}
            aria-busy={submitting}
            data-testid="button-onboard-continue"
          >
            {submitting ? 'Saving…' : 'Continue'}
            <ArrowUpRight size={15} />
          </button>
        </form>
        <button
          className="text-button onboard-signout"
          type="button"
          onClick={() => void logout()}
          data-testid="button-onboard-sign-out"
        >
          Use a different account
        </button>
      </section>
    </main>
  )
}
