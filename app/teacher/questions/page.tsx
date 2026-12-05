import { getSession } from '@/lib/auth'
import { sql, initDb } from '@/lib/db'
import QuestionsClient from './_components/QuestionsClient'
import type { Question } from '@/lib/types'

export default async function QuestionsPage() {
  const session = await getSession()
  if (!session) return null

  await initDb()
  const db = sql()
  const questions = await db`SELECT * FROM questions ORDER BY grade NULLS LAST, subject, topic` as Question[]

  return <QuestionsClient initialQuestions={questions} />
}
