import { Link } from 'react-router-dom'
import { getAuthUser } from '../../services/auth'
import { useLibraryState } from '../../hooks/useLibraryState'
import { getLoanFine, isLoanOverdue, type LibraryLoan } from '../../services/libraryStorage'

function exportLoanReport(loans: LibraryLoan[]) {
  const rows = [
    ['Mã phiếu', 'Độc giả', 'Email', 'Đầu sách', 'Ngày mượn', 'Hạn trả', 'Trạng thái'],
    ...loans.map((loan) => [
      loan.id,
      loan.memberName,
      loan.memberEmail,
      loan.bookTitle,
      new Date(loan.borrowedAt).toLocaleDateString('vi-VN'),
      new Date(loan.dueAt).toLocaleDateString('vi-VN'),
      loan.status === 'returned' ? 'Đã trả' : isLoanOverdue(loan) ? 'Quá hạn' : 'Đang mượn',
    ]),
  ]
  const csv = `\uFEFF${rows.map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(',')).join('\r\n')}`
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `bao-cao-muon-tra-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

function formatShortDate(value: string) {
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: 'short' }).format(new Date(value))
}

function StatIcon({ type }: { type: 'book' | 'readers' | 'loans' | 'overdue' }) {
  const paths = {
    book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22.5v-17Z" /><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M8 7h8m-8 4h8" /></>,
    readers: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m8-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm6-7a4 4 0 0 1 0 8m2 3a4 4 0 0 1 4 4v2" /></>,
    loans: <><path d="M5 4h14v16H5zM8 8h8M8 12h5" /><path d="m15 17 2 2 4-5" /></>,
    overdue: <><path d="M12 3 2.5 20h19L12 3Z" /><path d="M12 9v5m0 3h.01" /></>,
  }
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[type]}
    </svg>
  )
}

function StatCard({ label, value, hint, type, tone }: {
  label: string
  value: string
  hint: string
  type: 'book' | 'readers' | 'loans' | 'overdue'
  tone: 'violet' | 'purple' | 'green' | 'orange'
}) {
  const tones = {
    violet: 'bg-violet-50 text-violet-600',
    purple: 'bg-purple-50 text-purple-600',
    green: 'bg-emerald-50 text-emerald-600',
    orange: 'bg-orange-50 text-orange-600',
  }
  return (
    <article className="rounded-2xl border border-[#efedf5] bg-white p-4 shadow-[0_3px_14px_rgba(29,23,56,0.035)] sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[11px] font-medium text-slate-500">{label}</h2>
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${tones[tone]}`}>
          <StatIcon type={type} />
        </span>
      </div>
      <div className="mt-2 text-[26px] font-bold leading-tight tracking-tight text-slate-900">{value}</div>
      <p className="mt-2 flex items-center justify-between gap-2 text-[10px] text-slate-400">
        <span>{hint}</span>
      </p>
    </article>
  )
}

export function AdminDashboardPage() {
  const { library } = useLibraryState()
  const user = getAuthUser()
  const now = Date.now()
  const activeLoans = library.loans.filter((loan) => loan.status === 'borrowed')
  const overdueLoans = activeLoans.filter((loan) => isLoanOverdue(loan, now))
  const unpaidFineTotal = library.loans
    .filter((loan) => !loan.finePaid)
    .reduce((sum, loan) => sum + getLoanFine(loan, now), 0)
  const availableCopies = library.books.reduce((sum, book) => sum + book.availableCopies, 0)
  const totalCopies = library.books.reduce((sum, book) => sum + book.totalCopies, 0)
  const categories = [...new Set(library.books.map((book) => book.category || 'Chưa phân loại'))]
    .map((name) => ({ name, count: library.books.filter((book) => (book.category || 'Chưa phân loại') === name).length }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
  const maxCategoryCount = Math.max(1, ...categories.map((category) => category.count))
  const recentLoans = [...library.loans].sort((a, b) => Date.parse(b.borrowedAt) - Date.parse(a.borrowedAt)).slice(0, 5)
  const week = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now - (6 - index) * 24 * 60 * 60 * 1000)
    const start = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
    const end = start + 24 * 60 * 60 * 1000
    const borrowed = library.loans.filter((loan) => {
      const time = Date.parse(loan.borrowedAt)
      return time >= start && time < end
    }).length
    const returned = library.loans.filter((loan) => {
      const time = loan.returnedAt ? Date.parse(loan.returnedAt) : 0
      return time >= start && time < end
    }).length
    return { label: new Intl.DateTimeFormat('vi-VN', { weekday: 'short' }).format(date), borrowed, returned }
  })
  const maxActivity = Math.max(1, ...week.flatMap((day) => [day.borrowed, day.returned]))
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Chào buổi sáng' : hour < 18 ? 'Chào buổi chiều' : 'Chào buổi tối'

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-2xl border border-[#eeebfb] bg-gradient-to-r from-[#f7f5ff] via-[#f9f8ff] to-[#f4f2ff] px-6 py-7 sm:px-9 sm:py-8">
        <div className="relative z-10 max-w-xl">
          <div className="text-[9px] font-bold uppercase tracking-[0.18em] text-violet-500">✦ Hôm nay, ngày mới nhiều cảm hứng</div>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-800 sm:text-[28px]">{greeting}, <span className="text-violet-600">{user?.name || 'bạn'}</span> <span className="text-amber-400">✦</span></h1>
          <p className="mt-1 text-xs text-slate-500">Một ngày tuyệt vời để kết nối độc giả với những cuốn sách hay.</p>
          <Link to="/admin/orders" className="mt-5 inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-[11px] font-semibold text-white shadow-md shadow-violet-200 transition hover:bg-violet-700">
            Bắt đầu phiên làm việc <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="pointer-events-none absolute -right-2 bottom-0 hidden h-full w-[40%] items-end justify-center sm:flex" aria-hidden="true">
          <div className="relative mb-7 flex -rotate-[10deg] items-end gap-2">
            <div className="h-20 w-12 rounded-t-md bg-[#e89b92] shadow-md" />
            <div className="h-28 w-14 -rotate-2 rounded-t-md bg-[#7465bd] shadow-md" />
            <div className="h-24 w-14 rotate-[8deg] rounded-t-md bg-[#85ad9a] shadow-md" />
            <span className="absolute -right-12 top-2 text-4xl text-[#96a889]">✧</span>
          </div>
          <div className="absolute -bottom-12 right-5 h-44 w-56 rounded-t-full border border-violet-200/70" />
        </div>
      </section>

      <div className="flex flex-wrap items-end justify-between gap-3 px-1">
        <div>
          <p className="text-[9px] font-bold uppercase tracking-[0.17em] text-slate-400">Nhìn nhanh</p>
          <h2 className="mt-1 text-lg font-bold tracking-tight text-slate-800">Tổng quan thư viện</h2>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] text-slate-400"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />Dữ liệu cập nhật trực tiếp</div>
      </div>

      <section aria-label="Thống kê thư viện" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Đầu sách" value={library.books.length.toLocaleString('vi-VN')} hint={`${totalCopies} bản trong kho`} type="book" tone="violet" />
        <StatCard label="Độc giả" value={library.members.length.toLocaleString('vi-VN')} hint={`${library.members.filter((member) => member.status === 'active').length} thẻ đang hoạt động`} type="readers" tone="purple" />
        <StatCard label="Đang lưu hành" value={activeLoans.length.toLocaleString('vi-VN')} hint={`${availableCopies} bản sẵn sàng`} type="loans" tone="green" />
        <StatCard label="Cần chú ý" value={overdueLoans.length.toLocaleString('vi-VN')} hint={`${unpaidFineTotal.toLocaleString('vi-VN')} ₫ phí chưa thu`} type="overdue" tone="orange" />
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(280px,1fr)]">
        <article className="rounded-2xl border border-[#efedf5] bg-white p-5 shadow-[0_3px_14px_rgba(29,23,56,0.035)] sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-800">Lưu thông sách</h2>
              <p className="mt-1 text-[10px] text-slate-400">Tình hình mượn trả trong 7 ngày qua</p>
            </div>
            <span className="rounded-lg border border-[#efedf5] px-2.5 py-1.5 text-[10px] text-slate-500">7 ngày qua</span>
          </div>
          <div className="mt-5 flex items-center justify-end gap-3 text-[9px] text-slate-400">
            <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-violet-500" />Mượn sách</span>
            <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-violet-200" />Trả sách</span>
          </div>
          <div className="mt-3 grid grid-cols-7 gap-2">
            {week.map((day) => (
              <div key={day.label} className="flex flex-col items-center gap-2">
                <div className="flex h-32 w-full items-end justify-center gap-1 border-b border-slate-100 px-1">
                  <div title={`${day.borrowed} lượt mượn`} className="w-3 max-w-[35%] rounded-t bg-violet-500" style={{ height: `${Math.max(day.borrowed ? 8 : 0, (day.borrowed / maxActivity) * 100)}%` }} />
                  <div title={`${day.returned} lượt trả`} className="w-3 max-w-[35%] rounded-t bg-violet-200" style={{ height: `${Math.max(day.returned ? 8 : 0, (day.returned / maxActivity) * 100)}%` }} />
                </div>
                <span className="text-[9px] font-medium text-slate-400">{day.label}</span>
              </div>
            ))}
          </div>
        </article>

        <article className="rounded-2xl border border-[#efedf5] bg-white p-5 shadow-[0_3px_14px_rgba(29,23,56,0.035)] sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-800">Danh mục sách</h2>
              <p className="mt-1 text-[10px] text-slate-400">Phân bố theo thể loại</p>
            </div>
            <Link to="/admin/books" aria-label="Mở kho sách" className="rounded-lg border border-[#efedf5] px-2.5 py-1 text-slate-400 transition hover:text-violet-600">···</Link>
          </div>
          <div className="mt-6 space-y-4">
            {categories.map((category, index) => {
              const colors = ['bg-violet-500', 'bg-[#9988db]', 'bg-[#b8a8e8]', 'bg-[#decf8e]', 'bg-[#e7b6ac]']
              return (
                <div key={category.name}>
                  <div className="mb-1.5 flex items-center justify-between gap-3 text-[10px]">
                    <span className="truncate text-slate-500">{category.name}</span>
                    <span className="shrink-0 font-semibold text-slate-600">{category.count} đầu sách</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div className={`h-full rounded-full ${colors[index % colors.length]}`} style={{ width: `${(category.count / maxCategoryCount) * 100}%` }} />
                  </div>
                </div>
              )
            })}
            {categories.length === 0 && <p className="py-5 text-center text-xs text-slate-400">Chưa có đầu sách trong kho.</p>}
          </div>
          <div className="mt-5 border-t border-slate-100 pt-4">
            <Link to="/admin/books" className="text-[10px] font-semibold text-violet-600 hover:text-violet-700">Mở kho sách <span aria-hidden="true">→</span></Link>
          </div>
        </article>
      </section>

      <section className="overflow-hidden rounded-2xl border border-[#efedf5] bg-white shadow-[0_3px_14px_rgba(29,23,56,0.035)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f1eff6] px-5 py-4">
          <div>
            <h2 className="text-sm font-bold text-slate-800">Phiếu mượn gần đây</h2>
            <p className="mt-1 text-[10px] text-slate-400">Theo dõi các giao dịch lưu thông mới nhất</p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => exportLoanReport(library.loans)} className="rounded-lg border border-[#e9e6f0] px-3 py-2 text-[10px] font-semibold text-slate-600 transition hover:bg-slate-50">Xuất báo cáo</button>
            <Link to="/admin/orders" className="rounded-lg bg-violet-600 px-3 py-2 text-[10px] font-semibold text-white transition hover:bg-violet-700">Tạo phiếu mượn</Link>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-xs">
            <thead className="bg-[#fbfaff] text-[9px] font-bold uppercase tracking-wide text-slate-500">
              <tr><th className="px-5 py-3">Phiếu</th><th className="px-5 py-3">Độc giả</th><th className="px-5 py-3">Đầu sách</th><th className="px-5 py-3">Hạn trả</th><th className="px-5 py-3">Trạng thái</th></tr>
            </thead>
            <tbody className="divide-y divide-[#f3f1f7]">
              {recentLoans.map((loan) => {
                const overdue = isLoanOverdue(loan, now)
                return (
                  <tr key={loan.id} className="hover:bg-[#fcfbff]">
                    <td className="px-5 py-3 font-semibold text-slate-700">{loan.id}</td>
                    <td className="px-5 py-3 text-slate-600">{loan.memberName}</td>
                    <td className="max-w-56 truncate px-5 py-3 text-slate-600">{loan.bookTitle}</td>
                    <td className="px-5 py-3 text-slate-500">{formatShortDate(loan.dueAt)}</td>
                    <td className="px-5 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-[9px] font-semibold ${loan.status === 'returned' ? 'bg-slate-100 text-slate-600' : overdue ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'}`}>
                        {loan.status === 'returned' ? 'Đã trả' : overdue ? 'Quá hạn' : 'Đang mượn'}
                      </span>
                    </td>
                  </tr>
                )
              })}
              {recentLoans.length === 0 && <tr><td className="px-5 py-8 text-center text-slate-400" colSpan={5}>Chưa có phiếu mượn nào.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
