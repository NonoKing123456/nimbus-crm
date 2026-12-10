"use client"

import * as React from "react"
import { CheckCircle2, Clock, Download, FileText, Printer, RotateCcw, Search, Send, XCircle } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
import { useData } from "@/lib/store"
import type { OrderStatus } from "@/lib/types"
import { downloadCsv, formatCurrency, formatCurrencyCents, formatDate, formatDateTime, REFERENCE_NOW } from "@/lib/format"
import { cn } from "@/lib/utils"

type Tab = "all" | OrderStatus
type SortKey = "date" | "amount" | "customerName"

const periodItems = [
  { value: "all", label: "All time" },
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
]

export default function OrdersPage() {
  const { orders, setOrderStatus } = useData()
  const loading = useFakeLoading()
  const [tab, setTabRaw] = React.useState<Tab>("all")
  const [query, setQueryRaw] = React.useState("")
  const [period, setPeriodRaw] = React.useState("30")
  const [sort, setSort] = React.useState<SortState<SortKey>>({ key: "date", dir: "desc" })
  const [page, setPage] = React.useState(1)
  const [pageSize, setPageSize] = React.useState(10)
  const [viewId, setViewId] = React.useState<string | null>(null)
  // Changing any filter jumps back to the first page
  const setTab = (v: Tab) => (setTabRaw(v), setPage(1))
  const setQuery = (v: string) => (setQueryRaw(v), setPage(1))
  const setPeriod = (v: string) => (setPeriodRaw(v), setPage(1))

  const inPeriod = React.useMemo(() => {
    if (period === "all") return orders
    const from = REFERENCE_NOW - Number(period) * 86_400_000
    return orders.filter((o) => Date.parse(o.date) > from)
  }, [orders, period])

  const counts = React.useMemo(() => {
    const c = { all: inPeriod.length, paid: 0, pending: 0, refunded: 0, failed: 0 }
    const sums = { paid: 0, pending: 0, refunded: 0, failed: 0 }
    for (const o of inPeriod) {
      c[o.status]++
      sums[o.status] += o.amount
    }
    return { c, sums }
  }, [inPeriod])

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = inPeriod.filter(
      (o) =>
        (tab === "all" || o.status === tab) &&
        (!q ||
          o.id.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.product.toLowerCase().includes(q) ||
          o.company.toLowerCase().includes(q)),
    )
    const dir = sort.dir === "asc" ? 1 : -1
    return [...list].sort((a, b) => {
      if (sort.key === "amount") return (a.amount - b.amount) * dir
      return a[sort.key].localeCompare(b[sort.key]) * dir
    })
  }, [inPeriod, tab, query, sort])

  const rows = filtered.slice((page - 1) * pageSize, page * pageSize)
  const viewing = orders.find((o) => o.id === viewId) ?? null

  const changeStatus = (id: string, status: OrderStatus, msg: string) => {
    const prev = orders.find((o) => o.id === id)?.status
    setOrderStatus(id, status)
    toast.success(msg, prev ? { action: { label: "Undo", onClick: () => setOrderStatus(id, prev) } } : undefined)
  }

  const summary = [
    { label: "Collected", value: counts.sums.paid, count: counts.c.paid, icon: CheckCircle2, cls: "text-emerald-600 bg-emerald-500/10" },
    { label: "Outstanding", value: counts.sums.pending, count: counts.c.pending, icon: Clock, cls: "text-amber-600 bg-amber-500/10" },
    { label: "Refunded", value: counts.sums.refunded, count: counts.c.refunded, icon: RotateCcw, cls: "text-zinc-600 bg-zinc-500/10" },
    { label: "Failed", value: counts.sums.failed, count: counts.c.failed, icon: XCircle, cls: "text-rose-600 bg-rose-500/10" },
  ]

  return (
    <>
      <React.Suspense fallback={null}>
        <IdParamWatcher
          onId={(id) => {
            setPeriod("all")
            setViewId(id)
          }}
        />
      </React.Suspense>

      <PageHeader
        title="Orders"
        description="Track invoices, payments and refunds."
        actions={
          <>
            <Select items={periodItems} value={period} onValueChange={(v) => setPeriod(v ?? "all")}>
              <SelectTrigger className="w-[150px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {periodItems.map((p) => (
                  <SelectItem key={p.value} value={p.value}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              onClick={() => {
                downloadCsv(
                  "orders.csv",
                  filtered.map((o) => ({
                    invoice: o.id,
                    customer: o.customerName,
                    company: o.company,
                    product: o.product,
                    amount: o.amount,
                    status: o.status,
                    channel: o.channel,
                    date: o.date,
                  })),
                )
                toast.success(`Exported ${filtered.length} orders to CSV`)
              }}
            >
              <Download /> Export CSV
            </Button>
          </>
        }
      />

      <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summary.map((s) => (
          <Card key={s.label} className="py-4">
            <CardContent className="flex items-center gap-4 px-4">
              <div className={cn("grid size-10 place-items-center rounded-lg", s.cls)}>
                <s.icon className="size-5" />
              </div>
              <div>
                <div className="text-muted-foreground text-xs">{s.label}</div>
                <div className="text-lg font-semibold tabular-nums">
                  {loading ? <Skeleton className="mt-1 h-5 w-24" /> : formatCurrency(s.value)}
                </div>
                <div className="text-muted-foreground text-xs">{s.count} invoices</div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="gap-0 overflow-hidden py-0">
        <div className="flex flex-col gap-3 border-b p-3 lg:flex-row lg:items-center lg:justify-between">
          <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)} className="no-scrollbar max-w-full overflow-x-auto">
            <TabsList className="group-data-horizontal/tabs:h-9">
              {(["all", "paid", "pending", "refunded", "failed"] as Tab[]).map((t) => (
                <TabsTrigger key={t} value={t} className="gap-1.5 px-2.5 capitalize">
                  {t}
                  <span className="bg-muted-foreground/10 rounded-md px-1.5 py-px text-[11px] leading-4 tabular-nums">{counts.c[t]}</span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <div className="relative lg:w-72">
            <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search invoice, customer, product…"
              className="pl-8"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/40 text-muted-foreground border-b text-left text-xs">
                <th className="py-2.5 pl-4 font-medium">Invoice</th>
                <th className="px-3 py-2.5 font-medium">
                  <SortHeader label="Customer" sortKey="customerName" sort={sort} onSort={setSort} />
                </th>
                <th className="hidden px-3 py-2.5 font-medium lg:table-cell">Product</th>
                <th className="hidden px-3 py-2.5 font-medium md:table-cell">
                  <SortHeader label="Date" sortKey="date" sort={sort} onSort={setSort} />
                </th>
                <th className="hidden px-3 py-2.5 font-medium xl:table-cell">Channel</th>
                <th className="px-3 py-2.5 font-medium">Status</th>
                <th className="py-2.5 pr-4 text-right font-medium">
                  <SortHeader label="Amount" sortKey="amount" sort={sort} onSort={setSort} />
                </th>
              </tr>
            </thead>
            <tbody>
              {loading
                ? Array.from({ length: pageSize }).map((_, i) => (
                    <tr key={i} className="border-b">
                      <td colSpan={7} className="px-4 py-3">
                        <Skeleton className="h-5 w-full" />
                      </td>
                    </tr>
                  ))
                : rows.map((o) => (
                    <tr
                      key={o.id}
                      onClick={() => setViewId(o.id)}
                      className="hover:bg-muted/40 cursor-pointer border-b transition-colors last:border-0"
                    >
                      <td className="py-3 pl-4 font-mono text-xs font-medium whitespace-nowrap">{o.id}</td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2.5">
                          <PersonAvatar name={o.customerName} className="size-7 text-[10px]" />
                          <div className="min-w-0">
                            <div className="truncate font-medium">{o.customerName}</div>
                            <div className="text-muted-foreground truncate text-xs">{o.company}</div>
                          </div>
                        </div>
                      </td>
                      <td className="text-muted-foreground hidden px-3 py-3 lg:table-cell">
                        {o.product}
                        {o.quantity > 1 && <span className="ml-1 text-xs">×{o.quantity}</span>}
                      </td>
                      <td className="text-muted-foreground hidden px-3 py-3 md:table-cell">{formatDate(o.date)}</td>
                      <td className="text-muted-foreground hidden px-3 py-3 xl:table-cell">{o.channel}</td>
                      <td className="px-3 py-3">
                        <StatusBadge status={o.status} />
                      </td>
                      <td className="py-3 pr-4 text-right font-medium tabular-nums">{formatCurrency(o.amount)}</td>
                    </tr>
                  ))}
            </tbody>
          </table>
          {!loading && filtered.length === 0 && (
            <EmptyState title="No orders match" description="Try a different status, period or search term." />
          )}
        </div>
        <Pagination page={page} pageSize={pageSize} total={filtered.length} onPage={setPage} onPageSize={setPageSize} />
      </Card>

      {/* Invoice drawer */}
      <Sheet open={!!viewing} onOpenChange={(o) => !o && setViewId(null)}>
        <SheetContent className="overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-md">
          {viewing && (
            <>
              <SheetHeader className="border-b pb-4">
                <div className="text-muted-foreground flex items-center gap-2 text-xs">
                  <FileText className="size-3.5" /> Invoice
                </div>
                <SheetTitle className="font-mono text-lg">{viewing.id}</SheetTitle>
                <SheetDescription>Issued {formatDateTime(viewing.date)} UTC</SheetDescription>
                <div className="mt-2">
                  <StatusBadge status={viewing.status} />
                </div>
              </SheetHeader>

              <div className="space-y-6 px-4">
                <div className="flex items-center gap-3 rounded-lg border p-3">
                  <PersonAvatar name={viewing.customerName} />
                  <div className="min-w-0 text-sm">
                    <div className="font-medium">{viewing.customerName}</div>
                    <div className="text-muted-foreground truncate text-xs">
                      {viewing.customerEmail} · {viewing.company}
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="text-muted-foreground mb-2 text-xs font-medium tracking-wider uppercase">Line items</h4>
                  <div className="rounded-lg border text-sm">
                    <div className="flex items-center justify-between p-3">
                      <div>
                        <div className="font-medium">{viewing.product}</div>
                        <div className="text-muted-foreground text-xs">
                          {viewing.quantity} × {formatCurrencyCents(viewing.amount / viewing.quantity)}
                        </div>
                      </div>
                      <span className="tabular-nums">{formatCurrencyCents(viewing.amount)}</span>
                    </div>
                    <div className="text-muted-foreground space-y-1.5 border-t p-3">
                      <div className="flex justify-between">
                        <span>Subtotal</span>
                        <span className="tabular-nums">{formatCurrencyCents(viewing.amount)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Tax (0%)</span>
                        <span className="tabular-nums">$0.00</span>
                      </div>
                      <div className="text-foreground flex justify-between pt-1 text-base font-semibold">
                        <span>Total</span>
                        <span className="tabular-nums">{formatCurrencyCents(viewing.amount)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <dl className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <dt className="text-muted-foreground text-xs">Payment method</dt>
                    <dd className="mt-0.5 font-medium">{viewing.paymentMethod}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground text-xs">Channel</dt>
                    <dd className="mt-0.5 font-medium">{viewing.channel}</dd>
                  </div>
                </dl>
              </div>

              <SheetFooter className="mt-auto border-t">
                {viewing.status === "pending" && (
                  <>
                    <Button onClick={() => changeStatus(viewing.id, "paid", `${viewing.id} marked as paid`)}>
                      <CheckCircle2 /> Mark as paid
                    </Button>
                    <Button variant="outline" onClick={() => toast.success(`Reminder sent to ${viewing.customerEmail}`)}>
                      <Send /> Send reminder
                    </Button>
                  </>
                )}
                {viewing.status === "failed" && (
                  <Button onClick={() => changeStatus(viewing.id, "paid", "Payment retried successfully")}>
                    <RotateCcw /> Retry payment
                  </Button>
                )}
                {viewing.status === "paid" && (
                  <Button
                    variant="outline"
                    onClick={() => changeStatus(viewing.id, "refunded", `${formatCurrency(viewing.amount)} refunded`)}
                  >
                    <RotateCcw /> Issue refund
                  </Button>
                )}
                <Button variant="ghost" onClick={() => toast.success("Invoice PDF downloaded")}>
                  <Printer /> Download PDF
                </Button>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  )
}
