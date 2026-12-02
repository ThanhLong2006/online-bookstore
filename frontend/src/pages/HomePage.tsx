import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { askBookAssistant } from '../services/api/bookAssistant'
import { mockGetBooks } from '../services/api/mockData'
import type { Book } from '../types/book'

const categories = [
  { label: 'Tất cả', id: '' },
  { label: 'Văn học', id: 'fiction' },
  { label: 'Kỹ năng sống', id: 'self-help' },
  { label: 'Kinh doanh', id: 'business' },
  { label: 'Khoa học & công nghệ', id: 'tech' },
  { label: 'Thiếu nhi', id: 'kids' },
]

type AssistantMessage = {
  id: number
  role: 'user' | 'assistant'
  text: string
}

function getErrorMessage(error: unknown) {
  if (error && typeof error === 'object' && 'message' in error) {
    return String(error.message)
  }
  return 'Đã xảy ra lỗi. Vui lòng thử lại.'
}

function BookCover({ book }: { book: Book }) {
  return (
    <div className="relative flex aspect-[3/4] items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-amber-50 to-stone-100 p-3">
      {book.coverUrl ? (
        <img src={book.coverUrl} alt={`Bìa sách ${book.title}`} loading="lazy" className="h-full w-full rounded-md object-contain drop-shadow-lg" />
      ) : (
        <div className="flex h-[84%] w-[70%] flex-col justify-between rounded-r-lg bg-gradient-to-br from-[#365b49] to-[#1d3f32] p-3 text-center text-amber-50 shadow-xl">
          <span className="mx-auto mt-2 h-1 w-8 rounded-full bg-amber-200/70" />
          <span className="line-clamp-4 font-serif text-sm font-bold leading-relaxed">{book.title}</span>
          <span className="line-clamp-1 text-[9px] text-amber-100/70">{book.author ?? 'Thư viện'}</span>
        </div>
      )}
      {book.rating && (
        <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-1 text-[10px] font-semibold text-amber-700 shadow-sm">
          <span aria-hidden="true">★</span>{book.rating.toFixed(1)}
        </span>
      )}
    </div>
  )
}

function BookCard({ book, onSummarize, summarizing }: {
  book: Book
  onSummarize: (book: Book) => void
  summarizing: boolean
}) {
  return (
    <article className="group flex min-w-0 flex-col rounded-2xl border border-[#e9e3d8] bg-white p-3 shadow-[0_8px_24px_rgba(47,54,42,0.04)] transition hover:-translate-y-1 hover:shadow-[0_16px_30px_rgba(47,54,42,0.11)] sm:p-4">
      <Link to={`/books/${book.id}`} className="flex flex-1 flex-col">
        <BookCover book={book} />
        <div className="flex flex-1 flex-col pt-3">
          <h3 className="line-clamp-2 min-h-10 font-serif text-[15px] font-bold leading-5 text-[#29382f]">{book.title}</h3>
          <p className="mt-1 truncate text-xs text-stone-500">{book.author || 'Chưa rõ tác giả'}</p>
          <p className="mt-3 line-clamp-3 flex-1 text-xs leading-5 text-stone-500">
            {book.description || 'Chưa có phần giới thiệu cho cuốn sách này.'}
          </p>
        </div>
      </Link>
      <div className="mt-4 flex items-center justify-between gap-2 border-t border-stone-100 pt-3">
        <Link to={`/books/${book.id}`} className="text-[11px] font-semibold text-[#54705d] hover:text-[#314a39]">
          Xem chi tiết <span aria-hidden="true">→</span>
        </Link>
        <button type="button" onClick={() => onSummarize(book)} disabled={summarizing} className="inline-flex items-center gap-1.5 rounded-lg bg-[#edf3ed] px-2.5 py-2 text-[10px] font-bold text-[#3d624a] transition hover:bg-[#dfeade] disabled:cursor-wait disabled:opacity-60 sm:text-[11px]">
          <span aria-hidden="true">✦</span>Tóm tắt
        </button>
      </div>
    </article>
  )
}

export function HomePage() {
  const [books, setBooks] = useState<Book[]>(() => mockGetBooks({ pageSize: 20, sort: 'rating_desc' }).items)
  const [searchText, setSearchText] = useState('')
  const [activeCategory, setActiveCategory] = useState('Tất cả')
  const [assistantText, setAssistantText] = useState('')
  const [messages, setMessages] = useState<AssistantMessage[]>([])
  const [assistantError, setAssistantError] = useState('')
  const [assistantLoading, setAssistantLoading] = useState(false)
  const [summarizingId, setSummarizingId] = useState<string | number | null>(null)
  const assistantRef = useRef<HTMLElement | null>(null)
  const searchInputRef = useRef<HTMLInputElement | null>(null)
  const heroBooks = books.slice(0, 5)

  async function sendQuestion(prompt: string, book?: Book) {
    const question = prompt.trim()
    if (!question || assistantLoading) return

    setAssistantLoading(true)
    setAssistantError('')
    setSummarizingId(book?.id ?? null)
    setMessages((current) => [...current, { id: Date.now(), role: 'user', text: question }])
    setAssistantText('')
    assistantRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })

    try {
      const toBookContext = (item: Book) => ({
        title: item.title,
        authors: item.author ? [item.author] : [],
        description: item.description ?? '',
      })
      const response = await askBookAssistant({
        task: book ? 'SUMMARIZE' : 'RECOMMEND',
        prompt: question,
        book: book ? toBookContext(book) : undefined,
        catalog: book ? undefined : books.slice(0, 12).map(toBookContext),
      })
      setMessages((current) => [...current, { id: Date.now() + 1, role: 'assistant', text: response.answer }])
    } catch (error) {
      setAssistantError(getErrorMessage(error))
    } finally {
      setAssistantLoading(false)
      setSummarizingId(null)
    }
  }

  function submitQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const question = assistantText.trim()
    if (!question) return
    setAssistantText('')
    void sendQuestion(question)
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const query = searchText.trim()
    if (query) {
      setActiveCategory('')
      setBooks(mockGetBooks({ q: query, pageSize: 20, sort: 'rating_desc' }).items)
    }
  }

  function selectCategory(category: typeof categories[number]) {
    setActiveCategory(category.label)
    setSearchText('')
    setBooks(mockGetBooks({
      categoryId: category.id || undefined,
      pageSize: 20,
      sort: 'rating_desc',
    }).items)
  }

  return (
    <div className="space-y-12 pb-8">
      <section className="relative isolate overflow-hidden rounded-[24px] border border-[#d7e8e1] bg-[#effaf6] px-5 py-7 sm:px-8 sm:py-9 lg:px-12 lg:py-10">
        <div className="absolute -right-20 -top-24 -z-10 h-80 w-80 rounded-full bg-[#d9f0e9] blur-3xl" />
        <div className="absolute -bottom-28 left-1/3 -z-10 h-72 w-72 rounded-full bg-white/80 blur-3xl" />
        <div className="grid items-center gap-8 lg:grid-cols-[1fr_0.78fr]">
          <div className="max-w-2xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#c8e5dc] bg-white/75 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-[#16776e] sm:text-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-[#21a092]" />
              Không gian dành cho người yêu sách
            </div>
            <h1 className="font-serif text-4xl font-semibold leading-[1.13] tracking-tight text-[#173c3b] sm:text-5xl lg:text-[54px]">
              Tìm một cuốn sách.<br />
              <span className="italic text-[#16887e]">Mở ra thế giới mới.</span>
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-7 text-[#526c68] sm:text-base">
              Khám phá kệ sách trực tuyến, tìm theo chủ đề và trò chuyện cùng người bạn đồng hành AI để chọn cuốn sách phù hợp với bạn.
            </p>

            <form onSubmit={submitSearch} className="mt-6 flex max-w-xl items-center gap-2 rounded-xl border border-[#d5e6e1] bg-white p-1.5 shadow-[0_8px_24px_rgba(43,90,78,0.08)]">
              <svg viewBox="0 0 24 24" className="ml-2 h-5 w-5 shrink-0 text-[#63817b]" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="11" cy="11" r="7" /><path d="m16 16 4 4" /></svg>
              <input ref={searchInputRef} value={searchText} onChange={(event) => { setSearchText(event.target.value); setActiveCategory('') }} aria-label="Tìm trong danh mục sách" placeholder="Tìm tên sách, tác giả hoặc chủ đề..." className="min-w-0 flex-1 bg-transparent px-1 py-2 text-xs text-stone-800 outline-none placeholder:text-stone-400 sm:text-sm" />
              <button type="submit" className="shrink-0 rounded-lg bg-[#087f78] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#066a65] sm:px-5 sm:text-sm">Tìm sách</button>
            </form>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="mr-1 text-[11px] text-[#718680]">Tìm nhanh:</span>
              {categories.slice(1, 5).map((category) => (
                <button key={category.label} type="button" onClick={() => selectCategory(category)} className="rounded-full border border-[#cfe3dc] bg-white/75 px-3 py-1.5 text-[10px] font-medium text-[#47645e] transition hover:border-[#80b7a9] hover:bg-white sm:text-[11px]">
                  {category.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative mx-auto hidden h-[270px] w-full max-w-[430px] items-center justify-center lg:flex">
            <div className="absolute inset-3 rounded-[22px] bg-[#d5e9e1]" />
            <div className="absolute inset-x-7 bottom-9 h-4 rounded-full bg-[#77968b]/25 blur-md" />
            <div className="relative z-10 flex h-[220px] w-[90%] items-end justify-center gap-2 overflow-hidden rounded-t-[18px] border-b-[10px] border-[#8d7256] bg-[#b49a7b] px-5 pb-3 shadow-xl">
              {heroBooks.map((book, index) => (
                <div key={book.id} className="flex h-[150px] w-[17%] items-center justify-center rounded-sm bg-[#f5f1e8] p-1 shadow-md" style={{ transform: `rotate(${index % 2 ? 2 : -2}deg)` }}>
                  {book.coverUrl
                    ? <img src={book.coverUrl} alt="" className="h-full w-full object-cover" />
                    : <div className="flex h-full w-full items-center justify-center bg-[#e8eee8] px-1 text-center font-serif text-[9px] font-bold text-[#385643]">{book.title}</div>}
                </div>
              ))}
              <div className="absolute inset-x-0 bottom-0 h-3 bg-[#8d7256]" />
            </div>
            <div className="absolute right-0 top-2 z-20 rounded-xl border border-white/80 bg-white/90 px-4 py-3 shadow-lg backdrop-blur">
              <div className="font-serif text-sm italic text-[#28524b]">“Đọc để đi xa hơn”</div>
              <div className="mt-1 text-[9px] uppercase tracking-[0.16em] text-[#80958e]">Góc đọc của bạn</div>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Lối tắt" className="grid gap-3 sm:grid-cols-3">
        {[
          { icon: '⌕', title: 'Tìm sách nhanh', text: 'Theo tên sách, tác giả và chủ đề', action: () => { searchInputRef.current?.focus(); searchInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }) } },
          { icon: '♡', title: 'Sách yêu thích', text: 'Mở danh sách đọc cá nhân', href: '/wishlist' },
          { icon: '✦', title: 'Cố vấn sách AI', text: 'Nhận gợi ý đọc và tóm tắt', action: () => assistantRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }) },
        ].map((feature) => (
          feature.href ? (
            <Link key={feature.title} to={feature.href} className="group flex items-center gap-3 rounded-2xl border border-[#dfe8e3] bg-white px-4 py-4 text-left shadow-[0_4px_16px_rgba(47,54,42,0.035)] transition hover:-translate-y-0.5 hover:border-[#a9cec1] hover:shadow-md">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eaf5f0] text-lg font-bold text-[#17877c]">{feature.icon}</span>
              <span>
                <span className="block text-sm font-bold text-[#34473a]">{feature.title}</span>
                <span className="mt-1 block text-[11px] text-stone-500">{feature.text}</span>
              </span>
            </Link>
          ) : (
            <button key={feature.title} type="button" onClick={feature.action} className="group flex items-center gap-3 rounded-2xl border border-[#dfe8e3] bg-white px-4 py-4 text-left shadow-[0_4px_16px_rgba(47,54,42,0.035)] transition hover:-translate-y-0.5 hover:border-[#a9cec1] hover:shadow-md">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eaf5f0] text-lg font-bold text-[#17877c]">{feature.icon}</span>
              <span>
                <span className="block text-sm font-bold text-[#34473a]">{feature.title}</span>
                <span className="mt-1 block text-[11px] text-stone-500">{feature.text}</span>
              </span>
            </button>
          )
        ))}
      </section>

      <section aria-labelledby="book-shelf-heading">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#788878]">Kệ sách mở</p>
            <h2 id="book-shelf-heading" className="font-serif text-2xl font-semibold text-[#29382f] sm:text-3xl">
              {searchText ? `Kết quả: ${searchText}` : activeCategory && activeCategory !== 'Tất cả' ? `Sách ${activeCategory.toLocaleLowerCase()}` : 'Dạo quanh kệ sách'}
            </h2>
            <p className="mt-1 text-xs text-stone-500">
              Danh mục sách thư viện · {books.length} kết quả
            </p>
          </div>
          <Link to="/books" className="text-xs font-semibold text-[#54705d] hover:text-[#314a39]">Xem toàn bộ danh mục <span aria-hidden="true">→</span></Link>
        </div>

        <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
          {categories.map((category) => (
            <button
              key={category.label}
              type="button"
              onClick={() => selectCategory(category)}
              aria-pressed={activeCategory === category.label}
              className={`shrink-0 rounded-full border px-3.5 py-2 text-[11px] font-semibold transition ${activeCategory === category.label ? 'border-[#087f78] bg-[#087f78] text-white' : 'border-[#dfe8e3] bg-white text-stone-600 hover:border-[#80b7a9] hover:bg-[#f2f8f5]'}`}
            >
              {category.label}
            </button>
          ))}
        </div>

        {books.length ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
            {books.map((book) => (
              <BookCard key={book.id} book={book} onSummarize={(selectedBook) => void sendQuestion(`Hãy tóm tắt nội dung chính của cuốn “${selectedBook.title}” bằng tiếng Việt, dựa trên phần giới thiệu sách.`, selectedBook)} summarizing={assistantLoading && summarizingId === book.id} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#d7d1c5] bg-white px-6 py-12 text-center text-sm text-stone-500">Không tìm thấy sách phù hợp. Hãy thử từ khóa khác.</div>
        )}
      </section>

      <section id="book-assistant" ref={assistantRef} aria-labelledby="assistant-heading" className="scroll-mt-24 overflow-hidden rounded-[26px] border border-[#dce5d8] bg-[#f4f7f1] shadow-[0_12px_36px_rgba(54,73,55,0.06)]">
        <div className="grid lg:grid-cols-[0.8fr_1.2fr]">
          <div className="relative overflow-hidden bg-[#385643] p-6 text-white sm:p-8 lg:p-10">
            <div className="absolute -bottom-16 -right-10 h-48 w-48 rounded-full border-[28px] border-white/5" />
            <div className="relative">
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 text-2xl">✦</div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#c2d4bd]">Người bạn đồng hành</p>
              <h2 id="assistant-heading" className="mt-2 font-serif text-3xl font-semibold leading-tight sm:text-4xl">Cố vấn sách AI</h2>
              <p className="mt-4 max-w-sm text-sm leading-6 text-white/75">Nói cho mình biết bạn đang tìm điều gì. Mình có thể gợi ý sách trong kệ hoặc tóm tắt nội dung để bạn chọn dễ hơn.</p>
              <div className="mt-6 flex flex-wrap gap-2">
                {['Gợi ý sách dễ đọc', 'Sách về phát triển bản thân'].map((prompt) => (
                  <button key={prompt} type="button" disabled={assistantLoading} onClick={() => void sendQuestion(prompt)} className="rounded-full border border-white/25 px-3 py-2 text-[10px] font-medium text-white/90 transition hover:bg-white/10 disabled:opacity-50">
                    {prompt}
                  </button>
                ))}
              </div>
              <p className="mt-8 text-[10px] text-white/45">Câu trả lời do AI tạo và có thể chưa chính xác tuyệt đối.</p>
            </div>
          </div>

          <div className="flex min-h-[330px] flex-col bg-white p-5 sm:p-7">
            <div className="flex items-center gap-3 border-b border-stone-100 pb-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e9f0e6] text-lg text-[#47634e]">✦</div>
              <div>
                <h3 className="text-sm font-bold text-[#34473a]">Trò chuyện về sách</h3>
                <p className="text-[10px] text-stone-400">Được hỗ trợ bởi Gemini</p>
              </div>
              <span className="ml-auto text-[10px] text-stone-400">Hỏi về sách</span>
            </div>

            <div aria-live="polite" className="flex-1 space-y-3 overflow-y-auto py-4">
              {!messages.length && !assistantLoading && (
                <div className="max-w-[90%] rounded-2xl rounded-tl-sm bg-[#f2f5ef] px-4 py-3 text-xs leading-5 text-stone-600">
                  Xin chào! Bạn muốn tìm một cuốn sách theo chủ đề nào, hay muốn mình tóm tắt cuốn sách nào?
                </div>
              )}
              {messages.map((message) => (
                <div key={message.id} className={`max-w-[90%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-xs leading-5 ${message.role === 'user' ? 'ml-auto rounded-tr-sm bg-[#385643] text-white' : 'rounded-tl-sm bg-[#f2f5ef] text-stone-700'}`}>
                  {message.text}
                </div>
              ))}
              {assistantLoading && <div className="max-w-[90%] rounded-2xl rounded-tl-sm bg-[#f2f5ef] px-4 py-3 text-xs text-stone-500">Đang xem qua kệ sách…</div>}
              {assistantError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs leading-5 text-rose-700">{assistantError}</p>}
            </div>

            <form onSubmit={submitQuestion} className="flex items-center gap-2 rounded-xl border border-[#e2e7df] bg-[#fafbf9] p-2 focus-within:border-[#9caf98]">
              <input value={assistantText} onChange={(event) => setAssistantText(event.target.value)} maxLength={500} disabled={assistantLoading} aria-label="Hỏi cố vấn sách AI" placeholder="Ví dụ: Gợi ý sách về thói quen tốt..." className="min-w-0 flex-1 bg-transparent px-2 py-2 text-xs text-stone-700 outline-none placeholder:text-stone-400 sm:text-sm" />
              <button type="submit" disabled={assistantLoading || !assistantText.trim()} aria-label="Gửi câu hỏi" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#47634e] text-white transition hover:bg-[#354c3b] disabled:cursor-not-allowed disabled:opacity-45">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></svg>
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  )
}
