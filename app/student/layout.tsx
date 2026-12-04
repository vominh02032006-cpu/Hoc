import { getSession } from '@/lib/auth'
import { redirect } from 'next/navigation'
import StudentNav from './_components/StudentNav'

export default async function StudentLayout({ children }: LayoutProps<'/student'>) {
  const session = await getSession()
  if (!session) redirect('/login')
  if (session.role !== 'student') redirect('/teacher')

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <StudentNav user={session} />
      {/* Extra bottom padding on mobile for the tab bar */}
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-6 pb-24 md:pb-8">
        {children}
      </main>
    </div>
  )
}
