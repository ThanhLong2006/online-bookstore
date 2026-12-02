import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { clearAuthUser, getAuthUser } from '../../services/auth'
import { useLibraryState } from '../../hooks/useLibraryState'

const navigation = [
  {
    title: 'Không gian thư viện',
    links: [
      { label: 'Tổng quan', to: '/admin', icon: 'dashboard' },
      { label: 'Kho sách', to: '/admin/books', icon: 'books' },
      { label: 'Độc giả', to: '/admin/users', icon: 'users' },
      { label: 'Mượn & trả', to: '/admin/orders', icon: 'loans' },
      { label: 'Quá hạn & phạt', to: '/admin/overdue', icon: 'overdue' },
    ],
  },
  {
    title: 'Quản trị',
    links: [{ label: 'Hồ sơ cá nhân', to: '/admin/profile', icon: 'profile' }],
  },
]

const pageTitles: Record<string, string> = {
  '/admin': 'Tổng quan',
  '/admin/books': 'Kho sách',
  '/admin/orders': 'Mượn & trả',
  '/admin/overdue': 'Quá hạn & phạt',
  '/admin/users': 'Độc giả',
  '/admin/profile': 'Hồ sơ cá nhân',
}

function MenuIcon({ name }: { name: string }) {
  const paths: Record<string, string> = {
    dashboard: 'M3 3h8v8H3V3Zm10 0h8v5h-8V3Zm0 7h8v11h-8V10ZM3 13h8v8H3v-8Z',
    books: 'M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5v-17ZM4 18.5A2.5 2.5 0 0 1 6.5 16H20M8 6h8m-8 4h8',
    loans: 'M5 4h14v16H5zM8 8h8M8 12h5m5 5 2 2 4-5',
    users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m8-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm6-7a4 4 0 0 1 0 8m2 3a4 4 0 0 1 4 4v2',
    overdue: 'M12 3 2.5 20h19L12 3Zm0 6v5m0 3h.01',
    profile: 'M20 21a8 8 0 0 0-16 0m8-10a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z',
  }

  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name] ?? paths.dashboard} />
    </svg>
  )
}

export function AdminLayout() {
  const user = getAuthUser()
  const navigate = useNavigate()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [quickQuery, setQuickQuery] = useState('')
  const { library } = useLibraryState()
  const overdueCount = library.loans.filter((loan) => loan.status === 'borrowed' && Date.parse(loan.dueAt) < Date.now()).length

  if (!user) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#f7f7fb] p-5">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
            <MenuIcon name="books" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Đăng nhập để tiếp tục</h1>
          <p className="mt-2 text-sm text-slate-500">Vui lòng đăng nhập bằng tài khoản quản trị để mở trang thư viện.</p>
          <Link to={`/login?next=${encodeURIComponent(location.pathname)}`} className="mt-6 inline-flex rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700">
            Đi đến đăng nhập
          </Link>
        </div>
      </div>
    )
  }

  if (user.role !== 'admin') {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#f7f7fb] p-5">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <MenuIcon name="overdue" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Bạn không có quyền truy cập</h1>
          <p className="mt-2 text-sm text-slate-500">Tài khoản {user.email} không có quyền quản trị thư viện.</p>
          <Link to="/" className="mt-6 inline-flex rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700">
            Về trang chủ
          </Link>
        </div>
      </div>
    )
  }

  const initials = user.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'A'
  const pageTitle = pageTitles[location.pathname] ?? 'Thư viện'

  function logout() {
    clearAuthUser()
    navigate('/', { replace: true })
  }

  function submitQuickSearch(event: React.FormEvent) {
    event.preventDefault()
    const query = quickQuery.trim()
    if (!query) return
    navigate(`/admin/books?search=${encodeURIComponent(query)}`)
  }

  return (
    <div className="flex h-dvh min-h-[540px] overflow-hidden bg-[#faf9fc] text-slate-800">
      {sidebarOpen && (
        <button type="button" aria-label="Đóng menu" onClick={() => setSidebarOpen(false)} className="fixed inset-0 z-30 bg-slate-950/30 lg:hidden" />
      )}

      <aside className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-slate-200 bg-white transition-all duration-200 lg:static lg:translate-x-0 ${sidebarCollapsed ? 'lg:w-[82px]' : 'lg:w-[250px]'} w-[250px] ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <Link to="/admin" className={`flex h-[72px] shrink-0 items-center gap-3 border-b border-slate-100 ${sidebarCollapsed ? 'lg:justify-center lg:px-0' : 'px-5'}`}>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1d4ed8] text-white shadow-sm shadow-blue-200">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22.5v-17Z" />
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M8 7h8m-8 4h8" />
            </svg>
          </span>
          <span className={`min-w-0 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
            <span className="block text-[15px] font-extrabold tracking-tight text-slate-900">SachStore</span>
            <span className="mt-0.5 block text-[9px] font-semibold tracking-[0.18em] text-slate-400">THƯ VIỆN SỐ</span>
          </span>
        </Link>

        <div className={`mx-4 mt-4 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 ${sidebarCollapsed ? 'lg:mx-auto lg:h-12 lg:w-12 lg:px-0 lg:justify-center' : ''}`}>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7h-6v7H4a1 1 0 0 1-1-1V10Z" />
            </svg>
          </span>
          <span className={`min-w-0 flex-1 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
            <span className="block truncate text-[11px] font-bold text-slate-700">Thư viện trung tâm</span>
            <span className="mt-0.5 block truncate text-[10px] text-slate-400">Chi nhánh Nguyễn Huệ</span>
          </span>
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-label="Chi nhánh đang hoạt động" />
        </div>

        <nav className={`admin-scrollbar flex-1 space-y-6 overflow-y-auto px-4 py-6 ${sidebarCollapsed ? 'lg:px-3' : ''}`}>
          {navigation.map((group) => (
            <section key={group.title}>
              <h2 className={`mb-2 px-2 text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>{group.title}</h2>
              <div className="space-y-1">
                {group.links.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/admin'}
                    onClick={() => setSidebarOpen(false)}
                    title={sidebarCollapsed ? item.label : undefined}
                    className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-[12px] font-semibold transition ${sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''} ${isActive ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
                  >
                    <MenuIcon name={item.icon} />
                    <span className={`flex-1 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>{item.label}</span>
                    {item.to === '/admin/overdue' && overdueCount > 0 && (
                      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-50 px-1 text-[10px] font-bold text-rose-500">{overdueCount}</span>
                    )}
                  </NavLink>
                ))}
              </div>
            </section>
          ))}
          <Link to="/" title={sidebarCollapsed ? 'Về trang giới thiệu sách' : undefined} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-[12px] font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-blue-700 ${sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''}`}>
            <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7h-6v7H4a1 1 0 0 1-1-1V10Z" />
            </svg>
            <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Về trang giới thiệu sách</span>
          </Link>
        </nav>

        <div className={`m-4 rounded-xl border border-slate-200 bg-slate-50 p-3 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-700">Ngày hội đọc sách</span>
            <span className="text-blue-400" aria-hidden="true">✦</span>
          </div>
          <p className="mt-1 text-[10px] leading-relaxed text-slate-400">Cùng lan toả niềm vui đọc mỗi ngày.</p>
          <Link to="/" className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold text-blue-600 hover:text-blue-700">Khám phá <span aria-hidden="true">→</span></Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="z-20 flex h-[72px] shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" aria-label="Mở menu" onClick={() => setSidebarOpen(true)} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 lg:hidden">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
            </button>
            <button type="button" onClick={() => setSidebarCollapsed((value) => !value)} className="hidden h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 lg:inline-flex" aria-label={sidebarCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}>
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d={sidebarCollapsed ? 'M8 5l7 7-7 7' : 'M16 5l-7 7 7 7'} /></svg>
            </button>
            <div className="min-w-0">
              <div className="text-[10px] text-slate-400">
                <span>Thư viện</span><span className="mx-1.5">/</span><span className="font-medium text-slate-600">{pageTitle}</span>
              </div>
              <h1 className="mt-0.5 truncate text-[15px] font-bold text-slate-900">{pageTitle}</h1>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <form onSubmit={submitQuickSearch} className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 md:flex">
              <svg viewBox="0 0 24 24" className="h-4 w-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></svg>
              <input value={quickQuery} onChange={(event) => setQuickQuery(event.target.value)} className="w-44 bg-transparent text-xs text-slate-700 outline-none placeholder:text-slate-400 xl:w-56" placeholder="Tìm sách trong kho..." />
            </form>
            <span className="hidden items-center gap-1.5 text-[10px] text-slate-500 md:inline-flex">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" />
              </svg>
              {new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date())}
            </span>
            <Link to="/admin/overdue" aria-label={`Quá hạn: ${overdueCount}`} title={`${overdueCount} phiếu quá hạn`} className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[#efedf5] text-slate-500 transition hover:bg-blue-50 hover:text-blue-600">
              <MenuIcon name="overdue" />
              {overdueCount > 0 && <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-rose-400 ring-2 ring-white" />}
            </Link>
            <div className="hidden h-6 w-px bg-slate-200 sm:block" />
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-[11px] font-bold text-blue-700">{initials}</span>
              <span className="hidden max-w-28 truncate text-xs font-semibold text-slate-700 sm:block">{user.name}</span>
              <button type="button" onClick={logout} className="hidden text-[10px] font-semibold text-slate-500 transition hover:text-blue-700 sm:block">Đăng xuất</button>
            </div>
          </div>
        </header>

        <main className="admin-scrollbar min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1500px] p-4 sm:p-6 lg:p-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
