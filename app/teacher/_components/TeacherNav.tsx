'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import type { SessionUser } from '@/lib/types'

export default function TeacherNav({ user }: { user: SessionUser }) {
  const pathname = usePathname()
  const router = useRouter()

  const links = [
    { href: '/teacher', label: '📊 Tổng quan' },
    { href: '/teacher/students', label: '👥 Học sinh' },
    { href: '/teacher/questions', label: '📝 Câu hỏi' },
  ]

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/')
  }

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-10">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Link href="/teacher" className="flex items-center gap-2 font-bold text-blue-700 text-lg">
            <span>🎓</span> EduAI
            <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full ml-1">Giáo viên</span>
          </Link>
          <div className="hidden sm:flex gap-1">
            {links.map(l => (
              <Link
                key={l.href} href={l.href}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  pathname === l.href
                    ? 'bg-blue-100 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {l.label}
              </Link>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-600 hidden sm:block">{user.name}</span>
          <button
            onClick={handleLogout}
            className="text-sm text-slate-500 hover:text-red-600 transition-colors px-3 py-1.5 rounded-lg hover:bg-red-50"
          >
            Đăng xuất
          </button>
        </div>
      </div>
      <div className="sm:hidden flex overflow-x-auto px-4 pb-2 gap-1">
        {links.map(l => (
          <Link
            key={l.href} href={l.href}
            className={`flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              pathname === l.href ? 'bg-blue-100 text-blue-700' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {l.label}
          </Link>
        ))}
      </div>
    </nav>
  )
}
