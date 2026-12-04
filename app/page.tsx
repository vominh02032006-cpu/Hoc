import { getSession } from '@/lib/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'

export default async function Home() {
  const session = await getSession()
  if (session) redirect(session.role === 'teacher' ? '/teacher' : '/student')

  return (
    <div className="min-h-screen bg-white overflow-x-hidden">

      {/* ── HEADER ── */}
      <header className="bg-white border-b border-gray-100 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-orange-500 rounded-xl flex items-center justify-center shadow-sm flex-shrink-0">
              <span className="text-white font-extrabold text-lg">E</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-xl text-gray-900">EduAI</span>
              <span className="hidden sm:inline text-xs font-semibold text-orange-500 bg-orange-50 border border-orange-100 px-2 py-0.5 rounded-full">THPT Hậu Giang</span>
            </div>
          </div>
          <nav className="hidden md:flex items-center gap-1">
            {[
              { href: '/tinh-nang', label: 'Tính năng' },
              { href: '/mon-hoc', label: 'Môn học' },
              { href: '/cach-hoat-dong', label: 'Cách hoạt động' },
            ].map(n => (
              <Link key={n.href} href={n.href}
                className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 font-medium rounded-lg transition-colors">
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/login" className="hidden sm:inline-flex px-4 py-2 text-gray-700 font-semibold text-sm rounded-lg hover:bg-gray-100 transition-colors">
              Đăng nhập
            </Link>
            <Link href="/register" className="px-4 py-2 bg-orange-500 text-white font-bold text-sm rounded-xl hover:bg-orange-600 transition-colors shadow-sm shadow-orange-200">
              Bắt đầu miễn phí
            </Link>
          </div>
        </div>
      </header>

      {/* ── HERO ── */}
      <section className="relative bg-gradient-to-br from-slate-900 via-blue-950 to-blue-900 text-white overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl" />
          <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-orange-500/10 rounded-full blur-3xl" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-blue-600/10 rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-8 py-20 sm:py-28">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            {/* Left */}
            <div>
              <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 backdrop-blur-sm px-4 py-2 rounded-full text-sm font-semibold mb-6">
                <span className="w-2 h-2 bg-orange-400 rounded-full animate-pulse" />
                Hệ thống học tập cá nhân hóa
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-tight mb-6 tracking-tight">
                Học đúng chỗ yếu<br />
                <span className="text-orange-400">Tiến bộ mỗi ngày</span>
              </h1>

              <p className="text-blue-200 text-lg sm:text-xl leading-relaxed mb-8 max-w-lg">
                AI phân tích lỗi sai, giải thích chi tiết từng bước và tạo bài tập luyện tập cá nhân hóa riêng cho từng học sinh.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 mb-10">
                <Link href="/register"
                  className="px-8 py-4 bg-orange-500 text-white font-extrabold rounded-2xl hover:bg-orange-600 transition-all text-base shadow-2xl shadow-orange-900/40 hover:-translate-y-0.5 justify-center">
                  Bắt đầu học miễn phí →
                </Link>
                <Link href="/cach-hoat-dong"
                  className="px-8 py-4 bg-white/10 border border-white/25 text-white font-semibold rounded-2xl hover:bg-white/20 transition-colors text-base backdrop-blur-sm justify-center">
                  Xem cách hoạt động
                </Link>
              </div>

              {/* Trust badges */}
              <div className="flex flex-wrap gap-4 text-sm text-blue-300">
                <span className="flex items-center gap-1.5"><span className="text-emerald-400">✓</span> Miễn phí 100%</span>
                <span className="flex items-center gap-1.5"><span className="text-emerald-400">✓</span> Không cần cài đặt</span>
                <span className="flex items-center gap-1.5"><span className="text-emerald-400">✓</span> Tối ưu điện thoại</span>
              </div>
            </div>

            {/* Right - UI mockup */}
            <div className="hidden lg:block">
              <div className="relative">
                {/* Main card */}
                <div className="bg-white rounded-3xl shadow-2xl p-6 text-gray-900">
                  <div className="flex items-center gap-3 pb-4 mb-4 border-b border-gray-100">
                    <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center text-xl">📐</div>
                    <div className="flex-1">
                      <p className="font-extrabold text-sm text-gray-900">Kết quả Toán học</p>
                      <p className="text-xs text-gray-400">Câu sai — AI đang phân tích...</p>
                    </div>
                    <span className="text-xs font-bold bg-red-100 text-red-600 px-2 py-1 rounded-full">3 lỗi sai</span>
                  </div>

                  {/* Wrong answer example */}
                  <div className="bg-red-50 border border-red-100 rounded-xl p-4 mb-3">
                    <p className="text-xs text-red-500 font-bold uppercase tracking-wide mb-1">⚠ Tại sao bạn sai</p>
                    <p className="text-sm text-gray-700">Bạn chọn <strong>D (x = 7)</strong>. Lỗi thường gặp: quên chuyển vế khi đưa số sang vế phải.</p>
                  </div>
                  <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4 mb-3">
                    <p className="text-xs text-emerald-600 font-bold uppercase tracking-wide mb-1">✅ Giải thích đáp án đúng</p>
                    <p className="text-sm text-gray-700">Đáp án B (<strong>x = 3</strong>). Bước 1: 2x = 10−4 = 6. Bước 2: x = 6÷2 = 3.</p>
                  </div>
                  <button className="w-full py-2.5 bg-blue-600 text-white text-sm font-bold rounded-xl justify-center">
                    📝 Bài tập luyện tập (4 câu) ▼
                  </button>
                </div>

                {/* Floating score badge */}
                <div className="absolute -top-4 -right-4 bg-orange-500 text-white rounded-2xl px-4 py-3 shadow-xl shadow-orange-900/30">
                  <p className="text-2xl font-extrabold">70%</p>
                  <p className="text-xs text-orange-100">Điểm bài thi</p>
                </div>

                {/* Floating progress badge */}
                <div className="absolute -bottom-4 -left-4 bg-white rounded-2xl px-4 py-3 shadow-xl border border-gray-100">
                  <p className="text-xs text-gray-500 mb-1">Tiến độ hôm nay</p>
                  <div className="flex items-center gap-2">
                    <div className="w-24 h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div className="w-16 h-full bg-emerald-500 rounded-full" />
                    </div>
                    <span className="text-xs font-bold text-emerald-600">+15%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── SUBJECTS ── */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="text-center mb-12">
            <span className="text-xs font-extrabold text-orange-500 uppercase tracking-widest">Môn học</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mt-2 mb-3">Bắt đầu với môn bạn cần</h2>
            <p className="text-gray-500 max-w-xl mx-auto">Mỗi bài kiểm tra 10 câu trắc nghiệm — AI phân tích lỗi và tạo bài tập luyện riêng cho bạn.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-3xl mx-auto">
            <Link href="/register"
              className="group relative overflow-hidden bg-white rounded-3xl border border-gray-100 shadow-sm hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 p-8">
              <div className="absolute -right-6 -bottom-6 w-32 h-32 bg-blue-50 rounded-full group-hover:scale-150 transition-transform duration-500" />
              <div className="relative">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-700 rounded-2xl flex items-center justify-center text-3xl mb-5 shadow-lg shadow-blue-200">📐</div>
                <h3 className="text-2xl font-extrabold text-gray-900 mb-2">Toán học</h3>
                <p className="text-gray-500 text-sm mb-5 leading-relaxed">Đại số · Hình học · Bất phương trình · Hàm số · Thống kê</p>
                <div className="flex flex-wrap gap-1.5 mb-6">
                  {['Phương trình','Hình học','Phần trăm','Hàm số'].map(t => (
                    <span key={t} className="text-xs bg-blue-50 text-blue-600 font-semibold px-2.5 py-1 rounded-full border border-blue-100">{t}</span>
                  ))}
                </div>
                <div className="flex items-center gap-2 text-blue-600 font-extrabold text-sm group-hover:gap-3 transition-all">
                  Học ngay <span className="text-lg">→</span>
                </div>
              </div>
            </Link>

            <Link href="/register"
              className="group relative overflow-hidden bg-white rounded-3xl border border-gray-100 shadow-sm hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 p-8">
              <div className="absolute -right-6 -bottom-6 w-32 h-32 bg-emerald-50 rounded-full group-hover:scale-150 transition-transform duration-500" />
              <div className="relative">
                <div className="w-16 h-16 bg-gradient-to-br from-emerald-500 to-emerald-700 rounded-2xl flex items-center justify-center text-3xl mb-5 shadow-lg shadow-emerald-200">📝</div>
                <h3 className="text-2xl font-extrabold text-gray-900 mb-2">Tiếng Anh</h3>
                <p className="text-gray-500 text-sm mb-5 leading-relaxed">Grammar · Vocabulary · Tenses · Articles · Modal Verbs</p>
                <div className="flex flex-wrap gap-1.5 mb-6">
                  {['Present Simple','Past Simple','Articles','Comparatives'].map(t => (
                    <span key={t} className="text-xs bg-emerald-50 text-emerald-600 font-semibold px-2.5 py-1 rounded-full border border-emerald-100">{t}</span>
                  ))}
                </div>
                <div className="flex items-center gap-2 text-emerald-600 font-extrabold text-sm group-hover:gap-3 transition-all">
                  Học ngay <span className="text-lg">→</span>
                </div>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="text-center mb-14">
            <span className="text-xs font-extrabold text-orange-500 uppercase tracking-widest">Quy trình</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mt-2 mb-3">Chỉ 3 bước đơn giản</h2>
            <p className="text-gray-500">Từ làm bài đến hiểu sâu kiến thức</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { n: '1', icon: '📝', color: 'bg-blue-500', title: 'Làm bài kiểm tra', desc: 'Chọn môn, làm 10 câu trắc nghiệm. Câu hỏi đa dạng chủ đề và độ khó.' },
              { n: '2', icon: '🤖', color: 'bg-orange-500', title: 'AI phân tích lỗi', desc: 'Hệ thống giải thích tại sao sai, đáp án đúng và công thức cần nhớ.' },
              { n: '3', icon: '💪', color: 'bg-emerald-500', title: 'Luyện tập thêm', desc: 'Làm ngay bài tập cùng dạng để củng cố kiến thức, không mắc lỗi lần sau.' },
            ].map((s, i) => (
              <div key={s.n} className="relative text-center">
                {i < 2 && <div className="hidden md:block absolute top-8 left-[calc(50%+2rem)] right-[calc(-50%+2rem)] h-px bg-dashed border-t-2 border-dashed border-gray-200" />}
                <div className={`relative z-10 ${s.color} w-16 h-16 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-5 shadow-lg`}>{s.icon}</div>
                <div className="text-xs font-extrabold text-gray-400 mb-2">BƯỚC {s.n}</div>
                <h3 className="text-lg font-extrabold text-gray-900 mb-2">{s.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed max-w-xs mx-auto">{s.desc}</p>
              </div>
            ))}
          </div>
          <div className="text-center mt-12">
            <Link href="/cach-hoat-dong" className="text-blue-600 font-bold text-sm hover:underline">
              Xem chi tiết từng bước →
            </Link>
          </div>
        </div>
      </section>

      {/* ── FEATURES GRID ── */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="text-center mb-14">
            <span className="text-xs font-extrabold text-orange-500 uppercase tracking-widest">Tính năng</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mt-2 mb-3">Được thiết kế cho học sinh nội trú</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { icon: '🎯', bg: 'bg-blue-500', title: 'Phân tích chính xác', desc: 'Xác định đúng chủ đề bạn đang yếu sau mỗi bài làm.' },
              { icon: '📖', bg: 'bg-violet-500', title: 'Giải thích từng bước', desc: 'Hiểu rõ tại sao sai và cách làm đúng chi tiết.' },
              { icon: '🔄', bg: 'bg-orange-500', title: 'Bài tập luyện thêm', desc: 'Câu hỏi cùng dạng để luyện tập ngay sau khi sai.' },
              { icon: '📱', bg: 'bg-emerald-500', title: 'Tối ưu điện thoại', desc: 'Học mọi lúc mọi nơi, giao diện thân thiện mobile.' },
            ].map(f => (
              <div key={f.title} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 hover:shadow-lg hover:-translate-y-0.5 transition-all">
                <div className={`${f.bg} w-12 h-12 rounded-xl flex items-center justify-center text-xl mb-4 shadow-sm`}>{f.icon}</div>
                <h3 className="font-extrabold text-gray-900 mb-2">{f.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
          <div className="text-center mt-10">
            <Link href="/tinh-nang" className="text-blue-600 font-bold text-sm hover:underline">
              Xem tất cả tính năng →
            </Link>
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-20 bg-gradient-to-br from-blue-700 via-blue-800 to-slate-900 text-white relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 right-0 w-96 h-96 bg-orange-500/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-400/10 rounded-full blur-3xl" />
        </div>
        <div className="relative max-w-2xl mx-auto px-4 text-center">
          <h2 className="text-3xl sm:text-4xl font-extrabold mb-4">Sẵn sàng học tập thông minh hơn?</h2>
          <p className="text-blue-200 text-lg mb-8 leading-relaxed">Đăng ký miễn phí và bắt đầu cải thiện kết quả học tập ngay hôm nay.</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/register"
              className="px-10 py-4 bg-orange-500 text-white font-extrabold rounded-2xl hover:bg-orange-600 transition-all text-lg shadow-2xl shadow-orange-900/30 hover:-translate-y-0.5 justify-center">
              Đăng ký miễn phí →
            </Link>
            <Link href="/login"
              className="px-10 py-4 bg-white/10 border border-white/25 text-white font-bold rounded-2xl hover:bg-white/20 transition-colors text-lg justify-center">
              Đăng nhập
            </Link>
          </div>
          <p className="text-blue-400 text-sm mt-6">🏫 Trường Phổ thông Dân tộc Nội trú THPT Hậu Giang</p>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="bg-gray-950 text-gray-500 py-10 px-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-orange-500 rounded-xl flex items-center justify-center flex-shrink-0">
              <span className="text-white font-extrabold">E</span>
            </div>
            <div>
              <p className="font-extrabold text-white">EduAI</p>
              <p className="text-xs text-gray-600">Hệ thống học tập cá nhân hóa</p>
            </div>
          </div>
          <div className="flex gap-6 text-sm">
            <Link href="/tinh-nang" className="hover:text-white transition-colors">Tính năng</Link>
            <Link href="/mon-hoc" className="hover:text-white transition-colors">Môn học</Link>
            <Link href="/cach-hoat-dong" className="hover:text-white transition-colors">Cách hoạt động</Link>
          </div>
          <p className="text-sm text-center">© 2026 PTDTNT THPT Hậu Giang</p>
        </div>
      </footer>
    </div>
  )
}