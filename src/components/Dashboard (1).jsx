import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CHAPTERS } from '../data/chapters.js'
import { getProgress, getFlashcardSets, getQuizHistory } from '../lib/supabase.js'

const CATEGORIES = {
  1:'Preparatory',2:'Preparatory',3:'Preparatory',4:'Preparatory',5:'Preparatory',
  6:'Preparatory',7:'Preparatory',8:'Preparatory',9:'Preparatory',10:'Patient Assessment',
  11:'Airway',12:'Pharmacology',13:'Medical',14:'Medical',15:'Medical',
  16:'Medical',17:'Medical',18:'Medical',19:'Medical',20:'Medical',
  21:'Medical',22:'Medical',23:'Medical',24:'Medical',25:'Trauma',
  26:'Trauma',27:'Trauma',28:'Trauma',29:'Trauma',30:'Trauma',
  31:'Trauma',32:'Trauma',33:'Medical',34:'Special Populations',35:'Special Populations',
  36:'Special Populations',37:'Special Populations',38:'Operations',39:'Operations',
  40:'Operations',41:'Operations',
}
const CAT_COLORS = {
  'Preparatory':'#00e5a0','Patient Assessment':'#3b82f6','Airway':'#8b5cf6',
  'Pharmacology':'#f59e0b','Medical':'#ef4444','Trauma':'#f97316',
  'Special Populations':'#10b981','Operations':'#60a5fa'
}

export default function Dashboard() {
  const [progress, setProgress] = useState([])
  const [flashcardSets, setFlashcardSets] = useState([])
  const [quizHistory, setQuizHistory] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([getProgress(), getFlashcardSets(), getQuizHistory()]).then(([p, f, q]) => {
      setProgress(p); setFlashcardSets(f); setQuizHistory(q); setLoading(false)
    })
  }, [])

  const completedChapters = progress.filter(p => p.completed).length
  const avgScore = quizHistory.length ? Math.round(quizHistory.reduce((a, q) => a + q.percentage, 0) / quizHistory.length) : 0
  const progressMap = Object.fromEntries(progress.map(p => [p.chapter_number, p]))
  const overallPct = Math.round((completedChapters / 41) * 100)

  const stats = [
    { label: 'Chapters Studied', value: loading ? '—' : completedChapters, sub: `of 41 total`, color: 'var(--accent)', pct: (completedChapters/41)*100 },
    { label: 'Flashcard Sets',   value: loading ? '—' : flashcardSets.length, sub: 'AI-generated', color: 'var(--cyan)' },
    { label: 'Quizzes Taken',    value: loading ? '—' : quizHistory.length, sub: 'sessions', color: '#8b5cf6' },
    { label: 'Avg Quiz Score',   value: loading ? '—' : (avgScore ? `${avgScore}%` : '—'), sub: avgScore >= 70 ? 'passing' : quizHistory.length ? 'needs work' : 'no data', color: avgScore >= 70 ? 'var(--accent)' : '#f59e0b' },
  ]

  return (
    <div style={S.page}>

      {/* Header */}
      <div style={S.header}>
        <div style={S.headerLeft}>
          <div style={S.eyebrow}>
            <span style={S.eyebrowDot} />
            <span style={S.eyebrowText}>EMT EXAM PREP</span>
          </div>
          <h1 style={S.title}>Command Center</h1>
          <p style={S.subtitle}>Track your progress across all 41 chapters</p>
        </div>
        <div style={S.headerRight}>
          <div style={S.progressRing}>
            <svg width="72" height="72" viewBox="0 0 72 72">
              <circle cx="36" cy="36" r="30" fill="none" stroke="var(--border)" strokeWidth="4"/>
              <circle cx="36" cy="36" r="30" fill="none" stroke="var(--accent)" strokeWidth="4"
                strokeDasharray={`${2 * Math.PI * 30}`}
                strokeDashoffset={`${2 * Math.PI * 30 * (1 - overallPct / 100)}`}
                strokeLinecap="round"
                transform="rotate(-90 36 36)"
                style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(0.4,0,0.2,1)', filter: 'drop-shadow(0 0 6px var(--accent))' }}
              />
            </svg>
            <div style={S.ringLabel}>
              <div style={S.ringPct}>{overallPct}%</div>
              <div style={S.ringText}>done</div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats grid */}
      <div className="stats-4" style={S.statsGrid}>
        {stats.map((s, i) => (
          <div key={s.label} style={{ ...S.statCard, animationDelay: `${i * 60}ms` }}>
            <div style={S.statTop}>
              <span style={{ ...S.statValue, color: s.color }}>
                {loading ? <span className="skeleton" style={{ width: 48, height: 28, display: 'inline-block' }} /> : s.value}
              </span>
              <span style={{ ...S.statIndicator, background: `${s.color}18`, color: s.color }}>
                {loading ? '' : s.sub}
              </span>
            </div>
            <div style={S.statLabel}>{s.label}</div>
            {s.pct !== undefined && (
              <div style={S.statBar}>
                <div style={{ ...S.statBarFill, width: `${s.pct}%`, background: s.color }} />
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Quick actions */}
      <div style={S.sectionHeader}>
        <span style={S.sectionLabel}>Quick Start</span>
        <div style={S.sectionLine} />
      </div>

      <div className="quick-3" style={S.quickGrid}>
        {[
          {
            to: '/chapters',
            label: 'Study',
            title: 'Chapter Library',
            desc: 'All 41 chapters with AI-generated clinical guides, quick refs, and tutor chat.',
            color: 'var(--accent)',
            bg: 'var(--accent-bg)',
            border: 'rgba(0,229,160,0.12)',
            icon: (
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="var(--accent)" strokeWidth="1.6" strokeLinecap="round">
                <path d="M2.5 2.5h11a1 1 0 011 1v11H3.5a1 1 0 01-1-1v-11z"/>
                <path d="M14.5 13.5a1 1 0 001 1H4"/>
                <path d="M5.5 6h7M5.5 9h5"/>
              </svg>
            ),
          },
          {
            to: '/flashcards',
            label: 'Create',
            title: 'AI Flashcards',
            desc: 'Generate targeted NREMT-focused flashcard sets from any chapter in seconds.',
            color: 'var(--cyan)',
            bg: 'var(--cyan-bg)',
            border: 'rgba(59,130,246,0.12)',
            icon: (
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="var(--cyan)" strokeWidth="1.6" strokeLinecap="round">
                <rect x="1.5" y="4" width="15" height="10" rx="2"/>
                <path d="M1.5 8h15"/>
              </svg>
            ),
          },
          {
            to: '/quiz',
            label: 'Practice',
            title: 'Scenario Quiz',
            desc: 'Scenario-based multiple choice questions generated from real chapter content.',
            color: '#8b5cf6',
            bg: 'rgba(139,92,246,0.05)',
            border: 'rgba(139,92,246,0.12)',
            icon: (
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="#8b5cf6" strokeWidth="1.6" strokeLinecap="round">
                <circle cx="9" cy="9" r="7"/>
                <path d="M6.5 7a2.5 2.5 0 013.5 2.3L9 11"/>
                <circle cx="9" cy="13.5" r=".8" fill="#8b5cf6" stroke="none"/>
              </svg>
            ),
          },
        ].map((card, i) => (
          <Link key={card.to} to={card.to} style={{ ...S.quickCard, animationDelay: `${200 + i * 60}ms` }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = card.border; e.currentTarget.style.transform = 'translateY(-2px)' }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = 'translateY(0)' }}
          >
            <div style={{ ...S.quickIconBox, background: card.bg, border: `1px solid ${card.border}` }}>
              {card.icon}
            </div>
            <div style={S.quickMeta}>
              <span style={{ ...S.quickBadge, color: card.color }}>{card.label}</span>
              <div style={S.quickTitle}>{card.title}</div>
            </div>
            <p style={S.quickDesc}>{card.desc}</p>
            <div style={{ ...S.quickArrow, color: card.color }}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M2.5 7h9M8 3.5L11.5 7 8 10.5"/>
              </svg>
            </div>
          </Link>
        ))}
      </div>

      {/* Chapter grid */}
      <div style={S.sectionHeader}>
        <span style={S.sectionLabel}>All 41 Chapters</span>
        <div style={S.sectionLine} />
        <span style={S.sectionCount}>{completedChapters}/{41}</span>
      </div>

      <div className="chapter-grid" style={S.chapGrid}>
        {CHAPTERS.map((ch, i) => {
          const prog = progressMap[ch.number]
          const done = prog?.completed
          const cat = CATEGORIES[ch.number]
          const color = CAT_COLORS[cat] || 'var(--accent)'
          return (
            <Link
              key={ch.number}
              to={`/chapters/${ch.number}`}
              style={{ ...S.chapCard, animationDelay: `${Math.min(i * 15, 400)}ms` }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = done ? color : 'var(--border-hi)'; e.currentTarget.style.background = 'var(--bg-elevated)' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = done ? `${color}40` : 'var(--border)'; e.currentTarget.style.background = 'var(--bg-card)' }}
            >
              {done && <div style={{ ...S.chapDone, background: color }} />}
              <div style={{ ...S.chapNum, color: done ? color : 'var(--text-muted)' }}>
                {String(ch.number).padStart(2, '0')}
              </div>
              <div style={S.chapTitle}>{ch.title}</div>
              <div style={{ ...S.chapTag, color, background: `${color}12` }}>{cat}</div>
            </Link>
          )
        })}
      </div>

      <div style={{ height: 48 }} />
    </div>
  )
}

const S = {
  page: { padding: '32px 36px', width: '100%', boxSizing: 'border-box' },

  header: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 32 },
  headerLeft: {},
  eyebrow: { display: 'flex', alignItems: 'center', gap: 7, marginBottom: 8 },
  eyebrowDot: { width: 5, height: 5, background: 'var(--accent)', borderRadius: '50%', display: 'inline-block', boxShadow: '0 0 8px var(--accent)', animation: 'pulse 2s infinite' },
  eyebrowText: { fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--accent)', letterSpacing: '0.15em' },
  title: { fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: 32, color: 'var(--text-primary)', letterSpacing: '-0.04em', lineHeight: 1.1, margin: '0 0 6px' },
  subtitle: { fontFamily: 'var(--font-ui)', fontSize: 13.5, color: 'var(--text-secondary)', margin: 0 },
  headerRight: {},

  progressRing: { position: 'relative', width: 72, height: 72, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  ringLabel: { position: 'absolute', textAlign: 'center' },
  ringPct: { fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: 16, color: 'var(--text-primary)', letterSpacing: '-0.03em', lineHeight: 1 },
  ringText: { fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)', marginTop: 1 },

  statsGrid: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 36 },
  statCard: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, padding: '16px 18px', animation: 'fadeUp 0.4s ease both', transition: 'border-color 0.15s, background 0.15s' },
  statTop: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 6 },
  statValue: { fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: 26, letterSpacing: '-0.04em', lineHeight: 1 },
  statIndicator: { fontFamily: 'var(--font-mono)', fontSize: 9.5, padding: '2px 7px', borderRadius: 20, letterSpacing: '0.02em', marginTop: 3 },
  statLabel: { fontFamily: 'var(--font-ui)', fontSize: 11.5, color: 'var(--text-muted)', marginBottom: 8 },
  statBar: { height: 2, background: 'var(--border)', borderRadius: 1, overflow: 'hidden' },
  statBarFill: { height: '100%', borderRadius: 1, transition: 'width 1s cubic-bezier(0.4,0,0.2,1)' },

  sectionHeader: { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 },
  sectionLabel: { fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', whiteSpace: 'nowrap' },
  sectionLine: { flex: 1, height: 1, background: 'var(--border)' },
  sectionCount: { fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--text-muted)', whiteSpace: 'nowrap' },

  quickGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 36 },
  quickCard: {
    display: 'block',
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: 12,
    padding: '20px',
    textDecoration: 'none',
    position: 'relative',
    animation: 'fadeUp 0.4s ease both',
    transition: 'border-color 0.15s, transform 0.2s, background 0.15s',
    overflow: 'hidden',
  },
  quickIconBox: { width: 40, height: 40, borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  quickMeta: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 },
  quickBadge: { fontFamily: 'var(--font-mono)', fontSize: 9.5, letterSpacing: '0.08em', textTransform: 'uppercase' },
  quickTitle: { fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: 14.5, color: 'var(--text-primary)', letterSpacing: '-0.02em' },
  quickDesc: { fontFamily: 'var(--font-ui)', fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.55, margin: '0 0 14px' },
  quickArrow: { display: 'flex', alignItems: 'center' },

  chapGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(186px, 1fr))', gap: 8 },
  chapCard: {
    display: 'block',
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: 8,
    padding: '12px 14px',
    textDecoration: 'none',
    position: 'relative',
    overflow: 'hidden',
    transition: 'border-color 0.15s, background 0.15s',
    animation: 'fadeUp 0.3s ease both',
  },
  chapDone: { position: 'absolute', top: 0, left: 0, right: 0, height: 2, borderRadius: '8px 8px 0 0' },
  chapNum: { fontFamily: 'var(--font-mono)', fontWeight: 600, fontSize: 10.5, letterSpacing: '0.08em', marginBottom: 4 },
  chapTitle: { fontFamily: 'var(--font-ui)', fontWeight: 500, fontSize: 12.5, color: 'var(--text-primary)', lineHeight: 1.35, marginBottom: 8 },
  chapTag: { display: 'inline-block', fontFamily: 'var(--font-mono)', fontSize: 9.5, padding: '1.5px 6px', borderRadius: 20, letterSpacing: '0.02em' },
}
