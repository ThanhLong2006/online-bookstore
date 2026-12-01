import { useState } from 'react'
import { getAuthUser, setAuthUser } from '../../services/auth'
import toast from 'react-hot-toast'
import { useLibraryState } from '../../hooks/useLibraryState'

const CONTACT_KEY = 'sachstore_library_admin_contact_v1'
const DEFAULT_CONTACT = { phone: '0987654321', address: '123 Đường Sách, Quận 1, TP. Hồ Chí Minh' }

function loadContact() {
  const raw = localStorage.getItem(CONTACT_KEY)
  if (!raw) return DEFAULT_CONTACT
  try {
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed === 'object' && parsed !== null && 'phone' in parsed && 'address' in parsed
      && typeof parsed.phone === 'string' && typeof parsed.address === 'string') {
      return { phone: parsed.phone, address: parsed.address }
    }
    throw new Error('Thông tin liên hệ không đúng định dạng.')
  } catch (error) {
    console.error('Không thể tải thông tin liên hệ của quản trị viên.', error)
    toast.error('Không thể đọc thông tin liên hệ đã lưu.')
    return DEFAULT_CONTACT
  }
}

export function AdminProfilePage() {
  const [user, setUser] = useState(() => getAuthUser())
  const [isEditing, setIsEditing] = useState(false)
  const [name, setName] = useState(user?.name || 'Admin')
  const [contact, setContact] = useState(loadContact)
  const [phone, setPhone] = useState(contact.phone)
  const [address, setAddress] = useState(contact.address)
  const { library } = useLibraryState()
  
  // Avatar upload states
  const [showAvatarModal, setShowAvatarModal] = useState(false)
  const [avatarInputUrl, setAvatarInputUrl] = useState('')
  const [localAvatarData, setLocalAvatarData] = useState<string | null>(null)

  if (!user) return null

  const recentLoans = [...library.loans]
    .sort((a, b) => Date.parse(b.borrowedAt) - Date.parse(a.borrowedAt))
    .slice(0, 3)

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) {
      toast.error('Vui lòng nhập họ tên quản trị viên.')
      return
    }
    if (!user) return

    const updatedUser = { ...user, name: name.trim() }
    const updatedContact = { phone: phone.trim(), address: address.trim() }
    try {
      localStorage.setItem(CONTACT_KEY, JSON.stringify(updatedContact))
      setAuthUser(updatedUser)
    } catch (error) {
      console.error('Không thể lưu hồ sơ quản trị viên.', error)
      toast.error('Không thể lưu hồ sơ trên thiết bị này.')
      return
    }

    setUser(updatedUser)
    setContact(updatedContact)
    setIsEditing(false)
    toast.success('Đã cập nhật hồ sơ quản trị viên.')
  }

  // Handle local file selection
  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      toast.error('Vui lòng chọn file hình ảnh hợp lệ')
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error('Kích thước ảnh không vượt quá 2MB')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLocalAvatarData(reader.result)
        setAvatarInputUrl('') // Clear URL input when file is chosen
      }
    }
    reader.readAsDataURL(file)
  }

  // Save changes to avatar
  function saveAvatar() {
    if (!user) return
    const finalUrl = localAvatarData || avatarInputUrl.trim()
    if (!finalUrl) {
      toast.error('Vui lòng chọn ảnh hoặc nhập link ảnh')
      return
    }

    const updatedUser = {
      name: user.name,
      email: user.email,
      role: user.role,
      avatarUrl: finalUrl,
    }
    setAuthUser(updatedUser)
    setUser(updatedUser)
    setShowAvatarModal(false)
    setLocalAvatarData(null)
    setAvatarInputUrl('')
    toast.success('Cập nhật ảnh đại diện Admin thành công!')
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="text-xs font-bold uppercase tracking-wider mb-1 text-violet-600">
          Quản trị viên
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-stone-900">Hồ sơ cá nhân</h1>
        <p className="text-sm text-stone-500">Xem và cập nhật thông tin tài khoản quản trị.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Left Column: Avatar & Basic Stats */}
        <div className="md:col-span-1 space-y-6">
          <div className="rounded-2xl border border-[#efedf5] bg-white p-6 shadow-sm text-center">
            {/* Admin Avatar Circle */}
            <div className="relative mx-auto mb-4 h-24 w-24 group cursor-pointer" onClick={() => setShowAvatarModal(true)}>
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt={name} className="h-full w-full rounded-full object-cover border border-violet-100 shadow-md ring-4 ring-violet-50" />
              ) : (
                <div className="flex h-full w-full items-center justify-center rounded-full text-white text-4xl font-extrabold shadow-md"
                  style={{ background: 'linear-gradient(135deg, #765bd6, #a18ae8)' }}>
                  👑
                </div>
              )}
              {/* Hover overlay */}
              <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 text-white text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                Thay đổi
              </div>
            </div>

            <h2 className="text-xl font-bold text-stone-900">{name}</h2>
            <p className="text-sm text-stone-500 mb-2">{user.email}</p>
            <span className="inline-flex items-center rounded-full border border-violet-100 bg-violet-50 px-2.5 py-0.5 text-xs font-semibold text-violet-700">
              Quản trị thư viện
            </span>

            <div className="mt-6 border-t border-stone-100 pt-6 text-left space-y-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-stone-400">Vai trò chính</div>
                <div className="text-sm font-semibold text-stone-800">Quản trị viên tối cao</div>
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-stone-400">Ngày gia nhập</div>
                <div className="text-sm font-semibold text-stone-800">01/06/2026</div>
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-stone-400">Trạng thái hệ thống</div>
                <div className="text-sm font-semibold text-emerald-600 flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  Hoạt động (Trực tuyến)
                </div>
              </div>
            </div>
          </div>

          {/* Activity Log Summary */}
          <div className="rounded-2xl border border-[#efedf5] bg-white p-5 shadow-sm">
            <h3 className="text-sm font-bold text-stone-800 mb-4">Nhật ký hoạt động gần đây</h3>
            <div className="space-y-3 text-xs text-stone-600">
              {recentLoans.length
                ? recentLoans.map((loan) => (
                    <div key={loan.id} className="flex items-start justify-between gap-2">
                      <span className="min-w-0">• {loan.status === 'returned' ? 'Đã nhận trả' : 'Đang theo dõi'}: {loan.bookTitle}</span>
                      <span className="shrink-0 text-stone-400">{loan.id}</span>
                    </div>
                  ))
                : <p className="text-stone-400">Chưa có hoạt động mượn trả.</p>}
            </div>
          </div>
        </div>

        {/* Right Column: Permissions & Detail Edit */}
        <div className="md:col-span-2 space-y-6">
          {/* Permissions section */}
          <div className="rounded-2xl border border-[#efedf5] bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-stone-900 mb-4">🛡️ Quyền hạn trên hệ thống</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <PermissionItem label="Quản lý kho sách" desc="Thêm, sửa, xoá đầu sách và số bản" enabled={true} />
              <PermissionItem label="Quản lý mượn & trả" desc="Lập phiếu và nhận sách hoàn trả" enabled={true} />
              <PermissionItem label="Quản lý độc giả" desc="Cập nhật thẻ và thông tin bạn đọc" enabled={true} />
              <PermissionItem label="Quá hạn & phạt" desc="Theo dõi hạn trả và phí trễ" enabled={true} />
              <PermissionItem label="Cấu hình hệ thống" desc="Thay đổi cài đặt website" enabled={false} />
              <PermissionItem label="Quản trị cơ sở dữ liệu" desc="Truy xuất dữ liệu gốc" enabled={false} />
            </div>
          </div>

          {/* Detailed Info / Form */}
          <div className="rounded-2xl border border-[#efedf5] bg-white p-6 shadow-sm">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-base font-bold text-stone-900">📝 Thông tin chi tiết</h3>
              {!isEditing && (
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="rounded-xl px-4 py-2 text-xs font-bold text-white shadow-sm transition"
                  style={{ background: 'linear-gradient(135deg, #765bd6, #a18ae8)' }}
                >
                  Chỉnh sửa
                </button>
              )}
            </div>

            {isEditing ? (
              <form onSubmit={handleSave} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-semibold text-stone-700">Họ và tên</span>
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#e6e3ec] bg-white px-3 py-2 text-sm outline-none transition focus:border-violet-400"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-semibold text-stone-700">Số điện thoại</span>
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#e6e3ec] bg-white px-3 py-2 text-sm outline-none transition focus:border-violet-400"
                    />
                  </label>
                </div>
                <label className="block">
                  <span className="text-xs font-semibold text-stone-700">Địa chỉ liên hệ</span>
                  <input
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#e6e3ec] bg-white px-3 py-2 text-sm outline-none transition focus:border-violet-400"
                  />
                </label>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="rounded-xl border border-[#e9e6f0] bg-white px-4 py-2 text-xs font-semibold text-stone-700 transition hover:bg-violet-50"
                  >
                    Huỷ
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl px-4 py-2 text-xs font-bold text-white shadow-sm transition"
                    style={{ background: 'linear-gradient(135deg, #765bd6, #a18ae8)' }}
                  >
                    Lưu thay đổi
                  </button>
                </div>
              </form>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 text-sm">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-stone-400 mb-1">Họ và tên</div>
                  <div className="font-semibold text-stone-800">{name}</div>
                </div>
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-stone-400 mb-1">Số điện thoại</div>
                  <div className="font-semibold text-stone-800">{phone}</div>
                </div>
                <div className="sm:col-span-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-stone-400 mb-1">Địa chỉ liên hệ</div>
                  <div className="font-semibold text-stone-800">{address}</div>
                </div>
                <div className="sm:col-span-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-stone-400 mb-1">Email hệ thống</div>
                  <div className="font-semibold text-stone-800">{user.email}</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Admin Avatar Edit Modal */}
      {showAvatarModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#efedf5] bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#f1eff6] pb-3">
              <h3 className="text-base font-bold text-stone-900">📷 Thay đổi ảnh đại diện Admin</h3>
              <button type="button" onClick={() => { setShowAvatarModal(false); setLocalAvatarData(null); }} className="text-stone-400 hover:text-stone-650 text-sm font-bold">✕</button>
            </div>

            {/* Avatar Preview */}
            <div className="flex justify-center py-2">
              <div className="h-24 w-24 rounded-full overflow-hidden border-2 border-violet-200">
                {(localAvatarData || avatarInputUrl) ? (
                  <img src={localAvatarData || avatarInputUrl} alt="Preview" className="h-full w-full object-cover" />
                ) : (
                  <div className="h-full w-full bg-violet-50 flex items-center justify-center text-xs font-bold text-violet-700">Không có ảnh</div>
                )}
              </div>
            </div>

            {/* Options */}
            <div className="space-y-4">
              {/* File Input */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Chọn ảnh từ thiết bị</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="w-full text-xs text-stone-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-violet-100 file:text-violet-900 hover:file:bg-violet-200 cursor-pointer"
                />
              </div>

              <div className="relative flex py-2 items-center">
                <div className="flex-grow border-t border-stone-200"></div>
                <span className="flex-shrink mx-4 text-stone-450 text-xs font-bold">HOẶC</span>
                <div className="flex-grow border-t border-stone-200"></div>
              </div>

              {/* URL Input */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Link ảnh từ web</label>
                <input
                  type="url"
                  placeholder="https://example.com/avatar.jpg"
                  value={avatarInputUrl}
                  onChange={(e) => {
                    setAvatarInputUrl(e.target.value)
                    setLocalAvatarData(null) // Clear file if URL is written
                  }}
                  className="w-full rounded-xl border border-[#e6e3ec] bg-white px-3 py-2 text-xs outline-none transition focus:border-violet-400 text-stone-850"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#f1eff6]">
              <button
                type="button"
                onClick={() => { setShowAvatarModal(false); setLocalAvatarData(null); }}
                className="rounded-xl border border-[#e9e6f0] bg-white px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-violet-50 transition"
              >
                Huỷ
              </button>
              <button
                type="button"
                onClick={saveAvatar}
                className="rounded-xl px-4 py-2 text-xs font-bold text-white shadow-sm transition"
                style={{ background: 'linear-gradient(135deg, #765bd6, #a18ae8)' }}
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

function PermissionItem({ label, desc, enabled }: { label: string; desc: string; enabled: boolean }) {
  return (
    <div className={`flex gap-3 rounded-xl border p-3 shadow-sm ${enabled ? 'border-emerald-100 bg-emerald-50/50' : 'border-stone-100 bg-stone-50/50 opacity-60'}`}>
      <span className={`text-lg leading-none ${enabled ? 'text-emerald-600' : 'text-stone-400'}`}>
        {enabled ? '✓' : '×'}
      </span>
      <div>
        <div className={`text-xs font-bold ${enabled ? 'text-stone-800' : 'text-stone-400'}`}>{label}</div>
        <div className="text-[10px] text-stone-500 mt-0.5">{desc}</div>
      </div>
    </div>
  )
}
