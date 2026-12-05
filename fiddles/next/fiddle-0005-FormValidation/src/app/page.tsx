'use client'

import { useState } from 'react'

type Values = { email: string; password: string; confirm: string }
type Errors = Partial<Record<keyof Values, string>>

// Per-field rules as plain functions — the shape vee-validate's rules take, minus the library.
function validate(v: Values): Errors {
  const e: Errors = {}
  if (!v.email) e.email = 'Email is required'
  else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email)) e.email = 'Enter a valid email address'
  if (v.password.length < 8) e.password = 'At least 8 characters'
  else if (!/\d/.test(v.password)) e.password = 'Include a number'
  if (v.confirm !== v.password) e.confirm = 'Passwords do not match'
  return e
}

const FIELDS: { name: keyof Values; label: string; type: string }[] = [
  { name: 'email', label: 'Email', type: 'email' },
  { name: 'password', label: 'Password', type: 'password' },
  { name: 'confirm', label: 'Confirm password', type: 'password' }
]

export default function Page() {
  const [values, setValues] = useState<Values>({ email: '', password: '', confirm: '' })
  const [touched, setTouched] = useState<Partial<Record<keyof Values, boolean>>>({})
  const [done, setDone] = useState(false)
  const errors = validate(values)
  const valid = Object.keys(errors).length === 0

  return (
    <main>
      <h1>Form Validation</h1>
      <p className="muted">Errors appear once a field has been touched; submit stays disabled until everything passes.</p>
      <form
        className="card"
        noValidate
        onSubmit={(ev) => {
          ev.preventDefault()
          if (valid) setDone(true)
        }}
      >
        {FIELDS.map((f) => (
          <div key={f.name}>
            <label htmlFor={f.name}>{f.label}</label>
            <input
              id={f.name}
              type={f.type}
              value={values[f.name]}
              className={touched[f.name] && errors[f.name] ? 'invalid' : ''}
              onChange={(ev) => setValues({ ...values, [f.name]: ev.target.value })}
              onBlur={() => setTouched({ ...touched, [f.name]: true })}
            />
            <div className="error" data-testid={`${f.name}-error`}>
              {touched[f.name] ? errors[f.name] : ''}
            </div>
          </div>
        ))}
        <button type="submit" disabled={!valid}>
          Sign up
        </button>
        {done && <p className="ok">Account created (not really — it&apos;s a fiddle).</p>}
      </form>
    </main>
  )
}
