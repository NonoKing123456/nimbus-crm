// Captures portfolio screenshots (4:3, 2048x1536) and a demo video (1080p MP4)
// of the live site, using the locally installed Chrome and ffmpeg.
//
//   node scripts/capture-portfolio.mjs [shots|video|all]
//
// Env: BASE_URL (default: live GitHub Pages site), OUT_DIR, CHROME_CHANNEL.
import { chromium } from "playwright-core"
import { mkdirSync, writeFileSync, readFileSync, rmSync } from "node:fs"
import { execFileSync } from "node:child_process"
import path from "node:path"

const BASE = (process.env.BASE_URL || "https://nonoking123456.github.io/nimbus-crm").replace(/\/$/, "")
const OUT = path.resolve(process.env.OUT_DIR || "../../portfolio-assets/nimbus-crm")
const CHANNEL = process.env.CHROME_CHANNEL || "chrome"
const mode = process.argv[2] || "all"

// Pick showcase records from the generated data: a busy Enterprise account and a recent pending invoice
const customersData = JSON.parse(readFileSync(new URL("../src/data/customers.json", import.meta.url)))
const ordersData = JSON.parse(readFileSync(new URL("../src/data/orders.json", import.meta.url)))
const orderCount = (id) => ordersData.filter((o) => o.customerId === id).length
const SHOWCASE_CUSTOMER = customersData
  .filter((c) => c.status === "active" && c.plan === "Enterprise")
  .sort((a, b) => orderCount(b.id) - orderCount(a.id))[0].id
const SHOWCASE_INVOICE = ordersData.find((o) => o.status === "pending" && o.amount >= 400).id
const AUTH = { name: "Alex Morgan", email: "alex@nimbus-demo.app", role: "Head of Sales" }

mkdirSync(OUT, { recursive: true })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/** Fresh demo state: seeded data, chosen theme, optionally signed in. */
function initState({ theme = "light", signedIn = true } = {}) {
  return ({ theme, signedIn, auth }) => {
    if (sessionStorage.getItem("__init")) return
    sessionStorage.setItem("__init", "1")
    localStorage.clear()
    localStorage.setItem("theme", theme)
    if (signedIn) localStorage.setItem("nimbus-demo-auth", JSON.stringify(auth))
  }
}

async function newContext(browser, { width, height, scale, theme = "light", signedIn = true, mobile = false }) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: scale,
    isMobile: mobile,
    hasTouch: mobile,
    locale: "en-US",
    colorScheme: theme,
  })
  await ctx.addInitScript(initState({ theme, signedIn }), { theme, signedIn, auth: AUTH })
  return ctx
}

async function settle(page, ms = 1800) {
  await page.waitForLoadState("networkidle")
  await page.mouse.move(2, 2)
  await sleep(ms) // skeletons (~550ms) + chart animations
}

const toDataUrl = (file) => `data:image/png;base64,${readFileSync(file).toString("base64")}`

// ---------------------------------------------------------------- screenshots
async function shots(browser) {
  // Desktop 1440x1080 rendered at 2048x1536 (4:3)
  const desk = { width: 1440, height: 1080, scale: 2048 / 1440 }
  const save = (page, name) => page.screenshot({ path: path.join(OUT, name) })

  let ctx = await newContext(browser, desk)
  let page = await ctx.newPage()

  await page.goto(`${BASE}/dashboard/`)
  await settle(page, 2200)
  await save(page, "01-dashboard.png")

  await page.goto(`${BASE}/customers/?id=${SHOWCASE_CUSTOMER}`)
  await settle(page)
  await save(page, "02-customer-details.png")

  await page.goto(`${BASE}/customers/`)
  await settle(page, 900)
  await page.getByRole("button", { name: "Add customer" }).click()
  await page.locator("#cf-name").fill("Taylor Brooks")
  await page.locator("#cf-email").fill("taylor@northwind")
  await page.locator("#cf-company").fill("Northwind Labs")
  await page.locator("#cf-phone").fill("+1 415 555 0142")
  await page.locator("#cf-notes").fill("Evaluating the Enterprise plan for a 40-seat sales team.")
  await page.getByRole("button", { name: "Create customer" }).click()
  await page.mouse.move(2, 2)
  await sleep(500)
  await save(page, "03-add-customer-form.png")

  await page.goto(`${BASE}/orders/?id=${SHOWCASE_INVOICE}`)
  await settle(page)
  await save(page, "04-orders-invoice.png")
  await ctx.close()

  ctx = await newContext(browser, { ...desk, theme: "dark" })
  page = await ctx.newPage()
  await page.goto(`${BASE}/dashboard/`)
  await settle(page, 900)
  await page.getByRole("tab", { name: "12 months" }).click()
  await sleep(2000)
  await save(page, "05-dashboard-dark.png")
  await ctx.close()

  // Mobile: three phone screens composed onto one 4:3 canvas
  ctx = await newContext(browser, { width: 390, height: 844, scale: 3, mobile: true })
  page = await ctx.newPage()
  const phones = []
  for (const [i, url] of [`${BASE}/dashboard/`, `${BASE}/customers/`, `${BASE}/customers/?id=${SHOWCASE_CUSTOMER}`].entries()) {
    await page.goto(url)
    await settle(page)
    const f = path.join(OUT, `_phone-${i}.png`)
    await page.screenshot({ path: f })
    phones.push(f)
  }
  await ctx.close()
  await compose(browser, "06-mobile.png", mobileHtml(phones.map(toDataUrl)))
  phones.forEach((f) => rmSync(f))

  // Cover: framed dashboard + phone on a branded background
  const dashPhone = await (async () => {
    const c = await newContext(browser, { width: 390, height: 844, scale: 3, mobile: true })
    const p = await c.newPage()
    await p.goto(`${BASE}/dashboard/`)
    await settle(p)
    const f = path.join(OUT, "_cover-phone.png")
    await p.screenshot({ path: f })
    await c.close()
    return f
  })()
  await compose(browser, "00-cover.png", coverHtml(toDataUrl(path.join(OUT, "01-dashboard.png")), toDataUrl(dashPhone)))
  rmSync(dashPhone)
}

async function compose(browser, name, html) {
  const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, deviceScaleFactor: 2 })
  const page = await ctx.newPage()
  await page.setContent(html, { waitUntil: "load" })
  await sleep(300)
  await page.screenshot({ path: path.join(OUT, name) })
  await ctx.close()
}

const baseCss = `
  *{box-sizing:border-box;margin:0}
  body{width:1024px;height:768px;overflow:hidden;font-family:"Segoe UI",system-ui,sans-serif;
    background:radial-gradient(1200px 700px at 85% -10%,#8b5cf6 0%,transparent 60%),
               radial-gradient(900px 600px at -10% 110%,#6366f1 0%,transparent 55%),#312e81;color:#fff}
  .phone{border-radius:38px;padding:9px;background:#0b0b12;box-shadow:0 30px 60px -20px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.12)}
  .phone img{display:block;border-radius:30px}
`

function mobileHtml(imgs) {
  return `<!doctype html><html><head><style>${baseCss}
    .wrap{display:flex;gap:34px;justify-content:center;align-items:center;height:100%;padding-top:40px}
    .phone img{width:236px}
    .phone:nth-child(2){transform:translateY(-26px)}
    h2{position:absolute;top:34px;width:100%;text-align:center;font-size:22px;font-weight:600;letter-spacing:-.01em}
    p{position:absolute;top:66px;width:100%;text-align:center;font-size:14px;opacity:.75}
  </style></head><body>
    <h2>Fully responsive</h2><p>Dashboard, customer list and detail view on mobile</p>
    <div class="wrap">${imgs.map((src) => `<div class="phone"><img src="${src}"></div>`).join("")}</div>
  </body></html>`
}

function coverHtml(desktop, phone) {
  return `<!doctype html><html><head><style>${baseCss}
    .title{position:absolute;left:56px;top:50px}
    .title h1{font-size:40px;font-weight:700;letter-spacing:-.02em}
    .title p{margin-top:6px;font-size:17px;opacity:.8}
    .chips{position:absolute;right:56px;top:62px;display:flex;gap:8px}
    .chips span{font-size:12.5px;padding:6px 11px;border-radius:999px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.18)}
    .browser{position:absolute;left:56px;top:170px;width:820px;border-radius:12px;overflow:hidden;background:#fff;
      box-shadow:0 40px 80px -24px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.15)}
    .bar{height:30px;background:#eef0f4;display:flex;align-items:center;gap:6px;padding:0 12px}
    .bar i{width:10px;height:10px;border-radius:50%;background:#d4d7de}
    .bar i:nth-child(1){background:#ff5f57}.bar i:nth-child(2){background:#febc2e}.bar i:nth-child(3){background:#28c840}
    .browser img{display:block;width:100%}
    .phone{position:absolute;right:56px;top:300px}
    .phone img{width:200px}
  </style></head><body>
    <div class="title"><h1>Nimbus CRM</h1><p>SaaS admin dashboard — customers, orders & revenue analytics</p></div>
    <div class="chips"><span>Next.js</span><span>TypeScript</span><span>Tailwind</span><span>shadcn/ui</span></div>
    <div class="browser"><div class="bar"><i></i><i></i><i></i></div><img src="${desktop}"></div>
    <div class="phone"><img src="${phone}"></div>
  </body></html>`
}

// ---------------------------------------------------------------------- video
const cursorScript = () => {
  const add = () => {
    if (document.getElementById("__cursor")) return
    const c = document.createElement("div")
    c.id = "__cursor"
    c.style.cssText =
      "position:fixed;left:0;top:0;width:22px;height:22px;z-index:2147483647;pointer-events:none;transform:translate(-100px,-100px);transition:transform .02s linear"
    c.innerHTML =
      '<svg width="22" height="22" viewBox="0 0 24 24"><path d="M4 2l15 10.5-6.6 1.3L16 21l-3 1.4-3.6-7.3L4 19.5z" fill="#111" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>'
    document.documentElement.appendChild(c)
    addEventListener("mousemove", (e) => (c.style.transform = `translate(${e.clientX - 3}px,${e.clientY - 2}px)`), true)
    addEventListener(
      "mousedown",
      (e) => {
        const r = document.createElement("div")
        r.style.cssText = `position:fixed;left:${e.clientX - 18}px;top:${e.clientY - 18}px;width:36px;height:36px;border-radius:50%;background:rgba(99,102,241,.35);z-index:2147483646;pointer-events:none;transition:transform .45s ease-out,opacity .45s ease-out`
        document.documentElement.appendChild(r)
        requestAnimationFrame(() => ((r.style.transform = "scale(1.8)"), (r.style.opacity = "0")))
        setTimeout(() => r.remove(), 500)
      },
      true
    )
  }
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", add)
  else add()
}

async function video(browser) {
  const W = 1280,
    H = 720
  const ctx = await newContext(browser, { width: W, height: H, scale: 1.5, signedIn: false })
  await ctx.addInitScript(cursorScript)
  const page = await ctx.newPage()
  let pos = { x: W / 2, y: H / 2 }

  const moveTo = async (x, y, steps = 22) => {
    await page.mouse.move(x, y, { steps })
    pos = { x, y }
  }
  const click = async (locator, pause = 350) => {
    await locator.scrollIntoViewIfNeeded()
    const b = await locator.boundingBox()
    await moveTo(b.x + b.width / 2, b.y + b.height / 2)
    await sleep(180)
    await page.mouse.down()
    await page.mouse.up()
    await sleep(pause)
  }
  const type = async (locator, text) => {
    await click(locator, 150)
    await locator.pressSequentially(text, { delay: 55 })
  }

  // Start screencast
  const cdp = await ctx.newCDPSession(page)
  const frames = []
  cdp.on("Page.screencastFrame", async ({ data, metadata, sessionId }) => {
    frames.push({ data, t: metadata.timestamp })
    await cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {})
  })

  await page.goto(`${BASE}/`)
  await page.waitForLoadState("networkidle")
  await page.mouse.move(pos.x, pos.y)
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: W * 1.5, maxHeight: H * 1.5 })
  await sleep(1500)

  // 1. Sign in
  await click(page.getByRole("button", { name: "Continue as demo user" }))
  await page.waitForURL(/dashboard/)
  await sleep(3200)

  // 2. Dashboard ranges + scroll
  await click(page.getByRole("tab", { name: "90 days" }), 1800)
  await click(page.getByRole("tab", { name: "12 months" }), 2200)
  for (let i = 0; i < 6; i++) (await page.mouse.wheel(0, 110), await sleep(120))
  await sleep(1600)
  for (let i = 0; i < 6; i++) (await page.mouse.wheel(0, -110), await sleep(90))
  await sleep(600)

  // 3. Customers: search, filter, details
  await click(page.locator('aside a[href*="customers"]'), 1500)
  await type(page.getByPlaceholder("Search name, email, company…"), "and")
  await sleep(1300)
  await page.getByPlaceholder("Search name, email, company…").fill("")
  await sleep(500)
  await click(page.getByRole("combobox").filter({ hasText: "All statuses" }), 500)
  await click(page.getByRole("option", { name: "Active" }), 1200)
  await click(page.locator("tbody tr").first().locator("td").nth(1), 2600)
  await page.keyboard.press("Escape")
  await sleep(700)

  // 4. Add a customer
  await click(page.getByRole("button", { name: "Add customer" }), 600)
  await type(page.locator("#cf-name"), "Taylor Brooks")
  await type(page.locator("#cf-email"), "taylor@northwind.io")
  await type(page.locator("#cf-company"), "Northwind Labs")
  await sleep(400)
  await click(page.getByRole("button", { name: "Create customer" }), 2200)

  // 5. Global search (Ctrl+K)
  await page.keyboard.press("Control+k")
  await sleep(500)
  await page.keyboard.type("Taylor", { delay: 80 })
  await sleep(900)
  await page.keyboard.press("Enter")
  await sleep(2400)
  await page.keyboard.press("Escape")
  await sleep(600)

  // 6. Orders: pending invoice → mark as paid
  await click(page.locator('aside a[href*="orders"]'), 1400)
  await click(page.getByRole("tab", { name: /pending/i }), 1000)
  await click(page.locator("tbody tr").first().locator("td").nth(1), 1400)
  await click(page.getByRole("button", { name: "Mark as paid" }), 2000)
  await page.keyboard.press("Escape")
  await sleep(600)

  // 7. Dark mode
  await click(page.locator('aside a[href*="dashboard"]'), 800)
  await click(page.getByRole("button", { name: "Toggle theme" }), 3200)

  await cdp.send("Page.stopScreencast")
  await ctx.close()
  encode(frames, path.join(OUT, "nimbus-crm-demo.mp4"))
}

function encode(frames, outFile) {
  const tmp = path.join(OUT, "_frames")
  rmSync(tmp, { recursive: true, force: true })
  mkdirSync(tmp)
  let list = ""
  frames.forEach((f, i) => {
    const name = `f${String(i).padStart(5, "0")}.jpg`
    writeFileSync(path.join(tmp, name), Buffer.from(f.data, "base64"))
    const dur = i < frames.length - 1 ? frames[i + 1].t - f.t : 1.5
    list += `file '${name}'\nduration ${Math.max(0.001, dur).toFixed(4)}\n`
  })
  list += `file 'f${String(frames.length - 1).padStart(5, "0")}.jpg'\n`
  writeFileSync(path.join(tmp, "list.txt"), list)
  execFileSync(
    "ffmpeg",
    [
      "-y", "-loglevel", "error",
      "-f", "concat", "-safe", "0", "-i", path.join(tmp, "list.txt"),
      "-vf", "scale=1920:1080:flags=lanczos,fps=30,format=yuv420p",
      "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-movflags", "+faststart",
      outFile,
    ],
    { stdio: "inherit" }
  )
  rmSync(tmp, { recursive: true, force: true })
  console.log(`video: ${outFile} (${frames.length} frames, ${(frames.at(-1).t - frames[0].t).toFixed(1)}s)`)
}

// ----------------------------------------------------------------------- main
const browser = await chromium.launch({ channel: CHANNEL, headless: true })
try {
  if (mode === "shots" || mode === "all") await shots(browser)
  if (mode === "video" || mode === "all") await video(browser)
  console.log(`done → ${OUT}`)
} finally {
  await browser.close()
}
