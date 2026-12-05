'use client'

import { useState, useTransition, useRef } from 'react'
import { useRouter } from 'next/navigation'
import type { Question } from '@/lib/types'

const EMPTY_FORM = {
  subject: 'math', topic: '', difficulty: 'medium',
  question_text: '', option_a: '', option_b: '', option_c: '', option_d: '',
  correct_answer: 'A', explanation: '',
}

function parseCSV(text: string): Record<string, string>[] {
  const lines = text.trim().split('\n').map(l => l.trim()).filter(Boolean)
  if (lines.length < 2) return []
  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, '').toLowerCase().replace(/ /g, '_'))
  return lines.slice(1).map(line => {
    const cols: string[] = []
    let current = ''
    let inQuote = false
    for (const char of line) {
      if (char === '"') { inQuote = !inQuote }
      else if (char === ',' && !inQuote) { cols.push(current.trim()); current = '' }
      else { current += char }
    }
    cols.push(current.trim())
    const obj: Record<string, string> = {}
    headers.forEach((h, i) => { obj[h] = (cols[i] ?? '').replace(/^"|"$/g, '') })
    return obj
  })
}

export default function QuestionsClient({ initialQuestions }: { initialQuestions: Question[] }) {
  const router = useRouter()
  const [questions, setQuestions] = useState(initialQuestions)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ ...EMPTY_FORM })
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState('')
  const [filterSubject, setFilterSubject] = useState<string>('all')
  const [deleting, setDeleting] = useState<number | null>(null)
  const [importing, setImporting] = useState(false)
  const [importResult, setImportResult] = useState<{ inserted: number; skipped: number; errors: string[] } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [filterGrade, setFilterGrade] = useState<'all' | '10' | '12' | 'shared'>('all')
  const [questionGrade, setQuestionGrade] = useState<10 | 12>(10)
  const [importGrade, setImportGrade] = useState<10 | 12>(10)

  function openQuestionForm(grade: 10 | 12) {
    setForm({ ...EMPTY_FORM })
    setQuestionGrade(grade)
    setShowForm(true)
  }

  function field(key: string) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm(f => ({ ...f, [key]: e.target.value }))
  }

  async function handleFileImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setImporting(true)
    setImportResult(null)

    try {
      let rows: Record<string, string>[] = []

      const fileName = file.name.toLowerCase()

      if (fileName.endsWith('.csv')) {
        // CSV
        const text = await file.text()
        rows = parseCSV(text)
      } else if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls')) {
        // Excel — dùng thư viện xlsx
        const XLSX = await import('xlsx')
        const arrayBuffer = await file.arrayBuffer()
        const workbook = XLSX.read(arrayBuffer, { type: 'array' })
        const sheet = workbook.Sheets[workbook.SheetNames[0]]
        const jsonData = XLSX.utils.sheet_to_json(sheet, { defval: '' }) as Record<string, unknown>[]
        rows = jsonData.map(row => {
          const normalized: Record<string, string> = {}
          for (const [k, v] of Object.entries(row)) {
            normalized[k.toLowerCase().trim().replace(/ /g, '_')] = String(v ?? '')
          }
          return normalized
        })
      } else {
        setImportResult({ inserted: 0, skipped: 0, errors: ['Chỉ hỗ trợ file .xlsx, .xls hoặc .csv'] })
        return
      }

      if (rows.length === 0) {
        setImportResult({ inserted: 0, skipped: 0, errors: ['File không có dữ liệu hợp lệ.'] })
        return
      }

      const res = await fetch('/api/teacher/questions/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questions: rows, grade: importGrade }),
      })
      const data = await res.json()
      setImportResult(data)
      if (data.inserted > 0) {
        const qs = await fetch('/api/teacher/questions')
        const qd = await qs.json()
        setQuestions(qd.questions)
      }
    } catch (err) {
      console.error(err)
      setImportResult({ inserted: 0, skipped: 0, errors: ['Lỗi đọc file. Vui lòng kiểm tra định dạng.'] })
    } finally {
      setImporting(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    startTransition(async () => {
      const res = await fetch('/api/teacher/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, grade: questionGrade }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? 'Lỗi khi thêm câu hỏi.'); return }
      setForm({ ...EMPTY_FORM })
      setShowForm(false)
      router.refresh()
      const qs = await fetch('/api/teacher/questions')
      const qd = await qs.json()
      setQuestions(qd.questions)
    })
  }

  async function handleDelete(id: number) {
    if (!confirm('Xóa câu hỏi này?')) return
    setDeleting(id)
    await fetch('/api/teacher/questions', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    setQuestions(q => q.filter(x => x.id !== id))
    setDeleting(null)
  }

  const gradeFiltered = filterGrade === 'all'
    ? questions
    : filterGrade === 'shared'
      ? questions.filter(q => q.grade === null)
      : questions.filter(q => q.grade === Number(filterGrade))
  const filtered = filterSubject === 'all'
    ? gradeFiltered
    : gradeFiltered.filter(q => q.subject === filterSubject)

  return (
    <div className="space-y-6">
      {/* Import result */}
      {importResult && (
        <div className={`rounded-xl border p-4 text-sm ${importResult.inserted > 0 ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'}`}>
          <div className="flex items-center gap-2 font-semibold mb-1">
            <span>{importResult.inserted > 0 ? '✅' : '❌'}</span>
            <span>Đã nhập <strong>{importResult.inserted}</strong> câu hỏi{importResult.skipped > 0 ? `, bỏ qua ${importResult.skipped} dòng lỗi` : ''}.</span>
            <button onClick={() => setImportResult(null)} className="ml-auto text-gray-400 hover:text-gray-600">✕</button>
          </div>
          {importResult.errors.length > 0 && (
            <ul className="mt-2 space-y-0.5 text-xs text-red-700">
              {importResult.errors.slice(0, 5).map((e, i) => <li key={i}>• {e}</li>)}
              {importResult.errors.length > 5 && <li className="text-gray-400">... và {importResult.errors.length - 5} lỗi khác</li>}
            </ul>
          )}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Ngân hàng câu hỏi</h1>
          <p className="text-slate-500 mt-1">{questions.length} câu hỏi · Toán & Tiếng Anh</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <label className="flex items-center gap-2 text-sm text-slate-600">
            Khối nhập
            <select
              value={importGrade}
              onChange={e => setImportGrade(Number(e.target.value) as 10 | 12)}
              className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm"
            >
              <option value={10}>Khối 10</option>
              <option value={12}>Khối 12</option>
            </select>
          </label>
          <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls" onChange={handleFileImport} className="hidden" id="csv-import" />
          <label htmlFor="csv-import"
            className={`cursor-pointer flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white font-medium rounded-xl hover:bg-emerald-700 transition-colors text-sm ${importing ? 'opacity-50 pointer-events-none' : ''}`}>
            {importing ? '⏳ Đang nhập...' : '📂 Import Excel / CSV'}
          </label>
          <a href="/api/teacher/questions/template" download="mau-cau-hoi.csv"
            className="flex items-center gap-1.5 px-3 py-2 border border-slate-200 text-slate-600 font-medium rounded-xl hover:bg-slate-50 transition-colors text-sm">
            ⬇ Tải mẫu CSV
          </a>
          {showForm ? (
            <button onClick={() => setShowForm(false)}
              className="flex items-center gap-1.5 px-4 py-2 border border-slate-200 text-slate-600 font-medium rounded-xl hover:bg-slate-50 transition-colors text-sm">
              ✕ Đóng
            </button>
          ) : (
            <>
              <button onClick={() => openQuestionForm(10)}
                className="flex items-center gap-1.5 px-4 py-2 bg-blue-700 text-white font-medium rounded-xl hover:bg-blue-800 transition-colors text-sm">
                + Thêm câu hỏi khối 10
              </button>
              <button onClick={() => openQuestionForm(12)}
                className="flex items-center gap-1.5 px-4 py-2 bg-indigo-700 text-white font-medium rounded-xl hover:bg-indigo-800 transition-colors text-sm">
                + Thêm câu hỏi khối 12
              </button>
            </>
          )}
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 text-xs text-blue-700">
        <strong>Hướng dẫn Import Excel/CSV:</strong> File cần có các cột:
        <code className="ml-1 bg-blue-100 px-1 rounded">subject</code> (math/english),
        <code className="ml-1 bg-blue-100 px-1 rounded">topic</code>,
        <code className="ml-1 bg-blue-100 px-1 rounded">difficulty</code> (easy/medium/hard),
        <code className="ml-1 bg-blue-100 px-1 rounded">question_text</code>,
        <code className="ml-1 bg-blue-100 px-1 rounded">option_a b c d</code>,
        <code className="ml-1 bg-blue-100 px-1 rounded">correct_answer</code> (A/B/C/D),
        <code className="ml-1 bg-blue-100 px-1 rounded">explanation</code>.
        Hỗ trợ: <strong>.xlsx</strong>, <strong>.xls</strong>, <strong>.csv</strong>. Chọn khối nhập ở phía trên trước khi import.
        Nhấn <strong>Tải mẫu</strong> để xem file Excel mẫu.
      </div>

      {/* Add Form */}
      {showForm && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="font-semibold text-slate-900 mb-4">Thêm câu hỏi mới · Khối {questionGrade}</h2>
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Môn học</label>
                <select value={form.subject} onChange={field('subject')}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white">
                  <option value="math">Toán</option>
                  <option value="english">Tiếng Anh</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Độ khó</label>
                <select value={form.difficulty} onChange={field('difficulty')}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white">
                  <option value="easy">Dễ</option>
                  <option value="medium">Trung bình</option>
                  <option value="hard">Khó</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Đáp án đúng</label>
                <select value={form.correct_answer} onChange={field('correct_answer')}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white">
                  {['A','B','C','D'].map(o => <option key={o}>{o}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Chủ đề</label>
              <input type="text" required value={form.topic} onChange={field('topic')}
                placeholder="VD: Đại số - Phương trình bậc 1"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Câu hỏi</label>
              <textarea required value={form.question_text} onChange={field('question_text')} rows={2}
                placeholder="Nhập nội dung câu hỏi..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none resize-none" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              {(['a','b','c','d'] as const).map(opt => (
                <div key={opt}>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Đáp án {opt.toUpperCase()}</label>
                  <input type="text" required
                    value={(form as Record<string, string>)[`option_${opt}`]}
                    onChange={field(`option_${opt}`)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
              ))}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Giải thích (tùy chọn)</label>
              <textarea value={form.explanation} onChange={field('explanation')} rows={2}
                placeholder="Giải thích tại sao đáp án đúng..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none resize-none" />
            </div>
            {error && (
              <div className="bg-red-50 text-red-700 border border-red-200 rounded-lg px-4 py-3 text-sm">{error}</div>
            )}
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setShowForm(false)}
                className="px-4 py-2 text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 text-sm">
                Hủy
              </button>
              <button type="submit" disabled={isPending}
                className="px-4 py-2 bg-blue-700 text-white rounded-lg hover:bg-blue-800 text-sm font-medium disabled:opacity-50">
                {isPending ? 'Đang thêm...' : 'Thêm câu hỏi'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Grade filter */}
      <div className="flex flex-wrap gap-2">
        {[
          { value: 'all', label: `Tất cả khối (${questions.length})` },
          { value: '10', label: `Khối 10 (${questions.filter(q => q.grade === 10).length})` },
          { value: '12', label: `Khối 12 (${questions.filter(q => q.grade === 12).length})` },
          { value: 'shared', label: `Dùng chung (${questions.filter(q => q.grade === null).length})` },
        ].map(f => (
          <button key={f.value} onClick={() => setFilterGrade(f.value as typeof filterGrade)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              filterGrade === f.value ? 'bg-indigo-100 text-indigo-700' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}>
            {f.label}
          </button>
        ))}
      </div>

      {/* Filter */}
      <div className="flex gap-2">
        {[
          { value: 'all', label: `Tất cả (${questions.length})` },
          { value: 'math', label: `📐 Toán (${questions.filter(q => q.subject === 'math').length})` },
          { value: 'english', label: `📝 Tiếng Anh (${questions.filter(q => q.subject === 'english').length})` },
        ].map(f => (
          <button key={f.value} onClick={() => setFilterSubject(f.value)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              filterSubject === f.value ? 'bg-blue-100 text-blue-700' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}>
            {f.label}
          </button>
        ))}
      </div>

      {/* Question list */}
      <div className="space-y-3">
        {filtered.map(q => (
          <div key={q.id} className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <span className="text-xs bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded">
                    {q.grade === null ? 'Dùng chung' : `Khối ${q.grade}`}
                  </span>
                  <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded">{q.subject === 'math' ? '📐 Toán' : '📝 Tiếng Anh'}</span>
                  <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded">{q.topic}</span>
                  <span className={`text-xs px-2 py-0.5 rounded ${
                    q.difficulty === 'easy' ? 'bg-green-100 text-green-700' :
                    q.difficulty === 'medium' ? 'bg-amber-100 text-amber-700' :
                    'bg-red-100 text-red-700'
                  }`}>{q.difficulty === 'easy' ? 'Dễ' : q.difficulty === 'medium' ? 'Trung bình' : 'Khó'}</span>
                </div>
                <p className="text-sm font-medium text-slate-900 mb-2">{q.question_text}</p>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-slate-500">
                  {(['A','B','C','D'] as const).map(opt => (
                    <span key={opt} className={opt === q.correct_answer ? 'text-emerald-700 font-medium' : ''}>
                      {opt === q.correct_answer ? '✓ ' : ''}{opt}. {(q as unknown as Record<string, string>)[`option_${opt.toLowerCase()}`]}
                    </span>
                  ))}
                </div>
              </div>
              <button onClick={() => handleDelete(q.id)} disabled={deleting === q.id}
                className="flex-shrink-0 p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                title="Xóa câu hỏi">
                🗑
              </button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="text-center py-12 text-slate-400">Chưa có câu hỏi nào.</div>
        )}
      </div>
    </div>
  )
}
