import { getSession } from '@/lib/auth'
import { sql, initDb } from '@/lib/db'
import { analyzeAnswers, buildRecommendation } from '@/lib/analyze'
import Link from 'next/link'
import type { QuizAttempt, AttemptAnswer } from '@/lib/types'

type DbAttemptAnswer = Omit<AttemptAnswer, 'is_correct'> & { is_correct: boolean }

export default async function ProgressPage() {
  const session = await getSession()
  if (!session) return null

  await initDb()
  const db = sql()

  const rawAttempts = await db`
    SELECT * FROM quiz_attempts WHERE user_id = ${session.id} ORDER BY completed_at DESC LIMIT 20
  ` as Omit<QuizAttempt, 'answers'>[]

  const allAnswers = await db`
    SELECT aa.* FROM attempt_answers aa
    JOIN quiz_attempts qa ON qa.id = aa.attempt_id
    WHERE qa.user_id = ${session.id}
  ` as DbAttemptAnswer[]

  const topicStats = analyzeAnswers(allAnswers)

  const avgPct = rawAttempts.length > 0
    ? Math.round(rawAttempts.reduce((s, a) => s + a.percentage, 0) / rawAttempts.length) : 0

  const recommendation = buildRecommendation(topicStats, avgPct)

  const mathAttempts = rawAttempts.filter(a => a.subject === 'math')
  const engAttempts = rawAttempts.filter(a => a.subject === 'english')
  const mathAvg = mathAttempts.length ? Math.round(mathAttempts.reduce((s, a) => s + a.percentage, 0) / mathAttempts.length) : 0
  const engAvg = engAttempts.length ? Math.round(engAttempts.reduce((s, a) => s + a.percentage, 0) / engAttempts.length) : 0

  if (rawAttempts.length === 0) {
    return (
      <div className="text-center py-20">
        <div className="text-5xl mb-4">📊</div>
        <p className="text-lg font-medium text-slate-900 mb-2">Chưa có dữ liệu tiến độ</p>
        <p className="text-slate-500 mb-6">Hãy làm bài kiểm tra đầu tiên để xem tiến độ học tập.</p>
        <Link href="/student/quiz/math" className="px-6 py-3 bg-blue-700 text-white rounded-xl font-medium hover:bg-blue-800 transition-colors">
          Làm bài ngay
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Tiến độ học tập</h1>
        <p className="text-slate-500 mt-1">Tổng hợp kết quả của {session.name}</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Bài đã làm', value: rawAttempts.length, unit: 'bài' },
          { label: 'Điểm TB chung', value: avgPct, unit: '%' },
          { label: 'TB Toán', value: mathAvg, unit: '%' },
          { label: 'TB Tiếng Anh', value: engAvg, unit: '%' },
        ].map(c => (
          <div key={c.label} className="bg-white rounded-xl border border-slate-200 p-4 text-center">
            <p className="text-2xl font-bold text-slate-900">{c.value}<span className="text-sm font-normal text-slate-400 ml-1">{c.unit}</span></p>
            <p className="text-xs text-slate-500 mt-1">{c.label}</p>
          </div>
        ))}
      </div>

      <div className={`border rounded-2xl p-5 ${
        recommendation.level === 'advance' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' :
        recommendation.level === 'keep_practicing' ? 'bg-amber-50 border-amber-200 text-amber-800' :
        'bg-red-50 border-red-200 text-red-800'
      }`}>
        <p className="font-semibold mb-2">
          {recommendation.level === 'advance' ? '🚀' : recommendation.level === 'keep_practicing' ? '💪' : '🔄'}{' '}
          Gợi ý học tập
        </p>
        <p className="text-sm">{recommendation.message}</p>
        {recommendation.weak_topics.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="text-xs font-medium">Cần ôn:</span>
            {recommendation.weak_topics.map(t => (
              <span key={t} className="text-xs bg-white/60 px-2 py-0.5 rounded">{t}</span>
            ))}
          </div>
        )}
      </div>

      {topicStats.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h2 className="font-semibold text-slate-900 mb-4">📊 Phân tích theo chủ đề</h2>
          <div className="space-y-4">
            {topicStats.sort((a, b) => a.percentage - b.percentage).map(t => (
              <div key={t.topic}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-slate-700">{t.topic}</span>
                  <span className={`font-medium ${t.percentage >= 70 ? 'text-emerald-600' : t.percentage >= 40 ? 'text-amber-600' : 'text-red-600'}`}>
                    {t.percentage}% ({t.correct}/{t.total})
                  </span>
                </div>
                <div className="bg-slate-100 rounded-full h-2.5">
                  <div className={`h-2.5 rounded-full transition-all ${t.percentage >= 70 ? 'bg-emerald-500' : t.percentage >= 40 ? 'bg-amber-500' : 'bg-red-500'}`}
                    style={{ width: `${t.percentage}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-100">
          <h2 className="font-semibold text-slate-900">📋 Lịch sử làm bài</h2>
        </div>
        <div className="divide-y divide-slate-100">
          {rawAttempts.map(a => (
            <div key={a.id} className="px-5 py-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-xl">{a.subject === 'math' ? '📐' : '📝'}</span>
                <div>
                  <p className="text-sm font-medium text-slate-900">{a.subject === 'math' ? 'Toán' : 'Tiếng Anh'}</p>
                  <p className="text-xs text-slate-400">{new Date(a.completed_at).toLocaleDateString('vi-VN', { dateStyle: 'medium' })}</p>
                </div>
              </div>
              <div className="text-right">
                <span className={`text-base font-bold ${a.percentage >= 70 ? 'text-emerald-600' : a.percentage >= 40 ? 'text-amber-600' : 'text-red-600'}`}>{a.percentage}%</span>
                <p className="text-xs text-slate-400">{a.score}/{a.total}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
