import { Navigate, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuthStore } from '../../stores/authStore'
import type { UserRole } from '../../types/auth'

interface ProtectedRouteProps {
  children: ReactNode
  roles?: UserRole[]
}

export function ProtectedRoute({ children, roles }: ProtectedRouteProps) {
  const location = useLocation()
  const user = useAuthStore((s) => s.user)
  const isInitialized = useAuthStore((s) => s.isInitialized)

  if (!isInitialized) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#1A365D] border-t-transparent" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />
  }

  if (roles && roles.length > 0 && !roles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-lg space-y-4 rounded-3xl border border-amber-200 bg-white p-8 text-center shadow-md my-8">
        <div
          className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl text-2xl shadow-lg"
          style={{ background: 'linear-gradient(135deg, #dc2626, #ef4444)' }}
        >
          ⛔
        </div>
        <div className="text-xl font-bold text-stone-900">Không đủ quyền truy cập</div>
        <p className="text-sm text-stone-500">
          Tài khoản <strong className="text-stone-800">{user.fullName}</strong> ({user.role}) không có quyền truy cập trang này.
        </p>
        <div className="flex justify-center">
          <a
            href="/"
            className="rounded-xl px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:opacity-90"
            style={{ background: 'linear-gradient(135deg, #1A365D, #2B6CB0)' }}
          >
            Về trang chủ
          </a>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
