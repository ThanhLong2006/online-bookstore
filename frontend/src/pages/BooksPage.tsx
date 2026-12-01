import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BookCard } from '../components/books/BookCard'
import { SearchBar } from '../components/ui/SearchBar'
import { getBooks } from '../services/api/books'
import { getCategories } from '../services/api/categories'
import { mockBooks } from '../services/api/mockData'
import type { Book, Category } from '../types/book'

type SortOption = 'newest' | 'title_asc' | 'rating_desc'

const sortOptions: { id: SortOption; label: string }[] = [
  { id: 'newest', label: 'Mới cập nhật' },
  { id: 'title_asc', label: 'Tên A–Z' },
  { id: 'rating_desc', label: 'Đánh giá cao' },
]

export function BooksPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const q = searchParams.get('q') ?? ''
  const page = Number(searchParams.get('page') ?? '1') || 1
  const categoryId = searchParams.get('categoryId') ?? ''
  const sortParam = searchParams.get('sort')
  const sort: SortOption = sortOptions.some((option) => option.id === sortParam)
    ? sortParam as SortOption
    : 'newest'
  const pageSize = Number(searchParams.get('pageSize') ?? '12') || 12
  const [searchTerm, setSearchTerm] = useState(q)
  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState<Book[]>([])
  const [total, setTotal] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [categories, setCategories] = useState<Category[]>([])

  useEffect(() => {
    setSearchTerm(q)
  }, [q])

  useEffect(() => {
    const controller = new AbortController()
    let mounted = true
    setLoading(true)
    setError(null)

    getBooks(
      {
        q,
        page,
        pageSize,
        sort,
        categoryId: categoryId || undefined,
      },
      controller.signal,
    )
      .then((result) => {
        if (!mounted) return
        setItems(result.items ?? [])
        setTotal(result.total ?? 0)
      })
      .catch((cause: unknown) => {
        if (!mounted || controller.signal.aborted) return
        setError(cause instanceof Error ? cause.message : 'Không tải được danh sách sách.')
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })

    return () => {
      mounted = false
      controller.abort()
    }
  }, [categoryId, page, pageSize, q, sort])

  useEffect(() => {
    const controller = new AbortController()
    let mounted = true
    getCategories(controller.signal)
      .then((result) => {
        if (mounted) setCategories(result ?? [])
      })
      .catch(() => {
        if (mounted) setCategories([])
      })

    return () => {
      mounted = false
      controller.abort()
    }
  }, [])

  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const activeCategory = categories.find((category) => String(category.id) === categoryId)
  const recommendations = useMemo(
    () => mockBooks.filter((book) => !categoryId || String(book.category?.id) !== categoryId).slice(0, 5),
    [categoryId],
  )

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    next.delete('page')
    setSearchParams(next)
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setParam('q', searchTerm.trim())
  }

  function clearFilters() {
    const next = new URLSearchParams(searchParams)
    for (const key of ['categoryId', 'minPrice', 'maxPrice', 'sort', 'page', 'pageSize', 'q']) {
      next.delete(key)
    }
    setSearchTerm('')
    setSearchParams(next)
  }

  const renderPagination = () => {
    if (totalPages <= 1) return null

    const start = Math.max(1, Math.min(page - 2, totalPages - 4))
    const end = Math.min(totalPages, start + 4)
    const pages = Array.from({ length: end - start + 1 }, (_, index) => start + index)

    return (
      <nav className="flex items-center justify-center gap-2 pt-2" aria-label="Phân trang danh sách sách">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => setParam('page', String(page - 1))}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#e4e9e0] bg-white text-sm font-semibold text-[#46584a] transition hover:border-[#9caf98] disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          aria-label="Trang trước"
        >
          ←
        </button>
        {pages.map((pageNumber) => (
          <button
            key={pageNumber}
            type="button"
            onClick={() => setParam('page', String(pageNumber))}
            aria-current={pageNumber === page ? 'page' : undefined}
            className={[
              'h-10 min-w-10 rounded-xl px-3 text-sm font-semibold transition',
              pageNumber === page
                ? 'bg-[#385643] text-white shadow-sm'
                : 'border border-[#e4e9e0] bg-white text-[#46584a] hover:border-[#9caf98] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200',
            ].join(' ')}
          >
            {pageNumber}
          </button>
        ))}
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => setParam('page', String(page + 1))}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#e4e9e0] bg-white text-sm font-semibold text-[#46584a] transition hover:border-[#9caf98] disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          aria-label="Trang sau"
        >
          →
        </button>
      </nav>
    )
  }

  return (
    <div className="space-y-8 pb-8">
      <section className="relative isolate overflow-hidden rounded-[28px] border border-[#dce5d8] bg-gradient-to-br from-[#eef3e9] via-[#f7f8f2] to-[#f7ecdc] px-5 py-8 sm:px-8 sm:py-10 lg:px-12 lg:py-12 dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-[#26382e]">
        <div className="absolute -right-20 -top-24 -z-10 h-72 w-72 rounded-full bg-[#d2dfd0]/60 blur-3xl dark:bg-emerald-900/20" />
        <div className="absolute -bottom-28 right-1/4 -z-10 h-64 w-64 rounded-full bg-[#f3dfc1]/60 blur-3xl dark:bg-amber-900/10" />
        <div className="relative max-w-3xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#cad7c7] bg-white/70 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.17em] text-[#45634d] sm:text-xs dark:border-slate-700 dark:bg-slate-800/70 dark:text-emerald-200">
            <span className="h-1.5 w-1.5 rounded-full bg-[#608568]" />
            Thư viện sách SachStore
          </div>
          <h1 className="font-serif text-3xl font-semibold leading-tight tracking-tight text-[#29382f] sm:text-4xl lg:text-5xl dark:text-white">
            Mỗi cuốn sách,<br className="hidden sm:block" /> một hành trình mới.
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-[#58675a] sm:text-base dark:text-slate-300">
            Khám phá những cuốn sách hay, tìm hiểu nội dung, tác giả và chủ đề phù hợp với bạn.
          </p>
          <div className="mt-6 max-w-2xl">
            <SearchBar
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              onSubmit={handleSearchSubmit}
              placeholder="Tìm tên sách, tác giả hoặc chủ đề..."
            />
          </div>
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute bottom-0 right-8 hidden h-36 items-end gap-2 opacity-70 lg:flex">
          <span className="h-24 w-10 rounded-t-lg border-l-4 border-white/20 bg-[#b88762] shadow-lg" />
          <span className="h-32 w-12 rounded-t-lg border-l-4 border-white/20 bg-[#536b58] shadow-lg" />
          <span className="h-28 w-10 rounded-t-lg border-l-4 border-white/20 bg-[#d2b778] shadow-lg" />
          <span className="h-36 w-12 rounded-t-lg border-l-4 border-white/20 bg-[#788b91] shadow-lg" />
        </div>
      </section>

      <section aria-labelledby="categories-heading" className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#788878] dark:text-slate-400">Chọn theo sở thích</p>
            <h2 id="categories-heading" className="mt-1 font-serif text-xl font-semibold text-[#29382f] dark:text-white">Danh mục nổi bật</h2>
          </div>
          <span className="hidden text-xs text-stone-500 sm:block dark:text-slate-400">Tìm cảm hứng đọc tiếp theo</span>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-2">
          <CategoryChip label="Tất cả thể loại" selected={!categoryId} onClick={() => setParam('categoryId', '')} />
          {categories.map((category) => (
            <CategoryChip
              key={String(category.id)}
              label={category.name}
              selected={String(category.id) === categoryId}
              onClick={() => setParam('categoryId', String(category.id))}
            />
          ))}
        </div>
      </section>

      <section aria-labelledby="catalog-heading" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#788878] dark:text-slate-400">Danh mục thư viện</p>
            <h2 id="catalog-heading" className="mt-1 font-serif text-2xl font-semibold text-[#29382f] sm:text-3xl dark:text-white">
              {q ? 'Kết quả tìm kiếm' : activeCategory?.name ?? 'Tất cả sách'}
            </h2>
            <p className="mt-1 text-xs text-stone-500 dark:text-slate-400">
              {total > 0 ? `Đang giới thiệu ${Math.min((page - 1) * pageSize + 1, total)}–${Math.min(page * pageSize, total)} trong ${total} cuốn sách` : 'Khám phá những cuốn sách dành riêng cho bạn'}
            </p>
          </div>
          <span className="rounded-full bg-[#edf3ed] px-3 py-1.5 text-xs font-semibold text-[#49644f] dark:bg-slate-800 dark:text-emerald-200">
            {total} cuốn sách
          </span>
        </div>

        <div className="flex flex-col gap-4 rounded-2xl border border-[#e5e9e1] bg-white p-4 shadow-[0_6px_20px_rgba(47,54,42,0.04)] sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs font-medium text-stone-500 dark:text-slate-400">Sắp xếp:</span>
            {sortOptions.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setParam('sort', option.id)}
                aria-pressed={sort === option.id}
                className={[
                  'rounded-full px-3 py-2 text-xs font-semibold transition',
                  sort === option.id
                    ? 'bg-[#385643] text-white shadow-sm'
                    : 'bg-[#f4f6f1] text-[#526653] hover:bg-[#e9eee5] dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700',
                ].join(' ')}
              >
                {option.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="page-size" className="sr-only">Số sách trên mỗi trang</label>
            <select
              id="page-size"
              value={String(pageSize)}
              onChange={(event) => setParam('pageSize', event.target.value)}
              className="rounded-xl border border-[#e5e9e1] bg-white px-3 py-2 text-xs font-semibold text-[#526653] outline-none transition focus:border-[#9caf98] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              <option value="12">12 sách</option>
              <option value="24">24 sách</option>
              <option value="36">36 sách</option>
            </select>
          </div>
        </div>

        {error && (
          <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: Math.min(pageSize, 8) }).map((_, index) => (
              <div key={index} className="aspect-[3/5] animate-pulse rounded-2xl border border-[#e5e9e1] bg-white dark:border-slate-800 dark:bg-slate-900" />
            ))}
          </div>
        ) : items.length ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4" aria-live="polite">
            {items.map((book) => <BookCard key={String(book.id)} book={book} variant="library" />)}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-[#d7dfd2] bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-slate-900">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#edf3ed] text-2xl text-[#47634e] dark:bg-slate-800 dark:text-emerald-200" aria-hidden="true">⌕</span>
            <h3 className="mt-4 font-serif text-xl font-semibold text-[#29382f] dark:text-white">Chưa tìm thấy sách phù hợp</h3>
            <p className="mt-2 text-sm text-stone-500 dark:text-slate-400">Thử đổi từ khóa hoặc xóa bớt bộ lọc nhé.</p>
            <button type="button" onClick={clearFilters} className="mt-5 rounded-xl bg-[#385643] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#2f4b39]">
              Xem toàn bộ thư viện
            </button>
          </div>
        )}

        {renderPagination()}
      </section>

      {recommendations.length > 0 && (
        <section aria-labelledby="recommendations-heading" className="space-y-4 rounded-[26px] border border-[#dce5d8] bg-[#f3f6f0] p-5 sm:p-7 dark:border-slate-800 dark:bg-slate-900/70">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#788878] dark:text-slate-400">Đọc thêm mỗi ngày</p>
              <h2 id="recommendations-heading" className="mt-1 font-serif text-xl font-semibold text-[#29382f] sm:text-2xl dark:text-white">Có thể bạn sẽ thích</h2>
            </div>
            <span aria-hidden="true" className="text-xl text-[#608568]">✦</span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
            {recommendations.map((book) => <BookCard key={`recommendation-${book.id}`} book={book} variant="library" />)}
          </div>
        </section>
      )}
    </div>
  )
}

function CategoryChip({ label, selected, onClick }: { label: string; selected: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={[
        'shrink-0 rounded-full border px-4 py-2.5 text-xs font-semibold transition',
        selected
          ? 'border-[#385643] bg-[#385643] text-white shadow-sm'
          : 'border-[#e5e9e1] bg-white text-[#526653] hover:border-[#9caf98] hover:bg-[#f4f7f2] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800',
      ].join(' ')}
    >
      {label}
    </button>
  )
}
