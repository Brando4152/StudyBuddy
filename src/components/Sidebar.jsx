import React from 'react'
import { NavLink } from 'react-router-dom'

const NAV = [
  { to: '/',           label: 'Dashboard',  icon: 'dashboard' },
  { to: '/chapters',   label: 'Chapters',   icon: 'chapters' },
  { to: '/flashcards', label: 'Flashcards', icon: 'flashcards' },
  { to: '/quiz',       label: 'Quiz',       icon: 'quiz' },
  { to: '/progress',   label: 'Progress',   icon: 'progress' },
]

function NavIcon({ type, active }) {
  const c = active ? 'var(--accent)' : 'var(--text-muted)'
  const o = active ? 1 : 0.8
  if (type === 'dashboard') return (
    <svg width="15" height="15" viewBox="0 0 15 15" fill="none" opacity={o}>
      <rect x="1" y="1" width="5.5" height="5.5" rx="1.2" fill={c}/>
      <rect x="8.5" y="1" width="5.5" height="5.5" rx="1.2" fill={c} opacity="0.5"/>
      <rect x="1" y="8.5" width="5.5" height="5.5" rx="1.2" fill={c} opacity="0.5"/>
      <rect x="8.5" y="8.5" width="5.5" height="5.5" rx="1.2" fill={c} opacity="0.3"/>
    </svg>
  )
  if (type === 'chapters') return (
    <svg width="15" height="15" viewBox="0 0 15 15" fill="none" stroke={c} strokeWidth="1.4" strokeLinecap="round" opacity={o}>
      <path d="M2.5 2.5h8a1 1 0 011 1v9H3.5a1 1 0 01-1-1v-9z"/>
      <path d="M11.5 11.5a1 1 0 001 1H4"/>
      <path d="M5 5.5h5M5 8h3.5"/>
    </svg>
  )
  if (type === 'flashcards') return (
    <svg width="15" height="15" viewBox="0 0 15 15" fill="none" stroke={c} strokeWidth="1.4" strokeLinecap="round" opacity={o}>
      <rect x="1.5" y="3.5" width="12" height="8" rx="1.5"/>
      <path d="M1.5 6.5h12"/>
    </svg>
  )
  if (type === 'quiz') return (
    <svg width="15" height="15" viewBox="0 0 15 15" fill="none" stroke={c} strokeWidth="1.4" strokeLinecap="round" opacity={o}>
      <circle cx="7.5" cy="7.5" r="6"/>
      <path d="M5.5 5.8a2 2 0 013 1.73L7.5 9"/>
      <circle cx="7.5" cy="11" r=".6" fill={c} stroke="none"/>
    </svg>
  )
  if (type === 'progress') return (
    <svg width="15" height="15" viewBox="0 0 15 15" fill="none" stroke={c} strokeWidth="1.4" strokeLinecap="round" opacity={o}>
      <polyline points="1,11 4.5,6.5 7.5,8.5 11,3.5 14,5.5"/>
      <line x1="1" y1="13" x2="14" y2="13"/>
    </svg>
  )
  return null
}

export default function Sidebar() {
  return (
    <aside className="sidebar-el" style={S.sidebar}>
      <div style={S.brand}>
        <div style={S.logo}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
          </svg>
        </div>
        <div>
          <div style={S.brandName}>StudyBuddy</div>
          <div style={S.brandSub}>EMT · Clinical AI</div>
        </div>
      </div>

      <nav style={S.nav}>
        <div style={S.navLabel}>Menu</div>
        {NAV.map(({ to, label, icon }) => (
          <NavLink key={to} to={to} end={to === '/'} style={({ isActive }) => ({ ...S.link, ...(isActive ? S.linkActive : {}) })}>
            {({ isActive }) => (
              <>
                <span style={S.iconWrap}><NavIcon type={icon} active={isActive} /></span>
                <span style={{ ...S.linkLabel, color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)', fontWeight: isActive ? 500 : 400 }}>
                  {label}
                </span>
                {isActive && <span style={S.dot} />}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div style={{ flex: 1 }} />

      <div style={S.footer}>
        <div style={S.statusRow}>
          <span style={S.pulse} />
          <span style={S.statusTxt}>All systems online</span>
        </div>
        <div style={S.sep} />
        {[['Model','llama-3.3-70b'],['Sources','NASEMSO · AHA'],['Chapters','41 loaded']].map(([k,v]) => (
          <div key={k} style={S.metaRow}>
            <span style={S.metaK}>{k}</span>
            <span style={S.metaV}>{v}</span>
          </div>
        ))}
      </div>
    </aside>
  )
}

const S = {
  sidebar: { width: 216, flexShrink: 0, background: 'var(--bg-surface)', borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', height: '100vh', position: 'sticky', top: 0, overflowY: 'auto', overflowX: 'hidden' },
  brand: { display: 'flex', alignItems: 'center', gap: 10, padding: '18px 16px 16px', borderBottom: '1px solid var(--border)' },
  logo: { width: 30, height: 30, flexShrink: 0, background: 'var(--accent-bg)', border: '1px solid rgba(0,229,160,0.15)', borderRadius: 7, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  brandName: { fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: 13.5, color: 'var(--text-primary)', letterSpacing: '-0.3px' },
  brandSub: { fontFamily: 'var(--font-mono)', fontSize: 9.5, color: 'var(--text-muted)', marginTop: 1, letterSpacing: '0.4px' },
  nav: { padding: '10px 8px', display: 'flex', flexDirection: 'column', gap: 1 },
  navLabel: { fontFamily: 'var(--font-mono)', fontSize: 9.5, color: 'var(--text-muted)', letterSpacing: '0.08em', padding: '4px 8px 6px', textTransform: 'uppercase' },
  link: { display: 'flex', alignItems: 'center', gap: 9, padding: '8px 10px', borderRadius: 6, textDecoration: 'none', position: 'relative', transition: 'background 0.12s', cursor: 'pointer' },
  linkActive: { background: 'var(--bg-elevated)' },
  iconWrap: { display: 'flex', alignItems: 'center', justifyContent: 'center', width: 18, flexShrink: 0 },
  linkLabel: { fontFamily: 'var(--font-ui)', fontSize: 13.5, flex: 1, transition: 'color 0.12s' },
  dot: { width: 4, height: 4, background: 'var(--accent)', borderRadius: '50%', boxShadow: '0 0 6px var(--accent)', flexShrink: 0 },
  footer: { padding: '10px 14px 16px', borderTop: '1px solid var(--border)' },
  statusRow: { display: 'flex', alignItems: 'center', gap: 7, marginBottom: 8 },
  pulse: { width: 6, height: 6, background: 'var(--accent)', borderRadius: '50%', flexShrink: 0, animation: 'pulse 2.5s ease-in-out infinite', boxShadow: '0 0 5px var(--accent)' },
  statusTxt: { fontFamily: 'var(--font-ui)', fontSize: 11, color: 'var(--text-secondary)' },
  sep: { height: 1, background: 'var(--border)', marginBottom: 8 },
  metaRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 },
  metaK: { fontFamily: 'var(--font-mono)', fontSize: 9.5, color: 'var(--text-muted)' },
  metaV: { fontFamily: 'var(--font-mono)', fontSize: 9.5, color: 'var(--text-secondary)' },
}
