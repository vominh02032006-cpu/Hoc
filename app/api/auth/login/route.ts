import { NextRequest } from 'next/server'
import bcrypt from 'bcryptjs'
import { sql, initDb, rows } from '@/lib/db'
import {
  createSessionToken,
  SESSION_COOKIE_MAX_AGE_SECONDS,
  SESSION_COOKIE_NAME,
} from '@/lib/auth'
import type { SessionUser } from '@/lib/types'

export async function POST(req: NextRequest) {
  await initDb()
  const { email, password } = await req.json()

  if (!email || !password) {
    return Response.json({ error: 'Email và mật khẩu không được để trống.' }, { status: 400 })
  }

  const db = sql()
  const result = await db`SELECT id, name, email, password, role FROM users WHERE email = ${email} LIMIT 1`
  const user = rows<{ id: number; name: string; email: string; password: string; role: string }>(result)[0]

  if (!user || !bcrypt.compareSync(password, user.password)) {
    return Response.json({ error: 'Email hoặc mật khẩu không đúng.' }, { status: 401 })
  }

  const sessionUser: SessionUser = { id: user.id, name: user.name, email: user.email, role: user.role as 'student' | 'teacher' }
  const token = createSessionToken(sessionUser)

  const headers = new Headers()
  headers.set('Content-Type', 'application/json')
  const secureAttribute = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  headers.append(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_COOKIE_MAX_AGE_SECONDS}${secureAttribute}`,
  )
  return new Response(JSON.stringify({ user: sessionUser }), { status: 200, headers })
}
