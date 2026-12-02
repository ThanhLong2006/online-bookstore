type BrandWordmarkProps = {
  iconClassName?: string
  nameClassName?: string
  textClassName?: string
  showTagline?: boolean
}

export function BrandWordmark({
  iconClassName = 'h-10 w-10',
  nameClassName = 'text-lg',
  textClassName = 'min-w-0',
  showTagline = false,
}: BrandWordmarkProps) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <img src="/tri-thuc-logo.png" alt="" className={`${iconClassName} shrink-0 object-contain`} />
      <span className={textClassName}>
        <span className={`block whitespace-nowrap font-serif font-black leading-none tracking-[-0.04em] ${nameClassName}`}>
          <span className="text-[#5f7f60]">Tri</span>
          <span className="ml-1 text-[#8d744b]">Thức</span>
        </span>
        {showTagline && (
          <span className="mt-1 block whitespace-nowrap text-[8px] font-semibold uppercase tracking-[0.2em] text-slate-500">
            Thư viện sách
          </span>
        )}
      </span>
    </span>
  )
}
