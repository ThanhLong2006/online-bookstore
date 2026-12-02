import { useState } from 'react'
import type { FormEvent } from 'react'
import toast from 'react-hot-toast'
import { submitContactRequest } from '../../services/api/contact'
import type { ContactTopic } from '../../services/api/contact'

type IconName = 'book' | 'bulb' | 'clock' | 'email' | 'group' | 'leaf' | 'message' | 'person' | 'phone' | 'pin' | 'send'

function ContactIcon({ name, className = 'h-5 w-5' }: { name: IconName; className?: string }) {
  const paths: Record<IconName, React.ReactNode> = {
    book: <><path d="M3 5.5A2.5 2.5 0 0 1 5.5 3H20v17H5.5A2.5 2.5 0 0 0 3 22.5v-17Z" /><path d="M3 19.5A2.5 2.5 0 0 1 5.5 17H20M8 7h8m-8 4h8" /></>,
    bulb: <><path d="M9 18h6m-5 4h4m-2-20a7 7 0 0 0-4 12.7c.5.4 1 1.1 1 1.8h6c0-.7.5-1.4 1-1.8A7 7 0 0 0 12 2Z" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    email: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>,
    group: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m8-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm6-7a4 4 0 0 1 0 8m2 3a4 4 0 0 1 4 4v2" /></>,
    leaf: <><path d="M20 4C10 4 5 8 5 14a6 6 0 0 0 6 6c6 0 10-5 9-16Z" /><path d="M4 21c3-6 7-9 13-12" /></>,
    message: <><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H6l-3 2v-5.5A7.5 7.5 0 1 1 20 11.5Z" /></>,
    person: <><circle cx="12" cy="8" r="3" /><path d="M5 20a7 7 0 0 1 14 0" /></>,
    phone: <path d="M7 3H5a2 2 0 0 0-2 2c0 8.84 7.16 16 16 16a2 2 0 0 0 2-2v-2l-5-2-2 3a14 14 0 0 1-6-6l3-2-2-5Z" />,
    pin: <><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2" /></>,
    send: <><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></>,
  }

  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  )
}

function parseContactTopic(value: string): ContactTopic | '' {
  switch (value) {
    case 'ORDER':
    case 'RETURN':
    case 'PAYMENT':
    case 'SUGGEST':
    case 'OTHER':
      return value
    default:
      return ''
  }
}

function getErrorMessage(error: unknown) {
  if (error && typeof error === 'object' && 'message' in error) {
    return String(error.message)
  }
  return 'Vui lòng thử lại sau.'
}

const fieldClass = 'w-full rounded-xl border border-[#dce5dc] bg-[#fbfcfa] py-3 pl-10 pr-3 text-sm text-[#304339] outline-none transition placeholder:text-[#9aa69c] focus:border-[#6f8f72] focus:ring-2 focus:ring-[#6f8f72]/10 disabled:opacity-60'
const storeAddress = '123 Đường Sách, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh'
const mapSearchQuery = encodeURIComponent(storeAddress)
const mapEmbedUrl = `https://maps.google.com/maps?q=${mapSearchQuery}&output=embed`
const mapDirectionsUrl = `https://www.google.com/maps/search/?api=1&query=${mapSearchQuery}`

export function ContactSection() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [topic, setTopic] = useState<ContactTopic | ''>('')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    try {
      setSubmitting(true)
      await submitContactRequest({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        topic: topic || undefined,
        message: message.trim(),
      })
      toast.success('Cảm ơn bạn! Chúng tôi sẽ sớm phản hồi.')
      setName('')
      setEmail('')
      setPhone('')
      setTopic('')
      setMessage('')
    } catch (error) {
      toast.error(`Chưa thể gửi liên hệ. ${getErrorMessage(error)}`)
    } finally {
      setSubmitting(false)
    }
  }

  const contactDetails = [
    { icon: 'pin' as const, label: 'Địa chỉ', text: storeAddress },
    { icon: 'phone' as const, label: 'Điện thoại', text: '1800 1234', href: 'tel:18001234' },
    { icon: 'email' as const, label: 'Email', text: 'support@sachstore.vn', href: 'mailto:support@sachstore.vn' },
    { icon: 'clock' as const, label: 'Giờ mở cửa', text: 'T2–T6: 08:00–21:00 · T7–CN: 09:00–18:00' },
  ]

  const values = [
    { icon: 'book' as const, label: 'HỌC TẬP' },
    { icon: 'group' as const, label: 'KẾT NỐI' },
    { icon: 'bulb' as const, label: 'SÁNG TẠO' },
    { icon: 'leaf' as const, label: 'VƯƠN XA' },
  ]

  return (
    <section id="contact" aria-labelledby="home-contact-heading" className="overflow-hidden rounded-[28px] border border-[#e5e3dd] bg-[#faf9f6] shadow-[0_16px_44px_rgba(47,66,48,0.08)]">
      <div className="grid lg:grid-cols-[0.94fr_1.06fr]">
        <div className="relative isolate flex flex-col justify-center overflow-hidden px-6 py-10 sm:px-10 sm:py-12 lg:min-h-[570px]">
          <img
            src="/tri-thuc-banner.png"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 -z-20 h-full w-full object-cover object-[72%_center] opacity-20"
          />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#faf9f6]/95 via-[#faf9f6]/90 to-[#faf9f6]/80" />

          <div className="max-w-lg">
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#52715d]">Liên hệ với chúng tôi</p>
            <h2 id="home-contact-heading" className="mt-4 font-serif text-3xl font-semibold leading-tight text-[#233b30] sm:text-4xl">
              Chúng tôi luôn sẵn sàng lắng nghe bạn
            </h2>
            <p className="mt-4 max-w-md text-sm leading-6 text-[#68786c]">
              Mọi ý kiến, thắc mắc hay đóng góp của bạn đều rất quý giá. Hãy liên hệ để cùng xây dựng một cộng đồng yêu sách ngày càng phát triển hơn.
            </p>
            <div className="mt-5 h-0.5 w-12 rounded-full bg-[#66856c]" />
          </div>

          <div className="mt-8 space-y-4">
            {contactDetails.map((item) => (
              <div key={item.label} className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#315c4d] text-white shadow-sm">
                  <ContactIcon name={item.icon} className="h-[18px] w-[18px]" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#2e4838]">{item.label}</p>
                  {item.href ? (
                    <a href={item.href} className="mt-0.5 block text-xs text-[#52675a] hover:text-[#315c4d] hover:underline">
                      {item.text}
                    </a>
                  ) : (
                    <p className="mt-0.5 text-xs leading-5 text-[#52675a]">{item.text}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center bg-[#f3f2ee] p-4 sm:p-7 lg:p-9">
          <form onSubmit={onSubmit} className="w-full rounded-3xl border border-white/80 bg-white p-5 shadow-[0_16px_42px_rgba(39,61,44,0.09)] sm:p-7">
            <div className="mb-6 flex items-center gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#e7f0e5] text-[#315c4d]">
                <ContactIcon name="send" className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-serif text-xl font-bold text-[#244438] sm:text-2xl">Gửi tin nhắn cho chúng tôi</h3>
                <p className="mt-1 text-xs text-[#839087]">Chúng tôi sẽ phản hồi trong thời gian sớm nhất.</p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-[#405247]">Họ và tên *</span>
                <span className="relative block">
                  <ContactIcon name="person" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#91a096]" />
                  <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" maxLength={120} required disabled={submitting} placeholder="Nhập họ và tên" className={fieldClass} />
                </span>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-[#405247]">Email *</span>
                <span className="relative block">
                  <ContactIcon name="email" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#91a096]" />
                  <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" maxLength={254} required disabled={submitting} placeholder="example@gmail.com" className={fieldClass} />
                </span>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-[#405247]">Số điện thoại</span>
                <span className="relative block">
                  <ContactIcon name="phone" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#91a096]" />
                  <input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} autoComplete="tel" maxLength={30} disabled={submitting} placeholder="Nhập số điện thoại" className={fieldClass} />
                </span>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-[#405247]">Chủ đề</span>
                <select value={topic} onChange={(event) => setTopic(parseContactTopic(event.target.value))} disabled={submitting} className={`${fieldClass} pl-3`}>
                  <option value="">Chọn chủ đề</option>
                  <option value="ORDER">Vấn đề đơn hàng</option>
                  <option value="RETURN">Đổi trả sách</option>
                  <option value="PAYMENT">Thanh toán</option>
                  <option value="SUGGEST">Góp ý / Đề xuất</option>
                  <option value="OTHER">Khác</option>
                </select>
              </label>
            </div>

            <label className="mt-4 block">
              <span className="mb-1.5 block text-xs font-semibold text-[#405247]">Nội dung tin nhắn *</span>
              <span className="relative block">
                <ContactIcon name="message" className="absolute left-3 top-3 h-4 w-4 text-[#91a096]" />
                <textarea value={message} onChange={(event) => setMessage(event.target.value)} maxLength={5000} required disabled={submitting} rows={5} placeholder="Nhập nội dung cần hỗ trợ..." className={`${fieldClass} resize-y py-3 pl-10`} />
              </span>
            </label>

            <button type="submit" disabled={submitting} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#164f42] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#103e34] disabled:cursor-not-allowed disabled:opacity-60">
              <ContactIcon name="send" className="h-4 w-4" />
              {submitting ? 'Đang gửi...' : 'Gửi liên hệ'}
            </button>
          </form>
        </div>
      </div>

      <div className="bg-white px-5 py-6 sm:px-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="font-serif text-xl font-bold text-[#244438]">Tìm đường đến với chúng tôi</h3>
            <p className="mt-1 text-xs text-[#718078]">{storeAddress}</p>
          </div>
          <a href={mapDirectionsUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-[#416b55] hover:underline">
            Mở Google Maps <span aria-hidden="true">→</span>
          </a>
        </div>
        <div className="h-64 overflow-hidden rounded-2xl border border-[#e5e3dd] bg-[#f7f6f2] sm:h-80">
          <iframe
            src={mapEmbedUrl}
            title="Bản đồ vị trí cửa hàng Tri thức"
            className="h-full w-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </div>
      </div>

      <div className="grid gap-5 bg-[#efeee9] px-6 py-6 sm:grid-cols-[1fr_auto] sm:items-center sm:px-10">
        <blockquote className="font-serif text-sm italic leading-6 text-[#43604d] sm:text-base">
          “Mỗi câu hỏi của bạn là một bước tiến để chúng tôi phục vụ tốt hơn.”
          <span className="mt-2 block h-0.5 w-10 rounded-full bg-[#66856c]" />
        </blockquote>
        <div className="grid grid-cols-4 divide-x divide-[#c5d5bf]">
          {values.map((value) => (
            <div key={value.label} className="flex min-w-[68px] flex-col items-center gap-2 px-2 text-[#38614f] sm:min-w-[88px] sm:px-4">
              <ContactIcon name={value.icon} className="h-6 w-6" />
              <span className="text-[9px] font-bold tracking-wide">{value.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
