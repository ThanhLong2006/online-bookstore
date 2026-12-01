import { useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { askBookAssistant } from '../services/api/bookAssistant'
import { getLocalBookFallback, searchGoogleBooks } from '../services/api/googleBooks'
import type { GoogleBook } from '../services/api/googleBooks'

const categories = [
  { label: 'Văn học', query: 'subject:fiction' },
  { label: 'Kỹ năng sống', query: 'subject:self-help' },
  { label: 'Kinh doanh', query: 'subject:business' },
  { label: 'Khoa học & công nghệ', query: 'subject:computers' },
  { label: 'Thiếu nhi', query: 'subject:juvenile_fiction' },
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

function BookCover({ book }: { book: GoogleBook }) {
  return (
    <div className="relative flex aspect-[3/4] items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-amber-50 to-stone-100 p-3">
      {book.thumbnail ? (
        <img src={book.thumbnail} alt={`Bìa sách ${book.title}`} loading="lazy" className="h-full w-full rounded-md object-contain drop-shadow-lg" />
      ) : (
        <div className="flex h-[84%] w-[70%] flex-col justify-between rounded-r-lg bg-gradient-to-br from-[#365b49] to-[#1d3f32] p-3 text-center text-amber-50 shadow-xl">
          <span className="mx-auto mt-2 h-1 w-8 rounded-full bg-amber-200/70" />
          <span className="line-clamp-4 font-serif text-sm font-bold leading-relaxed">{book.title}</span>
          <span className="line-clamp-1 text-[9px] text-amber-100/70">{book.authors[0] ?? 'Thư viện'}</span>
        </div>
      )}
      {book.averageRating && (
        <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-1 text-[10px] font-semibold text-amber-700 shadow-sm">
          <span aria-hidden="true">★</span>{book.averageRating.toFixed(1)}
        </span>
      )}
    </div>
  )
}

function BookCard({ book, onSummarize, summarizing }: {
  book: GoogleBook
  onSummarize: (book: GoogleBook) => void
  summarizing: boolean
}) {
  return (
    <article className="group flex min-w-0 flex-col rounded-2xl border border-[#e9e3d8] bg-white p-3 shadow-[0_8px_24px_rgba(47,54,42,0.04)] transition hover:-translate-y-1 hover:shadow-[0_16px_30px_rgba(47,54,42,0.11)] sm:p-4">
      <BookCover book={book} />
      <div className="flex flex-1 flex-col pt-3">
        <h3 className="line-clamp-2 min-h-10 font-serif text-[15px] font-bold leading-5 text-[#29382f]">{book.title}</h3>
        <p className="mt-1 truncate text-xs text-stone-500">{book.authors.join(', ') || 'Chưa rõ tác giả'}</p>
        <p className="mt-3 line-clamp-3 flex-1 text-xs leading-5 text-stone-500">
          {book.description || 'Chưa có phần giới thiệu cho cuốn sách này.'}
        </p>
        <div className="mt-4 flex items-center justify-between gap-2 border-t border-stone-100 pt-3">
          {book.previewLink ? (
            <a href={book.previewLink} target="_blank" rel="noreferrer" className="text-[11px] font-semibold text-[#54705d] hover:text-[#314a39]">
              Xem sách <span aria-hidden="true">↗</span>
            </a>
          ) : <span className="text-[11px] text-stone-400">Sách tham khảo</span>}
          <button type="button" onClick={() => onSummarize(book)} disabled={summarizing} className="inline-flex items-center gap-1.5 rounded-lg bg-[#edf3ed] px-2.5 py-2 text-[10px] font-bold text-[#3d624a] transition hover:bg-[#dfeade] disabled:cursor-wait disabled:opacity-60 sm:text-[11px]">
            <span aria-hidden="true">✦</span>Tóm tắt
          </button>
        </div>
      </div>
    </article>
  )
}

export function HomePage() {
  const [books, setBooks] = useState<GoogleBook[]>([])
  const [searchText, setSearchText] = useState('')
  const [assistantText, setAssistantText] = useState('')
  const [messages, setMessages] = useState<AssistantMessage[]>([])
  const [booksLoading, setBooksLoading] = useState(true)
  const [booksError, setBooksError] = useState('')
  const [assistantError, setAssistantError] = useState('')
  const [assistantLoading, setAssistantLoading] = useState(false)
  const [summarizingId, setSummarizingId] = useState<string | null>(null)
  const requestRef = useRef<AbortController | null>(null)
  const assistantRef = useRef<HTMLElement | null>(null)

  const loadBooks = useCallback(async (query: string) => {
    requestRef.current?.abort()
    const controller = new AbortController()
    requestRef.current = controller
    setBooksLoading(true)
    setBooksError('')
    try {
      const results = await searchGoogleBooks(query, controller.signal)
      setBooks(results)
    } catch (error) {
      if (!controller.signal.aborted) {
        const fallbackBooks = getLocalBookFallback(query)
        setBooks(fallbackBooks)
        setBooksError(
          fallbackBooks.length
            ? `${getErrorMessage(error)} Đang hiển thị danh sách sách mẫu của SachStore.`
            : getErrorMessage(error),
        )
      }
    } finally {
      if (!controller.signal.aborted) setBooksLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadBooks('subject:fiction')
    return () => requestRef.current?.abort()
  }, [loadBooks])

  async function sendQuestion(prompt: string, book?: GoogleBook) {
    const question = prompt.trim()
    if (!question || assistantLoading) return

    setAssistantLoading(true)
    setAssistantError('')
    setSummarizingId(book?.id ?? null)
    setMessages((current) => [...current, { id: Date.now(), role: 'user', text: question }])
    setAssistantText('')
    assistantRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })

    try {
      const response = await askBookAssistant({
        task: book ? 'SUMMARIZE' : 'RECOMMEND',
        prompt: question,
        book,
        catalog: book ? undefined : books.slice(0, 12),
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
    if (query) void loadBooks(query)
  }

  return (
    <div className="space-y-12 pb-8">
      <section className="relative isolate overflow-hidden rounded-[28px] bg-[#e9eee5] px-6 py-9 sm:px-10 sm:py-12 lg:px-14 lg:py-14">
        <div className="absolute -right-20 -top-24 -z-10 h-80 w-80 rounded-full bg-[#d2dfd0] blur-2xl" />
        <div className="absolute -bottom-28 right-40 -z-10 h-72 w-72 rounded-full bg-[#f7e7cb]/80 blur-3xl" />
        <div className="grid items-center gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#cad7c7] bg-white/65 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.17em] text-[#45634d] sm:text-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-[#608568]" />
              Không gian dành cho người yêu sách
            </div>
            <h1 className="font-serif text-4xl font-semibold leading-[1.13] tracking-tight text-[#263a2d] sm:text-5xl lg:text-[58px]">
              Tìm một cuốn sách.<br />
              <span className="italic text-[#64806a]">Mở ra thế giới mới.</span>
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-7 text-[#58675a] sm:text-base">
              Khám phá kệ sách trực tuyến, tìm theo chủ đề và trò chuyện cùng người bạn đồng hành AI để chọn cuốn sách phù hợp với bạn.
            </p>

            <form onSubmit={submitSearch} className="mt-7 flex max-w-xl items-center gap-2 rounded-2xl border border-[#dce3d8] bg-white p-2 shadow-[0_8px_24px_rgba(43,57,43,0.08)]">
              <svg viewBox="0 0 24 24" className="ml-2 h-5 w-5 shrink-0 text-[#738477]" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="11" cy="11" r="7" /><path d="m16 16 4 4" /></svg>
              <input value={searchText} onChange={(event) => setSearchText(event.target.value)} aria-label="Tìm sách trên Google Books" placeholder="Tìm tên sách, tác giả hoặc chủ đề..." className="min-w-0 flex-1 bg-transparent px-1 py-2 text-xs text-stone-800 outline-none placeholder:text-stone-400 sm:text-sm" />
              <button type="submit" disabled={booksLoading} className="shrink-0 rounded-xl bg-[#47634e] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#354c3b] disabled:opacity-60 sm:px-5 sm:text-sm">Tìm sách</button>
            </form>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="mr-1 text-[11px] text-[#788378]">Khám phá:</span>
              {categories.slice(0, 4).map((category) => (
                <button key={category.query} type="button" onClick={() => { setSearchText(category.label); void loadBooks(category.query) }} className="rounded-full border border-[#d3ddd1] bg-white/65 px-3 py-1.5 text-[10px] font-medium text-[#526653] transition hover:border-[#9eb29d] hover:bg-white sm:text-[11px]">
                  {category.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative mx-auto hidden h-[310px] w-full max-w-[390px] items-end justify-center lg:flex">
            <div className="absolute bottom-8 h-4 w-full rounded-[50%] bg-[#aab9a4]/40 blur-md" />
            <div className="relative z-10 flex h-[240px] w-full items-end justify-center gap-3 rounded-t-2xl border-b-[14px] border-[#765b40] bg-[#987756] px-7 pb-3 shadow-xl">
              {[
                ['#526b57', 'Văn học'],
                ['#ba7950', 'Tư duy'],
                ['#64788a', 'Khoa học'],
                ['#d3b678', 'Thiếu nhi'],
                ['#536d60', 'Lịch sử'],
              ].map(([color, label]) => (
                <div key={label} className="flex h-[190px] w-12 items-center justify-center rounded-r-md border-l-4 border-white/15 px-1 shadow-md sm:w-14" style={{ backgroundColor: color }}>
                  <span className="font-serif text-[10px] font-semibold tracking-wide text-white/90 [writing-mode:vertical-rl]">{label}</span>
                </div>
              ))}
            </div>
            <div className="absolute right-4 top-4 rounded-2xl border border-white/70 bg-white/70 px-4 py-3 shadow-lg backdrop-blur">
              <div className="font-serif text-sm italic text-[#435849]">“Đọc để đi xa hơn”</div>
              <div className="mt-1 text-[9px] uppercase tracking-[0.16em] text-[#809080]">Góc đọc của bạn</div>
            </div>
            <div className="absolute left-0 top-16 h-16 w-16 rounded-full bg-[#f3d9ae]/80 blur-xl" />
          </div>
        </div>
      </section>

      <section aria-labelledby="book-shelf-heading">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#788878]">Kệ sách mở</p>
            <h2 id="book-shelf-heading" className="font-serif text-2xl font-semibold text-[#29382f] sm:text-3xl">
              {searchText ? `Kết quả: ${searchText}` : 'Dạo quanh kệ sách'}
            </h2>
            <p className="mt-1 text-xs text-stone-500">{booksError && books.length ? 'Danh sách sách mẫu của SachStore' : 'Sách được tìm trực tiếp từ Google Books'}</p>
          </div>
          <Link to="/books" className="text-xs font-semibold text-[#54705d] hover:text-[#314a39]">Xem danh mục cửa hàng <span aria-hidden="true">→</span></Link>
        </div>

        <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
          {categories.map((category) => (
            <button key={category.query} type="button" onClick={() => { setSearchText(category.label); void loadBooks(category.query) }} className="shrink-0 rounded-full border border-[#e5dfd4] bg-white px-3.5 py-2 text-[11px] font-medium text-stone-600 transition hover:border-[#9eb29d] hover:bg-[#f4f7f2]">
              {category.label}
            </button>
          ))}
        </div>

        {booksError && (
          <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <span>{booksError}</span>
            <button type="button" onClick={() => void loadBooks(searchText.trim() || 'subject:fiction')} className="font-semibold underline underline-offset-2">Thử lại</button>
          </div>
        )}

        {booksLoading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: 10 }).map((_, index) => <div key={index} className="aspect-[3/5] animate-pulse rounded-2xl bg-[#e9e5dd]" />)}
          </div>
        ) : books.length ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
            {books.map((book) => (
              <BookCard key={book.id} book={book} onSummarize={(selectedBook) => void sendQuestion(`Hãy tóm tắt nội dung chính của cuốn “${selectedBook.title}” bằng tiếng Việt, dựa trên phần giới thiệu sách.`, selectedBook)} summarizing={assistantLoading && summarizingId === book.id} />
            ))}
          </div>
        ) : !booksError && (
          <div className="rounded-2xl border border-dashed border-[#d7d1c5] bg-white px-6 py-12 text-center text-sm text-stone-500">Không tìm thấy sách phù hợp. Hãy thử từ khóa khác.</div>
        )}
      </section>

      <section ref={assistantRef} aria-labelledby="assistant-heading" className="scroll-mt-24 overflow-hidden rounded-[26px] border border-[#dce5d8] bg-[#f4f7f1] shadow-[0_12px_36px_rgba(54,73,55,0.06)]">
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
