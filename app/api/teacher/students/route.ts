import { NextRequest } from 'next/server'
import { getSession } from '@/lib/auth'
import bcrypt from 'bcryptjs'
import { sql, initDb, rows } from '@/lib/db'

interface StudentProfile {
  id: number
  name: string
  email: string
  class_name: string | null
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

async function readBody(req: NextRequest): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await req.json()
    if (typeof body !== 'object' || body === null || Array.isArray(body)) return null
    return body as Record<string, unknown>
  } catch {
    return null
  }
}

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

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session || session.role !== 'teacher') {
    return Response.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await readBody(req)
  if (!body) return Response.json({ error: 'Thông tin không hợp lệ.' }, { status: 400 })

  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body.password === 'string' ? body.password : ''
  const className = typeof body.class_name === 'string' ? body.class_name.trim() : ''

  if (!name || name.length > 120 || !email || email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return Response.json({ error: 'Vui lòng nhập họ tên và email hợp lệ.' }, { status: 400 })
  }
  if (password.length < 6 || password.length > 128) {
    return Response.json({ error: 'Mật khẩu phải có từ 6 đến 128 ký tự.' }, { status: 400 })
  }
  if (className.length > 80) {
    return Response.json({ error: 'Tên lớp không được dài quá 80 ký tự.' }, { status: 400 })
  }

  await initDb()
  const db = sql()
  const existing = rows<{ id: number }>(await db`
    SELECT id FROM users WHERE LOWER(email) = ${email} LIMIT 1
  `)
  if (existing.length > 0) {
    return Response.json({ error: 'Email này đã được đăng ký.' }, { status: 409 })
  }

  const hashedPassword = await bcrypt.hash(password, 10)
  const inserted = rows<StudentProfile>(await db`
    INSERT INTO users (name, email, password, role, class_name)
    VALUES (${name}, ${email}, ${hashedPassword}, 'student', ${className || null})
    RETURNING id, name, email, class_name
  `)
  const student = inserted[0]
  if (!student) throw new Error('Tạo tài khoản học sinh không thành công.')

  return Response.json({
    student: { ...student, total_attempts: 0, avg_score: null, last_active: null },
  }, { status: 201 })
}

export async function PATCH(req: NextRequest) {
  const session = await getSession()
  if (!session || session.role !== 'teacher') {
    return Response.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await readBody(req)
  if (!body) return Response.json({ error: 'Thông tin không hợp lệ.' }, { status: 400 })

  const id = Number(body.id)
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const className = typeof body.class_name === 'string' ? body.class_name.trim() : ''

  if (!Number.isSafeInteger(id) || id < 1) {
    return Response.json({ error: 'Tài khoản học sinh không hợp lệ.' }, { status: 400 })
  }
  if (!name || name.length > 120 || !email || email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return Response.json({ error: 'Vui lòng nhập họ tên và email hợp lệ.' }, { status: 400 })
  }
  if (className.length > 80) {
    return Response.json({ error: 'Tên lớp không được dài quá 80 ký tự.' }, { status: 400 })
  }

  await initDb()
  const db = sql()
  const duplicate = rows<{ id: number }>(await db`
    SELECT id FROM users
    WHERE LOWER(email) = ${email} AND id <> ${id}
    LIMIT 1
  `)
  if (duplicate.length > 0) {
    return Response.json({ error: 'Email này đã được tài khoản khác sử dụng.' }, { status: 409 })
  }

  const updated = rows<StudentProfile>(await db`
    UPDATE users
    SET name = ${name}, email = ${email}, class_name = ${className || null}
    WHERE id = ${id} AND role = 'student'
    RETURNING id, name, email, class_name
  `)
  if (!updated[0]) {
    return Response.json({ error: 'Không tìm thấy tài khoản học sinh.' }, { status: 404 })
  }

  return Response.json({ student: updated[0] })
}

export async function DELETE(req: NextRequest) {
  const session = await getSession()
  if (!session || session.role !== 'teacher') {
    return Response.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await readBody(req)
  if (!body) return Response.json({ error: 'Thông tin không hợp lệ.' }, { status: 400 })

  const id = Number(body.id)
  if (!Number.isSafeInteger(id) || id < 1) {
    return Response.json({ error: 'Tài khoản học sinh không hợp lệ.' }, { status: 400 })
  }

  await initDb()
  const db = sql()
  const deleted = rows<{ id: number }>(await db`
    WITH target AS MATERIALIZED (
      SELECT id FROM users WHERE id = ${id} AND role = 'student'
    ),
    deleted_answers AS (
      DELETE FROM attempt_answers
      WHERE attempt_id IN (
        SELECT qa.id
        FROM quiz_attempts qa
        JOIN target ON target.id = qa.user_id
      )
      RETURNING id
    ),
    deleted_attempts AS (
      DELETE FROM quiz_attempts
      WHERE user_id IN (SELECT id FROM target)
      RETURNING id
    )
    DELETE FROM users
    WHERE id IN (SELECT id FROM target) AND role = 'student'
    RETURNING id
  `)
  if (!deleted[0]) {
    return Response.json({ error: 'Không tìm thấy tài khoản học sinh.' }, { status: 404 })
  }

  return Response.json({ ok: true })
}
