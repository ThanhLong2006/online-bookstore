import { apiRequest } from './http'

type BookContext = {
  title: string
  authors: string[]
  description: string
}

type BookAssistantRequest = {
  task: 'RECOMMEND' | 'SUMMARIZE'
  prompt: string
  book?: BookContext
  catalog?: BookContext[]
}

type BookAssistantResponse = {
  answer: string
}

export function askBookAssistant(request: BookAssistantRequest) {
  return apiRequest<BookAssistantResponse>('/assistant/books', {
    method: 'POST',
    body: request,
  })
}
