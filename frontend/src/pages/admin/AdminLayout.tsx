import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { clearAuthUser, getAuthUser, onAuthChange } from '../../services/auth'
import { useLibraryState } from '../../hooks/useLibraryState'
import { isLoanOverdue } from '../../services/libraryStorage'
import { BrandWordmark } from '../../components/layout/BrandWordmark'

const navigation = [
  {
    title: 'Quản lý thư viện',
    links: [
      { label: 'Tổng quan', to: '/admin', icon: 'dashboard' },
      { label: 'Kho sách', to: '/admin/books', icon: 'books' },
      { label: 'Độc giả', to: '/admin/users', icon: 'users' },
      { label: 'Mượn & trả', to: '/admin/orders', icon: 'loans' },
      { label: 'Quá hạn & phạt', to: '/admin/overdue', icon: 'overdue' },
    ],
  },
  {
    title: 'Tài khoản quản trị',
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

const ADMIN_NOTIF_READ_KEY = 'trithuc_admin_notif_read_v1'

type AdminAlert = {
  id: string
  category: string
  tone: 'rose' | 'amber' | 'sage'
  title: string
  detail: string
  to: string
}

function MenuIcon({ name }: { name: string }) {
  const paths: Record<string, string> = {
    dashboard: 'M3 3h8v8H3V3Zm10 0h8v5h-8V3Zm0 7h8v11h-8V10ZM3 13h8v8H3v-8Z',
    books: 'M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5v-17ZM4 18.5A2.5 2.5 0 0 1 6.5 16H20M8 6h8m-8 4h8',
    loans: 'M5 4h14v16H5zM8 8h8M8 12h5m5 5 2 2 4-5',
    users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m8-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm6-7a4 4 0 0 1 0 8m2 3a4 4 0 0 1 4 4v2',
    overdue: 'M12 3 2.5 20h19L12 3Zm0 6v5m0 3h.01',
    profile: 'M20 21a8 8 0 0 0-16 0m8-10a5 5 0 1 0 0-8 5 5 0 0 0 0 8Z',
  }

  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name] ?? paths.dashboard} />
    </svg>
  )
}

export function AdminLayout() {
  const [user, setUser] = useState(() => getAuthUser())
  const navigate = useNavigate()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [quickQuery, setQuickQuery] = useState('')
  const [notifOpen, setNotifOpen] = useState(false)
  const notifWrapRef = useRef<HTMLDivElement | null>(null)
  const [readIds, setReadIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(ADMIN_NOTIF_READ_KEY)
      const parsed = raw ? JSON.parse(raw) : []
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  })

  const { library } = useLibraryState()
  const overdueLoans = library.loans.filter((loan) => isLoanOverdue(loan))
  const overdueCount = overdueLoans.length

  useEffect(() => {
    const sync = () => setUser(getAuthUser())
    sync()
    return onAuthChange(sync)
  }, [])

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (notifWrapRef.current && !notifWrapRef.current.contains(e.target as Node)) {
        setNotifOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  const adminAlerts = useMemo<AdminAlert[]>(() => {
    const now = Date.now()
    const alerts: AdminAlert[] = []

    for (const loan of overdueLoans) {
      alerts.push({
        id: `overdue-${loan.id}`,
        category: 'Quá hạn',
        tone: 'rose',
        title: `Phiếu ${loan.id} đã quá hạn`,
        detail: `${loan.bookTitle} · Độc giả: ${loan.memberName}`,
        to: '/admin/overdue',
      })
    }

    const dueSoonLoans = library.loans.filter((loan) => {
      if (loan.status !== 'borrowed') return false
      const diff = Date.parse(loan.dueAt) - now
      return diff >= 0 && diff <= 3 * 24 * 60 * 60 * 1000
    })
    for (const loan of dueSoonLoans) {
      alerts.push({
        id: `duesoon-${loan.id}`,
        category: 'Sắp đến hạn',
        tone: 'amber',
        title: `Phiếu ${loan.id} sắp đến hạn trả`,
        detail: `${loan.bookTitle} · ${loan.memberName}`,
        to: '/admin/orders',
      })
    }

    const lowStockBooks = library.books.filter((b) => b.availableCopies <= 1)
    for (const book of lowStockBooks.slice(0, 3)) {
      alerts.push({
        id: `stock-${book.id}-${book.availableCopies}`,
        category: 'Kho sách',
        tone: book.availableCopies === 0 ? 'rose' : 'amber',
        title: book.availableCopies === 0 ? `Hết bản sẵn sàng: ${book.title}` : `Sắp hết bản sẵn sàng: ${book.title}`,
        detail: `Còn ${book.availableCopies}/${book.totalCopies} bản tại kho`,
        to: '/admin/books',
      })
    }

    const registeredReaders = library.members.filter((m) => m.source === 'registered')
    for (const reader of registeredReaders.slice(0, 3)) {
      alerts.push({
        id: `reader-${reader.id}`,
        category: 'Độc giả mới',
        tone: 'sage',
        title: `Tài khoản độc giả: ${reader.name}`,
        detail: reader.email,
        to: '/admin/users',
      })
    }

    return alerts
  }, [library.books, library.loans, library.members, overdueLoans])

  const unreadAlertCount = adminAlerts.filter((a) => !readIds.includes(a.id)).length

  function markAllNotifsRead() {
    const allIds = adminAlerts.map((a) => a.id)
    setReadIds(allIds)
    localStorage.setItem(ADMIN_NOTIF_READ_KEY, JSON.stringify(allIds))
  }

  function handleAlertClick(alert: AdminAlert) {
    if (!readIds.includes(alert.id)) {
      const next = [...readIds, alert.id]
      setReadIds(next)
      localStorage.setItem(ADMIN_NOTIF_READ_KEY, JSON.stringify(next))
    }
    setNotifOpen(false)
    navigate(alert.to)
  }

  if (!user) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--page-bg)] p-5">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-sage-50 text-sage-600">
            <MenuIcon name="books" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Đăng nhập quản trị thư viện</h1>
          <p className="mt-2 text-sm text-slate-500">Vui lòng đăng nhập bằng tài khoản quản trị để truy cập bảng điều khiển.</p>
          <Link to={`/login?next=${encodeURIComponent(location.pathname)}`} className="mt-6 inline-flex rounded-lg bg-sage-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-sage-700">
            Đi đến đăng nhập
          </Link>
        </div>
      </div>
    )
  }

  if (user.role !== 'admin') {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--page-bg)] p-5">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <MenuIcon name="overdue" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Không có quyền truy cập</h1>
          <p className="mt-2 text-sm text-slate-500">Tài khoản {user.email} thuộc nhóm độc giả, không thể truy cập khu vực quản trị.</p>
          <Link to="/" className="mt-6 inline-flex rounded-lg bg-sage-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-sage-700">
            Quay lại khu vực độc giả
          </Link>
        </div>
      </div>
    )
  }

  const initials = user.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'A'
  const pageTitle = pageTitles[location.pathname] ?? 'Quản trị thư viện'

  function logout() {
    clearAuthUser()
    navigate('/login', { replace: true })
  }

  function submitQuickSearch(event: React.FormEvent) {
    event.preventDefault()
    const query = quickQuery.trim()
    if (!query) return
    navigate(`/admin/books?search=${encodeURIComponent(query)}`)
  }

  return (
    <div className="flex h-dvh min-h-[540px] overflow-hidden bg-[#f6f8f5] text-slate-800">
      {sidebarOpen && (
        <button type="button" aria-label="Đóng menu" onClick={() => setSidebarOpen(false)} className="fixed inset-0 z-30 bg-slate-950/30 lg:hidden" />
      )}

      <aside className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-[#e2e8e0] bg-white transition-all duration-200 lg:static lg:translate-x-0 ${sidebarCollapsed ? 'lg:w-[82px]' : 'lg:w-[252px]'} w-[252px] ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <Link to="/admin" className={`flex h-[72px] shrink-0 items-center gap-3 border-b border-slate-100 ${sidebarCollapsed ? 'lg:justify-center lg:px-0' : 'px-5'}`}>
          <BrandWordmark
            iconClassName="h-11 w-11"
            nameClassName="text-[15px]"
            textClassName={`min-w-0 ${sidebarCollapsed ? 'lg:hidden' : ''}`}
            showTagline
          />
        </Link>

        <div className={`mx-4 mt-4 flex shrink-0 items-center gap-3 rounded-xl border border-[#e3eae1] bg-[#f8faf7] px-3 py-3 ${sidebarCollapsed ? 'lg:mx-auto lg:h-12 lg:w-12 lg:px-0 lg:justify-center' : ''}`}>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#e6efe5] text-[#405940]">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
            </svg>
          </span>
          <span className={`min-w-0 flex-1 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
            <span className="block truncate text-[11px] font-bold text-[#25362b]">Bảng điều khiển</span>
            <span className="mt-0.5 block truncate text-[10px] text-slate-500">Thư viện trung tâm</span>
          </span>
          <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" aria-label="Hệ thống hoạt động" />
        </div>

        <nav className={`admin-scrollbar flex-1 space-y-6 overflow-y-auto px-4 py-5 ${sidebarCollapsed ? 'lg:px-3' : ''}`}>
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
                    className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-[12px] font-semibold transition ${sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''} ${isActive ? 'bg-[#4f6d51] text-white shadow-sm' : 'text-slate-600 hover:bg-[#f2f6f1] hover:text-[#25362b]'}`}
                  >
                    <MenuIcon name={item.icon} />
                    <span className={`flex-1 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>{item.label}</span>
                    {item.to === '/admin/overdue' && overdueCount > 0 && (
                      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                        {overdueCount}
                      </span>
                    )}
                  </NavLink>
                ))}
              </div>
            </section>
          ))}
        </nav>

        <div className="border-t border-slate-100 p-3">
          <button
            type="button"
            onClick={logout}
            title={sidebarCollapsed ? 'Đăng xuất' : undefined}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[12px] font-semibold text-rose-600 transition hover:bg-rose-50 ${sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''}`}
          >
            <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
            </svg>
            <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Đăng xuất</span>
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="z-20 flex h-[72px] shrink-0 items-center justify-between border-b border-[#e2e8e0] bg-white px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" aria-label="Mở menu" onClick={() => setSidebarOpen(true)} className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 lg:hidden">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
            </button>
            <button type="button" onClick={() => setSidebarCollapsed((value) => !value)} className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 lg:inline-flex" aria-label={sidebarCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}>
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d={sidebarCollapsed ? 'M8 5l7 7-7 7' : 'M16 5l-7 7 7 7'} /></svg>
            </button>
            <div className="min-w-0">
              <div className="text-[10px] text-slate-400">
                <span>Quản trị thư viện</span><span className="mx-1.5">/</span><span className="font-medium text-slate-600">{pageTitle}</span>
              </div>
              <h1 className="mt-0.5 truncate text-[15px] font-bold text-slate-900">{pageTitle}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <form onSubmit={submitQuickSearch} className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 md:flex">
              <svg viewBox="0 0 24 24" className="h-4 w-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></svg>
              <input value={quickQuery} onChange={(event) => setQuickQuery(event.target.value)} className="w-44 bg-transparent text-xs text-slate-700 outline-none placeholder:text-slate-400 xl:w-56" placeholder="Tìm nhanh trong kho sách..." />
            </form>

            <span className="hidden shrink-0 whitespace-nowrap items-center gap-1.5 text-[11px] text-slate-500 xl:inline-flex">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" />
              </svg>
              {new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date())}
            </span>

            {/* Thanh thông báo của Admin */}
            <div className="relative" ref={notifWrapRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Thông báo quản trị"
                title="Thông báo quản trị"
                className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-sage-300 hover:bg-sage-50 hover:text-sage-700"
              >
                <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
                {unreadAlertCount > 0 && (
                  <span className="absolute -right-1 -top-1 inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white ring-2 ring-white">
                    {unreadAlertCount > 9 ? '9+' : unreadAlertCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl sm:w-96">
                  <div className="flex items-center justify-between border-b border-slate-100 bg-[#f8faf7] px-4 py-3">
                    <div>
                      <div className="text-xs font-bold text-slate-900">Thông báo quản trị</div>
                      <div className="text-[10px] text-slate-500">
                        {unreadAlertCount > 0 ? `${unreadAlertCount} cảnh báo chưa đọc` : 'Đã xem tất cả cảnh báo'}
                      </div>
                    </div>
                    {unreadAlertCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotifsRead}
                        className="text-[10px] font-bold text-[#5F7F60] hover:underline"
                      >
                        Đánh dấu đã đọc
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                    {adminAlerts.length ? (
                      adminAlerts.map((alert) => {
                        const isUnread = !readIds.includes(alert.id)
                        const toneCls =
                          alert.tone === 'rose'
                            ? 'bg-rose-50 text-rose-700'
                            : alert.tone === 'amber'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-emerald-50 text-emerald-700'
                        return (
                          <button
                            key={alert.id}
                            type="button"
                            onClick={() => handleAlertClick(alert)}
                            className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-slate-50 ${isUnread ? 'bg-[#f8fbf7]' : ''}`}
                          >
                            <span className={`mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold ${toneCls}`}>
                              {alert.category}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-xs font-semibold text-slate-800">{alert.title}</span>
                              <span className="mt-0.5 block truncate text-[11px] text-slate-500">{alert.detail}</span>
                            </span>
                            {isUnread && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#4f6d51]" />}
                          </button>
                        )
                      })
                    ) : (
                      <div className="px-4 py-8 text-center text-xs text-slate-400">
                        Hệ thống thư viện đang ổn định, không có cảnh báo mới.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="hidden h-6 w-px shrink-0 bg-slate-200 sm:block" />
            <Link to="/admin/profile" className="flex shrink-0 items-center gap-2 rounded-lg px-1.5 py-1 transition hover:bg-slate-50">
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.name} className="h-8 w-8 shrink-0 rounded-full object-cover border border-slate-200" />
              ) : (
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sage-100 text-[11px] font-bold text-sage-700">{initials}</span>
              )}
              <span className="hidden max-w-28 truncate text-xs font-semibold text-slate-700 sm:block">{user.name}</span>
            </Link>
            <button type="button" onClick={logout} className="hidden whitespace-nowrap text-[11px] font-semibold text-slate-500 transition hover:text-rose-600 sm:block">
              Đăng xuất
            </button>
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
