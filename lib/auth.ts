import { cookies } from 'next/headers'
import type { SessionUser } from './types'

const SESSION_COOKIE = 'edu_session'

export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies()
  const raw = cookieStore.get(SESSION_COOKIE)?.value
  if (!raw) return null
  try {
    const parsed = JSON.parse(Buffer.from(raw, 'base64').toString('utf8'))
    if (!parsed?.id || !parsed?.email) return null
    return parsed as SessionUser
  } catch {
    return null
  }
}

export function createSessionToken(user: SessionUser): string {
  return Buffer.from(JSON.stringify(user)).toString('base64')
}

export const SESSION_COOKIE_NAME = SESSION_COOKIE
