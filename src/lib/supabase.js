import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

// ─── Chapter Progress ────────────────────────────────────────────
export async function getProgress() {
  const { data } = await supabase.from('chapter_progress').select('*')
  return data || []
}

export async function upsertProgress(chapterNumber, updates) {
  const { data } = await supabase
    .from('chapter_progress')
    .upsert({ chapter_number: chapterNumber, ...updates, updated_at: new Date().toISOString() }, { onConflict: 'chapter_number' })
    .select()
  return data
}

// ─── Flashcard Sets ──────────────────────────────────────────────
export async function getFlashcardSets() {
  const { data } = await supabase
    .from('flashcard_sets')
    .select('*, flashcards(count)')
    .order('created_at', { ascending: false })
  return data || []
}

export async function createFlashcardSet(chapterNumber, title, cards) {
  const { data: setData, error } = await supabase
    .from('flashcard_sets')
    .insert({ chapter_number: chapterNumber, title })
    .select()
    .single()
  if (error) throw error

  const cardsToInsert = cards.map(c => ({
    set_id: setData.id,
    chapter_number: chapterNumber,
    front: c.front,
    back: c.back,
    difficulty: 0
  }))

  const { error: cardsError } = await supabase.from('flashcards').insert(cardsToInsert)
  if (cardsError) throw cardsError
  return setData
}

export async function getFlashcards(setId) {
  const { data } = await supabase.from('flashcards').select('*').eq('set_id', setId).order('created_at')
  return data || []
}

export async function updateFlashcardDifficulty(cardId, difficulty) {
  await supabase.from('flashcards').update({ difficulty, last_reviewed: new Date().toISOString() }).eq('id', cardId)
}

export async function deleteFlashcardSet(setId) {
  await supabase.from('flashcard_sets').delete().eq('id', setId)
}

// ─── Quiz Sessions ───────────────────────────────────────────────
export async function createQuizSession(chapterNumber) {
  const { data, error } = await supabase
    .from('quiz_sessions')
    .insert({ chapter_number: chapterNumber, completed: false })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function saveQuizResults(sessionId, score, total, questions) {
  const pct = Math.round((score / total) * 100)
  await supabase.from('quiz_sessions').update({ score, total, percentage: pct, completed: true }).eq('id', sessionId)
  const rows = questions.map(q => ({
    session_id: sessionId,
    question: q.question,
    options: q.options,
    correct_answer: q.correct_answer,
    user_answer: q.user_answer || null,
    is_correct: q.user_answer === q.correct_answer,
    explanation: q.explanation || null
  }))
  await supabase.from('quiz_questions').insert(rows)
}

export async function getQuizHistory() {
  const { data } = await supabase
    .from('quiz_sessions')
    .select('*')
    .eq('completed', true)
    .order('created_at', { ascending: false })
    .limit(20)
  return data || []
}
