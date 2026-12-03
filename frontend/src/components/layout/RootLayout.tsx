import { useEffect, useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { Breadcrumbs } from './Breadcrumbs'
import { Footer } from './Footer'
import { Header } from './Header'
import { CompareDrawer } from '../books/CompareDrawer'
import { getAuthUser, onAuthChange } from '../../services/auth'

export function RootLayout() {
  const [user, setUser] = useState(() => getAuthUser())

  useEffect(() => {
    const sync = () => setUser(getAuthUser())
    sync()
    return onAuthChange(sync)
  }, [])

  // Admin chỉ được truy cập không gian quản trị, không nhảy ra trang độc giả
  if (user?.role === 'admin') {
    return <Navigate to="/admin" replace />
  }

  return (
    <div className="relative min-h-dvh flex flex-col bg-[var(--page-bg)] text-slate-900 transition duration-300 dark:text-slate-100">
      <Header />
      <Breadcrumbs />
      <main className="flex-1 min-h-[65vh]">
        <div className="mx-auto w-full max-w-[1230px] px-4 py-6">
          <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] bg-gradient-to-b from-sage-100/10 via-sage-50/5 to-transparent dark:from-sage-950/10 dark:via-transparent dark:to-transparent" />
          <Outlet />
        </div>
      </main>
      <Footer />
      <CompareDrawer />
    </div>
  )
}
