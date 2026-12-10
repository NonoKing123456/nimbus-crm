"use client"

import * as React from "react"
import { useTheme } from "next-themes"
import { Check, CreditCard, Loader2, Monitor, Moon, MoreHorizontal, Sun, UserPlus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { PageHeader, PersonAvatar } from "@/components/shared"
import { useData } from "@/lib/store"
import { cn } from "@/lib/utils"

const TABS = ["profile", "team", "notifications", "appearance", "billing"] as const
type TabKey = (typeof TABS)[number]

const ROLE_ITEMS = [
  { value: "Admin", label: "Admin" },
  { value: "Manager", label: "Manager" },
  { value: "Sales rep", label: "Sales rep" },
  { value: "Viewer", label: "Viewer" },
]

function SaveFooter({ saving, onSave }: { saving: boolean; onSave: () => void }) {
  return (
    <CardFooter className="justify-end gap-2 border-t">
      <Button variant="ghost" onClick={() => toast("Changes discarded")}>
        Cancel
      </Button>
      <Button onClick={onSave} disabled={saving}>
        {saving && <Loader2 className="animate-spin" />}
        Save changes
      </Button>
    </CardFooter>
  )
}

function useSaver(message: string) {
  const [saving, setSaving] = React.useState(false)
  const save = () => {
    setSaving(true)
    setTimeout(() => {
      setSaving(false)
      toast.success(message)
    }, 600)
  }
  return { saving, save }
}

export default function SettingsPage() {
  const { user, signIn } = useData()
  const { theme, setTheme } = useTheme()
  const [tab, setTab] = React.useState<TabKey>("profile")

  React.useEffect(() => {
    const sync = () => {
      const h = window.location.hash.slice(1) as TabKey
      if (TABS.includes(h)) setTab(h)
    }
    sync()
    window.addEventListener("hashchange", sync)
    return () => window.removeEventListener("hashchange", sync)
  }, [])

  // Profile
  const [name, setName] = React.useState(user?.name ?? "")
  const [email, setEmail] = React.useState(user?.email ?? "")
  const [role, setRole] = React.useState(user?.role ?? "")
  const [bio, setBio] = React.useState("Leading a 12-person sales team focused on mid-market SaaS accounts.")
  const profile = useSaver("Profile updated")

  // Team
  const [team, setTeam] = React.useState([
    { name: user?.name ?? "Alex Morgan", email: user?.email ?? "alex@nimbus-demo.app", role: "Admin", you: true },
    { name: "Olivia Martin", email: "olivia@nimbus-demo.app", role: "Manager" },
    { name: "Liam Chen", email: "liam@nimbus-demo.app", role: "Sales rep" },
    { name: "Sofia Rossi", email: "sofia@nimbus-demo.app", role: "Sales rep" },
    { name: "Noah Patel", email: "noah@nimbus-demo.app", role: "Viewer" },
  ])
  const [inviteOpen, setInviteOpen] = React.useState(false)
  const [inviteEmail, setInviteEmail] = React.useState("")
  const [inviteRole, setInviteRole] = React.useState("Sales rep")
  const [inviteError, setInviteError] = React.useState("")

  // Notifications
  const [prefs, setPrefs] = React.useState({
    newLead: true,
    dealWon: true,
    paymentFailed: true,
    weeklyReport: true,
    productUpdates: false,
    mentions: true,
  })
  const notif = useSaver("Notification preferences saved")

  const sendInvite = () => {
    if (!/^\S+@\S+\.\S+$/.test(inviteEmail)) {
      setInviteError("Enter a valid email address.")
      return
    }
    const nm = inviteEmail
      .split("@")[0]
      .replace(/[._]/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase())
    setTeam((t) => [...t, { name: nm, email: inviteEmail, role: inviteRole, invited: true } as (typeof t)[number]])
    toast.success(`Invitation sent to ${inviteEmail}`)
    setInviteOpen(false)
    setInviteEmail("")
    setInviteError("")
  }

  return (
    <>
      <PageHeader title="Settings" description="Manage your profile, team and workspace preferences." />

      <Tabs
        value={tab}
        onValueChange={(v) => {
          setTab(v as TabKey)
          history.replaceState(null, "", `#${v}`)
        }}
        className="gap-6"
      >
        <div className="no-scrollbar max-w-full overflow-x-auto">
          <TabsList>
            {TABS.map((t) => (
              <TabsTrigger key={t} value={t} className="px-2.5 capitalize">
                {t}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <TabsContent value="profile">
          <Card className="max-w-3xl">
            <CardHeader>
              <CardTitle>Profile</CardTitle>
              <CardDescription>This information is visible to your teammates.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center gap-4">
                <PersonAvatar name={name || "A"} className="size-16 text-lg" />
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => toast.info("Image upload is disabled in the demo.")}>
                    Upload photo
                  </Button>
                  <Button variant="ghost" size="sm">
                    Remove
                  </Button>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="s-name">Full name</Label>
                  <Input id="s-name" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="s-email">Email</Label>
                  <Input id="s-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="s-role">Job title</Label>
                  <Input id="s-role" value={role} onChange={(e) => setRole(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Time zone</Label>
                  <Select defaultValue="America/New_York">
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {["America/New_York", "America/Los_Angeles", "Europe/London", "Europe/Berlin", "Asia/Singapore"].map((z) => (
                        <SelectItem key={z} value={z}>
                          {z}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="s-bio">Bio</Label>
                  <Textarea id="s-bio" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} />
                  <p className="text-muted-foreground text-xs">{bio.length}/200 characters</p>
                </div>
              </div>
            </CardContent>
            <SaveFooter
              saving={profile.saving}
              onSave={() => {
                signIn({ name, email, role })
                profile.save()
              }}
            />
          </Card>
        </TabsContent>

        <TabsContent value="team">
          <Card className="max-w-3xl">
            <CardHeader className="flex flex-row items-start justify-between gap-4">
              <div>
                <CardTitle>Team members</CardTitle>
                <CardDescription className="mt-1.5">{team.length} of 10 seats used on the Business plan.</CardDescription>
              </div>
              <Button size="sm" onClick={() => setInviteOpen(true)}>
                <UserPlus /> Invite
              </Button>
            </CardHeader>
            <CardContent className="px-0">
              <ul className="divide-y border-t">
                {team.map((m, i) => (
                  <li key={m.email} className="flex items-center gap-3 px-6 py-3">
                    <PersonAvatar name={m.name} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-sm font-medium">
                        {m.name}
                        {"you" in m && m.you && <span className="bg-muted text-muted-foreground rounded px-1.5 text-[11px]">You</span>}
                        {"invited" in m && (
                          <span className="rounded bg-amber-500/10 px-1.5 text-[11px] text-amber-700 dark:text-amber-400">Invited</span>
                        )}
                      </div>
                      <div className="text-muted-foreground truncate text-xs">{m.email}</div>
                    </div>
                    <Select
                      items={ROLE_ITEMS}
                      value={m.role}
                      disabled={"you" in m && m.you}
                      onValueChange={(v) => {
                        if (!v) return
                        setTeam((t) => t.map((x, j) => (j === i ? { ...x, role: v } : x)))
                        toast.success(`${m.name} is now ${v === "Admin" ? "an" : "a"} ${v}`)
                      }}
                    >
                      <SelectTrigger size="sm" className="w-[120px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ROLE_ITEMS.map((r) => (
                          <SelectItem key={r.value} value={r.value}>
                            {r.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        disabled={"you" in m && m.you}
                        render={<Button variant="ghost" size="icon-sm" aria-label="Member actions" />}
                      >
                        <MoreHorizontal />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-40">
                        <DropdownMenuItem onClick={() => toast.success(`Password reset sent to ${m.email}`)}>
                          Reset password
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          variant="destructive"
                          onClick={() => {
                            setTeam((t) => t.filter((_, j) => j !== i))
                            toast(`${m.name} removed from workspace`)
                          }}
                        >
                          Remove
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Invite a teammate</DialogTitle>
                <DialogDescription>They’ll receive an email with a link to join your workspace.</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="inv-email">Email address</Label>
                  <Input
                    id="inv-email"
                    value={inviteEmail}
                    onChange={(e) => {
                      setInviteEmail(e.target.value)
                      setInviteError("")
                    }}
                    onKeyDown={(e) => e.key === "Enter" && sendInvite()}
                    placeholder="colleague@company.com"
                    aria-invalid={!!inviteError}
                  />
                  {inviteError && <p className="text-destructive text-xs">{inviteError}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label>Role</Label>
                  <Select items={ROLE_ITEMS} value={inviteRole} onValueChange={(v) => v && setInviteRole(v)}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ROLE_ITEMS.map((r) => (
                        <SelectItem key={r.value} value={r.value}>
                          {r.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setInviteOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={sendInvite}>Send invite</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </TabsContent>

        <TabsContent value="notifications">
          <Card className="max-w-3xl">
            <CardHeader>
              <CardTitle>Email notifications</CardTitle>
              <CardDescription>Choose what you want to hear about.</CardDescription>
            </CardHeader>
            <CardContent className="divide-y">
              {(
                [
                  ["newLead", "New leads", "When a new lead is assigned to you."],
                  ["dealWon", "Deals won", "When a teammate closes a deal."],
                  ["paymentFailed", "Failed payments", "When a customer’s payment fails."],
                  ["mentions", "Mentions", "When someone @mentions you in a note."],
                  ["weeklyReport", "Weekly report", "A Monday summary of revenue and pipeline."],
                  ["productUpdates", "Product updates", "News about features and improvements."],
                ] as const
              ).map(([key, title, desc]) => (
                <label key={key} className="flex cursor-pointer items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
                  <div>
                    <div className="text-sm font-medium">{title}</div>
                    <div className="text-muted-foreground text-sm">{desc}</div>
                  </div>
                  <Switch checked={prefs[key]} onCheckedChange={(c) => setPrefs((p) => ({ ...p, [key]: c }))} />
                </label>
              ))}
            </CardContent>
            <SaveFooter saving={notif.saving} onSave={notif.save} />
          </Card>
        </TabsContent>

        <TabsContent value="appearance">
          <Card className="max-w-3xl">
            <CardHeader>
              <CardTitle>Theme</CardTitle>
              <CardDescription>Select how Nimbus looks on this device.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-3">
                {(
                  [
                    ["light", "Light", Sun],
                    ["dark", "Dark", Moon],
                    ["system", "System", Monitor],
                  ] as const
                ).map(([value, label, Icon]) => (
                  <button
                    key={value}
                    onClick={() => setTheme(value)}
                    className={cn(
                      "relative rounded-xl border-2 p-3 text-left transition-colors",
                      theme === value ? "border-primary" : "ring-border hover:bg-muted/50 border-transparent ring-1",
                    )}
                  >
                    <div
                      className={cn(
                        "mb-3 h-20 rounded-lg p-2",
                        value === "light" && "bg-zinc-100",
                        value === "dark" && "bg-zinc-900",
                        value === "system" && "bg-gradient-to-r from-zinc-100 from-50% to-zinc-900 to-50%",
                      )}
                    >
                      <div className={cn("h-2 w-10 rounded", value === "dark" ? "bg-zinc-700" : "bg-zinc-300")} />
                      <div className={cn("mt-2 h-2 w-16 rounded", value === "dark" ? "bg-zinc-700" : "bg-zinc-300")} />
                      <div className="mt-2 h-2 w-8 rounded bg-indigo-500" />
                    </div>
                    <div className="flex items-center gap-2 text-sm font-medium">
                      <Icon className="size-4" /> {label}
                    </div>
                    {theme === value && (
                      <span className="bg-primary text-primary-foreground absolute top-2 right-2 grid size-5 place-items-center rounded-full">
                        <Check className="size-3" />
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="billing">
          <div className="grid max-w-3xl gap-4">
            <Card>
              <CardHeader className="flex flex-row items-start justify-between gap-4">
                <div>
                  <CardTitle>Business plan</CardTitle>
                  <CardDescription className="mt-1.5">$49 per seat / month · renews on Jan 1, 2027</CardDescription>
                </div>
                <span className="bg-primary/10 text-primary rounded-full px-2.5 py-1 text-xs font-medium">Current plan</span>
              </CardHeader>
              <CardContent className="space-y-4">
                {[
                  { label: "Seats", used: team.length, total: 10 },
                  { label: "Contacts", used: 3240, total: 5000 },
                  { label: "API calls this month", used: 61200, total: 100000 },
                ].map((u) => (
                  <div key={u.label}>
                    <div className="mb-1.5 flex justify-between text-sm">
                      <span className="text-muted-foreground">{u.label}</span>
                      <span className="font-medium tabular-nums">
                        {u.used.toLocaleString("en-US")} / {u.total.toLocaleString("en-US")}
                      </span>
                    </div>
                    <div className="bg-muted h-2 overflow-hidden rounded-full">
                      <div className="bg-primary h-full rounded-full" style={{ width: `${Math.min(100, (u.used / u.total) * 100)}%` }} />
                    </div>
                  </div>
                ))}
              </CardContent>
              <CardFooter className="justify-end gap-2 border-t">
                <Button variant="ghost" onClick={() => toast("We’re sorry to see you go — contact support to cancel.")}>
                  Cancel plan
                </Button>
                <Button onClick={() => toast.success("Upgrade request sent")}>Upgrade plan</Button>
              </CardFooter>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Payment method</CardTitle>
              </CardHeader>
              <CardContent className="flex items-center gap-4">
                <div className="bg-muted/50 grid h-10 w-14 place-items-center rounded-md border">
                  <CreditCard className="text-muted-foreground size-5" />
                </div>
                <div className="flex-1 text-sm">
                  <div className="font-medium">Visa ending in 4242</div>
                  <div className="text-muted-foreground">Expires 08/2028</div>
                </div>
                <Button variant="outline" size="sm" onClick={() => toast.info("Card update is disabled in the demo.")}>
                  Update
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </>
  )
}
