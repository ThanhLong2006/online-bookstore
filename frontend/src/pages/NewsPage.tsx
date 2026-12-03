import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { mockGetNews } from '../services/api/mockData'

const NEWS_CATEGORIES = [
  { id: 'Tất cả', name: 'Tất cả' },
  { id: 'Sự kiện', name: 'Sự kiện thư viện' },
  { id: 'Chuyển đổi số', name: 'Quản lý & Thư viện số' },
  { id: 'Cẩm nang', name: 'Cẩm nang đọc sách' },
  { id: 'Sách mới', name: 'Đầu sách mới' },
]

const LIBRARY_VIDEOS = [
  {
    youtubeId: 'WReIR8b-yLk',
    title: 'Thư viện Quốc gia Việt Nam tổ chức Ngày Sách và Văn hóa đọc',
    channel: 'Kênh Văn hóa đọc & Thư viện',
    duration: 'Tin sự kiện thư viện',
  },
  {
    youtubeId: 'OWdG8Tfz5bY',
    title: 'Suy nghĩ về sách, văn hóa đọc và vai trò của thư viện hiện đại',
    channel: 'Bảo tàng - Thư viện tỉnh Bà Rịa - Vũng Tàu',
    duration: 'Chuyên đề thư viện',
  },
  {
    youtubeId: '7xaBjzVLryA',
    title: 'Mô hình hệ thống phần mềm quản lý thư viện, độc giả & mượn trả sách',
    channel: 'Tài liệu tham khảo quản lý thư viện',
    duration: 'Nghiệp vụ quản lý',
  },
]

export function NewsPage() {
  const allNews = mockGetNews()
  const [activeTab, setActiveTab] = useState<string>('Tất cả')
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null)

  const filteredNews = useMemo(() => {
    if (activeTab === 'Tất cả') return allNews
    return allNews.filter((n) => n.tag === activeTab)
  }, [activeTab, allNews])

  const featured = filteredNews[0]
  const restNews = filteredNews.slice(1)

  return (
    <div className="mx-auto max-w-6xl space-y-10 pb-10">
      {/* Header gọn gàng chuẩn tạp chí thư viện */}
      <section className="relative overflow-hidden rounded-3xl border border-[#dfe6dc] bg-[#2a3f31] px-6 py-10 text-white shadow-sm sm:px-10 sm:py-12">
        <img
          src="https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=1600&q=80"
          alt="Không gian Thư viện Tri Thức"
          className="absolute inset-0 h-full w-full object-cover opacity-25"
        />
        <div className="relative z-10 max-w-2xl space-y-2.5">
          <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-100">
            Bản tin Thư viện Tri Thức
          </span>
          <h1 className="font-serif text-3xl font-bold tracking-tight sm:text-4xl">
            Tin tức, Chuyển đổi số &amp; Văn hóa đọc
          </h1>
          <p className="text-xs leading-relaxed text-white/85 sm:text-sm">
            Cập nhật thông tin quản lý thư viện số, đầu sách mới biên mục, cẩm nang đọc hiệu quả và các video chuyên đề chọn lọc.
          </p>
        </div>
      </section>

      {/* Bộ lọc danh mục */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5e8e1] pb-4">
        <div className="flex flex-wrap items-center gap-2">
          {NEWS_CATEGORIES.map((cat) => {
            const isActive = activeTab === cat.id
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveTab(cat.id)}
                className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${
                  isActive
                    ? 'border-[#405940] bg-[#405940] text-white shadow-sm'
                    : 'border-[#dfe6dc] bg-white text-slate-600 hover:border-[#9eb79c] hover:bg-[#f7faf6]'
                }`}
              >
                {cat.name}
              </button>
            )
          })}
        </div>
        <span className="text-xs text-slate-500">{filteredNews.length} bài viết</span>
      </div>

      {/* Bài viết tiêu điểm + Lưới bài viết */}
      {featured ? (
        <div className="space-y-8">
          <Link
            to={`/news/${featured.id}`}
            className="group grid overflow-hidden rounded-3xl border border-[#dfe6dc] bg-white shadow-sm transition hover:shadow-md lg:grid-cols-[1.15fr_1fr]"
          >
            <div className="aspect-[16/10] lg:aspect-auto lg:h-full overflow-hidden bg-[#f2f5ef]">
              <img
                src={featured.coverUrl}
                alt={featured.title}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="flex flex-col justify-center p-6 sm:p-8">
              <div className="flex items-center gap-2.5 text-xs">
                <span className="rounded-full bg-[#edf3ed] px-2.5 py-1 text-[10px] font-bold text-[#3d624a]">
                  {featured.tag}
                </span>
                <span className="text-slate-400 font-medium">{featured.date}</span>
              </div>
              <h2 className="mt-3 font-serif text-xl font-bold leading-snug text-[#25362b] group-hover:text-[#405940] sm:text-2xl">
                {featured.title}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {featured.excerpt}
              </p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#5F7F60]">
                Đọc bài viết <span aria-hidden="true">→</span>
              </span>
            </div>
          </Link>

          {restNews.length > 0 && (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {restNews.map((n) => (
                <Link
                  key={n.id}
                  to={`/news/${n.id}`}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[#e3e9e0] bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-[#f2f5ef]">
                    <img
                      src={n.coverUrl}
                      alt={n.title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      loading="lazy"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-[#edf3ed] px-2.5 py-0.5 text-[10px] font-bold text-[#3d624a]">
                        {n.tag}
                      </span>
                      <span className="text-[11px] font-medium text-slate-400">{n.date}</span>
                    </div>
                    <h3 className="mt-3 line-clamp-2 font-serif text-base font-bold leading-snug text-[#29382f] group-hover:text-[#405940]">
                      {n.title}
                    </h3>
                    <p className="mt-2 line-clamp-2 flex-1 text-xs leading-relaxed text-slate-500">
                      {n.excerpt}
                    </p>
                    <div className="mt-4 border-t border-slate-100 pt-3 text-xs font-bold text-[#5F7F60]">
                      Xem chi tiết →
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center text-sm text-slate-500">
          Chưa có bài viết nào thuộc danh mục này.
        </div>
      )}

      {/* Video chuyên đề về Quản lý thư viện & Văn hóa đọc */}
      <section aria-labelledby="news-videos-heading" className="space-y-5 border-t border-[#e5e8e1] pt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#5F7F60]">Video tư liệu &amp; Chuyên đề</p>
            <h2 id="news-videos-heading" className="mt-1 font-serif text-2xl font-bold text-[#25362b]">
              Video về Quản lý Thư viện &amp; Văn hóa đọc
            </h2>
          </div>
          <a
            href="https://www.youtube.com/@baotangthuvienbrvt"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-semibold text-[#5F7F60] hover:underline"
          >
            Xem thêm trên YouTube ↗
          </a>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {LIBRARY_VIDEOS.map((video) => {
            const isPlaying = playingVideoId === video.youtubeId
            return (
              <article
                key={video.youtubeId}
                className="flex flex-col overflow-hidden rounded-2xl border border-[#e3e9e0] bg-white shadow-sm"
              >
                <div className="relative aspect-video w-full bg-slate-900">
                  {isPlaying ? (
                    <iframe
                      src={`https://www.youtube.com/embed/${video.youtubeId}?autoplay=1`}
                      title={video.title}
                      className="h-full w-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPlayingVideoId(video.youtubeId)}
                      aria-label={`Phát video: ${video.title}`}
                      className="group relative block h-full w-full text-left"
                    >
                      <img
                        src={`https://i.ytimg.com/vi/${video.youtubeId}/hqdefault.jpg`}
                        alt={video.title}
                        loading="lazy"
                        className="h-full w-full object-cover opacity-90 transition group-hover:scale-105 group-hover:opacity-100"
                      />
                      <span className="absolute inset-0 flex items-center justify-center bg-black/25 transition group-hover:bg-black/35">
                        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/95 text-[#195432] shadow-lg transition group-hover:scale-110">
                          <svg viewBox="0 0 24 24" className="ml-0.5 h-5 w-5 fill-current">
                            <path d="M8 5v14l11-7z" />
                          </svg>
                        </span>
                      </span>
                    </button>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#5F7F60]">
                    {video.duration}
                  </span>
                  <h3 className="mt-1.5 line-clamp-2 text-sm font-bold leading-snug text-[#29382f]">
                    {video.title}
                  </h3>
                  <div className="mt-auto flex items-center justify-between gap-2 pt-3 text-[11px] text-slate-500">
                    <span className="truncate">{video.channel}</span>
                    <a
                      href={`https://www.youtube.com/watch?v=${video.youtubeId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 font-semibold text-[#5F7F60] hover:underline"
                    >
                      YouTube ↗
                    </a>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      </section>
    </div>
  )
}
