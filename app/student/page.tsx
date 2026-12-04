import { getSession } from '@/lib/auth'
import { sql, initDb } from '@/lib/db'
import Link from 'next/link'
import type { QuizAttempt } from '@/lib/types'

export default async function StudentDashboard() {
  const session = await getSession()
  if (!session) return null
  await initDb()
  const db = sql()
  const attempts = await db`
    SELECT * FROM quiz_attempts WHERE user_id = ${session.id} ORDER BY completed_at DESC LIMIT 6
  ` as QuizAttempt[]
  const m = attempts.filter(a => a.subject === 'math')
  const e = attempts.filter(a => a.subject === 'english')
  const mathAvg = m.length ? Math.round(m.reduce((s, a) => s + a.percentage, 0) / m.length) : null
  const engAvg = e.length ? Math.round(e.reduce((s, a) => s + a.percentage, 0) / e.length) : null

  const now = new Date()
  const h = now.getHours()
  const greeting = h < 12 ? 'Chào buổi sáng' : h < 18 ? 'Chào buổi chiều' : 'Chào buổi tối'

  return (
    <div className="max-w-2xl mx-auto space-y-6">

      {/* Greeting banner */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-2xl p-5 text-white shadow-lg shadow-blue-200">
        <p className="text-blue-200 text-sm mb-0.5">{greeting} 👋</p>
        <h1 className="text-xl font-extrabold mb-3">{session.name}</h1>
        <p className="text-blue-100 text-sm">Hôm nay bạn muốn ôn tập môn nào?</p>
      </div>

      {/* Subject cards */}
      <div>
        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Môn học</p>
        <div className="grid grid-cols-2 gap-3">
          <Link href="/student/quiz/math"
            className="group relative overflow-hidden bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg hover:border-blue-200 hover:-translate-y-0.5 transition-all p-5 active:scale-[0.98]">
            <div className="absolute -right-3 -bottom-3 text-7xl opacity-5 select-none">📐</div>
            <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center text-2xl mb-3">📐</div>
            <p className="font-extrabold text-gray-900 text-sm">Toán học</p>
            <p className="text-gray-400 text-xs mt-0.5">Đại số · Hình học</p>
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
              <span className="text-xs text-gray-400">Trung bình</span>
              <span className={`text-sm font-extrabold ${mathAvg !== null ? (mathAvg >= 70 ? 'text-emerald-600' : mathAvg >= 40 ? 'text-amber-500' : 'text-red-500') : 'text-gray-300'}`}>
                {mathAvg !== null ? `${mathAvg}%` : '—'}
              </span>
            </div>
          </Link>

          <Link href="/student/quiz/english"
            className="group relative overflow-hidden bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg hover:border-emerald-200 hover:-translate-y-0.5 transition-all p-5 active:scale-[0.98]">
            <div className="absolute -right-3 -bottom-3 text-7xl opacity-5 select-none">📝</div>
            <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center text-2xl mb-3">📝</div>
            <p className="font-extrabold text-gray-900 text-sm">Tiếng Anh</p>
            <p className="text-gray-400 text-xs mt-0.5">Grammar · Vocab</p>
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
              <span className="text-xs text-gray-400">Trung bình</span>
              <span className={`text-sm font-extrabold ${engAvg !== null ? (engAvg >= 70 ? 'text-emerald-600' : engAvg >= 40 ? 'text-amber-500' : 'text-red-500') : 'text-gray-300'}`}>
                {engAvg !== null ? `${engAvg}%` : '—'}
              </span>
            </div>
          </Link>
        </div>
      </div>

      {/* Stats */}
      {attempts.length > 0 && (
        <div>
          <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Tổng quan</p>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Bài đã làm', value: attempts.length, unit: 'bài', color: 'text-blue-600' },
              { label: 'TB Toán', value: mathAvg ?? '—', unit: mathAvg ? '%' : '', color: mathAvg ? (mathAvg >= 70 ? 'text-emerald-600' : mathAvg >= 40 ? 'text-amber-500' : 'text-red-500') : 'text-gray-300' },
              { label: 'TB Anh', value: engAvg ?? '—', unit: engAvg ? '%' : '', color: engAvg ? (engAvg >= 70 ? 'text-emerald-600' : engAvg >= 40 ? 'text-amber-500' : 'text-red-500') : 'text-gray-300' },
            ].map(s => (
              <div key={s.label} className="bg-white rounded-xl border border-gray-100 shadow-sm p-3.5 text-center">
                <p className={`text-2xl font-extrabold ${s.color}`}>{s.value}<span className="text-xs font-normal text-gray-400">{s.unit}</span></p>
                <p className="text-xs text-gray-400 mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent attempts */}
      {attempts.length > 0 ? (
        <div>
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Lịch sử gần đây</p>
            <Link href="/student/progress" className="text-xs text-blue-600 font-bold hover:underline">Xem tất cả →</Link>
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            {attempts.map((a, i) => (
              <div key={a.id} className={`flex items-center justify-between px-4 py-3.5 hover:bg-gray-50 transition-colors ${i > 0 ? 'border-t border-gray-50' : ''}`}>
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0 ${a.subject === 'math' ? 'bg-blue-100' : 'bg-emerald-100'}`}>
                    {a.subject === 'math' ? '📐' : '📝'}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-800">{a.subject === 'math' ? 'Toán học' : 'Tiếng Anh'}</p>
                    <p className="text-xs text-gray-400">{new Date(a.completed_at).toLocaleDateString('vi-VN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`text-base font-extrabold ${a.percentage >= 70 ? 'text-emerald-600' : a.percentage >= 40 ? 'text-amber-500' : 'text-red-500'}`}>{a.percentage}%</p>
                  <p className="text-xs text-gray-400">{a.score}/{a.total} câu</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-10 text-center">
          <div className="w-16 h-16 bg-orange-100 rounded-2xl flex items-center justify-center text-4xl mx-auto mb-4">🚀</div>
          <p className="font-extrabold text-gray-900 mb-1">Bắt đầu hành trình học tập!</p>
          <p className="text-gray-400 text-sm mb-6">Chọn một môn học để làm bài kiểm tra đầu tiên.</p>
          <div className="flex gap-3 justify-center">
            <Link href="/student/quiz/math" className="px-5 py-2.5 bg-blue-600 text-white text-sm font-bold rounded-xl hover:bg-blue-700 transition-colors justify-center shadow-sm shadow-blue-200">
              📐 Toán học
            </Link>
            <Link href="/student/quiz/english" className="px-5 py-2.5 bg-emerald-600 text-white text-sm font-bold rounded-xl hover:bg-emerald-700 transition-colors justify-center shadow-sm shadow-emerald-200">
              📝 Tiếng Anh
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
