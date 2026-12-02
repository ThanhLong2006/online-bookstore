import { apiRequest } from './http'

export type ContactTopic = 'ORDER' | 'RETURN' | 'PAYMENT' | 'SUGGEST' | 'OTHER'

export type ContactRequest = {
  name: string
  email: string
  phone?: string
  topic?: ContactTopic
  message: string
}

export function submitContactRequest(request: ContactRequest) {
  return apiRequest<void>('/contact', {
    method: 'POST',
    body: request,
  })
}
