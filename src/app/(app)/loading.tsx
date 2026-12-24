export default function Loading() {
  return (
    <div role="status" aria-label="Memuat" className="animate-pulse space-y-4">
      <div className="h-11 w-40 rounded-btn bg-track" /><div className="h-72 rounded-card bg-soft" /><div className="h-28 rounded-card bg-track" /><div className="h-52 rounded-card bg-track" />
    </div>
  )
}
