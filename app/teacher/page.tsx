import { getSession } from '@/lib/auth'
import { sql, initDb, rows } from '@/lib/db'
import Link from 'next/link'

export default async function TeacherDashboard() {
  const session = await getSession()
  if (!session) return null

  await initDb()
  const db = sql()

  const statsRows = await db`
    SELECT
      (SELECT COUNT(*)::int FROM users WHERE role = 'student') as total_students,
      (SELECT COUNT(*)::int FROM quiz_attempts) as total_attempts,
      (SELECT COUNT(*)::int FROM questions) as total_questions,
      (SELECT ROUND(AVG(percentage)::numeric, 1)::float FROM quiz_attempts) as overall_avg
  `
  const stats = rows<{ total_students: number; total_attempts: number; total_questions: number; overall_avg: number | null }>(statsRows)[0]

  const recentActivity = await db`
    SELECT u.name, u.class_name, qa.subject, qa.percentage, qa.completed_at
    FROM quiz_attempts qa
    JOIN users u ON u.id = qa.user_id
    ORDER BY qa.completed_at DESC
    LIMIT 8
  ` as { name: string; class_name: string | null; subject: string; percentage: number; completed_at: string }[]

  const weakStudents = await db`
    SELECT u.name, u.class_name, ROUND(AVG(qa.percentage)::numeric, 1)::float as avg_score
    FROM quiz_attempts qa
    JOIN users u ON u.id = qa.user_id
    GROUP BY u.id, u.name, u.class_name
    HAVING AVG(qa.percentage) < 50
    ORDER BY avg_score ASC
    LIMIT 5
  ` as { name: string; class_name: string | null; avg_score: number }[]

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Bảng điều khiển giáo viên</h1>
        <p className="text-slate-500 mt-1">Chào mừng, {session.name}</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Học sinh', value: stats.total_students, icon: '👥' },
          { label: 'Bài đã làm', value: stats.total_attempts, icon: '📝' },
          { label: 'Câu hỏi', value: stats.total_questions, icon: '❓' },
          { label: 'Điểm TB', value: `${stats.overall_avg ?? 0}%`, icon: '📊' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-2xl mb-2">{s.icon}</div>
            <p className="text-2xl font-bold text-slate-900">{s.value}</p>
            <p className="text-xs text-slate-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">⏱ Hoạt động gần đây</h2>
            <Link href="/teacher/students" className="text-sm text-blue-700 hover:underline">Xem tất cả</Link>
          </div>
          {recentActivity.length === 0
            ? <div className="p-8 text-center text-slate-400 text-sm">Chưa có hoạt động nào.</div>
            : <div className="divide-y divide-slate-100">
              {recentActivity.map((a, i) => (
                <div key={i} className="px-5 py-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-900">{a.name}</p>
                    <p className="text-xs text-slate-400">
                      {a.class_name ?? ''} · {a.subject === 'math' ? '📐 Toán' : '📝 Anh'} ·{' '}
                      {new Date(a.completed_at).toLocaleDateString('vi-VN')}
                    </p>
                  </div>
                  <span className={`text-sm font-bold ${a.percentage >= 70 ? 'text-emerald-600' : a.percentage >= 40 ? 'text-amber-600' : 'text-red-600'}`}>{a.percentage}%</span>
                </div>
              ))}
            </div>
          }
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-5 border-b border-slate-100">
            <h2 className="font-semibold text-slate-900">⚠️ Học sinh cần hỗ trợ</h2>
          </div>
          {weakStudents.length === 0
            ? <div className="p-8 text-center text-slate-400 text-sm">Tất cả học sinh đang tiến bộ tốt! 🎉</div>
            : <div className="divide-y divide-slate-100">
              {weakStudents.map((s, i) => (
                <div key={i} className="px-5 py-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-900">{s.name}</p>
                    <p className="text-xs text-slate-400">{s.class_name ?? 'Chưa có lớp'}</p>
                  </div>
                  <span className="text-sm font-bold text-red-600">{s.avg_score}%</span>
                </div>
              ))}
            </div>
          }
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Link href="/teacher/questions" className="bg-blue-50 border border-blue-200 rounded-xl p-5 hover:bg-blue-100 transition-colors">
          <div className="text-2xl mb-2">➕</div>
          <p className="font-medium text-blue-900">Thêm câu hỏi mới</p>
          <p className="text-sm text-blue-600">Bổ sung ngân hàng câu hỏi cho Toán hoặc Tiếng Anh</p>
        </Link>
        <Link href="/teacher/students" className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 hover:bg-emerald-100 transition-colors">
          <div className="text-2xl mb-2">👥</div>
          <p className="font-medium text-emerald-900">Theo dõi học sinh</p>
          <p className="text-sm text-emerald-600">Xem tiến độ chi tiết từng học sinh</p>
        </Link>
      </div>
    </div>
  )
}
