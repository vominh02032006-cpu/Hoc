import { NextRequest } from 'next/server'
import { getSession } from '@/lib/auth'
import { sql, initDb, rows } from '@/lib/db'

export async function GET() {
  const session = await getSession()
  if (!session || session.role !== 'teacher') {
    return Response.json({ error: 'Forbidden' }, { status: 403 })
  }
  await initDb()
  const db = sql()
  const questions = await db`SELECT * FROM questions ORDER BY grade NULLS LAST, subject, topic`
  return Response.json({ questions })
}

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session || session.role !== 'teacher') {
    return Response.json({ error: 'Forbidden' }, { status: 403 })
  }

  await initDb()
  const body = await req.json()
  const { grade, subject, topic, difficulty, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation } = body

  if (!subject || !topic || !question_text || !option_a || !option_b || !option_c || !option_d || !correct_answer) {
    return Response.json({ error: 'Thiếu thông tin câu hỏi.' }, { status: 400 })
  }
  if (grade !== 10 && grade !== 12) {
    return Response.json({ error: 'Vui lòng chọn khối 10 hoặc khối 12.' }, { status: 400 })
  }

  const db = sql()
  const inserted = rows<{ id: number }>(await db`
    INSERT INTO questions (grade, subject, topic, difficulty, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, created_by)
    VALUES (${grade}, ${subject}, ${topic}, ${difficulty ?? 'medium'}, ${question_text}, ${option_a}, ${option_b}, ${option_c}, ${option_d}, ${correct_answer.toUpperCase()}, ${explanation ?? ''}, ${session.id})
    RETURNING id
  `)
  return Response.json({ id: inserted[0].id }, { status: 201 })
}

export async function DELETE(req: NextRequest) {
  const session = await getSession()
  if (!session || session.role !== 'teacher') {
    return Response.json({ error: 'Forbidden' }, { status: 403 })
  }

  await initDb()
  const { id } = await req.json()
  if (!id) return Response.json({ error: 'Missing id' }, { status: 400 })

  const db = sql()
  await db`DELETE FROM questions WHERE id = ${id}`
  return Response.json({ ok: true })
}
