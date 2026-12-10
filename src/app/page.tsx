"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { ArrowRight, Loader2, Sparkles, TrendingUp, Users } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Separator } from "@/components/ui/separator"
import { Logo } from "@/components/logo"
import { DEMO_USER, useData } from "@/lib/store"

export default function LoginPage() {
  const router = useRouter()
  const { signIn, user, ready } = useData()
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [errors, setErrors] = React.useState<{ email?: string; password?: string }>({})
  const [loading, setLoading] = React.useState<"form" | "demo" | null>(null)

  React.useEffect(() => {
    if (ready && user) router.replace("/dashboard")
  }, [ready, user, router])

  const enter = (mode: "form" | "demo") => {
    setLoading(mode)
    setTimeout(() => {
      signIn(
        mode === "form"
          ? {
              email,
              name: email
                .split("@")[0]
                .replace(/[._]/g, " ")
                .replace(/\b\w/g, (c) => c.toUpperCase()),
            }
          : undefined,
      )
      toast.success(`Welcome back${mode === "demo" ? `, ${DEMO_USER.name.split(" ")[0]}` : ""}!`)
      router.push("/dashboard")
    }, 700)
  }

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const next: typeof errors = {}
    if (!/^\S+@\S+\.\S+$/.test(email)) next.email = "Enter a valid work email."
    if (password.length < 6) next.password = "Password must be at least 6 characters."
    setErrors(next)
    if (Object.keys(next).length === 0) enter("form")
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-[1fr_1.1fr]">
      {/* Form side */}
      <section className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
          <h1 className="text-2xl font-semibold tracking-tight">Sign in to Nimbus</h1>
          <p className="text-muted-foreground mt-1.5 text-sm">Manage customers, track revenue and close deals faster.</p>

          <Button size="lg" className="mt-8 h-10 w-full" onClick={() => enter("demo")} disabled={loading !== null}>
            {loading === "demo" ? <Loader2 className="animate-spin" /> : <Sparkles />}
            Continue as demo user
          </Button>
          <p className="text-muted-foreground mt-2 text-center text-xs">No sign-up needed — explore with sample data.</p>

          <div className="text-muted-foreground my-6 flex items-center gap-3 text-xs">
            <Separator className="flex-1" />
            or sign in with email
            <Separator className="flex-1" />
          </div>

          <form onSubmit={onSubmit} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Work email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={!!errors.email}
                className="h-10"
              />
              {errors.email && <p className="text-destructive text-xs">{errors.email}</p>}
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <button
                  type="button"
                  className="text-primary text-xs font-medium hover:underline"
                  onClick={() => toast.info("Password reset is disabled in the demo.")}
                >
                  Forgot password?
                </button>
              </div>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={!!errors.password}
                className="h-10"
              />
              {errors.password && <p className="text-destructive text-xs">{errors.password}</p>}
            </div>
            <label className="text-muted-foreground flex items-center gap-2 text-sm">
              <Checkbox defaultChecked /> Keep me signed in
            </label>
            <Button type="submit" variant="outline" size="lg" className="h-10 w-full" disabled={loading !== null}>
              {loading === "form" ? <Loader2 className="animate-spin" /> : null}
              Sign in
              {loading !== "form" && <ArrowRight />}
            </Button>
          </form>
        </div>
        <p className="text-muted-foreground text-xs">© 2026 Nimbus Labs · Demo project with sample data</p>
      </section>

      {/* Brand side */}
      <section className="relative hidden overflow-hidden bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-800 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 size-96 rounded-full bg-violet-400/20 blur-3xl" />
        <div className="relative">
          <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">New · Revenue forecasting</span>
        </div>

        <div className="relative space-y-6">
          {/* Mini dashboard preview */}
          <div className="grid max-w-md grid-cols-2 gap-3">
            <div className="rounded-xl bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur">
              <div className="flex items-center gap-2 text-xs text-indigo-100">
                <TrendingUp className="size-3.5" /> Monthly revenue
              </div>
              <div className="mt-2 text-2xl font-semibold">$86,420</div>
              <div className="mt-1 text-xs text-emerald-300">+12.4% vs last month</div>
            </div>
            <div className="rounded-xl bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur">
              <div className="flex items-center gap-2 text-xs text-indigo-100">
                <Users className="size-3.5" /> Active customers
              </div>
              <div className="mt-2 text-2xl font-semibold">1,284</div>
              <div className="mt-1 text-xs text-emerald-300">+86 this month</div>
            </div>
            <div className="col-span-2 flex h-24 items-end gap-1.5 rounded-xl bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur">
              {[38, 45, 41, 52, 49, 60, 58, 66, 71, 69, 80, 92].map((h, i) => (
                <div key={i} className="flex-1 rounded-sm bg-white/70" style={{ height: `${h}%` }} />
              ))}
            </div>
          </div>

          <blockquote className="max-w-md">
            <p className="text-lg leading-relaxed font-medium">
              “Nimbus replaced three spreadsheets and a clunky legacy CRM. Our sales team finally has one place to see every account.”
            </p>
            <footer className="mt-4 flex items-center gap-3 text-sm">
              <div className="grid size-9 place-items-center rounded-full bg-white/20 font-semibold">JR</div>
              <div>
                <div className="font-medium">Jordan Reyes</div>
                <div className="text-indigo-200">VP of Sales, Brightline</div>
              </div>
            </footer>
          </blockquote>
        </div>
      </section>
    </main>
  )
}
