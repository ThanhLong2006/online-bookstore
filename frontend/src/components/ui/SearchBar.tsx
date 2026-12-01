import type { ChangeEvent, FormEvent } from 'react'

export function SearchBar({
  value,
  onChange,
  onSubmit,
  placeholder = 'Tìm kiếm sách...',
}: {
  value: string
  onChange: (event: ChangeEvent<HTMLInputElement>) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  placeholder?: string
}) {
  return (
    <form onSubmit={onSubmit} className="flex w-full items-center gap-2 rounded-2xl border border-[#dce5d8] bg-white p-2 shadow-[0_8px_24px_rgba(43,57,43,0.08)] dark:border-slate-700 dark:bg-slate-900">
      <label className="relative min-w-0 flex-1">
        <span className="sr-only">Tìm sách theo tên, tác giả hoặc chủ đề</span>
        <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#738477] dark:text-slate-400">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m16 16 4 4" />
          </svg>
        </span>
        <input
          type="search"
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className="w-full bg-transparent py-2.5 pl-10 pr-2 text-sm text-stone-800 outline-none placeholder:text-stone-400 dark:text-slate-100"
        />
      </label>
      <button
        type="submit"
        className="shrink-0 rounded-xl bg-[#47634e] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#354c3b] sm:px-5 sm:text-sm"
      >
        Tìm sách
      </button>
    </form>
  )
}
