import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { BookCard } from '../components/books/BookCard'
import { getBook } from '../services/api/books'
import type { Book } from '../types/book'
import { useWishlist } from '../contexts/WishlistContext'
import { mockGetRelatedBooks } from '../services/api/mockData'

export function BookDetailPage() {
  const { id } = useParams()
  const [loading, setLoading] = useState(true)
  const [book, setBook] = useState<Book | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [related, setRelated] = useState<Book[]>([])
  const { has: hasWish, toggle: toggleWish } = useWishlist()

  const wished = book ? hasWish(book.id) : false

  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    let mounted = true
    setLoading(true)
    setError(null)

    getBook(id, controller.signal)
      .then((result) => {
        if (!mounted) return
        setBook(result)
        setRelated(mockGetRelatedBooks(result, 5))
      })
      .catch((cause: unknown) => {
        if (!mounted || controller.signal.aborted) return
        setError(cause instanceof Error ? cause.message : 'Không tải được thông tin sách.')
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })

    return () => {
      mounted = false
      controller.abort()
    }
  }, [id])

  if (loading) {
    return (
      <div className="grid gap-6 md:grid-cols-[minmax(240px,360px)_1fr]">
        <div className="aspect-[3/4] animate-pulse rounded-3xl bg-[#e9eee5] dark:bg-slate-800" />
        <div className="space-y-3">
          <div className="h-7 w-3/4 animate-pulse rounded bg-[#e9eee5] dark:bg-slate-800" />
          <div className="h-4 w-1/2 animate-pulse rounded bg-[#e9eee5] dark:bg-slate-800" />
          <div className="h-24 w-full animate-pulse rounded bg-[#e9eee5] dark:bg-slate-800" />
        </div>
      </div>
    )
  }

  if (error) {
    return <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">{error}</div>
  }

  if (!book) {
    return <div className="rounded-2xl border border-[#e5e9e1] bg-white p-6 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">Không tìm thấy sách.</div>
  }

  return (
    <div className="space-y-8">
      <Link to="/books" className="inline-flex items-center gap-2 text-sm font-semibold text-[#47634e] transition hover:text-[#29382f] dark:text-emerald-300 dark:hover:text-emerald-200">
        <span aria-hidden="true">←</span> Quay lại thư viện
      </Link>

      <section className="grid gap-6 overflow-hidden rounded-[28px] border border-[#dce5d8] bg-white p-4 shadow-[0_12px_36px_rgba(54,73,55,0.06)] sm:p-6 md:grid-cols-[minmax(240px,360px)_1fr] md:gap-8 lg:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-center overflow-hidden rounded-2xl bg-[#f3f5ef] p-5 dark:bg-slate-800">
          <img
            src={book.coverUrl || 'https://covers.openlibrary.org/b/id/8225266-L.jpg'}
            alt={`Bìa sách ${book.title}`}
            className="max-h-[520px] w-full rounded-lg object-contain drop-shadow-lg"
            referrerPolicy="no-referrer"
          />
        </div>

        <div className="flex flex-col py-1 md:py-3">
          <div className="inline-flex w-fit items-center rounded-full bg-[#edf3ed] px-3 py-1 text-xs font-semibold text-[#47634e] dark:bg-slate-800 dark:text-emerald-200">
            {book.category?.name ?? 'Sách tham khảo'}
          </div>
          <h1 className="mt-4 font-serif text-3xl font-semibold leading-tight text-[#29382f] sm:text-4xl dark:text-white">{book.title}</h1>
          <p className="mt-2 text-sm text-stone-500 dark:text-slate-400">Tác giả: <span className="font-semibold text-stone-700 dark:text-slate-200">{book.author ?? 'Đang cập nhật'}</span></p>

          {typeof book.rating === 'number' && (
            <div className="mt-4 flex items-center gap-2 text-sm">
              <span className="text-amber-500" aria-label={`${book.rating} trên 5 sao`}>★</span>
              <span className="font-semibold text-[#29382f] dark:text-slate-200">{book.rating.toFixed(1)}</span>
              {book.ratingCount ? <span className="text-stone-400">({book.ratingCount.toLocaleString('vi-VN')} lượt đánh giá)</span> : null}
            </div>
          )}

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Spec label="Nhà xuất bản" value={book.publisher ?? 'Đang cập nhật'} />
            <Spec label="Năm xuất bản" value={typeof book.year === 'number' ? String(book.year) : 'Đang cập nhật'} />
            <Spec label="Số trang" value={typeof book.pages === 'number' ? String(book.pages) : 'Đang cập nhật'} />
          </div>

          <div className="mt-6 rounded-2xl bg-[#f5f7f2] p-5 dark:bg-slate-800/70">
            <h2 className="font-serif text-lg font-semibold text-[#29382f] dark:text-white">Giới thiệu sách</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-7 text-stone-600 dark:text-slate-300">
              {book.description ?? 'Chưa có phần giới thiệu cho cuốn sách này.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => toggleWish(book)}
            aria-pressed={wished}
            className="mt-6 inline-flex w-fit items-center gap-2 rounded-xl border border-[#cad7c7] px-4 py-2.5 text-sm font-semibold text-[#47634e] transition hover:bg-[#f4f7f2] dark:border-slate-700 dark:text-emerald-200 dark:hover:bg-slate-800"
          >
            <span aria-hidden="true">{wished ? '♥' : '♡'}</span>
            {wished ? 'Đã lưu vào danh sách đọc' : 'Lưu vào danh sách đọc'}
          </button>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#788878] dark:text-slate-400">Khám phá thêm</p>
            <h2 className="mt-1 font-serif text-xl font-semibold text-[#29382f] sm:text-2xl dark:text-white">Sách cùng thể loại</h2>
          </div>
          <Link
            to={book.category?.id ? `/books?categoryId=${encodeURIComponent(String(book.category.id))}` : '/books'}
            className="text-xs font-semibold text-[#47634e] hover:underline dark:text-emerald-300"
          >
            Xem thể loại <span aria-hidden="true">→</span>
          </Link>
        </div>

        {related.length ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
            {related.map((relatedBook) => (
              <BookCard key={String(relatedBook.id)} book={relatedBook} variant="library" />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#d7dfd2] bg-white p-5 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
            Chưa có gợi ý cho thể loại này.
          </div>
        )}
      </section>
    </div>
  )
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[#e5e9e1] bg-[#fafbf9] p-3 text-sm dark:border-slate-700 dark:bg-slate-950">
      <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</div>
      <div className="mt-1 font-semibold text-[#29382f] dark:text-slate-200">{value}</div>
    </div>
  )
}
