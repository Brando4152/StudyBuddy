import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CHAPTERS } from '../data/chapters.js'
import { getProgress, getQuizHistory, getFlashcardSets } from '../lib/supabase.js'

const CATEGORIES = {
  'Preparatory': [1,2,3,4,5,6,7,8,9],
  'Patient Assessment': [10],
  'Airway & Pharmacology': [11,12],
  'Medical Emergencies': [13,14,15,16,17,18,19,20,21,22,23,24,33],
  'Trauma': [25,26,27,28,29,30,31,32],
  'Special Populations': [34,35,36,37],
  'Operations': [38,39,40,41],
}

export default function Progress() {
  const [progress, setProgress] = useState([])
  const [quizHistory, setQuizHistory] = useState([])
  const [flashcardSets, setFlashcardSets] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([getProgress(), getQuizHistory(), getFlashcardSets()]).then(([p, q, f]) => {
      setProgress(p)
      setQuizHistory(q)
      setFlashcardSets(f)
      setLoading(false)
    })
  }, [])

  const progressMap = Object.fromEntries(progress.map(p => [p.chapter_number, p]))
  const completedCount = progress.filter(p => p.completed).length
  const studiedCount = progress.filter(p => p.study_count > 0).length
  const avgScore = quizHistory.length ? Math.round(quizHistory.reduce((a, q) => a + q.percentage, 0) / quizHistory.length) : 0
  const overallPct = Math.round((completedCount / 41) * 100)

  // Score trend
  const recentQuizzes = quizHistory.slice(0, 7).reverse()

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Progress</h1>
          <p style={styles.subtitle}>Your EMT study journey at a glance</p>
        </div>
      </div>

      {/* Overall Progress */}
      <div style={styles.overallCard}>
        <div style={styles.overallLeft}>
          <div style={styles.overallLabel}>Overall Completion</div>
          <div style={styles.overallNum}>{overallPct}%</div>
          <div style={styles.overallSub}>{completedCount} of 41 chapters marked complete</div>
          <div style={styles.overallBar}>
            <div style={{ ...styles.overallFill, width: `${overallPct}%` }} />
          </div>
        </div>
        <div style={styles.overallRight}>
          <div style={styles.overallStat}>
            <span style={{ color: 'var(--accent)', fontFamily: 'var(--font-ui)', fontWeight: 800, fontSize: 28 }}>{studiedCount}</span>
            <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Chapters Opened</span>
          </div>
          <div style={styles.overallStat}>
            <span style={{ color: 'var(--cyan)', fontFamily: 'var(--font-ui)', fontWeight: 800, fontSize: 28 }}>{quizHistory.length}</span>
            <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Quizzes Taken</span>
          </div>
          <div style={styles.overallStat}>
            <span style={{ color: '#a78bfa', fontFamily: 'var(--font-ui)', fontWeight: 800, fontSize: 28 }}>{flashcardSets.length}</span>
            <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Flashcard Sets</span>
          </div>
          <div style={styles.overallStat}>
            <span style={{ color: 'var(--amber)', fontFamily: 'var(--font-ui)', fontWeight: 800, fontSize: 28 }}>{avgScore ? `${avgScore}%` : '—'}</span>
            <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Avg Quiz Score</span>
          </div>
        </div>
      </div>

      {/* Quiz Score Trend */}
      {recentQuizzes.length > 0 && (
        <div style={styles.trendCard}>
          <h2 style={styles.sectionTitle}>Recent Quiz Scores</h2>
          <div style={styles.trendChart}>
            {recentQuizzes.map((q, i) => {
              const color = q.percentage >= 80 ? 'var(--accent)' : q.percentage >= 60 ? 'var(--amber)' : 'var(--red)'
              return (
                <div key={q.id} style={styles.trendBar}>
                  <div style={styles.trendBarOuter}>
                    <div style={{ ...styles.trendBarInner, height: `${q.percentage}%`, background: color }} />
                  </div>
                  <div style={{ ...styles.trendPct, color }}>{q.percentage}%</div>
                  <div style={styles.trendLabel}>
                    {CHAPTERS.find(c => c.number === q.chapter_number)?.title?.split(' ').slice(0, 2).join(' ') || `Ch.${q.chapter_number}`}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* By Category */}
      <h2 style={{ ...styles.sectionTitle, marginBottom: 16 }}>Chapter Progress by Category</h2>
      {Object.entries(CATEGORIES).map(([cat, nums]) => {
        const catCompleted = nums.filter(n => progressMap[n]?.completed).length
        const catPct = Math.round((catCompleted / nums.length) * 100)
        return (
          <div key={cat} style={styles.categorySection}>
            <div style={styles.catHeader}>
              <span style={styles.catName}>{cat}</span>
              <span style={styles.catPct}>{catCompleted}/{nums.length} completed</span>
            </div>
            <div style={styles.catBar}>
              <div style={{ ...styles.catBarFill, width: `${catPct}%` }} />
            </div>
            <div style={styles.catChapters}>
              {nums.map(n => {
                const ch = CHAPTERS.find(c => c.number === n)
                const done = progressMap[n]?.completed
                const studied = progressMap[n]?.study_count > 0
                return (
                  <Link key={n} to={`/chapters/${n}`} style={{ ...styles.catChip, ...(done ? styles.catChipDone : studied ? styles.catChipStudied : {}) }}>
                    {done && <span style={{ color: 'var(--accent)', marginRight: 4 }}>✓</span>}
                    Ch.{n} {ch?.title}
                  </Link>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}

const styles = {
  page: { padding: '28px 32px', width: '100%', boxSizing: 'border-box', animation: 'fadeUp 0.4s ease both' },
  header: { marginBottom: 28 },
  title: { fontFamily: 'var(--font-ui)', fontWeight: 800, fontSize: 32, color: 'var(--text-primary)', letterSpacing: '-0.5px' },
  subtitle: { color: 'var(--text-secondary)', fontSize: 14, marginTop: 4 },
  overallCard: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-xl)', padding: '32px 36px', marginBottom: 24, display: 'flex', gap: 48 },
  overallLeft: { flex: 1 },
  overallLabel: { fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: '1.5px', color: 'var(--text-muted)', marginBottom: 8 },
  overallNum: { fontFamily: 'var(--font-ui)', fontWeight: 800, fontSize: 56, color: 'var(--accent)', lineHeight: 1, marginBottom: 8 },
  overallSub: { fontSize: 14, color: 'var(--text-secondary)', marginBottom: 20 },
  overallBar: { height: 8, background: 'var(--border)', borderRadius: 4, overflow: 'hidden' },
  overallFill: { height: '100%', background: 'linear-gradient(90deg, var(--accent), var(--cyan))', borderRadius: 4, transition: 'width 1s ease', boxShadow: '0 0 12px var(--accent-glow)' },
  overallRight: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 },
  overallStat: { display: 'flex', flexDirection: 'column', gap: 4, background: 'var(--bg-elevated)', borderRadius: 10, padding: '16px 20px' },
  trendCard: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '28px 32px', marginBottom: 28 },
  sectionTitle: { fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: 18, color: 'var(--text-primary)', marginBottom: 20 },
  trendChart: { display: 'flex', gap: 12, alignItems: 'flex-end', height: 120 },
  trendBar: { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 },
  trendBarOuter: { width: '100%', height: 80, background: 'var(--bg-elevated)', borderRadius: 6, display: 'flex', alignItems: 'flex-end', overflow: 'hidden' },
  trendBarInner: { width: '100%', borderRadius: 6, transition: 'height 0.8s ease' },
  trendPct: { fontSize: 12, fontFamily: 'var(--font-mono)', fontWeight: 600 },
  trendLabel: { fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-ui)', textAlign: 'center', lineHeight: 1.2 },
  categorySection: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '20px 24px', marginBottom: 12 },
  catHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  catName: { fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: 15, color: 'var(--text-primary)' },
  catPct: { fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-muted)' },
  catBar: { height: 4, background: 'var(--border)', borderRadius: 2, overflow: 'hidden', marginBottom: 14 },
  catBarFill: { height: '100%', background: 'var(--accent)', borderRadius: 2, transition: 'width 0.8s ease' },
  catChapters: { display: 'flex', flexWrap: 'wrap', gap: 8 },
  catChip: { fontSize: 11, fontFamily: 'var(--font-ui)', padding: '5px 10px', borderRadius: 6, background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-muted)', textDecoration: 'none', transition: 'all 0.15s', whiteSpace: 'nowrap' },
  catChipStudied: { borderColor: 'rgba(34,211,238,0.3)', color: 'var(--cyan)' },
  catChipDone: { background: 'var(--accent-glow)', borderColor: 'rgba(0,229,160,0.3)', color: 'var(--accent)' },
}
