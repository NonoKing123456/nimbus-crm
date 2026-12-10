export type CustomerStatus = "active" | "trial" | "lead" | "churned"
export type Plan = "Starter" | "Pro" | "Enterprise"

export interface Customer {
  id: string
  name: string
  email: string
  phone: string
  company: string
  country: string
  plan: Plan
  status: CustomerStatus
  mrr: number
  seats: number
  owner: string
  healthScore: number
  tags: string[]
  createdAt: string
  lastActiveAt: string
  notes: string
}

export type OrderStatus = "paid" | "pending" | "refunded" | "failed"

export interface Order {
  id: string
  customerId: string
  customerName: string
  customerEmail: string
  company: string
  product: string
  quantity: number
  amount: number
  status: OrderStatus
  channel: string
  paymentMethod: string
  date: string
}

export interface MonthPoint {
  month: string
  revenue: number
  expenses: number
  newCustomers: number
}

export interface ActivityItem {
  type: "deal" | "signup" | "payment" | "ticket" | "churn"
  text: string
  target: string
  who: string
  minutesAgo: number
}
