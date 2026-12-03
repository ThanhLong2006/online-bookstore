import { Link } from 'react-router-dom'
import { BrandWordmark } from './BrandWordmark'

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white transition-colors duration-300 text-left">
      {/* Main Footer Content */}
      <div className="mx-auto w-full max-w-[1230px] px-4 py-12">
        <div className="grid gap-10 md:grid-cols-12">

          {/* Cột 1: Thương hiệu + Thông tin Doanh nghiệp (col-span-5) */}
          <div className="space-y-5 md:col-span-5">
            <div>
              <BrandWordmark iconClassName="h-11 w-11" nameClassName="text-xl" showTagline />
            </div>
            <p className="text-xs font-black text-[#5F7F60] uppercase tracking-wide">
              Công ty Cổ phần Sách và Thiết bị Giáo dục Tri Thức
            </p>
            <div className="text-xs text-slate-500 space-y-2.5 leading-relaxed font-normal">
              <div>
                <span><strong>Trụ sở chính:</strong> 123 Đường Sách, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh</span>
              </div>
              <div>
                <span><strong>Giấy CNĐKDN số:</strong> 0109876543 do Sở KH&ĐT TP.HCM cấp ngày 10/10/2022</span>
              </div>
              <div>
                <span><strong>Người đại diện pháp luật:</strong> Nguyễn Văn A</span>
              </div>
              <div>
                <span><strong>Email:</strong> support@sachstore.vn • <strong>Hotline:</strong> 1800 1234</span>
              </div>
            </div>
            
          </div>

          {/* Cột 2: Khám phá (col-span-2) */}
          <div className="md:col-span-2 md:pl-4">
            <h3 className="mb-4 text-xs font-black uppercase tracking-widest text-[#5F7F60]">Khám phá</h3>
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
            <h3 className="mb-4 text-xs font-black uppercase tracking-widest text-[#5F7F60]">Hỗ trợ</h3>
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
              <h4 className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                🕒 Giờ phục vụ khách hàng
              </h4>
              <div className="text-xs text-slate-500 space-y-1 leading-relaxed">
                <div>Thứ 2 – Thứ 6: <span className="font-semibold text-slate-850">8:00 – 21:00</span></div>
                <div>Thứ 7 – Chủ Nhật: <span className="font-semibold text-slate-850">9:00 – 18:00</span></div>
              </div>
            </div>

          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} Tri Thức. Cửa hàng hoạt động thử nghiệm. Phát triển bởi nhóm sinh viên.</p>
          <div className="flex items-center gap-6">
            <Link to="/policy" className="hover:text-slate-600 transition-colors">Chính sách bảo mật</Link>
            <Link to="/policy#terms" className="hover:text-slate-600 transition-colors">Điều khoản sử dụng</Link>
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
        className="inline-block text-slate-500 hover:text-sage-900 transition-all duration-200 hover:translate-x-1 font-medium">
        {children}
      </Link>
    </li>
  )
}