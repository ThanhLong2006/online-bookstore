import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useWishlist } from '../../contexts/WishlistContext'
import { clearAuthUser, getAuthUser, onAuthChange } from '../../services/auth'
import { mockBooks } from '../../services/api/mockData'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { BrandWordmark } from './BrandWordmark'

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  [
    'inline-flex items-center justify-center h-10 px-3 xl:px-4 rounded-lg text-[13px] xl:text-sm font-bold whitespace-nowrap transition-all duration-150',
    isActive
      ? 'bg-sage-100 text-sage-800'
      : 'text-slate-650 hover:bg-slate-100 hover:text-slate-905',
  ].join(' ')

export function Header() {
  const location = useLocation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const initialQ = useMemo(() => searchParams.get('q') ?? '', [searchParams])
  const [q, setQ] = useState(initialQ)
  const [user, setUser] = useState(() => getAuthUser())
  const [mobileOpen, setMobileOpen] = useState(false)
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false)
  const { count: favCount } = useWishlist()
  const [searchOpen, setSearchOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState<number>(-1)
  const blurTimeoutRef = useRef<number | null>(null)
  const searchWrapRef = useRef<HTMLDivElement | null>(null)
  const debouncedQ = useDebouncedValue(q, 160)

  const [unreadNotifications, setUnreadNotifications] = useState(() => {
    const raw = localStorage.getItem('qls_notifications')
    if (raw) {
      try {
        const list = JSON.parse(raw)
        return Array.isArray(list) ? list.filter((n: any) => !n.read).length : 2
      } catch {}
    }
    return 2 // Default unread count matching INITIAL_NOTIFICATIONS
  })

  useEffect(() => {
    const handler = () => {
      const raw = localStorage.getItem('qls_notifications')
      if (raw) {
        try {
          const list = JSON.parse(raw)
          if (Array.isArray(list)) {
            setUnreadNotifications(list.filter((n: any) => !n.read).length)
          }
        } catch {}
      }
    }
    window.addEventListener('qls_notifications_change', handler)
    window.addEventListener('storage', handler)
    return () => {
      window.removeEventListener('qls_notifications_change', handler)
      window.removeEventListener('storage', handler)
    }
  }, [])


  const suggestions = useMemo(() => {
    const needle = debouncedQ.trim().toLowerCase()
    if (!needle) return []
    return mockBooks
      .filter((b) => `${b.title ?? ''} ${b.author ?? ''}`.toLowerCase().includes(needle))
      .slice(0, 6)
  }, [debouncedQ])

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    const next = q.trim()
    navigate(next ? `/books?q=${encodeURIComponent(next)}` : '/books')
    setMobileOpen(false)
  }

  useEffect(() => {
    const sync = () => setUser(getAuthUser())
    sync()
    return onAuthChange(sync)
  }, [])

  useEffect(() => { setQ(initialQ) }, [initialQ])

  useEffect(() => {
    setCategoryMenuOpen(false)
  }, [location.pathname, location.search])

  useEffect(() => {
    function onDocMouseDown(e: MouseEvent) {
      const el = searchWrapRef.current
      if (!el) return
      if (el.contains(e.target as Node)) return
      setSearchOpen(false)
      setActiveIndex(-1)
    }
    document.addEventListener('mousedown', onDocMouseDown)
    return () => document.removeEventListener('mousedown', onDocMouseDown)
  }, [])

  function logout() {
    clearAuthUser()
    setUser(null)
    navigate('/', { replace: true })
    setMobileOpen(false)
  }

  const initials = user?.name
    ? user.name.trim().split(/\s+/).slice(0, 2).map((s) => s[0]?.toUpperCase()).join('')
    : 'U'

  return (
    <header className="sticky top-0 z-50 h-16 border-b border-[#E6E6E6] bg-white/95 shadow-sm backdrop-blur-md">
      <div className="mx-auto flex h-full w-full max-w-[1230px] items-center justify-between gap-4 px-4">
        
        {/* Left: Logo and Hamburg/Menu */}
        <div className="flex items-center gap-4 shrink-0">
          {/* Mobile menu button (Touch Target 40px) */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E6E6E6] bg-white text-slate-700 transition hover:bg-slate-50 lg:hidden"
          >
            {mobileOpen ? (
              <svg viewBox="0 0 24 24" className="h-5 w-5"><path fill="currentColor" d="M18.3 5.71 12 12l6.3 6.29-1.41 1.42L10.59 13.4 4.29 19.71 2.88 18.3 9.17 12 2.88 5.71 4.29 4.29l6.3 6.3 6.29-6.3 1.42 1.42Z" /></svg>
            ) : (
              <svg viewBox="0 0 24 24" className="h-5 w-5"><path fill="currentColor" d="M4 6h16v2H4V6Zm0 5h16v2H4v-2Zm0 5h16v2H4v-2Z" /></svg>
            )}
          </button>

          {/* Logo */}
          <Link to="/" aria-label="Tri Thức - Trang chủ" className="shrink-0">
            <BrandWordmark iconClassName="h-11 w-11" nameClassName="hidden text-lg sm:block" />
          </Link>

          {/* Desktop Nav links (Touch Target 40px) */}
          <nav className="hidden items-center gap-1 lg:flex">
            <NavLink to="/" className={navLinkClass} end>Trang chủ</NavLink>
            <NavLink to="/trends" className={navLinkClass}>Xu hướng</NavLink>

            {/* Danh mục dropdown */}
            <div
              className="group relative"
              onMouseEnter={() => setCategoryMenuOpen(true)}
              onMouseLeave={() => setCategoryMenuOpen(false)}
              onFocus={() => setCategoryMenuOpen(true)}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                  setCategoryMenuOpen(false)
                }
              }}
            >
              <NavLink
                to="/books"
                className={navLinkClass}
                aria-haspopup="true"
                aria-expanded={categoryMenuOpen}
                onClick={() => setCategoryMenuOpen(false)}
              >
                <span className="inline-flex items-center gap-1">
                  Danh mục sách
                  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-slate-400 transition group-hover:rotate-180 duration-200">
                    <path fill="currentColor" d="M7 10l5 5 5-5H7z" />
                  </svg>
                </span>
              </NavLink>
              <div
                aria-hidden="true"
                className={`absolute left-0 top-full h-2 w-[700px] ${categoryMenuOpen ? 'pointer-events-auto' : 'pointer-events-none'}`}
              />
              <div
                aria-hidden={!categoryMenuOpen}
                onClick={() => setCategoryMenuOpen(false)}
                className={[
                  'absolute left-0 top-full mt-2 w-[700px] transition-all duration-150',
                  categoryMenuOpen ? 'visible pointer-events-auto opacity-100' : 'invisible pointer-events-none opacity-0',
                ].join(' ')}
                style={{ zIndex: 100 }}
              >
                <div className="rounded-2xl border border-[#E6E6E6] bg-white p-6 shadow-2xl">
                  <div className="grid gap-6 grid-cols-12">
                    <div className="col-span-8 grid grid-cols-3 gap-6">
                      <MenuGroup title="Văn học" items={[
                        {
                          label: 'Tiểu thuyết',
                          to: '/books?categoryId=fiction',
                          icon: (
                            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 19.5A2.5 2.5 0 0 0 6.5 22H20M4 19.5V3.5A2.5 2.5 0 0 1 6.5 1H20v21H6.5a2.5 2.5 0 0 1-2.5-2.5z"/></svg>
                          )
                        },
                        {
                          label: 'Thiếu nhi',
                          to: '/books?categoryId=kids',
                          icon: (
                            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m11.314 11.314l.707.707M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/></svg>
                          )
                        },
                      ]} />
                      <MenuGroup title="Phát triển" items={[
                        {
                          label: 'Kinh doanh',
                          to: '/books?categoryId=business',
                          icon: (
                            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>
                          )
                        },
                        {
                          label: 'Kỹ năng sống',
                          to: '/books?categoryId=self-help',
                          icon: (
                            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
                          )
                        },
                      ]} />
                      <MenuGroup title="Công nghệ" items={[
                        {
                          label: 'Lập trình',
                          to: '/books?categoryId=tech',
                          icon: (
                            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
                          )
                        },
                        {
                          label: 'Clean Code',
                          to: '/books?q=clean%20code',
                          icon: (
                            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                          )
                        },
                      ]} />
                    </div>
                    <div className="col-span-4 rounded-2xl p-4 flex flex-col justify-between relative overflow-hidden border border-slate-100 shadow-sm"
                      style={{ background: 'linear-gradient(135deg, #F8FAF7, #FFFFFF)' }}>
                      <div className="absolute right-0 top-0 -mr-8 -mt-8 h-24 w-24 rounded-full bg-sage-100/30 blur-xl pointer-events-none" />
                      <div className="space-y-2 relative z-10">
                        <span className="inline-block rounded-full bg-[#5F7F60]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#5F7F60] border border-[#5F7F60]/20 uppercase tracking-wide">
                          Gợi ý hôm nay
                        </span>
                        <h3 className="text-sm font-bold text-stone-900 leading-snug">
                          Khám phá vũ trụ tri thức tinh tuyển
                        </h3>
                        <p className="text-[11px] text-stone-500 leading-relaxed font-normal">
                          Tuyển chọn sách chính hãng từ các NXB uy tín, hỗ trợ bọc sách miễn phí và giao hàng 2h.
                        </p>
                      </div>
                      <Link to="/books" className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:opacity-95 hover:shadow-md relative z-10 active:scale-95"
                        style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-light))' }}>
                        Xem tất cả sách →
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <NavLink to="/news" className={navLinkClass}>Tin tức</NavLink>
            <NavLink to="/contact" className={navLinkClass}>Liên hệ</NavLink>
          </nav>
        </div>

        {/* Center: Search Bar (height 40px, rounded 8px) */}
        <div className="flex-1 max-w-md xl:max-w-lg hidden lg:block min-w-0">
          <form onSubmit={onSubmit}>
            <div className="relative" ref={searchWrapRef}>
              <div className="flex h-10 items-center gap-2 rounded-lg border border-[#E6E6E6] bg-[#F7F9FA] px-3 focus-within:border-[#5F7F60] focus-within:bg-white transition-all">
                <span className="text-slate-450">
                  <svg viewBox="0 0 24 24" className="h-4 w-4">
                    <path fill="currentColor" d="M10 18a8 8 0 1 1 5.293-14.293A8 8 0 0 1 10 18Zm0-2a6 6 0 1 0-4.243-1.757A5.98 5.98 0 0 0 10 16Zm9.707 5.293-4.256-4.256 1.414-1.414 4.256 4.256-1.414 1.414Z" />
                  </svg>
                </span>
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  onFocus={() => setSearchOpen(true)}
                  onBlur={() => {
                    if (blurTimeoutRef.current) window.clearTimeout(blurTimeoutRef.current)
                    blurTimeoutRef.current = window.setTimeout(() => setSearchOpen(false), 120)
                  }}
                  placeholder="Tìm kiếm tựa sách, tác giả, thể loại..."
                  className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400 text-slate-800"
                />
                <button type="submit"
                  className="rounded-md px-3.5 h-8 text-xs font-bold text-white transition hover:opacity-90 flex items-center justify-center shrink-0"
                  style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-light))' }}>
                  Tìm
                </button>
              </div>
              <SearchSuggestions
                open={searchOpen}
                items={suggestions}
                activeIndex={activeIndex}
                onActiveIndexChange={setActiveIndex}
                onPick={(id: any) => { setSearchOpen(false); setQ(''); navigate(`/books/${id}`) }}
              />
            </div>
          </form>
        </div>

        {/* Right: Account & Utility Icons (Touch Target 40px) */}
        <div className="flex items-center gap-2 shrink-0">
          {user && (
            <>
              {/* Notifications icon */}
              <button type="button" onClick={() => navigate('/notifications')}
                aria-label="Thông báo" title="Thông báo"
                className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-[#E6E6E6] bg-white text-slate-655 transition hover:bg-slate-50 hover:text-[#5F7F60]">
                <svg viewBox="0 0 24 24" className="h-5 w-5">
                  <path fill="currentColor" d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z" />
                </svg>
                {unreadNotifications > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full px-1 text-[10px] font-extrabold text-white bg-rose-500">
                    {unreadNotifications > 99 ? '99+' : unreadNotifications}
                  </span>
                )}
              </button>

              {/* Wishlist icon */}
              <button type="button" onClick={() => navigate('/wishlist')}
                aria-label="Yêu thích" title="Yêu thích"
                className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-[#E6E6E6] bg-white text-slate-655 transition hover:bg-slate-50 hover:text-rose-500">
                <svg viewBox="0 0 24 24" className="h-5 w-5">
                  <path fill="currentColor" d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                </svg>
                {favCount > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-extrabold text-white">
                    {favCount > 99 ? '99+' : favCount}
                  </span>
                )}
              </button>
            </>
          )}

          {/* User area (Touch Target 40px) */}
          {user ? (
            <div className="group relative">
              <button type="button"
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#E6E6E6] bg-white px-2.5 text-sm font-semibold text-slate-800 shadow-sm transition hover:bg-slate-50">
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.name} className="h-6 w-6 rounded-full object-cover shrink-0 border border-slate-200" />
                ) : (
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-extrabold text-white shrink-0"
                    style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-light))' }}>
                    {initials}
                  </span>
                )}
                <span className="hidden max-w-[80px] truncate sm:block text-xs">{user.name}</span>
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-slate-400"><path fill="currentColor" d="M7 10l5 5 5-5H7z" /></svg>
              </button>

              {/* Dropdown menu */}
              <div className="pointer-events-none absolute right-0 top-full mt-2 w-56 opacity-0 transition-all duration-150 group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100" style={{ zIndex: 100 }}>
                <div className="rounded-2xl border border-[#E6E6E6] bg-white p-2 shadow-xl">
                  <div className="px-3 py-2.5 border-b border-slate-100 mb-1">
                    <div className="text-sm font-bold text-stone-900">{user.name}</div>
                    <div className="text-xs text-stone-500 truncate">{user.email}</div>
                  </div>

                  <Link to="/profile" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-stone-700 hover:bg-[#5F7F60]/5 transition">
                    <svg viewBox="0 0 24 24" className="h-4 w-4 text-[#5F7F60]"><path fill="currentColor" d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z" /></svg>
                    Thông tin cá nhân
                  </Link>
                  <Link to="/wishlist" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-stone-700 hover:bg-[#5F7F60]/5 transition">
                    <svg viewBox="0 0 24 24" className="h-4 w-4 text-rose-500"><path fill="currentColor" d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" /></svg>
                    Sách yêu thích
                  </Link>
                  <Link to="/notifications" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-stone-700 hover:bg-[#5F7F60]/5 transition">
                    <svg viewBox="0 0 24 24" className="h-4 w-4 text-[#5F7F60]"><path fill="currentColor" d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z" /></svg>
                    Thông báo
                  </Link>

                  <div className="my-1 h-px bg-slate-100" />
                  <button type="button" onClick={logout}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 transition">
                    <svg viewBox="0 0 24 24" className="h-4 w-4"><path fill="currentColor" d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z" /></svg>
                    Đăng xuất
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <NavLink to="/login"
                className="inline-flex h-10 items-center justify-center rounded-lg border border-[#E6E6E6] bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition">
                Đăng nhập
              </NavLink>
              <NavLink to="/register"
                className="inline-flex h-10 items-center justify-center rounded-lg px-3 text-xs font-bold text-white shadow-sm transition hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-light))' }}>
                Đăng ký
              </NavLink>
            </div>
          )}
        </div>
      </div>

      {/* Mobile search / menu overlay */}
      {mobileOpen && (
        <div className="border-t border-[#E6E6E6] bg-white lg:hidden">
          <div className="mx-auto w-full max-w-[1230px] space-y-4 px-4 py-4">
            <form onSubmit={onSubmit}>
              <div className="flex h-10 items-center gap-2 rounded-lg border border-[#E6E6E6] bg-[#F7F9FA] px-3">
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm kiếm tựa sách, tác giả, thể loại..." className="w-full bg-transparent text-sm outline-none text-slate-800" />
                <button type="submit"
                  className="inline-flex items-center justify-center rounded-md px-3.5 h-8 text-xs font-bold text-white shrink-0"
                  style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-light))' }}>
                  Tìm
                </button>
              </div>
            </form>
            <nav className="grid grid-cols-2 gap-2">
              <MobileLink to="/" onClick={() => setMobileOpen(false)} icon="home">Trang chủ</MobileLink>
              <MobileLink to="/books" onClick={() => setMobileOpen(false)} icon="books">Danh mục sách</MobileLink>
              <MobileLink to="/trends" onClick={() => setMobileOpen(false)} icon="trends">Xu hướng</MobileLink>
              <MobileLink to="/news" onClick={() => setMobileOpen(false)} icon="news">Tin tức</MobileLink>
              <MobileLink to="/support" onClick={() => setMobileOpen(false)} icon="support">Hỗ trợ</MobileLink>
              <MobileLink to="/contact" onClick={() => setMobileOpen(false)} icon="contact">Liên hệ</MobileLink>
              {user && <MobileLink to="/wishlist" onClick={() => setMobileOpen(false)} icon="heart">Yêu thích</MobileLink>}
              {user && <MobileLink to="/notifications" onClick={() => setMobileOpen(false)} icon="bell">Thông báo</MobileLink>}
              {user && <MobileLink to="/profile" onClick={() => setMobileOpen(false)} icon="user">Tài khoản</MobileLink>}
            </nav>
          </div>
        </div>
      )}
    </header>
  )
}

function MobileIcon({ name }: { name: string }) {
  const paths: Record<string, string> = {
    home: 'm3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7h-6v7H4a1 1 0 0 1-1-1V10Z',
    books: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z',
    trends: 'M3 17l6-6 4 4 8-8M14 7h7v7',
    news: 'M4 5h16v14H4zM8 9h8M8 13h5',
    support: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm-2.5-11.5a2.5 2.5 0 1 1 4.2 1.8c-.9.7-1.7 1.3-1.7 2.4M12 18h.01',
    contact: 'M4 6h16v12H4zM4 7l8 6 8-6',
    heart: 'M12 21s-7-4.35-9.33-8.36C.7 9.28 2.42 5 6.5 5c2.1 0 3.7 1.15 4.5 2.5C11.8 6.15 13.4 5 15.5 5c4.08 0 5.8 4.28 3.83 7.64C19 16.65 12 21 12 21Z',
    bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9ZM13.73 21a2 2 0 0 1-3.46 0',
    user: 'M20 21a8 8 0 0 0-16 0m8-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
    admin: 'M3 3h8v8H3zM13 3h8v5h-8zM13 10h8v11h-8zM3 13h8v8H3z',
  }
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-[#5F7F60]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name] ?? paths.home} />
    </svg>
  )
}

function MobileLink({ to, onClick, icon, children }: { to: string; onClick: () => void; icon: string; children: React.ReactNode }) {
  return (
    <Link to={to} onClick={onClick}
      className="inline-flex items-center justify-center gap-2 h-10 rounded-lg border border-[#E6E6E6] bg-[#F7F9FA] px-3 text-xs font-semibold text-slate-800 hover:bg-sage-50 hover:border-sage-200 transition text-center">
      <MobileIcon name={icon} />
      <span>{children}</span>
    </Link>
  )
}

function MenuGroup({ title, items }: { title: string; items: { label: string; to: string; icon: React.ReactNode }[] }) {
  return (
    <div className="space-y-2.5">
      <div className="text-xs font-black uppercase tracking-wider text-sage-800 border-b border-sage-200 pb-1.5 mb-1">{title}</div>
      <div className="grid gap-0.5">
        {items.map((it) => (
          <Link key={it.to} to={it.to}
            className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-semibold text-slate-800 hover:bg-sage-50 hover:text-sage-700 transition-all duration-200 hover:translate-x-1">
            <span className="shrink-0 text-sage-600">{it.icon}</span>
            <span>{it.label}</span>
          </Link>
        ))}
      </div>
    </div>
  )
}

function SearchSuggestions({ open, items, activeIndex, onActiveIndexChange, onPick }: {
  open: boolean; items: any[]; activeIndex: number; onActiveIndexChange: (index: number) => void; onPick: (id: any) => void
}) {
  if (!open || !items.length) return null
  return (
    <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-[#E6E6E6] bg-white shadow-2xl">
      <div className="p-2 space-y-0.5">
        {items.map((b: any, idx: number) => (
          <button key={String(b.id)} type="button"
            onMouseDown={(e) => e.preventDefault()}
            onMouseEnter={() => onActiveIndexChange(idx)}
            onClick={() => onPick(b.id)}
            className={['flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition',
              idx === activeIndex ? 'bg-slate-100' : 'hover:bg-slate-50'].join(' ')}>
            <img src={b.coverUrl || 'https://covers.openlibrary.org/b/id/8225266-S.jpg'}
              alt={b.title} className="h-10 w-8 flex-none rounded-lg object-cover shadow-sm" />
            <div className="min-w-0 flex-1">
              <div className="line-clamp-1 text-sm font-semibold text-slate-900">{b.title}</div>
              <div className="line-clamp-1 text-xs text-slate-500">{b.author ?? '—'}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}