import { useState } from 'react'
import type { FormEvent } from 'react'
import toast from 'react-hot-toast'
import { submitContactRequest } from '../services/api/contact'
import type { ContactTopic } from '../services/api/contact'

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

export function ContactPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [topic, setTopic] = useState<ContactTopic | ''>('')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    try {
      setSubmitting(true)
      await submitContactRequest({
        name: name.trim(),
        email: email.trim(),
        topic: topic || undefined,
        message: message.trim(),
      })
      toast.success('Cảm ơn bạn! Chúng tôi sẽ phản hồi trong 2-4 giờ.')
      setName('')
      setEmail('')
      setTopic('')
      setMessage('')
    } catch (error) {
      const details =
        typeof error === 'object' &&
        error !== null &&
        'message' in error &&
        typeof error.message === 'string'
          ? error.message
          : 'Vui lòng thử lại sau.'
      toast.error(`Chưa thể gửi liên hệ. ${details}`)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 rounded-3xl border border-sage-100 bg-[var(--page-bg)] p-5 sm:p-8 dark:border-slate-800">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="text-4xl" aria-hidden="true">📮</div>
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">Liên hệ với chúng tôi</h1>
        <p className="mx-auto max-w-xl text-sm text-slate-500 dark:text-slate-400">
          Có thắc mắc hoặc góp ý? Gửi lời nhắn cho Tri thức, chúng tôi sẽ phản hồi trong giờ làm việc.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_280px]">
        {/* Form */}
        <form onSubmit={onSubmit} className="space-y-5 rounded-2xl border border-sage-100 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-slate-800 dark:text-slate-200">Họ tên *</span>
              <input
                autoComplete="name"
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                disabled={submitting}
                className="w-full rounded-xl border border-sage-100 bg-sage-50/40 px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-sage-500 focus:bg-white disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:bg-slate-950"
                placeholder="Nguyễn Văn A"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-slate-800 dark:text-slate-200">Email *</span>
              <input
                type="email"
                autoComplete="email"
                maxLength={254}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={submitting}
                className="w-full rounded-xl border border-sage-100 bg-sage-50/40 px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-sage-500 focus:bg-white disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:bg-slate-950"
                placeholder="you@example.com"
              />
            </label>
          </div>

          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-800 dark:text-slate-200">Chủ đề</span>
            <select
              value={topic}
              onChange={(e) => setTopic(parseContactTopic(e.target.value))}
              disabled={submitting}
              className="w-full rounded-xl border border-sage-100 bg-sage-50/40 px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-sage-500 focus:bg-white disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:bg-slate-950"
            >
              <option value="">-- Chọn chủ đề --</option>
              <option value="ORDER">Vấn đề đơn hàng</option>
              <option value="RETURN">Đổi trả sách</option>
              <option value="PAYMENT">Thanh toán</option>
              <option value="SUGGEST">Góp ý / Đề xuất</option>
              <option value="OTHER">Khác</option>
            </select>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-800 dark:text-slate-200">Nội dung *</span>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
              disabled={submitting}
              maxLength={5000}
              rows={6}
              className="w-full resize-y rounded-xl border border-sage-100 bg-sage-50/40 px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-sage-500 focus:bg-white disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:bg-slate-950"
              placeholder="Mô tả chi tiết vấn đề của bạn..."
            />
            <span className="mt-1 block text-right text-xs text-slate-400">{message.length}/5000</span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl py-3 text-sm font-bold text-white shadow-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            style={{ background: 'linear-gradient(135deg, var(--primary-dark), var(--primary))' }}
          >
            {submitting ? 'Đang gửi...' : 'Gửi liên hệ'}
          </button>
          <p className="text-center text-xs text-slate-400 dark:text-slate-500" aria-live="polite">
            Thông tin của bạn chỉ được dùng để phản hồi yêu cầu liên hệ.
          </p>
        </form>

        {/* Sidebar info */}
        <div className="space-y-3">
          {[
            { icon: '📍', title: 'Địa chỉ', desc: '123 Đường Sách, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh' },
            { icon: '📱', title: 'Hotline', desc: '1800 1234', href: 'tel:18001234' },
            { icon: '📧', title: 'Email', desc: 'support@sachstore.vn', href: 'mailto:support@sachstore.vn' },
            { icon: '🕐', title: 'Giờ làm việc', desc: 'Thứ 2–6: 8:00–21:00\nThứ 7–CN: 9:00–18:00' },
          ].map((item) => (
            <div key={item.title} className="rounded-xl border border-sage-100 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
              <div className="mb-1 text-lg" aria-hidden="true">{item.icon}</div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{item.title}</div>
              {item.href ? (
                <a href={item.href} className="mt-1 block text-sm font-medium text-sage-800 hover:underline dark:text-sage-300">
                  {item.desc}
                </a>
              ) : (
                <div className="mt-1 whitespace-pre-line text-sm font-medium text-slate-800 dark:text-slate-200">{item.desc}</div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
