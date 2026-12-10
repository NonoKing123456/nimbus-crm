"use client"

import * as React from "react"
import seedCustomers from "@/data/customers.json"
import seedOrders from "@/data/orders.json"
import type { Customer, Order, OrderStatus } from "@/lib/types"
import { REFERENCE_NOW } from "@/lib/format"

const STORAGE_KEY = "nimbus-demo-data-v1"
const AUTH_KEY = "nimbus-demo-auth"

export interface DemoUser {
  name: string
  email: string
  role: string
}

export const DEMO_USER: DemoUser = {
  name: "Alex Morgan",
  email: "alex@nimbus-demo.app",
  role: "Head of Sales",
}

interface DataContextValue {
  ready: boolean
  customers: Customer[]
  orders: Order[]
  user: DemoUser | null
  signIn: (user?: Partial<DemoUser>) => void
  signOut: () => void
  addCustomer: (c: Omit<Customer, "id" | "createdAt" | "lastActiveAt">) => Customer
  updateCustomer: (id: string, patch: Partial<Customer>) => void
  deleteCustomers: (ids: string[]) => Customer[]
  restoreCustomers: (list: Customer[]) => void
  setOrderStatus: (id: string, status: OrderStatus) => void
  resetDemoData: () => void
}

const DataContext = React.createContext<DataContextValue | null>(null)

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [customers, setCustomers] = React.useState<Customer[]>(seedCustomers as Customer[])
  const [orders, setOrders] = React.useState<Order[]>(seedOrders as Order[])
  const [user, setUser] = React.useState<DemoUser | null>(null)
  const [ready, setReady] = React.useState(false)

  // Hydrate from localStorage after mount (keeps SSR output deterministic).
  // Reading an external store once on mount is the intended use of this effect.
  /* eslint-disable react-hooks/set-state-in-effect */
  React.useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as { customers: Customer[]; orders: Order[] }
        if (Array.isArray(parsed.customers)) setCustomers(parsed.customers)
        if (Array.isArray(parsed.orders)) setOrders(parsed.orders)
      }
      const auth = localStorage.getItem(AUTH_KEY)
      if (auth) setUser(JSON.parse(auth))
    } catch {
      /* ignore corrupted storage */
    }
    setReady(true)
  }, [])
  /* eslint-enable react-hooks/set-state-in-effect */

  React.useEffect(() => {
    if (!ready) return
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ customers, orders }))
  }, [customers, orders, ready])

  const value = React.useMemo<DataContextValue>(
    () => ({
      ready,
      customers,
      orders,
      user,
      signIn: (u) => {
        const next = { ...DEMO_USER, ...u }
        localStorage.setItem(AUTH_KEY, JSON.stringify(next))
        setUser(next)
      },
      signOut: () => {
        localStorage.removeItem(AUTH_KEY)
        setUser(null)
      },
      addCustomer: (c) => {
        // Never earlier than the dataset snapshot, so new records sort first
        const now = new Date(Math.max(Date.now(), REFERENCE_NOW)).toISOString()
        const created: Customer = {
          ...c,
          id: `cus_${crypto.randomUUID().slice(0, 8)}`,
          createdAt: now,
          lastActiveAt: now,
        }
        setCustomers((prev) => [created, ...prev])
        return created
      },
      updateCustomer: (id, patch) => setCustomers((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c))),
      deleteCustomers: (ids) => {
        const set = new Set(ids)
        const removed = customers.filter((c) => set.has(c.id))
        setCustomers((prev) => prev.filter((c) => !set.has(c.id)))
        return removed
      },
      restoreCustomers: (list) => setCustomers((prev) => [...list, ...prev.filter((p) => !list.some((l) => l.id === p.id))]),
      setOrderStatus: (id, status) => setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o))),
      resetDemoData: () => {
        setCustomers(seedCustomers as Customer[])
        setOrders(seedOrders as Order[])
      },
    }),
    [ready, customers, orders, user],
  )

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useData() {
  const ctx = React.useContext(DataContext)
  if (!ctx) throw new Error("useData must be used inside <DataProvider>")
  return ctx
}
