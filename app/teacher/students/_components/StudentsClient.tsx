'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'

interface Student {
  id: number
  name: string
  email: string
  class_name: string | null
  total_attempts: number
  avg_score: number | null
  last_active: string | null
}

interface StudentProfile {
  id: number
  name: string
  email: string
  class_name: string | null
}

interface StudentForm {
  name: string
  email: string
  class_name: string
  password: string
}

const EMPTY_FORM: StudentForm = {
  name: '',
  email: '',
  class_name: '',
  password: '',
}

export default function StudentsClient({ initialStudents }: { initialStudents: Student[] }) {
  const router = useRouter()
  const [students, setStudents] = useState(initialStudents)
  const [formMode, setFormMode] = useState<'create' | 'edit' | null>(null)
  const [editingStudent, setEditingStudent] = useState<Student | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formError, setFormError] = useState('')
  const [pageError, setPageError] = useState('')
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)

  function openCreateForm() {
    setForm(EMPTY_FORM)
    setEditingStudent(null)
    setFormError('')
    setFormMode('create')
  }

  function openEditForm(student: Student) {
    setForm({
      name: student.name,
      email: student.email,
      class_name: student.class_name ?? '',
      password: '',
    })
    setEditingStudent(student)
    setFormError('')
    setFormMode('edit')
  }

  function closeForm() {
    if (saving) return
    setFormMode(null)
    setEditingStudent(null)
    setFormError('')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError('')
    setSaving(true)

    try {
      const isCreating = formMode === 'create'
      const response = await fetch('/api/teacher/students', {
        method: isCreating ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(isCreating
          ? form
          : { id: editingStudent?.id, name: form.name, email: form.email, class_name: form.class_name }),
      })

      if (isCreating) {
        const data = await response.json() as { student?: Student; error?: string }
        if (!response.ok) throw new Error(data.error || 'Không thể tạo tài khoản.')
        if (!data.student) throw new Error('Máy chủ không trả về tài khoản mới.')
        setStudents(current => [...current, data.student!])
      } else {
        const data = await response.json() as { student?: StudentProfile; error?: string }
        if (!response.ok) throw new Error(data.error || 'Không thể cập nhật tài khoản.')
        if (!data.student) throw new Error('Máy chủ không trả về tài khoản đã sửa.')
        setStudents(current => current.map(student =>
          student.id === data.student!.id ? { ...student, ...data.student } : student,
        ))
      }

      setFormMode(null)
      setEditingStudent(null)
      router.refresh()
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : 'Có lỗi xảy ra.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(student: Student) {
    const confirmed = window.confirm(
      `Xóa tài khoản của ${student.name}? Lịch sử làm bài và câu trả lời của học sinh cũng sẽ bị xóa vĩnh viễn.`,
    )
    if (!confirmed) return

    setPageError('')
    setDeletingId(student.id)
    try {
      const response = await fetch('/api/teacher/students', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: student.id }),
      })
      const data = await response.json() as { error?: string }
      if (!response.ok) throw new Error(data.error || 'Không thể xóa tài khoản.')

      setStudents(current => current.filter(item => item.id !== student.id))
      router.refresh()
    } catch (cause) {
      setPageError(cause instanceof Error ? cause.message : 'Có lỗi xảy ra khi xóa tài khoản.')
    } finally {
      setDeletingId(null)
    }
  }

  function updateField(field: keyof StudentForm, value: string) {
    setForm(current => ({ ...current, [field]: value }))
  }

  return (
    <div className="space-y-6">
      {pageError && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {pageError}
        </p>
      )}

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Danh sách học sinh</h1>
          <p className="mt-1 text-slate-500">{students.length} học sinh · Sắp xếp theo điểm tăng dần</p>
        </div>
        <button
          type="button"
          onClick={openCreateForm}
          className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-800"
        >
          + Thêm học sinh
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="px-5 py-3 text-left font-semibold text-slate-700">Học sinh</th>
                <th className="px-5 py-3 text-left font-semibold text-slate-700">Lớp</th>
                <th className="px-5 py-3 text-center font-semibold text-slate-700">Bài đã làm</th>
                <th className="px-5 py-3 text-center font-semibold text-slate-700">Điểm TB</th>
                <th className="px-5 py-3 text-center font-semibold text-slate-700">Trạng thái</th>
                <th className="px-5 py-3 text-left font-semibold text-slate-700">Hoạt động cuối</th>
                <th className="px-5 py-3 text-center font-semibold text-slate-700">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">Chưa có học sinh nào.</td>
                </tr>
              ) : students.map(student => {
                const average = student.avg_score ?? 0
                const status = student.total_attempts === 0
                  ? { label: 'Chưa học', color: 'bg-slate-100 text-slate-600' }
                  : average < 40 ? { label: 'Cần hỗ trợ', color: 'bg-red-100 text-red-700' }
                  : average < 70 ? { label: 'Đang học', color: 'bg-amber-100 text-amber-700' }
                  : { label: 'Tốt', color: 'bg-emerald-100 text-emerald-700' }

                return (
                  <tr key={student.id} className="transition-colors hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <p className="font-medium text-slate-900">{student.name}</p>
                      <p className="text-xs text-slate-400">{student.email}</p>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{student.class_name || '—'}</td>
                    <td className="px-5 py-3 text-center text-slate-600">{student.total_attempts}</td>
                    <td className="px-5 py-3 text-center">
                      {student.total_attempts > 0
                        ? <span className={`font-bold ${average >= 70 ? 'text-emerald-600' : average >= 40 ? 'text-amber-600' : 'text-red-600'}`}>{average}%</span>
                        : <span className="text-slate-400">—</span>}
                    </td>
                    <td className="px-5 py-3 text-center">
                      <span className={`rounded-full px-2 py-1 text-xs font-medium ${status.color}`}>{status.label}</span>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-400">
                      {student.last_active
                        ? new Date(student.last_active).toLocaleDateString('vi-VN', { dateStyle: 'medium' })
                        : '—'}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditForm(student)}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          aria-label={`Sửa tài khoản ${student.name}`}
                        >
                          Sửa
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(student)}
                          disabled={deletingId === student.id}
                          className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                          aria-label={`Xóa tài khoản ${student.name}`}
                        >
                          {deletingId === student.id ? 'Đang xóa…' : 'Xóa'}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {formMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="student-form-title"
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="mb-5 flex items-center justify-between gap-4">
              <h2 id="student-form-title" className="text-lg font-bold text-slate-900">
                {formMode === 'create' ? 'Thêm tài khoản học sinh' : 'Sửa tài khoản học sinh'}
              </h2>
              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                className="rounded-lg px-2 py-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Đóng"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="student-name" className="mb-1 block text-sm font-medium text-slate-700">Họ tên</label>
                <input
                  id="student-name"
                  required
                  maxLength={120}
                  value={form.name}
                  onChange={event => updateField('name', event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
              <div>
                <label htmlFor="student-email" className="mb-1 block text-sm font-medium text-slate-700">Email đăng nhập</label>
                <input
                  id="student-email"
                  type="email"
                  required
                  maxLength={254}
                  autoComplete="email"
                  value={form.email}
                  onChange={event => updateField('email', event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
              <div>
                <label htmlFor="student-class" className="mb-1 block text-sm font-medium text-slate-700">Lớp</label>
                <input
                  id="student-class"
                  maxLength={80}
                  value={form.class_name}
                  onChange={event => updateField('class_name', event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
              {formMode === 'create' && (
                <div>
                  <label htmlFor="student-password" className="mb-1 block text-sm font-medium text-slate-700">Mật khẩu ban đầu</label>
                  <input
                    id="student-password"
                    type="password"
                    required
                    minLength={6}
                    maxLength={128}
                    autoComplete="new-password"
                    value={form.password}
                    onChange={event => updateField('password', event.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              )}
              {formError && <p role="alert" className="text-sm text-red-600">{formError}</p>}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? 'Đang lưu…' : 'Lưu'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}
