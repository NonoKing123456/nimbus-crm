"use client"

import * as React from "react"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import type { Customer, CustomerStatus, Plan } from "@/lib/types"

export type CustomerDraft = Omit<Customer, "id" | "createdAt" | "lastActiveAt">

const empty: CustomerDraft = {
  name: "",
  email: "",
  phone: "",
  company: "",
  country: "United States",
  plan: "Pro",
  status: "trial",
  mrr: 99,
  seats: 5,
  owner: "Alex Morgan",
  healthScore: 80,
  tags: [],
  notes: "",
}

export const STATUS_ITEMS = [
  { value: "active", label: "Active" },
  { value: "trial", label: "Trial" },
  { value: "lead", label: "Lead" },
  { value: "churned", label: "Churned" },
]
export const PLAN_ITEMS = [
  { value: "Starter", label: "Starter" },
  { value: "Pro", label: "Pro" },
  { value: "Enterprise", label: "Enterprise" },
]
const COUNTRIES = [
  "United States",
  "United Kingdom",
  "Germany",
  "Canada",
  "Australia",
  "France",
  "Netherlands",
  "Singapore",
  "Japan",
  "Brazil",
]
const OWNERS = ["Alex Morgan", "Olivia Martin", "Liam Chen", "Sofia Rossi", "Noah Patel", "Emma Schmidt"]

type Errors = Partial<Record<keyof CustomerDraft, string>>

function Field({ label, error, children, htmlFor }: { label: string; error?: string; children: React.ReactNode; htmlFor?: string }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error && <p className="text-destructive text-xs">{error}</p>}
    </div>
  )
}

export function CustomerFormDialog({
  open,
  onOpenChange,
  initial,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  initial?: Customer | null
  onSubmit: (draft: CustomerDraft) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        {/* Mounted fresh on every open, so the form always starts from `initial` */}
        {open && <CustomerFormBody key={initial?.id ?? "new"} initial={initial} onCancel={() => onOpenChange(false)} onSubmit={onSubmit} />}
      </DialogContent>
    </Dialog>
  )
}

function CustomerFormBody({
  initial,
  onCancel,
  onSubmit,
}: {
  initial?: Customer | null
  onCancel: () => void
  onSubmit: (draft: CustomerDraft) => void
}) {
  const [draft, setDraft] = React.useState<CustomerDraft>(() => (initial ? { ...initial } : empty))
  const [errors, setErrors] = React.useState<Errors>({})
  const [saving, setSaving] = React.useState(false)

  const set = <K extends keyof CustomerDraft>(k: K, v: CustomerDraft[K]) => {
    setDraft((d) => ({ ...d, [k]: v }))
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }))
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const next: Errors = {}
    if (draft.name.trim().length < 2) next.name = "Name is required."
    if (!/^\S+@\S+\.\S+$/.test(draft.email)) next.email = "Enter a valid email address."
    if (!draft.company.trim()) next.company = "Company is required."
    if (Number.isNaN(draft.mrr) || draft.mrr < 0) next.mrr = "MRR must be a positive number."
    setErrors(next)
    if (Object.keys(next).length) return
    setSaving(true)
    setTimeout(() => onSubmit({ ...draft, name: draft.name.trim(), company: draft.company.trim() }), 450)
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{initial ? "Edit customer" : "Add customer"}</DialogTitle>
        <DialogDescription>
          {initial ? "Update the account details below." : "Create a new account. You can change these details later."}
        </DialogDescription>
      </DialogHeader>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" error={errors.name} htmlFor="cf-name">
          <Input
            id="cf-name"
            value={draft.name}
            onChange={(e) => set("name", e.target.value)}
            aria-invalid={!!errors.name}
            placeholder="Jane Cooper"
          />
        </Field>
        <Field label="Email" error={errors.email} htmlFor="cf-email">
          <Input
            id="cf-email"
            type="email"
            value={draft.email}
            onChange={(e) => set("email", e.target.value)}
            aria-invalid={!!errors.email}
            placeholder="jane@acme.com"
          />
        </Field>
        <Field label="Company" error={errors.company} htmlFor="cf-company">
          <Input
            id="cf-company"
            value={draft.company}
            onChange={(e) => set("company", e.target.value)}
            aria-invalid={!!errors.company}
            placeholder="Acme Inc."
          />
        </Field>
        <Field label="Phone" htmlFor="cf-phone">
          <Input id="cf-phone" value={draft.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+1 555 000 1234" />
        </Field>
        <Field label="Status">
          <Select items={STATUS_ITEMS} value={draft.status} onValueChange={(v) => v && set("status", v as CustomerStatus)}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_ITEMS.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Plan">
          <Select items={PLAN_ITEMS} value={draft.plan} onValueChange={(v) => v && set("plan", v as Plan)}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PLAN_ITEMS.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="MRR (USD)" error={errors.mrr} htmlFor="cf-mrr">
          <Input
            id="cf-mrr"
            type="number"
            min={0}
            value={draft.mrr}
            onChange={(e) => set("mrr", Number(e.target.value))}
            aria-invalid={!!errors.mrr}
          />
        </Field>
        <Field label="Country">
          <Select value={draft.country} onValueChange={(v) => v && set("country", v)}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {COUNTRIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Account owner">
          <Select value={draft.owner} onValueChange={(v) => v && set("owner", v)}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {OWNERS.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Seats" htmlFor="cf-seats">
          <Input id="cf-seats" type="number" min={1} value={draft.seats} onChange={(e) => set("seats", Number(e.target.value))} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Notes" htmlFor="cf-notes">
            <Textarea
              id="cf-notes"
              rows={3}
              value={draft.notes}
              onChange={(e) => set("notes", e.target.value)}
              placeholder="Anything the team should know about this account…"
            />
          </Field>
        </div>
        <DialogFooter className="sm:col-span-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving && <Loader2 className="animate-spin" />}
            {initial ? "Save changes" : "Create customer"}
          </Button>
        </DialogFooter>
      </form>
    </>
  )
}
