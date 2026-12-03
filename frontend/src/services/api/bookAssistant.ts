import { apiRequest } from './http'
import { mockBooks } from './mockData'
import type { Book } from '../../types/book'

export type BookContext = {
  title: string
  authors: string[]
  description: string
  categoryName?: string
  rating?: number
}

export type BookAssistantRequest = {
  task: 'RECOMMEND' | 'SUMMARIZE'
  prompt: string
  book?: BookContext
  catalog?: BookContext[]
}

export type BookAssistantResponse = {
  answer: string
  source?: 'api' | 'fallback'
}

function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
}

function buildSmartFallbackAnswer(request: BookAssistantRequest): string {
  if (request.task === 'SUMMARIZE' && request.book) {
    const b = request.book
    const authorText = b.authors.length ? b.authors.join(', ') : 'Nhiều tác giả'
    const desc = b.description?.trim()
    if (desc) {
      const sentences = desc.split(/(?<=[.!?])\s+/).filter(Boolean)
      const lead = sentences.slice(0, 2).join(' ')
      const takeaway = sentences.slice(2, 4).join(' ')
      return [
        `Mình là Toro! Dưới đây là tóm tắt nhanh về cuốn "${b.title}" (${authorText}):`,
        `• Nội dung chính: ${lead}`,
        takeaway ? `• Giá trị nổi bật: ${takeaway}` : null,
        `• Gợi ý từ Toro: Bạn có thể bấm "Xem chi tiết" để xem số trang, năm xuất bản và lưu vào danh sách đọc cá nhân nhé.`,
      ]
        .filter(Boolean)
        .join('\n')
    }
    return `Mình là Toro! Cuốn "${b.title}" của ${authorText} hiện là một trong những đầu sách đáng chú ý trong kệ của Tri Thức. Bạn có thể mở trang chi tiết để xem thêm thông tin xuất bản nhé.`
  }

  const q = normalize(request.prompt)

  if (q.includes('gio') && (q.includes('mo cua') || q.includes('phuc vu') || q.includes('lam viec'))) {
    return 'Chào bạn, mình là Toro! Thư viện Tri Thức phục vụ Thứ 2 – Thứ 6 từ 8:00 – 21:00 và Thứ 7 – Chủ Nhật từ 9:00 – 18:00 tại 123 Đường Sách, Quận 1, TP.HCM nhé.'
  }

  if (q.includes('muon') || q.includes('tra sach') || q.includes('quy dinh')) {
    return 'Mình là Toro! Bạn có thể tra cứu sách trực tuyến trên Tri Thức, lưu vào danh sách đọc và đăng ký mượn trực tiếp tại quầy hoặc qua hệ thống quản lý thư viện. Bạn cần Toro gợi ý thêm cuốn nào để đọc trước không?'
  }

  const pool: Book[] = mockBooks
  const categoryRules: { keywords: string[]; categoryId: string; label: string }[] = [
    { keywords: ['ky nang', 'thoi quen', 'phat trien ban than', 'tam ly', 'tu duy', 'song'], categoryId: 'self-help', label: 'Kỹ năng sống' },
    { keywords: ['cong nghe', 'lap trinh', 'code', 'it', 'phan mem', 'he thong', 'ai'], categoryId: 'tech', label: 'Công nghệ' },
    { keywords: ['kinh doanh', 'tai chinh', 'khoi nghiep', 'quan tri', 'dau tu', 'marketing'], categoryId: 'business', label: 'Kinh doanh' },
    { keywords: ['van hoc', 'tieu thuyet', 'truyen', 'de doc', 'nhe nhang'], categoryId: 'fiction', label: 'Văn học' },
    { keywords: ['thieu nhi', 'tre em', 'hoc sinh', 'be'], categoryId: 'kids', label: 'Thiếu nhi' },
  ]

  const matchedRule = categoryRules.find((rule) => rule.keywords.some((kw) => q.includes(kw)))

  let candidates: Book[] = []
  if (matchedRule) {
    candidates = pool
      .filter((b) => b.category?.id === matchedRule.categoryId)
      .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
  } else {
    const tokens = q.split(/\s+/).filter((t) => t.length >= 2)
    candidates = pool
      .map((book) => {
        const haystack = normalize(`${book.title} ${book.author ?? ''} ${book.category?.name ?? ''} ${book.description ?? ''}`)
        const score = tokens.reduce((acc, tk) => (haystack.includes(tk) ? acc + 1 : acc), 0)
        return { book, score }
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score || (b.book.rating ?? 0) - (a.book.rating ?? 0))
      .map((entry) => entry.book)
  }

  if (!candidates.length) {
    candidates = [...pool].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
  }

  const picks = candidates.slice(0, 3)
  const intro = matchedRule
    ? `Chào bạn, mình là Toro! Với chủ đề ${matchedRule.label}, bạn có thể tham khảo 3 cuốn nổi bật trên kệ Tri Thức:`
    : 'Chào bạn, mình là Toro! Dựa trên nhu cầu của bạn, đây là những đầu sách được độc giả đánh giá cao tại Tri Thức:'

  const lines = picks.map((book, idx) => {
    const firstSentence = (book.description ?? '').split(/(?<=[.!?])\s+/)[0] ?? 'Đầu sách rất đáng đọc trong thư viện.'
    return `${idx + 1}. "${book.title}" — ${book.author ?? 'Nhiều tác giả'} (★ ${(book.rating ?? 4.5).toFixed(1)}): ${firstSentence}`
  })

  return `${intro}\n\n${lines.join('\n')}\n\nNếu bạn muốn Toro tóm tắt chi tiết cuốn nào, cứ nhấn nút "✦ Tóm tắt" ngay trên thẻ sách hoặc nhắn tên sách cho mình nhé!`
}

export async function askBookAssistant(request: BookAssistantRequest): Promise<BookAssistantResponse> {
  try {
    const response = await apiRequest<{ answer: string }>('/assistant/books', {
      method: 'POST',
      body: request,
    })
    if (response?.answer?.trim()) {
      return { answer: response.answer, source: 'api' }
    }
  } catch {
    // Fallback cleanly to local Toro responder when backend is offline or unconfigured
  }
  return {
    answer: buildSmartFallbackAnswer(request),
    source: 'fallback',
  }
}
