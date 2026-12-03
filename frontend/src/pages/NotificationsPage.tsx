import { useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { getAuthUser } from '../services/auth'
import { useLibraryState } from '../hooks/useLibraryState'
import { isLoanOverdue } from '../services/libraryStorage'

type LibraryNotice = {
  id: string
  type: 'loan' | 'library'
  title: string
  detail: string
  time: string
  read: boolean
}

export function NotificationsPage() {
  const user = getAuthUser()
  const { library } = useLibraryState()
  const [readIds, setReadIds] = useState<string[]>([])
  const [dismissedIds, setDismissedIds] = useState<string[]>([])
  const [activeTab, setActiveTab] = useState<'Tất cả' | 'Mượn & trả' | 'Thư viện'>('Tất cả')

  const baseNotifications = useMemo<LibraryNotice[]>(() => {
    if (!user) return []
    const emailLower = user.email.trim().toLowerCase()
    const myLoans = library.loans.filter((loan) => loan.memberEmail.trim().toLowerCase() === emailLower)

    const loanNotices: LibraryNotice[] = myLoans.map((loan) => {
      const overdue = isLoanOverdue(loan)
      const dueStr = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium' }).format(new Date(loan.dueAt))
      if (loan.status === 'returned') {
        return {
          id: `loan-${loan.id}`,
          type: 'loan',
          title: `Đã hoàn trả sách "${loan.bookTitle}" (${loan.id})`,
          detail: 'Cảm ơn bạn đã trả sách về thư viện.',
          time: 'Lịch sử mượn',
          read: true,
        }
      }
      if (overdue) {
        return {
          id: `loan-${loan.id}`,
          type: 'loan',
          title: `Nhắc nhở quá hạn: "${loan.bookTitle}" (${loan.id})`,
          detail: `Hạn trả đã qua (${dueStr}). Vui lòng mang sách đến quầy để hoàn trả sớm.`,
          time: 'Cần xử lý',
          read: false,
        }
      }
      return {
        id: `loan-${loan.id}`,
        type: 'loan',
        title: `Phiếu mượn "${loan.bookTitle}" (${loan.id}) đang lưu hành`,
        detail: `Hạn trả dự kiến: ${dueStr}. Bạn có thể liên hệ gia hạn thêm 7 ngày trước hạn.`,
        time: 'Đang mượn',
        read: false,
      }
    })

    const libraryNotices: LibraryNotice[] = [
      {
        id: 'lib-1',
        type: 'library',
        title: 'Tuần lễ Sách & Văn hóa đọc 2026 tại Thư viện Tri Thức',
        detail: 'Thư viện mở cửa xuyên suốt T2–T6 (8:00–21:00) và T7–CN (9:00–18:00).',
        time: 'Thông báo chung',
        read: false,
      },
      {
        id: 'lib-2',
        type: 'library',
        title: 'Cập nhật Quy định Mượn – Trả & Bảo mật thông tin độc giả',
        detail: 'Áp dụng chu kỳ mượn tiêu chuẩn 14 ngày và hỗ trợ gia hạn trực tiếp tại quầy.',
        time: 'Quy định',
        read: true,
      },
    ]

    return [...loanNotices, ...libraryNotices]
  }, [library.loans, user])

  if (!user) {
    return <Navigate to="/login?next=%2Fnotifications" replace />
  }

  const notifications = baseNotifications
    .filter((n) => !dismissedIds.includes(n.id))
    .map((n) => (readIds.includes(n.id) ? { ...n, read: true } : n))

  const unreadCount = notifications.filter((n) => !n.read).length

  const filteredNotifications = notifications.filter((n) => {
    if (activeTab === 'Tất cả') return true
    if (activeTab === 'Mượn & trả') return n.type === 'loan'
    return n.type === 'library'
  })

  function markAsRead(id: string) {
    setReadIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
  }

  function markAllAsRead() {
    setReadIds(notifications.map((n) => n.id))
    toast.success('Đã đánh dấu đọc tất cả thông báo.')
  }

  function deleteNotification(id: string) {
    setDismissedIds((prev) => [...prev, id])
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-[#25362b] sm:text-3xl">Thông báo của bạn</h1>
          <p className="mt-1 text-xs text-slate-500">
            Bạn có <strong className="text-[#405940]">{unreadCount}</strong> thông báo chưa đọc
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={markAllAsRead}
            className="rounded-xl border border-[#d6e0d4] bg-white px-4 py-2 text-xs font-semibold text-[#3d624a] transition hover:bg-[#f5f8f4]"
          >
            Đánh dấu đã đọc tất cả
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {(['Tất cả', 'Mượn & trả', 'Thư viện'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
              activeTab === tab
                ? 'border-[#405940] bg-[#405940] text-white'
                : 'border-[#dfe6dc] bg-white text-slate-600 hover:bg-[#f7faf6]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filteredNotifications.length ? (
          filteredNotifications.map((item) => (
            <div
              key={item.id}
              onClick={() => markAsRead(item.id)}
              className={`cursor-pointer rounded-2xl border p-4 transition ${
                item.read
                  ? 'border-[#e5e8e1] bg-white'
                  : 'border-[#bdd1bc] bg-[#f6faf5] shadow-sm'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {!item.read && <span className="h-2 w-2 rounded-full bg-[#405940]" />}
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#5F7F60]">
                      {item.type === 'loan' ? 'Mượn & trả' : 'Thông báo thư viện'} · {item.time}
                    </span>
                  </div>
                  <h2 className="text-sm font-bold text-slate-900">{item.title}</h2>
                  <p className="text-xs leading-relaxed text-slate-600">{item.detail}</p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    deleteNotification(item.id)
                  }}
                  aria-label="Ẩn thông báo"
                  className="rounded-lg px-2 py-1 text-xs text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  ✕
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-12 text-center text-sm text-slate-500">
            Không có thông báo nào trong mục này.
          </div>
        )}
      </div>
    </div>
  )
}
