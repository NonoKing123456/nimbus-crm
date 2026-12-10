"use client"

import * as React from "react"
import Link from "next/link"
import { Area, CartesianGrid, Cell, Line, Pie, PieChart, XAxis, YAxis, ComposedChart } from "recharts"
import {
  ArrowDownRight,
  ArrowUpRight,
  CircleDollarSign,
  CreditCard,
  Download,
  MessageSquare,
  ShoppingBag,
  UserMinus,
  UserPlus,
  Users,
  Handshake,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PageHeader, PersonAvatar, StatusBadge, useFakeLoading } from "@/components/shared"
import { useData } from "@/lib/store"
import { computeDashboard, RANGES, type RangeKey } from "@/lib/metrics"
import { formatCompact, formatCurrency, formatCurrencyCents, minutesAgoLabel, timeAgo } from "@/lib/format"
import analytics from "@/data/analytics.json"
import type { ActivityItem } from "@/lib/types"
import { cn } from "@/lib/utils"

const revenueConfig = {
  revenue: { label: "Revenue", color: "var(--chart-1)" },
  previous: { label: "Previous period", color: "var(--muted-foreground)" },
} satisfies ChartConfig

const channelColors = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"]

function Kpi({
  title,
  value,
  change,
  icon: Icon,
  hint,
}: {
  title: string
  value: string
  change: number | null
  icon: React.ElementType
  hint: string
}) {
  const up = (change ?? 0) >= 0
  return (
    <Card className="gap-3">
      <CardHeader>
        <CardDescription className="font-medium">{title}</CardDescription>
        <CardAction>
          <div className="bg-primary/10 text-primary grid size-8 place-items-center rounded-lg">
            <Icon className="size-4" />
          </div>
        </CardAction>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-semibold tracking-tight tabular-nums">{value}</div>
        <div className="mt-1.5 flex items-center gap-1.5 text-xs">
          {change != null && (
            <span
              className={cn(
                "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-medium",
                up ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : "bg-rose-500/10 text-rose-700 dark:text-rose-400",
              )}
            >
              {up ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
              {Math.abs(change).toFixed(1)}%
            </span>
          )}
          <span className="text-muted-foreground">{hint}</span>
        </div>
      </CardContent>
    </Card>
  )
}

const activityIcon: Record<ActivityItem["type"], { icon: React.ElementType; cls: string }> = {
  deal: { icon: Handshake, cls: "bg-emerald-500/10 text-emerald-600" },
  signup: { icon: UserPlus, cls: "bg-sky-500/10 text-sky-600" },
  payment: { icon: CreditCard, cls: "bg-indigo-500/10 text-indigo-600" },
  ticket: { icon: MessageSquare, cls: "bg-amber-500/10 text-amber-600" },
  churn: { icon: UserMinus, cls: "bg-rose-500/10 text-rose-600" },
}

export default function DashboardPage() {
  const { orders, customers, user } = useData()
  const [range, setRange] = React.useState<RangeKey>("30d")
  const loading = useFakeLoading()
  const d = React.useMemo(() => computeDashboard(orders, customers, range), [orders, customers, range])
  const channelTotal = d.channels.reduce((s, c) => s + c.value, 0)
  const hint = range === "12m" ? "past year" : "vs previous period"

  return (
    <>
      <PageHeader
        title={`Good morning, ${user?.name.split(" ")[0] ?? "there"} 👋`}
        description="Here’s what’s happening with your business today."
        actions={
          <>
            <Tabs value={range} onValueChange={(v) => setRange(v as RangeKey)}>
              <TabsList>
                <TabsTrigger value="30d">30 days</TabsTrigger>
                <TabsTrigger value="90d">90 days</TabsTrigger>
                <TabsTrigger value="12m">12 months</TabsTrigger>
              </TabsList>
            </Tabs>
            <Button variant="outline" onClick={() => toast.success("Report exported", { description: `${RANGES[range].label} · PDF` })}>
              <Download /> Export
            </Button>
          </>
        }
      />

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[132px] rounded-xl" />)
        ) : (
          <>
            <Kpi
              title="Total revenue"
              value={formatCurrency(d.kpis.revenue.value)}
              change={d.kpis.revenue.change}
              icon={CircleDollarSign}
              hint={hint}
            />
            <Kpi
              title="Orders"
              value={d.kpis.orders.value.toLocaleString("en-US")}
              change={d.kpis.orders.change}
              icon={ShoppingBag}
              hint={hint}
            />
            <Kpi
              title="New customers"
              value={d.kpis.newCustomers.value.toLocaleString("en-US")}
              change={d.kpis.newCustomers.change}
              icon={Users}
              hint={hint}
            />
            <Kpi
              title="Avg. order value"
              value={formatCurrencyCents(d.kpis.aov.value)}
              change={d.kpis.aov.change}
              icon={CreditCard}
              hint={hint}
            />
          </>
        )}
      </div>

      {/* Charts */}
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Revenue overview</CardTitle>
            <CardDescription>
              {RANGES[range].label} · MRR {formatCurrency(d.mrr)} from {d.activeSubs} active subscriptions
            </CardDescription>
            <CardAction className="text-muted-foreground hidden items-center gap-4 text-xs sm:flex">
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-[var(--chart-1)]" /> Revenue
              </span>
              {range !== "12m" && (
                <span className="flex items-center gap-1.5">
                  <span className="border-muted-foreground h-0.5 w-3 border-t-2 border-dashed" /> Previous period
                </span>
              )}
            </CardAction>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-[300px] w-full" />
            ) : (
              <ChartContainer config={revenueConfig} className="aspect-auto h-[300px] w-full">
                <ComposedChart data={d.series} margin={{ left: 4, right: 8, top: 8 }}>
                  <defs>
                    <linearGradient id="fillRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--color-revenue)" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="var(--color-revenue)" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} />
                  <YAxis tickLine={false} axisLine={false} width={48} tickFormatter={(v) => `$${formatCompact(v as number)}`} />
                  <ChartTooltip
                    cursor={false}
                    content={
                      <ChartTooltipContent
                        indicator="dot"
                        formatter={(value, name) => (
                          <div className="flex w-full items-center justify-between gap-4">
                            <span className="text-muted-foreground">
                              {revenueConfig[name as keyof typeof revenueConfig]?.label ?? name}
                            </span>
                            <span className="font-mono font-medium tabular-nums">{formatCurrency(Number(value))}</span>
                          </div>
                        )}
                      />
                    }
                  />
                  {range !== "12m" && (
                    <Line
                      dataKey="previous"
                      type="monotone"
                      stroke="var(--color-previous)"
                      strokeOpacity={0.5}
                      strokeDasharray="4 4"
                      dot={false}
                      strokeWidth={1.5}
                    />
                  )}
                  <Area dataKey="revenue" type="monotone" fill="url(#fillRevenue)" stroke="var(--color-revenue)" strokeWidth={2} />
                </ComposedChart>
              </ChartContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Sales by channel</CardTitle>
            <CardDescription>Where paid revenue comes from</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-[300px] w-full" />
            ) : (
              <>
                <ChartContainer config={{}} className="relative mx-auto aspect-square h-[180px]">
                  <PieChart>
                    <ChartTooltip
                      cursor={false}
                      content={<ChartTooltipContent hideLabel formatter={(v, n) => `${n}: ${formatCurrency(Number(v))}`} />}
                    />
                    <Pie
                      data={d.channels}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={58}
                      outerRadius={84}
                      strokeWidth={3}
                      stroke="var(--card)"
                      paddingAngle={2}
                    >
                      {d.channels.map((_, i) => (
                        <Cell key={i} fill={channelColors[i % channelColors.length]} />
                      ))}
                    </Pie>
                  </PieChart>
                </ChartContainer>
                <div className="pointer-events-none -mt-[118px] mb-[62px] text-center">
                  <div className="text-lg font-semibold tabular-nums">${formatCompact(channelTotal)}</div>
                  <div className="text-muted-foreground text-[11px]">total</div>
                </div>
                <ul className="mt-6 space-y-2.5">
                  {d.channels.map((c, i) => (
                    <li key={c.name} className="flex items-center gap-2 text-sm">
                      <span className="size-2.5 rounded-sm" style={{ background: channelColors[i % channelColors.length] }} />
                      <span className="text-muted-foreground flex-1">{c.name}</span>
                      <span className="font-medium tabular-nums">{formatCurrency(c.value)}</span>
                      <span className="text-muted-foreground w-11 text-right text-xs tabular-nums">
                        {((c.value / Math.max(1, channelTotal)) * 100).toFixed(0)}%
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Lists */}
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Recent orders</CardTitle>
            <CardDescription>Latest transactions across all customers</CardDescription>
            <CardAction>
              <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/orders" />}>
                View all
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="px-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/40 text-muted-foreground border-y text-left text-xs">
                    <th className="px-6 py-2 font-medium">Customer</th>
                    <th className="hidden px-3 py-2 font-medium md:table-cell">Product</th>
                    <th className="px-3 py-2 font-medium">Status</th>
                    <th className="px-6 py-2 text-right font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.slice(0, 6).map((o) => (
                    <tr key={o.id} className="hover:bg-muted/30 border-b last:border-0">
                      <td className="px-6 py-3">
                        <div className="flex items-center gap-3">
                          <PersonAvatar name={o.customerName} />
                          <div className="min-w-0">
                            <div className="truncate font-medium">{o.customerName}</div>
                            <div className="text-muted-foreground truncate text-xs">
                              {o.id} · {timeAgo(o.date)}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="text-muted-foreground hidden px-3 py-3 md:table-cell">{o.product}</td>
                      <td className="px-3 py-3">
                        <StatusBadge status={o.status} />
                      </td>
                      <td className="px-6 py-3 text-right font-medium tabular-nums">{formatCurrency(o.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Top customers</CardTitle>
              <CardDescription>By paid revenue · {RANGES[range].label.toLowerCase()}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {d.topCustomers.map((c) => (
                <div key={c.id} className="flex items-center gap-3">
                  <PersonAvatar name={c.company} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-sm font-medium">{c.company}</span>
                      <span className="text-sm font-medium tabular-nums">{formatCurrency(c.revenue)}</span>
                    </div>
                    <div className="bg-muted mt-1.5 h-1.5 overflow-hidden rounded-full">
                      <div
                        className="bg-primary h-full rounded-full"
                        style={{ width: `${(c.revenue / Math.max(1, d.topCustomers[0]?.revenue ?? 1)) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="before:bg-border relative space-y-4 before:absolute before:top-2 before:bottom-2 before:left-[15px] before:w-px">
                {(analytics.activity as ActivityItem[]).slice(0, 5).map((a, i) => {
                  const meta = activityIcon[a.type]
                  return (
                    <li key={i} className="relative flex gap-3">
                      <span className={cn("ring-card relative z-10 grid size-8 shrink-0 place-items-center rounded-full ring-4", meta.cls)}>
                        <meta.icon className="size-3.5" />
                      </span>
                      <div className="min-w-0 pt-0.5 text-sm">
                        <p className="leading-snug">
                          <span className="font-medium">{a.who}</span> <span className="text-muted-foreground">{a.text}</span>{" "}
                          <span className="font-medium">{a.target}</span>
                        </p>
                        <p className="text-muted-foreground mt-0.5 text-xs">{minutesAgoLabel(a.minutesAgo)}</p>
                      </div>
                    </li>
                  )
                })}
              </ol>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  )
}
