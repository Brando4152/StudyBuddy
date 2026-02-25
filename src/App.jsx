import React from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import Sidebar from './components/Sidebar.jsx'
import Dashboard from './components/Dashboard.jsx'
import { ChapterList, ChapterView } from './components/ChapterView.jsx'
import Flashcards from './components/Flashcards.jsx'
import Quiz from './components/Quiz.jsx'
import Progress from './components/Progress.jsx'

export default function App() {
  const location = useLocation()

  return (
    <div style={{
      display: 'flex',
      height: '100vh',
      width: '100vw',
      overflow: 'hidden',
      background: 'var(--bg-base)',
    }}>
      <div className="sidebar-el" style={{ flexShrink: 0 }}>
        <Sidebar />
      </div>
      <main style={{
        flex: 1,
        overflowY: 'auto',
        overflowX: 'hidden',
        minWidth: 0,
        width: '100%',
      }}>
        <div key={location.pathname} style={{ minHeight: '100%', animation: 'fadeUp 0.3s ease both' }}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/chapters" element={<ChapterList />} />
            <Route path="/chapters/:id" element={<ChapterView />} />
            <Route path="/flashcards" element={<Flashcards />} />
            <Route path="/quiz" element={<Quiz />} />
            <Route path="/progress" element={<Progress />} />
          </Routes>
        </div>
      </main>
    </div>
  )
}
