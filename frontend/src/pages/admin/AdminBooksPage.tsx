import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { FormEvent } from 'react'
import toast from 'react-hot-toast'
import { useLibraryState } from '../../hooks/useLibraryState'
import { createLibraryId, type LibraryBook } from '../../services/libraryStorage'
import { mockCategories } from '../../services/api/mockData'
import { ConfirmDialog } from '../../components/admin/ConfirmDialog'

type BookDraft = Omit<LibraryBook, 'id' | 'availableCopies'>

export function AdminBooksPage() {
  const { library, commitLibrary } = useLibraryState()
  const [searchParams] = useSearchParams()
  const [bookQuery, setBookQuery] = useState(searchParams.get('search') ?? '')
  const [editingBook, setEditingBook] = useState<LibraryBook | null>(null)
  const [showEditor, setShowEditor] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<LibraryBook | null>(null)

  useEffect(() => {
    const search = searchParams.get('search')
    if (search) setBookQuery(search)
  }, [searchParams])

  const filteredBooks = useMemo(() => {
    const query = bookQuery.trim().toLocaleLowerCase()
    if (!query) return library.books
    return library.books.filter((book) =>
      `${book.title} ${book.author} ${book.category}`.toLocaleLowerCase().includes(query),
    )
  }, [bookQuery, library.books])

  function openAddForm() {
    setEditingBook(null)
    setShowEditor(true)
  }

  function saveBook(draft: BookDraft) {
    const existing = editingBook
    const borrowedCopies = existing ? existing.totalCopies - existing.availableCopies : 0
    if (draft.totalCopies < borrowedCopies) {
      toast.error(`Không thể giảm tổng bản thấp hơn ${borrowedCopies} cuốn đang được mượn.`)
      return
    }

    const nextBook: LibraryBook = {
      ...draft,
      id: existing?.id ?? createLibraryId('BOOK'),
      availableCopies: draft.totalCopies - borrowedCopies,
    }
    const books = existing
      ? library.books.map((book) => book.id === existing.id ? nextBook : book)
      : [nextBook, ...library.books]

    if (commitLibrary({ ...library, books })) {
      setShowEditor(false)
      setEditingBook(null)
      toast.success(existing ? 'Đã cập nhật đầu sách.' : 'Đã thêm đầu sách vào kho.')
    }
  }

  function removeBook(book: LibraryBook) {
    if (library.loans.some((loan) => loan.bookId === book.id && loan.status === 'borrowed')) {
      toast.error('Sách đang được mượn. Hãy ghi nhận trả sách trước khi xoá đầu sách.')
      return
    }
    setPendingDelete(book)
  }

  function confirmRemoveBook() {
    if (!pendingDelete) return
    const book = pendingDelete
    if (commitLibrary({ ...library, books: library.books.filter((item) => item.id !== book.id) })) {
      toast.success('Đã xoá đầu sách khỏi kho.')
    }
    setPendingDelete(null)
  }

  const totalCopies = library.books.reduce((sum, book) => sum + book.totalCopies, 0)
  const availableCopies = library.books.reduce((sum, book) => sum + book.availableCopies, 0)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-[9px] font-bold uppercase tracking-[0.17em] text-sage-500">Không gian thư viện</div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-800">Kho sách</h1>
          <p className="mt-1 text-xs text-slate-500">Quản lý danh mục, bản sách và thông tin giới thiệu.</p>
        </div>
        <button type="button" onClick={openAddForm} className="rounded-lg bg-sage-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-sage-700">
          + Thêm đầu sách
        </button>
      </div>

      <section className="grid gap-3 sm:grid-cols-3">
        <QuickStat label="Tổng đầu sách" value={library.books.length} accent="border-l-[#5F7F60]" />
        <QuickStat label="Tổng số bản" value={totalCopies} accent="border-l-sky-500" />
        <QuickStat label="Đang sẵn sàng" value={availableCopies} accent="border-l-emerald-500" />
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_3px_14px_rgba(15,23,42,0.035)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
          <div>
            <h2 className="text-sm font-bold text-slate-800">Danh mục đầu sách</h2>
            <p className="mt-1 text-[10px] text-slate-400">{filteredBooks.length} kết quả · quản lý thông tin xuất bản, kệ sách và số bản</p>
          </div>
          <label className="flex w-full max-w-xs items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 focus-within:border-sage-400">
            <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" />
            </svg>
            <input value={bookQuery} onChange={(event) => setBookQuery(event.target.value)} className="w-full bg-transparent text-xs text-slate-700 outline-none placeholder:text-slate-400" placeholder="Tìm tên sách, tác giả, thể loại..." />
          </label>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-xs">
            <thead className="bg-[#f8faf7] text-[9px] font-bold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3 sm:px-5 whitespace-nowrap">Đầu sách</th>
                <th className="px-3 py-3 whitespace-nowrap">Thể loại</th>
                <th className="px-3 py-3 whitespace-nowrap">Năm / Kệ</th>
                <th className="px-3 py-3 whitespace-nowrap">Bản sẵn sàng</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredBooks.map((book) => (
                <tr key={book.id} className="transition hover:bg-[#fafcfa]">
                  <td className="px-4 py-3 sm:px-5">
                    <div className="flex min-w-[200px] items-center gap-3">
                      <div className="flex h-12 w-9 shrink-0 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-[#f4f7f2]">
                        {book.coverUrl
                          ? <img src={book.coverUrl} alt={`Bìa sách ${book.title}`} className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none' }} />
                          : <span className="text-sage-600" aria-hidden="true">▤</span>}
                      </div>
                      <div className="min-w-0">
                        <div className="line-clamp-1 font-semibold text-slate-800">{book.title}</div>
                        <div className="mt-0.5 line-clamp-1 text-[10px] text-slate-400">
                          {book.author}{book.isbn ? ` · ISBN ${book.isbn}` : ''}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap text-slate-600">{book.category}</td>
                  <td className="px-3 py-3 whitespace-nowrap text-slate-500">
                    <div>{book.year ?? '—'}</div>
                    {book.shelfLocation && <div className="text-[10px] text-sage-700">{book.shelfLocation}</div>}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <span className={`font-semibold ${book.availableCopies === 0 ? 'text-rose-600' : 'text-emerald-700'}`}>{book.availableCopies}</span>
                    <span className="text-slate-400"> / {book.totalCopies}</span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex justify-end gap-1.5">
                      <button type="button" onClick={() => { setEditingBook(book); setShowEditor(true) }} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[10px] font-semibold text-slate-600 transition hover:border-sage-300 hover:bg-sage-50 hover:text-sage-700">Sửa</button>
                      <button type="button" onClick={() => removeBook(book)} className="rounded-lg border border-rose-100 px-2.5 py-1.5 text-[10px] font-semibold text-rose-600 transition hover:bg-rose-50">Xoá</button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredBooks.length === 0 && <tr><td className="px-5 py-10 text-center text-xs text-slate-400" colSpan={5}>Không tìm thấy đầu sách phù hợp.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      {showEditor && (
        <BookEditor
          book={editingBook}
          onClose={() => { setShowEditor(false); setEditingBook(null) }}
          onSave={saveBook}
        />
      )}
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Xoá đầu sách khỏi kho?"
        description={pendingDelete ? `Bạn sắp xoá "${pendingDelete.title}". Thao tác này không thể hoàn tác.` : ''}
        confirmLabel="Xoá đầu sách"
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmRemoveBook}
      />
    </div>
  )
}

function QuickStat({ label, value, accent }: { label: string; value: number; accent: string }) {
  return (
    <div className={`rounded-xl border border-slate-200 border-l-4 ${accent} bg-white p-4 shadow-sm`}>
      <div className="text-[11px] font-medium text-slate-500">{label}</div>
      <div className="mt-1 text-2xl font-bold text-slate-800">{value.toLocaleString('vi-VN')}</div>
    </div>
  )
}

function BookEditor({ book, onClose, onSave }: {
  book: LibraryBook | null
  onClose: () => void
  onSave: (draft: BookDraft) => void
}) {
  const [title, setTitle] = useState(book?.title ?? '')
  const [author, setAuthor] = useState(book?.author ?? '')
  const [category, setCategory] = useState(book?.category ?? String(mockCategories[0]?.name ?? 'Chưa phân loại'))
  const [year, setYear] = useState(book?.year ? String(book.year) : '')
  const [isbn, setIsbn] = useState(book?.isbn ?? '')
  const [publisher, setPublisher] = useState(book?.publisher ?? '')
  const [shelfLocation, setShelfLocation] = useState(book?.shelfLocation ?? '')
  const [totalCopies, setTotalCopies] = useState(String(book?.totalCopies ?? 1))
  const [description, setDescription] = useState(book?.description ?? '')
  const [coverUrl, setCoverUrl] = useState(book?.coverUrl ?? '')
  const inputClass = 'mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700 outline-none transition focus:border-sage-400 focus:ring-2 focus:ring-sage-50'
  const canSave = title.trim().length > 0 && Number.isInteger(Number(totalCopies)) && Number(totalCopies) >= 0

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!canSave) return
    onSave({
      title: title.trim(),
      author: author.trim() || 'Chưa cập nhật',
      category,
      year: year ? Number(year) : undefined,
      isbn: isbn.trim() || undefined,
      publisher: publisher.trim() || undefined,
      shelfLocation: shelfLocation.trim() || undefined,
      totalCopies: Number(totalCopies),
      description: description.trim(),
      coverUrl: coverUrl.trim() || undefined,
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 p-4 backdrop-blur-sm" onClick={onClose}>
      <section role="dialog" aria-modal="true" aria-labelledby="book-editor-title" className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 id="book-editor-title" className="text-sm font-bold text-slate-800">{book ? 'Chỉnh sửa đầu sách' : 'Thêm đầu sách'}</h2>
            <p className="mt-1 text-[10px] text-slate-400">Thông tin xuất bản, vị trí kệ và số bản phục vụ mượn đọc.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Đóng" className="rounded-lg px-2 py-1 text-slate-400 hover:bg-slate-50 hover:text-slate-700">✕</button>
        </div>
        <form onSubmit={submit} className="grid gap-3 p-5 sm:grid-cols-2">
          <label className="block text-[10px] font-semibold text-slate-600 sm:col-span-2">Tên sách *
            <input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} className={inputClass} required />
          </label>
          <label className="text-[10px] font-semibold text-slate-600">Tác giả
            <input value={author} onChange={(event) => setAuthor(event.target.value)} className={inputClass} />
          </label>
          <label className="text-[10px] font-semibold text-slate-600">Thể loại
            <select value={category} onChange={(event) => setCategory(event.target.value)} className={inputClass}>
              {[...new Set([...mockCategories.map((item) => item.name), category])].map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label className="text-[10px] font-semibold text-slate-600">Mã ISBN
            <input value={isbn} onChange={(event) => setIsbn(event.target.value)} className={inputClass} placeholder="978-..." />
          </label>
          <label className="text-[10px] font-semibold text-slate-600">Nhà xuất bản
            <input value={publisher} onChange={(event) => setPublisher(event.target.value)} className={inputClass} />
          </label>
          <label className="text-[10px] font-semibold text-slate-600">Năm xuất bản
            <input inputMode="numeric" value={year} onChange={(event) => setYear(event.target.value.replace(/\D/g, '').slice(0, 4))} className={inputClass} placeholder="2024" />
          </label>
          <label className="text-[10px] font-semibold text-slate-600">Vị trí kệ sách
            <input value={shelfLocation} onChange={(event) => setShelfLocation(event.target.value)} className={inputClass} placeholder="Kệ A1 - Tầng 2" />
          </label>
          <label className="text-[10px] font-semibold text-slate-600">Tổng số bản
            <input type="number" min="0" step="1" value={totalCopies} onChange={(event) => setTotalCopies(event.target.value)} className={inputClass} required />
          </label>
          <label className="text-[10px] font-semibold text-slate-600">Đường dẫn ảnh bìa
            <input type="url" value={coverUrl} onChange={(event) => setCoverUrl(event.target.value)} className={inputClass} placeholder="https://..." />
          </label>
          <label className="text-[10px] font-semibold text-slate-600 sm:col-span-2">Giới thiệu
            <textarea rows={4} value={description} onChange={(event) => setDescription(event.target.value)} className={`${inputClass} resize-y`} placeholder="Mô tả ngắn về nội dung cuốn sách..." />
          </label>
          <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
            <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">Huỷ</button>
            <button type="submit" disabled={!canSave} className="rounded-lg bg-sage-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-sage-700 disabled:cursor-not-allowed disabled:opacity-50">Lưu đầu sách</button>
          </div>
        </form>
      </section>
    </div>
  )
}
