import { neon, neonConfig, type NeonQueryFunction } from '@neondatabase/serverless'

// Allow non-WebSocket connections in Node.js environments
neonConfig.fetchConnectionCache = true

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type SqlClient = NeonQueryFunction<any, any>

let _sql: SqlClient | null = null

export function sql(): SqlClient {
  if (!_sql) {
    const url = process.env.DATABASE_URL
    if (!url) throw new Error('DATABASE_URL environment variable is not set')
    _sql = neon(url) as SqlClient
  }
  return _sql
}

/** Normalize Neon query result to a plain array */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function rows<T = Record<string, any>>(result: unknown): T[] {
  if (Array.isArray(result)) return result as T[]
  // FullQueryResults shape
  const r = result as { rows?: T[] }
  return r.rows ?? []
}

// ─── Init schema ─────────────────────────────────────────────────────────────

export async function initDb() {
  const db = sql()
  await db`
    CREATE TABLE IF NOT EXISTS users (
      id          SERIAL PRIMARY KEY,
      name        TEXT NOT NULL,
      email       TEXT NOT NULL UNIQUE,
      password    TEXT NOT NULL,
      role        TEXT NOT NULL DEFAULT 'student',
      class_name  TEXT,
      created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `
  await db`
    CREATE TABLE IF NOT EXISTS questions (
      id              SERIAL PRIMARY KEY,
      grade           SMALLINT,
      subject         TEXT NOT NULL,
      topic           TEXT NOT NULL,
      difficulty      TEXT NOT NULL DEFAULT 'medium',
      question_text   TEXT NOT NULL,
      option_a        TEXT NOT NULL,
      option_b        TEXT NOT NULL,
      option_c        TEXT NOT NULL,
      option_d        TEXT NOT NULL,
      correct_answer  TEXT NOT NULL,
      explanation     TEXT NOT NULL DEFAULT '',
      created_by      INTEGER NOT NULL DEFAULT 1
    )
  `
  await db`ALTER TABLE questions ADD COLUMN IF NOT EXISTS grade SMALLINT`
  await db`
    CREATE TABLE IF NOT EXISTS quiz_attempts (
      id            SERIAL PRIMARY KEY,
      user_id       INTEGER NOT NULL,
      subject       TEXT NOT NULL,
      score         INTEGER NOT NULL,
      total         INTEGER NOT NULL,
      percentage    REAL NOT NULL,
      completed_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `
  await db`
    CREATE TABLE IF NOT EXISTS attempt_answers (
      id              SERIAL PRIMARY KEY,
      attempt_id      INTEGER NOT NULL,
      question_id     INTEGER NOT NULL,
      question_text   TEXT NOT NULL,
      topic           TEXT NOT NULL,
      selected        TEXT NOT NULL,
      correct         TEXT NOT NULL,
      is_correct      BOOLEAN NOT NULL
    )
  `
  await seedIfEmpty(db)
}

async function seedIfEmpty(db: SqlClient) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rows = await db`SELECT COUNT(*)::int as c FROM users` as any[]
  if (rows[0].c > 0) return

  const bcrypt = await import('bcryptjs')
  const teacherHash = bcrypt.default.hashSync('teacher123', 10)
  const studentHash = bcrypt.default.hashSync('student123', 10)

  if (process.env.NODE_ENV !== 'production') {
    await db`INSERT INTO users (name, email, password, role) VALUES ('Giáo viên Demo', 'teacher@edu.ai', ${teacherHash}, 'teacher')`
  }
  await db`INSERT INTO users (name, email, password, role, class_name) VALUES ('Học sinh Demo', 'student@edu.ai', ${studentHash}, 'student', '10A1')`

  const mathQuestions = [
    { topic: 'Đại số - Phương trình bậc 1', difficulty: 'easy', question_text: 'Giải phương trình: 2x + 4 = 10', option_a: 'x = 2', option_b: 'x = 3', option_c: 'x = 4', option_d: 'x = 7', correct_answer: 'B', explanation: 'Chuyển vế: 2x = 10 - 4 = 6, nên x = 6/2 = 3.' },
    { topic: 'Đại số - Phương trình bậc 1', difficulty: 'easy', question_text: 'Giải phương trình: 3x - 9 = 0', option_a: 'x = 0', option_b: 'x = 3', option_c: 'x = 9', option_d: 'x = -3', correct_answer: 'B', explanation: '3x = 9 → x = 3.' },
    { topic: 'Đại số - Phương trình bậc 2', difficulty: 'medium', question_text: 'Nghiệm của phương trình x² - 5x + 6 = 0 là?', option_a: 'x = 1 và x = 6', option_b: 'x = 2 và x = 3', option_c: 'x = -2 và x = -3', option_d: 'x = 3 và x = 4', correct_answer: 'B', explanation: 'Phân tích: (x-2)(x-3) = 0 → x = 2 hoặc x = 3.' },
    { topic: 'Đại số - Phương trình bậc 2', difficulty: 'medium', question_text: 'Phương trình x² - 4 = 0 có nghiệm là?', option_a: 'x = 4', option_b: 'x = 2', option_c: 'x = ±2', option_d: 'x = ±4', correct_answer: 'C', explanation: 'x² = 4 → x = ±2.' },
    { topic: 'Hình học - Tam giác', difficulty: 'easy', question_text: 'Tam giác có ba cạnh 3, 4, 5. Tam giác đó là tam giác gì?', option_a: 'Tam giác đều', option_b: 'Tam giác vuông', option_c: 'Tam giác tù', option_d: 'Tam giác nhọn', correct_answer: 'B', explanation: '3² + 4² = 9 + 16 = 25 = 5², thỏa định lý Pytago → tam giác vuông.' },
    { topic: 'Hình học - Diện tích', difficulty: 'easy', question_text: 'Diện tích hình chữ nhật có chiều dài 8 cm và chiều rộng 5 cm là bao nhiêu?', option_a: '13 cm²', option_b: '26 cm²', option_c: '40 cm²', option_d: '45 cm²', correct_answer: 'C', explanation: 'S = dài × rộng = 8 × 5 = 40 cm².' },
    { topic: 'Số học - Tỉ lệ phần trăm', difficulty: 'easy', question_text: '30% của 200 bằng bao nhiêu?', option_a: '40', option_b: '50', option_c: '60', option_d: '70', correct_answer: 'C', explanation: '30/100 × 200 = 60.' },
    { topic: 'Số học - Tỉ lệ phần trăm', difficulty: 'medium', question_text: 'Một mặt hàng giảm giá 20% còn 160.000đ. Giá gốc là bao nhiêu?', option_a: '180.000đ', option_b: '192.000đ', option_c: '200.000đ', option_d: '210.000đ', correct_answer: 'C', explanation: 'Giá còn lại = 80% giá gốc → giá gốc = 160.000 / 0.8 = 200.000đ.' },
    { topic: 'Đại số - Bất phương trình', difficulty: 'medium', question_text: 'Giải bất phương trình: 2x - 3 > 7', option_a: 'x > 2', option_b: 'x > 5', option_c: 'x < 5', option_d: 'x > 10', correct_answer: 'B', explanation: '2x > 10 → x > 5.' },
    { topic: 'Hàm số - Đồ thị', difficulty: 'hard', question_text: 'Hàm số y = 2x + 3 đi qua điểm nào sau đây?', option_a: '(1, 4)', option_b: '(0, 2)', option_c: '(1, 5)', option_d: '(-1, 2)', correct_answer: 'C', explanation: 'Thay x=1: y = 2(1)+3 = 5. Điểm (1,5) thuộc đồ thị.' },
  ]

  const englishQuestions = [
    { topic: 'Grammar - Present Simple', difficulty: 'easy', question_text: 'She ___ to school every day.', option_a: 'go', option_b: 'goes', option_c: 'going', option_d: 'gone', correct_answer: 'B', explanation: 'Chủ ngữ "She" (ngôi 3 số ít) trong thì hiện tại đơn thêm -s/-es vào động từ → "goes".' },
    { topic: 'Grammar - Present Simple', difficulty: 'easy', question_text: 'They ___ football on Sundays.', option_a: 'plays', option_b: 'play', option_c: 'playing', option_d: 'played', correct_answer: 'B', explanation: 'Chủ ngữ "They" (ngôi 3 số nhiều) dùng động từ nguyên mẫu → "play".' },
    { topic: 'Grammar - Past Simple', difficulty: 'easy', question_text: 'Yesterday, I ___ a book.', option_a: 'read', option_b: 'reads', option_c: 'reading', option_d: 'readed', correct_answer: 'A', explanation: '"Read" là động từ bất quy tắc, quá khứ vẫn là "read".' },
    { topic: 'Grammar - Past Simple', difficulty: 'medium', question_text: 'She ___ to the store last night.', option_a: 'go', option_b: 'goes', option_c: 'went', option_d: 'gone', correct_answer: 'C', explanation: 'Quá khứ của "go" là "went" (động từ bất quy tắc).' },
    { topic: 'Vocabulary - Daily Life', difficulty: 'easy', question_text: 'What is the meaning of "magnificent"?', option_a: 'Very small', option_b: 'Very beautiful and impressive', option_c: 'Very loud', option_d: 'Very fast', correct_answer: 'B', explanation: '"Magnificent" có nghĩa là tuyệt đẹp, ấn tượng.' },
    { topic: 'Grammar - Articles', difficulty: 'easy', question_text: 'I saw ___ elephant at the zoo.', option_a: 'a', option_b: 'an', option_c: 'the', option_d: 'no article', correct_answer: 'B', explanation: '"Elephant" bắt đầu bằng nguyên âm → dùng "an".' },
    { topic: 'Grammar - Comparatives', difficulty: 'medium', question_text: 'This book is ___ than that one.', option_a: 'more interesting', option_b: 'interestinger', option_c: 'most interesting', option_d: 'interestingest', correct_answer: 'A', explanation: '"Interesting" là tính từ dài, dùng "more" để so sánh hơn.' },
    { topic: 'Grammar - Future Tense', difficulty: 'medium', question_text: 'I think it ___ tomorrow.', option_a: 'will rain', option_b: 'rains', option_c: 'rained', option_d: 'is rain', correct_answer: 'A', explanation: 'Dùng "will + V" để diễn đạt dự đoán trong tương lai.' },
    { topic: 'Grammar - Present Continuous', difficulty: 'medium', question_text: 'They ___ a movie right now.', option_a: 'watch', option_b: 'watches', option_c: 'are watching', option_d: 'watched', correct_answer: 'C', explanation: '"Right now" chỉ hành động đang xảy ra → dùng thì hiện tại tiếp diễn "are watching".' },
    { topic: 'Vocabulary - Synonyms', difficulty: 'hard', question_text: 'Which word is a synonym of "diligent"?', option_a: 'Lazy', option_b: 'Hardworking', option_c: 'Careless', option_d: 'Slow', correct_answer: 'B', explanation: '"Diligent" = chăm chỉ, đồng nghĩa với "hardworking".' },
  ]

  for (const q of mathQuestions) {
    await db`INSERT INTO questions (subject, topic, difficulty, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, created_by)
      VALUES ('math', ${q.topic}, ${q.difficulty}, ${q.question_text}, ${q.option_a}, ${q.option_b}, ${q.option_c}, ${q.option_d}, ${q.correct_answer}, ${q.explanation}, 1)`
  }
  for (const q of englishQuestions) {
    await db`INSERT INTO questions (subject, topic, difficulty, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, created_by)
      VALUES ('english', ${q.topic}, ${q.difficulty}, ${q.question_text}, ${q.option_a}, ${q.option_b}, ${q.option_c}, ${q.option_d}, ${q.correct_answer}, ${q.explanation}, 1)`
  }
}
