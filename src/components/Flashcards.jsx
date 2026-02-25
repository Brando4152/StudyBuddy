import React, { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CHAPTERS } from '../data/chapters.js'
import { generateFlashcards } from '../lib/groq.js'
import { createFlashcardSet, getFlashcardSets, getFlashcards, updateFlashcardDifficulty, deleteFlashcardSet } from '../lib/supabase.js'

export default function Flashcards() {
  const [searchParams] = useSearchParams()
  const [view, setView] = useState('library') // library | generate | study
  const [sets, setSets] = useState([])
  const [setsLoading, setSetsLoading] = useState(true)
  const [activeSet, setActiveSet] = useState(null)
  const [cards, setCards] = useState([])

  useEffect(() => {
    loadSets()
    const chParam = searchParams.get('chapter')
    if (chParam) setView('generate')
  }, [])

  async function loadSets() {
    setSetsLoading(true)
    const data = await getFlashcardSets()
    setSets(data)
    setSetsLoading(false)
  }

  async function startStudying(set) {
    setActiveSet(set)
    const cardData = await getFlashcards(set.id)
    setCards(cardData)
    setView('study')
  }

  async function handleDelete(setId, e) {
    e.stopPropagation()
    if (!confirm('Delete this flashcard set?')) return
    await deleteFlashcardSet(setId)
    loadSets()
  }

  if (view === 'generate') return <GenerateView onGenerated={() => { loadSets(); setView('library') }} defaultChapter={searchParams.get('chapter')} />
  if (view === 'study') return <StudyMode set={activeSet} cards={cards} onDone={() => { setView('library'); loadSets() }} />

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Flashcards</h1>
          <p style={styles.subtitle}>AI-generated study sets from your textbook</p>
        </div>
        <button onClick={() => setView('generate')} style={styles.generateBtn}>
          ✨ Generate New Set
        </button>
      </div>

      {/* Stats */}
      <div style={styles.statsRow}>
        <div style={styles.statChip}>
          <span style={styles.statNum}>{sets.length}</span>
          <span style={styles.statLbl}>Sets Created</span>
        </div>
        <div style={styles.statChip}>
          <span style={styles.statNum}>{sets.reduce((a, s) => a + (s.flashcards?.[0]?.count || 0), 0)}</span>
          <span style={styles.statLbl}>Total Cards</span>
        </div>
      </div>

      {/* Sets */}
      {setsLoading ? (
        <div style={styles.loadingBox}><div className="spinner" style={{ width: 28, height: 28 }} /></div>
      ) : sets.length === 0 ? (
        <div style={styles.emptyState}>
          <div style={styles.emptyIcon}>🃏</div>
          <div style={styles.emptyTitle}>No flashcard sets yet</div>
          <div style={styles.emptyDesc}>Generate your first set from any chapter</div>
          <button onClick={() => setView('generate')} style={styles.emptyBtn}>Create First Set</button>
        </div>
      ) : (
        <div style={styles.setsGrid}>
          {sets.map((set, i) => (
            <div key={set.id} style={{ ...styles.setCard, animationDelay: `${i * 50}ms` }}>
              <div style={styles.setHeader}>
                <span style={styles.setCh}>Ch. {String(set.chapter_number).padStart(2, '0')}</span>
                <button onClick={e => handleDelete(set.id, e)} style={styles.deleteBtn}>✕</button>
              </div>
              <div style={styles.setTitle}>{set.title}</div>
              <div style={styles.setMeta}>{set.flashcards?.[0]?.count || '?'} cards · {new Date(set.created_at).toLocaleDateString()}</div>
              <button onClick={() => startStudying(set)} style={styles.studyBtn}>Study Now →</button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Generate View ─────────────────────────────────────────────────
function GenerateView({ onGenerated, defaultChapter }) {
  const [chapterNum, setChapterNum] = useState(defaultChapter || '1')
  const [cardCount, setCardCount] = useState(15)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function generate() {
    setLoading(true)
    setError('')
    try {
      const ch = CHAPTERS.find(c => c.number === parseInt(chapterNum))
      const res = await fetch(`/chapters/ch${ch.number}.txt`)
      const rawText = res.ok ? await res.text() : ''
      if (!ch) throw new Error('Chapter not found')
      const cards = await generateFlashcards(ch.title, rawText, cardCount)
      await createFlashcardSet(ch.number, `Ch. ${ch.number}: ${ch.title}`, cards)
      onGenerated()
    } catch (e) {
      setError(e.message || 'Generation failed. Check Groq API.')
      setLoading(false)
    }
  }

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Generate Flashcards</h1>
          <p style={styles.subtitle}>AI creates targeted cards from chapter content</p>
        </div>
      </div>

      <div style={styles.generateForm}>
        <div style={styles.formField}>
          <label style={styles.label}>Select Chapter</label>
          <select value={chapterNum} onChange={e => setChapterNum(e.target.value)} style={styles.select}>
            {CHAPTERS.map(ch => (
              <option key={ch.number} value={ch.number}>
                Ch. {String(ch.number).padStart(2, '0')} — {ch.title}
              </option>
            ))}
          </select>
        </div>

        <div style={styles.formField}>
          <label style={styles.label}>Number of Cards: <strong style={{ color: 'var(--accent)' }}>{cardCount}</strong></label>
          <input type="range" min={5} max={30} value={cardCount}
            onChange={e => setCardCount(Number(e.target.value))}
            style={styles.slider} />
          <div style={styles.sliderLabels}><span>5</span><span>30</span></div>
        </div>

        {error && <div style={styles.errorBox}>{error}</div>}

        <div style={{ display: 'flex', gap: 12 }}>
          <button onClick={generate} disabled={loading} style={styles.generateBtn}>
            {loading ? <><span className="spinner" style={{ width: 16, height: 16, display: 'inline-block', verticalAlign: 'middle', marginRight: 8 }} />Generating...</> : '✨ Generate with AI'}
          </button>
          <button onClick={onGenerated} style={styles.cancelBtn}>Cancel</button>
        </div>

        {loading && (
          <div style={styles.progressBox}>
            <div style={styles.progressText}>🤖 Groq AI is analyzing the chapter and crafting {cardCount} flashcards...</div>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Study Mode ─────────────────────────────────────────────────────
function StudyMode({ set, cards, onDone }) {
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [results, setResults] = useState({}) // id -> difficulty
  const [finished, setFinished] = useState(false)

  const card = cards[index]
  const progress = ((index) / cards.length) * 100

  async function rate(difficulty) {
    await updateFlashcardDifficulty(card.id, difficulty)
    setResults(prev => ({ ...prev, [card.id]: difficulty }))
    if (index + 1 >= cards.length) {
      setFinished(true)
    } else {
      setIndex(i => i + 1)
      setFlipped(false)
    }
  }

  if (finished) {
    const easy = Object.values(results).filter(v => v === 1).length
    const medium = Object.values(results).filter(v => v === 2).length
    const hard = Object.values(results).filter(v => v === 3).length
    return (
      <div style={styles.page}>
        <div style={styles.finishBox}>
          <div style={styles.finishIcon}>🎉</div>
          <h2 style={styles.finishTitle}>Session Complete!</h2>
          <p style={styles.finishSub}>{set.title}</p>
          <div style={styles.finishStats}>
            <div style={{ ...styles.finishStat, color: 'var(--accent)' }}>
              <span style={styles.finishNum}>{easy}</span><span>Easy</span>
            </div>
            <div style={{ ...styles.finishStat, color: 'var(--amber)' }}>
              <span style={styles.finishNum}>{medium}</span><span>Medium</span>
            </div>
            <div style={{ ...styles.finishStat, color: 'var(--red)' }}>
              <span style={styles.finishNum}>{hard}</span><span>Hard</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
            <button onClick={() => { setIndex(0); setFlipped(false); setResults({}); setFinished(false) }} style={styles.generateBtn}>
              🔁 Study Again
            </button>
            <button onClick={onDone} style={styles.cancelBtn}>Back to Library</button>
          </div>
        </div>
      </div>
    )
  }

  if (!card) return null

  return (
    <div style={styles.page}>
      <div style={styles.studyHeader}>
        <button onClick={onDone} style={styles.backBtn}>← Back</button>
        <div style={styles.studyProgress}>
          <div style={styles.progressBarTrack}>
            <div style={{ ...styles.progressBarFill, width: `${progress}%` }} />
          </div>
          <span style={styles.progressLabel}>{index + 1} / {cards.length}</span>
        </div>
      </div>

      <div style={styles.cardTitle}>{set.title}</div>

      {/* Flashcard */}
      <div style={styles.cardScene} onClick={() => setFlipped(f => !f)}>
        <div style={{ ...styles.cardFace, ...(flipped ? styles.cardFaceHidden : {}) }}>
          <div style={styles.cardLabel}>QUESTION / TERM</div>
          <div style={styles.cardContent}>{card.front}</div>
          <div style={styles.cardHint}>Click to reveal answer</div>
        </div>
        <div style={{ ...styles.cardFace, ...styles.cardBack, ...(!flipped ? styles.cardFaceHidden : {}) }}>
          <div style={{ ...styles.cardLabel, color: 'var(--accent)' }}>ANSWER</div>
          <div style={styles.cardContent}>{card.back}</div>
        </div>
      </div>

      {/* Rating buttons (shown after flip) */}
      {flipped && (
        <div style={styles.ratingBox}>
          <p style={styles.ratingPrompt}>How well did you know this?</p>
          <div style={styles.ratingBtns}>
            <button onClick={() => rate(3)} style={{ ...styles.ratingBtn, ...styles.ratingHard }}>
              😓 Hard
            </button>
            <button onClick={() => rate(2)} style={{ ...styles.ratingBtn, ...styles.ratingMedium }}>
              🤔 Medium
            </button>
            <button onClick={() => rate(1)} style={{ ...styles.ratingBtn, ...styles.ratingEasy }}>
              😊 Easy
            </button>
          </div>
        </div>
      )}

      {!flipped && (
        <div style={{ textAlign: 'center', marginTop: 16 }}>
          <button onClick={() => setFlipped(true)} style={styles.revealBtn}>Reveal Answer</button>
        </div>
      )}
    </div>
  )
}

const styles = {
  page: { padding: '28px 32px', width: '100%', boxSizing: 'border-box', animation: 'fadeUp 0.4s ease both' },
  header: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 28 },
  title: { fontFamily: 'var(--font-ui)', fontWeight: 800, fontSize: 32, color: 'var(--text-primary)', letterSpacing: '-0.5px' },
  subtitle: { color: 'var(--text-secondary)', fontSize: 14, marginTop: 4 },
  generateBtn: { padding: '10px 22px', background: 'var(--accent)', borderRadius: 10, color: '#051a0f', fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: 14, cursor: 'pointer', transition: 'opacity 0.15s', border: 'none' },
  statsRow: { display: 'flex', gap: 16, marginBottom: 28 },
  statChip: { display: 'flex', alignItems: 'center', gap: 10, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, padding: '12px 20px' },
  statNum: { fontFamily: 'var(--font-ui)', fontWeight: 800, fontSize: 24, color: 'var(--accent)' },
  statLbl: { fontSize: 13, color: 'var(--text-muted)' },
  loadingBox: { display: 'flex', justifyContent: 'center', padding: 60 },
  emptyState: { textAlign: 'center', padding: '80px 40px', background: 'var(--bg-card)', border: '1px dashed var(--border)', borderRadius: 'var(--radius-lg)' },
  emptyIcon: { fontSize: 56, marginBottom: 16 },
  emptyTitle: { fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: 22, color: 'var(--text-primary)', marginBottom: 8 },
  emptyDesc: { color: 'var(--text-secondary)', fontSize: 14, marginBottom: 24 },
  emptyBtn: { padding: '10px 24px', background: 'var(--accent)', border: 'none', borderRadius: 10, color: '#051a0f', fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: 14, cursor: 'pointer' },
  setsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 },
  setCard: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '20px', animation: 'fadeUp 0.3s ease both', transition: 'border-color 0.15s' },
  setHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  setCh: { fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--accent)', letterSpacing: '1px' },
  deleteBtn: { background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: 12, cursor: 'pointer', padding: 4, borderRadius: 4, transition: 'color 0.15s' },
  setTitle: { fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: 15, color: 'var(--text-primary)', marginBottom: 6, lineHeight: 1.3 },
  setMeta: { fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginBottom: 16 },
  studyBtn: { width: '100%', padding: '9px', background: 'var(--accent-glow)', border: '1px solid rgba(0,229,160,0.25)', borderRadius: 8, color: 'var(--accent)', fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: 13, cursor: 'pointer', transition: 'all 0.15s' },
  generateForm: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 32, maxWidth: 560 },
  formField: { marginBottom: 28 },
  label: { display: 'block', fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: 14, color: 'var(--text-secondary)', marginBottom: 10 },
  select: { width: '100%', background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 14px', color: 'var(--text-primary)', fontSize: 14, fontFamily: 'var(--font-ui)' },
  slider: { width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' },
  sliderLabels: { display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginTop: 4 },
  errorBox: { background: 'var(--red-bg)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 8, padding: '10px 14px', color: '#fca5a5', fontSize: 13, marginBottom: 16 },
  cancelBtn: { padding: '10px 22px', background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 10, color: 'var(--text-secondary)', fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: 14, cursor: 'pointer', transition: 'all 0.15s' },
  progressBox: { marginTop: 20, padding: '14px 18px', background: 'var(--accent-pulse)', border: '1px solid rgba(0,229,160,0.15)', borderRadius: 8 },
  progressText: { fontSize: 13, color: 'var(--text-secondary)', fontStyle: 'italic' },

  // Study mode
  studyHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  backBtn: { background: 'none', border: '1px solid var(--border)', color: 'var(--text-secondary)', padding: '7px 14px', borderRadius: 8, fontSize: 13, fontFamily: 'var(--font-ui)', cursor: 'pointer' },
  studyProgress: { display: 'flex', alignItems: 'center', gap: 12, flex: 1, marginLeft: 20 },
  progressBarTrack: { flex: 1, height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' },
  progressBarFill: { height: '100%', background: 'var(--accent)', borderRadius: 3, transition: 'width 0.4s ease', boxShadow: '0 0 8px var(--accent)' },
  progressLabel: { fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-muted)', flexShrink: 0 },
  cardTitle: { fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: 14, color: 'var(--text-muted)', textAlign: 'center', marginBottom: 20 },
  cardScene: { perspective: 1000, cursor: 'pointer', userSelect: 'none' },
  cardFace: {
    minHeight: 280, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-xl)',
    padding: '40px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
    textAlign: 'center', transition: 'opacity 0.3s, transform 0.3s',
    boxShadow: 'var(--shadow-lg)',
  },
  cardFaceHidden: { opacity: 0, pointerEvents: 'none', position: 'absolute', top: 0, left: 0, right: 0 },
  cardBack: { background: 'var(--bg-elevated)', borderColor: 'rgba(0,229,160,0.2)' },
  cardLabel: { fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '2px', color: 'var(--text-muted)', marginBottom: 16 },
  cardContent: { fontFamily: 'var(--font-ui)', fontWeight: 500, fontSize: 20, color: 'var(--text-primary)', lineHeight: 1.4 },
  cardHint: { marginTop: 24, fontSize: 12, color: 'var(--text-muted)', fontStyle: 'italic' },
  revealBtn: { padding: '10px 28px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, color: 'var(--text-secondary)', fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: 14, cursor: 'pointer', transition: 'all 0.15s' },
  ratingBox: { marginTop: 28, textAlign: 'center', animation: 'fadeUp 0.3s ease both' },
  ratingPrompt: { color: 'var(--text-muted)', fontSize: 13, marginBottom: 16, fontFamily: 'var(--font-ui)' },
  ratingBtns: { display: 'flex', gap: 12, justifyContent: 'center' },
  ratingBtn: { padding: '12px 32px', borderRadius: 12, fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: 15, cursor: 'pointer', border: 'none', transition: 'transform 0.15s, opacity 0.15s' },
  ratingHard: { background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5' },
  ratingMedium: { background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.3)', color: '#fcd34d' },
  ratingEasy: { background: 'var(--accent-glow)', border: '1px solid rgba(0,229,160,0.3)', color: 'var(--accent)' },
  finishBox: { textAlign: 'center', padding: '60px 40px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-xl)', maxWidth: 500, margin: '0 auto' },
  finishIcon: { fontSize: 56, marginBottom: 16 },
  finishTitle: { fontFamily: 'var(--font-ui)', fontWeight: 800, fontSize: 28, color: 'var(--text-primary)', marginBottom: 8 },
  finishSub: { color: 'var(--text-secondary)', fontSize: 14, marginBottom: 28 },
  finishStats: { display: 'flex', gap: 32, justifyContent: 'center', marginBottom: 32 },
  finishStat: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, fontFamily: 'var(--font-ui)', fontSize: 13, fontWeight: 600 },
  finishNum: { fontSize: 36, fontWeight: 800 },
}
