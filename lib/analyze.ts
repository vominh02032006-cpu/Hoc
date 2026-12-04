import type { AttemptAnswer, TopicStat, Recommendation } from './types'

/**
 * Rule-based AI: Phân tích lỗi sai theo chuyên đề
 */
export function analyzeAnswers(answers: AttemptAnswer[]): TopicStat[] {
  const map = new Map<string, { total: number; correct: number }>()

  for (const a of answers) {
    const stat = map.get(a.topic) ?? { total: 0, correct: 0 }
    stat.total++
    if (a.is_correct) stat.correct++
    map.set(a.topic, stat)
  }

  return Array.from(map.entries()).map(([topic, stat]) => ({
    topic,
    total: stat.total,
    correct: stat.correct,
    percentage: stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0,
  }))
}

/**
 * Thuật toán gợi ý học tập:
 * - Sai > 60% (đúng < 40%) → học lại cơ bản
 * - Đúng > 80% → nâng mức độ
 * - Còn lại → tiếp tục luyện tập
 */
export function buildRecommendation(
  topicStats: TopicStat[],
  percentage: number
): Recommendation {
  const weakTopics = topicStats
    .filter(t => t.percentage < 50)
    .map(t => t.topic)

  const repeatedWeak = topicStats
    .filter(t => t.percentage < 40 && t.total >= 2)
    .map(t => t.topic)

  if (percentage < 40 || repeatedWeak.length > 0) {
    return {
      level: 'review_basics',
      message: 'Bạn cần ôn lại kiến thức cơ bản. Tập trung vào các chủ đề yếu trước.',
      weak_topics: weakTopics.length > 0 ? weakTopics : topicStats.slice(0, 2).map(t => t.topic),
    }
  }

  if (percentage > 80 && weakTopics.length === 0) {
    return {
      level: 'advance',
      message: 'Bạn đang tiến bộ rất tốt! Hãy thử thách bản thân với các bài tập nâng cao.',
      weak_topics: [],
    }
  }

  return {
    level: 'keep_practicing',
    message: 'Bạn đang trên đà tiến bộ. Tiếp tục luyện tập để cải thiện điểm số.',
    weak_topics: weakTopics,
  }
}

export function buildGPTPrompt(
  wrongAnswers: AttemptAnswer[],
  subject: string
): string {
  if (wrongAnswers.length === 0) return ''

  const subject_vn = subject === 'math' ? 'Toán' : 'Tiếng Anh'
  const errorList = wrongAnswers
    .slice(0, 5) // limit to 5 to keep prompt short
    .map(
      (a, i) =>
        `${i + 1}. [${a.topic}] Câu hỏi: "${a.question_text}" — Học sinh chọn: ${a.selected}, Đáp án đúng: ${a.correct}`
    )
    .join('\n')

  return `Bạn là giáo viên ${subject_vn} giỏi, đang hỗ trợ học sinh THPT phân tích lỗi sai.

Học sinh vừa làm bài và mắc các lỗi sau:
${errorList}

Hãy:
1. Giải thích ngắn gọn (1-2 câu) tại sao mỗi lỗi sai, bằng tiếng Việt, dễ hiểu.
2. Tóm tắt kiến thức cần ghi nhớ (2-3 điểm).
3. Đưa ra 2 câu hỏi tương tự để luyện tập, kèm đáp án.

Trả lời bằng tiếng Việt, ngắn gọn, thân thiện.`
}
