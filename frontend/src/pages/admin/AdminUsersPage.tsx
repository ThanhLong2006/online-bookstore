import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import toast from 'react-hot-toast'
import { useLibraryState } from '../../hooks/useLibraryState'
import { createLibraryId, type LibraryMember } from '../../services/libraryStorage'

type MemberDraft = Pick<LibraryMember, 'name' | 'email' | 'phone'>

export function AdminUsersPage() {
  const { library, commitLibrary } = useLibraryState()
  const [query, setQuery] = useState('')
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'blocked'>('all')
  const [editingMember, setEditingMember] = useState<LibraryMember | null>(null)
  const [viewingMember, setViewingMember] = useState<LibraryMember | null>(null)
  const [showEditor, setShowEditor] = useState(false)

  const filteredMembers = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase()
    return library.members.filter((member) => {
      const matchesQuery = !needle || `${member.name} ${member.email} ${member.phone}`.toLocaleLowerCase().includes(needle)
      return matchesQuery && (filterStatus === 'all' || member.status === filterStatus)
    })
  }, [filterStatus, library.members, query])

  const activeCount = library.members.filter((member) => member.status === 'active').length
  const blockedCount = library.members.length - activeCount

  function saveMember(draft: MemberDraft) {
    const duplicateEmail = library.members.some((member) =>
      member.email.toLocaleLowerCase() === draft.email.toLocaleLowerCase()
      && member.id !== editingMember?.id,
    )
    if (duplicateEmail) {
      toast.error('Email này đã được đăng ký cho một độc giả khác.')
      return
    }

    const nextMember: LibraryMember = editingMember
      ? { ...editingMember, ...draft }
      : { id: createLibraryId('READER'), ...draft, joinedAt: new Date().toISOString(), status: 'active' }
    const members = editingMember
      ? library.members.map((member) => member.id === editingMember.id ? nextMember : member)
      : [nextMember, ...library.members]

    if (commitLibrary({ ...library, members })) {
      setShowEditor(false)
      setEditingMember(null)
      toast.success(editingMember ? 'Đã cập nhật thông tin độc giả.' : 'Đã thêm độc giả.')
    }
  }

  function toggleMemberStatus(member: LibraryMember) {
    const nextStatus = member.status === 'active' ? 'blocked' : 'active'
    const members: LibraryMember[] = library.members.map((item): LibraryMember =>
      item.id === member.id ? { ...item, status: nextStatus } : item,
    )
    if (commitLibrary({ ...library, members })) {
      toast.success(nextStatus === 'blocked' ? 'Đã tạm khoá thẻ độc giả.' : 'Đã mở lại thẻ độc giả.')
    }
  }

  function openNewMember() {
    setEditingMember(null)
    setShowEditor(true)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-[9px] font-bold uppercase tracking-[0.17em] text-sage-500">Không gian thư viện</div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-800">Độc giả</h1>
          <p className="mt-1 text-xs text-slate-500">Quản lý thẻ, thông tin liên hệ và quyền mượn sách.</p>
        </div>
        <button type="button" onClick={openNewMember} className="rounded-lg bg-sage-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-sage-700">+ Thêm độc giả</button>
      </div>

      <section className="grid gap-3 sm:grid-cols-3">
        <MemberStat label="Tổng độc giả" value={library.members.length} />
        <MemberStat label="Thẻ hoạt động" value={activeCount} />
        <MemberStat label="Thẻ tạm khoá" value={blockedCount} />
      </section>

      <section className="overflow-hidden rounded-2xl border border-[#efedf5] bg-white shadow-[0_3px_14px_rgba(29,23,56,0.035)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f1eff6] px-4 py-4 sm:px-5">
          <div>
            <h2 className="text-sm font-bold text-slate-800">Danh sách độc giả</h2>
            <p className="mt-1 text-[10px] text-slate-400">{filteredMembers.length} độc giả hiển thị</p>
          </div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <label className="flex min-w-48 flex-1 items-center gap-2 rounded-lg border border-[#e9e6f0] px-3 py-2 focus-within:border-sage-300 sm:flex-none">
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></svg>
              <input value={query} onChange={(event) => setQuery(event.target.value)} className="w-full bg-transparent text-xs text-slate-700 outline-none placeholder:text-slate-400" placeholder="Tìm tên, email, số điện thoại..." />
            </label>
            <select aria-label="Lọc trạng thái thẻ" value={filterStatus} onChange={(event) => setFilterStatus(event.target.value as typeof filterStatus)} className="rounded-lg border border-[#e9e6f0] bg-white px-3 py-2 text-xs text-slate-600 outline-none focus:border-sage-300">
              <option value="all">Tất cả thẻ</option>
              <option value="active">Đang hoạt động</option>
              <option value="blocked">Tạm khoá</option>
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-xs">
            <thead className="bg-[#fbfaff] text-[9px] font-bold uppercase tracking-wide text-slate-500">
              <tr><th className="px-4 py-3 sm:px-5">Độc giả</th><th className="px-4 py-3">Ngày đăng ký</th><th className="px-4 py-3">Phiếu đang mượn</th><th className="px-4 py-3">Trạng thái thẻ</th><th className="px-4 py-3 text-right">Thao tác</th></tr>
            </thead>
            <tbody className="divide-y divide-[#f3f1f7]">
              {filteredMembers.map((member) => {
                const activeLoans = library.loans.filter((loan) => loan.memberId === member.id && loan.status === 'borrowed').length
                return (
                  <tr key={member.id} className="transition hover:bg-[#fcfbff]">
                    <td className="px-4 py-3 sm:px-5">
                      <div className="flex min-w-[210px] items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sage-50 text-[11px] font-bold text-sage-600">{member.name.slice(0, 1).toLocaleUpperCase()}</span>
                        <span className="min-w-0">
                          <span className="block truncate font-semibold text-slate-700">{member.name}</span>
                          <span className="mt-0.5 block truncate text-[10px] text-slate-400">{member.email}</span>
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-500">{new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(member.joinedAt))}</td>
                    <td className="px-4 py-3 font-semibold text-slate-600">{activeLoans}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-[9px] font-semibold ${member.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                        {member.status === 'active' ? 'Hoạt động' : 'Tạm khoá'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex min-w-[185px] justify-end gap-1.5">
                        <button type="button" onClick={() => setViewingMember(member)} className="rounded-lg border border-[#e9e6f0] px-2.5 py-1.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-50">Chi tiết</button>
                        <button type="button" onClick={() => { setEditingMember(member); setShowEditor(true) }} className="rounded-lg border border-[#e9e6f0] px-2.5 py-1.5 text-[10px] font-semibold text-sage-700 hover:bg-sage-50">Sửa</button>
                        <button type="button" onClick={() => toggleMemberStatus(member)} className={`rounded-lg px-2.5 py-1.5 text-[10px] font-semibold ${member.status === 'active' ? 'bg-rose-50 text-rose-600 hover:bg-rose-100' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}>
                          {member.status === 'active' ? 'Khoá' : 'Mở'}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
              {filteredMembers.length === 0 && <tr><td className="px-5 py-10 text-center text-xs text-slate-400" colSpan={5}>Không tìm thấy độc giả phù hợp.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      {showEditor && (
        <MemberEditor
          member={editingMember}
          onClose={() => { setShowEditor(false); setEditingMember(null) }}
          onSave={saveMember}
        />
      )}
      {viewingMember && (
        <MemberDetails
          member={viewingMember}
          loans={library.loans.filter((loan) => loan.memberId === viewingMember.id)}
          onClose={() => setViewingMember(null)}
          onEdit={() => { setEditingMember(viewingMember); setViewingMember(null); setShowEditor(true) }}
        />
      )}
    </div>
  )
}

function MemberStat({ label, value }: { label: string; value: number }) {
  return <div className="rounded-xl border border-[#efedf5] bg-white p-4"><div className="text-[10px] font-medium text-slate-500">{label}</div><div className="mt-1 text-xl font-bold text-slate-800">{value.toLocaleString('vi-VN')}</div></div>
}

function MemberEditor({ member, onClose, onSave }: {
  member: LibraryMember | null
  onClose: () => void
  onSave: (draft: MemberDraft) => void
}) {
  const [name, setName] = useState(member?.name ?? '')
  const [email, setEmail] = useState(member?.email ?? '')
  const [phone, setPhone] = useState(member?.phone ?? '')
  const inputClass = 'mt-1 w-full rounded-lg border border-[#e6e3ec] bg-white px-3 py-2.5 text-xs text-slate-700 outline-none focus:border-sage-400 focus:ring-2 focus:ring-sage-50'

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      toast.error('Vui lòng nhập tên và địa chỉ email hợp lệ.')
      return
    }
    onSave({ name: name.trim(), email: email.trim(), phone: phone.trim() })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 p-4 backdrop-blur-sm" onClick={onClose}>
      <section role="dialog" aria-modal="true" aria-labelledby="member-editor-title" className="w-full max-w-lg rounded-2xl border border-[#efedf5] bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-[#f1eff6] px-5 py-4">
          <div><h2 id="member-editor-title" className="text-sm font-bold text-slate-800">{member ? 'Cập nhật độc giả' : 'Thêm độc giả'}</h2><p className="mt-1 text-[10px] text-slate-400">Thông tin dùng để lập và tra cứu phiếu mượn.</p></div>
          <button type="button" onClick={onClose} aria-label="Đóng" className="rounded-lg px-2 py-1 text-slate-400 hover:bg-slate-50">✕</button>
        </div>
        <form onSubmit={submit} className="space-y-3 p-5">
          <label className="block text-[10px] font-semibold text-slate-600">Họ và tên *
            <input autoFocus value={name} onChange={(event) => setName(event.target.value)} className={inputClass} required />
          </label>
          <label className="block text-[10px] font-semibold text-slate-600">Email *
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} className={inputClass} required />
          </label>
          <label className="block text-[10px] font-semibold text-slate-600">Số điện thoại
            <input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} className={inputClass} />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="rounded-lg border border-[#e9e6f0] px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">Huỷ</button>
            <button type="submit" className="rounded-lg bg-sage-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sage-700">Lưu độc giả</button>
          </div>
        </form>
      </section>
    </div>
  )
}

function MemberDetails({ member, loans, onClose, onEdit }: {
  member: LibraryMember
  loans: { id: string; bookTitle: string; dueAt: string; status: 'borrowed' | 'returned' }[]
  onClose: () => void
  onEdit: () => void
}) {
  const activeLoans = loans.filter((loan) => loan.status === 'borrowed')
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 p-4 backdrop-blur-sm" onClick={onClose}>
      <section role="dialog" aria-modal="true" aria-labelledby="member-details-title" className="w-full max-w-xl rounded-2xl border border-[#efedf5] bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between border-b border-[#f1eff6] px-5 py-4">
          <div><h2 id="member-details-title" className="text-sm font-bold text-slate-800">Thông tin độc giả</h2><p className="mt-1 text-[10px] text-slate-400">{member.name} · {member.email}</p></div>
          <button type="button" onClick={onClose} aria-label="Đóng" className="rounded-lg px-2 py-1 text-slate-400 hover:bg-slate-50">✕</button>
        </div>
        <div className="space-y-4 p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <Info label="Số điện thoại" value={member.phone || 'Chưa cập nhật'} />
            <Info label="Ngày đăng ký" value={new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium' }).format(new Date(member.joinedAt))} />
            <Info label="Trạng thái thẻ" value={member.status === 'active' ? 'Đang hoạt động' : 'Tạm khoá'} />
            <Info label="Phiếu đang mượn" value={String(activeLoans.length)} />
          </div>
          <div>
            <h3 className="mb-2 text-[10px] font-bold uppercase tracking-wide text-slate-500">Lịch sử mượn</h3>
            <div className="max-h-48 divide-y divide-[#f1eff6] overflow-y-auto rounded-lg border border-[#efedf5]">
              {loans.length
                ? loans.map((loan) => <div key={loan.id} className="flex items-center justify-between gap-3 px-3 py-2 text-[10px]"><span className="min-w-0 truncate text-slate-700">{loan.bookTitle}</span><span className="shrink-0 text-slate-400">{loan.status === 'returned' ? 'Đã trả' : `Hạn ${new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' }).format(new Date(loan.dueAt))}`}</span></div>)
                : <p className="px-3 py-5 text-center text-[10px] text-slate-400">Chưa có phiếu mượn.</p>}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="rounded-lg border border-[#e9e6f0] px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">Đóng</button>
            <button type="button" onClick={onEdit} className="rounded-lg bg-sage-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sage-700">Sửa thông tin</button>
          </div>
        </div>
      </section>
    </div>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-850"><div className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">{label}</div><div className="mt-1 text-xs font-semibold text-slate-700 dark:text-slate-200">{value}</div></div>
}
