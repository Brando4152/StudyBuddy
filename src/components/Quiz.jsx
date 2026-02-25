import React, { useState, useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CHAPTERS } from '../data/chapters.js'
import { generateQuizQuestions } from '../lib/groq.js'
import { createQuizSession, saveQuizResults, getQuizHistory } from '../lib/supabase.js'

export default function Quiz() {
  const [searchParams] = useSearchParams()
  const [view, setView] = useState('setup') // setup | loading | active | review | history
  const [questions, setQuestions] = useState([])
  const [sessionId, setSessionId] = useState(null)
  const [error, setError] = useState('')
  const [history, setHistory] = useState([])

  useEffect(() => {
    getQuizHistory().then(setHistory)
  }, [])

  async function startQuiz(chapterNum, questionCount) {
    setView('loading')
    setError('')
    try {
      const ch = CHAPTERS.find(c => c.number === parseInt(chapterNum))
      const session = await createQuizSession(ch.number)
      setSessionId(session.id)
      const res = await fetch(`/chapters/ch${ch.number}.txt`)
      const rawText = res.ok ? await res.text() : ''
      const qs = await generateQuizQuestions(ch.title, rawText, questionCount)
      setQuestions(qs.map(q => ({ ...q, user_answer: null })))
      setView('active')
    } catch (e) {
      setError(e.message || 'Failed to generate questions.')
      setView('setup')
    }
  }

  async function finishQuiz(answeredQuestions) {
    const score = answeredQuestions.filter(q => q.user_answer === q.correct_answer).length
    await saveQuizResults(sessionId, score, answeredQuestions.length, answeredQuestions)
    setQuestions(answeredQuestions)
    setView('review')
    getQuizHistory().then(setHistory)
  }

  if (view === 'loading') return <LoadingView />
  if (view === 'active') return <ActiveQuiz questions={questions} onFinish={finishQuiz} />
  if (view === 'review') return <ReviewView questions={questions} onNew={() => setView('setup')} />

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Quiz</h1>
          <p style={styles.subtitle}>AI-generated exam practice questions</p>
        </div>
        <button onClick={() => setView(view === 'history' ? 'setup' : 'history')} style={styles.historyBtn}>
          {view === 'history' ? '← Back to Setup' : '📊 Quiz History'}
        </button>
      </div>

      {view === 'history' ? (
        <HistoryView history={history} />
      ) : (
        <SetupView onStart={startQuiz} error={error} defaultChapter={searchParams.get('chapter')} />
      )}
    </div>
  )
}

// ─── Setup View ────────────────────────────────────────────────────
function SetupView({ onStart, error, defaultChapter }) {
  const [chapterNum, setChapterNum] = useState(defaultChapter || '1')
  const [questionCount, setQuestionCount] = useState(10)

  const ch = CHAPTERS.find(c => c.number === parseInt(chapterNum))

  return (
    <div style={styles.setupGrid}>
      <div style={styles.setupForm}>
        <h2 style={styles.setupTitle}>Configure Your Quiz</h2>

        <div style={styles.formField}>
          <label style={styles.label}>Select Chapter</label>
          <select value={chapterNum} onChange={e => setChapterNum(e.target.value)} style={styles.select}>
            {CHAPTERS.map(c => (
              <option key={c.number} value={c.number}>Ch. {String(c.number).padStart(2, '0')} — {c.title}</option>
            ))}
          </select>
        </div>

        <div style={styles.formField}>
          <label style={styles.label}>Questions: <strong style={{ color: 'var(--accent)' }}>{questionCount}</strong></label>
          <input type="range" min={5} max={20} value={questionCount}
            onChange={e => setQuestionCount(Number(e.target.value))}
            style={styles.slider} />
          <div style={styles.sliderLabels}><span>5</span><span>20</span></div>
        </div>

        {error && <div style={styles.errorBox}>⚠️ {error}</div>}

        <button onClick={() => onStart(chapterNum, questionCount)} style={styles.startBtn}>
          🚀 Start Quiz
        </button>
      </div>

      {ch && (
        <div style={styles.chapterPreview}>
          <div style={styles.previewNum}>Chapter {ch.number}</div>
          <div style={styles.previewTitle}>{ch.title}</div>
          <div style={styles.previewMeta}>{questionCount} questions · Multiple choice · AI graded</div>
          <div style={styles.previewFeatures}>
            <div style={styles.featureRow}><span style={styles.featureDot} />Scenario-based questions</div>
            <div style={styles.featureRow}><span style={styles.featureDot} />Detailed explanations</div>
            <div style={styles.featureRow}><span style={styles.featureDot} />Instant scoring</div>
            <div style={styles.featureRow}><span style={styles.featureDot} />Full answer review</div>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Loading View ──────────────────────────────────────────────────
function LoadingView() {
  const [dots, setDots] = useState('.')
  useEffect(() => {
    const t = setInterval(() => setDots(d => d.length >= 3 ? '.' : d + '.'), 500)
    return () => clearInterval(t)
  }, [])
  return (
    <div style={styles.page}>
      <div style={styles.loadingCenter}>
        <div style={styles.loadingEcg}>
          <svg viewBox="0 0 300 60" style={{ width: 260, opacity: 0.6 }}>
            <polyline points="0,30 40,30 55,10 65,50 75,15 85,45 95,30 300,30"
              fill="none" stroke="#00e5a0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <div className="spinner" style={{ width: 36, height: 36 }} />
        <p style={styles.loadingTitle}>Generating Questions{dots}</p>
        <p style={styles.loadingDesc}>Groq AI is crafting exam-quality questions from your chapter</p>
      </div>
    </div>
  )
}

// ─── Active Quiz ────────────────────────────────────────────────────
function ActiveQuiz({ questions, onFinish }) {
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const [selected, setSelected] = useState(null)
  const [confirmed, setConfirmed] = useState(false)
  const [timeLeft, setTimeLeft] = useState(null)

  const q = questions[index]
  const progress = ((index) / questions.length) * 100

  function selectAnswer(opt) {
    if (confirmed) return
    setSelected(opt)
  }

  function confirm() {
    if (!selected) return
    setAnswers(prev => ({ ...prev, [index]: selected }))
    setConfirmed(true)
  }

  function next() {
    if (index + 1 >= questions.length) {
      const final = questions.map((q, i) => ({ ...q, user_answer: answers[i] || null }))
      onFinish(final)
    } else {
      setIndex(i => i + 1)
      setSelected(null)
      setConfirmed(false)
    }
  }

  const isCorrect = confirmed && selected === q.correct_answer

  return (
    <div style={styles.quizPage}>
      {/* Progress bar */}
      <div style={styles.quizTopBar}>
        <div style={styles.quizProgressTrack}>
          <div style={{ ...styles.quizProgressFill, width: `${progress}%` }} />
        </div>
        <span style={styles.quizCounter}>{index + 1} / {questions.length}</span>
      </div>

      <div style={styles.questionCard}>
        <div style={styles.questionNum}>Question {index + 1}</div>
        <p style={styles.questionText}>{q.question}</p>

        <div style={styles.optionsGrid}>
          {q.options.map((opt, i) => {
            let optStyle = styles.option
            if (confirmed) {
              if (opt === q.correct_answer) optStyle = { ...styles.option, ...styles.optCorrect }
              else if (opt === selected) optStyle = { ...styles.option, ...styles.optWrong }
            } else if (opt === selected) {
              optStyle = { ...styles.option, ...styles.optSelected }
            }
            return (
              <button key={i} onClick={() => selectAnswer(opt)} style={optStyle}>
                <span style={styles.optLetter}>{['A','B','C','D'][i]}</span>
                <span style={styles.optText}>{opt.slice(3)}</span>
                {confirmed && opt === q.correct_answer && <span style={styles.optCheck}>✓</span>}
                {confirmed && opt === selected && opt !== q.correct_answer && <span style={styles.optX}>✗</span>}
              </button>
            )
          })}
        </div>

        {confirmed && q.explanation && (
          <div style={{ ...styles.explanation, ...(isCorrect ? styles.explanationCorrect : styles.explanationWrong) }}>
            <div style={styles.explanationTitle}>{isCorrect ? '✅ Correct!' : '❌ Incorrect'}</div>
            <p style={styles.explanationText}>{q.explanation}</p>
          </div>
        )}

        <div style={styles.quizActions}>
          {!confirmed ? (
            <button onClick={confirm} disabled={!selected} style={{ ...styles.confirmBtn, opacity: selected ? 1 : 0.4 }}>
              Submit Answer
            </button>
          ) : (
            <button onClick={next} style={styles.nextBtn}>
              {index + 1 >= questions.length ? 'View Results →' : 'Next Question →'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Review View ───────────────────────────────────────────────────
function ReviewView({ questions, onNew }) {
  const score = questions.filter(q => q.user_answer === q.correct_answer).length
  const pct = Math.round((score / questions.length) * 100)
  const grade = pct >= 90 ? { label: 'Excellent!', color: 'var(--accent)', emoji: '🏆' }
    : pct >= 75 ? { label: 'Good Job!', color: 'var(--cyan)', emoji: '⭐' }
    : pct >= 60 ? { label: 'Passing', color: 'var(--amber)', emoji: '📚' }
    : { label: 'Keep Studying', color: 'var(--red)', emoji: '💪' }

  const [showAll, setShowAll] = useState(false)
  const display = showAll ? questions : questions.filter(q => q.user_answer !== q.correct_answer)

  return (
    <div style={styles.page}>
      {/* Score */}
      <div style={styles.scoreCard}>
        <div style={styles.scoreEmoji}>{grade.emoji}</div>
        <div style={{ ...styles.scoreNum, color: grade.color }}>{pct}%</div>
        <div style={styles.scoreGrade}>{grade.label}</div>
        <div style={styles.scoreBreak}>{score} correct out of {questions.length} questions</div>

        <div style={styles.scoreBars}>
          <div style={{ flex: score, background: 'var(--accent)', height: 8, borderRadius: 4 }} />
          <div style={{ flex: questions.length - score, background: 'var(--red)', height: 8, borderRadius: 4 }} />
        </div>

        <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
          <button onClick={onNew} style={styles.startBtn}>Take Another Quiz</button>
        </div>
      </div>

      {/* Question Review */}
      <div style={styles.reviewHeader}>
        <h2 style={styles.reviewTitle}>Answer Review</h2>
        <div style={styles.reviewToggle}>
          <button onClick={() => setShowAll(false)} style={{ ...styles.toggleBtn, ...(showAll ? {} : styles.toggleActive) }}>
            Wrong Only ({questions.length - score})
          </button>
          <button onClick={() => setShowAll(true)} style={{ ...styles.toggleBtn, ...(showAll ? styles.toggleActive : {}) }}>
            All Questions
          </button>
        </div>
      </div>

      {display.map((q, i) => {
        const correct = q.user_answer === q.correct_answer
        return (
          <div key={i} style={{ ...styles.reviewCard, borderLeft: `3px solid ${correct ? 'var(--accent)' : 'var(--red)'}` }}>
            <div style={styles.reviewQNum}>Q{questions.indexOf(q) + 1}</div>
            <p style={styles.reviewQuestion}>{q.question}</p>
            <div style={styles.reviewAnswers}>
              <div style={{ ...styles.reviewAns, color: 'var(--accent)' }}>✓ {q.correct_answer}</div>
              {!correct && q.user_answer && (
                <div style={{ ...styles.reviewAns, color: 'var(--red)', textDecoration: 'line-through', opacity: 0.7 }}>✗ {q.user_answer}</div>
              )}
              {!q.user_answer && <div style={{ ...styles.reviewAns, color: 'var(--text-muted)' }}>— Skipped</div>}
            </div>
            {q.explanation && <p style={styles.reviewExplain}>{q.explanation}</p>}
          </div>
        )
      })}
    </div>
  )
}

// ─── History View ──────────────────────────────────────────────────
function HistoryView({ history }) {
  if (!history.length) return (
    <div style={styles.emptyState}>
      <div style={styles.emptyIcon}>📊</div>
      <div style={styles.emptyTitle}>No quiz history yet</div>
      <div style={styles.emptyDesc}>Complete a quiz to see your results here</div>
    </div>
  )
  return (
    <div>
      <div style={styles.historyGrid}>
        {history.map((session, i) => {
          const color = session.percentage >= 80 ? 'var(--accent)' : session.percentage >= 60 ? 'var(--amber)' : 'var(--red)'
          return (
            <div key={session.id} style={{ ...styles.histCard, animationDelay: `${i * 40}ms` }}>
              <div style={{ ...styles.histScore, color }}>{session.percentage}%</div>
              <div style={styles.histChapter}>
                {CHAPTERS.find(c => c.number === session.chapter_number)?.title || `Chapter ${session.chapter_number}`}
              </div>
              <div style={styles.histMeta}>{session.score}/{session.total} correct · {new Date(session.created_at).toLocaleDateString()}</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

const styles = {
  page: { padding: '28px 32px', width: '100%', boxSizing: 'border-box', animation: 'fadeUp 0.4s ease both' },
  header: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 28 },
  title: { fontFamily: 'var(--font-ui)', fontWeight: 800, fontSize: 32, color: 'var(--text-primary)', letterSpacing: '-0.5px' },
  subtitle: { color: 'var(--text-secondary)', fontSize: 14, marginTop: 4 },
  historyBtn: { padding: '9px 18px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-secondary)', fontSize: 13, fontFamily: 'var(--font-ui)', fontWeight: 600, cursor: 'pointer', transition: 'all 0.15s' },
  setupGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 },
  setupForm: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 32 },
  setupTitle: { fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: 18, color: 'var(--text-primary)', marginBottom: 24 },
  formField: { marginBottom: 24 },
  label: { display: 'block', fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: 14, color: 'var(--text-secondary)', marginBottom: 10 },
  select: { width: '100%', background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 14px', color: 'var(--text-primary)', fontSize: 14, fontFamily: 'var(--font-ui)' },
  slider: { width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' },
  sliderLabels: { display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginTop: 4 },
  errorBox: { background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 8, padding: '10px 14px', color: '#fca5a5', fontSize: 13, marginBottom: 16 },
  startBtn: { width: '100%', padding: '12px', background: 'var(--accent)', border: 'none', borderRadius: 10, color: '#051a0f', fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: 15, cursor: 'pointer', transition: 'opacity 0.15s' },
  chapterPreview: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 32 },
  previewNum: { fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)', letterSpacing: '1px', marginBottom: 8 },
  previewTitle: { fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: 20, color: 'var(--text-primary)', marginBottom: 8 },
  previewMeta: { fontSize: 13, color: 'var(--cyan)', fontFamily: 'var(--font-mono)', marginBottom: 24 },
  previewFeatures: { display: 'flex', flexDirection: 'column', gap: 10 },
  featureRow: { display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, color: 'var(--text-secondary)' },
  featureDot: { width: 6, height: 6, background: 'var(--accent)', borderRadius: '50%', flexShrink: 0 },
  loadingCenter: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: 20 },
  loadingEcg: { opacity: 0.5 },
  loadingTitle: { fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: 20, color: 'var(--text-primary)' },
  loadingDesc: { color: 'var(--text-secondary)', fontSize: 14, textAlign: 'center' },
  quizPage: { padding: '28px 32px', width: '100%', boxSizing: 'border-box', animation: 'fadeUp 0.4s ease both' },
  quizTopBar: { display: 'flex', alignItems: 'center', gap: 16, marginBottom: 32 },
  quizProgressTrack: { flex: 1, height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' },
  quizProgressFill: { height: '100%', background: 'var(--accent)', borderRadius: 3, transition: 'width 0.4s ease' },
  quizCounter: { fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-muted)', flexShrink: 0 },
  questionCard: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-xl)', padding: '36px' },
  questionNum: { fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)', letterSpacing: '1px', marginBottom: 12 },
  questionText: { fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: 18, color: 'var(--text-primary)', lineHeight: 1.5, marginBottom: 28 },
  optionsGrid: { display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 24 },
  option: { display: 'flex', alignItems: 'center', gap: 14, width: '100%', padding: '14px 18px', background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 10, cursor: 'pointer', transition: 'all 0.15s', textAlign: 'left', fontFamily: 'var(--font-ui)' },
  optSelected: { background: 'var(--cyan-glow)', borderColor: 'var(--cyan)' },
  optCorrect: { background: 'var(--accent-glow)', borderColor: 'var(--accent)', cursor: 'default' },
  optWrong: { background: 'var(--red-glow)', borderColor: 'var(--red)', cursor: 'default' },
  optLetter: { width: 28, height: 28, borderRadius: '50%', background: 'var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-muted)', flexShrink: 0 },
  optText: { fontSize: 14, color: 'var(--text-primary)', flex: 1 },
  optCheck: { color: 'var(--accent)', fontWeight: 700, fontSize: 16 },
  optX: { color: 'var(--red)', fontWeight: 700, fontSize: 16 },
  explanation: { padding: '16px 20px', borderRadius: 10, marginBottom: 24 },
  explanationCorrect: { background: 'var(--accent-glow)', border: '1px solid rgba(0,229,160,0.2)' },
  explanationWrong: { background: 'var(--red-glow)', border: '1px solid rgba(239,68,68,0.2)' },
  explanationTitle: { fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: 14, marginBottom: 6, color: 'var(--text-primary)' },
  explanationText: { fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 },
  quizActions: { display: 'flex', justifyContent: 'flex-end' },
  confirmBtn: { padding: '12px 28px', background: 'var(--accent)', border: 'none', borderRadius: 10, color: '#051a0f', fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: 14, cursor: 'pointer', transition: 'opacity 0.15s' },
  nextBtn: { padding: '12px 28px', background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 10, color: 'var(--text-primary)', fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: 14, cursor: 'pointer', transition: 'all 0.15s' },
  scoreCard: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-xl)', padding: '40px', textAlign: 'center', marginBottom: 32 },
  scoreEmoji: { fontSize: 52, marginBottom: 12 },
  scoreNum: { fontFamily: 'var(--font-ui)', fontWeight: 800, fontSize: 60, letterSpacing: '-2px', lineHeight: 1 },
  scoreGrade: { fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: 22, color: 'var(--text-primary)', marginTop: 8 },
  scoreBreak: { color: 'var(--text-muted)', fontSize: 14, marginTop: 6, marginBottom: 20 },
  scoreBars: { display: 'flex', gap: 3, height: 8, borderRadius: 4, overflow: 'hidden' },
  reviewHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  reviewTitle: { fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: 18, color: 'var(--text-primary)' },
  reviewToggle: { display: 'flex', gap: 4, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, padding: 4 },
  toggleBtn: { padding: '6px 14px', borderRadius: 6, background: 'none', border: 'none', fontSize: 12, fontFamily: 'var(--font-ui)', fontWeight: 600, color: 'var(--text-muted)', cursor: 'pointer', transition: 'all 0.15s' },
  toggleActive: { background: 'var(--bg-elevated)', color: 'var(--text-primary)' },
  reviewCard: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '20px 24px', marginBottom: 12 },
  reviewQNum: { fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)', letterSpacing: '1px', marginBottom: 8 },
  reviewQuestion: { fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: 15, color: 'var(--text-primary)', lineHeight: 1.4, marginBottom: 12 },
  reviewAnswers: { display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 10 },
  reviewAns: { fontSize: 13, fontFamily: 'var(--font-ui)' },
  reviewExplain: { fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6, fontStyle: 'italic', borderTop: '1px solid var(--border-subtle)', paddingTop: 10, marginTop: 4 },
  historyGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12 },
  histCard: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '20px', animation: 'fadeUp 0.3s ease both' },
  histScore: { fontFamily: 'var(--font-ui)', fontWeight: 800, fontSize: 32, marginBottom: 6 },
  histChapter: { fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: 13, color: 'var(--text-primary)', marginBottom: 6, lineHeight: 1.3 },
  histMeta: { fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)' },
  emptyState: { textAlign: 'center', padding: '80px 40px', background: 'var(--bg-card)', border: '1px dashed var(--border)', borderRadius: 'var(--radius-lg)' },
  emptyIcon: { fontSize: 56, marginBottom: 16 },
  emptyTitle: { fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: 22, color: 'var(--text-primary)', marginBottom: 8 },
  emptyDesc: { color: 'var(--text-secondary)', fontSize: 14 },
}
