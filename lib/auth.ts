import { createHmac, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'
import type { SessionUser } from './types'

const SESSION_COOKIE = 'edu_session'
export const SESSION_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 7

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET || process.env.DATABASE_URL
  if (!secret) throw new Error('SESSION_SECRET or DATABASE_URL must be configured')
  return secret
}

function sign(payload: string): Buffer {
  return createHmac('sha256', getSessionSecret()).update(payload).digest()
}

export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies()
  const raw = cookieStore.get(SESSION_COOKIE)?.value
  if (!raw) return null

  const [payload, encodedSignature, ...extra] = raw.split('.')
  if (!payload || !encodedSignature || extra.length > 0) return null

  const signature = Buffer.from(encodedSignature, 'base64url')
  const expectedSignature = sign(payload)
  if (
    signature.length !== expectedSignature.length ||
    !timingSafeEqual(signature, expectedSignature)
  ) {
    return null
  }

  try {
    const parsed: unknown = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      !('id' in parsed) ||
      typeof parsed.id !== 'number' ||
      !Number.isSafeInteger(parsed.id) ||
      !('name' in parsed) ||
      typeof parsed.name !== 'string' ||
      !('email' in parsed) ||
      typeof parsed.email !== 'string' ||
      !('role' in parsed) ||
      (parsed.role !== 'student' && parsed.role !== 'teacher') ||
      !('exp' in parsed) ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= Math.floor(Date.now() / 1000)
    ) {
      return null
    }

    return { id: parsed.id, name: parsed.name, email: parsed.email, role: parsed.role }
  } catch {
    return null
  }
}

export function createSessionToken(user: SessionUser): string {
  const payload = Buffer.from(JSON.stringify({
    ...user,
    exp: Math.floor(Date.now() / 1000) + SESSION_COOKIE_MAX_AGE_SECONDS,
  })).toString('base64url')
  return `${payload}.${sign(payload).toString('base64url')}`
}

export const SESSION_COOKIE_NAME = SESSION_COOKIE
