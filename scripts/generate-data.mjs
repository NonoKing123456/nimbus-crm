// Generates deterministic, realistic-looking demo data for the dashboard.
// Run: node scripts/generate-data.mjs
import { faker, Faker, en } from "@faker-js/faker";
import { writeFileSync, mkdirSync } from "node:fs";

faker.seed(20261210);
// Separate generator for cosmetic fields, so adding them does not reshuffle the core dataset
const aux = new Faker({ locale: [en] });
aux.seed(42);
const NOW = new Date("2026-12-10T09:00:00Z");
const DAY = 86_400_000;

const reps = ["Olivia Martin", "Liam Chen", "Sofia Rossi", "Noah Patel", "Emma Schmidt"];
const plans = [
  { name: "Starter", mrr: [29, 79] },
  { name: "Pro", mrr: [99, 399] },
  { name: "Enterprise", mrr: [900, 4800] },
];
const statuses = ["active", "active", "active", "active", "trial", "lead", "lead", "churned"];
const countries = ["United States", "United Kingdom", "Germany", "Canada", "Australia", "France", "Netherlands", "Singapore", "Japan", "Brazil"];
const products = [
  { name: "Pro Plan — Annual", price: 1188 },
  { name: "Pro Plan — Monthly", price: 99 },
  { name: "Enterprise Seats (x10)", price: 2400 },
  { name: "Starter Plan — Monthly", price: 29 },
  { name: "Onboarding Package", price: 499 },
  { name: "API Add-on", price: 149 },
  { name: "Priority Support", price: 299 },
];
const channels = ["Direct", "Organic Search", "Referral", "Paid Ads", "Partners"];

// What each plan's customers actually buy (indexes into `products`, with weights)
const productsByPlan = {
  Starter: [[3, 70], [5, 18], [4, 6]],
  Pro: [[1, 45], [0, 20], [5, 15], [6, 12], [4, 8]],
  Enterprise: [[2, 45], [6, 25], [4, 15], [5, 15]],
};

const dialCodes = {
  "United States": "+1", Canada: "+1", "United Kingdom": "+44", Germany: "+49", Australia: "+61",
  France: "+33", Netherlands: "+31", Singapore: "+65", Japan: "+81", Brazil: "+55",
};
const phoneFor = (country) => {
  const d = () => aux.string.numeric(1);
  const code = dialCodes[country];
  if (code === "+1") return `+1 (${aux.number.int({ min: 201, max: 989 })}) ${aux.string.numeric(3)}-${aux.string.numeric(4)}`;
  return `${code} ${d()}${aux.string.numeric(2)} ${aux.string.numeric(3)} ${aux.string.numeric(4)}`;
};

const noteTemplates = [
  "Renewal due next quarter — schedule a QBR with the finance lead.",
  "Interested in the API add-on for their internal reporting tool.",
  "Champion is the Head of Operations. Prefers email over calls.",
  "Asked about SSO and audit logs; possible upgrade to Enterprise.",
  "Onboarding completed. Team of {seats} actively using the pipeline view.",
  "Requested a demo of revenue forecasting for their board meeting.",
  "Price-sensitive; offered annual billing with a 15% discount.",
  "Integrating with their Shopify store — follow up on the webhook setup.",
  "Usage dropped last month. Book a check-in call to re-engage.",
  "Referred by an existing customer. Evaluating against two competitors.",
  "Support ticket about CSV imports resolved; customer happy with response time.",
  "Expanding to a second region in Q2 — expect more seats.",
];

const iso = (d) => d.toISOString();

const customers = Array.from({ length: 128 }, (_, i) => {
  const first = faker.person.firstName();
  const last = faker.person.lastName();
  const company = faker.company.name();
  const domain = company.toLowerCase().replace(/[^a-z]/g, "").slice(0, 14) + ".com";
  const plan = faker.helpers.weightedArrayElement([
    { weight: 5, value: plans[0] },
    { weight: 4, value: plans[1] },
    { weight: 1.4, value: plans[2] },
  ]);
  const status = faker.helpers.arrayElement(statuses);
  const created = new Date(NOW.getTime() - Math.floor(3 + 540 * (1 - Math.pow(faker.number.float({ min: 0, max: 1 }), 0.6))) * DAY);
  const lastActive = new Date(NOW.getTime() - faker.number.int({ min: 0, max: status === "churned" ? 120 : 14 }) * DAY - faker.number.int({ min: 0, max: 86_000 }) * 1000);
  return {
    id: `cus_${(1000 + i).toString(36)}${faker.string.alphanumeric(5).toLowerCase()}`,
    name: `${first} ${last}`,
    email: `${first}.${last}@${domain}`.toLowerCase().replace(/[^a-z0-9.@]/g, ""),
    phone: (faker.phone.number({ style: "international" }), ""), // keeps the RNG sequence stable
    company,
    country: faker.helpers.arrayElement(countries),
    plan: plan.name,
    status,
    mrr: status === "lead" ? 0 : faker.number.int({ min: plan.mrr[0], max: plan.mrr[1] }),
    seats: plan.name === "Enterprise" ? faker.number.int({ min: 25, max: 400 }) : faker.number.int({ min: 1, max: 20 }),
    owner: faker.helpers.arrayElement(reps),
    healthScore: status === "churned" ? faker.number.int({ min: 5, max: 35 }) : faker.number.int({ min: 45, max: 99 }),
    tags: faker.helpers.arrayElements(["SaaS", "E-commerce", "Fintech", "Healthcare", "Agency", "Education", "Logistics"], { min: 1, max: 2 }),
    createdAt: iso(created),
    lastActiveAt: iso(lastActive),
    notes: (faker.company.catchPhrase(), ""),
  };
});

for (const c of customers) {
  c.phone = phoneFor(c.country);
  c.notes = aux.helpers.arrayElement(noteTemplates).replace("{seats}", String(c.seats));
}

const payingCustomers = customers.filter((c) => c.status !== "lead");
// Orders are generated day by day with a steadily growing daily volume,
// which yields a smooth, believable growth curve.
const orderSlots = [];
for (let daysAgo = 364; daysAgo >= 0; daysAgo--) {
  const expected = 1.3 + 2.4 * (1 - daysAgo / 364);
  const n = Math.max(0, Math.round(expected + faker.number.float({ min: -1, max: 1 })));
  for (let k = 0; k < n; k++) orderSlots.push(daysAgo);
}
const orders = orderSlots.map((daysAgo, i) => {
  const c = faker.helpers.arrayElement(payingCustomers);
  const p = faker.helpers.weightedArrayElement(productsByPlan[c.plan].map(([j, weight]) => ({ value: products[j], weight })));
  const qty = p.price < 200 ? faker.number.int({ min: 1, max: 3 }) : 1;
  const date = new Date(NOW.getTime() - daysAgo * DAY - faker.number.int({ min: 0, max: 32_000 }) * 1000);
  return {
    id: `INV-${(24810 + i).toString()}`,
    customerId: c.id,
    customerName: c.name,
    customerEmail: c.email,
    company: c.company,
    product: p.name,
    quantity: qty,
    amount: p.price * qty,
    status: faker.helpers.weightedArrayElement([
      { weight: 78, value: "paid" },
      { weight: 11, value: "pending" },
      { weight: 6, value: "refunded" },
      { weight: 5, value: "failed" },
    ]),
    channel: faker.helpers.weightedArrayElement([
      { weight: 30, value: channels[0] },
      { weight: 28, value: channels[1] },
      { weight: 16, value: channels[2] },
      { weight: 18, value: channels[3] },
      { weight: 8, value: channels[4] },
    ]),
    paymentMethod: faker.helpers.arrayElement(["Visa •••• 4242", "Mastercard •••• 8812", "Amex •••• 1005", "PayPal", "Bank transfer"]),
    date: iso(date),
  };
}).sort((a, b) => b.date.localeCompare(a.date));

// Monthly revenue with a believable growth curve
const months = [];
for (let m = 11; m >= 0; m--) {
  const d = new Date(Date.UTC(NOW.getUTCFullYear(), NOW.getUTCMonth() - m, 1));
  const base = 42000 * Math.pow(1.068, 11 - m);
  const revenue = Math.round(base * faker.number.float({ min: 0.93, max: 1.07 }));
  months.push({
    month: d.toLocaleString("en-US", { month: "short", timeZone: "UTC" }),
    revenue,
    expenses: Math.round(revenue * faker.number.float({ min: 0.48, max: 0.6 })),
    newCustomers: faker.number.int({ min: 18, max: 34 }) + (11 - m) * 2,
  });
}

const activity = [
  { type: "deal", text: "closed a deal with", target: customers[3].company, who: reps[0], minutesAgo: 6 },
  { type: "signup", text: "started a Pro trial", target: customers[12].company, who: customers[12].name, minutesAgo: 24 },
  { type: "payment", text: "paid invoice", target: orders[0].id, who: orders[0].customerName, minutesAgo: 51 },
  { type: "ticket", text: "opened a support ticket", target: "#4821 — SSO setup", who: customers[7].name, minutesAgo: 95 },
  { type: "deal", text: "moved to Negotiation", target: customers[21].company, who: reps[2], minutesAgo: 180 },
  { type: "churn", text: "cancelled subscription", target: customers.find((c) => c.status === "churned").company, who: "System", minutesAgo: 320 },
];

mkdirSync("src/data", { recursive: true });
writeFileSync("src/data/customers.json", JSON.stringify(customers, null, 0));
writeFileSync("src/data/orders.json", JSON.stringify(orders, null, 0));
writeFileSync("src/data/analytics.json", JSON.stringify({ generatedAt: iso(NOW), months, activity }, null, 2));
console.log(`customers=${customers.length} orders=${orders.length}`);
