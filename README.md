# 🚑 StudyBuddy — EMT Exam Prep App

A full-featured AI-powered study app for EMT certification exam preparation.
Built with React + Vite, Groq AI (llama3-70b), and Supabase.

## Features
- 📖 **41 Chapters** — Browse and study all EMT textbook chapters
- ✨ **AI Summaries** — One-click chapter summaries powered by Groq
- 💬 **AI Chat** — Ask questions about any chapter
- 🃏 **Flashcards** — AI generates targeted flashcard sets per chapter
- 📝 **Quizzes** — Scenario-based multiple choice questions with explanations
- 📊 **Progress Tracking** — Chapter completion, quiz history, score trends

---

## Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Set Up Supabase Database
1. Go to your Supabase project: https://ywwxfiwowpvynflmabpq.supabase.co
2. Open the **SQL Editor**
3. Copy the contents of `supabase_schema.sql` and run it
4. This creates all required tables

### 3. Run the App
```bash
npm run dev
```

Open http://localhost:5173

---

## Tech Stack
- **Frontend**: React 18, React Router 6, Vite 5
- **AI**: Groq API (llama3-70b-8192)
- **Database**: Supabase (PostgreSQL)
- **Fonts**: Outfit + IBM Plex Sans + IBM Plex Mono
- **Style**: Pure CSS-in-JS (no UI library)

## Project Structure
```
src/
├── App.jsx                    # Root with routing
├── main.jsx                   # Entry point
├── index.css                  # Global design system
├── components/
│   ├── Sidebar.jsx            # Navigation sidebar
│   ├── Dashboard.jsx          # Overview + chapter grid
│   ├── ChapterView.jsx        # Chapter list + detail + AI chat
│   ├── Flashcards.jsx         # Generate + study flashcards
│   ├── Quiz.jsx               # Generate + take + review quizzes
│   └── Progress.jsx           # Progress tracking + charts
├── lib/
│   ├── groq.js                # Groq API integration
│   └── supabase.js            # Supabase client + queries
└── data/
    └── chapters.js            # All 41 chapter excerpts (auto-generated)
```
