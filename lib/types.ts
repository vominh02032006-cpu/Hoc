// ─── Domain Types ───────────────────────────────────────────────────────────

export type Role = 'student' | 'teacher'

export interface User {
  id: number
  name: string
  email: string
  role: Role
  class_name: string | null
  created_at: string
}

export interface Question {
  id: number
  grade: 10 | 12 | null
  subject: 'math' | 'english'
  topic: string
  difficulty: 'easy' | 'medium' | 'hard'
  question_text: string
  option_a: string
  option_b: string
  option_c: string
  option_d: string
  correct_answer: 'A' | 'B' | 'C' | 'D'
  explanation: string
  created_by: number
}

export interface QuizAttempt {
  id: number
  user_id: number
  subject: 'math' | 'english'
  score: number
  total: number
  percentage: number
  completed_at: string
  answers: AttemptAnswer[]
}

export interface AttemptAnswer {
  question_id: number
  question_text: string
  topic: string
  selected: string
  correct: string
  is_correct: boolean
}

export interface TopicStat {
  topic: string
  total: number
  correct: number
  percentage: number
}

export interface ProgressData {
  recent_attempts: QuizAttempt[]
  topic_stats: TopicStat[]
  recommendation: Recommendation
  math_avg: number
  english_avg: number
}

export interface Recommendation {
  level: 'review_basics' | 'keep_practicing' | 'advance'
  message: string
  weak_topics: string[]
}

export interface GPTResponse {
  explanation: string
  practice_questions: string[]
  summary: string
}

export interface SessionUser {
  id: number
  name: string
  email: string
  role: Role
}
