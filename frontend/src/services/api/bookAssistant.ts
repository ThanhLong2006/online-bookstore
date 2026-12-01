import { apiRequest } from './http'
import type { GoogleBook } from './googleBooks'

type BookAssistantRequest = {
  task: 'RECOMMEND' | 'SUMMARIZE'
  prompt: string
  book?: GoogleBook
  catalog?: GoogleBook[]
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
