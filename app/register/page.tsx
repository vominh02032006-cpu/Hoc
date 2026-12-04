'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

export default function RegisterPage() {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState('')
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'student', class_name: '' })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    startTransition(async () => {
      const res = await fetch('/api/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? 'Đăng ký thất bại.'); return }
      router.push(data.user.role === 'teacher' ? '/teacher' : '/student')
    })
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-sm">
              <span className="text-white font-bold">E</span>
            </div>
            <span className="font-bold text-xl text-gray-900">EduAI</span>
          </Link>
          <h1 className="text-2xl font-bold text-gray-900 mt-6 mb-1">Tạo tài khoản</h1>
          <p className="text-gray-400 text-sm">Hoàn toàn miễn phí</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Họ và tên</label>
              <input type="text" required autoFocus value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                placeholder="Nguyễn Văn A"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-sm bg-white placeholder:text-gray-400" />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Email</label>
              <input type="email" required value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                placeholder="email@example.com"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-sm bg-white placeholder:text-gray-400" />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Mật khẩu</label>
              <input type="password" required value={form.password}
                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                placeholder="Tối thiểu 6 ký tự"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-sm bg-white placeholder:text-gray-400" />
            </div>

            {/* Role */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Vai trò</label>
              <div className="grid grid-cols-2 gap-2">
                {[{ value: 'student', label: '👩‍🎓 Học sinh' }, { value: 'teacher', label: '👨‍🏫 Giáo viên' }].map(r => (
                  <button type="button" key={r.value} onClick={() => setForm(f => ({ ...f, role: r.value }))}
                    className={`py-3 rounded-xl text-sm font-semibold border-2 transition-all justify-center ${
                      form.role === r.value ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-gray-200 text-gray-500 hover:border-gray-300 bg-white'
                    }`}>
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            {form.role === 'student' && (
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Lớp học <span className="text-gray-400 font-normal">(tùy chọn)</span></label>
                <input type="text" value={form.class_name}
                  onChange={e => setForm(f => ({ ...f, class_name: e.target.value }))}
                  placeholder="VD: 10A1"
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-sm bg-white placeholder:text-gray-400" />
              </div>
            )}

            {error && (
              <div className="flex items-center gap-2 bg-red-50 text-red-600 border border-red-100 rounded-xl px-4 py-3 text-sm">
                <span>⚠️</span> {error}
              </div>
            )}

            <button type="submit" disabled={isPending}
              className="w-full py-3.5 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-50 shadow-sm shadow-blue-200 text-sm justify-center">
              {isPending ? 'Đang tạo tài khoản...' : 'Tạo tài khoản →'}
            </button>
          </form>
        </div>

        <p className="text-center text-sm text-gray-400 mt-5">
          Đã có tài khoản?{' '}
          <Link href="/login" className="text-blue-600 font-semibold hover:underline">Đăng nhập</Link>
        </p>
      </div>
    </div>
  )
}
