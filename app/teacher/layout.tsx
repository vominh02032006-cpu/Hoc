import { getSession } from '@/lib/auth'
import { redirect } from 'next/navigation'
import TeacherNav from './_components/TeacherNav'

export default async function TeacherLayout({ children }: LayoutProps<'/teacher'>) {
  const session = await getSession()
  if (!session) redirect('/login')
  if (session.role !== 'teacher') redirect('/student')

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <TeacherNav user={session} />
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-8">
        {children}
      </main>
    </div>
  )
}
