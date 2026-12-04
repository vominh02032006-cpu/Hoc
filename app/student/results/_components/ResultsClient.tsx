'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import type { AttemptAnswer, TopicStat, Recommendation } from '@/lib/types'
import type { PerQuestionGPT, PracticeQuestion } from '@/app/api/gpt/route'

interface QuizResult {
  subject: string
  score: number
  total: number
  percentage: number
  answers: AttemptAnswer[]
  topic_stats: TopicStat[]
  recommendation: Recommendation
  wrong_answers: AttemptAnswer[]
}

// ─── Practice Quiz Component ──────────────────────────────────────────────────
function PracticeQuiz({ q, index }: { q: PracticeQuestion; index: number }) {
  const [selected, setSelected] = useState<string | null>(null)
  const done = selected !== null

  return (
    <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-4">
      <p className="text-sm font-semibold text-slate-800 mb-3">
        <span className="inline-flex items-center justify-center w-5 h-5 bg-blue-600 text-white text-xs rounded-full mr-2">{index + 1}</span>
        {q.question}
      </p>
      <div className="grid gap-2">
        {q.options.map(opt => {
          const isCorrect = opt.label === q.answer
          const isSelected = opt.label === selected

          let style = 'border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50 cursor-pointer'
          let labelStyle = 'bg-slate-100 text-slate-600'

          if (done) {
            if (isCorrect) {
              style = 'border-emerald-400 bg-emerald-50'
              labelStyle = 'bg-emerald-500 text-white'
            } else if (isSelected) {
              style = 'border-red-400 bg-red-50'
              labelStyle = 'bg-red-400 text-white'
            } else {
              style = 'border-slate-200 bg-white opacity-50'
            }
          } else if (isSelected) {
            style = 'border-blue-500 bg-blue-50'
            labelStyle = 'bg-blue-600 text-white'
          }

          return (
            <button
              key={opt.label}
              disabled={done}
              onClick={() => setSelected(opt.label)}
              className={`flex items-center gap-3 text-left px-3 py-2.5 rounded-lg border-2 transition-all text-sm ${style}`}
            >
              <span className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${labelStyle}`}>
                {done && isCorrect ? '✓' : done && isSelected && !isCorrect ? '✗' : opt.label}
              </span>
              <span className="text-slate-800">{opt.text}</span>
            </button>
          )
        })}
      </div>

      {done && (
        <div className={`mt-3 flex items-start gap-2 text-sm px-3 py-2.5 rounded-lg ${
          selected === q.answer
            ? 'bg-emerald-100 border border-emerald-200 text-emerald-800'
            : 'bg-amber-50 border border-amber-200 text-amber-800'
        }`}>
          <span className="text-base flex-shrink-0">{selected === q.answer ? '✅' : '💡'}</span>
          <div>
            {selected !== q.answer && (
              <p className="font-medium mb-0.5">Đáp án đúng: <strong>{q.answer}</strong></p>
            )}
            <p>{q.explanation}</p>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Wrong Answer Detail Card ─────────────────────────────────────────────────
function WrongAnswerCard({
  answer,
  index,
  gpt,
  loading,
}: {
  answer: AttemptAnswer
  index: number
  gpt: PerQuestionGPT | null
  loading: boolean
}) {
  const [practiceOpen, setPracticeOpen] = useState(false)

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">

      {/* ── Header: câu hỏi ── */}
      <div className="px-5 py-4 border-b border-slate-100">
        <div className="flex items-center gap-2 mb-2">
          <span className="flex-shrink-0 w-7 h-7 rounded-full bg-red-100 text-red-600 flex items-center justify-center text-sm font-bold">
            {index + 1}
          </span>
          <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">{answer.topic}</span>
        </div>
        <p className="text-base font-semibold text-slate-900 leading-snug">{answer.question_text}</p>
        <div className="flex gap-4 mt-3 text-sm">
          <span className="flex items-center gap-1.5 text-red-600 bg-red-50 px-3 py-1 rounded-lg border border-red-100">
            <span>✗</span> Bạn chọn: <strong>{answer.selected}</strong>
          </span>
          <span className="flex items-center gap-1.5 text-emerald-700 bg-emerald-50 px-3 py-1 rounded-lg border border-emerald-100">
            <span>✓</span> Đúng: <strong>{answer.correct}</strong>
          </span>
        </div>
      </div>

      {/* ── AI Analysis ── */}
      <div className="px-5 py-4">
        {loading ? (
          <div className="space-y-3 animate-pulse">
            <div className="h-4 bg-slate-100 rounded w-3/4" />
            <div className="h-4 bg-slate-100 rounded w-full" />
            <div className="h-4 bg-slate-100 rounded w-5/6" />
          </div>
        ) : gpt ? (
          <div className="space-y-4">

            {/* Tại sao sai */}
            <div className="rounded-xl bg-red-50 border border-red-100 px-4 py-3">
              <p className="text-xs font-bold text-red-500 uppercase tracking-wide mb-1.5">⚠ Tại sao bạn sai</p>
              <p className="text-sm text-slate-700 leading-relaxed">{gpt.why_wrong}</p>
            </div>

            {/* Giải thích đáp án đúng */}
            <div className="rounded-xl bg-emerald-50 border border-emerald-100 px-4 py-3">
              <p className="text-xs font-bold text-emerald-600 uppercase tracking-wide mb-1.5">✅ Giải thích đáp án đúng</p>
              <p className="text-sm text-slate-700 leading-relaxed">{gpt.correct_explanation}</p>
            </div>

            {/* Khái niệm cần nhớ */}
            <div className="rounded-xl bg-amber-50 border border-amber-100 px-4 py-3 flex items-start gap-2">
              <span className="text-lg flex-shrink-0">💡</span>
              <div>
                <p className="text-xs font-bold text-amber-600 uppercase tracking-wide mb-1">Ghi nhớ</p>
                <p className="text-sm text-slate-700 leading-relaxed">{gpt.key_concept}</p>
              </div>
            </div>

            {/* Bài tập luyện tập */}
            {gpt.practice.length > 0 && (
              <div className="rounded-xl border border-blue-200 overflow-hidden">
                <button
                  onClick={() => setPracticeOpen(v => !v)}
                  className="w-full flex items-center justify-between px-4 py-3 bg-blue-600 hover:bg-blue-700 transition-colors"
                >
                  <div className="flex items-center gap-2 text-white">
                    <span>📝</span>
                    <span className="font-semibold text-sm">Bài tập luyện tập</span>
                    <span className="bg-white/20 text-white text-xs px-2 py-0.5 rounded-full">{gpt.practice.length} câu</span>
                  </div>
                  <span className="text-white text-sm">{practiceOpen ? '▲ Thu lại' : '▼ Làm ngay'}</span>
                </button>

                {practiceOpen && (
                  <div className="p-4 space-y-4 bg-slate-50">
                    {gpt.practice.map((p, i) => (
                      <PracticeQuiz key={i} q={p} index={i} />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-slate-400 italic">Không có giải thích.</p>
        )}
      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function ResultsClient() {
  const [result, setResult] = useState<QuizResult | null>(null)
  const [gptMap, setGptMap] = useState<Record<number, PerQuestionGPT>>({})
  const [loadingGpt, setLoadingGpt] = useState(false)
  const [activeTab, setActiveTab] = useState<'review' | 'stats'>('review')

  useEffect(() => {
    const raw = sessionStorage.getItem('quiz_result')
    if (!raw) return
    const r = JSON.parse(raw) as QuizResult
    setResult(r)

    if (r.wrong_answers.length === 0) return

    setLoadingGpt(true)
    fetch('/api/gpt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ wrong_answers: r.wrong_answers, subject: r.subject }),
    })
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json() as Promise<{ per_question: PerQuestionGPT[] }>
      })
      .then(data => {
        const map: Record<number, PerQuestionGPT> = {}
        for (const item of data.per_question ?? []) map[item.question_id] = item
        setGptMap(map)
      })
      .catch(e => console.error('[GPT fetch error]', e))
      .finally(() => setLoadingGpt(false))
  }, [])

  if (!result) {
    return (
      <div className="text-center py-20">
        <p className="text-slate-500">Không tìm thấy kết quả.</p>
        <Link href="/student" className="mt-4 inline-block text-blue-700 hover:underline">← Về trang chủ</Link>
      </div>
    )
  }

  const subjectName = result.subject === 'math' ? 'Toán' : 'Tiếng Anh'
  const subjectEmoji = result.subject === 'math' ? '📐' : '📝'
  const correctCount = result.answers.filter(a => a.is_correct).length
  const wrongCount = result.wrong_answers.length

  return (
    <div className="max-w-2xl mx-auto pb-12 space-y-6">

      {/* ── Score Banner ── */}
      <div className={`rounded-2xl p-6 text-white ${
        result.percentage >= 70 ? 'bg-gradient-to-br from-emerald-600 to-emerald-700' :
        result.percentage >= 40 ? 'bg-gradient-to-br from-amber-500 to-amber-600' :
        'bg-gradient-to-br from-red-500 to-red-600'
      }`}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-white/70 text-sm mb-1">{subjectEmoji} Kết quả môn {subjectName}</p>
            <p className="text-4xl font-bold">{result.percentage}%</p>
            <p className="text-white/80 text-sm mt-1">{result.score}/{result.total} câu đúng</p>
          </div>
          <div className="text-right">
            <div className="text-5xl mb-2">
              {result.percentage >= 80 ? '🏆' : result.percentage >= 60 ? '⭐' : result.percentage >= 40 ? '📚' : '💪'}
            </div>
            <p className="text-white font-semibold text-sm">
              {result.percentage >= 80 ? 'Xuất sắc!' : result.percentage >= 60 ? 'Khá tốt!' : result.percentage >= 40 ? 'Cố gắng thêm!' : 'Cần ôn tập!'}
            </p>
          </div>
        </div>

        {/* Mini stat bar */}
        <div className="mt-4 flex gap-3 text-sm">
          <div className="flex items-center gap-1.5 bg-white/20 rounded-lg px-3 py-1.5">
            <span>✅</span> <span className="font-semibold">{correctCount}</span> <span className="text-white/70">đúng</span>
          </div>
          <div className="flex items-center gap-1.5 bg-white/20 rounded-lg px-3 py-1.5">
            <span>❌</span> <span className="font-semibold">{wrongCount}</span> <span className="text-white/70">sai</span>
          </div>
          {loadingGpt && (
            <div className="flex items-center gap-1.5 bg-white/20 rounded-lg px-3 py-1.5 animate-pulse">
              <span>🤖</span> <span className="text-white/80 text-xs">AI đang phân tích...</span>
            </div>
          )}
        </div>
      </div>

      {/* ── Recommendation ── */}
      <div className={`rounded-xl border p-4 flex items-start gap-3 ${
        result.recommendation.level === 'advance' ? 'bg-emerald-50 border-emerald-200' :
        result.recommendation.level === 'keep_practicing' ? 'bg-amber-50 border-amber-200' :
        'bg-red-50 border-red-200'
      }`}>
        <span className="text-2xl flex-shrink-0">
          {result.recommendation.level === 'advance' ? '🚀' : result.recommendation.level === 'keep_practicing' ? '💪' : '🔄'}
        </span>
        <div>
          <p className="font-semibold text-slate-900 text-sm">{result.recommendation.message}</p>
          {result.recommendation.weak_topics.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              <span className="text-xs text-slate-500">Cần ôn:</span>
              {result.recommendation.weak_topics.map(t => (
                <span key={t} className="text-xs bg-white border border-slate-200 px-2 py-0.5 rounded-full text-slate-700">{t}</span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Tabs ── */}
      <div className="flex border border-slate-200 rounded-xl overflow-hidden bg-white">
        {([
          { key: 'review', label: `📋 Xem lại bài (${result.answers.length})` },
          { key: 'stats', label: `📊 Thống kê chủ đề` },
        ] as const).map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex-1 py-3 text-sm font-medium transition-colors ${
              activeTab === tab.key
                ? 'bg-blue-700 text-white'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Tab: Review ── */}
      {activeTab === 'review' && (
        <div className="space-y-6">
          {/* Câu đúng */}
          {correctCount > 0 && (
            <div>
              <h2 className="text-sm font-bold text-emerald-700 uppercase tracking-wide mb-3 flex items-center gap-2">
                <span className="w-5 h-5 bg-emerald-500 rounded-full flex items-center justify-center text-white text-xs">✓</span>
                Câu trả lời đúng ({correctCount})
              </h2>
              <div className="space-y-2">
                {result.answers.filter(a => a.is_correct).map((a, i) => (
                  <div key={i} className="flex items-start gap-3 bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-3">
                    <span className="text-emerald-500 flex-shrink-0 mt-0.5">✅</span>
                    <div>
                      <p className="text-sm text-slate-800">{a.question_text}</p>
                      <p className="text-xs text-emerald-600 mt-1">Đáp án đúng: <strong>{a.correct}</strong> · <span className="text-slate-400">{a.topic}</span></p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Câu sai với AI */}
          {wrongCount > 0 && (
            <div>
              <h2 className="text-sm font-bold text-red-600 uppercase tracking-wide mb-3 flex items-center gap-2">
                <span className="w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-white text-xs">✗</span>
                Câu sai — Phân tích AI & Luyện tập ({wrongCount})
              </h2>
              <div className="space-y-5">
                {result.wrong_answers.map((a, i) => (
                  <WrongAnswerCard
                    key={a.question_id}
                    answer={a}
                    index={i}
                    gpt={gptMap[a.question_id] ?? null}
                    loading={loadingGpt && !gptMap[a.question_id]}
                  />
                ))}
              </div>
            </div>
          )}

          {wrongCount === 0 && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-8 text-center">
              <div className="text-5xl mb-3">🏆</div>
              <p className="font-bold text-emerald-800 text-lg">Hoàn hảo! Không có câu sai.</p>
              <p className="text-emerald-600 text-sm mt-1">Bạn đã nắm vững tất cả chủ đề trong bài này.</p>
            </div>
          )}
        </div>
      )}

      {/* ── Tab: Stats ── */}
      {activeTab === 'stats' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h2 className="font-semibold text-slate-900">Kết quả theo từng chủ đề</h2>
          {result.topic_stats.length === 0 ? (
            <p className="text-slate-400 text-sm">Chưa có dữ liệu.</p>
          ) : (
            <div className="space-y-4">
              {result.topic_stats.sort((a, b) => a.percentage - b.percentage).map(t => (
                <div key={t.topic} className="space-y-1.5">
                  <div className="flex justify-between items-center text-sm">
                    <span className="font-medium text-slate-800">{t.topic}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500 text-xs">{t.correct}/{t.total} câu</span>
                      <span className={`font-bold w-12 text-right ${
                        t.percentage >= 70 ? 'text-emerald-600' :
                        t.percentage >= 40 ? 'text-amber-600' : 'text-red-600'
                      }`}>{t.percentage}%</span>
                    </div>
                  </div>
                  <div className="bg-slate-100 rounded-full h-3 overflow-hidden">
                    <div
                      className={`h-3 rounded-full transition-all duration-700 ${
                        t.percentage >= 70 ? 'bg-emerald-500' :
                        t.percentage >= 40 ? 'bg-amber-400' : 'bg-red-500'
                      }`}
                      style={{ width: `${t.percentage}%` }}
                    />
                  </div>
                  {t.percentage < 50 && (
                    <p className="text-xs text-red-500 flex items-center gap-1">
                      <span>⚠</span> Chủ đề yếu — cần ôn tập thêm
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Actions ── */}
      <div className="flex gap-3 pt-2">
        <Link
          href={`/student/quiz/${result.subject}`}
          className="flex-1 py-3.5 bg-blue-700 text-white font-semibold rounded-xl hover:bg-blue-800 transition-colors text-center text-sm"
        >
          🔄 Làm lại bài
        </Link>
        <Link
          href="/student/progress"
          className="flex-1 py-3.5 bg-white text-slate-700 font-semibold rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors text-center text-sm"
        >
          📊 Xem tiến độ
        </Link>
        <Link
          href="/student"
          className="py-3.5 px-4 bg-white text-slate-500 font-medium rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors text-center text-sm"
        >
          🏠
        </Link>
      </div>
    </div>
  )
}
