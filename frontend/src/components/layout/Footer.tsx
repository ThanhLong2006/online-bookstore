import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BrandWordmark } from './BrandWordmark'
import { getAuthUser, onAuthChange } from '../../services/auth'
import { LIBRARY_SOCIAL_CHANNELS, SocialBrandIcon } from '../home/ContactSection'

export function Footer() {
  const [user, setUser] = useState(() => getAuthUser())

  useEffect(() => {
    const sync = () => setUser(getAuthUser())
    sync()
    return onAuthChange(sync)
  }, [])

  return (
    <footer className="border-t border-[#e5e8e1] bg-white transition-colors duration-300 text-left">
      <div className="mx-auto w-full max-w-[1230px] px-4 py-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-12">
          {/* Cột 1: Thương hiệu & Liên hệ */}
          <div className="space-y-4 sm:col-span-2 lg:col-span-4">
            <BrandWordmark iconClassName="h-11 w-11" nameClassName="text-xl" showTagline />
            <p className="text-xs font-bold uppercase tracking-wide text-[#5F7F60]">
              Hệ thống Thư viện Tri Thức
            </p>
            <p className="text-xs leading-relaxed text-slate-500">
              Không gian đọc sách và tra cứu tri thức hiện đại, kết nối độc giả với kho sách chọn lọc cùng trợ lý đọc sách thông minh Toro.
            </p>
            <div className="space-y-1.5 text-xs text-slate-500">
              <div>
                <strong className="text-slate-700">Địa chỉ:</strong> 123 Đường Sách, P. Bến Nghé, Q.1, TP.HCM
              </div>
              <div>
                <strong className="text-slate-700">Email:</strong> support@trithuc.vn •{' '}
                <strong className="text-slate-700">Hotline:</strong> 1800 1234
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {LIBRARY_SOCIAL_CHANNELS.map((social) => (
                <a
                  key={social.id}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-2 rounded-full border border-[#e3eae1] bg-white py-1.5 pl-2 pr-3 text-xs font-semibold text-[#35553f] shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-[#b8cdb5] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6f8f72] focus-visible:ring-offset-2"
                >
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
                    style={{ color: social.color, backgroundColor: `${social.color}14` }}
                    aria-hidden="true"
                  >
                    <SocialBrandIcon id={social.id} />
                  </span>
                  <span>{social.name}</span>
                  <svg
                    viewBox="0 0 16 16"
                    className="h-3.5 w-3.5 text-[#8a9a8d] transition duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#35553f]"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M5 11 11 5M5.5 5H11v5.5" />
                  </svg>
                </a>
              ))}
            </div>
          </div>

          {/* Cột 2: Khám phá */}
          <div className="lg:col-span-2 lg:pl-2">
            <h3 className="mb-4 text-xs font-black uppercase tracking-widest text-[#5F7F60]">Khám phá</h3>
            <ul className="space-y-2.5 text-xs">
              <FooterLink to="/">Trang chủ</FooterLink>
              <FooterLink to="/books">Danh mục sách</FooterLink>
              <FooterLink to="/trends">Xu hướng đọc</FooterLink>
              <FooterLink to="/news">Tin tức &amp; Sự kiện</FooterLink>
              {user ? (
                <FooterLink to="/wishlist">Sách yêu thích</FooterLink>
              ) : (
                <FooterLink to="/#toro-assistant">Trợ lý AI Toro</FooterLink>
              )}
            </ul>
          </div>

          {/* Cột 3: Hỗ trợ độc giả */}
          <div className="lg:col-span-3">
            <h3 className="mb-4 text-xs font-black uppercase tracking-widest text-[#5F7F60]">Hỗ trợ độc giả</h3>
            <ul className="space-y-2.5 text-xs">
              <FooterLink to="/support">Trung tâm hỗ trợ</FooterLink>
              <FooterLink to="/contact">Liên hệ trực tiếp</FooterLink>
              <FooterLink to="/policy#return">Quy định mượn &amp; trả sách</FooterLink>
              {user ? (
                <>
                  <FooterLink to="/notifications">Thông báo thư viện</FooterLink>
                  <FooterLink to="/profile">Hồ sơ thành viên</FooterLink>
                </>
              ) : (
                <FooterLink to="/login">Đăng nhập thành viên</FooterLink>
              )}
            </ul>
          </div>

          {/* Cột 4: Giờ phục vụ */}
          <div className="space-y-4 lg:col-span-3">
            <h3 className="text-xs font-black uppercase tracking-widest text-[#5F7F60]">Giờ phục vụ</h3>
            <div className="rounded-2xl border border-[#e3eae1] bg-[#f8faf7] p-4 space-y-2.5 text-xs text-slate-600">
              <div className="flex items-center justify-between gap-2">
                <span>Thứ 2 – Thứ 6</span>
                <span className="font-bold text-[#29382f]">8:00 – 21:00</span>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-[#e6ece4] pt-2">
                <span>Thứ 7 – Chủ Nhật</span>
                <span className="font-bold text-[#29382f]">9:00 – 18:00</span>
              </div>
              <div className="border-t border-[#e6ece4] pt-2.5 text-[11px] leading-relaxed text-slate-500">
                Trợ lý <strong className="text-[#47634e]">Toro</strong> luôn sẵn sàng gợi ý &amp; tóm tắt sách trực tuyến 24/7.
              </div>
              <Link
                to="/contact"
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#5F7F60] hover:text-[#405940] transition-colors"
              >
                Gửi yêu cầu hỗ trợ <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} Thư viện Tri Thức. Hệ thống thư viện số &amp; quản lý đọc sách trực tuyến.</p>
          <div className="flex items-center gap-6">
            <Link to="/policy#privacy" className="hover:text-[#5F7F60] transition-colors font-medium">
              Chính sách bảo mật
            </Link>
            <Link to="/policy#terms" className="hover:text-[#5F7F60] transition-colors font-medium">
              Điều khoản sử dụng
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}

function FooterLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <li>
      <Link
        to={to}
        className="inline-block text-slate-500 hover:text-sage-900 transition-all duration-200 hover:translate-x-1 font-medium"
      >
        {children}
      </Link>
    </li>
  )
}
