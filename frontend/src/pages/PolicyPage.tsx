import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

export function PolicyPage() {
  const location = useLocation()

  useEffect(() => {
    const hash = location.hash
    if (!hash) return
    const element = document.querySelector(hash)
    if (!element) return
    const timer = window.setTimeout(() => {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' })
      element.classList.add('ring-2', 'ring-[#5F7F60]/40', 'border-[#5F7F60]')
      window.setTimeout(() => {
        element.classList.remove('ring-2', 'ring-[#5F7F60]/40', 'border-[#5F7F60]')
      }, 2200)
    }, 150)
    return () => window.clearTimeout(timer)
  }, [location.hash])

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12 text-left">
      {/* Header */}
      <header
        className="rounded-3xl p-8 text-white shadow-sm sm:p-10"
        style={{ background: 'linear-gradient(135deg, #4b684d 0%, #314734 100%)' }}
      >
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-100/85">
          Văn bản quy định chính thức
        </p>
        <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight sm:text-4xl">
          Chính sách Bảo mật &amp; Điều khoản Dịch vụ Thư viện
        </h1>
        <p className="mt-3 text-xs font-medium text-white/85 sm:text-sm">
          Áp dụng tại Hệ thống Quản lý Thư viện Tri Thức • Cập nhật lần cuối: 01/06/2026
        </p>
      </header>

      {/* 1. Quy định Thẻ Độc giả & Mượn Trả */}
      <section id="return" className="rounded-2xl border border-[#dfe6dc] bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <h2 className="font-serif text-xl font-bold text-[#25362b] sm:text-2xl">
            1. Quy định Thẻ Độc giả &amp; Lưu thông Mượn – Trả sách
          </h2>
          <span className="shrink-0 rounded-full bg-[#edf3ed] px-2.5 py-1 text-[10px] font-bold text-[#405940]">
            Nghiệp vụ thư viện
          </span>
        </div>

        <div className="space-y-4 text-sm leading-7 text-slate-650">
          <p>
            Nhằm đảm bảo công bằng cho toàn thể bạn đọc và bảo vệ nguồn tài liệu dùng chung, Hệ thống Thư viện Tri Thức quy định các nguyên tắc mượn – trả như sau:
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[#e3eae1] bg-[#f8faf7] p-4">
              <h3 className="text-sm font-bold text-[#29382f]">Điều kiện và hạn mức mượn</h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-slate-600">
                <li>Độc giả đăng ký tài khoản hợp lệ trên hệ thống để kích hoạt hồ sơ mượn sách.</li>
                <li>Thời hạn mượn tiêu chuẩn là <strong>14 ngày</strong> cho mỗi phiếu mượn.</li>
                <li>Mỗi tài khoản không vượt quá giới hạn bản sách đang lưu hành theo quy chế từng chi nhánh.</li>
              </ul>
            </div>

            <div className="rounded-xl border border-[#e3eae1] bg-[#f8faf7] p-4">
              <h3 className="text-sm font-bold text-[#29382f]">Gia hạn &amp; Hoàn trả đúng hẹn</h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-slate-600">
                <li>Phiếu đang mượn trong hạn được phép gia hạn thêm <strong>7 ngày</strong> nếu sách chưa có người đặt trước.</li>
                <li>Khi trả sách, thủ thư kiểm tra tình trạng vật lý trước khi xác nhận hoàn tất trên hệ thống.</li>
              </ul>
            </div>
          </div>

          <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 p-4 text-xs leading-relaxed text-slate-700">
            <strong className="text-amber-900">Quy định quá hạn &amp; Bồi thường tài liệu:</strong>{' '}
            Các phiếu mượn quá hạn trả áp dụng mức phí xử lý <strong>5.000 ₫/ngày/cuốn</strong>. Trường hợp làm mất sách, rách trang, thấm nước hoặc viết vẽ làm hư hỏng tài liệu, bạn đọc có trách nhiệm bồi thường bản sách mới cùng ấn bản hoặc thanh toán phí bồi thường theo định giá hiện hành của thư viện.
          </div>
        </div>
      </section>

      {/* 2. Chính sách Bảo mật Thông tin */}
      <section id="privacy" className="rounded-2xl border border-[#dfe6dc] bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <h2 className="font-serif text-xl font-bold text-[#25362b] sm:text-2xl">
            2. Chính sách Bảo mật Thông tin Độc giả
          </h2>
          <span className="shrink-0 rounded-full bg-[#edf3ed] px-2.5 py-1 text-[10px] font-bold text-[#405940]">
            Bảo vệ dữ liệu
          </span>
        </div>

        <div className="space-y-4 text-sm leading-7 text-slate-650">
          <div>
            <h3 className="font-bold text-slate-900">2.1. Dữ liệu được thu thập</h3>
            <p className="mt-1 text-slate-600">
              Thư viện Tri Thức chỉ thu thập các thông tin cần thiết để xác thực danh tính độc giả và vận hành nghiệp vụ mượn trả, bao gồm: họ tên hiển thị, địa chỉ email, số điện thoại liên hệ (nếu cung cấp), nhật ký phiếu mượn – trả và danh sách sách yêu thích của tài khoản.
            </p>
          </div>

          <div>
            <h3 className="font-bold text-slate-900">2.2. Mục đích sử dụng thông tin</h3>
            <ul className="mt-1 list-disc space-y-1.5 pl-5 text-slate-600">
              <li>Quản lý thẻ bạn đọc, xác nhận giao dịch mượn/gia hạn/hoàn trả tài liệu.</li>
              <li>Gửi thông báo nhắc lịch trả sách sắp đến hạn, cảnh báo quá hạn hoặc cập nhật thông báo từ thư viện.</li>
              <li>Tổng hợp số liệu thống kê ẩn danh nhằm cải thiện danh mục đầu sách và chất lượng phục vụ.</li>
            </ul>
          </div>

          <div>
            <h3 className="font-bold text-slate-900">2.3. Nguyên tắc lưu trữ &amp; không chia sẻ</h3>
            <p className="mt-1 text-slate-600">
              Thông tin tài khoản và lịch sử đọc sách được bảo mật nội bộ trong hệ thống quản trị thư viện; mật khẩu được mã hóa một chiều. Chúng tôi cam kết không bán, trao đổi hoặc cung cấp thông tin cá nhân của độc giả cho bất kỳ bên thứ ba nào trừ trường hợp có yêu cầu hợp pháp từ cơ quan nhà nước có thẩm quyền.
            </p>
          </div>

          <div>
            <h3 className="font-bold text-slate-900">2.4. Quyền của độc giả đối với dữ liệu cá nhân</h3>
            <p className="mt-1 text-slate-600">
              Độc giả có quyền truy cập, cập nhật thông tin hồ sơ cá nhân, thay đổi mật khẩu hoặc gửi yêu cầu đóng/xóa tài khoản sau khi đã hoàn tất toàn bộ nghĩa vụ trả sách và phí trễ hạn (nếu có).
            </p>
          </div>
        </div>
      </section>

      {/* 3. Điều khoản Sử dụng Dịch vụ */}
      <section id="terms" className="rounded-2xl border border-[#dfe6dc] bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <h2 className="font-serif text-xl font-bold text-[#25362b] sm:text-2xl">
            3. Điều khoản Sử dụng Dịch vụ &amp; Hệ thống
          </h2>
          <span className="shrink-0 rounded-full bg-[#edf3ed] px-2.5 py-1 text-[10px] font-bold text-[#405940]">
            Quyền &amp; Nghĩa vụ
          </span>
        </div>

        <div className="space-y-4 text-sm leading-7 text-slate-650">
          <div>
            <h3 className="font-bold text-slate-900">3.1. Trách nhiệm bảo mật tài khoản</h3>
            <p className="mt-1 text-slate-600">
              Người dùng tự chịu trách nhiệm bảo mật thông tin đăng nhập, không cho mượn hoặc chuyển nhượng thẻ độc giả cho người khác sử dụng. Mọi giao dịch phát sinh dưới tài khoản đã xác thực được xem là giao dịch hợp lệ của chủ thẻ.
            </p>
          </div>

          <div>
            <h3 className="font-bold text-slate-900">3.2. Quy tắc sử dụng nền tảng số &amp; trợ lý AI</h3>
            <p className="mt-1 text-slate-600">
              Bạn đọc cam kết không sử dụng hệ thống tra cứu, biểu mẫu liên hệ hoặc trợ lý AI Toro để phát tán nội dung vi phạm pháp luật, spam tự động, khai thác dữ liệu trái phép hoặc gây gián đoạn hoạt động của máy chủ thư viện.
            </p>
          </div>

          <div>
            <h3 className="font-bold text-slate-900">3.3. Quyền tạm ngưng hoặc thu hồi quyền mượn</h3>
            <p className="mt-1 text-slate-600">
              Ban quản trị Thư viện Tri Thức bảo lưu quyền tạm khóa thẻ độc giả hoặc từ chối phục vụ tạm thời nếu tài khoản vi phạm nội quy thư viện, quá hạn trả sách nhiều lần không phản hồi, cố ý làm hư hại tài liệu hoặc giả mạo thông tin đăng ký.
            </p>
          </div>

          <div>
            <h3 className="font-bold text-slate-900">3.4. Quyền sở hữu trí tuệ</h3>
            <p className="mt-1 text-slate-600">
              Toàn bộ nội dung biên mục, cấu trúc giao diện, tài liệu hướng dẫn và bộ nhận diện của Hệ thống Thư viện Tri Thức thuộc quyền quản lý của đơn vị vận hành. Mọi hành vi sao chép thương mại khi chưa có văn bản chấp thuận đều không được phép.
            </p>
          </div>
        </div>
      </section>

      {/* 4. Đầu mối tiếp nhận */}
      <section id="process" className="rounded-2xl border border-[#dfe6dc] bg-[#f8faf7] p-6 sm:p-7">
        <h2 className="font-serif text-lg font-bold text-[#25362b]">
          4. Đầu mối tiếp nhận phản hồi &amp; giải quyết khiếu nại
        </h2>
        <p className="mt-2 text-xs leading-6 text-slate-600 sm:text-sm">
          Mọi thắc mắc liên quan đến dữ liệu cá nhân, tình trạng phiếu mượn, mức phí quá hạn hoặc đề nghị điều chỉnh thông tin vui lòng liên hệ Bộ phận Quản lý Thư viện qua email{' '}
          <a href="mailto:support@trithuc.vn" className="font-bold text-[#5F7F60] hover:underline">support@trithuc.vn</a>,
          hotline <strong>1800 1234</strong> hoặc trực tiếp tại <strong>123 Đường Sách, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh</strong> trong giờ phục vụ.
        </p>
      </section>
    </div>
  )
}
