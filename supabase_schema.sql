-- ============================================================
-- StudyBuddy — Supabase Schema
-- Run this in your Supabase SQL Editor
-- ============================================================

-- Chapter progress tracking
CREATE TABLE IF NOT EXISTS chapter_progress (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  chapter_number int NOT NULL UNIQUE,
  completed boolean DEFAULT false,
  last_studied timestamptz,
  study_count int DEFAULT 0,
  updated_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Flashcard sets (one per generation run)
CREATE TABLE IF NOT EXISTS flashcard_sets (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  chapter_number int NOT NULL,
  title text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Individual flashcards
CREATE TABLE IF NOT EXISTS flashcards (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  set_id uuid REFERENCES flashcard_sets(id) ON DELETE CASCADE,
  chapter_number int NOT NULL,
  front text NOT NULL,
  back text NOT NULL,
  difficulty int DEFAULT 0,  -- 0=new, 1=easy, 2=medium, 3=hard
  last_reviewed timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Quiz sessions
CREATE TABLE IF NOT EXISTS quiz_sessions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  chapter_number int,
  score int DEFAULT 0,
  total int DEFAULT 0,
  percentage float DEFAULT 0,
  completed boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Quiz question results
CREATE TABLE IF NOT EXISTS quiz_questions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id uuid REFERENCES quiz_sessions(id) ON DELETE CASCADE,
  question text NOT NULL,
  options jsonb NOT NULL,
  correct_answer text NOT NULL,
  user_answer text,
  is_correct boolean DEFAULT false,
  explanation text,
  created_at timestamptz DEFAULT now()
);

-- ============================================================
-- Enable Row Level Security (optional - open for now)
-- ============================================================
ALTER TABLE chapter_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE flashcard_sets ENABLE ROW LEVEL SECURITY;
ALTER TABLE flashcards ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_questions ENABLE ROW LEVEL SECURITY;

-- Allow all operations (single user app - no auth needed)
CREATE POLICY "Allow all" ON chapter_progress FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON flashcard_sets FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON flashcards FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON quiz_sessions FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON quiz_questions FOR ALL USING (true) WITH CHECK (true);
