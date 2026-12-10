"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { CornerDownLeft, FileText, LayoutDashboard, Search, Settings, ShoppingCart, Users } from "lucide-react"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { useData } from "@/lib/store"
import { avatarColor, formatCurrency, initials } from "@/lib/format"
import { cn } from "@/lib/utils"

type Result = {
  key: string
  group: string
  title: string
  subtitle?: string
  icon: React.ReactNode
  href: string
}

const pages: Result[] = [
  { key: "p-dash", group: "Pages", title: "Dashboard", href: "/dashboard", icon: <LayoutDashboard className="size-4" /> },
  { key: "p-cus", group: "Pages", title: "Customers", href: "/customers", icon: <Users className="size-4" /> },
  { key: "p-ord", group: "Pages", title: "Orders", href: "/orders", icon: <ShoppingCart className="size-4" /> },
  { key: "p-set", group: "Pages", title: "Settings", href: "/settings", icon: <Settings className="size-4" /> },
]

export function CommandSearch({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const router = useRouter()
  const { customers, orders } = useData()
  const [q, setQ] = React.useState("")
  const [active, setActive] = React.useState(0)

  const results = React.useMemo<Result[]>(() => {
    const term = q.trim().toLowerCase()
    if (!term) return pages
    const p = pages.filter((x) => x.title.toLowerCase().includes(term))
    const c = customers
      .filter((x) => [x.name, x.email, x.company].some((v) => v.toLowerCase().includes(term)))
      .slice(0, 5)
      .map<Result>((x) => ({
        key: x.id,
        group: "Customers",
        title: x.name,
        subtitle: `${x.company} · ${x.plan}`,
        href: `/customers?id=${x.id}`,
        icon: (
          <span className={cn("grid size-6 place-items-center rounded-full text-[10px] font-semibold", avatarColor(x.name))}>
            {initials(x.name)}
          </span>
        ),
      }))
    const o = orders
      .filter((x) => [x.id, x.customerName, x.product].some((v) => v.toLowerCase().includes(term)))
      .slice(0, 5)
      .map<Result>((x) => ({
        key: x.id,
        group: "Invoices",
        title: x.id,
        subtitle: `${x.customerName} · ${formatCurrency(x.amount)}`,
        href: `/orders?id=${x.id}`,
        icon: <FileText className="size-4" />,
      }))
    return [...p, ...c, ...o]
  }, [q, customers, orders])

  const go = (r: Result | undefined) => {
    if (!r) return
    onOpenChange(false)
    setQ("")
    router.push(r.href)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="top-[20%] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-xl">
        <DialogTitle className="sr-only">Search</DialogTitle>
        <div className="flex items-center gap-2 border-b px-4">
          <Search className="text-muted-foreground size-4" />
          <input
            autoFocus
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              setActive(0)
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault()
                setActive((a) => Math.min(a + 1, results.length - 1))
              } else if (e.key === "ArrowUp") {
                e.preventDefault()
                setActive((a) => Math.max(a - 1, 0))
              } else if (e.key === "Enter") {
                go(results[active])
              }
            }}
            placeholder="Search customers, invoices, pages…"
            className="placeholder:text-muted-foreground h-12 flex-1 bg-transparent text-sm outline-none"
          />
          <kbd className="bg-muted text-muted-foreground rounded border px-1.5 py-0.5 font-mono text-[10px]">ESC</kbd>
        </div>
        <div className="max-h-80 overflow-y-auto p-2">
          {results.length === 0 && <div className="text-muted-foreground py-10 text-center text-sm">No results for “{q}”.</div>}
          {results.map((r, i) => {
            const header = i === 0 || results[i - 1].group !== r.group ? r.group : null
            return (
              <React.Fragment key={r.key}>
                {header && (
                  <p className="text-muted-foreground px-2 pt-2 pb-1 text-[11px] font-medium tracking-wider uppercase">{header}</p>
                )}
                <button
                  onMouseEnter={() => setActive(i)}
                  onClick={() => go(r)}
                  className={cn("flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm", i === active ? "bg-muted" : "")}
                >
                  <span className="text-muted-foreground grid size-6 place-items-center">{r.icon}</span>
                  <span className="flex-1 truncate">
                    <span className="font-medium">{r.title}</span>
                    {r.subtitle && <span className="text-muted-foreground ml-2">{r.subtitle}</span>}
                  </span>
                  {i === active && <CornerDownLeft className="text-muted-foreground size-3.5" />}
                </button>
              </React.Fragment>
            )
          })}
        </div>
      </DialogContent>
    </Dialog>
  )
}
