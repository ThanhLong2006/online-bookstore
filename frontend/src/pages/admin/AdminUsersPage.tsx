import { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { useLibraryState } from '../../hooks/useLibraryState'
import { isLoanOverdue, type LibraryMember } from '../../services/libraryStorage'

export function AdminUsersPage() {
  const { library, commitLibrary } = useLibraryState()
  const [query, setQuery] = useState('')
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'blocked'>('all')
  const [viewingMember, setViewingMember] = useState<LibraryMember | null>(null)

  const filteredMembers = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase()
    return library.members.filter((member) => {
      const matchesQuery = !needle || `${member.name} ${member.email} ${member.phone}`.toLocaleLowerCase().includes(needle)
      return matchesQuery && (filterStatus === 'all' || member.status === filterStatus)
    })
  }, [filterStatus, library.members, query])

  const activeCount = library.members.filter((member) => member.status === 'active').length
  const blockedCount = library.members.length - activeCount
  const registeredCount = library.members.filter((member) => member.source === 'registered').length

  function toggleMemberStatus(member: LibraryMember) {
    const nextStatus = member.status === 'active' ? 'blocked' : 'active'
    const members: LibraryMember[] = library.members.map((item): LibraryMember =>
      item.id === member.id ? { ...item, status: nextStatus } : item,
    )
    if (commitLibrary({ ...library, members })) {
      toast.success(nextStatus === 'blocked' ? 'Đã tạm khoá thẻ độc giả.' : 'Đã mở lại thẻ độc giả.')
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-[0.17em] text-[#5F7F60]">Quản lý bạn đọc</div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Độc giả đã đăng ký</h1>
          <p className="mt-1 text-xs text-slate-500">
            Danh sách đồng bộ tự động từ người dùng thật đăng ký &amp; đăng nhập trên hệ thống. Quản trị viên theo dõi lịch sử mượn và trạng thái thẻ tại đây.
          </p>
        </div>
      </div>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MemberStat label="Tổng độc giả" value={library.members.length} accent="border-l-[#5F7F60]" />
        <MemberStat label="Từ tài khoản đăng ký" value={registeredCount} accent="border-l-sky-500" />
        <MemberStat label="Thẻ hoạt động" value={activeCount} accent="border-l-emerald-500" />
        <MemberStat label="Thẻ tạm khoá" value={blockedCount} accent="border-l-rose-500" />
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
          <div>
            <h2 className="text-sm font-bold text-slate-800">Danh sách độc giả</h2>
            <p className="mt-1 text-[11px] text-slate-400">{filteredMembers.length} độc giả hiển thị</p>
          </div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <label className="flex min-w-48 flex-1 items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 focus-within:border-sage-400 sm:flex-none">
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></svg>
              <input value={query} onChange={(event) => setQuery(event.target.value)} className="w-full bg-transparent text-xs text-slate-700 outline-none placeholder:text-slate-400" placeholder="Tìm tên, email, số điện thoại..." />
            </label>
            <select aria-label="Lọc trạng thái thẻ" value={filterStatus} onChange={(event) => setFilterStatus(event.target.value as typeof filterStatus)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 outline-none focus:border-sage-400">
              <option value="all">Tất cả thẻ</option>
              <option value="active">Đang hoạt động</option>
              <option value="blocked">Tạm khoá</option>
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-xs">
            <thead className="bg-[#f8faf7] text-[10px] font-bold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3 sm:px-5 whitespace-nowrap">Độc giả</th>
                <th className="px-3 py-3 whitespace-nowrap">Nguồn tài khoản</th>
                <th className="px-3 py-3 whitespace-nowrap">Ngày ghi nhận</th>
                <th className="px-3 py-3 whitespace-nowrap">Đang mượn</th>
                <th className="px-3 py-3 whitespace-nowrap">Trạng thái thẻ</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredMembers.map((member) => {
                const memberLoans = library.loans.filter((loan) => loan.memberId === member.id)
                const activeLoans = memberLoans.filter((loan) => loan.status === 'borrowed').length
                const overdueLoans = memberLoans.filter((loan) => isLoanOverdue(loan)).length
                return (
                  <tr key={member.id} className="transition hover:bg-[#fafcfa]">
                    <td className="px-4 py-3 sm:px-5">
                      <div className="flex min-w-[190px] items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#e6efe5] text-[11px] font-bold text-[#3d624a]">
                          {member.name.slice(0, 1).toLocaleUpperCase()}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate font-semibold text-slate-800">{member.name}</span>
                          <span className="mt-0.5 block truncate text-[10px] text-slate-400">{member.email}</span>
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${member.source === 'registered' ? 'bg-sky-50 text-sky-700' : 'bg-slate-100 text-slate-600'}`}>
                        {member.source === 'registered' ? 'Đã đăng ký' : 'Hồ sơ lưu thông'}
                      </span>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-slate-500">
                      {new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(member.joinedAt))}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span className="font-semibold text-slate-700">{activeLoans}</span>
                      {overdueLoans > 0 && (
                        <span className="ml-1.5 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-600">
                          {overdueLoans} quá hạn
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-semibold ${member.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                        {member.status === 'active' ? 'Hoạt động' : 'Tạm khoá'}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex justify-end gap-1.5">
                        <button type="button" onClick={() => setViewingMember(member)} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-50">
                          Chi tiết
                        </button>
                        <button type="button" onClick={() => toggleMemberStatus(member)} className={`rounded-lg px-2.5 py-1.5 text-[10px] font-semibold ${member.status === 'active' ? 'bg-rose-50 text-rose-600 hover:bg-rose-100' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}>
                          {member.status === 'active' ? 'Khoá thẻ' : 'Mở thẻ'}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
              {filteredMembers.length === 0 && (
                <tr>
                  <td className="px-5 py-10 text-center text-xs text-slate-400" colSpan={6}>
                    Không tìm thấy độc giả phù hợp.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {viewingMember && (
        <MemberDetails
          member={viewingMember}
          loans={library.loans.filter((loan) => loan.memberId === viewingMember.id)}
          onClose={() => setViewingMember(null)}
        />
      )}
    </div>
  )
}

function MemberStat({ label, value, accent }: { label: string; value: number; accent: string }) {
  return (
    <div className={`rounded-xl border border-slate-200 border-l-4 ${accent} bg-white p-4 shadow-sm`}>
      <div className="text-[11px] font-medium text-slate-500">{label}</div>
      <div className="mt-1 text-2xl font-bold text-slate-800">{value.toLocaleString('vi-VN')}</div>
    </div>
  )
}

function MemberDetails({ member, loans, onClose }: {
  member: LibraryMember
  loans: { id: string; bookTitle: string; dueAt: string; status: 'borrowed' | 'returned' }[]
  onClose: () => void
}) {
  const activeLoans = loans.filter((loan) => loan.status === 'borrowed')

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 p-4 backdrop-blur-sm" onClick={onClose}>
      <section role="dialog" aria-modal="true" aria-labelledby="member-details-title" className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 id="member-details-title" className="text-sm font-bold text-slate-800">Hồ sơ độc giả</h2>
            <p className="mt-1 text-[11px] text-slate-400">{member.name} · {member.email}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Đóng" className="rounded-lg px-2 py-1 text-slate-400 hover:bg-slate-50">✕</button>
        </div>
        <div className="space-y-4 p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <Info label="Số điện thoại" value={member.phone || 'Chưa cập nhật'} />
            <Info label="Ngày ghi nhận" value={new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium' }).format(new Date(member.joinedAt))} />
            <Info label="Trạng thái thẻ" value={member.status === 'active' ? 'Đang hoạt động' : 'Tạm khoá'} />
            <Info label="Phiếu đang mượn" value={String(activeLoans.length)} />
          </div>
          <div>
            <h3 className="mb-2 text-[10px] font-bold uppercase tracking-wide text-slate-500">Lịch sử mượn trả</h3>
            <div className="max-h-48 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
              {loans.length
                ? loans.map((loan) => (
                    <div key={loan.id} className="flex items-center justify-between gap-3 px-3 py-2 text-[11px]">
                      <span className="min-w-0 truncate font-medium text-slate-700">{loan.bookTitle}</span>
                      <span className="shrink-0 text-slate-400">
                        {loan.status === 'returned' ? 'Đã trả' : `Hạn ${new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' }).format(new Date(loan.dueAt))}`}
                      </span>
                    </div>
                  ))
                : <p className="px-3 py-5 text-center text-xs text-slate-400">Chưa có phiếu mượn.</p>}
            </div>
          </div>
          <div className="flex justify-end">
            <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">Đóng</button>
          </div>
        </div>
      </section>
    </div>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-slate-50 p-3">
      <div className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">{label}</div>
      <div className="mt-1 text-xs font-semibold text-slate-700">{value}</div>
    </div>
  )
}
