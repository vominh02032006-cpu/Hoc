import Link from 'next/link'

export default function CachHoatDongPage() {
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
            <Link href="/mon-hoc" className="text-sm text-gray-600 hover:text-orange-500 font-medium">Môn học</Link>
            <Link href="/cach-hoat-dong" className="text-sm text-orange-500 font-bold">Cách hoạt động</Link>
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
          <span className="inline-block bg-orange-500 text-white text-xs font-bold px-3 py-1 rounded-full mb-5">CÁCH HOẠT ĐỘNG</span>
          <h1 className="text-4xl sm:text-5xl font-extrabold mb-4">EduAI hoạt động như thế nào?</h1>
          <p className="text-blue-200 text-lg">Quy trình học tập thông minh — từ làm bài đến hiểu sâu kiến thức.</p>
        </div>
      </section>

      {/* Steps */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-16">
        <div className="space-y-6">
          {[
            {
              step: '01', icon: '📋', color: 'bg-blue-500', border: 'border-blue-200 bg-blue-50',
              title: 'Đăng ký tài khoản',
              desc: 'Tạo tài khoản miễn phí chỉ trong 1 phút. Điền tên, email, mật khẩu và chọn lớp học. Hệ thống tự động thiết lập hồ sơ học tập cá nhân cho bạn.',
              detail: [
                'Đăng ký hoàn toàn miễn phí, không cần thẻ tín dụng',
                'Có 2 loại tài khoản: Học sinh và Giáo viên',
                'Học sinh nhập tên lớp để giáo viên theo dõi',
                'Đăng nhập lại mọi lúc để tiếp tục học',
              ],
            },
            {
              step: '02', icon: '📝', color: 'bg-orange-500', border: 'border-orange-200 bg-orange-50',
              title: 'Chọn môn và làm bài kiểm tra',
              desc: 'Chọn Toán hoặc Tiếng Anh, nhấn "Bắt đầu làm bài". Hệ thống tự động chọn ngẫu nhiên 10 câu từ ngân hàng đề đa dạng về chủ đề và độ khó.',
              detail: [
                '10 câu trắc nghiệm 4 lựa chọn mỗi bài',
                'Câu hỏi được chọn ngẫu nhiên, mỗi lần làm khác nhau',
                'Không giới hạn thời gian — học theo tốc độ của bạn',
                'Có thể quay lại câu trước bất cứ lúc nào',
              ],
            },
            {
              step: '03', icon: '🔍', color: 'bg-violet-500', border: 'border-violet-200 bg-violet-50',
              title: 'AI phân tích và giải thích lỗi sai',
              desc: 'Ngay sau khi nộp bài, AI tự động phân tích từng câu sai. Mỗi câu sai có 3 phần: tại sao sai, đáp án đúng là gì, và ghi nhớ quan trọng.',
              detail: [
                '⚠ Tại sao sai: giải thích cụ thể điểm nhầm lẫn',
                '✅ Đáp án đúng: hướng dẫn từng bước chi tiết',
                '💡 Ghi nhớ: công thức / quy tắc cần thuộc',
                'Giải thích bằng tiếng Việt, dễ hiểu với học sinh THPT',
              ],
            },
            {
              step: '04', icon: '💪', color: 'bg-emerald-500', border: 'border-emerald-200 bg-emerald-50',
              title: 'Luyện tập thêm ngay tại chỗ',
              desc: 'Mỗi câu sai có nút "Bài tập luyện tập" — bấm vào để thấy 4-5 câu cùng dạng. Làm và nhận kết quả ngay tức thì, không cần tìm sách.',
              detail: [
                '4-5 câu bài tập cho mỗi chủ đề câu sai',
                'Cùng chủ đề, khác nội dung để hiểu sâu',
                'Chọn đáp án → hiện ngay đúng/sai + giải thích',
                'Có thể làm đi làm lại nhiều lần',
              ],
            },
            {
              step: '05', icon: '📊', color: 'bg-red-500', border: 'border-red-200 bg-red-50',
              title: 'Theo dõi tiến độ và cải thiện',
              desc: 'Trang "Tiến độ" tổng hợp toàn bộ kết quả: điểm trung bình, chủ đề yếu, lịch sử làm bài và gợi ý học tập cụ thể dựa trên dữ liệu thực của bạn.',
              detail: [
                'Biểu đồ thanh hiển thị % đúng theo từng chủ đề',
                'Gợi ý học: "Ôn lại cơ bản" / "Tiếp tục luyện" / "Nâng cao"',
                'Nhận diện chủ đề yếu nhất cần ưu tiên ôn tập',
                'Lịch sử 20 bài kiểm tra gần nhất',
              ],
            },
          ].map((s, i) => (
            <div key={s.step} className={`${s.border} border rounded-2xl p-6 flex gap-5`}>
              <div className="flex-shrink-0">
                <div className={`${s.color} w-14 h-14 rounded-2xl flex items-center justify-center text-2xl shadow-sm`}>{s.icon}</div>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-xs font-extrabold text-gray-400">BƯỚC {s.step}</span>
                  <h3 className="text-lg font-extrabold text-gray-900">{s.title}</h3>
                </div>
                <p className="text-gray-600 text-sm mb-4 leading-relaxed">{s.desc}</p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {s.detail.map(d => (
                    <li key={d} className="flex items-start gap-2 text-xs text-gray-600">
                      <span className="text-gray-400 flex-shrink-0 mt-0.5">→</span> {d}
                    </li>
                  ))}
                </ul>
              </div>
              {i < 4 && (
                <div className="hidden sm:flex items-center justify-center text-gray-300 text-2xl self-end mb-4">↓</div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-gray-50 py-16">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-2xl font-extrabold text-gray-900 text-center mb-10">Câu hỏi thường gặp</h2>
          <div className="space-y-4">
            {[
              { q: 'EduAI có miễn phí không?', a: 'Có, hoàn toàn miễn phí. Không có phí ẩn hay gói trả phí.' },
              { q: 'AI giải thích có chính xác không?', a: 'Hệ thống kết hợp dữ liệu giải thích được giáo viên biên soạn sẵn và AI. Nếu AI không khả dụng, hệ thống sử dụng giải thích từ giáo viên.' },
              { q: 'Giáo viên có thể thêm câu hỏi mới không?', a: 'Có. Giáo viên có tài khoản riêng, có thể thêm câu hỏi với đầy đủ thông tin: chủ đề, độ khó, đáp án và giải thích.' },
              { q: 'Mỗi lần làm bài có câu hỏi giống nhau không?', a: 'Không. Câu hỏi được chọn ngẫu nhiên từ ngân hàng đề, nên mỗi lần làm sẽ có bộ câu hỏi khác nhau.' },
              { q: 'Có thể dùng trên điện thoại không?', a: 'Có. Giao diện được tối ưu hoàn toàn cho điện thoại với thanh điều hướng dưới màn hình, nút bấm lớn và dễ sử dụng.' },
            ].map(faq => (
              <div key={faq.q} className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                <p className="font-bold text-gray-900 mb-2 flex items-start gap-2"><span className="text-orange-500 flex-shrink-0">Q.</span>{faq.q}</p>
                <p className="text-gray-600 text-sm leading-relaxed flex items-start gap-2"><span className="text-blue-500 flex-shrink-0 font-bold">A.</span>{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-blue-700 py-14 text-white text-center">
        <div className="max-w-xl mx-auto px-4">
          <h2 className="text-2xl font-extrabold mb-3">Sẵn sàng bắt đầu?</h2>
          <p className="text-blue-200 mb-6">Đăng ký tài khoản và làm bài kiểm tra đầu tiên ngay hôm nay.</p>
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
