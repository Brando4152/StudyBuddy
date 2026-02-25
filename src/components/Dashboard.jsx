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
  'Preparatory':'#00e5a0','Patient Assessment':'#22d3ee','Airway':'#a78bfa',
  'Pharmacology':'#f59e0b','Medical':'#ef4444','Trauma':'#fb923c',
  'Special Populations':'#34d399','Operations':'#60a5fa'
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
    { label: 'Chapters Studied', value: completedChapters, total: 41, icon: '📖', color: 'var(--accent)' },
    { label: 'Flashcard Sets', value: flashcardSets.length, icon: '🃏', color: 'var(--cyan)' },
    { label: 'Quizzes Taken', value: quizHistory.length, icon: '✅', color: '#a78bfa' },
    { label: 'Avg Quiz Score', value: avgScore ? `${avgScore}%` : '—', icon: '🎯', color: 'var(--amber)' },
  ]

  return (
    <div style={S.page}>
      {/* Header */}
      <div style={S.header}>
        <div>
          <h1 style={S.title}>Dashboard</h1>
          <p style={S.subtitle}>Your EMT exam preparation command center</p>
        </div>
        <div style={S.badge}>
          <span style={S.pulseDot} />
          41 Chapters · AI Ready
        </div>
      </div>

      {/* Overall progress bar */}
      <div style={S.overallBar}>
        <div style={S.overallBarInner}>
          <span style={S.overallLabel}>Overall Progress</span>
          <span style={S.overallPct}>{overallPct}%</span>
        </div>
        <div style={S.barTrack}>
          <div style={{ ...S.barFill, width: `${overallPct}%` }} />
        </div>
      </div>

      {/* Stats */}
      <div className="stats-4" style={S.statsGrid}>
        {stats.map((s, i) => (
          <div key={s.label} style={{ ...S.statCard, animationDelay: `${i * 80}ms` }}>
            <div style={S.statIcon}>{s.icon}</div>
            <div style={{ ...S.statValue, color: s.color }}>
              {loading ? <span className="skeleton" style={{ width: 60, height: 32, display: 'block', borderRadius: 4 }} /> : s.value}
            </div>
            <div style={S.statLabel}>{s.label}</div>
            {s.total && (
              <div style={S.miniBar}>
                <div style={{ ...S.miniFill, width: `${(s.value / s.total) * 100}%`, background: s.color }} />
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <h2 style={S.sectionTitle}>Quick Start</h2>
      <div className="quick-3" style={S.quickGrid}>
        {[
          { to: '/chapters', icon: '📖', title: 'Study a Chapter', desc: 'Browse all 41 chapters with full textbook content, AI summaries & chat', color: 'var(--accent)', glow: 'var(--accent-glow)' },
          { to: '/flashcards', icon: '🃏', title: 'Generate Flashcards', desc: 'AI creates targeted flashcard sets from any chapter in seconds', color: 'var(--cyan)', glow: 'var(--cyan-glow)' },
          { to: '/quiz', icon: '📝', title: 'Take a Quiz', desc: 'Test yourself with AI-generated scenario-based exam questions', color: '#a78bfa', glow: 'rgba(167,139,250,0.1)' },
        ].map(card => (
          <Link key={card.to} to={card.to} style={S.quickCard}>
            <div style={{ ...S.quickIcon, background: card.glow, color: card.color }}>{card.icon}</div>
            <div style={S.quickTitle}>{card.title}</div>
            <div style={S.quickDesc}>{card.desc}</div>
            <div style={{ ...S.quickArrow, color: card.color }}>→</div>
          </Link>
        ))}
      </div>

      {/* Chapter Grid */}
      <div style={S.sectionRow}>
        <h2 style={S.sectionTitle}>All 41 Chapters</h2>
        <span style={S.sectionSub}>{completedChapters} / 41 completed</span>
      </div>
      <div className="chapter-grid" style={S.chapGrid}>
        {CHAPTERS.map(ch => {
          const prog = progressMap[ch.number]
          const done = prog?.completed
          const cat = CATEGORIES[ch.number]
          const color = CAT_COLORS[cat] || 'var(--accent)'
          return (
            <Link key={ch.number} to={`/chapters/${ch.number}`} style={{ ...S.chapCard, borderTop: `2px solid ${done ? color : 'transparent'}` }}>
              <div style={{ ...S.chapNum, color }}>{String(ch.number).padStart(2,'0')}</div>
              <div style={S.chapTitle}>{ch.title}</div>
              <div style={{ ...S.chapCat, color, background: `${color}18` }}>{cat}</div>
              {done && <div style={S.checkmark}>✓</div>}
            </Link>
          )
        })}
      </div>
    </div>
  )
}

const S = {
  page: { padding: '28px 32px', width: '100%', boxSizing: 'border-box' },
  header: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 },
  title: { fontFamily: 'var(--font-ui)', fontWeight: 800, fontSize: 30, color: 'var(--text-primary)', letterSpacing: '-0.5px', margin: 0 },
  subtitle: { color: 'var(--text-secondary)', fontSize: 13, marginTop: 4 },
  badge: { display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 20, fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)', whiteSpace: 'nowrap' },
  pulseDot: { width: 7, height: 7, background: 'var(--accent)', borderRadius: '50%', display: 'inline-block', boxShadow: '0 0 8px var(--accent)', animation: 'glowPulse 2s infinite' },
  overallBar: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, padding: '14px 20px', marginBottom: 20 },
  overallBarInner: { display: 'flex', justifyContent: 'space-between', marginBottom: 8 },
  overallLabel: { fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', letterSpacing: '0.5px' },
  overallPct: { fontSize: 12, color: 'var(--accent)', fontFamily: 'var(--font-mono)', fontWeight: 700 },
  barTrack: { height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' },
  barFill: { height: '100%', background: 'linear-gradient(90deg, var(--accent), var(--cyan))', borderRadius: 3, transition: 'width 1s ease', boxShadow: '0 0 12px rgba(0,229,160,0.3)' },
  statsGrid: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 28 },
  statCard: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '18px 20px', animation: 'fadeUp 0.4s ease both' },
  statIcon: { fontSize: 22, marginBottom: 8 },
  statValue: { fontFamily: 'var(--font-ui)', fontWeight: 800, fontSize: 30, lineHeight: 1, marginBottom: 5 },
  statLabel: { fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-ui)' },
  miniBar: { height: 3, background: 'var(--border)', borderRadius: 2, marginTop: 10, overflow: 'hidden' },
  miniFill: { height: '100%', borderRadius: 2, transition: 'width 0.8s ease' },
  sectionRow: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  sectionTitle: { fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: 17, color: 'var(--text-primary)', margin: '0 0 14px' },
  sectionSub: { fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' },
  quickGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, marginBottom: 28 },
  quickCard: { display: 'block', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '22px', textDecoration: 'none', position: 'relative', transition: 'border-color 0.2s, transform 0.2s' },
  quickIcon: { width: 42, height: 42, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, marginBottom: 12 },
  quickTitle: { fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: 15, color: 'var(--text-primary)', marginBottom: 5 },
  quickDesc: { fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 },
  quickArrow: { position: 'absolute', top: 22, right: 22, fontSize: 16, opacity: 0.7 },
  chapGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 10, paddingBottom: 32 },
  chapCard: { display: 'block', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '14px 16px', textDecoration: 'none', transition: 'background 0.15s, transform 0.15s', position: 'relative' },
  chapNum: { fontFamily: 'var(--font-mono)', fontWeight: 600, fontSize: 11, letterSpacing: '1px', marginBottom: 5 },
  chapTitle: { fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: 13, color: 'var(--text-primary)', lineHeight: 1.3, marginBottom: 8 },
  chapCat: { display: 'inline-block', fontSize: 10, fontFamily: 'var(--font-mono)', padding: '2px 7px', borderRadius: 20 },
  checkmark: { position: 'absolute', top: 10, right: 12, color: 'var(--accent)', fontWeight: 700, fontSize: 13 },
}
