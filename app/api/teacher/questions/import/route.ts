import { NextRequest } from 'next/server'
import { getSession } from '@/lib/auth'
import { sql, initDb } from '@/lib/db'

interface QuestionRow {
  subject: string
  topic: string
  difficulty: string
  question_text: string
  option_a: string
  option_b: string
  option_c: string
  option_d: string
  correct_answer: string
  explanation?: string
}

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session || session.role !== 'teacher') {
    return Response.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { questions, grade } = await req.json() as { questions: QuestionRow[]; grade: number }

  if (!questions?.length) {
    return Response.json({ error: 'Không có dữ liệu.' }, { status: 400 })
  }
  if (grade !== 10 && grade !== 12) {
    return Response.json({ error: 'Vui lòng chọn khối 10 hoặc khối 12 để nhập câu hỏi.' }, { status: 400 })
  }

  // Validate
  const errors: string[] = []
  const valid: QuestionRow[] = []

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i]
    const row = i + 2 // +2 vì row 1 là header

    if (!q.subject || !['math', 'english'].includes(q.subject.toLowerCase().trim())) {
      errors.push(`Dòng ${row}: subject phải là "math" hoặc "english"`)
      continue
    }
    if (!q.topic?.trim()) { errors.push(`Dòng ${row}: thiếu topic`); continue }
    if (!q.question_text?.trim()) { errors.push(`Dòng ${row}: thiếu câu hỏi`); continue }
    if (!q.option_a?.trim() || !q.option_b?.trim() || !q.option_c?.trim() || !q.option_d?.trim()) {
      errors.push(`Dòng ${row}: thiếu đáp án A/B/C/D`)
      continue
    }
    const ans = q.correct_answer?.toUpperCase().trim()
    if (!['A', 'B', 'C', 'D'].includes(ans)) {
      errors.push(`Dòng ${row}: correct_answer phải là A, B, C hoặc D`)
      continue
    }

    const diff = q.difficulty?.toLowerCase().trim()
    valid.push({
      subject: q.subject.toLowerCase().trim(),
      topic: q.topic.trim(),
      difficulty: ['easy','medium','hard'].includes(diff) ? diff : 'medium',
      question_text: q.question_text.trim(),
      option_a: q.option_a.trim(),
      option_b: q.option_b.trim(),
      option_c: q.option_c.trim(),
      option_d: q.option_d.trim(),
      correct_answer: ans,
      explanation: q.explanation?.trim() ?? '',
    })
  }

  if (valid.length === 0) {
    return Response.json({ error: 'Không có dòng hợp lệ.', errors }, { status: 400 })
  }

  await initDb()
  const db = sql()

  for (const q of valid) {
    await db`
      INSERT INTO questions (grade, subject, topic, difficulty, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, created_by)
      VALUES (${grade}, ${q.subject}, ${q.topic}, ${q.difficulty}, ${q.question_text}, ${q.option_a}, ${q.option_b}, ${q.option_c}, ${q.option_d}, ${q.correct_answer}, ${q.explanation}, ${session.id})
    `
  }

  return Response.json({
    inserted: valid.length,
    skipped: questions.length - valid.length,
    errors,
  })
}
