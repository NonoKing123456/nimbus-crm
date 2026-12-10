import type { Customer, Order } from "@/lib/types"
import { REFERENCE_NOW } from "@/lib/format"

export type RangeKey = "30d" | "90d" | "12m"
export const RANGES: Record<RangeKey, { days: number; buckets: number; label: string }> = {
  "30d": { days: 30, buckets: 15, label: "Last 30 days" },
  "90d": { days: 91, buckets: 13, label: "Last 90 days" },
  "12m": { days: 365, buckets: 12, label: "Last 12 months" },
}

const DAY = 86_400_000
const labelFmt = {
  day: new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }),
  month: new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }),
}

// null when there is no comparable previous period (e.g. before the dataset starts)
const pctChange = (cur: number, prev: number): number | null => (prev === 0 ? null : ((cur - prev) / prev) * 100)

export function computeDashboard(orders: Order[], customers: Customer[], range: RangeKey) {
  const { days, buckets } = RANGES[range]
  const end = REFERENCE_NOW
  const start = end - days * DAY
  const prevStart = start - days * DAY
  const bucketMs = (days * DAY) / buckets

  const cur = { revenue: 0, orders: 0, paid: 0, refunds: 0 }
  const prev = { revenue: 0, orders: 0, paid: 0, refunds: 0 }
  const series = Array.from({ length: buckets }, (_, i) => {
    const bEnd = start + (i + 1) * bucketMs
    return {
      label: range === "12m" ? labelFmt.month.format(bEnd - DAY) : labelFmt.day.format(bEnd - DAY),
      revenue: 0,
      previous: 0,
      orders: 0,
    }
  })
  const channels = new Map<string, number>()
  const byCustomer = new Map<string, { name: string; company: string; revenue: number; orders: number }>()

  for (const o of orders) {
    const t = Date.parse(o.date)
    const paid = o.status === "paid"
    if (t > start && t <= end) {
      cur.orders++
      if (paid) {
        cur.paid++
        cur.revenue += o.amount
        const idx = Math.min(buckets - 1, Math.floor((t - start) / bucketMs))
        series[idx].revenue += o.amount
        series[idx].orders++
        channels.set(o.channel, (channels.get(o.channel) ?? 0) + o.amount)
        const c = byCustomer.get(o.customerId) ?? { name: o.customerName, company: o.company, revenue: 0, orders: 0 }
        c.revenue += o.amount
        c.orders++
        byCustomer.set(o.customerId, c)
      }
      if (o.status === "refunded") cur.refunds += o.amount
    } else if (t > prevStart && t <= start) {
      prev.orders++
      if (paid) {
        prev.paid++
        prev.revenue += o.amount
        const idx = Math.min(buckets - 1, Math.floor((t - prevStart) / bucketMs))
        series[idx].previous += o.amount
      }
      if (o.status === "refunded") prev.refunds += o.amount
    }
  }

  const newCustomers = customers.filter((c) => {
    const t = Date.parse(c.createdAt)
    return t > start && t <= end
  }).length
  const prevNewCustomers = customers.filter((c) => {
    const t = Date.parse(c.createdAt)
    return t > prevStart && t <= start
  }).length

  const activeSubs = customers.filter((c) => c.status === "active" || c.status === "trial")
  const mrr = activeSubs.reduce((s, c) => s + c.mrr, 0)

  // The dataset starts ~a year ago, so a 12-month "previous period" would be misleading
  const cmp = (c: number, p: number) => (range === "12m" ? null : pctChange(c, p))

  return {
    kpis: {
      revenue: { value: cur.revenue, change: cmp(cur.revenue, prev.revenue) },
      orders: { value: cur.orders, change: cmp(cur.orders, prev.orders) },
      newCustomers: { value: newCustomers, change: cmp(newCustomers, prevNewCustomers) },
      aov: {
        value: cur.revenue / Math.max(1, cur.paid),
        change: cmp(cur.revenue / Math.max(1, cur.paid), prev.revenue / Math.max(1, prev.paid)),
      },
    },
    mrr,
    activeSubs: activeSubs.length,
    series,
    channels: [...channels.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value),
    topCustomers: [...byCustomer.entries()]
      .map(([id, v]) => ({ id, ...v }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5),
  }
}
