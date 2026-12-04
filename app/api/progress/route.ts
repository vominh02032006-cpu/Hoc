import { getSession } from '@/lib/auth'
import { sql, initDb } from '@/lib/db'
import { analyzeAnswers, buildRecommendation } from '@/lib/analyze'
import type { AttemptAnswer, QuizAttempt } from '@/lib/types'

type DbAttemptAnswer = Omit<AttemptAnswer, 'is_correct'> & { is_correct: boolean }

export async function GET() {
  const session = await getSession()
  if (!session) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  await initDb()
  const db = sql()

  const rawAttempts = await db`
    SELECT * FROM quiz_attempts WHERE user_id = ${session.id} ORDER BY completed_at DESC LIMIT 10
  ` as Omit<QuizAttempt, 'answers'>[]

  const attempts: QuizAttempt[] = await Promise.all(rawAttempts.map(async attempt => {
    const answers = await db`SELECT * FROM attempt_answers WHERE attempt_id = ${attempt.id}` as DbAttemptAnswer[]
    return { ...attempt, answers }
  }))

  const allAnswers = await db`
    SELECT aa.* FROM attempt_answers aa
    JOIN quiz_attempts qa ON qa.id = aa.attempt_id
    WHERE qa.user_id = ${session.id}
  ` as DbAttemptAnswer[]

  const topicStats = analyzeAnswers(allAnswers)

  const avgPct = attempts.length > 0
    ? Math.round(attempts.reduce((s, a) => s + a.percentage, 0) / attempts.length) : 0

  const recommendation = buildRecommendation(topicStats, avgPct)

  const mathAttempts = attempts.filter(a => a.subject === 'math')
  const engAttempts = attempts.filter(a => a.subject === 'english')
  const math_avg = mathAttempts.length ? Math.round(mathAttempts.reduce((s, a) => s + a.percentage, 0) / mathAttempts.length) : 0
  const english_avg = engAttempts.length ? Math.round(engAttempts.reduce((s, a) => s + a.percentage, 0) / engAttempts.length) : 0

  return Response.json({ recent_attempts: attempts, topic_stats: topicStats, recommendation, math_avg, english_avg })
}
