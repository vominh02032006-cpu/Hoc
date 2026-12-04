'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import type { AttemptAnswer, Question, Recommendation, TopicStat } from '@/lib/types'

type QuizQuestion = Omit<Question, 'correct_answer' | 'explanation'>

interface QuizResponse {
  questions?: QuizQuestion[]
  error?: string
}

interface QuizSubmission {
  score: number
  total: number
  percentage: number
  answers: AttemptAnswer[]
  topic_stats: TopicStat[]
  recommendation: Recommendation
  wrong_answers: AttemptAnswer[]
}

export default function QuizClient({ subject }: { subject: 'math' | 'english' }) {
  const router = useRouter()
  const [questions, setQuestions] = useState<QuizQuestion[]>([])
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    fetch(`/api/quiz/${subject}`, { signal: controller.signal })
      .then(async response => {
        const data = await response.json() as QuizResponse
        if (!response.ok) throw new Error(data.error || 'Không thể tải câu hỏi.')
        setQuestions(data.questions ?? [])
      })
      .catch((cause: unknown) => {
        if (cause instanceof DOMException && cause.name === 'AbortError') return
        setError(cause instanceof Error ? cause.message : 'Không thể tải câu hỏi.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [subject])

  async function submitQuiz(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      const response = await fetch('/api/quiz/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject, answers }),
      })
      const data = await response.json() as QuizSubmission & { error?: string }
      if (!response.ok) throw new Error(data.error || 'Không thể nộp bài.')

      sessionStorage.setItem('quiz_result', JSON.stringify({ ...data, subject }))
      router.push('/student/results')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể nộp bài.')
      setSubmitting(false)
    }
  }

  const subjectName = subject === 'math' ? 'Toán học' : 'Tiếng Anh'
  const answeredCount = Object.keys(answers).length

  if (loading) {
    return <p className="py-16 text-center text-slate-500">Đang tải câu hỏi...</p>
  }

  if (error && questions.length === 0) {
    return <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</p>
  }

  if (questions.length === 0) {
    return <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-800">Chưa có câu hỏi cho môn này.</p>
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-8">
      <header className="rounded-2xl bg-white p-5 shadow-sm sm:p-6">
        <p className="text-sm font-semibold text-orange-600">Bài kiểm tra · {subjectName}</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Luyện tập {subjectName}</h1>
        <p className="mt-2 text-sm text-slate-500">
          Chọn đáp án cho từng câu. Đã trả lời {answeredCount}/{questions.length} câu.
        </p>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-orange-500 transition-all"
            style={{ width: `${(answeredCount / questions.length) * 100}%` }}
          />
        </div>
      </header>

      <form onSubmit={submitQuiz} className="space-y-4">
        {questions.map((question, index) => (
          <fieldset key={question.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <legend className="px-1 text-xs font-semibold text-slate-500">
              Câu {index + 1} · {question.topic}
            </legend>
            <p className="mb-4 mt-2 font-semibold leading-relaxed text-slate-900">{question.question_text}</p>
            <div className="grid gap-2">
              {([
                ['A', question.option_a],
                ['B', question.option_b],
                ['C', question.option_c],
                ['D', question.option_d],
              ] as const).map(([label, text]) => (
                <label
                  key={label}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors ${
                    answers[question.id] === label
                      ? 'border-orange-400 bg-orange-50'
                      : 'border-slate-200 hover:border-orange-200 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name={`question-${question.id}`}
                    value={label}
                    checked={answers[question.id] === label}
                    onChange={() => setAnswers(current => ({ ...current, [question.id]: label }))}
                    className="mt-1 accent-orange-500"
                  />
                  <span className="font-bold text-slate-600">{label}.</span>
                  <span className="text-sm text-slate-800">{text}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}

        {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</p>}

        <button
          type="submit"
          disabled={submitting || answeredCount !== questions.length}
          className="w-full rounded-xl bg-orange-500 px-5 py-3 font-semibold text-white transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {submitting ? 'Đang chấm bài...' : 'Nộp bài'}
        </button>
      </form>
    </div>
  )
}
