import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'

const guides = [
  {
    step: '01',
    title: 'Đăng ký tài khoản độc giả',
    desc: 'Tạo tài khoản bằng email cá nhân để kích hoạt thẻ bạn đọc và theo dõi danh sách sách quan tâm.',
  },
  {
    step: '02',
    title: 'Tra cứu & chọn đầu sách',
    desc: 'Tìm kiếm theo tựa sách, tác giả, thể loại hoặc nhờ trợ lý Toro tóm tắt nội dung trước khi mượn.',
  },
  {
    step: '03',
    title: 'Mượn sách tại quầy thư viện',
    desc: 'Thủ thư lập phiếu mượn gắn với tài khoản của bạn với thời hạn tiêu chuẩn 14 ngày mỗi lượt.',
  },
  {
    step: '04',
    title: 'Gia hạn & hoàn trả đúng hạn',
    desc: 'Có thể gia hạn thêm 7 ngày khi chưa quá hạn, hoặc mang sách hoàn trả trực tiếp tại quầy tiếp nhận.',
  },
]

const faqs = [
  {
    q: 'Thời hạn mượn sách tiêu chuẩn của thư viện là bao lâu?',
    a: 'Mỗi phiếu mượn có thời hạn tiêu chuẩn là 14 ngày kể từ ngày lập phiếu. Bạn có thể đề nghị thủ thư gia hạn thêm 7 ngày nếu sách chưa quá hạn và không có bạn đọc khác đặt giữ.',
  },
  {
    q: 'Thủ tục cấp thẻ độc giả hoạt động như thế nào?',
    a: 'Khi bạn đăng ký và đăng nhập tài khoản trên hệ thống Tri Thức, hồ sơ độc giả của bạn sẽ tự động được ghi nhận vào hệ thống quản lý thư viện để sử dụng cho việc mượn trả.',
  },
  {
    q: 'Phí trễ hạn được tính như thế nào nếu trả sách muộn?',
    a: 'Hệ thống áp dụng mức phí xử lý quá hạn là 5.000 ₫ cho mỗi ngày trễ hạn tính từ sau ngày hết hạn trả sách cho đến ngày thủ thư xác nhận đã nhận lại sách.',
  },
  {
    q: 'Vì sao thẻ độc giả bị tạm khóa và cách mở lại?',
    a: 'Thẻ có thể bị tạm khóa nếu có phiếu mượn quá hạn kéo dài chưa hoàn trả hoặc phí trễ hạn chưa thanh toán. Sau khi hoàn trả sách và xử lý khoản phí tại quầy, quản trị viên sẽ mở lại quyền mượn ngay.',
  },
  {
    q: 'Làm thế nào để theo dõi sách sắp đến hạn trả?',
    a: 'Sau khi đăng nhập, bạn có thể kiểm tra thông báo nhắc hạn ngay ở biểu tượng chuông thông báo trên thanh điều hướng hoặc liên hệ trực tiếp quầy thủ thư.',
  },
]

export function SupportPage() {
  const location = useLocation()

  useEffect(() => {
    const hash = location.hash
    if (!hash) return
    const element = document.querySelector(hash)
    if (!element) return
    const timer = window.setTimeout(() => {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' })
      element.classList.add('ring-2', 'ring-sage-500/40')
      window.setTimeout(() => {
        element.classList.remove('ring-2', 'ring-sage-500/40')
      }, 2000)
    }, 150)
    return () => window.clearTimeout(timer)
  }, [location.hash])

  return (
    <div className="mx-auto max-w-5xl space-y-8 pb-10">
      {/* Header */}
      <section
        className="rounded-3xl p-8 text-white shadow-sm sm:p-10"
        style={{ background: 'linear-gradient(135deg, #4b684d 0%, #314734 100%)' }}
      >
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-100/85">
          Thư viện Tri Thức
        </p>
        <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight sm:text-4xl">
          Trung tâm hỗ trợ độc giả
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/85">
          Hướng dẫn quy trình đăng ký, mượn – trả sách, gia hạn phiếu mượn và giải đáp các quy định sử dụng dịch vụ thư viện.
        </p>
      </section>

      {/* Kênh hỗ trợ chính */}
      <section id="contact" aria-labelledby="support-channels-heading" className="space-y-4">
        <h2 id="support-channels-heading" className="font-serif text-xl font-bold text-[#25362b]">
          Kênh tiếp nhận hỗ trợ chính thức
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <a
            href="mailto:support@trithuc.vn"
            className="flex items-start gap-3.5 rounded-2xl border border-[#dfe6dc] bg-white p-5 shadow-sm transition hover:border-[#a7bea6] hover:shadow-md"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#edf3ed] text-[#405940]">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="m3 7 9 6 9-6" />
              </svg>
            </span>
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900">Email thủ thư</div>
              <div className="mt-0.5 text-xs font-semibold text-[#5F7F60]">support@trithuc.vn</div>
              <p className="mt-1 text-xs text-slate-500">Phản hồi trong 2–4 giờ làm việc</p>
            </div>
          </a>

          <a
            href="tel:18001234"
            className="flex items-start gap-3.5 rounded-2xl border border-[#dfe6dc] bg-white p-5 shadow-sm transition hover:border-[#a7bea6] hover:shadow-md"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#edf3ed] text-[#405940]">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M7 3H5a2 2 0 0 0-2 2c0 8.84 7.16 16 16 16a2 2 0 0 0 2-2v-2l-5-2-2 3a14 14 0 0 1-6-6l3-2-2-5Z" />
              </svg>
            </span>
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900">Đường dây nóng</div>
              <div className="mt-0.5 text-xs font-semibold text-[#5F7F60]">1800 1234</div>
              <p className="mt-1 text-xs text-slate-500">T2–T6: 8:00–21:00 · T7–CN: 9:00–18:00</p>
            </div>
          </a>

          <Link
            to="/contact"
            className="flex items-start gap-3.5 rounded-2xl border border-[#dfe6dc] bg-white p-5 shadow-sm transition hover:border-[#a7bea6] hover:shadow-md"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#edf3ed] text-[#405940]">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
            </span>
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900">Gửi yêu cầu trực tuyến</div>
              <div className="mt-0.5 text-xs font-semibold text-[#5F7F60]">Biểu mẫu liên hệ &amp; Mạng xã hội</div>
              <p className="mt-1 text-xs text-slate-500">Hỗ trợ đề xuất sách và gia hạn</p>
            </div>
          </Link>
        </div>
      </section>

      {/* Quy trình 4 bước */}
      <section aria-labelledby="support-guide-heading" className="rounded-2xl border border-[#dfe6dc] bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="support-guide-heading" className="font-serif text-xl font-bold text-[#25362b]">
              Quy trình sử dụng thư viện
            </h2>
            <p className="mt-1 text-xs text-slate-500">Bốn bước cơ bản dành cho bạn đọc mới tại Tri Thức</p>
          </div>
          <Link to="/policy#return" className="text-xs font-semibold text-[#5F7F60] hover:underline">
            Xem đầy đủ quy định mượn trả →
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {guides.map((item) => (
            <div key={item.step} className="rounded-xl border border-[#e8ede6] bg-[#f8faf7] p-4">
              <div className="text-xs font-black tracking-widest text-[#5F7F60]">BƯỚC {item.step}</div>
              <h3 className="mt-2 text-sm font-bold text-slate-900">{item.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" aria-labelledby="faq-heading" className="rounded-2xl border border-[#dfe6dc] bg-white p-6 shadow-sm sm:p-8">
        <h2 id="faq-heading" className="font-serif text-xl font-bold text-[#25362b] mb-5">
          Câu hỏi thường gặp
        </h2>
        <div className="space-y-3">
          {faqs.map((item) => (
            <details key={item.q} className="group rounded-xl border border-[#e3eae1] bg-[#f9fbf8] px-4 py-3.5 cursor-pointer">
              <summary className="flex items-center justify-between gap-3 text-sm font-semibold text-slate-800 list-none">
                <span>{item.q}</span>
                <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-[#5F7F60] transition group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </summary>
              <p className="mt-3 border-t border-[#e7ece5] pt-3 text-xs leading-6 text-slate-600 sm:text-sm">
                {item.a}
              </p>
            </details>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/contact"
          className="inline-flex items-center gap-2 rounded-xl bg-[#5F7F60] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#405940]"
        >
          Liên hệ trực tiếp với thư viện →
        </Link>
        <Link
          to="/policy"
          className="inline-flex items-center gap-2 rounded-xl border border-[#d6e0d4] bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-[#f8faf7]"
        >
          Chính sách &amp; Điều khoản
        </Link>
      </div>
    </div>
  )
}
