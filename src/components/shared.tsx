"use client"

import * as React from "react"
import { useSearchParams } from "next/navigation"
import { ChevronLeft, ChevronRight, ChevronsUpDown, ArrowDown, ArrowUp, Inbox } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { CustomerStatus, OrderStatus } from "@/lib/types"
import { avatarColor, initials } from "@/lib/format"
import { cn } from "@/lib/utils"

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="text-muted-foreground mt-1 text-sm">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

const statusStyles: Record<CustomerStatus | OrderStatus, string> = {
  active: "bg-emerald-500/10 text-emerald-700 ring-emerald-600/20 dark:text-emerald-400",
  paid: "bg-emerald-500/10 text-emerald-700 ring-emerald-600/20 dark:text-emerald-400",
  trial: "bg-sky-500/10 text-sky-700 ring-sky-600/20 dark:text-sky-400",
  pending: "bg-amber-500/10 text-amber-700 ring-amber-600/20 dark:text-amber-400",
  lead: "bg-violet-500/10 text-violet-700 ring-violet-600/20 dark:text-violet-400",
  churned: "bg-zinc-500/10 text-zinc-600 ring-zinc-500/20 dark:text-zinc-400",
  refunded: "bg-zinc-500/10 text-zinc-600 ring-zinc-500/20 dark:text-zinc-400",
  failed: "bg-rose-500/10 text-rose-700 ring-rose-600/20 dark:text-rose-400",
}

export function StatusBadge({ status }: { status: CustomerStatus | OrderStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium capitalize ring-1 ring-inset",
        statusStyles[status],
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {status}
    </span>
  )
}

export function PersonAvatar({ name, className }: { name: string; className?: string }) {
  return (
    <span className={cn("grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold", avatarColor(name), className)}>
      {initials(name)}
    </span>
  )
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="bg-muted grid size-12 place-items-center rounded-full">
        <Inbox className="text-muted-foreground size-5" />
      </div>
      <h3 className="mt-4 text-sm font-semibold">{title}</h3>
      <p className="text-muted-foreground mt-1 max-w-xs text-sm">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export type SortState<K extends string> = { key: K; dir: "asc" | "desc" }

export function SortHeader<K extends string>({
  label,
  sortKey,
  sort,
  onSort,
  className,
}: {
  label: string
  sortKey: K
  sort: SortState<K>
  onSort: (s: SortState<K>) => void
  className?: string
}) {
  const active = sort.key === sortKey
  const Icon = !active ? ChevronsUpDown : sort.dir === "asc" ? ArrowUp : ArrowDown
  return (
    <button
      className={cn("hover:text-foreground inline-flex items-center gap-1 whitespace-nowrap", active && "text-foreground", className)}
      onClick={() => onSort({ key: sortKey, dir: active && sort.dir === "desc" ? "asc" : "desc" })}
    >
      {label}
      <Icon className="size-3.5" />
    </button>
  )
}

const pageSizes = [10, 20, 50]

export function Pagination({
  page,
  pageSize,
  total,
  onPage,
  onPageSize,
}: {
  page: number
  pageSize: number
  total: number
  onPage: (p: number) => void
  onPageSize: (s: number) => void
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1
  const to = Math.min(total, page * pageSize)
  return (
    <div className="text-muted-foreground flex flex-col gap-3 border-t px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
      <span>
        Showing <span className="text-foreground font-medium">{from}</span>–<span className="text-foreground font-medium">{to}</span> of{" "}
        <span className="text-foreground font-medium">{total}</span>
      </span>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <span className="hidden sm:inline">Rows per page</span>
          <Select
            value={String(pageSize)}
            onValueChange={(v) => {
              onPageSize(Number(v))
              onPage(1)
            }}
          >
            <SelectTrigger size="sm" className="w-[70px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {pageSizes.map((s) => (
                <SelectItem key={s} value={String(s)}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <span className="tabular-nums">
          Page {page} of {pages}
        </span>
        <div className="flex gap-1">
          <Button variant="outline" size="icon-sm" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">
            <ChevronLeft />
          </Button>
          <Button variant="outline" size="icon-sm" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page">
            <ChevronRight />
          </Button>
        </div>
      </div>
    </div>
  )
}

/** Reads `?id=` from the URL (must be rendered inside <Suspense>). */
export function IdParamWatcher({ onId }: { onId: (id: string) => void }) {
  const params = useSearchParams()
  const id = params.get("id")
  React.useEffect(() => {
    if (id) onId(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])
  return null
}

/** Small fake latency so skeleton states are visible on first paint. */
export function useFakeLoading(ms = 550) {
  const [loading, setLoading] = React.useState(true)
  React.useEffect(() => {
    const t = setTimeout(() => setLoading(false), ms)
    return () => clearTimeout(t)
  }, [ms])
  return loading
}
