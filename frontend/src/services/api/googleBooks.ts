import { mockBooks } from './mockData'

export type GoogleBook = {
  id: string
  title: string
  authors: string[]
  description: string
  publishedDate?: string
  categories: string[]
  thumbnail?: string
  previewLink?: string
  averageRating?: number
}

type GoogleBooksResponse = {
  items?: Array<{
    id?: string
    volumeInfo?: {
      title?: string
      authors?: string[]
      description?: string
      publishedDate?: string
      categories?: string[]
      imageLinks?: { thumbnail?: string; smallThumbnail?: string }
      previewLink?: string
      averageRating?: number
    }
  }>
}

const subjectCategories: Record<string, string> = {
  fiction: 'fiction',
  'self-help': 'self-help',
  business: 'business',
  computers: 'tech',
  juvenile_fiction: 'kids',
}

function normalizeText(text: string) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase()
}

export function getLocalBookFallback(query: string): GoogleBook[] {
  const subject = query.match(/subject:([^\s]+)/i)?.[1]?.toLowerCase()
  const categoryId = subject ? subjectCategories[subject] : undefined
  const searchTerms = normalizeText(query.replace(/\b(?:subject|intitle|inauthor|inpublisher):/gi, '').replace(/["']/g, ''))
    .split(/\s+/)
    .filter(Boolean)

  return mockBooks
    .filter((book) => {
      if (categoryId) return String(book.category?.id) === categoryId
      if (!searchTerms.length) return true
      const searchableText = normalizeText([
        book.title,
        book.author ?? '',
        book.description ?? '',
        book.category?.name ?? '',
      ].join(' '))
      return searchTerms.every((term) => searchableText.includes(term))
    })
    .slice(0, 20)
    .map((book) => ({
      id: `local-${book.id}`,
      title: book.title,
      authors: book.author ? [book.author] : [],
      description: book.description ?? '',
      publishedDate: book.year?.toString(),
      categories: book.category ? [book.category.name] : [],
      thumbnail: book.coverUrl,
      averageRating: book.rating,
    }))
}

export async function searchGoogleBooks(query: string, signal?: AbortSignal): Promise<GoogleBook[]> {
  const url = new URL('https://www.googleapis.com/books/v1/volumes')
  url.searchParams.set('q', query)
  url.searchParams.set('maxResults', '20')
  url.searchParams.set('orderBy', 'relevance')
  url.searchParams.set('printType', 'books')
  url.searchParams.set('langRestrict', 'vi')

  const response = await fetch(url, { signal, headers: { Accept: 'application/json' } })
  if (!response.ok) {
    throw new Error(`Không tải được dữ liệu Google Books (HTTP ${response.status}).`)
  }

  const payload = await response.json() as GoogleBooksResponse
  return (payload.items ?? [])
    .filter((item) => item.id && item.volumeInfo?.title)
    .map((item) => {
      const info = item.volumeInfo!
      const thumbnail = info.imageLinks?.thumbnail ?? info.imageLinks?.smallThumbnail
      return {
        id: item.id!,
        title: info.title!,
        authors: (info.authors ?? []).filter((author) => typeof author === 'string').slice(0, 5),
        description: (info.description ?? '').slice(0, 12000),
        publishedDate: info.publishedDate,
        categories: (info.categories ?? []).slice(0, 4),
        thumbnail: thumbnail?.startsWith('http://') ? thumbnail.replace('http://', 'https://') : thumbnail,
        previewLink: info.previewLink,
        averageRating: info.averageRating,
      }
    })
}
