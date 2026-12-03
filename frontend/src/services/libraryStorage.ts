import toast from 'react-hot-toast'
import { mockBooks } from './api/mockData'
import { getRegisteredAccounts } from './auth'

export type LibraryBook = {
  id: string
  title: string
  author: string
  category: string
  year?: number
  isbn?: string
  publisher?: string
  shelfLocation?: string
  description: string
  coverUrl?: string
  totalCopies: number
  availableCopies: number
}

export type LibraryMember = {
  id: string
  name: string
  email: string
  phone: string
  joinedAt: string
  status: 'active' | 'blocked'
  source?: 'registered' | 'sample'
}

export type LibraryLoan = {
  id: string
  bookId: string
  bookTitle: string
  memberId: string
  memberName: string
  memberEmail: string
  borrowedAt: string
  dueAt: string
  returnedAt?: string
  renewCount?: number
  status: 'borrowed' | 'returned'
  finePaid: boolean
}

export type LibraryState = {
  books: LibraryBook[]
  members: LibraryMember[]
  loans: LibraryLoan[]
}

const STORAGE_KEY = 'sachstore_library_state_v1'
export const LIBRARY_CHANGE_EVENT = 'sachstore_library_change'
export const DAILY_LATE_FEE = 5000
const DAY_MS = 24 * 60 * 60 * 1000

function toDayTimestamp(ms: number) {
  const d = new Date(ms)
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
}

export function isLoanOverdue(loan: LibraryLoan, now = Date.now()) {
  return loan.status === 'borrowed' && Date.parse(loan.dueAt) < now
}

export function getLoanFine(loan: LibraryLoan, now = Date.now()) {
  const endAt = loan.status === 'returned' && loan.returnedAt
    ? Date.parse(loan.returnedAt)
    : now
  const overdueDays = Math.max(0, Math.floor((toDayTimestamp(endAt) - toDayTimestamp(Date.parse(loan.dueAt))) / DAY_MS))
  return overdueDays * DAILY_LATE_FEE
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isLibraryBook(value: unknown): value is LibraryBook {
  if (!isRecord(value)) return false
  return typeof value.id === 'string'
    && typeof value.title === 'string'
    && typeof value.author === 'string'
    && typeof value.category === 'string'
    && typeof value.description === 'string'
    && (value.coverUrl === undefined || typeof value.coverUrl === 'string')
    && (value.year === undefined || typeof value.year === 'number')
    && typeof value.totalCopies === 'number'
    && Number.isFinite(value.totalCopies)
    && typeof value.availableCopies === 'number'
    && Number.isFinite(value.availableCopies)
}

function isLibraryMember(value: unknown): value is LibraryMember {
  if (!isRecord(value)) return false
  return typeof value.id === 'string'
    && typeof value.name === 'string'
    && typeof value.email === 'string'
    && typeof value.phone === 'string'
    && typeof value.joinedAt === 'string'
    && (value.status === 'active' || value.status === 'blocked')
}

function isLibraryLoan(value: unknown): value is LibraryLoan {
  if (!isRecord(value)) return false
  return typeof value.id === 'string'
    && typeof value.bookId === 'string'
    && typeof value.bookTitle === 'string'
    && typeof value.memberId === 'string'
    && typeof value.memberName === 'string'
    && typeof value.memberEmail === 'string'
    && typeof value.borrowedAt === 'string'
    && typeof value.dueAt === 'string'
    && (value.returnedAt === undefined || typeof value.returnedAt === 'string')
    && (value.status === 'borrowed' || value.status === 'returned')
    && typeof value.finePaid === 'boolean'
}

function isLibraryState(value: unknown): value is LibraryState {
  return isRecord(value)
    && Array.isArray(value.books)
    && value.books.every(isLibraryBook)
    && Array.isArray(value.members)
    && value.members.every(isLibraryMember)
    && Array.isArray(value.loans)
    && value.loans.every(isLibraryLoan)
}

function createInitialState(): LibraryState {
  const books: LibraryBook[] = mockBooks.map((book) => ({
    id: String(book.id),
    title: book.title,
    author: book.author ?? 'Chưa cập nhật',
    category: book.category?.name ?? 'Chưa phân loại',
    year: book.year,
    description: book.description ?? '',
    coverUrl: book.coverUrl,
    totalCopies: Math.max(0, book.stock ?? 0),
    availableCopies: Math.max(0, book.stock ?? 0),
  }))

  const members: LibraryMember[] = [
    { id: 'reader-1', name: 'Nguyễn Minh', email: 'minh@example.com', phone: '0901 234 567', joinedAt: '2026-06-03T08:00:00.000Z', status: 'active' },
    { id: 'reader-2', name: 'Trần Anh', email: 'anh@example.com', phone: '0902 345 678', joinedAt: '2026-06-04T08:00:00.000Z', status: 'active' },
    { id: 'reader-3', name: 'Lê Vy', email: 'levy@example.com', phone: '0903 456 789', joinedAt: '2026-06-04T08:00:00.000Z', status: 'active' },
    { id: 'reader-4', name: 'Phạm Tuấn', email: 'tuan@example.com', phone: '0904 567 890', joinedAt: '2026-06-05T08:00:00.000Z', status: 'active' },
  ]

  const now = Date.now()
  const day = 24 * 60 * 60 * 1000
  const loans: LibraryLoan[] = [
    { id: 'PM-1001', bookId: '2', bookTitle: 'Clean Code', memberId: 'reader-1', memberName: 'Nguyễn Minh', memberEmail: 'minh@example.com', borrowedAt: new Date(now - 17 * day).toISOString(), dueAt: new Date(now - 8 * day).toISOString(), status: 'borrowed', finePaid: false },
    { id: 'PM-1002', bookId: '3', bookTitle: 'Dune', memberId: 'reader-2', memberName: 'Trần Anh', memberEmail: 'anh@example.com', borrowedAt: new Date(now - 15 * day).toISOString(), dueAt: new Date(now - 6 * day).toISOString(), status: 'borrowed', finePaid: false },
    { id: 'PM-1003', bookId: '5', bookTitle: 'Harry Potter (Bản minh hoạ)', memberId: 'reader-3', memberName: 'Lê Vy', memberEmail: 'levy@example.com', borrowedAt: new Date(now - 4 * day).toISOString(), dueAt: new Date(now + 10 * day).toISOString(), status: 'borrowed', finePaid: false },
    { id: 'PM-1004', bookId: '1', bookTitle: 'Atomic Habits', memberId: 'reader-4', memberName: 'Phạm Tuấn', memberEmail: 'tuan@example.com', borrowedAt: new Date(now - 20 * day).toISOString(), dueAt: new Date(now - 6 * day).toISOString(), returnedAt: new Date(now - 3 * day).toISOString(), status: 'returned', finePaid: true },
    { id: 'PM-1005', bookId: '2', bookTitle: 'Clean Code', memberId: 'reader-3', memberName: 'Lê Vy', memberEmail: 'levy@example.com', borrowedAt: new Date(now - 2 * day).toISOString(), dueAt: new Date(now + 12 * day).toISOString(), status: 'borrowed', finePaid: false },
  ]

  for (const loan of loans) {
    if (loan.status !== 'borrowed') continue
    const book = books.find((item) => item.id === loan.bookId)
    if (book) book.availableCopies = Math.max(0, book.availableCopies - 1)
  }

  return { books, members, loans }
}

function mergeRegisteredUsers(state: LibraryState): LibraryState {
  const accounts = getRegisteredAccounts().filter((acc) => acc.role === 'user')
  if (!accounts.length) return state

  const members = [...state.members]
  let changed = false

  for (const acc of accounts) {
    const emailLower = acc.email.trim().toLowerCase()
    const idx = members.findIndex((m) => m.email.trim().toLowerCase() === emailLower)
    if (idx === -1) {
      members.unshift({
        id: `reader-${emailLower.replace(/[^a-z0-9]/g, '-')}`,
        name: acc.name,
        email: acc.email,
        phone: acc.phone ?? '',
        joinedAt: acc.joinedAt ?? new Date().toISOString(),
        status: 'active',
        source: 'registered',
      })
      changed = true
    } else if (members[idx].name !== acc.name || members[idx].source !== 'registered') {
      members[idx] = { ...members[idx], name: acc.name, source: 'registered' }
      changed = true
    }
  }

  return changed ? { ...state, members } : state
}

export function syncReaderOnAuth(user: { name: string; email: string; role: 'user' | 'admin' }) {
  if (user.role !== 'user') return
  const current = loadLibraryState()
  const emailLower = user.email.trim().toLowerCase()
  const exists = current.members.some((m) => m.email.trim().toLowerCase() === emailLower)
  if (exists) return
  const nextMember: LibraryMember = {
    id: `reader-${emailLower.replace(/[^a-z0-9]/g, '-')}`,
    name: user.name.trim(),
    email: user.email.trim(),
    phone: '',
    joinedAt: new Date().toISOString(),
    status: 'active',
    source: 'registered',
  }
  saveLibraryState({ ...current, members: [nextMember, ...current.members] })
}

export function loadLibraryState(): LibraryState {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return mergeRegisteredUsers(createInitialState())

  try {
    const parsed: unknown = JSON.parse(raw)
    if (isLibraryState(parsed)) {
      const normalized: LibraryState = {
        ...parsed,
        loans: parsed.loans.map((loan) => loan.status === 'borrowed' ? { ...loan, finePaid: false } : loan),
      }
      return mergeRegisteredUsers(normalized)
    }
    throw new Error('Dữ liệu thư viện không đúng định dạng.')
  } catch (error) {
    console.error('Không thể tải dữ liệu thư viện đã lưu.', error)
    toast.error('Dữ liệu thư viện bị lỗi. Đang hiển thị dữ liệu mẫu.')
    return mergeRegisteredUsers(createInitialState())
  }
}

export function saveLibraryState(state: LibraryState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  window.dispatchEvent(new Event(LIBRARY_CHANGE_EVENT))
}

export function createLibraryId(prefix: string) {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`
}
