import { getSession } from '@/lib/auth'
import { sql, initDb } from '@/lib/db'

interface StudentRow {
  id: number
  name: string
  email: string
  class_name: string | null
  total_attempts: number
  avg_score: number | null
  last_active: string | null
}

export default async function StudentsPage() {
  const session = await getSession()
  if (!session) return null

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
    ORDER BY avg_score ASC NULLS LAST
  ` as StudentRow[]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Danh sách học sinh</h1>
        <p className="text-slate-500 mt-1">{students.length} học sinh · Sắp xếp theo điểm tăng dần</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="text-left px-5 py-3 font-semibold text-slate-700">Học sinh</th>
                <th className="text-left px-5 py-3 font-semibold text-slate-700">Lớp</th>
                <th className="text-center px-5 py-3 font-semibold text-slate-700">Bài đã làm</th>
                <th className="text-center px-5 py-3 font-semibold text-slate-700">Điểm TB</th>
                <th className="text-center px-5 py-3 font-semibold text-slate-700">Trạng thái</th>
                <th className="text-left px-5 py-3 font-semibold text-slate-700">Hoạt động cuối</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-12 text-slate-400">Chưa có học sinh nào đăng ký.</td></tr>
              ) : students.map(s => {
                const avg = s.avg_score ?? 0
                const status = s.total_attempts === 0
                  ? { label: 'Chưa học', color: 'bg-slate-100 text-slate-600' }
                  : avg < 40 ? { label: 'Cần hỗ trợ', color: 'bg-red-100 text-red-700' }
                  : avg < 70 ? { label: 'Đang học', color: 'bg-amber-100 text-amber-700' }
                  : { label: 'Tốt', color: 'bg-emerald-100 text-emerald-700' }
                return (
                  <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-3">
                      <p className="font-medium text-slate-900">{s.name}</p>
                      <p className="text-xs text-slate-400">{s.email}</p>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{s.class_name ?? '—'}</td>
                    <td className="px-5 py-3 text-center text-slate-600">{s.total_attempts}</td>
                    <td className="px-5 py-3 text-center">
                      {s.total_attempts > 0
                        ? <span className={`font-bold ${avg >= 70 ? 'text-emerald-600' : avg >= 40 ? 'text-amber-600' : 'text-red-600'}`}>{avg}%</span>
                        : <span className="text-slate-400">—</span>}
                    </td>
                    <td className="px-5 py-3 text-center">
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${status.color}`}>{status.label}</span>
                    </td>
                    <td className="px-5 py-3 text-slate-400 text-xs">
                      {s.last_active ? new Date(s.last_active).toLocaleDateString('vi-VN', { dateStyle: 'medium' }) : '—'}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
