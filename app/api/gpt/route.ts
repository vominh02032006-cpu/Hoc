import { NextRequest } from 'next/server'
import { getSession } from '@/lib/auth'
import type { AttemptAnswer } from '@/lib/types'

export interface PracticeQuestion {
  question: string
  options: { label: string; text: string }[]
  answer: string
  explanation: string
}

export interface PerQuestionGPT {
  question_id: number
  why_wrong: string
  correct_explanation: string
  key_concept: string
  practice: PracticeQuestion[]
}

interface FullAnswer extends AttemptAnswer {
  option_a?: string
  option_b?: string
  option_c?: string
  option_d?: string
  db_explanation?: string
}

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const { wrong_answers, subject } = await req.json() as {
    wrong_answers: FullAnswer[]
    subject: string
  }

  if (!wrong_answers || wrong_answers.length === 0) {
    return Response.json({ per_question: [] })
  }

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return Response.json({ per_question: wrong_answers.map(a => buildFallback(a, subject)) })
  }

  try {
    const subjectVn = subject === 'math' ? 'Toán' : 'Tiếng Anh'
    const prompt = buildPrompt(wrong_answers, subjectVn)
    const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${apiKey}`

    const res = await fetch(GEMINI_URL,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.6, maxOutputTokens: 3000, responseMimeType: 'application/json' },
        }),
      }
    )

    const responseText = await res.text()
    if (res.status === 429) {
      // Rate limited — wait 3s and retry once
      console.log('[GPT] Rate limited, retrying in 3s...')
      await new Promise(r => setTimeout(r, 3000))
      const res2 = await fetch(GEMINI_URL,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.6, maxOutputTokens: 3000, responseMimeType: 'application/json' },
          }),
        }
      )
      if (!res2.ok) {
        console.error('[GPT] Retry failed:', res2.status)
        throw new Error(`Gemini retry ${res2.status}`)
      }
      const data2 = JSON.parse(await res2.text())
      const raw2 = data2.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}'
      const parsed2 = JSON.parse(raw2) as { questions: PerQuestionGPT[] }
      if (!parsed2.questions?.length) throw new Error('Empty retry response')
      return Response.json({ per_question: parsed2.questions })
    }
    if (!res.ok) { console.error('[GPT] Gemini error:', responseText.slice(0, 200)); throw new Error(`Gemini ${res.status}`) }

    const data = JSON.parse(responseText)
    const raw = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}'
    const parsed = JSON.parse(raw) as { questions: PerQuestionGPT[] }

    if (!parsed.questions?.length) throw new Error('Empty response')
    return Response.json({ per_question: parsed.questions })
  } catch (err) {
    console.error('[GPT] Exception:', err)
    return Response.json({ per_question: wrong_answers.map(a => buildFallback(a, subject)) })
  }
}

function buildPrompt(answers: FullAnswer[], subjectVn: string): string {
  const list = answers.slice(0, 5).map((a, i) => {
    const opts = a.option_a
      ? `\n  A: ${a.option_a}\n  B: ${a.option_b}\n  C: ${a.option_c}\n  D: ${a.option_d}`
      : ''
    return `Câu ${i + 1} [id=${a.question_id}]\n  Câu hỏi: "${a.question_text}"${opts}\n  Học sinh chọn: ${a.selected} (SAI)\n  Đáp án đúng: ${a.correct}\n  Chủ đề: ${a.topic}`
  }).join('\n\n')

  return `Bạn là giáo viên ${subjectVn} THPT. Học sinh mắc lỗi sau:\n\n${list}\n\nVới MỖI câu, trả về JSON (CHỈ JSON thuần túy):\n{"questions":[{"question_id":<id>,"why_wrong":"<2-3 câu giải thích CỤ THỂ tại sao sai, nêu rõ điểm nhầm>","correct_explanation":"<3-4 câu giải thích từng BƯỚC đáp án đúng>","key_concept":"<công thức/mẹo nhớ ngắn gọn>","practice":[{"question":"<câu luyện tập 1 cùng chủ đề>","options":[{"label":"A","text":"..."},{"label":"B","text":"..."},{"label":"C","text":"..."},{"label":"D","text":"..."}],"answer":"<A/B/C/D>","explanation":"<giải thích ngắn>"},{"question":"<câu luyện tập 2>","options":[{"label":"A","text":"..."},{"label":"B","text":"..."},{"label":"C","text":"..."},{"label":"D","text":"..."}],"answer":"<A/B/C/D>","explanation":"<giải thích ngắn>"}]}]}\nTiếng Việt, thân thiện THPT, JSON thuần túy.`
}

function getOptionText(a: FullAnswer, label: string): string {
  const map: Record<string, string | undefined> = { A: a.option_a, B: a.option_b, C: a.option_c, D: a.option_d }
  return map[label] ?? ''
}

function buildKeyConceptFromTopic(topic: string): string {
  const t = topic.toLowerCase()
  if (t.includes('phương trình bậc 1')) return 'ax + b = c → x = (c - b) / a. Kiểm tra lại bằng cách thay x vào phương trình gốc.'
  if (t.includes('phương trình bậc 2')) return 'x = (-b ± √Δ) / 2a, Δ = b² - 4ac. Δ>0: 2 nghiệm, Δ=0: nghiệm kép, Δ<0: vô nghiệm.'
  if (t.includes('bất phương trình')) return 'Nhân/chia với số âm → đổi chiều bất đẳng thức.'
  if (t.includes('tam giác')) return 'Pytago: a² + b² = c² → tam giác vuông.'
  if (t.includes('diện tích')) return 'S(chữ nhật)=d×r | S(vuông)=a² | S(tam giác)=½×a×h'
  if (t.includes('phần trăm')) return 'x% của A = A×x/100. Giá trị gốc = kết quả ÷ (x/100).'
  if (t.includes('present simple')) return 'He/She/It + V-s/es | I/You/We/They + V nguyên mẫu.'
  if (t.includes('past simple')) return 'V quy tắc: +ed. V bất quy tắc: học thuộc cột 2.'
  if (t.includes('articles')) return '"an" + âm nguyên âm. "a" + âm phụ âm.'
  if (t.includes('future')) return 'Will + V nguyên mẫu (dự đoán/quyết định tức thời).'
  if (t.includes('continuous')) return 'am/is/are + V-ing. Dấu hiệu: now, right now, at the moment.'
  if (t.includes('comparatives')) return 'Ngắn: +er. Dài (2+ âm tiết): more + adj.'
  return `Ôn lại lý thuyết chủ đề "${topic}".`
}

// ─── Practice bank hardcoded per topic ───────────────────────────────────────
const PRACTICE: Record<string, PracticeQuestion[]> = {
  'phương trình bậc 1': [
    { question: 'Giải phương trình: 5x - 15 = 0', options: [{label:'A',text:'x = 0'},{label:'B',text:'x = 3'},{label:'C',text:'x = 5'},{label:'D',text:'x = 15'}], answer: 'B', explanation: 'Bước 1: chuyển vế → 5x = 0 + 15 = 15. Bước 2: chia 2 vế cho 5 → x = 15 ÷ 5 = 3. Kiểm tra: 5(3)-15=0 ✓' },
    { question: 'Giải phương trình: 4x + 8 = 20', options: [{label:'A',text:'x = 2'},{label:'B',text:'x = 3'},{label:'C',text:'x = 4'},{label:'D',text:'x = 7'}], answer: 'B', explanation: 'Bước 1: 4x = 20 - 8 = 12. Bước 2: x = 12 ÷ 4 = 3. Kiểm tra: 4(3)+8=20 ✓' },
    { question: 'Giải phương trình: 2x - 6 = 4', options: [{label:'A',text:'x = 1'},{label:'B',text:'x = 5'},{label:'C',text:'x = 4'},{label:'D',text:'x = 2'}], answer: 'B', explanation: 'Bước 1: 2x = 4 + 6 = 10. Bước 2: x = 10 ÷ 2 = 5. Kiểm tra: 2(5)-6=4 ✓' },
    { question: 'Giải phương trình: 7x - 14 = 0', options: [{label:'A',text:'x = 1'},{label:'B',text:'x = 2'},{label:'C',text:'x = 7'},{label:'D',text:'x = 14'}], answer: 'B', explanation: 'Bước 1: 7x = 14. Bước 2: x = 14 ÷ 7 = 2. Kiểm tra: 7(2)-14=0 ✓' },
    { question: 'Giải phương trình: 3x + 9 = 0', options: [{label:'A',text:'x = 3'},{label:'B',text:'x = -3'},{label:'C',text:'x = 9'},{label:'D',text:'x = -9'}], answer: 'B', explanation: 'Bước 1: 3x = 0 - 9 = -9. Bước 2: x = -9 ÷ 3 = -3. Kiểm tra: 3(-3)+9=0 ✓' },
  ],
  'phương trình bậc 2': [
    { question: 'Phương trình x² - 9 = 0 có nghiệm là?', options: [{label:'A',text:'x = 9'},{label:'B',text:'x = ±3'},{label:'C',text:'x = 3'},{label:'D',text:'x = ±9'}], answer: 'B', explanation: 'x² = 9 → √9 = 3 → x = ±3. Phương trình bậc 2 có 2 nghiệm trái dấu.' },
    { question: 'Nghiệm của x² - 7x + 12 = 0?', options: [{label:'A',text:'x=3 và x=4'},{label:'B',text:'x=2 và x=6'},{label:'C',text:'x=1 và x=12'},{label:'D',text:'x=-3 và x=-4'}], answer: 'A', explanation: 'Phân tích: tìm 2 số có tổng 7 và tích 12 → 3 và 4. (x-3)(x-4)=0 → x=3 hoặc x=4.' },
    { question: 'Phương trình x² + 2x - 8 = 0 có nghiệm?', options: [{label:'A',text:'x=2 và x=-4'},{label:'B',text:'x=-2 và x=4'},{label:'C',text:'x=1 và x=-8'},{label:'D',text:'x=-1 và x=8'}], answer: 'A', explanation: 'Tìm 2 số tổng = 2, tích = -8 → 4 và -2. (x+4)(x-2)=0 → x=-4 hoặc x=2.' },
    { question: 'Phương trình x² - 16 = 0 có nghiệm?', options: [{label:'A',text:'x = 4'},{label:'B',text:'x = ±4'},{label:'C',text:'x = ±8'},{label:'D',text:'x = 16'}], answer: 'B', explanation: 'x² = 16 → x = ±√16 = ±4.' },
    { question: 'Phương trình x² - 6x + 9 = 0 có nghiệm?', options: [{label:'A',text:'x = 3'},{label:'B',text:'x = ±3'},{label:'C',text:'x = 6'},{label:'D',text:'x = 9'}], answer: 'A', explanation: '(x-3)² = 0 → x = 3 (nghiệm kép).' },
  ],
  'bất phương trình': [
    { question: 'Giải: 3x + 6 > 0', options: [{label:'A',text:'x > 2'},{label:'B',text:'x > -2'},{label:'C',text:'x < -2'},{label:'D',text:'x < 2'}], answer: 'B', explanation: 'Bước 1: 3x > -6. Bước 2: chia cả 2 vế cho 3 (số dương, không đổi chiều) → x > -2.' },
    { question: 'Giải: 5 - 2x ≥ 1', options: [{label:'A',text:'x ≥ 2'},{label:'B',text:'x ≤ 2'},{label:'C',text:'x ≥ -2'},{label:'D',text:'x ≤ -2'}], answer: 'B', explanation: 'Bước 1: -2x ≥ 1-5 = -4. Bước 2: chia -2 (số âm → đổi chiều ≥ thành ≤) → x ≤ 2.' },
    { question: 'Giải: 4x - 12 < 0', options: [{label:'A',text:'x < 3'},{label:'B',text:'x > 3'},{label:'C',text:'x < -3'},{label:'D',text:'x > -3'}], answer: 'A', explanation: 'Bước 1: 4x < 12. Bước 2: chia 4 (số dương, không đổi chiều) → x < 3.' },
    { question: 'Giải: -3x + 9 > 0', options: [{label:'A',text:'x > 3'},{label:'B',text:'x < 3'},{label:'C',text:'x > -3'},{label:'D',text:'x < -3'}], answer: 'B', explanation: 'Bước 1: -3x > -9. Bước 2: chia -3 (số âm → đổi chiều > thành <) → x < 3.' },
  ],
  'tam giác': [
    { question: 'Tam giác 5, 12, 13 là tam giác gì?', options: [{label:'A',text:'Đều'},{label:'B',text:'Cân'},{label:'C',text:'Vuông'},{label:'D',text:'Tù'}], answer: 'C', explanation: 'Kiểm tra Pytago: 5²+12² = 25+144 = 169 = 13² ✓ → tam giác vuông.' },
    { question: 'Tam giác đều cạnh 6cm có chu vi?', options: [{label:'A',text:'12cm'},{label:'B',text:'18cm'},{label:'C',text:'24cm'},{label:'D',text:'36cm'}], answer: 'B', explanation: 'Tam giác đều có 3 cạnh bằng nhau → C = 3 × 6 = 18cm.' },
    { question: 'Tam giác vuông có 2 cạnh góc vuông 6 và 8. Cạnh huyền là?', options: [{label:'A',text:'10'},{label:'B',text:'12'},{label:'C',text:'14'},{label:'D',text:'7'}], answer: 'A', explanation: 'Pytago: c² = 6²+8² = 36+64 = 100 → c = √100 = 10.' },
    { question: 'Tam giác cân 2 cạnh bằng nhau = 7cm, đáy 4cm. Chu vi?', options: [{label:'A',text:'14cm'},{label:'B',text:'15cm'},{label:'C',text:'18cm'},{label:'D',text:'11cm'}], answer: 'C', explanation: 'C = 7+7+4 = 18cm.' },
  ],
  'diện tích': [
    { question: 'Hình vuông cạnh 7cm có diện tích?', options: [{label:'A',text:'14cm²'},{label:'B',text:'28cm²'},{label:'C',text:'49cm²'},{label:'D',text:'56cm²'}], answer: 'C', explanation: 'S = a² = 7² = 49cm².' },
    { question: 'Tam giác đáy 10cm cao 6cm có diện tích?', options: [{label:'A',text:'60cm²'},{label:'B',text:'30cm²'},{label:'C',text:'16cm²'},{label:'D',text:'120cm²'}], answer: 'B', explanation: 'S = ½ × đáy × chiều cao = ½ × 10 × 6 = 30cm².' },
    { question: 'Hình chữ nhật dài 12cm rộng 4cm có diện tích?', options: [{label:'A',text:'16cm²'},{label:'B',text:'32cm²'},{label:'C',text:'48cm²'},{label:'D',text:'64cm²'}], answer: 'C', explanation: 'S = dài × rộng = 12 × 4 = 48cm².' },
    { question: 'Hình tròn bán kính 5cm có diện tích (π≈3.14)?', options: [{label:'A',text:'15.7cm²'},{label:'B',text:'31.4cm²'},{label:'C',text:'78.5cm²'},{label:'D',text:'157cm²'}], answer: 'C', explanation: 'S = π × r² = 3.14 × 5² = 3.14 × 25 = 78.5cm².' },
  ],
  'tỉ lệ phần trăm': [
    { question: '25% của 80 bằng bao nhiêu?', options: [{label:'A',text:'15'},{label:'B',text:'20'},{label:'C',text:'25'},{label:'D',text:'40'}], answer: 'B', explanation: '25% × 80 = 25/100 × 80 = 20.' },
    { question: 'Áo giảm 30%, giá mới 140.000đ. Giá gốc?', options: [{label:'A',text:'170.000đ'},{label:'B',text:'182.000đ'},{label:'C',text:'200.000đ'},{label:'D',text:'210.000đ'}], answer: 'C', explanation: 'Giá mới = 70% giá gốc → giá gốc = 140.000 ÷ 0.7 = 200.000đ.' },
    { question: '40% của 150 bằng bao nhiêu?', options: [{label:'A',text:'40'},{label:'B',text:'50'},{label:'C',text:'60'},{label:'D',text:'70'}], answer: 'C', explanation: '40/100 × 150 = 0.4 × 150 = 60.' },
    { question: 'Lớp 40 học sinh, 60% là nữ. Số nữ là?', options: [{label:'A',text:'16'},{label:'B',text:'20'},{label:'C',text:'24'},{label:'D',text:'28'}], answer: 'C', explanation: '60% × 40 = 0.6 × 40 = 24 học sinh nữ.' },
  ],
  'hàm số': [
    { question: 'Hàm y = 3x - 2 đi qua điểm nào?', options: [{label:'A',text:'(1,2)'},{label:'B',text:'(1,1)'},{label:'C',text:'(2,4)'},{label:'D',text:'(0,3)'}], answer: 'B', explanation: 'Thay x=1: y = 3(1)-2 = 1 → điểm (1,1).' },
    { question: 'Điểm nào thuộc y = x + 4?', options: [{label:'A',text:'(2,5)'},{label:'B',text:'(2,6)'},{label:'C',text:'(3,6)'},{label:'D',text:'(1,4)'}], answer: 'B', explanation: 'Thay x=2: y = 2+4 = 6 → điểm (2,6).' },
    { question: 'Hàm y = 2x + 1 đi qua điểm nào?', options: [{label:'A',text:'(1,2)'},{label:'B',text:'(1,3)'},{label:'C',text:'(2,5)'},{label:'D',text:'(0,2)'}], answer: 'B', explanation: 'Thay x=1: y = 2+1 = 3 → điểm (1,3).' },
    { question: 'Điểm nào KHÔNG thuộc y = 2x?', options: [{label:'A',text:'(0,0)'},{label:'B',text:'(1,2)'},{label:'C',text:'(2,5)'},{label:'D',text:'(3,6)'}], answer: 'C', explanation: 'Thay x=2: y = 2×2 = 4 ≠ 5 → (2,5) không thuộc đồ thị.' },
  ],
  'present simple': [
    { question: 'He ___ basketball every weekend.', options: [{label:'A',text:'play'},{label:'B',text:'plays'},{label:'C',text:'playing'},{label:'D',text:'played'}], answer: 'B', explanation: '"He" ngôi 3 số ít → thêm -s: plays. Không dùng "play" vì đó là nguyên mẫu.' },
    { question: 'We ___ English every day.', options: [{label:'A',text:'studies'},{label:'B',text:'studying'},{label:'C',text:'study'},{label:'D',text:'studied'}], answer: 'C', explanation: '"We" số nhiều → V nguyên mẫu: study. "Studies" chỉ dùng cho he/she/it.' },
    { question: 'My sister ___ to work by bus.', options: [{label:'A',text:'go'},{label:'B',text:'goes'},{label:'C',text:'going'},{label:'D',text:'went'}], answer: 'B', explanation: '"My sister" = she (ngôi 3 số ít) → thêm -es: goes.' },
    { question: 'The sun ___ in the east.', options: [{label:'A',text:'rise'},{label:'B',text:'rises'},{label:'C',text:'rising'},{label:'D',text:'rose'}], answer: 'B', explanation: 'Sự thật hiển nhiên dùng hiện tại đơn. "The sun" = it → rises.' },
    { question: 'Birds ___ south in winter.', options: [{label:'A',text:'flies'},{label:'B',text:'flying'},{label:'C',text:'fly'},{label:'D',text:'flew'}], answer: 'C', explanation: '"Birds" số nhiều → V nguyên mẫu: fly. "Flies" chỉ dùng cho he/she/it.' },
  ],
  'past simple': [
    { question: 'Last night, she ___ a meal.', options: [{label:'A',text:'cook'},{label:'B',text:'cooks'},{label:'C',text:'cooked'},{label:'D',text:'cooking'}], answer: 'C', explanation: '"Last night" → quá khứ. "Cook" quy tắc → +ed = cooked.' },
    { question: 'They ___ to cinema last Saturday.', options: [{label:'A',text:'go'},{label:'B',text:'goes'},{label:'C',text:'gone'},{label:'D',text:'went'}], answer: 'D', explanation: '"Last Saturday" → quá khứ. "Go" bất quy tắc → cột 2: went.' },
    { question: 'She ___ her keys yesterday.', options: [{label:'A',text:'lose'},{label:'B',text:'lost'},{label:'C',text:'loosed'},{label:'D',text:'loses'}], answer: 'B', explanation: '"Yesterday" → quá khứ. "Lose" bất quy tắc → lost.' },
    { question: 'He ___ a letter to his friend two days ago.', options: [{label:'A',text:'write'},{label:'B',text:'writes'},{label:'C',text:'written'},{label:'D',text:'wrote'}], answer: 'D', explanation: '"Two days ago" → quá khứ. "Write" bất quy tắc → wrote.' },
    { question: 'We ___ at 6 AM this morning.', options: [{label:'A',text:'wake up'},{label:'B',text:'woke up'},{label:'C',text:'waked up'},{label:'D',text:'wakes up'}], answer: 'B', explanation: '"This morning" (đã qua) → quá khứ. "Wake" bất quy tắc → woke.' },
  ],
  'articles': [
    { question: 'She is ___ honest person.', options: [{label:'A',text:'a'},{label:'B',text:'an'},{label:'C',text:'the'},{label:'D',text:'no article'}], answer: 'B', explanation: '"Honest" phát âm /ɒnɪst/ — H câm, âm đầu là nguyên âm /ɒ/ → dùng "an".' },
    { question: 'I want to be ___ engineer.', options: [{label:'A',text:'a'},{label:'B',text:'an'},{label:'C',text:'the'},{label:'D',text:'no article'}], answer: 'B', explanation: '"Engineer" bắt đầu âm /e/ (nguyên âm) → dùng "an".' },
    { question: 'He bought ___ umbrella.', options: [{label:'A',text:'a'},{label:'B',text:'an'},{label:'C',text:'the'},{label:'D',text:'no article'}], answer: 'B', explanation: '"Umbrella" bắt đầu âm /ʌ/ (nguyên âm) → dùng "an".' },
    { question: 'She is ___ university student.', options: [{label:'A',text:'a'},{label:'B',text:'an'},{label:'C',text:'the'},{label:'D',text:'no article'}], answer: 'A', explanation: '"University" phát âm /juːnɪ.../ bắt đầu bằng /j/ (phụ âm) → dùng "a".' },
  ],
  'future': [
    { question: 'I think she ___ the exam.', options: [{label:'A',text:'pass'},{label:'B',text:'will pass'},{label:'C',text:'passed'},{label:'D',text:'is passing'}], answer: 'B', explanation: '"I think" + dự đoán về tương lai → will + V nguyên mẫu: will pass.' },
    { question: 'Don\'t worry, I ___ you.', options: [{label:'A',text:'help'},{label:'B',text:'helped'},{label:'C',text:'will help'},{label:'D',text:'am helping'}], answer: 'C', explanation: 'Quyết định đưa ra tức thời khi nghe yêu cầu → will + V: will help.' },
    { question: 'She ___ 18 next month.', options: [{label:'A',text:'is'},{label:'B',text:'was'},{label:'C',text:'will be'},{label:'D',text:'be'}], answer: 'C', explanation: '"Next month" → tương lai → will be.' },
    { question: 'Look at those clouds! It ___ rain.', options: [{label:'A',text:'will'},{label:'B',text:'is going to'},{label:'C',text:'would'},{label:'D',text:'shall'}], answer: 'B', explanation: 'Có bằng chứng hiện tại (mây đen) → be going to: is going to rain.' },
  ],
  'continuous': [
    { question: 'Look! The children ___ outside.', options: [{label:'A',text:'play'},{label:'B',text:'plays'},{label:'C',text:'are playing'},{label:'D',text:'played'}], answer: 'C', explanation: '"Look!" là dấu hiệu hiện tại tiếp diễn. "They" → are + V-ing: are playing.' },
    { question: 'She ___ a book at the moment.', options: [{label:'A',text:'read'},{label:'B',text:'reads'},{label:'C',text:'is reading'},{label:'D',text:'was reading'}], answer: 'C', explanation: '"At the moment" → hiện tại tiếp diễn. "She" → is + V-ing: is reading.' },
    { question: 'Listen! He ___ in the next room.', options: [{label:'A',text:'sing'},{label:'B',text:'sings'},{label:'C',text:'is singing'},{label:'D',text:'sang'}], answer: 'C', explanation: '"Listen!" → dấu hiệu hiện tại tiếp diễn → is singing.' },
    { question: 'They ___ dinner right now.', options: [{label:'A',text:'have'},{label:'B',text:'has'},{label:'C',text:'are having'},{label:'D',text:'had'}], answer: 'C', explanation: '"Right now" → hiện tại tiếp diễn. "They" → are having.' },
  ],
  'comparatives': [
    { question: 'A car is ___ than a bicycle.', options: [{label:'A',text:'more fast'},{label:'B',text:'fastest'},{label:'C',text:'faster'},{label:'D',text:'more faster'}], answer: 'C', explanation: '"Fast" (1 âm tiết) → so sánh hơn thêm -er → faster.' },
    { question: 'This film is ___ than the last one.', options: [{label:'A',text:'excitinger'},{label:'B',text:'more exciting'},{label:'C',text:'most exciting'},{label:'D',text:'excitingest'}], answer: 'B', explanation: '"Exciting" (3 âm tiết) → dùng "more": more exciting.' },
    { question: 'She is ___ than her brother.', options: [{label:'A',text:'more tall'},{label:'B',text:'tallest'},{label:'C',text:'taller'},{label:'D',text:'more taller'}], answer: 'C', explanation: '"Tall" (1 âm tiết) → thêm -er: taller.' },
    { question: 'Today is ___ than yesterday.', options: [{label:'A',text:'more hot'},{label:'B',text:'hottest'},{label:'C',text:'hotter'},{label:'D',text:'more hotter'}], answer: 'C', explanation: '"Hot" kết thúc CVC → gấp đôi phụ âm cuối: hotter.' },
  ],
  'synonyms': [
    { question: 'Which word is a synonym of "intelligent"?', options: [{label:'A',text:'Stupid'},{label:'B',text:'Smart'},{label:'C',text:'Lazy'},{label:'D',text:'Weak'}], answer: 'B', explanation: '"Intelligent" = thông minh. "Smart" cũng nghĩa thông minh → đồng nghĩa.' },
    { question: 'Which word is a synonym of "happy"?', options: [{label:'A',text:'Sad'},{label:'B',text:'Angry'},{label:'C',text:'Joyful'},{label:'D',text:'Tired'}], answer: 'C', explanation: '"Happy" = vui vẻ. "Joyful" = tràn đầy niềm vui → đồng nghĩa.' },
    { question: 'Which word is a synonym of "begin"?', options: [{label:'A',text:'End'},{label:'B',text:'Start'},{label:'C',text:'Stop'},{label:'D',text:'Finish'}], answer: 'B', explanation: '"Begin" = bắt đầu. "Start" cũng có nghĩa bắt đầu → đồng nghĩa.' },
    { question: 'Which word is a synonym of "brave"?', options: [{label:'A',text:'Cowardly'},{label:'B',text:'Fearful'},{label:'C',text:'Courageous'},{label:'D',text:'Weak'}], answer: 'C', explanation: '"Brave" = dũng cảm. "Courageous" cũng có nghĩa dũng cảm → đồng nghĩa.' },
  ],
  'vocabulary': [
    { question: 'What is the meaning of "enormous"?', options: [{label:'A',text:'Very small'},{label:'B',text:'Very old'},{label:'C',text:'Very large'},{label:'D',text:'Very fast'}], answer: 'C', explanation: '"Enormous" = khổng lồ, rất lớn. VD: an enormous elephant.' },
    { question: 'What is the meaning of "courageous"?', options: [{label:'A',text:'Fearful'},{label:'B',text:'Brave'},{label:'C',text:'Weak'},{label:'D',text:'Shy'}], answer: 'B', explanation: '"Courageous" = can đảm, dũng cảm. VD: a courageous soldier.' },
    { question: 'What is the meaning of "generous"?', options: [{label:'A',text:'Selfish'},{label:'B',text:'Mean'},{label:'C',text:'Kind and giving'},{label:'D',text:'Angry'}], answer: 'C', explanation: '"Generous" = hào phóng, rộng rãi.' },
    { question: 'What is the meaning of "exhausted"?', options: [{label:'A',text:'Energetic'},{label:'B',text:'Extremely tired'},{label:'C',text:'Happy'},{label:'D',text:'Hungry'}], answer: 'B', explanation: '"Exhausted" = kiệt sức, mệt lả (mạnh hơn "tired").' },
  ],
}

function getPractice(topic: string): PracticeQuestion[] {
  const t = topic.toLowerCase()
  for (const [key, qs] of Object.entries(PRACTICE)) {
    if (t.includes(key)) return qs.slice(0, 4)
  }
  return []
}

function buildFallback(a: FullAnswer, subject: string): PerQuestionGPT {
  // If the question has a stored explanation in DB, use it
  if (a.db_explanation && a.db_explanation.length > 10) {
    const selectedText = getOptionText(a, a.selected)
    const correctText = getOptionText(a, a.correct)
    return {
      question_id: a.question_id,
      why_wrong: `Bạn chọn ${a.selected}${selectedText ? ` — "${selectedText}"` : ''}. Đây là đáp án sai vì chưa áp dụng đúng quy tắc của chủ đề "${a.topic}". ${a.db_explanation.includes('→') || a.db_explanation.includes('vì') ? '' : 'Xem giải thích bên dưới để hiểu rõ hơn.'}`,
      correct_explanation: `Đáp án đúng là ${a.correct}${correctText ? ` — "${correctText}"` : ''}. ${a.db_explanation}`,
      key_concept: buildKeyConceptFromTopic(a.topic),
      practice: getPractice(a.topic),
    }
  }
  const subjectVn = subject === 'math' ? 'Toán' : 'Tiếng Anh'
  const t = a.topic.toLowerCase()
  let why_wrong = `Bạn chọn đáp án ${a.selected} nhưng chưa đúng. Hãy xem lại lý thuyết chủ đề "${a.topic}".`
  let correct_explanation = `Đáp án đúng là ${a.correct}. Ôn lại "${a.topic}" trong sách ${subjectVn}.`
  let key_concept = `Nắm chắc lý thuyết cơ bản của "${a.topic}".`

  if (t.includes('phương trình bậc 1')) {
    why_wrong = `Bạn chọn ${a.selected}. Lỗi thường gặp: quên chuyển vế (đổi dấu) hoặc tính nhầm khi chia. Ví dụ: 3x=9 → phải chia 2 vế cho 3 → x=3, không phải x=9.`
    correct_explanation = `Đáp án đúng là ${a.correct}. Bước 1: chuyển số sang vế phải (đổi dấu). Bước 2: chia 2 vế cho hệ số của x. Bước 3: kiểm tra lại bằng cách thay x vào phương trình gốc.`
    key_concept = `ax + b = c → x = (c - b) / a. Luôn kiểm tra lại nghiệm.`
  } else if (t.includes('phương trình bậc 2')) {
    why_wrong = `Bạn chọn ${a.selected}. Lỗi phổ biến: quên phương trình bậc 2 có 2 nghiệm, hoặc tính sai Δ = b² - 4ac.`
    correct_explanation = `Đáp án đúng là ${a.correct}. Bước 1: tính Δ = b² - 4ac. Bước 2: nếu Δ≥0 thì x = (-b ± √Δ) / 2a.`
    key_concept = `x = (-b ± √Δ) / 2a, Δ = b² - 4ac. Δ>0: 2 nghiệm, Δ=0: nghiệm kép, Δ<0: vô nghiệm.`
  } else if (t.includes('bất phương trình')) {
    why_wrong = `Bạn chọn ${a.selected}. Lỗi hay gặp: quên đổi chiều dấu khi nhân/chia với số âm.`
    correct_explanation = `Đáp án đúng là ${a.correct}. Giải như phương trình, nhưng nhân/chia với số âm phải đổi chiều.`
    key_concept = `Nhân/chia với số âm → đổi chiều: < thành >, ≤ thành ≥.`
  } else if (t.includes('present simple')) {
    why_wrong = `Bạn chọn ${a.selected}. Lỗi hay gặp: quên thêm -s/-es khi chủ ngữ là he/she/it trong thì hiện tại đơn.`
    correct_explanation = `Đáp án đúng là ${a.correct}. He/She/It → V+s/es. I/You/We/They → V nguyên mẫu.`
    key_concept = `He/She/It + V-s/es | I/You/We/They + V. VD: She goes ✓, She go ✗.`
  } else if (t.includes('past simple')) {
    why_wrong = `Bạn chọn ${a.selected}. Lỗi: nhầm động từ quy tắc (+ed) và bất quy tắc (go→went).`
    correct_explanation = `Đáp án đúng là ${a.correct}. V quy tắc: +ed. V bất quy tắc: go→went, see→saw, read→read.`
    key_concept = `V quy tắc: +ed. V bất quy tắc: học thuộc cột 2.`
  } else if (t.includes('articles')) {
    why_wrong = `Bạn chọn ${a.selected}. Lỗi: nhầm "a"/"an" — phải dựa vào ÂM của từ, không phải chữ cái.`
    correct_explanation = `Đáp án đúng là ${a.correct}. "an" trước âm nguyên âm, "a" trước âm phụ âm.`
    key_concept = `an + âm /a,e,i,o,u/: an apple, an hour. a + phụ âm: a book.`
  } else if (t.includes('future')) {
    why_wrong = `Bạn chọn ${a.selected}. Lỗi: nhầm cấu trúc "will + V" cho tương lai.`
    correct_explanation = `Đáp án đúng là ${a.correct}. Will + V nguyên mẫu (không thêm to).`
    key_concept = `Will + V: dự đoán/quyết định tức thời. Be going to + V: kế hoạch đã định.`
  } else if (t.includes('continuous')) {
    why_wrong = `Bạn chọn ${a.selected}. Lỗi: quên am/is/are trước V-ing.`
    correct_explanation = `Đáp án đúng là ${a.correct}. S + am/is/are + V-ing. Dấu hiệu: now, right now, at the moment.`
    key_concept = `am/is/are + V-ing. Dấu hiệu: now, right now, look!, listen!`
  } else if (t.includes('comparatives')) {
    why_wrong = `Bạn chọn ${a.selected}. Lỗi: nhầm tính từ ngắn (+er) và dài (more+adj).`
    correct_explanation = `Đáp án đúng là ${a.correct}. 1 âm tiết: +er (fast→faster). 2+ âm tiết: more+adj.`
    key_concept = `Ngắn: +er. Dài: more+adj. Ngoại lệ: good→better, bad→worse.`
  } else {
    why_wrong = `Bạn chọn ${a.selected} nhưng chưa đúng. Đáp án này không thỏa điều kiện của bài.`
    correct_explanation = `Đáp án đúng là ${a.correct}. Xem lại lý thuyết chủ đề "${a.topic}" trong sách giáo khoa.`
  }

  const selectedText = getOptionText(a, a.selected)
  const correctText = getOptionText(a, a.correct)
  const sel = selectedText ? `${a.selected} ("${selectedText}")` : a.selected
  const cor = correctText ? `${a.correct} ("${correctText}")` : a.correct

  // Replace generic placeholders with specific ones
  why_wrong = why_wrong.replace(`${a.selected}. Lỗi`, `${sel}. Lỗi`)
  correct_explanation = correct_explanation.replace(`${a.correct}. `, `${cor}. `)

  return { question_id: a.question_id, why_wrong, correct_explanation, key_concept: buildKeyConceptFromTopic(a.topic), practice: getPractice(a.topic) }
}
