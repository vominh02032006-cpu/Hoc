import { getSession } from '@/lib/auth'
import { sql, initDb } from '@/lib/db'
import StudentsClient from './_components/StudentsClient'

interface StudentRow {
  id: number
  name: string
  email: string
  class_name: string | null
  total_attempts: number
  avg_score: number | null
  last_active: string | Date | null
}

export default async function StudentsPage() {
  const session = await getSession()
  if (!session) return null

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
    ORDER BY avg_score ASC NULLS LAST
  ` as StudentRow[]

  const initialStudents = students.map(student => ({
    ...student,
    last_active: student.last_active ? new Date(student.last_active).toISOString() : null,
  }))

  return <StudentsClient initialStudents={initialStudents} />
}
