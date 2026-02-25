import React, { useState } from 'react'

/**
 * Renders parsed chapter blocks with clinical medical typography.
 * Optimized for long reading sessions — high contrast, serif body text,
 * clear visual hierarchy, color-coded callout system.
 */
export default function ContentRenderer({ blocks }) {
  if (!blocks?.length) return null
  return (
    <article className="prose" style={styles.article}>
      {blocks.map((b, i) => <Block key={i} block={b} />)}
    </article>
  )
}

function Block({ block }) {
  switch (block.type) {
    case 'h1':         return <MajorSection text={block.text} />
    case 'h2':         return <SubSection text={block.text} />
    case 'paragraph':  return <Paragraph text={block.text} />
    case 'list':       return <BulletList items={block.items} />
    case 'objectives': return <ObjectivesBox items={block.items} />
    case 'table':      return <DataTable lines={block.lines} />
    case 'callout':    return <CalloutCard variant={block.variant} title={block.title} lines={block.lines} />
    case 'case_study': return <CaseScenario lines={block.lines} />
    case 'vitals':     return <VitalSignsPanel lines={block.lines} />
    case 'steps':      return <ProcedureSteps lines={block.lines} />
    default:           return null
  }
}

// ── Major section (ALL CAPS) ──────────────────────────────────────
function MajorSection({ text }) {
  return (
    <div style={styles.majorSection}>
      <div style={styles.sectionBar} />
      <span style={styles.sectionLabel}>{text}</span>
    </div>
  )
}

// ── Subsection heading ────────────────────────────────────────────
function SubSection({ text }) {
  return <h2 style={styles.subSection}>{text}</h2>
}

// ── Body paragraph ────────────────────────────────────────────────
function Paragraph({ text }) {
  return <p style={styles.para}>{text}</p>
}

// ── Bullet list ───────────────────────────────────────────────────
function BulletList({ items }) {
  return (
    <ul style={styles.list}>
      {items.map((item, i) => (
        <li key={i} style={styles.listItem}>
          <span style={styles.listBullet}>›</span>
          <span style={styles.listText}>{item}</span>
        </li>
      ))}
    </ul>
  )
}

// ── Learning objectives box ───────────────────────────────────────
function ObjectivesBox({ items }) {
  return (
    <div style={styles.objBox}>
      <div style={styles.objHeader}>
        <span style={styles.objIcon}>◎</span>
        <span style={styles.objTitle}>Learning Objectives</span>
      </div>
      <ol style={styles.objList}>
        {items.map((item, i) => (
          <li key={i} style={styles.objItem}>{item}</li>
        ))}
      </ol>
    </div>
  )
}

// ── Data table ────────────────────────────────────────────────────
function DataTable({ lines }) {
  const [title, ...rows] = lines
  const hasPipe = rows.some(r => r.includes(' | '))
  return (
    <figure style={styles.tableWrap}>
      <figcaption style={styles.tableCaption}>{title}</figcaption>
      <div style={styles.tableBody}>
        {rows.map((row, i) => {
          const cells = hasPipe ? row.split(/\s*\|\s*/).filter(Boolean) : [row]
          const isEven = i % 2 === 0
          return (
            <div key={i} style={{ ...styles.tableRow, background: isEven ? 'rgba(255,255,255,0.02)' : 'transparent' }}>
              {cells.map((c, j) => <div key={j} style={{ ...styles.tableCell, fontWeight: j === 0 ? 500 : 400 }}>{c}</div>)}
            </div>
          )
        })}
      </div>
    </figure>
  )
}

// ── Callout cards ─────────────────────────────────────────────────
const CALLOUT = {
  wisdom:     { label: 'Clinical Pearl',     icon: '💡', color: '#fbbf24', bg: 'rgba(251,191,36,0.07)',   border: 'rgba(251,191,36,0.22)' },
  street:     { label: 'Field Reality',      icon: '🚑', color: '#38bdf8', bg: 'rgba(56,189,248,0.07)',   border: 'rgba(56,189,248,0.22)' },
  safety:     { label: 'Safety Alert',       icon: '⚠️', color: '#f87171', bg: 'rgba(248,113,113,0.07)', border: 'rgba(248,113,113,0.28)' },
  note:       { label: 'Clinical Note',      icon: '📌', color: '#a78bfa', bg: 'rgba(167,139,250,0.07)', border: 'rgba(167,139,250,0.22)' },
  prepkit:    { label: 'Prep Kit',           icon: '🎒', color: '#12d68e', bg: 'rgba(18,214,142,0.07)',  border: 'rgba(18,214,142,0.22)' },
  vocab:      { label: 'Vital Vocabulary',   icon: '📖', color: '#34d399', bg: 'rgba(52,211,153,0.07)',  border: 'rgba(52,211,153,0.22)' },
  assessment: { label: 'Assessment Guide',   icon: '🩺', color: '#60a5fa', bg: 'rgba(96,165,250,0.07)',  border: 'rgba(96,165,250,0.22)' },
  special:    { label: 'Special Population', icon: '👶', color: '#fb923c', bg: 'rgba(251,146,60,0.07)',  border: 'rgba(251,146,60,0.22)' },
  doc:        { label: 'Documentation',      icon: '📋', color: '#94a3b8', bg: 'rgba(148,163,184,0.07)', border: 'rgba(148,163,184,0.22)' },
}

function CalloutCard({ variant, title, lines }) {
  const cfg = CALLOUT[variant] || CALLOUT.note
  return (
    <aside style={{ ...styles.callout, background: cfg.bg, borderColor: cfg.border, borderLeftColor: cfg.color }}>
      <div style={{ ...styles.calloutLabel, color: cfg.color }}>
        <span>{cfg.icon}</span>
        <span style={styles.calloutTitle}>{title || cfg.label}</span>
      </div>
      <div>
        {lines.map((l, i) => <p key={i} style={styles.calloutLine}>{l}</p>)}
      </div>
    </aside>
  )
}

// ── Case scenario (expandable) ────────────────────────────────────
function CaseScenario({ lines }) {
  const [open, setOpen] = useState(false)
  return (
    <div style={styles.caseWrap}>
      <button onClick={() => setOpen(o => !o)} style={styles.caseTrigger}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={styles.caseAmbulance}>🚑</span>
          <div style={{ textAlign: 'left' }}>
            <div style={styles.caseName}>Clinical Scenario</div>
            <div style={styles.caseSub}>You Are the Provider — tap to expand</div>
          </div>
        </div>
        <span style={styles.caseChevron}>{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div style={styles.caseBody}>
          {lines.map((l, i) => <p key={i} style={styles.caseLine}>{l}</p>)}
        </div>
      )}
    </div>
  )
}

// ── Vital signs panel ─────────────────────────────────────────────
function VitalSignsPanel({ lines }) {
  return (
    <div style={styles.vitalsWrap}>
      <div style={styles.vitalsHeader}>
        <span>📊</span>
        <span style={{ color: 'var(--cyan)', fontWeight: 600 }}>Vital Signs</span>
      </div>
      <div style={styles.vitalsGrid}>
        {lines.map((line, i) => {
          const colon = line.indexOf(':')
          return (
            <div key={i} style={styles.vitalTile}>
              <div style={styles.vitalKey}>{colon > -1 ? line.slice(0, colon).trim() : 'Value'}</div>
              <div style={styles.vitalVal}>{colon > -1 ? line.slice(colon + 1).trim() : line}</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ── Procedure steps ───────────────────────────────────────────────
function ProcedureSteps({ lines }) {
  return (
    <div style={styles.stepsWrap}>
      <div style={styles.stepsHeader}>
        <span>📋</span>
        <span style={{ color: 'var(--violet)', fontWeight: 600 }}>Clinical Procedure</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {lines.map((line, i) => (
          <div key={i} style={styles.step}>
            <div style={styles.stepNum}>{i + 1}</div>
            <div style={styles.stepText}>{line.replace(/^(Step\s*\d+[.:]\s*|\d+\.\s*)/i, '')}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Styles ────────────────────────────────────────────────────────
const styles = {
  article: {
    fontFamily: 'var(--font-reading)',
    width: '100%',
    maxWidth: 'none',
  },

  // Section headers
  majorSection: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    margin: '44px 0 20px',
    paddingTop: 8,
    borderTop: '1px solid var(--border)',
  },
  sectionBar: {
    width: 3, height: 20, flexShrink: 0,
    background: 'linear-gradient(to bottom, var(--accent), var(--cyan))',
    borderRadius: 2,
  },
  sectionLabel: {
    fontFamily: 'var(--font-ui)',
    fontSize: 11.5,
    fontWeight: 600,
    color: 'var(--text-secondary)',
    letterSpacing: '2px',
    textTransform: 'uppercase',
  },

  subSection: {
    fontFamily: 'var(--font-ui)',
    fontSize: 20,
    fontWeight: 600,
    color: 'var(--text-primary)',
    margin: '30px 0 12px',
    lineHeight: 1.3,
  },

  // Body text — serif for reading comfort
  para: {
    fontFamily: 'var(--font-reading)',
    fontSize: 16,
    lineHeight: 1.85,
    color: 'var(--text-body)',
    marginBottom: 14,
    letterSpacing: '0.012em',
  },

  // Lists
  list: {
    listStyle: 'none',
    padding: 0,
    margin: '6px 0 18px',
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  listItem: {
    display: 'flex',
    gap: 10,
    alignItems: 'flex-start',
  },
  listBullet: {
    fontFamily: 'var(--font-ui)',
    color: 'var(--accent)',
    fontWeight: 700,
    fontSize: 13,
    flexShrink: 0,
    marginTop: 4,
  },
  listText: {
    fontFamily: 'var(--font-reading)',
    fontSize: 15.5,
    color: 'var(--text-body)',
    lineHeight: 1.7,
  },

  // Objectives
  objBox: {
    margin: '20px 0',
    background: 'var(--accent-bg)',
    border: '1px solid rgba(18,214,142,0.18)',
    borderRadius: 'var(--r-md)',
    padding: '18px 22px',
  },
  objHeader: {
    display: 'flex', alignItems: 'center', gap: 8,
    marginBottom: 12,
  },
  objIcon: { color: 'var(--accent)', fontSize: 14 },
  objTitle: {
    fontFamily: 'var(--font-ui)', fontWeight: 700,
    fontSize: 11.5, color: 'var(--accent)',
    letterSpacing: '1px', textTransform: 'uppercase',
  },
  objList: {
    paddingLeft: 20,
    display: 'flex', flexDirection: 'column', gap: 7,
  },
  objItem: {
    fontFamily: 'var(--font-reading)',
    fontSize: 14.5, color: 'var(--text-body)', lineHeight: 1.65,
  },

  // Table
  tableWrap: {
    margin: '20px 0',
    border: '1px solid var(--border)',
    borderRadius: 'var(--r-md)',
    overflow: 'hidden',
  },
  tableCaption: {
    fontFamily: 'var(--font-ui)', fontWeight: 600,
    fontSize: 11.5, color: 'var(--accent)',
    background: 'var(--bg-elevated)',
    padding: '9px 16px',
    letterSpacing: '0.5px', textTransform: 'uppercase',
    borderBottom: '1px solid var(--border)',
    textAlign: 'left',
  },
  tableBody: {},
  tableRow: {
    display: 'flex',
    borderBottom: '1px solid var(--border)',
    alignItems: 'flex-start',
  },
  tableCell: {
    flex: 1, padding: '9px 14px',
    fontFamily: 'var(--font-reading)',
    fontSize: 14.5, color: 'var(--text-body)',
    lineHeight: 1.5,
  },

  // Callout
  callout: {
    borderLeft: '3px solid',
    border: '1px solid',
    borderRadius: 'var(--r-md)',
    padding: '14px 18px',
    margin: '18px 0',
  },
  calloutLabel: {
    display: 'flex', alignItems: 'center', gap: 7,
    fontFamily: 'var(--font-ui)', fontWeight: 700,
    fontSize: 11, letterSpacing: '1px', textTransform: 'uppercase',
    marginBottom: 9,
  },
  calloutTitle: {},
  calloutLine: {
    fontFamily: 'var(--font-reading)',
    fontSize: 14.5, color: 'var(--text-body)',
    lineHeight: 1.7, margin: '4px 0 0',
  },

  // Case scenario
  caseWrap: {
    margin: '20px 0',
    border: '1px solid rgba(56,189,248,0.2)',
    borderRadius: 'var(--r-md)',
    overflow: 'hidden',
  },
  caseTrigger: {
    width: '100%', display: 'flex', alignItems: 'center',
    justifyContent: 'space-between', padding: '13px 18px',
    background: 'rgba(56,189,248,0.06)',
    border: 'none', cursor: 'pointer',
  },
  caseAmbulance: { fontSize: 22 },
  caseName: {
    fontFamily: 'var(--font-ui)', fontWeight: 600,
    fontSize: 13.5, color: 'var(--cyan)',
  },
  caseSub: {
    fontFamily: 'var(--font-ui)', fontSize: 11,
    color: 'var(--text-muted)', marginTop: 2,
  },
  caseChevron: {
    fontFamily: 'var(--font-ui)', fontSize: 10,
    color: 'var(--text-muted)',
  },
  caseBody: {
    padding: '16px 20px',
    background: 'var(--bg-card)',
    borderTop: '1px solid rgba(56,189,248,0.12)',
  },
  caseLine: {
    fontFamily: 'var(--font-reading)',
    fontSize: 14.5, color: 'var(--text-body)',
    lineHeight: 1.75, margin: '0 0 8px',
  },

  // Vitals
  vitalsWrap: {
    margin: '18px 0',
    background: 'var(--cyan-bg)',
    border: '1px solid rgba(56,189,248,0.2)',
    borderRadius: 'var(--r-md)', padding: '14px 18px',
  },
  vitalsHeader: {
    display: 'flex', alignItems: 'center', gap: 8,
    fontFamily: 'var(--font-ui)',
    marginBottom: 12,
  },
  vitalsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))',
    gap: 8,
  },
  vitalTile: {
    background: 'rgba(0,0,0,0.3)',
    borderRadius: 'var(--r-sm)',
    padding: '8px 12px',
  },
  vitalKey: {
    fontFamily: 'var(--font-ui)', fontWeight: 500,
    fontSize: 10, color: 'var(--text-muted)',
    letterSpacing: '0.8px', textTransform: 'uppercase',
    marginBottom: 3,
  },
  vitalVal: {
    fontFamily: 'var(--font-ui)',
    fontSize: 13.5, color: 'var(--text-primary)',
  },

  // Steps
  stepsWrap: {
    margin: '18px 0',
    background: 'var(--violet-bg)',
    border: '1px solid rgba(167,139,250,0.2)',
    borderRadius: 'var(--r-md)', padding: '14px 18px',
  },
  stepsHeader: {
    display: 'flex', alignItems: 'center', gap: 8,
    fontFamily: 'var(--font-ui)',
    marginBottom: 14,
  },
  step: {
    display: 'flex', gap: 12, alignItems: 'flex-start',
  },
  stepNum: {
    width: 26, height: 26, flexShrink: 0,
    background: 'rgba(167,139,250,0.15)',
    border: '1px solid rgba(167,139,250,0.3)',
    borderRadius: '50%',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontFamily: 'var(--font-mono)', fontSize: 12,
    color: 'var(--violet)',
  },
  stepText: {
    fontFamily: 'var(--font-reading)',
    fontSize: 14.5, color: 'var(--text-body)',
    lineHeight: 1.7, flex: 1,
  },
}
