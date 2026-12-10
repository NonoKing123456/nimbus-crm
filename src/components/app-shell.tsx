"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import {
  Bell,
  CreditCard,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Moon,
  RotateCcw,
  Search,
  Settings,
  ShoppingCart,
  Sun,
  User,
  Users,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { Logo } from "@/components/logo"
import { CommandSearch } from "@/components/command-search"
import { useData } from "@/lib/store"
import { initials, minutesAgoLabel } from "@/lib/format"
import { cn } from "@/lib/utils"

const nav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/orders", label: "Orders", icon: ShoppingCart },
  { href: "/settings", label: "Settings", icon: Settings },
]

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()
  const { customers, orders } = useData()
  const counts: Record<string, number> = {
    "/customers": customers.length,
    "/orders": orders.filter((o) => o.status === "pending").length,
  }
  return (
    <nav className="flex flex-1 flex-col gap-1">
      <p className="text-muted-foreground px-3 pb-1 text-[11px] font-medium tracking-wider uppercase">Workspace</p>
      {nav.map((item) => {
        const active = pathname === item.href || pathname.startsWith(item.href + "/")
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <item.icon className="size-4" />
            <span className="flex-1">{item.label}</span>
            {counts[item.href] != null && (
              <span
                className={cn(
                  "rounded-md px-1.5 py-0.5 text-[11px] tabular-nums",
                  active ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground",
                )}
              >
                {counts[item.href]}
              </span>
            )}
          </Link>
        )
      })}
    </nav>
  )
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col gap-6 p-4">
      <Logo className="px-2 pt-1" />
      <SidebarNav onNavigate={onNavigate} />
      <div className="from-primary/10 rounded-xl border bg-gradient-to-br to-violet-500/5 p-4">
        <p className="text-sm font-semibold">Upgrade to Business</p>
        <p className="text-muted-foreground mt-1 text-xs">Unlock forecasting, custom roles and audit logs.</p>
        <Button size="sm" className="mt-3 w-full" onClick={() => toast.success("Thanks! Our team will reach out shortly.")}>
          View plans
        </Button>
      </div>
      <button
        onClick={() => toast.info("Support chat is not connected in the demo.")}
        className="text-muted-foreground hover:bg-muted hover:text-foreground flex items-center gap-3 rounded-lg px-3 py-2 text-sm"
      >
        <LifeBuoy className="size-4" /> Help & support
      </button>
    </div>
  )
}

const notifications = [
  { title: "New Enterprise lead", body: "Brightline Inc. requested a demo", minutes: 8, unread: true },
  { title: "Payment failed", body: "INV-24999 — card declined", minutes: 42, unread: true },
  { title: "Weekly report ready", body: "Revenue is up 12.4% week over week", minutes: 180, unread: true },
  { title: "Liam Chen mentioned you", body: "“Can you review the Kessler renewal?”", minutes: 1440, unread: false },
]

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  return (
    <Button variant="ghost" size="icon" aria-label="Toggle theme" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
      <Sun className="hidden dark:block" />
      <Moon className="dark:hidden" />
    </Button>
  )
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const { ready, user, signOut, resetDemoData } = useData()
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const [searchOpen, setSearchOpen] = React.useState(false)
  const [unread, setUnread] = React.useState(notifications.filter((n) => n.unread).length)

  React.useEffect(() => {
    if (ready && !user) router.replace("/")
  }, [ready, user, router])

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setSearchOpen((o) => !o)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  return (
    <div className="bg-muted/30 flex min-h-screen">
      <aside className="bg-sidebar sticky top-0 hidden h-screen w-64 shrink-0 border-r lg:block">
        <SidebarContent />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="bg-sidebar w-72 p-0" showCloseButton={false}>
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarContent onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="bg-background/80 sticky top-0 z-30 flex h-14 items-center gap-2 border-b px-4 backdrop-blur-md sm:px-6">
          <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu" onClick={() => setMobileOpen(true)}>
            <Menu />
          </Button>

          <button
            onClick={() => setSearchOpen(true)}
            className="bg-muted/40 text-muted-foreground hover:bg-muted flex h-9 w-full max-w-sm min-w-0 items-center gap-2 rounded-lg border px-3 text-sm transition-colors"
          >
            <Search className="size-4 shrink-0" />
            <span className="min-w-0 flex-1 truncate text-left">Search customers, invoices…</span>
            <kbd className="bg-background hidden rounded border px-1.5 py-0.5 font-mono text-[10px] sm:inline">Ctrl K</kbd>
          </button>

          <div className="ml-auto flex items-center gap-1">
            <ThemeToggle />

            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label="Notifications" className="relative" />}>
                <Bell />
                {unread > 0 && (
                  <span className="absolute top-1 right-1 grid size-4 place-items-center rounded-full bg-rose-500 text-[10px] font-semibold text-white">
                    {unread}
                  </span>
                )}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="flex items-center justify-between">
                    <span className="text-foreground text-sm font-semibold">Notifications</span>
                    <button className="text-primary text-xs font-medium hover:underline" onClick={() => setUnread(0)}>
                      Mark all read
                    </button>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                {notifications.map((n, i) => (
                  <DropdownMenuItem key={i} className="items-start gap-3 py-2">
                    <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.unread && unread > 0 ? "bg-primary" : "bg-transparent")} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{n.title}</p>
                      <p className="text-muted-foreground truncate text-xs">{n.body}</p>
                    </div>
                    <span className="text-muted-foreground shrink-0 text-[11px]">{minutesAgoLabel(n.minutes)}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {!user ? (
              <Skeleton className="ml-1 h-8 w-32 rounded-lg" />
            ) : (
              <DropdownMenu>
                <DropdownMenuTrigger render={<Button variant="ghost" className="h-9 gap-2 pr-2 pl-1" />}>
                  <Avatar className="size-7">
                    <AvatarFallback className="bg-primary/15 text-primary text-xs font-semibold">{initials(user.name)}</AvatarFallback>
                  </Avatar>
                  <span className="hidden text-sm font-medium md:inline">{user.name}</span>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel>
                      <p className="text-foreground text-sm font-medium">{user.name}</p>
                      <p className="text-muted-foreground truncate text-xs font-normal">{user.email}</p>
                    </DropdownMenuLabel>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => router.push("/settings")}>
                    <User /> Profile
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push("/settings#billing")}>
                    <CreditCard /> Billing
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => {
                      resetDemoData()
                      toast.success("Demo data has been reset.")
                    }}
                  >
                    <RotateCcw /> Reset demo data
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => {
                      signOut()
                      router.replace("/")
                    }}
                  >
                    <LogOut /> Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      <CommandSearch open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  )
}
