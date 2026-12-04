'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import type { SessionUser } from '@/lib/types'

const tabs = [
  { href: '/student', label: 'Tổng quan', icon: '🏠', exact: true },
  { href: '/student/quiz/math', label: 'Toán', icon: '📐', exact: false },
  { href: '/student/quiz/english', label: 'Anh', icon: '📝', exact: false },
  { href: '/student/progress', label: 'Tiến độ', icon: '📊', exact: false },
]

export default function StudentNav({ user }: { user: SessionUser }) {
  const pathname = usePathname()
  const router = useRouter()

  function isActive(tab: typeof tabs[0]) {
    if (tab.exact) return pathname === tab.href
    return pathname.startsWith(tab.href)
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/')
  }

  return (
    <>
      {/* ── Top navbar (all screens) ── */}
      <nav className="bg-white border-b border-gray-100 sticky top-0 z-40 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          {/* Logo */}
          <Link href="/student" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center shadow-sm flex-shrink-0">
              <span className="text-white font-extrabold text-sm">E</span>
            </div>
            <span className="font-extrabold text-gray-900 text-base hidden sm:block">EduAI</span>
          </Link>

          {/* Desktop nav links */}
          <div className="hidden md:flex items-center gap-1">
            {tabs.map(t => (
              <Link key={t.href} href={t.href}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${
                  isActive(t) ? 'bg-orange-50 text-orange-600' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-700'
                }`}>
                <span>{t.icon}</span>
                <span>{t.label}</span>
              </Link>
            ))}
          </div>

          {/* User info + logout */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden sm:flex items-center gap-2">
              <div className="w-7 h-7 bg-blue-100 rounded-full flex items-center justify-center text-sm">👤</div>
              <span className="text-sm text-gray-600 font-medium max-w-[120px] truncate">{user.name}</span>
            </div>
            <button onClick={handleLogout}
              className="text-sm text-gray-400 hover:text-red-500 px-2 py-1.5 rounded-lg hover:bg-red-50 transition-colors font-medium">
              Đăng xuất
            </button>
          </div>
        </div>
      </nav>

      {/* ── Mobile bottom tab bar ── */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-white border-t border-gray-200 shadow-lg"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div className="flex">
          {tabs.map(t => {
            const active = isActive(t)
            return (
              <Link key={t.href} href={t.href}
                className={`flex-1 flex flex-col items-center justify-center pt-3 pb-2 gap-0.5 transition-colors ${
                  active ? 'text-orange-500' : 'text-gray-400'
                }`}>
                <span className="text-xl leading-none">{t.icon}</span>
                <span className={`text-[10px] font-bold leading-none mt-0.5 ${active ? 'text-orange-500' : 'text-gray-400'}`}>
                  {t.label}
                </span>
                {active && <span className="absolute top-0 w-10 h-0.5 bg-orange-500 rounded-full" />}
              </Link>
            )
          })}
        </div>
      </div>
    </>
  )
}
