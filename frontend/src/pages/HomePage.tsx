import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { askBookAssistant } from '../services/api/bookAssistant'
import { mockGetBooks } from '../services/api/mockData'
import type { Book } from '../types/book'

const HOME_BOOK_LIMIT = 8

const categories = [
  { label: 'Tất cả', id: '' },
  { label: 'Văn học', id: 'fiction' },
  { label: 'Kỹ năng sống', id: 'self-help' },
  { label: 'Kinh doanh', id: 'business' },
  { label: 'Công nghệ', id: 'tech' },
  { label: 'Thiếu nhi', id: 'kids' },
]

type BannerSlide = {
  id: string
  imageUrl: string
  alt: string
  type: 'full-art' | 'overlay'
  badge?: string
  meta?: string
  title?: string
  subtitle?: string
  ctaLabel?: string
  ctaTo?: string
  ctaAction?: 'toro'
}

const bannerSlides: BannerSlide[] = [
  {
    id: 'banner-main',
    imageUrl: '/tri-thuc-banner.png',
    alt: 'Thư viện Tri Thức — Nơi tri thức hội tụ, lan tỏa những giá trị tốt đẹp.',
    type: 'full-art',
    ctaTo: '/books',
  },
  {
    id: 'banner-catalog',
    imageUrl: '/tri-thuc-banner-2.jpg',
    alt: 'Không gian đọc và kho sách chọn lọc tại Thư viện Tri Thức',
    type: 'overlay',
    badge: 'KHO SÁCH CHỌN LỌC',
    meta: '30+ đầu sách • 8 chuyên mục • Mở cửa 8:00 – 21:00',
    title: 'Kho sách đa lĩnh vực sẵn sàng cho bạn',
    subtitle: 'Tra cứu nhanh theo chủ đề, xem mô tả chi tiết và lưu ngay những đầu sách muốn đọc.',
    ctaLabel: 'Khám phá kho sách',
    ctaTo: '/books',
  },
  {
    id: 'banner-toro',
    imageUrl: '/tri-thuc-banner-3.jpg',
    alt: 'Trợ lý đọc sách Toro đồng hành cùng độc giả tại Thư viện Tri Thức',
    type: 'overlay',
    badge: 'TRỢ LÝ ĐỌC SÁCH TORO',
    meta: 'Gợi ý theo sở thích • Tóm tắt ý chính tức thì',
    title: 'Chọn sách đúng gu cùng Toro',
    subtitle: 'Nhờ Toro gợi ý đầu sách phù hợp mục tiêu đọc hoặc tóm tắt trọng tâm trước khi mượn.',
    ctaLabel: 'Trò chuyện với Toro',
    ctaAction: 'toro',
  },
]

const libraryHighlights = [
  { value: '30+', label: 'Đầu sách tuyển chọn', detail: 'Văn học, công nghệ, kinh tế & kỹ năng' },
  { value: '08', label: 'Chủ đề chuyên sâu', detail: 'Phân loại khoa học, dễ dàng tra cứu' },
  { value: '14 ngày', label: 'Chu kỳ mượn chuẩn', detail: 'Quy trình mượn trả rõ ràng, minh bạch' },
  { value: '24/7', label: 'Trợ lý AI Toro', detail: 'Gợi ý và tóm tắt sách tức thì' },
]

const whyChooseItems = [
  {
    tag: 'Kho sách chọn lọc',
    title: 'Nguồn sách bản quyền & biên mục chuẩn',
    description: 'Mỗi đầu sách đều đầy đủ thông tin tác giả, nhà xuất bản, năm phát hành và tóm tắt rõ ràng.',
    imageUrl: '/why-choose-1.jpg',
    imageAlt: 'Kệ sách được phân loại gọn gàng tại Thư viện Tri Thức',
  },
  {
    tag: 'Đồng hành cùng Toro',
    title: 'Gợi ý & tóm tắt sách thông minh',
    description: 'Trợ lý AI Toro hỗ trợ tìm sách đúng chủ đề quan tâm và tóm tắt nhanh ý chính trước khi mượn.',
    imageUrl: '/why-choose-2.jpg',
    imageAlt: 'Robot trợ lý Toro hỗ trợ độc giả chọn sách trên bàn đọc',
  },
  {
    tag: 'Quy trình minh bạch',
    title: 'Quản lý mượn – trả trực quan',
    description: 'Kiểm soát thời hạn 14 ngày, lịch sử mượn trả và tình trạng từng bản sách rõ ràng, đúng hẹn.',
    imageUrl: '/why-choose-3.jpg',
    imageAlt: 'Quầy thủ thư với thẻ đọc sách và lịch theo dõi mượn trả',
  },
  {
    tag: 'Trải nghiệm đọc mở',
    title: 'Không gian đọc sáng thoáng, thân thiện',
    description: 'Giao diện dịu mắt, lưu danh sách sách yêu thích và cập nhật tin tức văn hóa đọc mỗi tuần.',
    imageUrl: '/why-choose-4.jpg',
    imageAlt: 'Không gian phòng đọc tràn ngập ánh sáng tự nhiên và cây xanh',
  },
]

const partnerBrands = [
  {
    id: 'nxbtre',
    name: 'NXB Trẻ',
    tag: 'Văn học & Kỹ năng',
    logoUrl: '/partners/nxbtre.png',
    roundedLogo: false,
  },
  {
    id: 'kimdong',
    name: 'NXB Kim Đồng',
    tag: 'Thiếu nhi & Giáo dục',
    logoUrl: '/partners/kimdong.png',
    roundedLogo: false,
  },
  {
    id: 'nhanam',
    name: 'Nhã Nam',
    tag: 'Văn học chọn lọc',
    logoUrl: '/partners/nhanam.png',
    roundedLogo: false,
  },
  {
    id: 'alphabooks',
    name: 'Alpha Books',
    tag: 'Kinh tế & Quản trị',
    logoUrl: '/partners/alphabooks.png',
    roundedLogo: false,
  },
  {
    id: 'nxbgd',
    name: 'NXB Giáo Dục VN',
    tag: 'Học thuật & Tham khảo',
    logoUrl: '/partners/nxbgd.png',
    roundedLogo: false,
  },
  {
    id: 'firstnews',
    name: 'First News',
    tag: 'Phát triển bản thân',
    logoUrl: '/partners/firstnews.jpg',
    roundedLogo: true,
  },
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

function ToroAvatar({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const cls = size === 'lg' ? 'h-14 w-14' : size === 'sm' ? 'h-8 w-8' : 'h-10 w-10'
  return (
    <div className={`${cls} shrink-0 rounded-2xl bg-gradient-to-br from-[#6f9372] to-[#3f5d47] p-1.5 shadow-md ring-2 ring-white/25 flex items-center justify-center`}>
      <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
        <line x1="32" y1="6" x2="32" y2="14" stroke="#e4efe2" strokeWidth="4" strokeLinecap="round" />
        <circle cx="32" cy="6" r="3.5" fill="#d9f99d" />
        <rect x="12" y="14" width="40" height="34" rx="14" fill="#f7faf5" />
        <rect x="18" y="21" width="28" height="17" rx="8" fill="#2c4333" />
        <circle cx="26" cy="29.5" r="3.2" fill="#86efac" />
        <circle cx="38" cy="29.5" r="3.2" fill="#86efac" />
        <path d="M27 34.5c2.2 1.8 7.8 1.8 10 0" fill="none" stroke="#86efac" strokeWidth="2.2" strokeLinecap="round" />
        <rect x="6" y="25" width="6" height="12" rx="3" fill="#cfe0cc" />
        <rect x="52" y="25" width="6" height="12" rx="3" fill="#cfe0cc" />
        <path d="M20 51c0-3 5-5 12-5s12 2 12 5v5H20v-5z" fill="#e6f0e3" />
      </svg>
    </div>
  )
}

function BookCover({ book }: { book: Book }) {
  const [imgError, setImgError] = useState(false)

  return (
    <div className="relative flex aspect-[3/4] items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-amber-50 to-stone-100 p-3">
      {book.coverUrl && !imgError ? (
        <img
          src={book.coverUrl}
          alt={`Bìa sách ${book.title}`}
          loading="lazy"
          onError={() => setImgError(true)}
          className="h-full w-full rounded-md object-contain drop-shadow-lg"
        />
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
          <p className="mt-3 line-clamp-2 flex-1 text-xs leading-5 text-stone-500">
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
  const [activeSlide, setActiveSlide] = useState(0)
  const [bannerPaused, setBannerPaused] = useState(false)
  const [books, setBooks] = useState<Book[]>(() => mockGetBooks({ pageSize: HOME_BOOK_LIMIT, sort: 'rating_desc' }).items)
  const [activeCategory, setActiveCategory] = useState('Tất cả')
  const [assistantText, setAssistantText] = useState('')
  const [messages, setMessages] = useState<AssistantMessage[]>([])
  const [assistantError, setAssistantError] = useState('')
  const [assistantLoading, setAssistantLoading] = useState(false)
  const [summarizingId, setSummarizingId] = useState<string | number | null>(null)
  const assistantRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (bannerPaused) return
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % bannerSlides.length)
    }, 2000)
    return () => window.clearInterval(timer)
  }, [bannerPaused])

  function prevSlide() {
    setActiveSlide((prev) => (prev - 1 + bannerSlides.length) % bannerSlides.length)
  }

  function nextSlide() {
    setActiveSlide((prev) => (prev + 1) % bannerSlides.length)
  }

  function scrollToToro() {
    assistantRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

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
        categoryName: item.category?.name,
        rating: item.rating,
      })
      const catalogSource = mockGetBooks({ pageSize: 20, sort: 'rating_desc' }).items
      const response = await askBookAssistant({
        task: book ? 'SUMMARIZE' : 'RECOMMEND',
        prompt: question,
        book: book ? toBookContext(book) : undefined,
        catalog: book ? undefined : catalogSource.map(toBookContext),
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

  function selectCategory(category: typeof categories[number]) {
    setActiveCategory(category.label)
    setBooks(mockGetBooks({
      categoryId: category.id || undefined,
      pageSize: HOME_BOOK_LIMIT,
      sort: 'rating_desc',
    }).items)
  }

  return (
    <div className="space-y-12 pb-8">
      {/* 1. 3-Banner Carousel (2s auto-rotate + Left/Right controls) */}
      <section
        aria-label="Banner Thư viện Tri Thức"
        onMouseEnter={() => setBannerPaused(true)}
        onMouseLeave={() => setBannerPaused(false)}
        className="relative overflow-hidden rounded-[26px] border border-[#dce4d9] bg-[#f6f5ed] shadow-[0_14px_34px_rgba(47,54,42,0.08)]"
      >
        <div
          className="flex transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${activeSlide * 100}%)` }}
        >
          {bannerSlides.map((slide) => (
            <div key={slide.id} className="relative h-[220px] w-full shrink-0 overflow-hidden sm:h-[280px] lg:h-[320px]">
              {slide.type === 'full-art' ? (
                <Link to={slide.ctaTo ?? '/books'} aria-label={slide.alt} className="block h-full w-full bg-[#f6f5ed]">
                  <img
                    src={slide.imageUrl}
                    alt={slide.alt}
                    className="h-full w-full object-cover object-center sm:object-contain"
                  />
                </Link>
              ) : (
                <div className="relative h-full w-full">
                  <img
                    src={slide.imageUrl}
                    alt={slide.alt}
                    className="h-full w-full object-cover object-right sm:object-center"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#f6f5ed] via-[#f6f5ed]/90 to-transparent sm:via-[#f6f5ed]/70" />
                  <div className="absolute inset-0 flex items-center px-12 sm:px-16 lg:px-20">
                    <div className="max-w-lg space-y-2 sm:space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        {slide.badge && (
                          <span className="inline-flex items-center rounded-full bg-[#e3ede3] px-3 py-1 text-[10px] font-extrabold tracking-widest text-[#195432]">
                            {slide.badge}
                          </span>
                        )}
                        {slide.meta && (
                          <span className="hidden text-[11px] font-semibold text-[#47634e] lg:inline">
                            {slide.meta}
                          </span>
                        )}
                      </div>
                      <h2 className="font-serif text-xl font-bold leading-tight text-[#19422a] sm:text-3xl lg:text-[34px]">
                        {slide.title}
                      </h2>
                      <p className="hidden text-xs leading-relaxed text-[#42594a] sm:block sm:text-sm">
                        {slide.subtitle}
                      </p>
                      <div className="pt-1">
                        {slide.ctaAction === 'toro' ? (
                          <button
                            type="button"
                            onClick={scrollToToro}
                            className="inline-flex items-center gap-2 rounded-full bg-[#195432] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#123f25] sm:text-sm"
                          >
                            {slide.ctaLabel} <span aria-hidden="true">→</span>
                          </button>
                        ) : (
                          <Link
                            to={slide.ctaTo ?? '/books'}
                            className="inline-flex items-center gap-2 rounded-full bg-[#195432] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#123f25] sm:text-sm"
                          >
                            {slide.ctaLabel} <span aria-hidden="true">→</span>
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Left / Right navigation buttons */}
        <button
          type="button"
          onClick={prevSlide}
          aria-label="Banner trước"
          className="absolute left-2.5 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#d6e0d4] bg-white/95 text-[#264933] shadow-md backdrop-blur-sm transition hover:scale-105 hover:bg-white sm:left-4 sm:h-10 sm:w-10"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>

        <button
          type="button"
          onClick={nextSlide}
          aria-label="Banner tiếp theo"
          className="absolute right-2.5 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#d6e0d4] bg-white/95 text-[#264933] shadow-md backdrop-blur-sm transition hover:scale-105 hover:bg-white sm:right-4 sm:h-10 sm:w-10"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m9 18 6-6-6-6" />
          </svg>
        </button>

        {/* Indicator dots */}
        <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full bg-white/90 px-3 py-1.5 backdrop-blur-sm shadow-sm">
          {bannerSlides.map((slide, index) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => setActiveSlide(index)}
              aria-label={`Chuyển đến banner ${index + 1}`}
              aria-current={activeSlide === index}
              className={`h-2 rounded-full transition-all ${activeSlide === index ? 'w-6 bg-[#195432]' : 'w-2 bg-[#b8c6b8] hover:bg-[#7d987e]'}`}
            />
          ))}
        </div>
      </section>

      {/* 2. Giới thiệu về Thư viện Tri Thức */}
      <section aria-labelledby="about-library-heading" className="rounded-[26px] border border-[#dfe6dc] bg-white p-6 shadow-[0_8px_28px_rgba(47,54,42,0.04)] sm:p-8 lg:p-10">
        <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#edf3ed] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#3d624a]">
              Về Thư viện Tri Thức
            </span>
            <h1 id="about-library-heading" className="font-serif text-2xl font-bold leading-snug text-[#25362b] sm:text-3xl">
              Không gian tri thức mở — kết nối độc giả với hàng nghìn trang sách giá trị
            </h1>
            <p className="text-sm leading-7 text-stone-600">
              <strong className="text-[#2e4937]">Thư viện Tri Thức</strong> được xây dựng nhằm giúp bạn đọc dễ dàng tìm kiếm, khám phá và mượn đọc những đầu sách chất lượng thuộc đa dạng lĩnh vực từ văn học kinh điển, kỹ năng phát triển bản thân đến công nghệ và kinh tế.
            </p>
            <p className="text-sm leading-7 text-stone-600">
              Không chỉ dừng ở việc lưu trữ danh mục, nền tảng còn tích hợp <strong className="text-[#2e4937]">trợ lý AI Toro</strong> giúp bạn chọn nhanh cuốn sách phù hợp tâm trạng, tóm tắt trọng tâm trước khi đọc và quản lý hành trình đọc sách cá nhân trọn vẹn.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/books"
                className="inline-flex items-center gap-2 rounded-xl bg-[#5F7F60] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#405940]"
              >
                Khám phá kho sách <span aria-hidden="true">→</span>
              </Link>
              <button
                type="button"
                onClick={scrollToToro}
                className="inline-flex items-center gap-2 rounded-xl border border-[#cfdcd0] bg-[#f7faf6] px-5 py-2.5 text-sm font-semibold text-[#35553f] transition hover:bg-[#edf3ed]"
              >
                Gặp trợ lý Toro
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {libraryHighlights.map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-[#e5ebe2] bg-[#f9fbf8] p-4 transition hover:border-[#b7cbb7] hover:bg-white sm:p-5"
              >
                <div className="font-serif text-2xl font-bold text-[#31543d] sm:text-3xl">{item.value}</div>
                <div className="mt-1 text-xs font-bold text-[#29382f] sm:text-sm">{item.label}</div>
                <p className="mt-1 text-[11px] leading-relaxed text-stone-500">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Dạo quanh kệ sách (gọn gàng 8 đầu sách nổi bật) */}
      <section aria-labelledby="book-shelf-heading">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#788878]">Kệ sách nổi bật</p>
            <h2 id="book-shelf-heading" className="font-serif text-2xl font-semibold text-[#29382f] sm:text-3xl">
              {activeCategory && activeCategory !== 'Tất cả' ? `Sách ${activeCategory.toLocaleLowerCase()}` : 'Dạo quanh kệ sách'}
            </h2>
            <p className="mt-1 text-xs text-stone-500">
              Hiển thị {books.length} đầu sách tiêu biểu · xem thêm trong danh mục đầy đủ
            </p>
          </div>
          <Link to="/books" className="text-xs font-semibold text-[#54705d] hover:text-[#314a39]">
            Xem toàn bộ danh mục <span aria-hidden="true">→</span>
          </Link>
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
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {books.map((book) => (
              <BookCard
                key={book.id}
                book={book}
                onSummarize={(selectedBook) =>
                  void sendQuestion(
                    `Hãy tóm tắt nội dung chính của cuốn “${selectedBook.title}” bằng tiếng Việt, dựa trên phần giới thiệu sách.`,
                    selectedBook,
                  )
                }
                summarizing={assistantLoading && summarizingId === book.id}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#d7d1c5] bg-white px-6 py-12 text-center text-sm text-stone-500">
            Chưa có sách thuộc danh mục này.
          </div>
        )}
      </section>

      {/* 4. Robot AI Toro */}
      <section
        id="toro-assistant"
        ref={assistantRef}
        aria-labelledby="toro-heading"
        className="scroll-mt-24 overflow-hidden rounded-[26px] border border-[#dce4d9] bg-[#f8f7f4] shadow-[0_12px_36px_rgba(54,73,55,0.06)]"
      >
        <div className="grid lg:grid-cols-[0.82fr_1.18fr]">
          {/* Left panel: Toro Robot Showcase */}
          <div className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#3e5245] to-[#2c3c32] p-6 text-white sm:p-8 lg:p-10">
            <div className="pointer-events-none absolute -bottom-16 -right-10 h-48 w-48 rounded-full border-[28px] border-white/5" />
            <div className="pointer-events-none absolute -top-12 -left-12 h-36 w-36 rounded-full bg-white/5 blur-2xl" />

            <div className="relative space-y-5">
              <div className="flex items-center gap-4">
                <ToroAvatar size="lg" />
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#d4ead2]">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                    Trợ lý thư viện
                  </span>
                  <h2 id="toro-heading" className="mt-1 font-serif text-3xl font-bold leading-tight">
                    Robot AI Toro
                  </h2>
                </div>
              </div>

              <p className="max-w-sm text-sm leading-6 text-white/85">
                Xin chào, mình là <strong className="text-white">Toro</strong>! Hãy nói cho mình biết chủ đề bạn thích hoặc chọn bất kỳ đầu sách nào trên kệ — mình sẽ gợi ý và tóm tắt nhanh ý chính giúp bạn.
              </p>

              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#c2d4bd]">Gợi ý hỏi nhanh:</p>
                <div className="flex flex-wrap gap-2">
                  {[
                    'Gợi ý sách dễ đọc',
                    'Sách phát triển bản thân',
                    'Sách công nghệ nổi bật',
                    'Giờ mở cửa thư viện',
                  ].map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={assistantLoading}
                      onClick={() => void sendQuestion(prompt)}
                      className="rounded-full border border-white/25 bg-white/5 px-3 py-1.5 text-[11px] font-medium text-white/95 transition hover:bg-white/15 disabled:opacity-50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right panel: Toro Chatbox */}
          <div className="flex min-h-[360px] flex-col bg-white p-5 sm:p-7">
            <div className="flex items-center gap-3 border-b border-stone-100 pb-4">
              <ToroAvatar size="sm" />
              <div>
                <h3 className="text-sm font-bold text-[#29382f]">Toro</h3>
                <p className="flex items-center gap-1.5 text-[11px] text-emerald-700 font-medium">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Đang trực tuyến · Sẵn sàng gợi ý sách
                </p>
              </div>
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => { setMessages([]); setAssistantError('') }}
                  className="ml-auto rounded-lg border border-stone-200 px-2.5 py-1 text-[11px] font-semibold text-stone-500 transition hover:bg-stone-50 hover:text-stone-700"
                >
                  Làm mới
                </button>
              )}
            </div>

            <div aria-live="polite" className="flex-1 max-h-[300px] space-y-3 overflow-y-auto py-4 pr-1">
              {!messages.length && !assistantLoading && (
                <div className="flex items-start gap-2.5">
                  <ToroAvatar size="sm" />
                  <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-[#f2f6ef] px-4 py-3 text-xs leading-6 text-stone-700">
                    Chào bạn! Mình là <strong>Toro</strong>. Bạn đang muốn tìm sách theo thể loại nào, hay muốn mình tóm tắt nội dung một cuốn sách trên kệ?
                  </div>
                </div>
              )}

              {messages.map((message) =>
                message.role === 'user' ? (
                  <div key={message.id} className="ml-auto max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-tr-sm bg-[#3e5245] px-4 py-3 text-xs leading-6 text-white">
                    {message.text}
                  </div>
                ) : (
                  <div key={message.id} className="flex items-start gap-2.5">
                    <ToroAvatar size="sm" />
                    <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-tl-sm bg-[#f2f6ef] px-4 py-3 text-xs leading-6 text-stone-700">
                      {message.text}
                    </div>
                  </div>
                ),
              )}

              {assistantLoading && (
                <div className="flex items-start gap-2.5">
                  <ToroAvatar size="sm" />
                  <div className="rounded-2xl rounded-tl-sm bg-[#f2f6ef] px-4 py-3 text-xs text-stone-500">
                    Toro đang tìm thông tin trên kệ sách…
                  </div>
                </div>
              )}

              {assistantError && (
                <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs leading-5 text-rose-700">
                  {assistantError}
                </p>
              )}
            </div>

            <form onSubmit={submitQuestion} className="mt-2 flex items-center gap-2 rounded-xl border border-[#dce4d9] bg-[#fafbf9] p-2 focus-within:border-[#5F7F60]">
              <input
                value={assistantText}
                onChange={(event) => setAssistantText(event.target.value)}
                maxLength={500}
                disabled={assistantLoading}
                aria-label="Nhắn cho trợ lý Toro"
                placeholder="Nhắn cho Toro: Gợi ý sách về thói quen tốt..."
                className="min-w-0 flex-1 bg-transparent px-2 py-2 text-xs text-stone-700 outline-none placeholder:text-stone-400 sm:text-sm"
              />
              <button
                type="submit"
                disabled={assistantLoading || !assistantText.trim()}
                aria-label="Gửi cho Toro"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#47634e] text-white transition hover:bg-[#354c3b] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m22 2-7 20-4-9-9-4Z" />
                  <path d="M22 2 11 13" />
                </svg>
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* 5. Tại sao lựa chọn chúng tôi (kèm hình ảnh thực tế từng hạng mục) */}
      <section aria-labelledby="why-choose-heading" className="space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#5F7F60]">Giá trị cốt lõi</p>
          <h2 id="why-choose-heading" className="font-serif text-2xl font-bold text-[#25362b] sm:text-3xl">
            Tại sao lựa chọn Thư viện Tri Thức?
          </h2>
          <p className="text-xs sm:text-sm text-stone-500 leading-relaxed">
            Chúng tôi kết hợp kho sách tinh tuyển với công nghệ tra cứu hiện đại để việc đọc trở nên nhẹ nhàng và hiệu quả mỗi ngày.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {whyChooseItems.map((item) => (
            <article
              key={item.title}
              className="group overflow-hidden rounded-2xl border border-[#e3e9e0] bg-white shadow-[0_6px_20px_rgba(47,54,42,0.035)] transition hover:-translate-y-0.5 hover:border-[#b9ccb8] hover:shadow-md flex flex-col"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#f4f6f1]">
                <img
                  src={item.imageUrl}
                  alt={item.imageAlt}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold text-[#2f523a] shadow-sm backdrop-blur-sm">
                  {item.tag}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-4 sm:p-5">
                <h3 className="text-sm font-bold leading-snug text-[#29382f]">{item.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-stone-500">{item.description}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 6. Đối tác & Nhà xuất bản đồng hành (Logo thương hiệu thực tế) */}
      <section aria-labelledby="partners-heading" className="rounded-[26px] border border-[#e3e9e0] bg-white p-6 shadow-[0_6px_24px_rgba(47,54,42,0.035)] sm:p-8">
        <div className="mb-6 flex flex-col items-center justify-between gap-2 text-center sm:flex-row sm:text-left">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#788878]">Mạng lưới liên kết</p>
            <h2 id="partners-heading" className="mt-1 font-serif text-xl font-bold text-[#25362b] sm:text-2xl">
              Đối tác &amp; Nhà xuất bản đồng hành
            </h2>
          </div>
          <p className="text-xs text-stone-500">Hợp tác trực tiếp cùng các nhà xuất bản &amp; đơn vị phát hành uy tín</p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {partnerBrands.map((partner) => (
            <div
              key={partner.id}
              className="group flex flex-col items-center justify-between rounded-2xl border border-[#ebeae2] bg-[#fafaf7] px-3 py-4 text-center transition hover:border-[#bfd0be] hover:bg-white hover:shadow-sm"
            >
              <div className="flex h-14 w-full items-center justify-center rounded-xl bg-white px-2.5 py-2 border border-[#f0efe8]">
                <img
                  src={partner.logoUrl}
                  alt={`Logo ${partner.name}`}
                  loading="lazy"
                  className={`max-h-10 w-auto max-w-full object-contain transition group-hover:scale-105 ${partner.roundedLogo ? 'rounded-md' : ''}`}
                />
              </div>
              <div className="mt-3">
                <div className="text-xs font-extrabold tracking-tight text-[#29382f]">{partner.name}</div>
                <div className="mt-0.5 text-[10px] text-stone-500">{partner.tag}</div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
