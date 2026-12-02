export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Xác nhận',
  tone = 'danger',
  onCancel,
  onConfirm,
}: {
  open: boolean
  title: string
  description: string
  confirmLabel?: string
  tone?: 'danger' | 'primary'
  onCancel: () => void
  onConfirm: () => void
}) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/40 p-4" onMouseDown={onCancel}>
      <section
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-description"
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="p-5">
          <h2 id="confirm-dialog-title" className="text-base font-bold text-slate-900">{title}</h2>
          <p id="confirm-dialog-description" className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-4">
          <button type="button" onClick={onCancel} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">Huỷ</button>
          <button
            type="button"
            onClick={onConfirm}
            className={`rounded-lg px-4 py-2 text-xs font-semibold text-white ${tone === 'danger' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-sage-600 hover:bg-sage-700'}`}
          >
            {confirmLabel}
          </button>
        </div>
      </section>
    </div>
  )
}
