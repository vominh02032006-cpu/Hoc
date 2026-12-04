import { getSession } from '@/lib/auth'
import { sql, initDb } from '@/lib/db'

export async function GET() {
  const session = await getSession()
  if (!session || session.role !== 'teacher') {
    return Response.json({ error: 'Forbidden' }, { status: 403 })
  }

  await initDb()
  const db = sql()
  const students = await db`
    SELECT u.id, u.name, u.email, u.class_name,
      COUNT(qa.id)::int as total_attempts,
      ROUND(AVG(qa.percentage)::numeric, 1)::float as avg_score,
      MAX(qa.completed_at) as last_active
    FROM users u
    LEFT JOIN quiz_attempts qa ON qa.user_id = u.id
    WHERE u.role = 'student'
    GROUP BY u.id
    ORDER BY u.name
  `
  return Response.json({ students })
}
