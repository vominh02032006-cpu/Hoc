import { getSession } from '@/lib/auth'

export async function GET() {
  const session = await getSession()
  if (!session || session.role !== 'teacher') {
    return Response.json({ error: 'Forbidden' }, { status: 403 })
  }
  return Response.json({
    has_gemini: !!process.env.GEMINI_API_KEY,
    has_db: !!process.env.DATABASE_URL,
    gemini_prefix: process.env.GEMINI_API_KEY?.slice(0, 8) ?? 'NOT SET',
  })
}
