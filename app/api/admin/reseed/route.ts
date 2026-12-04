import { getSession } from '@/lib/auth'
import { sql, initDb } from '@/lib/db'

const MATH_QUESTIONS = [
  // Phương trình bậc 1
  { subject:'math', topic:'Đại số - Phương trình bậc 1', difficulty:'easy', question_text:'Giải phương trình: 2x + 4 = 10', option_a:'x = 2', option_b:'x = 3', option_c:'x = 4', option_d:'x = 7', correct_answer:'B', explanation:'Chuyển vế: 2x = 10 - 4 = 6 → x = 6/2 = 3.' },
  { subject:'math', topic:'Đại số - Phương trình bậc 1', difficulty:'easy', question_text:'Giải phương trình: 3x - 9 = 0', option_a:'x = 0', option_b:'x = 3', option_c:'x = 9', option_d:'x = -3', correct_answer:'B', explanation:'3x = 9 → x = 9/3 = 3.' },
  { subject:'math', topic:'Đại số - Phương trình bậc 1', difficulty:'easy', question_text:'Giải phương trình: 5x - 15 = 0', option_a:'x = 0', option_b:'x = 3', option_c:'x = 5', option_d:'x = 15', correct_answer:'B', explanation:'5x = 15 → x = 15/5 = 3.' },
  { subject:'math', topic:'Đại số - Phương trình bậc 1', difficulty:'medium', question_text:'Giải phương trình: 4x + 8 = 20', option_a:'x = 2', option_b:'x = 3', option_c:'x = 4', option_d:'x = 7', correct_answer:'B', explanation:'4x = 20 - 8 = 12 → x = 12/4 = 3.' },
  { subject:'math', topic:'Đại số - Phương trình bậc 1', difficulty:'medium', question_text:'Giải phương trình: 7x - 14 = 0', option_a:'x = 1', option_b:'x = 2', option_c:'x = 7', option_d:'x = 14', correct_answer:'B', explanation:'7x = 14 → x = 14/7 = 2.' },
  { subject:'math', topic:'Đại số - Phương trình bậc 1', difficulty:'medium', question_text:'Giải phương trình: 2(x + 3) = 10', option_a:'x = 1', option_b:'x = 2', option_c:'x = 4', option_d:'x = 5', correct_answer:'B', explanation:'2x + 6 = 10 → 2x = 4 → x = 2.' },
  { subject:'math', topic:'Đại số - Phương trình bậc 1', difficulty:'hard', question_text:'Giải phương trình: 3(2x - 1) = 2(x + 5)', option_a:'x = 1', option_b:'x = 2', option_c:'x = 13/4', option_d:'x = 3', correct_answer:'C', explanation:'6x - 3 = 2x + 10 → 4x = 13 → x = 13/4.' },
  // Phương trình bậc 2
  { subject:'math', topic:'Đại số - Phương trình bậc 2', difficulty:'medium', question_text:'Nghiệm của phương trình x² - 5x + 6 = 0 là?', option_a:'x=1 và x=6', option_b:'x=2 và x=3', option_c:'x=-2 và x=-3', option_d:'x=3 và x=4', correct_answer:'B', explanation:'(x-2)(x-3) = 0 → x=2 hoặc x=3.' },
  { subject:'math', topic:'Đại số - Phương trình bậc 2', difficulty:'medium', question_text:'Phương trình x² - 4 = 0 có nghiệm là?', option_a:'x=4', option_b:'x=2', option_c:'x=±2', option_d:'x=±4', correct_answer:'C', explanation:'x² = 4 → x = ±2.' },
  { subject:'math', topic:'Đại số - Phương trình bậc 2', difficulty:'medium', question_text:'Nghiệm của x² - 9 = 0 là?', option_a:'x=9', option_b:'x=±3', option_c:'x=3', option_d:'x=±9', correct_answer:'B', explanation:'x² = 9 → x = ±3.' },
  { subject:'math', topic:'Đại số - Phương trình bậc 2', difficulty:'hard', question_text:'Phương trình x² - 7x + 12 = 0 có nghiệm?', option_a:'x=3 và x=4', option_b:'x=2 và x=6', option_c:'x=1 và x=12', option_d:'x=-3 và x=-4', correct_answer:'A', explanation:'(x-3)(x-4) = 0 → x=3 hoặc x=4.' },
  { subject:'math', topic:'Đại số - Phương trình bậc 2', difficulty:'hard', question_text:'Phương trình x² + 2x - 8 = 0 có nghiệm?', option_a:'x=2 và x=-4', option_b:'x=-2 và x=4', option_c:'x=1 và x=-8', option_d:'x=-1 và x=8', correct_answer:'A', explanation:'(x+4)(x-2) = 0 → x=-4 hoặc x=2.' },
  // Bất phương trình
  { subject:'math', topic:'Đại số - Bất phương trình', difficulty:'medium', question_text:'Giải bất phương trình: 2x - 3 > 7', option_a:'x > 2', option_b:'x > 5', option_c:'x < 5', option_d:'x > 10', correct_answer:'B', explanation:'2x > 10 → x > 5.' },
  { subject:'math', topic:'Đại số - Bất phương trình', difficulty:'medium', question_text:'Giải: 3x + 6 > 0', option_a:'x > 2', option_b:'x > -2', option_c:'x < -2', option_d:'x < 2', correct_answer:'B', explanation:'3x > -6 → x > -2.' },
  { subject:'math', topic:'Đại số - Bất phương trình', difficulty:'hard', question_text:'Giải: 5 - 2x ≥ 1', option_a:'x ≥ 2', option_b:'x ≤ 2', option_c:'x ≥ -2', option_d:'x ≤ -2', correct_answer:'B', explanation:'-2x ≥ -4 → chia -2 (đổi chiều) → x ≤ 2.' },
  // Hình học
  { subject:'math', topic:'Hình học - Tam giác', difficulty:'easy', question_text:'Tam giác có ba cạnh 3, 4, 5 là tam giác gì?', option_a:'Đều', option_b:'Vuông', option_c:'Tù', option_d:'Nhọn', correct_answer:'B', explanation:'3²+4²=25=5² → thỏa Pytago → tam giác vuông.' },
  { subject:'math', topic:'Hình học - Tam giác', difficulty:'easy', question_text:'Tam giác có ba cạnh 5, 12, 13 là tam giác gì?', option_a:'Đều', option_b:'Cân', option_c:'Vuông', option_d:'Tù', correct_answer:'C', explanation:'5²+12²=169=13² → tam giác vuông.' },
  { subject:'math', topic:'Hình học - Tam giác', difficulty:'medium', question_text:'Tam giác đều cạnh 6cm có chu vi bao nhiêu?', option_a:'12cm', option_b:'18cm', option_c:'24cm', option_d:'36cm', correct_answer:'B', explanation:'Tam giác đều 3 cạnh bằng nhau → C = 3×6 = 18cm.' },
  { subject:'math', topic:'Hình học - Diện tích', difficulty:'easy', question_text:'Diện tích hình chữ nhật dài 8cm rộng 5cm?', option_a:'13cm²', option_b:'26cm²', option_c:'40cm²', option_d:'45cm²', correct_answer:'C', explanation:'S = 8×5 = 40cm².' },
  { subject:'math', topic:'Hình học - Diện tích', difficulty:'easy', question_text:'Hình vuông cạnh 7cm có diện tích?', option_a:'14cm²', option_b:'28cm²', option_c:'49cm²', option_d:'56cm²', correct_answer:'C', explanation:'S = 7² = 49cm².' },
  { subject:'math', topic:'Hình học - Diện tích', difficulty:'medium', question_text:'Tam giác đáy 10cm cao 6cm có diện tích?', option_a:'60cm²', option_b:'30cm²', option_c:'16cm²', option_d:'120cm²', correct_answer:'B', explanation:'S = ½×10×6 = 30cm².' },
  // Số học
  { subject:'math', topic:'Số học - Tỉ lệ phần trăm', difficulty:'easy', question_text:'30% của 200 bằng bao nhiêu?', option_a:'40', option_b:'50', option_c:'60', option_d:'70', correct_answer:'C', explanation:'30/100 × 200 = 60.' },
  { subject:'math', topic:'Số học - Tỉ lệ phần trăm', difficulty:'easy', question_text:'25% của 80 bằng bao nhiêu?', option_a:'15', option_b:'20', option_c:'25', option_d:'40', correct_answer:'B', explanation:'25/100 × 80 = 20.' },
  { subject:'math', topic:'Số học - Tỉ lệ phần trăm', difficulty:'medium', question_text:'Áo giảm 20% còn 160.000đ. Giá gốc là?', option_a:'180.000đ', option_b:'192.000đ', option_c:'200.000đ', option_d:'210.000đ', correct_answer:'C', explanation:'80% giá gốc = 160.000 → giá gốc = 160.000/0.8 = 200.000đ.' },
  { subject:'math', topic:'Số học - Tỉ lệ phần trăm', difficulty:'medium', question_text:'Áo giảm 30%, giá mới 140.000đ. Giá gốc?', option_a:'170.000đ', option_b:'182.000đ', option_c:'200.000đ', option_d:'210.000đ', correct_answer:'C', explanation:'70% giá gốc = 140.000 → giá gốc = 140.000/0.7 = 200.000đ.' },
  // Hàm số
  { subject:'math', topic:'Hàm số - Đồ thị', difficulty:'medium', question_text:'Hàm số y = 2x + 3 đi qua điểm nào?', option_a:'(1,4)', option_b:'(0,2)', option_c:'(1,5)', option_d:'(-1,2)', correct_answer:'C', explanation:'x=1: y=2+3=5 → điểm (1,5).' },
  { subject:'math', topic:'Hàm số - Đồ thị', difficulty:'medium', question_text:'Hàm y = 3x - 2 đi qua điểm nào?', option_a:'(1,2)', option_b:'(1,1)', option_c:'(2,4)', option_d:'(0,3)', correct_answer:'B', explanation:'x=1: y=3-2=1 → điểm (1,1).' },
  { subject:'math', topic:'Hàm số - Đồ thị', difficulty:'hard', question_text:'Điểm nào KHÔNG thuộc đồ thị y = x + 4?', option_a:'(0,4)', option_b:'(1,5)', option_c:'(2,7)', option_d:'(-1,3)', correct_answer:'C', explanation:'x=2: y=2+4=6 ≠ 7 → (2,7) không thuộc đồ thị.' },
  // Thống kê
  { subject:'math', topic:'Thống kê - Trung bình cộng', difficulty:'easy', question_text:'Trung bình cộng của 4, 6, 8, 10 là?', option_a:'6', option_b:'7', option_c:'8', option_d:'9', correct_answer:'B', explanation:'(4+6+8+10)/4 = 28/4 = 7.' },
  { subject:'math', topic:'Thống kê - Trung bình cộng', difficulty:'medium', question_text:'5 học sinh có điểm: 7, 8, 6, 9, 5. Điểm TB là?', option_a:'6.5', option_b:'7', option_c:'7.5', option_d:'8', correct_answer:'B', explanation:'(7+8+6+9+5)/5 = 35/5 = 7.' },
  { subject:'math', topic:'Số học - Lũy thừa', difficulty:'medium', question_text:'2⁵ bằng bao nhiêu?', option_a:'10', option_b:'16', option_c:'25', option_d:'32', correct_answer:'D', explanation:'2⁵ = 2×2×2×2×2 = 32.' },
  { subject:'math', topic:'Số học - Lũy thừa', difficulty:'medium', question_text:'3³ bằng bao nhiêu?', option_a:'9', option_b:'18', option_c:'27', option_d:'81', correct_answer:'C', explanation:'3³ = 3×3×3 = 27.' },
]

const ENGLISH_QUESTIONS = [
  // Present Simple
  { subject:'english', topic:'Grammar - Present Simple', difficulty:'easy', question_text:'She ___ to school every day.', option_a:'go', option_b:'goes', option_c:'going', option_d:'gone', correct_answer:'B', explanation:'"She" (ngôi 3 số ít) → thêm -es: goes.' },
  { subject:'english', topic:'Grammar - Present Simple', difficulty:'easy', question_text:'They ___ football on Sundays.', option_a:'plays', option_b:'play', option_c:'playing', option_d:'played', correct_answer:'B', explanation:'"They" (số nhiều) → V nguyên mẫu: play.' },
  { subject:'english', topic:'Grammar - Present Simple', difficulty:'easy', question_text:'He ___ basketball every weekend.', option_a:'play', option_b:'plays', option_c:'playing', option_d:'played', correct_answer:'B', explanation:'"He" (ngôi 3 số ít) → thêm -s: plays.' },
  { subject:'english', topic:'Grammar - Present Simple', difficulty:'medium', question_text:'My sister ___ to work by bus.', option_a:'go', option_b:'goes', option_c:'going', option_d:'went', correct_answer:'B', explanation:'"My sister" = she → goes.' },
  { subject:'english', topic:'Grammar - Present Simple', difficulty:'medium', question_text:'The sun ___ in the east.', option_a:'rise', option_b:'rises', option_c:'rising', option_d:'rose', correct_answer:'B', explanation:'Sự thật hiển nhiên, "the sun" (số ít) → rises.' },
  // Past Simple
  { subject:'english', topic:'Grammar - Past Simple', difficulty:'easy', question_text:'Yesterday, I ___ a book.', option_a:'read', option_b:'reads', option_c:'reading', option_d:'readed', correct_answer:'A', explanation:'"Read" bất quy tắc, quá khứ vẫn là "read" (phát âm /rɛd/).' },
  { subject:'english', topic:'Grammar - Past Simple', difficulty:'easy', question_text:'She ___ to the store last night.', option_a:'go', option_b:'goes', option_c:'went', option_d:'gone', correct_answer:'C', explanation:'"Go" bất quy tắc → quá khứ: went.' },
  { subject:'english', topic:'Grammar - Past Simple', difficulty:'medium', question_text:'Last night she ___ a delicious meal.', option_a:'cook', option_b:'cooks', option_c:'cooked', option_d:'cooking', correct_answer:'C', explanation:'"Cook" quy tắc → +ed: cooked.' },
  { subject:'english', topic:'Grammar - Past Simple', difficulty:'medium', question_text:'They ___ to cinema last Saturday.', option_a:'go', option_b:'goes', option_c:'gone', option_d:'went', correct_answer:'D', explanation:'"Go" bất quy tắc → went.' },
  { subject:'english', topic:'Grammar - Past Simple', difficulty:'hard', question_text:'She ___ her keys yesterday.', option_a:'lose', option_b:'lost', option_c:'loosed', option_d:'loses', correct_answer:'B', explanation:'"Lose" bất quy tắc → lost.' },
  // Present Continuous
  { subject:'english', topic:'Grammar - Present Continuous', difficulty:'medium', question_text:'They ___ a movie right now.', option_a:'watch', option_b:'watches', option_c:'are watching', option_d:'watched', correct_answer:'C', explanation:'"Right now" → hiện tại tiếp diễn: are watching.' },
  { subject:'english', topic:'Grammar - Present Continuous', difficulty:'medium', question_text:'Look! The children ___ in the garden.', option_a:'play', option_b:'plays', option_c:'are playing', option_d:'played', correct_answer:'C', explanation:'"Look!" → hiện tại tiếp diễn: are playing.' },
  { subject:'english', topic:'Grammar - Present Continuous', difficulty:'medium', question_text:'She ___ a book at the moment.', option_a:'read', option_b:'reads', option_c:'is reading', option_d:'was reading', correct_answer:'C', explanation:'"At the moment" → is reading.' },
  // Future Tense
  { subject:'english', topic:'Grammar - Future Tense', difficulty:'medium', question_text:'I think it ___ tomorrow.', option_a:'will rain', option_b:'rains', option_c:'rained', option_d:'is rain', correct_answer:'A', explanation:'Dự đoán tương lai → will + V.' },
  { subject:'english', topic:'Grammar - Future Tense', difficulty:'medium', question_text:'Don\'t worry, I ___ you with homework.', option_a:'help', option_b:'helped', option_c:'will help', option_d:'am helping', correct_answer:'C', explanation:'Quyết định tức thời → will help.' },
  { subject:'english', topic:'Grammar - Future Tense', difficulty:'hard', question_text:'She ___ her exam next week.', option_a:'will pass', option_b:'pass', option_c:'passed', option_d:'is pass', correct_answer:'A', explanation:'Dự đoán tương lai → will pass.' },
  // Articles
  { subject:'english', topic:'Grammar - Articles', difficulty:'easy', question_text:'I saw ___ elephant at the zoo.', option_a:'a', option_b:'an', option_c:'the', option_d:'no article', correct_answer:'B', explanation:'"Elephant" bắt đầu âm nguyên âm /e/ → an.' },
  { subject:'english', topic:'Grammar - Articles', difficulty:'easy', question_text:'She is ___ honest person.', option_a:'a', option_b:'an', option_c:'the', option_d:'no article', correct_answer:'B', explanation:'"Honest" phát âm /ɒ/ (h câm) → âm nguyên âm → an.' },
  { subject:'english', topic:'Grammar - Articles', difficulty:'medium', question_text:'I want to be ___ engineer.', option_a:'a', option_b:'an', option_c:'the', option_d:'no article', correct_answer:'B', explanation:'"Engineer" bắt đầu âm /e/ → an.' },
  // Comparatives
  { subject:'english', topic:'Grammar - Comparatives', difficulty:'medium', question_text:'This book is ___ than that one.', option_a:'more interesting', option_b:'interestinger', option_c:'most interesting', option_d:'interestingest', correct_answer:'A', explanation:'"Interesting" dài → more interesting.' },
  { subject:'english', topic:'Grammar - Comparatives', difficulty:'medium', question_text:'A car is ___ than a bicycle.', option_a:'more fast', option_b:'fastest', option_c:'faster', option_d:'more faster', correct_answer:'C', explanation:'"Fast" ngắn (1 âm tiết) → faster.' },
  { subject:'english', topic:'Grammar - Comparatives', difficulty:'hard', question_text:'She is ___ student in the class.', option_a:'more intelligent', option_b:'intelligenter', option_c:'most intelligent', option_d:'the most intelligent', correct_answer:'D', explanation:'So sánh nhất: the + most + adj dài.' },
  // Vocabulary
  { subject:'english', topic:'Vocabulary - Daily Life', difficulty:'easy', question_text:'What is the meaning of "magnificent"?', option_a:'Very small', option_b:'Very beautiful and impressive', option_c:'Very loud', option_d:'Very fast', correct_answer:'B', explanation:'"Magnificent" = tuyệt đẹp, ấn tượng.' },
  { subject:'english', topic:'Vocabulary - Daily Life', difficulty:'easy', question_text:'What is the meaning of "enormous"?', option_a:'Very small', option_b:'Very old', option_c:'Very large', option_d:'Very fast', correct_answer:'C', explanation:'"Enormous" = rất lớn, khổng lồ.' },
  { subject:'english', topic:'Vocabulary - Synonyms', difficulty:'hard', question_text:'Which word is a synonym of "diligent"?', option_a:'Lazy', option_b:'Hardworking', option_c:'Careless', option_d:'Slow', correct_answer:'B', explanation:'"Diligent" = chăm chỉ = "hardworking".' },
  { subject:'english', topic:'Vocabulary - Synonyms', difficulty:'hard', question_text:'Which word is a synonym of "intelligent"?', option_a:'Stupid', option_b:'Smart', option_c:'Lazy', option_d:'Weak', correct_answer:'B', explanation:'"Intelligent" = thông minh = "smart".' },
  { subject:'english', topic:'Vocabulary - Synonyms', difficulty:'hard', question_text:'Which word is a synonym of "happy"?', option_a:'Sad', option_b:'Angry', option_c:'Joyful', option_d:'Tired', correct_answer:'C', explanation:'"Happy" = vui = "joyful".' },
  // Prepositions
  { subject:'english', topic:'Grammar - Prepositions', difficulty:'medium', question_text:'She wakes up ___ 6 o\'clock every morning.', option_a:'in', option_b:'on', option_c:'at', option_d:'by', correct_answer:'C', explanation:'Giờ cụ thể → dùng "at": at 6 o\'clock.' },
  { subject:'english', topic:'Grammar - Prepositions', difficulty:'medium', question_text:'My birthday is ___ January.', option_a:'at', option_b:'on', option_c:'in', option_d:'by', correct_answer:'C', explanation:'Tháng → dùng "in": in January.' },
  { subject:'english', topic:'Grammar - Prepositions', difficulty:'medium', question_text:'The meeting is ___ Monday.', option_a:'at', option_b:'on', option_c:'in', option_d:'by', correct_answer:'B', explanation:'Ngày trong tuần → dùng "on": on Monday.' },
  // Modal verbs
  { subject:'english', topic:'Grammar - Modal Verbs', difficulty:'medium', question_text:'You ___ wear a helmet when riding a bike.', option_a:'can', option_b:'should', option_c:'would', option_d:'might', correct_answer:'B', explanation:'"Should" diễn đạt lời khuyên/nghĩa vụ.' },
  { subject:'english', topic:'Grammar - Modal Verbs', difficulty:'hard', question_text:'She ___ speak three languages fluently.', option_a:'should', option_b:'must', option_c:'can', option_d:'would', correct_answer:'C', explanation:'"Can" diễn đạt khả năng.' },
]

export async function GET() {
  const session = await getSession()
  if (!session || session.role !== 'teacher') {
    return Response.json({ error: 'Forbidden' }, { status: 403 })
  }

  await initDb()
  const db = sql()

  // Delete existing questions and re-insert all
  await db`DELETE FROM attempt_answers`
  await db`DELETE FROM quiz_attempts`
  await db`DELETE FROM questions`

  for (const q of MATH_QUESTIONS) {
    await db`INSERT INTO questions (subject, topic, difficulty, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, created_by)
      VALUES (${q.subject}, ${q.topic}, ${q.difficulty}, ${q.question_text}, ${q.option_a}, ${q.option_b}, ${q.option_c}, ${q.option_d}, ${q.correct_answer}, ${q.explanation}, 1)`
  }
  for (const q of ENGLISH_QUESTIONS) {
    await db`INSERT INTO questions (subject, topic, difficulty, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, created_by)
      VALUES (${q.subject}, ${q.topic}, ${q.difficulty}, ${q.question_text}, ${q.option_a}, ${q.option_b}, ${q.option_c}, ${q.option_d}, ${q.correct_answer}, ${q.explanation}, 1)`
  }

  const countRows = await db`SELECT COUNT(*)::int as c FROM questions` as { c: number }[]
  return Response.json({ ok: true, total_questions: countRows[0].c, math: MATH_QUESTIONS.length, english: ENGLISH_QUESTIONS.length })
}
