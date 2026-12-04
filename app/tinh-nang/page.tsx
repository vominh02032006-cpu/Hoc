import Link from 'next/link'

export default function TinhNangPage() {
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
            <Link href="/tinh-nang" className="text-sm text-orange-500 font-bold">Tính năng</Link>
            <Link href="/mon-hoc" className="text-sm text-gray-600 hover:text-orange-500 font-medium">Môn học</Link>
            <Link href="/cach-hoat-dong" className="text-sm text-gray-600 hover:text-orange-500 font-medium">Cách hoạt động</Link>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/login" className="px-4 py-2 text-gray-700 font-semibold text-sm rounded-lg hover:bg-gray-100">Đăng nhập</Link>
            <Link href="/register" className="px-4 py-2 bg-orange-500 text-white font-bold text-sm rounded-lg hover:bg-orange-600 shadow-sm">Đăng ký ngay</Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-gradient-to-br from-blue-700 to-blue-900 text-white py-16 sm:py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <span className="inline-block bg-orange-500 text-white text-xs font-bold px-3 py-1 rounded-full mb-5">TÍNH NĂNG</span>
          <h1 className="text-4xl sm:text-5xl font-extrabold mb-5">Tất cả tính năng của EduAI</h1>
          <p className="text-blue-200 text-lg">Được thiết kế riêng để giúp học sinh THPT học tập hiệu quả hơn mỗi ngày.</p>
        </div>
      </section>

      {/* Main features */}
      <section className="py-16 max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {[
            {
              icon: '🎯', color: 'bg-blue-500', light: 'bg-blue-50 border-blue-100',
              title: 'Phân tích lỗi sai thông minh',
              desc: 'Sau mỗi bài kiểm tra, hệ thống tự động phân tích từng câu trả lời sai. Không chỉ biết sai — mà biết sai ở đâu, tại sao sai.',
              points: ['Phân loại lỗi theo từng chủ đề cụ thể','Thống kê tần suất mắc lỗi theo thời gian','Xác định chủ đề yếu nhất cần ưu tiên ôn tập','So sánh tiến độ qua các lần làm bài'],
            },
            {
              icon: '🤖', color: 'bg-violet-500', light: 'bg-violet-50 border-violet-100',
              title: 'AI giải thích chi tiết từng bước',
              desc: 'Mỗi câu sai đều có AI giải thích rõ: tại sao đáp án bạn chọn sai, tại sao đáp án đúng lại đúng, và công thức/quy tắc cần ghi nhớ.',
              points: ['Giải thích nguyên nhân sai cụ thể từng câu','Hướng dẫn cách làm đúng từng bước','Gợi nhớ công thức và quy tắc quan trọng','Ngôn ngữ tiếng Việt, thân thiện học sinh THPT'],
            },
            {
              icon: '📝', color: 'bg-emerald-500', light: 'bg-emerald-50 border-emerald-100',
              title: 'Bài tập luyện tập ngay tại chỗ',
              desc: 'Sau khi xem giải thích, có ngay 4-5 câu bài tập cùng dạng để luyện thêm. Làm và kiểm tra kết quả ngay tại chỗ, không cần tìm sách.',
              points: ['4-5 câu bài tập cho mỗi câu sai','Cùng chủ đề, khác nội dung để tránh học vẹt','Có đáp án và giải thích chi tiết','Phân theo độ khó: Dễ → Trung bình → Khó'],
            },
            {
              icon: '📊', color: 'bg-orange-500', light: 'bg-orange-50 border-orange-100',
              title: 'Theo dõi tiến độ học tập',
              desc: 'Trang tiến độ hiển thị toàn bộ quá trình học: điểm trung bình, chủ đề đang yếu, lịch sử làm bài và gợi ý học tập cá nhân hóa.',
              points: ['Điểm trung bình theo từng môn học','Biểu đồ tiến bộ theo chủ đề','Gợi ý học tập dựa trên kết quả thực tế','Lịch sử 20 bài kiểm tra gần nhất'],
            },
            {
              icon: '👨‍🏫', color: 'bg-red-500', light: 'bg-red-50 border-red-100',
              title: 'Bảng quản lý dành cho giáo viên',
              desc: 'Giáo viên có giao diện riêng để theo dõi toàn bộ học sinh, thêm câu hỏi mới vào ngân hàng đề và xem thống kê lớp.',
              points: ['Xem danh sách học sinh và điểm trung bình','Thêm/xóa câu hỏi trong ngân hàng đề','Nhận diện học sinh cần hỗ trợ (điểm < 50%)','Thống kê hoạt động toàn lớp'],
            },
            {
              icon: '📱', color: 'bg-indigo-500', light: 'bg-indigo-50 border-indigo-100',
              title: 'Tối ưu cho điện thoại',
              desc: 'Giao diện responsive hoàn toàn, hoạt động mượt mà trên điện thoại. Học sinh nội trú có thể học bất cứ lúc nào, bất cứ đâu.',
              points: ['Thanh điều hướng dưới màn hình điện thoại','Nút bấm to, dễ chạm trên màn hình cảm ứng','Tải nhanh, không cần cài app','Hoạt động tốt trên cả WiFi lẫn 4G'],
            },
          ].map(f => (
            <div key={f.title} className={`${f.light} border rounded-2xl p-6`}>
              <div className={`${f.color} w-12 h-12 rounded-xl flex items-center justify-center text-2xl mb-4 shadow-sm`}>{f.icon}</div>
              <h3 className="text-xl font-extrabold text-gray-900 mb-2">{f.title}</h3>
              <p className="text-gray-600 text-sm mb-4 leading-relaxed">{f.desc}</p>
              <ul className="space-y-2">
                {f.points.map(p => (
                  <li key={p} className="flex items-start gap-2 text-sm text-gray-700">
                    <span className="text-emerald-500 mt-0.5 flex-shrink-0">✓</span> {p}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="bg-blue-700 py-14 text-white text-center">
        <div className="max-w-xl mx-auto px-4">
          <h2 className="text-2xl font-extrabold mb-3">Trải nghiệm tất cả tính năng miễn phí</h2>
          <p className="text-blue-200 mb-6">Đăng ký tài khoản và bắt đầu học ngay hôm nay.</p>
          <Link href="/register" className="inline-flex px-8 py-4 bg-orange-500 text-white font-bold rounded-2xl hover:bg-orange-600 transition-colors shadow-lg justify-center">
            Đăng ký miễn phí →
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-500 py-6 text-center text-sm">
        <p>© 2026 EduAI – Trường Phổ thông Dân tộc Nội trú THPT Hậu Giang</p>
      </footer>
    </div>
  )
}
