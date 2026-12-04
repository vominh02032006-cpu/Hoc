import Link from 'next/link'

const mathTopics = [
  { name: 'Phương trình bậc 1', desc: 'Giải phương trình dạng ax + b = c, chuyển vế, chia hệ số', level: 'Dễ', count: 7 },
  { name: 'Phương trình bậc 2', desc: 'Tính delta, công thức nghiệm, phân tích nhân tử', level: 'TB', count: 5 },
  { name: 'Bất phương trình', desc: 'Giải bất phương trình, đổi chiều khi chia số âm', level: 'TB', count: 3 },
  { name: 'Hình học - Tam giác', desc: 'Định lý Pytago, phân loại tam giác, chu vi', level: 'Dễ', count: 3 },
  { name: 'Hình học - Diện tích', desc: 'Diện tích hình chữ nhật, vuông, tam giác, hình tròn', level: 'Dễ', count: 3 },
  { name: 'Số học - Tỉ lệ phần trăm', desc: 'Tính phần trăm, tìm giá trị gốc, bài toán giảm giá', level: 'TB', count: 5 },
  { name: 'Hàm số - Đồ thị', desc: 'Điểm thuộc đồ thị, xác định tọa độ, y = ax + b', level: 'TB', count: 3 },
  { name: 'Thống kê - Trung bình', desc: 'Tính trung bình cộng của dãy số', level: 'Dễ', count: 2 },
  { name: 'Số học - Lũy thừa', desc: 'Tính lũy thừa, quy tắc cơ bản', level: 'TB', count: 2 },
]

const englishTopics = [
  { name: 'Present Simple', desc: 'Thì hiện tại đơn, chia động từ he/she/it, sự thật hiển nhiên', level: 'Dễ', count: 5 },
  { name: 'Past Simple', desc: 'Thì quá khứ đơn, động từ quy tắc và bất quy tắc', level: 'Dễ', count: 5 },
  { name: 'Present Continuous', desc: 'Thì hiện tại tiếp diễn, am/is/are + V-ing, dấu hiệu nhận biết', level: 'TB', count: 3 },
  { name: 'Future Tense', desc: 'Thì tương lai will + V, be going to, dự đoán và kế hoạch', level: 'TB', count: 3 },
  { name: 'Articles (a/an/the)', desc: 'Mạo từ a, an, the — cách dùng đúng theo âm đầu', level: 'Dễ', count: 3 },
  { name: 'Comparatives', desc: 'So sánh hơn, tính từ ngắn (+er) và dài (more+adj)', level: 'TB', count: 3 },
  { name: 'Modal Verbs', desc: 'Động từ khuyết thiếu: can, should, must, would', level: 'TB', count: 2 },
  { name: 'Prepositions', desc: 'Giới từ at/on/in theo thời gian và địa điểm', level: 'TB', count: 3 },
  { name: 'Vocabulary - Synonyms', desc: 'Từ đồng nghĩa, mở rộng vốn từ', level: 'Khó', count: 4 },
  { name: 'Vocabulary - Meanings', desc: 'Nghĩa của từ, từ vựng thông dụng THPT', level: 'Dễ', count: 4 },
]

const levelColor = (l: string) =>
  l === 'Dễ' ? 'bg-green-100 text-green-700' : l === 'TB' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'

export default function MonHocPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <header className="bg-white border-b border-gray-100 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between h-16">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-orange-500 rounded-xl flex items-center justify-center shadow-sm">
              <span className="text-white font-extrabold text-lg">E</span>
            </div>
            <span className="font-extrabold text-xl text-gray-900">EduAI</span>
          </Link>
          <nav className="hidden md:flex items-center gap-6">
            <Link href="/tinh-nang" className="text-sm text-gray-600 hover:text-orange-500 font-medium">Tính năng</Link>
            <Link href="/mon-hoc" className="text-sm text-orange-500 font-bold">Môn học</Link>
            <Link href="/cach-hoat-dong" className="text-sm text-gray-600 hover:text-orange-500 font-medium">Cách hoạt động</Link>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/login" className="px-4 py-2 text-gray-700 font-semibold text-sm rounded-lg hover:bg-gray-100">Đăng nhập</Link>
            <Link href="/register" className="px-4 py-2 bg-orange-500 text-white font-bold text-sm rounded-lg hover:bg-orange-600 shadow-sm">Đăng ký ngay</Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-gradient-to-br from-blue-700 to-blue-900 text-white py-16">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <span className="inline-block bg-orange-500 text-white text-xs font-bold px-3 py-1 rounded-full mb-5">MÔN HỌC</span>
          <h1 className="text-4xl sm:text-5xl font-extrabold mb-4">Nội dung học tập</h1>
          <p className="text-blue-200 text-lg">Toán học và Tiếng Anh — chương trình lớp 10 THPT với đầy đủ chủ đề từ cơ bản đến nâng cao.</p>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 space-y-16">
        {/* MATH */}
        <div>
          <div className="flex items-center gap-4 mb-8">
            <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-blue-700 rounded-2xl flex items-center justify-center text-3xl shadow-lg shadow-blue-200">📐</div>
            <div>
              <h2 className="text-3xl font-extrabold text-gray-900">Toán học</h2>
              <p className="text-gray-400 mt-0.5">{mathTopics.length} chủ đề · {mathTopics.reduce((s, t) => s + t.count, 0)}+ câu hỏi</p>
            </div>
            <Link href="/register" className="ml-auto px-5 py-2.5 bg-blue-600 text-white font-bold text-sm rounded-xl hover:bg-blue-700 shadow-sm justify-center">
              Làm bài ngay →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {mathTopics.map(t => (
              <div key={t.name} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:shadow-md hover:border-blue-200 transition-all">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h3 className="font-bold text-gray-900 text-sm">{t.name}</h3>
                  <span className={`flex-shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full ${levelColor(t.level)}`}>{t.level}</span>
                </div>
                <p className="text-gray-500 text-xs leading-relaxed mb-3">{t.desc}</p>
                <p className="text-xs text-blue-600 font-semibold">{t.count} câu hỏi</p>
              </div>
            ))}
          </div>
        </div>

        {/* ENGLISH */}
        <div>
          <div className="flex items-center gap-4 mb-8">
            <div className="w-14 h-14 bg-gradient-to-br from-emerald-500 to-emerald-700 rounded-2xl flex items-center justify-center text-3xl shadow-lg shadow-emerald-200">📝</div>
            <div>
              <h2 className="text-3xl font-extrabold text-gray-900">Tiếng Anh</h2>
              <p className="text-gray-400 mt-0.5">{englishTopics.length} chủ đề · {englishTopics.reduce((s, t) => s + t.count, 0)}+ câu hỏi</p>
            </div>
            <Link href="/register" className="ml-auto px-5 py-2.5 bg-emerald-600 text-white font-bold text-sm rounded-xl hover:bg-emerald-700 shadow-sm justify-center">
              Làm bài ngay →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {englishTopics.map(t => (
              <div key={t.name} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:shadow-md hover:border-emerald-200 transition-all">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h3 className="font-bold text-gray-900 text-sm">{t.name}</h3>
                  <span className={`flex-shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full ${levelColor(t.level)}`}>{t.level}</span>
                </div>
                <p className="text-gray-500 text-xs leading-relaxed mb-3">{t.desc}</p>
                <p className="text-xs text-emerald-600 font-semibold">{t.count} câu hỏi</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* CTA */}
      <section className="bg-blue-700 py-14 text-white text-center">
        <div className="max-w-xl mx-auto px-4">
          <h2 className="text-2xl font-extrabold mb-3">Bắt đầu luyện tập ngay</h2>
          <p className="text-blue-200 mb-6">Đăng ký và làm bài kiểm tra để AI phân tích chủ đề bạn đang yếu.</p>
          <Link href="/register" className="inline-flex px-8 py-4 bg-orange-500 text-white font-bold rounded-2xl hover:bg-orange-600 shadow-lg justify-center">
            Đăng ký miễn phí →
          </Link>
        </div>
      </section>

      <footer className="bg-gray-900 text-gray-500 py-6 text-center text-sm">
        <p>© 2026 EduAI – Trường Phổ thông Dân tộc Nội trú THPT Hậu Giang</p>
      </footer>
    </div>
  )
}
