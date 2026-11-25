// ARCHIVED reference copy of the Thought for the Day page, cut from src/App.tsx
// on 2026-11-24. Not compiled (outside tsconfig `include`). It used App.tsx's
// inline-style conventions and React hooks; to reuse, paste into App.tsx (or a
// new component file), import React hooks, and point the import below at the
// restored lib file.
import { useEffect, useState } from 'react'
import { fetchThoughtForTheDay, type ThoughtForTheDay } from './thoughtForTheDay'

// ── Thought for the Day ───────────────────────────────────────────────────────

// 'YYYY-MM-DD' -> "Thursday, August 13, 2026".
//
// Built from the parts rather than new Date(iso): that form is parsed as UTC
// midnight, which renders as the *previous* day anywhere west of Greenwich —
// including here. new Date(y, m, d) is local midnight, so the date shown is the
// date stored.
function formatThoughtDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number)
  if (!year || !month || !day) return iso
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

// Currently unrouted — see the /thought route in App().
export function ThoughtPage() {
  const [thought, setThought] = useState<ThoughtForTheDay | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    fetchThoughtForTheDay()
      .then(t => { if (!cancelled) setThought(t) })
      .catch(err => { if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load the thought') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  return (
    <div style={{ minHeight: '100vh' }}>
      {/* Header band */}
      <section style={{ background: '#2C1810', padding: '48px 64px 40px' }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 14, letterSpacing: '0.2em', color: '#C8521A', textTransform: 'uppercase', display: 'block', marginBottom: 8 }}>
          Sai Inspires · From Prasanthi Nilayam
        </span>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(30px,4.5vw,44px)', fontWeight: 700, color: '#FAF3E4', lineHeight: 1.1 }}>
          Thought for the Day
        </h1>
        {/* Deliberately not labelled "today": the daily mail is published on
            India time, so from early afternoon the newest thought carries
            tomorrow's date. Showing the date plainly avoids contradicting it. */}
        {thought && (
          <p style={{ fontFamily: 'var(--font-body)', fontSize: 16, color: '#D4B896', marginTop: 10 }}>
            {formatThoughtDate(thought.date)}
          </p>
        )}
      </section>

      <section style={{ padding: '56px 64px 72px', maxWidth: 900, margin: '0 auto' }}>
        {loading ? (
          <p style={{ fontFamily: 'var(--font-mono)', fontSize: 14, color: '#9B7B6A', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Loading…
          </p>
        ) : error ? (
          <div>
            <p style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 600, color: '#C8521A', marginBottom: 6 }}>Couldn't load the thought</p>
            <p style={{ fontFamily: 'var(--font-body)', fontSize: 15, color: '#9B7B6A' }}>{error}</p>
          </div>
        ) : !thought ? (
          <div>
            <p style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 600, color: '#2C1810', marginBottom: 6 }}>Nothing here yet</p>
            <p style={{ fontFamily: 'var(--font-body)', fontSize: 15, color: '#5C3D2E' }}>
              Today's thought hasn't arrived. It's imported once a day — please check back later.
            </p>
          </div>
        ) : (
          <>
            {/* Teaser above the discourse */}
            {thought.intro && (
              <p style={{ fontFamily: 'var(--font-body)', fontSize: 17, fontWeight: 600, color: '#C8521A', lineHeight: 1.7, marginBottom: 24 }}>
                {thought.intro}
              </p>
            )}

            {/* The discourse extract. Paragraph breaks are stored as blank
                lines by the importer, so split rather than dumping one block. */}
            {thought.passage.split('\n\n').filter(Boolean).map((para, i) => (
              <p key={i} style={{ fontFamily: 'var(--font-body)', fontSize: 18, color: '#2C1810', lineHeight: 1.85, marginBottom: 20, textAlign: 'justify' }}>
                {para}
              </p>
            ))}

            {thought.attribution && (
              <p style={{ fontFamily: 'var(--font-body)', fontSize: 15, fontWeight: 600, color: '#5C3D2E', textAlign: 'right', marginTop: 28 }}>
                {thought.attribution}
              </p>
            )}

            {/* The short highlighted line, closing the page — same order the
                email itself uses, where it sits in a band below the discourse
                rather than above it. Non-italic: a whole paragraph set in
                italics at this size was hard to read, so the quote is set
                off with the display font and rule marks instead of slanting. */}
            {thought.quote && (
              <blockquote style={{ margin: '48px 0 0', background: '#2C1810', padding: '36px 40px' }}>
                <p style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(19px,2.4vw,26px)', fontWeight: 500, color: '#FAF3E4', lineHeight: 1.6, textAlign: 'center' }}>
                  <span style={{ color: '#C8521A' }}>&ldquo;</span>{thought.quote}<span style={{ color: '#C8521A' }}>&rdquo;</span>
                </p>
              </blockquote>
            )}

            <div style={{ marginTop: 48, paddingTop: 20, borderTop: '1px solid #D4B896' }}>
              <p style={{ fontFamily: 'var(--font-mono)', fontSize: 14, color: '#9B7B6A', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                Source ·{' '}
                <a href="https://www.sssmediacentre.org/sai-inspires/" target="_blank" rel="noreferrer" style={{ color: '#C8521A' }}>
                  Sai Inspires, Radio Sai
                </a>
              </p>
            </div>
          </>
        )}
      </section>
    </div>
  )
}
