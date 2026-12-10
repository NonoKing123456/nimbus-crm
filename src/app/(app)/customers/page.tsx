"use client"

import * as React from "react"
import {
  Download,
  Mail,
  MoreHorizontal,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  X,
  Building2,
  MapPin,
  CalendarDays,
  UserCog,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  EmptyState,
  IdParamWatcher,
  PageHeader,
  Pagination,
  PersonAvatar,
  SortHeader,
  StatusBadge,
  useFakeLoading,
  type SortState,
} from "@/components/shared"
import { CustomerFormDialog, PLAN_ITEMS, STATUS_ITEMS, type CustomerDraft } from "@/components/customer-form"
import { useData } from "@/lib/store"
import type { Customer } from "@/lib/types"
import { downloadCsv, formatCurrency, formatDate, timeAgo } from "@/lib/format"
import { cn } from "@/lib/utils"

type SortKey = "name" | "mrr" | "healthScore" | "lastActiveAt"

const ALL = "all"
const statusFilterItems = [{ value: ALL, label: "All statuses" }, ...STATUS_ITEMS]
const planFilterItems = [{ value: ALL, label: "All plans" }, ...PLAN_ITEMS]

function HealthBar({ score }: { score: number }) {
  const color = score >= 75 ? "bg-emerald-500" : score >= 45 ? "bg-amber-500" : "bg-rose-500"
  return (
    <div className="flex items-center gap-2">
      <div className="bg-muted h-1.5 w-16 overflow-hidden rounded-full">
        <div className={cn("h-full rounded-full", color)} style={{ width: `${score}%` }} />
      </div>
      <span className="text-muted-foreground w-6 text-xs tabular-nums">{score}</span>
    </div>
  )
}

export default function CustomersPage() {
  const { customers, orders, addCustomer, updateCustomer, deleteCustomers, restoreCustomers } = useData()
  const loading = useFakeLoading()

  const [query, setQueryRaw] = React.useState("")
  const [status, setStatusRaw] = React.useState(ALL)
  const [plan, setPlanRaw] = React.useState(ALL)
  const [sort, setSort] = React.useState<SortState<SortKey>>({ key: "lastActiveAt", dir: "desc" })
  const [page, setPage] = React.useState(1)
  const [pageSize, setPageSize] = React.useState(10)
  const [selected, setSelected] = React.useState<Set<string>>(new Set())
  // Changing any filter jumps back to the first page
  const setQuery = (v: string) => (setQueryRaw(v), setPage(1))
  const setStatus = (v: string) => (setStatusRaw(v), setPage(1))
  const setPlan = (v: string) => (setPlanRaw(v), setPage(1))

  const [viewId, setViewId] = React.useState<string | null>(null)
  const [formOpen, setFormOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<Customer | null>(null)
  const [confirmIds, setConfirmIds] = React.useState<string[] | null>(null)

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = customers.filter(
      (c) =>
        (status === ALL || c.status === status) &&
        (plan === ALL || c.plan === plan) &&
        (!q || c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || c.company.toLowerCase().includes(q)),
    )
    const dir = sort.dir === "asc" ? 1 : -1
    return [...list].sort((a, b) => {
      const av = a[sort.key]
      const bv = b[sort.key]
      return (typeof av === "number" ? av - (bv as number) : String(av).localeCompare(String(bv))) * dir
    })
  }, [customers, query, status, plan, sort])

  const pageRows = filtered.slice((page - 1) * pageSize, page * pageSize)
  const allOnPageSelected = pageRows.length > 0 && pageRows.every((r) => selected.has(r.id))
  const someOnPageSelected = pageRows.some((r) => selected.has(r.id))
  const hasFilters = query || status !== ALL || plan !== ALL

  const viewing = customers.find((c) => c.id === viewId) ?? null
  const viewingOrders = React.useMemo(() => (viewing ? orders.filter((o) => o.customerId === viewing.id) : []), [orders, viewing])

  const toggleAllOnPage = (checked: boolean) => {
    setSelected((prev) => {
      const next = new Set(prev)
      pageRows.forEach((r) => (checked ? next.add(r.id) : next.delete(r.id)))
      return next
    })
  }

  const handleSubmit = (draft: CustomerDraft) => {
    if (editing) {
      updateCustomer(editing.id, draft)
      toast.success("Customer updated", { description: draft.name })
    } else {
      const c = addCustomer(draft)
      toast.success("Customer created", {
        description: `${c.name} was added to your workspace.`,
        action: { label: "View", onClick: () => setViewId(c.id) },
      })
      setQuery("")
      setStatus(ALL)
      setPlan(ALL)
      setSort({ key: "lastActiveAt", dir: "desc" })
    }
    setFormOpen(false)
    setEditing(null)
  }

  const confirmDelete = () => {
    if (!confirmIds) return
    const removed = deleteCustomers(confirmIds)
    setSelected((prev) => {
      const next = new Set(prev)
      confirmIds.forEach((id) => next.delete(id))
      return next
    })
    if (viewId && confirmIds.includes(viewId)) setViewId(null)
    setConfirmIds(null)
    toast(`${removed.length} customer${removed.length > 1 ? "s" : ""} deleted`, {
      action: { label: "Undo", onClick: () => restoreCustomers(removed) },
    })
  }

  const openEdit = (c: Customer) => {
    setEditing(c)
    setFormOpen(true)
  }

  const exportCsv = () => {
    const rows = (selected.size ? filtered.filter((c) => selected.has(c.id)) : filtered).map((c) => ({
      id: c.id,
      name: c.name,
      email: c.email,
      company: c.company,
      status: c.status,
      plan: c.plan,
      mrr: c.mrr,
      owner: c.owner,
      country: c.country,
      created: c.createdAt,
    }))
    downloadCsv("customers.csv", rows)
    toast.success(`Exported ${rows.length} customers to CSV`)
  }

  return (
    <>
      <React.Suspense fallback={null}>
        <IdParamWatcher onId={setViewId} />
      </React.Suspense>

      <PageHeader
        title="Customers"
        description={`${customers.length} accounts · ${formatCurrency(customers.reduce((s, c) => s + (c.status === "churned" ? 0 : c.mrr), 0))} MRR`}
        actions={
          <>
            <Button variant="outline" onClick={exportCsv}>
              <Download /> Export
            </Button>
            <Button
              onClick={() => {
                setEditing(null)
                setFormOpen(true)
              }}
            >
              <Plus /> Add customer
            </Button>
          </>
        }
      />

      <Card className="gap-0 overflow-hidden py-0">
        {/* Toolbar */}
        <div className="flex flex-col gap-2 border-b p-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, email, company…" className="pl-8" />
          </div>
          <div className="flex gap-2">
            <Select items={statusFilterItems} value={status} onValueChange={(v) => setStatus(v ?? ALL)}>
              <SelectTrigger className="w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {statusFilterItems.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select items={planFilterItems} value={plan} onValueChange={(v) => setPlan(v ?? ALL)}>
              <SelectTrigger className="w-[130px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {planFilterItems.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {hasFilters && (
              <Button
                variant="ghost"
                onClick={() => {
                  setQuery("")
                  setStatus(ALL)
                  setPlan(ALL)
                }}
              >
                Reset <X />
              </Button>
            )}
          </div>
          {selected.size > 0 && (
            <div className="bg-primary/10 text-primary flex items-center gap-2 rounded-lg py-1 pr-1 pl-3 text-sm sm:ml-auto">
              <span className="font-medium">{selected.size} selected</span>
              <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
                Clear
              </Button>
              <Button size="sm" variant="destructive" onClick={() => setConfirmIds([...selected])}>
                <Trash2 /> Delete
              </Button>
            </div>
          )}
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/40 text-muted-foreground border-b text-left text-xs">
                <th className="w-10 py-2.5 pl-4">
                  <Checkbox
                    checked={allOnPageSelected}
                    indeterminate={!allOnPageSelected && someOnPageSelected}
                    onCheckedChange={(c) => toggleAllOnPage(!!c)}
                    aria-label="Select all on page"
                  />
                </th>
                <th className="px-3 py-2.5 font-medium">
                  <SortHeader label="Customer" sortKey="name" sort={sort} onSort={setSort} />
                </th>
                <th className="hidden px-3 py-2.5 font-medium lg:table-cell">Company</th>
                <th className="px-3 py-2.5 font-medium">Status</th>
                <th className="hidden px-3 py-2.5 font-medium md:table-cell">Plan</th>
                <th className="px-3 py-2.5 text-right font-medium">
                  <SortHeader label="MRR" sortKey="mrr" sort={sort} onSort={setSort} />
                </th>
                <th className="hidden px-3 py-2.5 font-medium xl:table-cell">
                  <SortHeader label="Health" sortKey="healthScore" sort={sort} onSort={setSort} />
                </th>
                <th className="hidden px-3 py-2.5 font-medium md:table-cell">
                  <SortHeader label="Last active" sortKey="lastActiveAt" sort={sort} onSort={setSort} />
                </th>
                <th className="w-12 py-2.5 pr-4" />
              </tr>
            </thead>
            <tbody>
              {loading
                ? Array.from({ length: pageSize }).map((_, i) => (
                    <tr key={i} className="border-b">
                      <td className="py-3 pl-4">
                        <Skeleton className="size-4" />
                      </td>
                      <td className="px-3 py-3" colSpan={8}>
                        <div className="flex items-center gap-3">
                          <Skeleton className="size-8 rounded-full" />
                          <div className="space-y-1.5">
                            <Skeleton className="h-3.5 w-36" />
                            <Skeleton className="h-3 w-48" />
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))
                : pageRows.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => setViewId(c.id)}
                      className={cn(
                        "hover:bg-muted/40 cursor-pointer border-b transition-colors last:border-0",
                        selected.has(c.id) && "bg-primary/5",
                      )}
                    >
                      <td className="py-3 pl-4" onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          checked={selected.has(c.id)}
                          onCheckedChange={(checked) =>
                            setSelected((prev) => {
                              const next = new Set(prev)
                              if (checked) next.add(c.id)
                              else next.delete(c.id)
                              return next
                            })
                          }
                          aria-label={`Select ${c.name}`}
                        />
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-3">
                          <PersonAvatar name={c.name} />
                          <div className="max-w-[44vw] min-w-0 sm:max-w-none">
                            <div className="truncate font-medium">{c.name}</div>
                            <div className="text-muted-foreground truncate text-xs">{c.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="text-muted-foreground hidden max-w-[200px] truncate px-3 py-3 lg:table-cell">{c.company}</td>
                      <td className="px-3 py-3">
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="hidden px-3 py-3 md:table-cell">
                        <span
                          className={cn(
                            "rounded-md border px-1.5 py-0.5 text-xs font-medium",
                            c.plan === "Enterprise" && "border-primary/30 bg-primary/5 text-primary",
                          )}
                        >
                          {c.plan}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right font-medium tabular-nums">{formatCurrency(c.mrr)}</td>
                      <td className="hidden px-3 py-3 xl:table-cell">
                        <HealthBar score={c.healthScore} />
                      </td>
                      <td className="text-muted-foreground hidden px-3 py-3 md:table-cell">{timeAgo(c.lastActiveAt)}</td>
                      <td className="py-3 pr-4" onClick={(e) => e.stopPropagation()}>
                        <DropdownMenu>
                          <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Row actions" />}>
                            <MoreHorizontal />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-44">
                            <DropdownMenuItem onClick={() => setViewId(c.id)}>
                              <UserCog /> View details
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openEdit(c)}>
                              <Pencil /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => {
                                navigator.clipboard?.writeText(c.email)
                                toast.success("Email copied to clipboard")
                              }}
                            >
                              <Mail /> Copy email
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem variant="destructive" onClick={() => setConfirmIds([c.id])}>
                              <Trash2 /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>
          {!loading && filtered.length === 0 && (
            <EmptyState
              title="No customers found"
              description="Try adjusting your search or filters to find what you’re looking for."
              action={
                <Button
                  variant="outline"
                  onClick={() => {
                    setQuery("")
                    setStatus(ALL)
                    setPlan(ALL)
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          )}
        </div>
        <Pagination page={page} pageSize={pageSize} total={filtered.length} onPage={setPage} onPageSize={setPageSize} />
      </Card>

      {/* Detail drawer */}
      <Sheet open={!!viewing} onOpenChange={(o) => !o && setViewId(null)}>
        <SheetContent className="overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-md">
          {viewing && (
            <>
              <SheetHeader className="border-b pb-4">
                <div className="flex items-center gap-3">
                  <PersonAvatar name={viewing.name} className="size-12 text-sm" />
                  <div className="min-w-0">
                    <SheetTitle className="text-base">{viewing.name}</SheetTitle>
                    <SheetDescription className="truncate">{viewing.company}</SheetDescription>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <StatusBadge status={viewing.status} />
                  <span className="rounded-md border px-1.5 py-0.5 text-xs font-medium">{viewing.plan}</span>
                  {viewing.tags.map((t) => (
                    <span key={t} className="bg-muted text-muted-foreground rounded-md px-1.5 py-0.5 text-xs">
                      {t}
                    </span>
                  ))}
                </div>
                <div className="mt-3 flex gap-2">
                  <Button size="sm" onClick={() => toast.success(`Email draft opened for ${viewing.name}`)}>
                    <Mail /> Send email
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => openEdit(viewing)}>
                    <Pencil /> Edit
                  </Button>
                  <Button size="sm" variant="ghost" className="text-destructive ml-auto" onClick={() => setConfirmIds([viewing.id])}>
                    <Trash2 />
                  </Button>
                </div>
              </SheetHeader>

              <div className="space-y-6 px-4 pb-6">
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: "MRR", value: formatCurrency(viewing.mrr) },
                    { label: "Seats", value: viewing.seats },
                    { label: "Health", value: `${viewing.healthScore}/100` },
                  ].map((s) => (
                    <div key={s.label} className="rounded-lg border p-3">
                      <div className="text-muted-foreground text-xs">{s.label}</div>
                      <div className="mt-1 font-semibold tabular-nums">{s.value}</div>
                    </div>
                  ))}
                </div>

                <section>
                  <h4 className="text-muted-foreground mb-2 text-xs font-medium tracking-wider uppercase">Contact</h4>
                  <dl className="space-y-2.5 text-sm">
                    {[
                      { icon: Mail, value: viewing.email },
                      { icon: Phone, value: viewing.phone || "—" },
                      { icon: Building2, value: viewing.company },
                      { icon: MapPin, value: viewing.country },
                      { icon: UserCog, value: `Owner: ${viewing.owner}` },
                      { icon: CalendarDays, value: `Customer since ${formatDate(viewing.createdAt)}` },
                    ].map((row, i) => (
                      <div key={i} className="flex items-center gap-3">
                        <row.icon className="text-muted-foreground size-4 shrink-0" />
                        <span className="truncate">{row.value}</span>
                      </div>
                    ))}
                  </dl>
                </section>

                {viewing.notes && (
                  <section>
                    <h4 className="text-muted-foreground mb-2 text-xs font-medium tracking-wider uppercase">Notes</h4>
                    <p className="bg-muted/50 text-muted-foreground rounded-lg p-3 text-sm">{viewing.notes}</p>
                  </section>
                )}

                <section>
                  <div className="mb-2 flex items-baseline justify-between">
                    <h4 className="text-muted-foreground text-xs font-medium tracking-wider uppercase">Recent invoices</h4>
                    <span className="text-muted-foreground text-xs">
                      {formatCurrency(viewingOrders.filter((o) => o.status === "paid").reduce((s, o) => s + o.amount, 0))} lifetime
                    </span>
                  </div>
                  {viewingOrders.length === 0 ? (
                    <p className="text-muted-foreground rounded-lg border border-dashed p-4 text-center text-sm">No invoices yet.</p>
                  ) : (
                    <ul className="divide-y rounded-lg border">
                      {viewingOrders.slice(0, 6).map((o) => (
                        <li key={o.id} className="flex items-center gap-3 px-3 py-2.5 text-sm">
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-medium">{o.product}</div>
                            <div className="text-muted-foreground text-xs">
                              {o.id} · {formatDate(o.date)}
                            </div>
                          </div>
                          <StatusBadge status={o.status} />
                          <span className="w-16 text-right font-medium tabular-nums">{formatCurrency(o.amount)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <CustomerFormDialog
        open={formOpen}
        onOpenChange={(o) => {
          setFormOpen(o)
          if (!o) setEditing(null)
        }}
        initial={editing}
        onSubmit={handleSubmit}
      />

      <AlertDialog open={!!confirmIds} onOpenChange={(o) => !o && setConfirmIds(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {confirmIds?.length === 1 ? "this customer" : `${confirmIds?.length} customers`}?</AlertDialogTitle>
            <AlertDialogDescription>
              The account{confirmIds && confirmIds.length > 1 ? "s" : ""} will be removed from your workspace. You can undo this right
              after.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmDelete}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
