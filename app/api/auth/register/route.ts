import { NextRequest } from 'next/server'
import bcrypt from 'bcryptjs'
import { sql, initDb, rows } from '@/lib/db'
import { createSessionToken, SESSION_COOKIE_NAME } from '@/lib/auth'
import type { SessionUser } from '@/lib/types'

export async function POST(req: NextRequest) {
  await initDb()
  const { name, email, password, role, class_name } = await req.json()

  if (!name || !email || !password) {
    return Response.json({ error: 'Vui lòng điền đầy đủ thông tin.' }, { status: 400 })
  }
  if (password.length < 6) {
    return Response.json({ error: 'Mật khẩu phải có ít nhất 6 ký tự.' }, { status: 400 })
  }

  const db = sql()
  const existing = rows(await db`SELECT id FROM users WHERE email = ${email} LIMIT 1`)
  if (existing.length > 0) {
    return Response.json({ error: 'Email đã được đăng ký.' }, { status: 409 })
  }

  const hashed = bcrypt.hashSync(password, 10)
  const safeRole = role === 'teacher' ? 'teacher' : 'student'

  const inserted = rows<{ id: number }>(await db`
    INSERT INTO users (name, email, password, role, class_name)
    VALUES (${name}, ${email}, ${hashed}, ${safeRole}, ${class_name ?? null})
    RETURNING id
  `)
  const id = inserted[0].id

  const sessionUser: SessionUser = { id, name, email, role: safeRole as 'student' | 'teacher' }
  const token = createSessionToken(sessionUser)

  const headers = new Headers()
  headers.set('Content-Type', 'application/json')
  headers.append('Set-Cookie', `${SESSION_COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 7}`)
  return new Response(JSON.stringify({ user: sessionUser }), { status: 201, headers })
}
