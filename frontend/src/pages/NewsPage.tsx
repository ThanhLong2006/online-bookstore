import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { mockGetNews } from '../services/api/mockData'

const NEWS_CATEGORIES = [
  { id: 'Tất cả', name: 'Tất cả' },
  { id: 'Khai trương', name: 'Khai trương Chi nhánh' },
  { id: 'Sự kiện', name: 'Sự kiện nổi bật' },
  { id: 'Sách mới', name: 'Giới thiệu sách mới' },
  { id: 'Cộng đồng', name: 'Hoạt động cộng đồng' },
  { id: 'Tin nội bộ', name: 'Tin nội bộ Tri thức' },
  { id: 'Cẩm nang', name: 'Cẩm nang độc giả' },
]

export function NewsPage() {
  const allNews = mockGetNews()
  const [activeTab, setActiveTab] = useState<string>('Tất cả')
  const [currentPage, setCurrentPage] = useState<number>(1)

  const itemsPerPage = 6

  // Filter news based on selected category tag
  const filteredNews = useMemo(() => {
    if (activeTab === 'Tất cả') return allNews
    return allNews.filter((n) => n.tag === activeTab)
  }, [activeTab, allNews])

  const totalPages = Math.max(1, Math.ceil(filteredNews.length / itemsPerPage))

  // Paged news items
  const pagedNews = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage
    return filteredNews.slice(start, start + itemsPerPage)
  }, [filteredNews, currentPage])

  const tagColors: Record<string, { bg: string; text: string; border: string }> = {
    'Thông báo': { bg: 'bg-sage-50/80', text: 'text-sage-700', border: 'border-sage-200' },
    'Tin tức': { bg: 'bg-sage-50/80', text: 'text-sage-700', border: 'border-sage-200' },
    'Khuyến mãi': { bg: 'bg-sage-50/80', text: 'text-sage-700', border: 'border-sage-200' },
    'Khai trương': { bg: 'bg-sage-50/80', text: 'text-sage-700', border: 'border-sage-200' },
    'Sự kiện': { bg: 'bg-sage-50/80', text: 'text-sage-700', border: 'border-sage-200' },
    'Sách mới': { bg: 'bg-sage-50/80', text: 'text-sage-700', border: 'border-sage-200' },
    'Cộng đồng': { bg: 'bg-sage-50/80', text: 'text-sage-700', border: 'border-sage-200' },
    'Tin nội bộ': { bg: 'bg-sage-50/80', text: 'text-sage-700', border: 'border-sage-200' },
    'Cẩm nang': { bg: 'bg-sage-50/80', text: 'text-sage-700', border: 'border-sage-200' },
  }

  const renderPagination = () => {
    if (totalPages <= 1) return null
    return (
      <div className="flex items-center justify-center gap-1.5 py-6 border-t border-slate-100">
        <button
          disabled={currentPage <= 1}
          onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
          className="h-8 w-8 rounded border border-[#E6E6E6] bg-white text-xs font-bold text-slate-700 disabled:opacity-40 hover:border-[#5F7F60] hover:bg-sage-50"
        >
          &lt;
        </button>
        {Array.from({ length: totalPages }).map((_, i) => {
          const p = i + 1
          const isActive = p === currentPage
          return (
            <button
              key={p}
              onClick={() => setCurrentPage(p)}
              className={`h-8 w-8 rounded border text-xs font-bold transition ${
                isActive
                  ? 'bg-[#5F7F60] border-[#5F7F60] text-white shadow-sm'
                  : 'bg-white border-[#E6E6E6] text-slate-700 hover:border-[#5F7F60] hover:bg-sage-50'
              }`}
            >
              {p}
            </button>
          )
        })}
        <button
          disabled={currentPage >= totalPages}
          onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
          className="h-8 w-8 rounded border border-[#E6E6E6] bg-white text-xs font-bold text-slate-700 disabled:opacity-40 hover:border-[#5F7F60] hover:bg-sage-50"
        >
          &gt;
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* 1. Hero Cover Banner resembling the screenshot */}
      <div className="relative overflow-hidden rounded-2xl h-[220px] sm:h-[260px] flex items-center justify-center text-center text-white shadow-sm">
        <img 
          src="https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=1600&q=80" 
          alt="News & Events Banner"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#405940]/45 to-[#405940]/70" />
        
        <div className="relative z-10 space-y-2.5 px-6">
          <h1 className="text-2.5xl font-black tracking-tight sm:text-4xl uppercase">Tin tức & Sự kiện</h1>
          <p className="text-xs sm:text-sm text-white/90 font-medium max-w-xl mx-auto leading-relaxed">
            Kết nối tri thức – Đồng hành cùng văn hóa đọc. Theo dõi các hoạt động cộng đồng, sự kiện ký tặng và cẩm nang bổ ích tại Tri thức.
          </p>
        </div>
      </div>

      {/* 2. Horizontal Menu Category Filters (Fahasa style) */}
      <div className="rounded-xl border border-[#E6E6E6] bg-white p-3 shadow-sm overflow-x-auto scrollbar-none">
        <div className="flex items-center gap-1.5 min-w-max">
          {NEWS_CATEGORIES.map((cat) => {
            const isActive = activeTab === cat.id
            return (
              <button
                key={cat.id}
                onClick={() => {
                  setActiveTab(cat.id)
                  setCurrentPage(1) // Reset page
                }}
                className={`h-9 px-4 rounded-lg text-xs font-bold transition-all border ${
                  isActive
                    ? 'bg-[#5F7F60] border-[#5F7F60] text-white shadow-sm'
                    : 'border-transparent text-slate-700 hover:bg-sage-50 hover:text-sage-800'
                }`}
              >
                {cat.name}
              </button>
            )
          })}
        </div>
      </div>

      {/* 3. Grid of News Cards */}
      {filteredNews.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <span className="text-4xl">🔍</span>
          <h3 className="mt-4 text-base font-bold text-slate-900">Không tìm thấy tin tức nào</h3>
          <p className="mt-1 text-xs text-slate-500">Chưa có bài viết nào thuộc danh mục này.</p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {pagedNews.map((n) => (
              <Link
                key={n.id}
                to={`/news/${n.id}`}
                className="group flex flex-col overflow-hidden rounded-xl border border-[#E6E6E6] bg-white shadow-[0_2px_4px_rgba(0,0,0,0.06)] transition-all duration-300 hover:-translate-y-1 hover:shadow-md"
              >
                <div className="aspect-[16/10] overflow-hidden bg-[#F3F5EF]">
                  <img
                    src={n.coverUrl}
                    alt={n.title}
                    className="h-full w-full object-cover transition duration-550 group-hover:scale-103"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="flex flex-col flex-1 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${tagColors[n.tag]?.bg} ${tagColors[n.tag]?.text} ${tagColors[n.tag]?.border}`}>
                      {n.tag}
                    </span>
                    <span className="text-xs text-slate-450 font-semibold">{n.date}</span>
                  </div>
                  <h3 className="line-clamp-2 text-sm font-bold text-slate-900 group-hover:text-sage-800 transition-colors leading-snug">
                    {n.title}
                  </h3>
                  <p className="line-clamp-3 text-xs text-slate-500 leading-relaxed flex-1">
                    {n.excerpt}
                  </p>
                  <div className="pt-2.5 flex items-center gap-1.5 text-xs font-bold text-[#5F7F60]">
                    Xem chi tiết <span className="transition-transform group-hover:translate-x-1">→</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {/* 4. Numeric Pagination at the bottom */}
          {renderPagination()}
        </div>
      )}

    </div>
  )
}
