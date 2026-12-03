import { useState } from 'react'
import { getAuthUser, setAuthUser } from '../../services/auth'
import toast from 'react-hot-toast'
import { useLibraryState } from '../../hooks/useLibraryState'
import { isLoanOverdue } from '../../services/libraryStorage'

export function AdminProfilePage() {
  const [user, setUser] = useState(() => getAuthUser())
  const [isEditing, setIsEditing] = useState(false)
  const [name, setName] = useState(user?.name || 'Quản trị viên')
  const { library } = useLibraryState()

  // Avatar upload states
  const [showAvatarModal, setShowAvatarModal] = useState(false)
  const [avatarInputUrl, setAvatarInputUrl] = useState('')
  const [localAvatarData, setLocalAvatarData] = useState<string | null>(null)

  if (!user) return null

  const recentLoans = [...library.loans]
    .sort((a, b) => Date.parse(b.borrowedAt) - Date.parse(a.borrowedAt))
    .slice(0, 4)

  const activeLoanCount = library.loans.filter((l) => l.status === 'borrowed').length
  const overdueLoanCount = library.loans.filter((l) => isLoanOverdue(l)).length

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) {
      toast.error('Vui lòng nhập họ tên quản trị viên.')
      return
    }
    if (!user) return

    const updatedUser = { ...user, name: name.trim() }
    setAuthUser(updatedUser)
    setUser(updatedUser)
    setIsEditing(false)
    toast.success('Đã cập nhật tên hiển thị quản trị viên.')
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      toast.error('Vui lòng chọn file hình ảnh hợp lệ.')
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error('Kích thước ảnh không vượt quá 2MB.')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLocalAvatarData(reader.result)
        setAvatarInputUrl('')
      }
    }
    reader.readAsDataURL(file)
  }

  function saveAvatar() {
    if (!user) return
    const finalUrl = localAvatarData || avatarInputUrl.trim()
    if (!finalUrl) {
      toast.error('Vui lòng chọn ảnh hoặc nhập đường dẫn ảnh.')
      return
    }

    const updatedUser = { ...user, avatarUrl: finalUrl }
    setAuthUser(updatedUser)
    setUser(updatedUser)
    setShowAvatarModal(false)
    setLocalAvatarData(null)
    setAvatarInputUrl('')
    toast.success('Cập nhật ảnh đại diện thành công!')
  }

  const initials = user.name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('') || 'A'

  return (
    <div className="space-y-6">
      <div>
        <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#5F7F60]">
          Tài khoản quản trị
        </div>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Hồ sơ quản trị viên</h1>
        <p className="mt-1 text-xs text-slate-500">Thông tin tài khoản điều hành và tóm tắt trạng thái thư viện hiện tại.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Cột trái: Thẻ nhận diện Admin */}
        <div className="lg:col-span-1 space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm text-center">
            <button
              type="button"
              onClick={() => setShowAvatarModal(true)}
              className="relative mx-auto mb-4 block h-24 w-24 group cursor-pointer rounded-full focus:outline-none"
              aria-label="Thay đổi ảnh đại diện"
            >
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt={name} className="h-full w-full rounded-full object-cover border border-sage-200 shadow-sm ring-4 ring-sage-50" />
              ) : (
                <div
                  className="flex h-full w-full items-center justify-center rounded-full text-2xl font-extrabold text-white shadow-sm ring-4 ring-[#edf3ed]"
                  style={{ background: 'linear-gradient(135deg, #5F7F60, #405940)' }}
                >
                  {initials}
                </div>
              )}
              <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/45 text-white text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                Đổi ảnh
              </span>
            </button>

            <h2 className="text-lg font-bold text-slate-900">{name}</h2>
            <p className="mt-0.5 text-xs text-slate-500">{user.email}</p>
            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#d6e3d5] bg-[#edf3ed] px-3 py-1 text-[11px] font-bold text-[#3d624a]">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Quản trị viên thư viện
            </span>

            <div className="mt-6 grid grid-cols-3 gap-2 border-t border-slate-100 pt-5 text-center">
              <div className="rounded-xl bg-[#f8faf7] p-2.5">
                <div className="text-base font-bold text-slate-900">{library.books.length}</div>
                <div className="text-[10px] text-slate-500">Đầu sách</div>
              </div>
              <div className="rounded-xl bg-[#f8faf7] p-2.5">
                <div className="text-base font-bold text-emerald-700">{activeLoanCount}</div>
                <div className="text-[10px] text-slate-500">Đang mượn</div>
              </div>
              <div className="rounded-xl bg-[#f8faf7] p-2.5">
                <div className="text-base font-bold text-rose-600">{overdueLoanCount}</div>
                <div className="text-[10px] text-slate-500">Quá hạn</div>
              </div>
            </div>
          </div>
        </div>

        {/* Cột phải: Thông tin tài khoản & Nhật ký */}
        <div className="lg:col-span-2 space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Thông tin tài khoản</h3>
                <p className="mt-0.5 text-xs text-slate-500">Quản lý tên hiển thị của quản trị viên trên bảng điều khiển.</p>
              </div>
              {!isEditing && (
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="rounded-xl bg-[#4f6d51] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#3f5941]"
                >
                  Chỉnh sửa
                </button>
              )}
            </div>

            {isEditing ? (
              <form onSubmit={handleSave} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-semibold text-slate-700">Tên hiển thị</span>
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-sage-500"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-semibold text-slate-700">Email đăng nhập</span>
                    <input
                      value={user.email}
                      disabled
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500"
                    />
                  </label>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => { setName(user.name); setIsEditing(false) }}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    Huỷ
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-[#4f6d51] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#3f5941]"
                  >
                    Lưu thay đổi
                  </button>
                </div>
              </form>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 text-sm">
                <div className="rounded-xl bg-[#f8faf7] p-4">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Tên hiển thị</div>
                  <div className="mt-1 font-semibold text-slate-800">{name}</div>
                </div>
                <div className="rounded-xl bg-[#f8faf7] p-4">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Email hệ thống</div>
                  <div className="mt-1 font-semibold text-slate-800">{user.email}</div>
                </div>
                <div className="rounded-xl bg-[#f8faf7] p-4">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Vai trò</div>
                  <div className="mt-1 font-semibold text-slate-800">Quản trị viên hệ thống</div>
                </div>
                <div className="rounded-xl bg-[#f8faf7] p-4">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Phạm vi quản lý</div>
                  <div className="mt-1 font-semibold text-slate-800">Kho sách, Độc giả, Mượn trả &amp; Phí phạt</div>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 mb-4">Hoạt động lưu thông gần đây</h3>
            <div className="divide-y divide-slate-100">
              {recentLoans.length ? (
                recentLoans.map((loan) => (
                  <div key={loan.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                    <div className="min-w-0">
                      <span className="font-semibold text-slate-800">{loan.bookTitle}</span>
                      <span className="ml-2 text-slate-400">· {loan.memberName}</span>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#f2f6f1] px-2.5 py-0.5 text-[10px] font-bold text-[#405940]">
                      {loan.id}
                    </span>
                  </div>
                ))
              ) : (
                <p className="py-4 text-xs text-slate-400">Chưa có hoạt động lưu thông gần đây.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {showAvatarModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Thay đổi ảnh đại diện</h3>
              <button type="button" onClick={() => { setShowAvatarModal(false); setLocalAvatarData(null) }} className="text-slate-400 hover:text-slate-700 text-sm font-bold">✕</button>
            </div>

            <div className="flex justify-center py-2">
              <div className="h-24 w-24 rounded-full overflow-hidden border-2 border-sage-200">
                {(localAvatarData || avatarInputUrl) ? (
                  <img src={localAvatarData || avatarInputUrl} alt="Preview" className="h-full w-full object-cover" />
                ) : (
                  <div className="h-full w-full bg-[#edf3ed] flex items-center justify-center text-xs font-bold text-[#405940]">Chưa chọn ảnh</div>
                )}
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Chọn ảnh từ thiết bị</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#edf3ed] file:text-[#3d624a] hover:file:bg-[#dfeade] cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Hoặc dán đường dẫn ảnh</label>
                <input
                  type="url"
                  value={avatarInputUrl}
                  onChange={(e) => {
                    setAvatarInputUrl(e.target.value)
                    setLocalAvatarData(null)
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none transition focus:border-sage-400 text-slate-800"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => { setShowAvatarModal(false); setLocalAvatarData(null) }}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                Huỷ
              </button>
              <button
                type="button"
                onClick={saveAvatar}
                className="rounded-xl bg-[#4f6d51] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#3f5941]"
              >
                Cập nhật
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
