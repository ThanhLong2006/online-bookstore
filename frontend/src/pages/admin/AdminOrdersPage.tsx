import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import toast from 'react-hot-toast'
import { useLibraryState } from '../../hooks/useLibraryState'
import {
  createLibraryId,
  DAILY_LATE_FEE,
  getLoanFine,
  isLoanOverdue,
  type LibraryLoan,
  type LibraryMember,
} from '../../services/libraryStorage'

type LoanFilter = 'all' | 'borrowed' | 'overdue' | 'returned'

export function AdminOrdersPage({ overdueOnly = false }: { overdueOnly?: boolean }) {
  const { library, commitLibrary } = useLibraryState()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<LoanFilter>(overdueOnly ? 'overdue' : 'all')
  const [showNewLoan, setShowNewLoan] = useState(false)
  const [viewingLoan, setViewingLoan] = useState<LibraryLoan | null>(null)
  const now = Date.now()
  const activeLoans = library.loans.filter((loan) => loan.status === 'borrowed')
  const overdueLoans = activeLoans.filter((loan) => isLoanOverdue(loan, now))
  const unpaidFineLoans = library.loans.filter((loan) => !loan.finePaid && getLoanFine(loan, now) > 0)
  const unpaidFineTotal = unpaidFineLoans.reduce((sum, loan) => sum + getLoanFine(loan, now), 0)

  const filteredLoans = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase()
    return [...library.loans]
      .filter((loan) => {
        const overdue = isLoanOverdue(loan, now)
        const matchesQuery = !needle || `${loan.id} ${loan.memberName} ${loan.memberEmail} ${loan.bookTitle}`.toLocaleLowerCase().includes(needle)
        const matchesFilter = overdueOnly
          ? overdue || (!loan.finePaid && getLoanFine(loan, now) > 0)
          : filter === 'all'
            || (filter === 'borrowed' && loan.status === 'borrowed' && !overdue)
            || (filter === 'overdue' && overdue)
            || (filter === 'returned' && loan.status === 'returned')
        return matchesQuery && matchesFilter
      })
      .sort((a, b) => Date.parse(b.borrowedAt) - Date.parse(a.borrowedAt))
  }, [filter, library.loans, now, overdueOnly, query])

  function createLoan(memberId: string, bookId: string, dueDate: string) {
    const member = library.members.find((item) => item.id === memberId && item.status === 'active')
    const book = library.books.find((item) => item.id === bookId && item.availableCopies > 0)
    if (!member || !book) {
      toast.error('Độc giả không hoạt động hoặc sách đã hết bản sẵn sàng.')
      return
    }

    const dueAt = new Date(`${dueDate}T23:59:59`)
    if (Number.isNaN(dueAt.getTime()) || dueAt.getTime() < Date.now()) {
      toast.error('Hạn trả phải là hôm nay hoặc một ngày trong tương lai.')
      return
    }

    const loan: LibraryLoan = {
      id: createLibraryId('PM'),
      bookId: book.id,
      bookTitle: book.title,
      memberId: member.id,
      memberName: member.name,
      memberEmail: member.email,
      borrowedAt: new Date().toISOString(),
      dueAt: dueAt.toISOString(),
      status: 'borrowed',
      finePaid: false,
    }
    const books = library.books.map((item) =>
      item.id === book.id ? { ...item, availableCopies: item.availableCopies - 1 } : item,
    )
    if (commitLibrary({ ...library, books, loans: [loan, ...library.loans] })) {
      setShowNewLoan(false)
      toast.success(`Đã lập phiếu mượn ${loan.id}.`)
    }
  }

  function returnLoan(loan: LibraryLoan) {
    if (loan.status !== 'borrowed') return
    const returnedAt = new Date().toISOString()
    const fine = getLoanFine(loan)
    const books = library.books.map((book) =>
      book.id === loan.bookId
        ? { ...book, availableCopies: Math.min(book.totalCopies, book.availableCopies + 1) }
        : book,
    )
    const loans = library.loans.map((item) =>
      item.id === loan.id
        ? { ...item, status: 'returned' as const, returnedAt, finePaid: fine === 0 }
        : item,
    )
    if (commitLibrary({ ...library, books, loans })) {
      toast.success(fine > 0 ? `Đã nhận sách trả. Phí quá hạn cần thu: ${fine.toLocaleString('vi-VN')} ₫.` : 'Đã ghi nhận trả sách.')
    }
  }

  function collectFine(loan: LibraryLoan) {
    const loans = library.loans.map((item) => item.id === loan.id ? { ...item, finePaid: true } : item)
    if (commitLibrary({ ...library, loans })) toast.success('Đã ghi nhận thu phí quá hạn.')
  }

  function renewLoan(loan: LibraryLoan) {
    if (loan.status !== 'borrowed') return
    const currentDue = Date.parse(loan.dueAt)
    const base = Math.max(currentDue, Date.now())
    const nextDue = new Date(base + 7 * 24 * 60 * 60 * 1000).toISOString()
    const loans = library.loans.map((item) =>
      item.id === loan.id
        ? { ...item, dueAt: nextDue, renewCount: (item.renewCount ?? 0) + 1 }
        : item,
    )
    if (commitLibrary({ ...library, loans })) {
      toast.success(`Đã gia hạn phiếu ${loan.id} thêm 7 ngày.`)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-[9px] font-bold uppercase tracking-[0.17em] text-sage-500">Không gian thư viện</div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-800">{overdueOnly ? 'Quá hạn & phạt' : 'Mượn & trả'}</h1>
          <p className="mt-1 text-xs text-slate-500">{overdueOnly ? 'Theo dõi phiếu quá hạn và ghi nhận phí trễ hạn.' : 'Lập phiếu mượn, gia hạn, theo dõi hạn trả và cập nhật sách được hoàn.'}</p>
        </div>
        {!overdueOnly && (
          <button type="button" onClick={() => setShowNewLoan(true)} className="rounded-lg bg-sage-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-sage-700">+ Tạo phiếu mượn</button>
        )}
      </div>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <LoanStat label="Tổng phiếu" value={library.loans.length.toLocaleString('vi-VN')} />
        <LoanStat label="Đang lưu hành" value={activeLoans.length.toLocaleString('vi-VN')} />
        <LoanStat label="Đã quá hạn" value={overdueLoans.length.toLocaleString('vi-VN')} tone="rose" />
        <LoanStat label="Phí chưa thu" value={`${unpaidFineTotal.toLocaleString('vi-VN')} ₫`} tone="amber" />
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_3px_14px_rgba(15,23,42,0.035)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
          <div>
            <h2 className="text-sm font-bold text-slate-800">{overdueOnly ? 'Danh sách cần xử lý' : 'Sổ mượn trả'}</h2>
            <p className="mt-1 text-[10px] text-slate-400">{filteredLoans.length} phiếu</p>
          </div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <label className="flex min-w-48 flex-1 items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 focus-within:border-sage-400 sm:flex-none">
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></svg>
              <input value={query} onChange={(event) => setQuery(event.target.value)} className="w-full bg-transparent text-xs text-slate-700 outline-none placeholder:text-slate-400" placeholder="Tìm mã phiếu, độc giả, sách..." />
            </label>
            {!overdueOnly && (
              <select aria-label="Lọc phiếu mượn" value={filter} onChange={(event) => setFilter(event.target.value as LoanFilter)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 outline-none focus:border-sage-400">
                <option value="all">Tất cả phiếu</option>
                <option value="borrowed">Đang mượn</option>
                <option value="overdue">Quá hạn</option>
                <option value="returned">Đã trả</option>
              </select>
            )}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-xs">
            <thead className="bg-[#f8faf7] text-[9px] font-bold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-3 py-3 sm:px-4 whitespace-nowrap">Mã phiếu</th>
                <th className="px-3 py-3 whitespace-nowrap">Độc giả</th>
                <th className="px-3 py-3 whitespace-nowrap">Đầu sách</th>
                <th className="px-3 py-3 whitespace-nowrap">Ngày mượn / Hạn trả</th>
                <th className="px-3 py-3 whitespace-nowrap">Trạng thái</th>
                <th className="px-3 py-3 text-right whitespace-nowrap">Phí trễ</th>
                <th className="px-3 py-3 sm:px-4 text-right whitespace-nowrap">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLoans.map((loan) => {
                const overdue = isLoanOverdue(loan, now)
                const fine = getLoanFine(loan, now)
                return (
                  <tr key={loan.id} className="transition hover:bg-[#fafcfa]">
                    <td className="px-3 py-3 font-semibold text-slate-700 sm:px-4 whitespace-nowrap">{loan.id}</td>
                    <td className="px-3 py-3">
                      <div className="min-w-[110px] font-semibold text-slate-700">{loan.memberName}</div>
                      <div className="mt-0.5 text-[10px] text-slate-400">{loan.memberEmail}</div>
                    </td>
                    <td className="max-w-44 px-3 py-3 text-slate-600"><div className="truncate">{loan.bookTitle}</div></td>
                    <td className="px-3 py-3 text-[10px] text-slate-500 whitespace-nowrap">
                      <div>{formatDate(loan.borrowedAt)}</div>
                      <div className={overdue ? 'mt-0.5 font-semibold text-rose-600' : 'mt-0.5'}>Hạn {formatDate(loan.dueAt)}</div>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-semibold ${loan.status === 'returned' ? 'bg-slate-100 text-slate-600' : overdue ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-700'}`}>
                        {loan.status === 'returned' ? 'Đã trả' : overdue ? 'Quá hạn' : 'Đang mượn'}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right font-semibold text-slate-600 whitespace-nowrap">{fine > 0 ? `${fine.toLocaleString('vi-VN')} ₫` : '—'}</td>
                    <td className="px-3 py-3 sm:px-4 whitespace-nowrap">
                      <div className="flex justify-end gap-1.5">
                        <button type="button" onClick={() => setViewingLoan(loan)} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-50 whitespace-nowrap">Chi tiết</button>
                        {loan.status === 'borrowed' && !overdue && (
                          <button type="button" onClick={() => renewLoan(loan)} className="rounded-lg border border-sage-200 px-2.5 py-1.5 text-[10px] font-semibold text-sage-700 hover:bg-sage-50 whitespace-nowrap">Gia hạn</button>
                        )}
                        {loan.status === 'borrowed' && <button type="button" onClick={() => returnLoan(loan)} className="rounded-lg bg-sage-50 px-2.5 py-1.5 text-[10px] font-semibold text-sage-700 hover:bg-sage-100 whitespace-nowrap">Ghi nhận trả</button>}
                        {loan.status === 'returned' && fine > 0 && !loan.finePaid && <button type="button" onClick={() => collectFine(loan)} className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-[10px] font-semibold text-amber-700 hover:bg-amber-100 whitespace-nowrap">Thu phí</button>}
                        {loan.status === 'returned' && fine > 0 && loan.finePaid && <span className="self-center text-[10px] font-semibold text-emerald-600 whitespace-nowrap">Đã thu</span>}
                      </div>
                    </td>
                  </tr>
                )
              })}
              {filteredLoans.length === 0 && <tr><td className="px-5 py-10 text-center text-xs text-slate-400" colSpan={7}>{overdueOnly ? 'Không có phiếu quá hạn hoặc phí chưa thu.' : 'Chưa có phiếu phù hợp.'}</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="border-t border-slate-100 px-5 py-3 text-[10px] text-slate-400">Phí trễ hạn: {DAILY_LATE_FEE.toLocaleString('vi-VN')} ₫ / ngày · Tính đến khi ghi nhận trả sách.</div>
      </section>

      {showNewLoan && <NewLoanModal books={library.books} members={library.members.filter((member) => member.status === 'active')} onClose={() => setShowNewLoan(false)} onSubmit={createLoan} />}
      {viewingLoan && <LoanDetails loan={viewingLoan} fine={getLoanFine(viewingLoan, now)} onClose={() => setViewingLoan(null)} />}
    </div>
  )
}

function LoanStat({ label, value, tone = 'sage' }: { label: string; value: string; tone?: 'sage' | 'rose' | 'amber' }) {
  const styles = {
    sage: { badge: 'text-sage-800 bg-sage-50', border: 'border-l-[#5F7F60]' },
    rose: { badge: 'text-rose-700 bg-rose-50', border: 'border-l-rose-500' },
    amber: { badge: 'text-amber-700 bg-amber-50', border: 'border-l-amber-500' },
  }
  return (
    <div className={`rounded-xl border border-slate-200 border-l-4 ${styles[tone].border} bg-white p-4 shadow-sm`}>
      <div className="text-[11px] font-medium text-slate-500">{label}</div>
      <div className={`mt-1.5 inline-flex rounded-lg px-2 py-0.5 text-xl font-bold ${styles[tone].badge}`}>{value}</div>
    </div>
  )
}

function NewLoanModal({ books, members, onClose, onSubmit }: {
  books: { id: string; title: string; author: string; availableCopies: number }[]
  members: LibraryMember[]
  onClose: () => void
  onSubmit: (memberId: string, bookId: string, dueDate: string) => void
}) {
  const [memberId, setMemberId] = useState(members[0]?.id ?? '')
  const availableBooks = books.filter((book) => book.availableCopies > 0)
  const [bookId, setBookId] = useState(availableBooks[0]?.id ?? '')
  const [dueDate, setDueDate] = useState(() => new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10))
  const selectClass = 'mt-1 w-full rounded-lg border border-[#e6e3ec] bg-white px-3 py-2.5 text-xs text-slate-700 outline-none focus:border-sage-400'

  function submit(event: FormEvent) {
    event.preventDefault()
    onSubmit(memberId, bookId, dueDate)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 p-4 backdrop-blur-sm" onClick={onClose}>
      <section role="dialog" aria-modal="true" aria-labelledby="new-loan-title" className="w-full max-w-lg rounded-2xl border border-[#efedf5] bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
        <div className="border-b border-[#f1eff6] px-5 py-4"><h2 id="new-loan-title" className="text-sm font-bold text-slate-800">Tạo phiếu mượn</h2><p className="mt-1 text-[10px] text-slate-400">Mỗi phiếu mượn ghi nhận một bản sách.</p></div>
        <form onSubmit={submit} className="space-y-3 p-5">
          {members.length === 0
            ? <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">Chưa có thẻ độc giả hoạt động. Hãy tạo hoặc mở lại thẻ trước.</p>
            : <label className="block text-[10px] font-semibold text-slate-600">Độc giả
                <select value={memberId} onChange={(event) => setMemberId(event.target.value)} className={selectClass} required>
                  {members.map((member) => <option key={member.id} value={member.id}>{member.name} · {member.email}</option>)}
                </select>
              </label>}
          {availableBooks.length === 0
            ? <p className="rounded-lg bg-rose-50 p-3 text-xs text-rose-700">Hiện không có bản sách nào sẵn sàng cho mượn.</p>
            : <label className="block text-[10px] font-semibold text-slate-600">Đầu sách
                <select value={bookId} onChange={(event) => setBookId(event.target.value)} className={selectClass} required>
                  {availableBooks.map((book) => <option key={book.id} value={book.id}>{book.title} · còn {book.availableCopies} bản</option>)}
                </select>
              </label>}
          <label className="block text-[10px] font-semibold text-slate-600">Hạn trả
            <input type="date" min={new Date().toISOString().slice(0, 10)} value={dueDate} onChange={(event) => setDueDate(event.target.value)} className={selectClass} required />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="rounded-lg border border-[#e9e6f0] px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">Huỷ</button>
            <button type="submit" disabled={!members.length || !availableBooks.length || !bookId} className="rounded-lg bg-sage-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sage-700 disabled:cursor-not-allowed disabled:opacity-50">Tạo phiếu mượn</button>
          </div>
        </form>
      </section>
    </div>
  )
}

function LoanDetails({ loan, fine, onClose }: { loan: LibraryLoan; fine: number; onClose: () => void }) {
  const overdue = isLoanOverdue(loan)
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 p-4 backdrop-blur-sm" onClick={onClose}>
      <section role="dialog" aria-modal="true" aria-labelledby="loan-details-title" className="w-full max-w-lg rounded-2xl border border-[#efedf5] bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between border-b border-[#f1eff6] px-5 py-4">
          <div><h2 id="loan-details-title" className="text-sm font-bold text-slate-800">Chi tiết phiếu mượn</h2><p className="mt-1 text-[10px] text-slate-400">{loan.id}</p></div>
          <button type="button" onClick={onClose} aria-label="Đóng" className="rounded-lg px-2 py-1 text-slate-400 hover:bg-slate-50">✕</button>
        </div>
        <div className="grid gap-3 p-5 sm:grid-cols-2">
          <DetailItem label="Đầu sách" value={loan.bookTitle} />
          <DetailItem label="Độc giả" value={loan.memberName} />
          <DetailItem label="Email" value={loan.memberEmail} />
          <DetailItem label="Ngày mượn" value={formatDate(loan.borrowedAt)} />
          <DetailItem label="Hạn trả" value={formatDate(loan.dueAt)} />
          <DetailItem label="Ngày hoàn trả" value={loan.returnedAt ? formatDate(loan.returnedAt) : 'Chưa trả'} />
          <DetailItem label="Trạng thái" value={loan.status === 'returned' ? 'Đã trả' : overdue ? 'Quá hạn' : 'Đang mượn'} />
          <DetailItem label="Phí trễ hạn" value={fine ? `${fine.toLocaleString('vi-VN')} ₫${loan.finePaid ? ' · Đã thu' : ' · Chưa thu'}` : 'Không có'} />
          <div className="flex justify-end pt-2 sm:col-span-2"><button type="button" onClick={onClose} className="rounded-lg border border-[#e9e6f0] px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">Đóng</button></div>
        </div>
      </section>
    </div>
  )
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-850"><div className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">{label}</div><div className="mt-1 text-xs font-semibold text-slate-700 dark:text-slate-200">{value}</div></div>
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium' }).format(new Date(value))
}
