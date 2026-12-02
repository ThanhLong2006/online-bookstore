import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'

export function Footer() {
  function handleSubscribe(e: React.FormEvent) {
    e.preventDefault()
    const form = e.target as HTMLFormElement
    const input = form.querySelector('input') as HTMLInputElement
    if (input.value) {
      toast.success('Đăng ký nhận bản tin thành công! Cảm ơn bạn.')
      form.reset()
    }
  }

  return (
    <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950 transition-colors duration-300 text-left">
      {/* 1. Newsletter Signup Row */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 py-8 px-4 transition-colors duration-300">
        <div className="mx-auto w-full max-w-[1230px] flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="text-left space-y-1">
            <h3 className="text-sm font-black text-slate-800 dark:text-white uppercase tracking-wider flex items-center gap-2">
              <span>📧</span> Đăng ký nhận bản tin Tri thức
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              Nhận thông báo về sách mới, sự kiện ưu đãi và mã voucher giảm giá sớm nhất từ chúng tôi.
            </p>
          </div>
          <form onSubmit={handleSubscribe} className="flex w-full md:w-auto max-w-md items-center gap-2">
            <input 
              type="email" 
              placeholder="Nhập email của bạn..." 
              required
              className="w-full md:w-[280px] rounded-xl border border-slate-200 dark:border-slate-850 bg-white dark:bg-slate-900 px-4 py-2.5 text-xs outline-none focus:border-blue-500 dark:focus:border-blue-450 focus:ring-1 focus:ring-blue-500 dark:focus:ring-blue-450 transition-all duration-200 dark:text-white"
            />
            <button 
              type="submit" 
              className="shrink-0 rounded-xl bg-blue-900 hover:bg-yellow-400 hover:text-blue-950 text-white px-5 py-2.5 text-xs font-black uppercase tracking-wider transition-all duration-200 shadow-md active:scale-95"
            >
              Đăng ký
            </button>
          </form>
        </div>
      </div>

      {/* 2. Main Footer Content */}
      <div className="mx-auto w-full max-w-[1230px] px-4 py-12">
        <div className="grid gap-10 md:grid-cols-12">

          {/* Cột 1: Thương hiệu + Thông tin Doanh nghiệp (col-span-5) */}
          <div className="space-y-5 md:col-span-5">
            <div className="flex items-center gap-2">
              <img src="/library-ai-logo.png" alt="" className="h-11 w-11 shrink-0 object-contain" />
              <span className="text-lg font-black tracking-tight text-slate-800 dark:text-white">Tri thức</span>
            </div>
            <p className="text-xs font-black text-[#1A365D] dark:text-blue-400 uppercase tracking-wide">
              Công ty Cổ phần Sách và Thiết bị Giáo dục Tri thức
            </p>
            <div className="text-xs text-slate-500 dark:text-slate-400 space-y-2.5 leading-relaxed font-normal">
              <div className="flex items-start gap-2">
                <span className="text-slate-400 dark:text-slate-500 mt-0.5">🏢</span>
                <span><strong>Trụ sở chính:</strong> 123 Đường Sách, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-slate-400 dark:text-slate-500 mt-0.5">📝</span>
                <span><strong>Giấy CNĐKDN số:</strong> 0109876543 do Sở KH&ĐT TP.HCM cấp ngày 10/10/2022</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-slate-400 dark:text-slate-500 mt-0.5">👤</span>
                <span><strong>Người đại diện pháp luật:</strong> Nguyễn Văn A</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-slate-400 dark:text-slate-500 mt-0.5">✉️</span>
                <span><strong>Email:</strong> support@sachstore.vn • <strong>Hotline:</strong> 1800 1234</span>
              </div>
            </div>
            
            <div className="flex gap-3 pt-1">
              {/* Facebook icon */}
              <a href="#facebook-chat"
                onClick={(e) => {
                  e.preventDefault()
                  window.dispatchEvent(new CustomEvent('open-mock-chat', { detail: { type: 'facebook' } }))
                }}
                className="group flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:bg-[#1877F2] hover:border-[#1877F2] hover:scale-110 active:scale-95 dark:border-slate-800 dark:bg-slate-900"
                title="Facebook Tri thức">
                <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 text-slate-500 group-hover:text-white transition-colors duration-200" fill="currentColor">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                </svg>
              </a>
              {/* Zalo icon */}
              <a href="#zalo-chat"
                onClick={(e) => {
                  e.preventDefault()
                  window.dispatchEvent(new CustomEvent('open-mock-chat', { detail: { type: 'zalo' } }))
                }}
                className="group flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:bg-[#0068FF] hover:border-[#0068FF] hover:scale-110 active:scale-95 dark:border-slate-800 dark:bg-slate-900"
                title="Zalo Tri thức">
                <svg viewBox="0 0 50 50" className="h-5 w-5 text-slate-500 group-hover:text-white transition-colors duration-200" fill="currentColor">
                  <path d="M25 2C12.318 2 2 12.318 2 25c0 3.96 1.023 7.854 2.963 11.29L2.037 46.73c-.096.343.003.711.27.953A.999.999 0 0 0 3 48c.056 0 .112-.007.166-.021l10.849-2.928C17.45 46.99 21.21 48 25 48c12.682 0 23-10.318 23-23S37.682 2 25 2zM14 28h-2v-8h2v8zm4 0h-2v-8h2v8zm5 0h-2l-3-5v5h-2v-8h2l3 5v-5h2v8zm6-6h-4v1h4v2h-4v1h4v2h-6v-8h6v2z" />
                </svg>
              </a>
            </div>
          </div>

          {/* Cột 2: Khám phá (col-span-2) */}
          <div className="md:col-span-2 md:pl-4">
            <h3 className="mb-4 text-xs font-black uppercase tracking-widest text-[#1A365D] dark:text-blue-400">Khám phá</h3>
            <ul className="space-y-2.5 text-xs">
              <FooterLink to="/">Trang chủ</FooterLink>
              <FooterLink to="/books">Danh sách sách</FooterLink>
              <FooterLink to="/news">Tin tức</FooterLink>
              <FooterLink to="/notifications">Thông báo</FooterLink>
              <FooterLink to="/wishlist">Sách yêu thích</FooterLink>
            </ul>
          </div>

          {/* Cột 3: Hỗ trợ (col-span-2) */}
          <div className="md:col-span-2">
            <h3 className="mb-4 text-xs font-black uppercase tracking-widest text-[#1A365D] dark:text-blue-400">Hỗ trợ</h3>
            <ul className="space-y-2.5 text-xs">
              <FooterLink to="/support">Hỗ trợ khách hàng</FooterLink>
              <FooterLink to="/contact">Liên hệ trực tiếp</FooterLink>
              <FooterLink to="/policy">Chính sách bảo mật</FooterLink>
              <FooterLink to="/policy#return">Chính sách đổi trả</FooterLink>
              <FooterLink to="/profile">Thông tin tài khoản</FooterLink>
            </ul>
          </div>

          {/* Cột 4: Giờ phục vụ (col-span-3) */}
          <div className="space-y-5 md:col-span-3">
            <div className="space-y-1.5">
              <h4 className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                🕒 Giờ phục vụ khách hàng
              </h4>
              <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1 leading-relaxed">
                <div>Thứ 2 – Thứ 6: <span className="font-semibold text-slate-850 dark:text-slate-200">8:00 – 21:00</span></div>
                <div>Thứ 7 – Chủ Nhật: <span className="font-semibold text-slate-850 dark:text-slate-200">9:00 – 18:00</span></div>
              </div>
            </div>

          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-200 dark:border-slate-800 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} Tri thức. Cửa hàng hoạt động thử nghiệm. Phát triển bởi nhóm sinh viên.</p>
          <div className="flex items-center gap-6">
            <Link to="/policy" className="hover:text-slate-600 dark:hover:text-slate-300 transition-colors">Chính sách bảo mật</Link>
            <Link to="/policy#terms" className="hover:text-slate-600 dark:hover:text-slate-300 transition-colors">Điều khoản sử dụng</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}

function FooterLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <li>
      <Link to={to}
        className="inline-block text-slate-500 dark:text-slate-400 hover:text-blue-900 dark:hover:text-blue-400 transition-all duration-200 hover:translate-x-1 font-medium">
        {children}
      </Link>
    </li>
  )
}