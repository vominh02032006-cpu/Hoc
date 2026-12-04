import { getSession } from '@/lib/auth'
import { sql, initDb } from '@/lib/db'
import type { Question } from '@/lib/types'

export async function GET(_req: Request, ctx: RouteContext<'/api/quiz/[subject]'>) {
  const session = await getSession()
  if (!session) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const { subject } = await ctx.params
  if (subject !== 'math' && subject !== 'english') {
    return Response.json({ error: 'Invalid subject' }, { status: 400 })
  }

  await initDb()
  const db = sql()
  const questions = await db`
    SELECT * FROM questions WHERE subject = ${subject} ORDER BY RANDOM() LIMIT 10
  ` as Question[]

  const safe = questions.map(({ correct_answer: _, explanation: __, ...q }) => q)
  return Response.json({ questions: safe })
}
