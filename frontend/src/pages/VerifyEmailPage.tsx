import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ApiHttpError } from '../services/api/http'
import { useAuthStore } from '../stores/authStore'

type VerificationStatus = 'verifying' | 'success' | 'missing' | 'error'

const verificationRequests = new Map<string, Promise<void>>()

function verifyEmailOnce(token: string) {
  const pendingRequest = verificationRequests.get(token)
  if (pendingRequest) return pendingRequest

  const request = useAuthStore.getState().verifyEmail(token)
  verificationRequests.set(token, request)
  void request.then(
    () => {
      if (verificationRequests.get(token) === request) verificationRequests.delete(token)
    },
    () => {
      if (verificationRequests.get(token) === request) verificationRequests.delete(token)
    },
  )
  return request
}

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')?.trim() ?? ''
  const [status, setStatus] = useState<VerificationStatus>(token ? 'verifying' : 'missing')
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    if (!token) {
      setStatus('missing')
      return
    }

    let active = true
    setStatus('verifying')
    setErrorMessage('')

    void verifyEmailOnce(token).then(
      () => {
        if (active) setStatus('success')
      },
      (error: unknown) => {
        if (!active) return
        setErrorMessage(
          error instanceof ApiHttpError && error.status === 400
            ? 'Liên kết xác minh đã hết hạn hoặc không hợp lệ. Vui lòng đăng ký lại hoặc liên hệ bộ phận hỗ trợ.'
            : 'Không thể xác minh email lúc này. Vui lòng thử lại sau hoặc liên hệ bộ phận hỗ trợ.',
        )
        setStatus('error')
      },
    )

    return () => {
      active = false
    }
  }, [token])

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-gradient-to-br from-[#1A365D] via-[#2D3F59] to-[#C2410C] p-4">
      <div className="w-full max-w-md space-y-5 rounded-3xl border border-slate-100 bg-white/95 p-8 text-center shadow-2xl dark:border-slate-800 dark:bg-slate-900/95">
        <Link
          to="/"
          className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl text-xl font-extrabold text-white shadow-md"
          style={{ background: 'linear-gradient(135deg, #1A365D, #2B6CB0)' }}
        >
          S
        </Link>

        <h1 className="text-xl font-black text-slate-900 dark:text-white">Xác minh email</h1>

        {status === 'verifying' && (
          <p className="text-sm text-slate-600 dark:text-slate-300" role="status">
            Đang xác minh địa chỉ email của bạn...
          </p>
        )}

        {status === 'success' && (
          <>
            <p className="text-sm text-emerald-700 dark:text-emerald-300" role="status">
              Xác minh email thành công. Bạn có thể đăng nhập vào tài khoản.
            </p>
            <Link
              to="/login"
              className="inline-flex w-full items-center justify-center rounded-xl py-3 text-sm font-bold text-white shadow-md transition hover:opacity-95"
              style={{ background: 'linear-gradient(135deg, #1A365D, #2B6CB0)' }}
            >
              Đến trang đăng nhập
            </Link>
          </>
        )}

        {status === 'missing' && (
          <p className="text-sm text-rose-700 dark:text-rose-300" role="alert">
            Không tìm thấy mã xác minh trong liên kết. Vui lòng mở liên kết trong email xác minh.
          </p>
        )}

        {status === 'error' && (
          <>
            <p className="text-sm text-rose-700 dark:text-rose-300" role="alert">
              {errorMessage}
            </p>
            <Link
              to="/login"
              className="inline-flex w-full items-center justify-center rounded-xl py-3 text-sm font-bold text-white shadow-md transition hover:opacity-95"
              style={{ background: 'linear-gradient(135deg, #1A365D, #2B6CB0)' }}
            >
              Đến trang đăng nhập
            </Link>
          </>
        )}
      </div>
    </div>
  )
}
