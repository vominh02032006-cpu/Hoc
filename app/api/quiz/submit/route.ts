import { NextRequest } from 'next/server'
import { getSession } from '@/lib/auth'
import { sql, initDb, rows } from '@/lib/db'
import { analyzeAnswers, buildRecommendation } from '@/lib/analyze'
import type { AttemptAnswer, Question } from '@/lib/types'

interface SubmitBody {
  subject: 'math' | 'english'
  answers: Record<number, string>
}

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  await initDb()
  const body: SubmitBody = await req.json()
  const { subject, answers } = body

  if (!subject || !answers) return Response.json({ error: 'Missing data' }, { status: 400 })

  const db = sql()
  const questionIds = Object.keys(answers).map(Number)

  // Fetch questions by ids
  const questions = await db`
    SELECT * FROM questions WHERE id = ANY(${questionIds})
  ` as Question[]

  let score = 0
  const attemptAnswers: AttemptAnswer[] = []
  // Keep full question data for GPT explanations
  const wrongQuestions: Question[] = []

  for (const q of questions) {
    const selected = answers[q.id]?.toUpperCase() ?? ''
    const is_correct = selected === q.correct_answer
    if (is_correct) score++
    attemptAnswers.push({ question_id: q.id, question_text: q.question_text, topic: q.topic, selected, correct: q.correct_answer, is_correct })
    if (!is_correct) wrongQuestions.push(q)
  }

  const total = questions.length
  const percentage = total > 0 ? Math.round((score / total) * 100) : 0

  // Save attempt
  const attemptResult = rows<{ id: number }>(await db`
    INSERT INTO quiz_attempts (user_id, subject, score, total, percentage)
    VALUES (${session.id}, ${subject}, ${score}, ${total}, ${percentage})
    RETURNING id
  `)
  const attemptId = attemptResult[0].id

  // Save answers one by one (neon doesn't support batch insert with tagged template easily)
  for (const a of attemptAnswers) {
    await db`
      INSERT INTO attempt_answers (attempt_id, question_id, question_text, topic, selected, correct, is_correct)
      VALUES (${attemptId}, ${a.question_id}, ${a.question_text}, ${a.topic}, ${a.selected}, ${a.correct}, ${a.is_correct})
    `
  }

  const topicStats = analyzeAnswers(attemptAnswers)
  const recommendation = buildRecommendation(topicStats, percentage)
  const wrongAnswers = attemptAnswers.filter(a => !a.is_correct)

  // Send full question details for wrong answers so GPT can explain properly
  const wrongAnswersFull = wrongAnswers.map(a => {
    const q = wrongQuestions.find(q => q.id === a.question_id)
    return {
      ...a,
      option_a: q?.option_a ?? '',
      option_b: q?.option_b ?? '',
      option_c: q?.option_c ?? '',
      option_d: q?.option_d ?? '',
      db_explanation: q?.explanation ?? '',
    }
  })

  return Response.json({ attempt_id: attemptId, score, total, percentage, answers: attemptAnswers, topic_stats: topicStats, recommendation, wrong_answers: wrongAnswersFull })
}
