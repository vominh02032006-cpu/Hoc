import { SESSION_COOKIE_NAME } from '@/lib/auth'

export async function POST() {
  const headers = new Headers()
  const secureAttribute = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  headers.append(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureAttribute}`
  )
  return new Response(JSON.stringify({ ok: true }), { status: 200, headers })
}
