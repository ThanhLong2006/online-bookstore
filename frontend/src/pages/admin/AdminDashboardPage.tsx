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
  tone: 'sage' | 'green' | 'orange' | 'sky'
}) {
  const styles = {
    sage: { icon: 'bg-[#edf3ed] text-[#405940]', border: 'border-t-[#5F7F60]' },
    green: { icon: 'bg-emerald-50 text-emerald-600', border: 'border-t-emerald-500' },
    orange: { icon: 'bg-amber-50 text-amber-700', border: 'border-t-amber-500' },
    sky: { icon: 'bg-sky-50 text-sky-600', border: 'border-t-sky-500' },
  }
  return (
    <article className={`rounded-2xl border border-slate-200 border-t-[3px] ${styles[tone].border} bg-white p-4 shadow-sm transition hover:shadow-md sm:p-5`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xs font-semibold text-slate-500">{label}</h2>
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${styles[tone].icon}`}>
          <StatIcon type={type} />
        </span>
      </div>
      <div className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[28px]">{value}</div>
      <p className="mt-2 text-[11px] text-slate-400">{hint}</p>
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
  const readyRate = totalCopies ? Math.round((availableCopies / totalCopies) * 100) : 0

  const dueSoon = activeLoans
    .filter((loan) => {
      const remaining = Date.parse(loan.dueAt) - now
      return remaining >= 0 && remaining <= 7 * 24 * 60 * 60 * 1000
    })
    .sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt))
    .slice(0, 5)

  const monthlyLoans = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now)
    date.setMonth(date.getMonth() - (5 - index), 1)
    const month = date.getMonth()
    const year = date.getFullYear()
    const count = library.loans.filter((loan) => {
      const borrowed = new Date(loan.borrowedAt)
      return borrowed.getMonth() === month && borrowed.getFullYear() === year
    }).length
    return {
      label: new Intl.DateTimeFormat('vi-VN', { month: 'short' }).format(date),
      count,
    }
  })
  const maxMonthlyLoans = Math.max(1, ...monthlyLoans.map((item) => item.count))

  const allCategories = [...new Set(library.books.map((book) => book.category || 'Chưa phân loại'))]
    .map((name) => ({ name, count: library.books.filter((book) => (book.category || 'Chưa phân loại') === name).length }))
    .sort((a, b) => b.count - a.count)
  const categories = allCategories.length > 5
    ? [
        ...allCategories.slice(0, 4),
        {
          name: 'Thể loại khác',
          count: allCategories.slice(4).reduce((sum, item) => sum + item.count, 0),
        },
      ]
    : allCategories
  const maxCategoryCount = Math.max(1, ...categories.map((category) => category.count))

  const recentLoans = [...library.loans].sort((a, b) => Date.parse(b.borrowedAt) - Date.parse(a.borrowedAt)).slice(0, 5)
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Chào buổi sáng' : hour < 18 ? 'Chào buổi chiều' : 'Chào buổi tối'

  return (
    <div className="space-y-6">
      {/* Hero điều hành thư viện */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#3d5a45] via-[#4a6b52] to-[#2e4635] p-6 text-white shadow-sm sm:p-7">
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-5">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-100">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
              Bảng điều hành Thư viện Tri Thức
            </span>
            <h1 className="font-serif text-2xl font-bold tracking-tight sm:text-3xl">
              {greeting}, {user?.name || 'Quản trị viên'}
            </h1>
            <p className="max-w-xl text-xs leading-relaxed text-white/80 sm:text-sm">
              Theo dõi tình trạng kho sách ({readyRate}% sẵn sàng), lưu thông mượn – trả và xử lý các phiếu quá hạn trên toàn hệ thống.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/admin/books"
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
            >
              + Thêm đầu sách
            </Link>
            <Link
              to="/admin/orders"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#294331] shadow-sm transition hover:bg-emerald-50"
            >
              + Tạo phiếu mượn <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-end justify-between gap-3 px-1">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-slate-400">Chỉ số vận hành</p>
          <h2 className="mt-0.5 text-lg font-bold tracking-tight text-slate-800">Tổng quan thư viện</h2>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-700">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Dữ liệu lưu thông cập nhật trực tiếp
        </div>
      </div>

      <section aria-label="Thống kê thư viện" className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Tổng đầu sách" value={library.books.length.toLocaleString('vi-VN')} hint={`${totalCopies} bản vật lý trong hệ thống`} type="book" tone="sage" />
        <StatCard label="Sách sẵn sàng cho mượn" value={availableCopies.toLocaleString('vi-VN')} hint={`${readyRate}% trên tổng ${totalCopies} bản`} type="book" tone="green" />
        <StatCard label="Tổng độc giả" value={library.members.length.toLocaleString('vi-VN')} hint={`${library.members.filter((member) => member.status === 'active').length} thẻ đang hoạt động`} type="readers" tone="sky" />
        <StatCard label="Đang được mượn" value={activeLoans.length.toLocaleString('vi-VN')} hint={`${dueSoon.length} phiếu đến hạn trong 7 ngày`} type="loans" tone="green" />
        <StatCard label="Phiếu quá hạn" value={overdueLoans.length.toLocaleString('vi-VN')} hint="Cần nhắc hạn hoặc thu hồi sách" type="overdue" tone="orange" />
        <StatCard label="Phí chưa thanh toán" value={`${unpaidFineTotal.toLocaleString('vi-VN')} ₫`} hint="Phí trễ hạn cần thu" type="overdue" tone="orange" />
        <StatCard label="Lượt mượn tháng này" value={library.loans.filter((loan) => new Date(loan.borrowedAt).getMonth() === new Date().getMonth()).length.toLocaleString('vi-VN')} hint="Tính trong tháng hiện tại" type="loans" tone="sage" />
        <StatCard label="Tổng lượt giao dịch" value={library.loans.length.toLocaleString('vi-VN')} hint={`${library.loans.filter((l) => l.status === 'returned').length} lượt đã hoàn trả`} type="loans" tone="sky" />
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(280px,1fr)]">
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-800">Lưu thông sách</h2>
              <p className="mt-1 text-[11px] text-slate-400">Biểu đồ lượt mượn trong 6 tháng gần nhất</p>
            </div>
            <span className="rounded-lg border border-slate-200 bg-[#f8faf7] px-2.5 py-1 text-[10px] font-semibold text-slate-600">6 tháng qua</span>
          </div>
          <div className="mt-5 grid grid-cols-6 gap-2.5">
            {monthlyLoans.map((month) => (
              <div key={month.label} className="flex flex-col items-center gap-2">
                <span className="text-[11px] font-bold text-slate-600">{month.count}</span>
                <div className="flex h-32 w-full items-end justify-center border-b border-slate-100 px-2">
                  <div
                    title={`${month.count} lượt mượn`}
                    className="w-full max-w-11 rounded-t-lg bg-gradient-to-t from-[#4f6d51] to-[#749776] transition-all"
                    style={{ height: `${Math.max(month.count ? 12 : 4, (month.count / maxMonthlyLoans) * 100)}%` }}
                  />
                </div>
                <span className="text-[10px] font-medium text-slate-500">{month.label}</span>
              </div>
            ))}
          </div>
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-800">Danh mục sách</h2>
              <p className="mt-1 text-[11px] text-slate-400">Phân bố theo thể loại ({library.books.length} đầu sách)</p>
            </div>
            <Link to="/admin/books" aria-label="Mở kho sách" className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-500 transition hover:bg-sage-50 hover:text-sage-700">Kho sách</Link>
          </div>
          <div className="mt-6 space-y-4">
            {categories.map((category, index) => {
              const colors = ['bg-[#405940]', 'bg-[#5F7F60]', 'bg-[#739574]', 'bg-[#93b094]', 'bg-[#c5d3c5]']
              return (
                <div key={category.name}>
                  <div className="mb-1.5 flex items-center justify-between gap-3 text-[11px]">
                    <span className="truncate font-medium text-slate-600">{category.name}</span>
                    <span className="shrink-0 font-bold text-slate-700">{category.count} đầu sách</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className={`h-full rounded-full ${colors[index % colors.length]}`} style={{ width: `${(category.count / maxCategoryCount) * 100}%` }} />
                  </div>
                </div>
              )
            })}
            {categories.length === 0 && <p className="py-5 text-center text-xs text-slate-400">Chưa có đầu sách trong kho.</p>}
          </div>
        </article>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-sm font-bold text-slate-800">Phiếu mượn gần đây</h2>
            <p className="mt-1 text-[11px] text-slate-400">Theo dõi các giao dịch lưu thông mới nhất</p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => exportLoanReport(library.loans)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50">
              Xuất báo cáo CSV
            </button>
            <Link to="/admin/orders" className="rounded-lg bg-sage-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-sage-700">
              Quản lý mượn &amp; trả
            </Link>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-xs">
            <thead className="bg-[#f8faf7] text-[10px] font-bold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Mã phiếu</th>
                <th className="px-5 py-3">Độc giả</th>
                <th className="px-5 py-3">Đầu sách</th>
                <th className="px-5 py-3">Hạn trả</th>
                <th className="px-5 py-3">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentLoans.map((loan) => {
                const overdue = isLoanOverdue(loan, now)
                return (
                  <tr key={loan.id} className="hover:bg-[#fafcfa]">
                    <td className="px-5 py-3 font-semibold text-slate-700 whitespace-nowrap">{loan.id}</td>
                    <td className="px-5 py-3 text-slate-700">{loan.memberName}</td>
                    <td className="max-w-56 truncate px-5 py-3 text-slate-600">{loan.bookTitle}</td>
                    <td className="px-5 py-3 text-slate-500 whitespace-nowrap">{formatShortDate(loan.dueAt)}</td>
                    <td className="px-5 py-3 whitespace-nowrap">
                      <span className={`inline-block rounded-full px-2.5 py-1 text-[10px] font-semibold ${loan.status === 'returned' ? 'bg-slate-100 text-slate-600' : overdue ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-700'}`}>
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
