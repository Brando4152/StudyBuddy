import React, { useState, useEffect, useRef } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { CHAPTERS, CHAPTER_MAP } from '../data/chapters.js'
import { generateClinicalGuide, generateQuickRef, askStudyQuestion } from '../lib/groq.js'
import { upsertProgress, getProgress } from '../lib/supabase.js'
import { parseChapterContent, extractTOC } from '../lib/contentParser.js'
import ContentRenderer from './ContentRenderer.jsx'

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
  Preparatory:'#12d68e', 'Patient Assessment':'#38bdf8', Airway:'#a78bfa',
  Pharmacology:'#fbbf24', Medical:'#f87171', Trauma:'#fb923c',
  'Special Populations':'#4ade80', Operations:'#60a5fa',
}

// ─── Chapter List ─────────────────────────────────────────────────
export function ChapterList() {
  const [filter, setFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [progress, setProgress] = useState({})

  useEffect(() => {
    getProgress().then(d => setProgress(Object.fromEntries(d.map(p => [p.chapter_number, p]))))
  }, [])

  const categories = ['All', ...new Set(Object.values(CATEGORIES))]
  const filtered = CHAPTERS.filter(ch => {
    const matchCat = filter === 'All' || CATEGORIES[ch.number] === filter
    const matchSearch = !search || ch.title.toLowerCase().includes(search.toLowerCase())
      || String(ch.number).includes(search)
    return matchCat && matchSearch
  })
  const doneCount = Object.values(progress).filter(p => p.completed).length

  return (
    <div style={P.page}>
      <div style={P.pageTop}>
        <div>
          <h1 style={P.pageH1}>All Chapters</h1>
          <p style={P.pageSub}>EMT textbook · 41 chapters · Full clinical content</p>
        </div>
        <div style={P.progressBadge}>
          <div style={{ ...P.progFill, width: `${(doneCount / 41) * 100}%` }} />
          <span style={P.progLabel}>{doneCount} / 41 complete</span>
        </div>
      </div>

      {/* Controls */}
      <div style={P.searchRow}>
        <div style={P.searchBox}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ color: 'var(--text-muted)', flexShrink: 0 }}><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input style={P.searchIn} placeholder="Search chapters..." value={search} onChange={e => setSearch(e.target.value)} />
          {search && <button onClick={() => setSearch('')} style={P.searchClear}>✕</button>}
        </div>
      </div>
      <div style={P.filters}>
        {categories.map(cat => {
          const active = filter === cat
          const color = CAT_COLORS[cat] || 'var(--accent)'
          return (
            <button key={cat} onClick={() => setFilter(cat)} style={{
              ...P.filterBtn,
              ...(active ? { color, borderColor: color, background: `${color}14` } : {})
            }}>{cat}</button>
          )
        })}
      </div>

      {/* Grid */}
      <div className="chapter-grid" style={P.grid}>
        {filtered.map((ch, i) => {
          const prog = progress[ch.number]
          const done = prog?.completed
          const inProg = !done && prog?.study_count > 0
          const cat = CATEGORIES[ch.number]
          const color = CAT_COLORS[cat] || 'var(--accent)'
          return (
            <Link key={ch.number} to={`/chapters/${ch.number}`} className="hover-lift"
              style={{ ...P.chCard, borderTop: `2px solid ${done ? color : 'transparent'}` }}>
              <div style={P.chCardTop}>
                <span style={{ ...P.chNo, color }}>{String(ch.number).padStart(2, '0')}</span>
                {done ? <span style={{ ...P.statusDot, background: color }}>✓</span>
                  : inProg ? <span style={{ ...P.statusDot, background: 'var(--amber)', borderRadius: 3 }}></span>
                  : null}
              </div>
              <div style={P.chTitle}>{ch.title}</div>
              <div style={{ ...P.chCat, color, background: `${color}14` }}>{cat}</div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

// ─── Chapter Detail ───────────────────────────────────────────────
export function ChapterView() {
  const { id } = useParams()
  const navigate = useNavigate()
  const chapter = CHAPTER_MAP[parseInt(id)]

  const [tab, setTab] = useState('textbook')
  const [raw, setRaw] = useState('')
  const [blocks, setBlocks] = useState([])
  const [toc, setToc] = useState([])
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')
  const [showToc, setShowToc] = useState(true)
  const [done, setDone] = useState(false)

  const [guide, setGuide] = useState('')
  const [guideLoading, setGuideLoading] = useState(false)
  const [qref, setQref] = useState('')
  const [qrefLoading, setQrefLoading] = useState(false)

  const [sq, setSq] = useState('')
  const [searchRes, setSearchRes] = useState([])

  const [chat, setChat] = useState([])
  const [chatIn, setChatIn] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const chatEnd = useRef(null)

  useEffect(() => {
    if (!chapter) return
    setLoading(true); setErr(''); setBlocks([]); setToc([])
    setRaw(''); setSq(''); setSearchRes([])
    setGuide(''); setQref(''); setChat([])

    fetch(`/chapters/ch${chapter.number}.txt`)
      .then(r => { if (!r.ok) throw new Error('Chapter file not found'); return r.text() })
      .then(text => {
        setRaw(text)
        const parsed = parseChapterContent(text)
        setBlocks(parsed)
        setToc(extractTOC(parsed))
        setLoading(false)
      })
      .catch(e => { setErr(e.message); setLoading(false) })

    getProgress().then(d => {
      const p = d.find(p => p.chapter_number === chapter.number)
      if (p?.completed) setDone(true)
    })
    upsertProgress(chapter.number, { last_studied: new Date().toISOString(), study_count: 1 })
  }, [chapter?.number])

  useEffect(() => {
    if (!sq.trim() || !raw) { setSearchRes([]); return }
    const q = sq.toLowerCase()
    const lines = raw.split('\n')
    const hits = []
    lines.forEach((line, i) => {
      if (line.toLowerCase().includes(q) && line.trim().length > 10) {
        hits.push({ lineNum: i, text: lines.slice(Math.max(0, i - 1), i + 2).join(' ').trim() })
      }
    })
    setSearchRes(hits.slice(0, 40))
  }, [sq, raw])

  useEffect(() => { chatEnd.current?.scrollIntoView({ behavior: 'smooth' }) }, [chat, chatLoading])

  if (!chapter) return <div style={V.page}><p style={{ color: 'var(--text-muted)' }}>Chapter not found.</p></div>

  const cat = CATEGORIES[chapter.number]
  const color = CAT_COLORS[cat] || 'var(--accent)'
  const prev = CHAPTER_MAP[chapter.number - 1]
  const next = CHAPTER_MAP[chapter.number + 1]
  const wordCount = raw ? `~${Math.round(raw.length / 5).toLocaleString()} words` : ''

  async function doGuide() {
    setTab('clinical')
    if (guide) return
    setGuideLoading(true)
    try { setGuide(await generateClinicalGuide(chapter.title, raw)) }
    catch (e) { setGuide(`⚠️ Error: ${e.message}`) }
    setGuideLoading(false)
  }

  async function doQref() {
    setTab('quickref')
    if (qref) return
    setQrefLoading(true)
    try { setQref(await generateQuickRef(chapter.title, raw)) }
    catch (e) { setQref(`⚠️ Error: ${e.message}`) }
    setQrefLoading(false)
  }

  async function submitChat(e) {
    e.preventDefault()
    if (!chatIn.trim() || chatLoading) return
    const q = chatIn.trim(); setChatIn('')
    const h = [...chat, { role: 'user', content: q }]
    setChat(h); setChatLoading(true)
    try {
      const ans = await askStudyQuestion(chapter.title, raw, q, chat)
      setChat([...h, { role: 'assistant', content: ans }])
    } catch (e) { setChat([...h, { role: 'assistant', content: `⚠️ ${e.message}` }]) }
    setChatLoading(false)
  }

  function hl(text, q) {
    if (!q) return text
    const i = text.toLowerCase().indexOf(q.toLowerCase())
    if (i === -1) return text
    return <>{text.slice(0, i)}<mark style={{ background: 'rgba(18,214,142,0.3)', color: 'var(--text-primary)', borderRadius: 2, padding: '0 1px' }}>{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>
  }

  const TABS = [
    { key: 'textbook', label: 'Textbook', icon: '📄' },
    { key: 'clinical', label: 'Clinical Guide', icon: '🩺', fn: doGuide },
    { key: 'quickref', label: 'Quick Ref', icon: '⚡', fn: doQref },
    { key: 'tutor', label: 'AI Tutor', icon: '💬' },
    { key: 'search', label: 'Search', icon: '🔍' },
  ]

  return (
    <div style={V.page}>
      {/* Nav row */}
      <div style={V.topBar}>
        <button onClick={() => navigate('/chapters')} style={V.backBtn}>← Chapters</button>
        <div style={{ display: 'flex', gap: 8 }}>
          {prev && <button onClick={() => navigate(`/chapters/${prev.number}`)} style={V.navBtn}>← Ch.{prev.number}</button>}
          {next && <button onClick={() => navigate(`/chapters/${next.number}`)} style={V.navBtn}>Ch.{next.number} →</button>}
        </div>
      </div>

      {/* Chapter header */}
      <div style={V.chHead}>
        <div style={V.chMeta}>
          <span style={V.chNumPill}>Chapter {chapter.number}</span>
          <span style={{ ...V.chCatPill, color, borderColor: `${color}35`, background: `${color}12` }}>{cat}</span>
          {wordCount && <span style={V.wordCount}>{wordCount}</span>}
        </div>
        <h1 style={V.chTitle}>{chapter.title}</h1>
        <div style={V.chBtns}>
          <Link to={`/flashcards?chapter=${chapter.number}`} style={{ ...V.btn, color: 'var(--accent)', borderColor: 'rgba(18,214,142,0.3)', background: 'var(--accent-bg)' }}>
            🃏 Flashcards
          </Link>
          <Link to={`/quiz?chapter=${chapter.number}`} style={V.btn}>📝 Quiz</Link>
          {!done
            ? <button onClick={async () => { await upsertProgress(chapter.number, { completed: true }); setDone(true) }}
                style={{ ...V.btn, color, borderColor: `${color}35` }}>✓ Mark Complete</button>
            : <span style={{ ...V.btn, color: 'var(--accent)', borderColor: 'rgba(18,214,142,0.3)', cursor: 'default' }}>✓ Completed</span>}
        </div>
      </div>

      {/* Tabs */}
      <div style={V.tabBar}>
        {TABS.map(t => (
          <button key={t.key} onClick={t.fn || (() => setTab(t.key))}
            style={{ ...V.tabBtn, ...(tab === t.key ? { color, borderBottomColor: color } : {}) }}>
            <span style={{ marginRight: 5, fontSize: 13 }}>{t.icon}</span>{t.label}
          </button>
        ))}
        {tab === 'textbook' && (
          <button onClick={() => setShowToc(x => !x)} style={V.tocBtn} className="toc-panel-hide">
            {showToc ? '◀' : '▶'} TOC
          </button>
        )}
      </div>

      {/* ── TEXTBOOK ───────────────────────────────────────────── */}
      {tab === 'textbook' && (
        <div style={V.readWrap}>
          {/* Table of Contents sidebar */}
          {showToc && toc.length > 0 && (
            <aside className="toc-panel-hide" style={V.tocPanel}>
              <div style={V.tocHeading}>CONTENTS</div>
              <nav>
                {toc.map((item, i) => (
                  <a key={i} href={`#s-${i}`} style={{ ...V.tocItem, ...(item.level === 'h1' ? V.tocH1 : V.tocH2) }}>
                    {item.text.length > 38 ? item.text.slice(0, 38) + '…' : item.text}
                  </a>
                ))}
              </nav>
            </aside>
          )}

          {/* Main reading area */}
          <div style={V.mainContent}>
            {loading
              ? <ReadingSkeleton />
              : err
              ? <ErrorCard msg={err} />
              : <ContentRenderer blocks={blocks} />}
          </div>
        </div>
      )}

      {/* ── CLINICAL GUIDE ─────────────────────────────────────── */}
      {tab === 'clinical' && (
        <div style={V.aiWrap}>
          {guideLoading
            ? <LoadingState msg="Dr. Rivera is preparing your evidence-based clinical guide..." sub="Drawing from NASEMSO, AHA, ATLS, NCBI 2024 guidelines" />
            : guide
            ? <AIContent text={guide} />
            : <EmptyAI icon="🩺" label="Clinical Guide" desc="AI-generated guide with current evidence from NASEMSO, AHA, ATLS & NCBI — goes far beyond the textbook" />}
        </div>
      )}

      {/* ── QUICK REF ──────────────────────────────────────────── */}
      {tab === 'quickref' && (
        <div style={V.aiWrap}>
          {qrefLoading
            ? <LoadingState msg="Building your quick reference card..." sub="Organizing critical numbers, red flags, and protocols" />
            : qref
            ? <div>
                <div style={V.qrefBadge}>⚡ Quick Reference · {chapter.title}</div>
                <AIContent text={qref} compact />
              </div>
            : <EmptyAI icon="⚡" label="Quick Reference Card" desc="Fast-scan field card — critical numbers, red flags, treatment order, and radio template" />}
        </div>
      )}

      {/* ── AI TUTOR ───────────────────────────────────────────── */}
      {tab === 'tutor' && (
        <div style={V.chatOuter}>
          <div style={V.chatMsgs}>
            {chat.length === 0 && (
              <div style={V.chatWelcome}>
                <div style={V.drBadge}>Dr. R</div>
                <div style={V.drName}>Dr. Marcus Rivera, MD</div>
                <div style={V.drTitle}>EM Attending · EMS Medical Director</div>
                <p style={V.drIntro}>Ask me anything about <strong style={{ color: 'var(--text-primary)' }}>{chapter.title}</strong>. I'll give you the clinical reality, not just the textbook answer.</p>
                <div style={V.promptGrid}>
                  {[
                    'Walk me through the key clinical presentations I need to recognize',
                    'What common mistakes do new providers make on this topic?',
                    'Give me the critical numbers I must know cold',
                    'How does this present differently in pediatric patients?',
                    'What makes this hard on the NREMT exam?',
                    'Explain the pathophysiology so I actually understand it',
                  ].map(s => (
                    <button key={s} onClick={() => setChatIn(s)} className="hover-bg" style={V.promptChip}>{s}</button>
                  ))}
                </div>
              </div>
            )}
            {chat.map((m, i) => (
              <div key={i} style={{ ...V.bubble, ...(m.role === 'user' ? V.userBubble : V.aiBubble) }}>
                <div style={V.bubbleFrom}>{m.role === 'user' ? 'You' : '👨‍⚕️ Dr. Rivera'}</div>
                <AIContent text={m.content} compact />
              </div>
            ))}
            {chatLoading && (
              <div style={{ ...V.bubble, ...V.aiBubble }}>
                <div style={V.bubbleFrom}>👨‍⚕️ Dr. Rivera</div>
                <div style={{ display: 'flex', gap: 5, padding: '4px 0' }}>
                  {[0, 1, 2].map(i => (
                    <span key={i} style={{ width: 7, height: 7, background: 'var(--accent)', borderRadius: '50%', display: 'inline-block', animation: `pulse 1.2s ${i * 0.22}s infinite` }} />
                  ))}
                </div>
              </div>
            )}
            <div ref={chatEnd} />
          </div>
          <form onSubmit={submitChat} style={V.chatForm}>
            <input value={chatIn} onChange={e => setChatIn(e.target.value)}
              placeholder="Ask Dr. Rivera anything about this chapter..."
              style={V.chatInput} disabled={chatLoading} />
            <button type="submit" disabled={chatLoading || !chatIn.trim()} style={V.sendBtn}>
              {chatLoading ? <span className="spinner" style={{ width: 16, height: 16 }} /> : '↑'}
            </button>
          </form>
        </div>
      )}

      {/* ── SEARCH ─────────────────────────────────────────────── */}
      {tab === 'search' && (
        <div style={V.aiWrap}>
          <div style={V.searchWrap}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ color: 'var(--text-muted)', flexShrink: 0 }}><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input autoFocus value={sq} onChange={e => setSq(e.target.value)}
              placeholder={`Search within "${chapter.title}"...`} style={V.searchInput} />
            {sq && <button onClick={() => setSq('')} style={V.searchClear}>✕</button>}
          </div>
          {sq && <p style={V.searchCount}>{searchRes.length} result{searchRes.length !== 1 ? 's' : ''} for "{sq}"</p>}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9, marginTop: 4 }}>
            {searchRes.map((r, i) => (
              <div key={i} style={V.resultCard}>
                <div style={V.resultLine}>Line {r.lineNum + 1}</div>
                <div style={V.resultText}>{hl(r.text, sq)}</div>
              </div>
            ))}
            {sq && searchRes.length === 0 && (
              <p style={{ color: 'var(--text-muted)', fontSize: 14, textAlign: 'center', padding: '40px 0' }}>
                No results found for "{sq}"
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── AI Content renderer ──────────────────────────────────────────
function AIContent({ text, compact }) {
  if (!text) return null
  const baseFs = compact ? 14.5 : 16
  return (
    <div>
      {text.split('\n').map((line, i) => {
        const t = line.trim()

        if (t.startsWith('## ')) {
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '32px 0 14px', paddingTop: 8, borderTop: '1px solid var(--border)' }}>
              <div style={{ width: 3, height: 22, background: 'linear-gradient(var(--accent), var(--cyan))', borderRadius: 2, flexShrink: 0 }} />
              <h2 style={{ fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: compact ? 17 : 20, color: 'var(--text-primary)', lineHeight: 1.3 }}>{t.slice(3)}</h2>
            </div>
          )
        }
        if (t.startsWith('### ')) {
          return <h3 key={i} style={{ fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: compact ? 13 : 13.5, color: 'var(--accent)', letterSpacing: '1px', textTransform: 'uppercase', margin: '22px 0 8px' }}>{t.slice(4)}</h3>
        }
        if (t.startsWith('# ')) {
          return <h1 key={i} style={{ fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: compact ? 20 : 24, color: 'var(--text-primary)', margin: '0 0 16px', lineHeight: 1.2 }}>{t.slice(2)}</h1>
        }
        if (t.startsWith('- ') || t.startsWith('• ')) {
          return (
            <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 6, paddingLeft: 4 }}>
              <span style={{ color: 'var(--accent)', flexShrink: 0, fontWeight: 700, fontSize: 12, marginTop: 4 }}>›</span>
              <span style={{ fontFamily: 'var(--font-reading)', fontSize: baseFs, color: 'var(--text-body)', lineHeight: 1.75 }}>{renderBold(t.slice(2))}</span>
            </div>
          )
        }
        if (/^\d+\.\s/.test(t)) {
          const [num, ...rest] = t.split(/\.\s/)
          return (
            <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 7, paddingLeft: 4 }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, color: 'var(--text-muted)', flexShrink: 0, marginTop: 4, minWidth: 16 }}>{num}.</span>
              <span style={{ fontFamily: 'var(--font-reading)', fontSize: baseFs, color: 'var(--text-body)', lineHeight: 1.75 }}>{renderBold(rest.join('. '))}</span>
            </div>
          )
        }
        if (t === '---') return <hr key={i} style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '20px 0' }} />
        if (!t) return <div key={i} style={{ height: 7 }} />
        return <p key={i} style={{ fontFamily: 'var(--font-reading)', fontSize: baseFs, color: 'var(--text-body)', lineHeight: 1.85, marginBottom: 11 }}>{renderBold(t)}</p>
      })}
    </div>
  )
}

function renderBold(text) {
  const parts = text.split(/(\*\*[^*]+\*\*)/)
  if (parts.length === 1) return text
  return parts.map((p, i) =>
    p.startsWith('**') && p.endsWith('**')
      ? <strong key={i} style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{p.slice(2, -2)}</strong>
      : p
  )
}

// ─── Helper components ────────────────────────────────────────────
function LoadingState({ msg, sub }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '70px 20px', gap: 14, textAlign: 'center' }}>
      <span className="spinner" style={{ width: 36, height: 36 }} />
      <p style={{ fontFamily: 'var(--font-ui)', fontSize: 15, color: 'var(--text-secondary)', maxWidth: 360 }}>{msg}</p>
      <p style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)', letterSpacing: '0.3px' }}>{sub}</p>
    </div>
  )
}

function EmptyAI({ icon, label, desc }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '70px 20px', textAlign: 'center', gap: 10 }}>
      <span style={{ fontSize: 40 }}>{icon}</span>
      <p style={{ fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: 16, color: 'var(--text-primary)' }}>{label}</p>
      <p style={{ fontFamily: 'var(--font-ui)', fontSize: 13.5, color: 'var(--text-muted)', maxWidth: 380, lineHeight: 1.6 }}>{desc}</p>
      <p style={{ fontFamily: 'var(--font-ui)', fontSize: 12, color: 'var(--text-muted)' }}>Click the tab button above to generate →</p>
    </div>
  )
}

function ErrorCard({ msg }) {
  return (
    <div style={{ background: 'var(--red-bg)', border: '1px solid rgba(248,113,113,0.28)', borderRadius: 10, padding: '18px 22px', color: '#fca5a5', fontSize: 14 }}>
      ⚠️ {msg}
      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>Ensure /public/chapters/ contains chapter text files.</div>
    </div>
  )
}

function ReadingSkeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
      <span className="skeleton" style={{ height: 26, width: '52%', marginBottom: 10 }} />
      {[100, 94, 97, 87, 100, 91, 74, 96, 88, 100, 82, 97].map((w, i) => (
        <span key={i} className="skeleton" style={{ height: 15, width: `${w}%`, animationDelay: `${i * 70}ms` }} />
      ))}
      <div style={{ height: 28 }} />
      <span className="skeleton" style={{ height: 22, width: '44%', marginBottom: 8 }} />
      {[100, 89, 94, 82, 100, 96].map((w, i) => (
        <span key={i} className="skeleton" style={{ height: 15, width: `${w}%` }} />
      ))}
    </div>
  )
}

// ─── Styles ───────────────────────────────────────────────────────
// P = Chapter List, V = Chapter View
const P = {
  page: { padding: '28px 32px', width: '100%', boxSizing: 'border-box', animation: 'fadeUp 0.3s ease both' },
  pageTop: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 22, flexWrap: 'wrap', gap: 12 },
  pageH1: { fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: 28, color: 'var(--text-primary)', letterSpacing: '-0.4px' },
  pageSub: { fontFamily: 'var(--font-ui)', fontSize: 13, color: 'var(--text-secondary)', marginTop: 5 },
  progressBadge: { position: 'relative', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 20, padding: '8px 18px', overflow: 'hidden', minWidth: 160 },
  progFill: { position: 'absolute', left: 0, top: 0, bottom: 0, background: 'var(--accent-bg)', transition: 'width 0.9s ease' },
  progLabel: { position: 'relative', zIndex: 1, fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' },
  searchRow: { marginBottom: 12 },
  searchBox: { display: 'flex', alignItems: 'center', gap: 9, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 9, padding: '9px 14px', maxWidth: 400 },
  searchIn: { background: 'transparent', border: 'none', color: 'var(--text-primary)', fontSize: 14, flex: 1, fontFamily: 'var(--font-ui)' },
  searchClear: { background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 11 },
  filters: { display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 20 },
  filterBtn: { fontFamily: 'var(--font-ui)', padding: '5px 12px', borderRadius: 20, background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-muted)', fontSize: 12, cursor: 'pointer', transition: 'all 0.15s', fontWeight: 500 },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10, paddingBottom: 32 },
  chCard: { display: 'block', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, padding: '15px 16px', textDecoration: 'none', transition: 'all 0.15s', cursor: 'pointer' },
  chCardTop: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 7 },
  chNo: { fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 500, letterSpacing: '1px' },
  statusDot: { width: 16, height: 16, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, color: 'var(--bg-base)', fontWeight: 800 },
  chTitle: { fontFamily: 'var(--font-ui)', fontWeight: 500, fontSize: 13.5, color: 'var(--text-primary)', lineHeight: 1.35, marginBottom: 9 },
  chCat: { display: 'inline-block', fontFamily: 'var(--font-ui)', fontSize: 10.5, fontWeight: 500, padding: '2px 8px', borderRadius: 20, letterSpacing: '0.2px' },
}

const V = {
  page: { padding: '22px 30px', width: '100%', boxSizing: 'border-box', animation: 'fadeUp 0.3s ease both' },
  topBar: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 },
  backBtn: { fontFamily: 'var(--font-ui)', background: 'none', border: '1px solid var(--border)', color: 'var(--text-secondary)', padding: '6px 14px', borderRadius: 7, fontSize: 13, cursor: 'pointer', transition: 'all 0.15s' },
  navBtn: { fontFamily: 'var(--font-mono)', background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-secondary)', padding: '6px 12px', borderRadius: 7, fontSize: 12, cursor: 'pointer' },
  chHead: { marginBottom: 0, paddingBottom: 18 },
  chMeta: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, flexWrap: 'wrap' },
  chNumPill: { fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)', background: 'var(--bg-elevated)', padding: '3px 10px', borderRadius: 20, border: '1px solid var(--border)' },
  chCatPill: { fontFamily: 'var(--font-ui)', fontWeight: 500, fontSize: 11, padding: '3px 10px', borderRadius: 20, border: '1px solid' },
  wordCount: { fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)' },
  chTitle: { fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: 26, color: 'var(--text-primary)', letterSpacing: '-0.4px', lineHeight: 1.2, marginBottom: 16 },
  chBtns: { display: 'flex', gap: 8, flexWrap: 'wrap' },
  btn: { display: 'inline-flex', alignItems: 'center', gap: 6, fontFamily: 'var(--font-ui)', fontWeight: 500, padding: '7px 15px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-secondary)', fontSize: 13, textDecoration: 'none', cursor: 'pointer', transition: 'all 0.15s' },

  tabBar: { display: 'flex', alignItems: 'center', borderBottom: '1px solid var(--border)', marginBottom: 22, paddingTop: 14, overflowX: 'auto' },
  tabBtn: { fontFamily: 'var(--font-ui)', fontWeight: 500, padding: '9px 15px', background: 'none', border: 'none', borderBottom: '2px solid transparent', color: 'var(--text-muted)', fontSize: 13, cursor: 'pointer', transition: 'all 0.15s', marginBottom: -1, whiteSpace: 'nowrap', flexShrink: 0 },
  tocBtn: { marginLeft: 'auto', fontFamily: 'var(--font-mono)', background: 'none', border: '1px solid var(--border)', color: 'var(--text-muted)', padding: '5px 11px', borderRadius: 6, fontSize: 11, cursor: 'pointer', flexShrink: 0 },

  readWrap: { display: 'flex', gap: 28, alignItems: 'flex-start' },
  tocPanel: { width: 205, flexShrink: 0, position: 'sticky', top: 20, maxHeight: 'calc(100vh - 180px)', overflowY: 'auto', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, padding: '14px 12px' },
  tocHeading: { fontFamily: 'var(--font-mono)', fontSize: 9.5, letterSpacing: '1.5px', color: 'var(--text-muted)', marginBottom: 10, textTransform: 'uppercase' },
  tocItem: { display: 'block', fontFamily: 'var(--font-ui)', padding: '4px 6px', borderRadius: 5, transition: 'color 0.15s, background 0.15s', lineHeight: 1.4, marginBottom: 2, textDecoration: 'none' },
  tocH1: { fontWeight: 600, color: 'var(--text-secondary)', fontSize: 12, marginTop: 6 },
  tocH2: { fontWeight: 400, paddingLeft: 10, fontSize: 11.5, color: 'var(--text-muted)' },

  mainContent: { flex: 1, minWidth: 0 },

  aiWrap: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 14, padding: '28px 34px', minHeight: 400 },
  qrefBadge: { fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--accent)', background: 'var(--accent-bg)', border: '1px solid rgba(18,214,142,0.2)', padding: '6px 14px', borderRadius: 20, display: 'inline-block', marginBottom: 22, letterSpacing: '0.3px' },

  chatOuter: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 14, display: 'flex', flexDirection: 'column', height: 'calc(100vh - 320px)', minHeight: 500 },
  chatMsgs: { flex: 1, overflowY: 'auto', padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16 },
  chatWelcome: { display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '16px 0', textAlign: 'center' },
  drBadge: { width: 56, height: 56, background: 'linear-gradient(135deg, var(--accent-bg), var(--bg-elevated))', border: '2px solid rgba(18,214,142,0.3)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: 16, color: 'var(--accent)', marginBottom: 10 },
  drName: { fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: 15.5, color: 'var(--text-primary)', marginBottom: 2 },
  drTitle: { fontFamily: 'var(--font-ui)', fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 },
  drIntro: { fontFamily: 'var(--font-reading)', fontSize: 14.5, color: 'var(--text-secondary)', maxWidth: 480, lineHeight: 1.65, marginBottom: 20 },
  promptGrid: { display: 'flex', flexWrap: 'wrap', gap: 7, justifyContent: 'center', maxWidth: 600 },
  promptChip: { padding: '7px 14px', background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 20, color: 'var(--text-secondary)', fontSize: 12.5, fontFamily: 'var(--font-ui)', cursor: 'pointer', transition: 'all 0.15s', textAlign: 'left' },
  bubble: { padding: '12px 16px', borderRadius: 12, maxWidth: '88%' },
  userBubble: { background: 'var(--bg-elevated)', border: '1px solid var(--border)', alignSelf: 'flex-end' },
  aiBubble: { background: 'var(--accent-bg)', border: '1px solid rgba(18,214,142,0.1)', alignSelf: 'flex-start' },
  bubbleFrom: { fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--text-muted)', marginBottom: 6, letterSpacing: '0.5px' },
  chatForm: { display: 'flex', gap: 8, padding: '13px 18px', borderTop: '1px solid var(--border)' },
  chatInput: { flex: 1, background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 9, padding: '10px 14px', color: 'var(--text-primary)', fontSize: 14, fontFamily: 'var(--font-ui)', transition: 'border-color 0.15s' },
  sendBtn: { width: 42, height: 42, background: 'var(--accent)', borderRadius: 9, color: '#052b1a', fontWeight: 800, fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', cursor: 'pointer', flexShrink: 0, transition: 'opacity 0.15s' },

  searchWrap: { display: 'flex', alignItems: 'center', gap: 10, background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 9, padding: '10px 14px', marginBottom: 14 },
  searchInput: { flex: 1, background: 'transparent', border: 'none', color: 'var(--text-primary)', fontSize: 14, fontFamily: 'var(--font-ui)' },
  searchClear: { background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 11, fontFamily: 'var(--font-ui)' },
  searchCount: { fontFamily: 'var(--font-mono)', fontSize: 11.5, color: 'var(--text-muted)', marginBottom: 14 },
  resultCard: { background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 8, padding: '11px 14px' },
  resultLine: { fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)', marginBottom: 5, letterSpacing: '0.5px' },
  resultText: { fontFamily: 'var(--font-reading)', fontSize: 14.5, color: 'var(--text-body)', lineHeight: 1.6 },
}
