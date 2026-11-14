import type { Category, Customer, Data, Expense, Item, Pay, PriceCode, RepairCode, Sale, SaleLine } from './types'
import { addDays, dayKey } from './format'

// Deterministic sample data. Everything is relative to "now" so today always has activity.
function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const MODELS = [
  'Redmi Note 13', 'Redmi Note 12', 'Redmi 13C', 'iPhone 15', 'iPhone 14', 'iPhone 13', 'iPhone 12',
  'Samsung A15', 'Samsung A25', 'Samsung A35', 'Samsung A55', 'Samsung M14', 'Samsung S23',
  'Vivo Y28', 'Vivo V29', 'Oppo A78', 'Oppo Reno 11', 'Realme 12', 'Realme Narzo 70', 'OnePlus Nord CE4',
  'OnePlus 12', 'Poco X6', 'Moto G54', 'iQOO Z9', 'Nothing Phone 2a',
]

const CATEGORIES: Category[] = [
  { id: 'glass', name: 'Glass' }, { id: 'covers', name: 'Covers' }, { id: 'cables', name: 'Cables' }, { id: 'chargers', name: 'Chargers' },
  { id: 'audio', name: 'Audio' }, { id: 'memory', name: 'Memory' }, { id: 'power', name: 'Power banks' }, { id: 'repair', name: 'Repair parts' },
]

// Repair jobs priced by the owner (codes are letter + digit, so they never clash with stock codes like OA).
const REPAIRS: RepairCode[] = [
  { code: 'F1', name: 'Folder change · Note 13 (copy)', cost: 950 },
  { code: 'F2', name: 'Folder change · Note 13 (original)', cost: 1600 },
  { code: 'F3', name: 'Folder change · iPhone 13 (copy)', cost: 2700 },
  { code: 'F4', name: 'Folder change · Samsung A15 (copy)', cost: 1050 },
  { code: 'B1', name: 'Battery change · Note 12', cost: 480 },
  { code: 'B2', name: 'Battery change · iPhone 12', cost: 1150 },
  { code: 'C1', name: 'Charging port repair', cost: 120 },
  { code: 'G1', name: 'Back glass change', cost: 300 },
  { code: 'K1', name: 'Speaker / mic repair', cost: 150 },
  { code: 'S1', name: 'Software / flashing', cost: 50 },
  { code: 'W1', name: 'Water damage cleaning', cost: 80 },
]
const SPOT_ITEMS = ['Pixel 8a cover', 'Nokia keypad battery', 'Selfie stick', 'Ring holder', 'Car mobile stand', 'Jio phone charger']

const short = (m: string) => m.replace('Samsung ', '').replace('Realme Narzo', 'Narzo')

const CUSTOMER_NAMES = [
  'Rahul Sharma', 'Priya Verma', 'Gurpreet Singh', 'Amit Kumar', 'Neha Gupta', 'Harjit Kaur', 'Vikas Yadav', 'Simran Kaur',
  'Rohit Mehta', 'Pooja Rani', 'Manpreet Gill', 'Sandeep Joshi', 'Anjali Arora', 'Deepak Chauhan', 'Kiran Bala', 'Arjun Malhotra',
  'Sukhwinder Singh', 'Ritu Bansal', 'Karan Sethi', 'Meena Devi', 'Jaspreet Dhillon', 'Nitin Saini', 'Sonia Kapoor', 'Ravinder Pal',
  'Tarun Khanna', 'Payal Jain', 'Inderjit Sandhu', 'Mohit Bhatia', 'Komal Thakur', 'Balwinder Brar',
]

export function generate(now = new Date()): Data {
  const r = rng(20261113)
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)]
  const int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1))
  const round = (n: number, to = 10) => Math.round(n / to) * to

  // ---- items ----
  const items: Item[] = []
  let n = 0
  const add = (name: string, cat: string, fits: string[], loc: string, cost: number, price: number, codes?: PriceCode[]) => {
    const it: Item = { id: `i${++n}`, name, cat, fits, loc, qty: int(4, 25), lowAt: 3, price }
    if (codes) { it.codes = codes; it.qty = codes.reduce((s, c) => s + (c.qty ?? 0), 0) || it.qty }
    else { it.cost = cost; it.min = round(cost * 1.45, 10) }
    items.push(it)
  }
  MODELS.slice(0, 18).forEach((m, i) => add(`${short(m)} 9D glass`, 'glass', [m], `Rack G${1 + (i % 6)}`, 25, 149))
  MODELS.filter((_, i) => i % 4 === 0).forEach((m, i) => add(`${short(m)} privacy glass`, 'glass', [m], `Rack G${7 + (i % 2)}`, 60, 299))
  ;['iPhone 15', 'iPhone 14', 'iPhone 13', 'Samsung S23', 'OnePlus 12', 'Samsung A55'].forEach((m) => add(`${short(m)} camera lens guard`, 'glass', [m], 'Box L1', 40, 199))
  MODELS.slice(0, 10).forEach((m, i) => add(`${short(m)} silicone cover`, 'covers', [m], `Box C${1 + i}`, 70, 249))
  ;['Redmi Note 13', 'Samsung A15', 'Vivo Y28', 'Oppo A78', 'Realme 12'].forEach((m, i) => add(`${short(m)} flip cover`, 'covers', [m], `Box F${1 + i}`, 120, 399))
  ;['iPhone 15', 'iPhone 13', 'Samsung S23', 'Poco X6', 'OnePlus Nord CE4'].forEach((m, i) => add(`${short(m)} armor cover`, 'covers', [m], `Box A${1 + i}`, 110, 349))
  ;['iPhone 14', 'Samsung A25', 'Vivo V29'].forEach((m, i) => add(`${short(m)} glitter cover`, 'covers', [m], `Box C${11 + i}`, 90, 299))
  ;['iPhone 15', 'iPhone 12', 'Redmi 13C', 'Moto G54'].forEach((m, i) => add(`${short(m)} transparent cover`, 'covers', [m], `Box T${1 + i}`, 35, 149))
  add('Type-C to Type-C 1m (60W)', 'cables', ['All Type-C'], 'Drawer 1', 55, 249)
  add('Type-C to Type-C 2m braided', 'cables', ['All Type-C'], 'Drawer 1', 90, 349)
  add('USB to Type-C 1m', 'cables', ['All Type-C'], 'Drawer 1', 45, 199)
  add('USB to Type-C 3A fast', 'cables', ['All Type-C'], 'Drawer 1', 70, 249)
  add('Lightning cable 1m', 'cables', ['iPhone 14', 'iPhone 13', 'iPhone 12'], 'Drawer 2', 80, 349)
  add('Type-C to Lightning (PD)', 'cables', ['iPhone 14', 'iPhone 13', 'iPhone 12'], 'Drawer 2', 120, 449)
  add('Micro-USB cable 1m', 'cables', ['Old Android'], 'Drawer 2', 30, 129)
  add('Micro-USB cable 2m', 'cables', ['Old Android'], 'Drawer 2', 45, 169)
  add('AUX 3.5mm cable', 'cables', ['All'], 'Drawer 3', 30, 129)
  add('AUX spring cable', 'cables', ['All'], 'Drawer 3', 40, 149)
  add('OTG Type-C adapter', 'cables', ['All Type-C'], 'Drawer 3', 25, 99)
  add('OTG Micro-USB adapter', 'cables', ['Old Android'], 'Drawer 3', 20, 79)
  add('20W PD adapter', 'chargers', ['iPhone 15', 'iPhone 14', 'iPhone 13'], 'Rack H1', 260, 699)
  add('33W fast charger Type-C', 'chargers', ['All Type-C'], 'Rack H1', 220, 549)
  add('65W GaN charger', 'chargers', ['All Type-C'], 'Rack H1', 520, 1199)
  add('18W charger Micro-USB', 'chargers', ['Old Android'], 'Rack H2', 120, 299)
  add('Dual USB car charger', 'chargers', ['All'], 'Rack H2', 110, 299)
  add('PD car charger 38W', 'chargers', ['All'], 'Rack H2', 210, 549)
  add('15W wireless pad', 'chargers', ['iPhone 15', 'Samsung S23'], 'Rack H3', 340, 899)
  add('Wired earphones 3.5mm', 'audio', ['All'], 'Rack E1', 60, 199)
  add('Type-C earphones', 'audio', ['All Type-C'], 'Rack E1', 110, 349)
  add('Boat neckband 255', 'audio', ['All'], 'Rack E2', 650, 1199)
  add('Generic neckband', 'audio', ['All'], 'Rack E2', 280, 699)
  add('TWS earbuds basic', 'audio', ['All'], 'Rack E3', 420, 999)
  add('TWS earbuds ANC', 'audio', ['All'], 'Rack E3', 980, 1999)
  add('Mini Bluetooth speaker', 'audio', ['All'], 'Rack E4', 380, 899)
  add('Party speaker 20W', 'audio', ['All'], 'Rack E4', 1100, 2299)
  add('Earphones for iPhone (Lightning)', 'audio', ['iPhone 14', 'iPhone 13'], 'Rack E1', 260, 699)
  add('32 GB memory card', 'memory', ['All'], 'Counter box', 210, 399)
  add('64 GB memory card', 'memory', ['All'], 'Counter box', 330, 599)
  add('128 GB memory card', 'memory', ['All'], 'Counter box', 620, 999)
  add('32 GB pendrive', 'memory', ['All'], 'Counter box', 220, 449)
  add('64 GB OTG pendrive', 'memory', ['All'], 'Counter box', 420, 799)
  add('Power bank 10000 slim', 'power', ['All'], 'Rack P1', 520, 1099)
  add('Power bank 10000 PD', 'power', ['All'], 'Rack P1', 680, 1399)
  add('Power bank 20000', 'power', ['All'], 'Rack P2', 900, 1799)
  add('Power bank 20000 PD 22W', 'power', ['All'], 'Rack P2', 1150, 2199)

  // Repair parts with price codes (each item gets its own letter, A/B/C = quality).
  const letters = 'OIRSVPMNTU'.split('')
  const foldModels = ['Redmi Note 13', 'iPhone 13', 'Redmi Note 12', 'Samsung A15', 'Vivo Y28', 'Oppo A78', 'Realme 12', 'Samsung M14']
  foldModels.forEach((m, i) => {
    const L = letters[i], base = m.startsWith('iPhone') ? 2600 : 900 + i * 60
    const q = (s: string, label: string, mult: number): PriceCode => ({ code: L + s, label: `Folder – ${label}`, cost: round(base * mult), min: round(base * mult * 1.25, 50), qty: int(0, 4) })
    add(`${short(m)} folder (display)`, 'repair', [m], `Repair drawer ${1 + (i % 3)}`, 0, round(base * 1.6, 50),
      [q('A', 'Quality A', 1), q('B', 'Quality B', 1.15), q('C', 'Original', 1.6)])
  })
  const batLetters = 'BKWXYZ'.split('')
  ;['Redmi Note 12', 'iPhone 12', 'Samsung A15', 'Vivo Y28', 'Redmi 13C', 'iPhone 13'].forEach((m, i) => {
    const L = batLetters[i], base = m.startsWith('iPhone') ? 1100 : 450
    if (i < 3) {
      add(`${short(m)} battery`, 'repair', [m], 'Repair drawer 4', 0, round(base * 1.8, 50), [
        { code: L + 'A', label: 'Battery – Copy', cost: base, min: round(base * 1.4, 50), qty: int(1, 5) },
        { code: L + 'B', label: 'Battery – Original', cost: round(base * 1.5), min: round(base * 2, 50), qty: int(0, 3) },
      ])
    } else add(`${short(m)} battery`, 'repair', [m], 'Repair drawer 4', base, round(base * 1.8, 50))
  })
  ;['Redmi Note 12', 'Samsung A15', 'Vivo Y28', 'Realme 12'].forEach((m) => add(`${short(m)} charging port`, 'repair', [m], 'Repair drawer 5', 90, 349))
  ;['iPhone 13', 'Samsung A35', 'Redmi Note 13'].forEach((m) => add(`${short(m)} back panel`, 'repair', [m], 'Repair drawer 5', 250, 699))

  // Make some low and out. Deterministic picks spread across categories.
  items.forEach((it, i) => {
    if (it.codes) return
    if (i % 11 === 3) it.qty = 0
    else if (i % 7 === 2) it.qty = int(1, 3)
  })

  // ---- customers ----
  const customers: Customer[] = CUSTOMER_NAMES.map((name, i) => ({
    id: `c${i + 1}`, name, phone: `9${String(800000000 + Math.floor(r() * 199999999)).padStart(9, '0')}`,
    offersOk: r() < 0.6, createdAt: addDays(now, -int(5, 200)).toISOString(),
  }))

  // ---- sales over 90 days ----
  const sales: Sale[] = []
  const cost = (it: Item, code?: string) => (code ? it.codes!.find((c) => c.code === code)! : { cost: it.cost!, min: it.min! })
  const sellable = items.filter((i) => i.cat !== 'repair')
  const repairs = items.filter((i) => i.cat === 'repair')
  let sid = 0
  const mkLine = (it: Item): SaleLine => {
    const code = it.codes ? pick(it.codes).code : undefined
    const c = cost(it, code)
    const ref = code ? c.min * 1.15 : it.price
    let price = round(ref * (0.85 + r() * 0.25), 10)
    if (r() < 0.05) price = round(c.min * 0.92, 10) // occasionally below minimum
    const qty = it.cat === 'repair' ? 1 : r() < 0.12 ? 2 : 1
    return { kind: 'stock', itemId: it.id, name: it.name, code, qty, price, cost: c.cost, min: c.min }
  }
  const repairLine = (): SaleLine => {
    const rc = pick(REPAIRS)
    return { kind: 'repair', code: rc.code, name: rc.name, qty: 1, price: round(rc.cost + Math.max(250, rc.cost * (0.4 + r() * 0.5)), 50), cost: rc.cost, min: 0 }
  }
  const spotLine = (): SaleLine => {
    const cost = int(4, 30) * 10
    return { kind: 'spot', name: pick(SPOT_ITEMS), qty: 1, price: round(cost * (1.5 + r() * 0.6), 10), cost, min: 0 }
  }
  const mkSale = (ts: Date, forceItem?: Item): Sale => {
    const k = r()
    const lines = [forceItem ? mkLine(forceItem) : k < 0.14 ? repairLine() : k < 0.18 ? spotLine() : k < 0.26 ? mkLine(pick(repairs)) : mkLine(pick(sellable))]
    if (r() < 0.22) lines.push(mkLine(pick(sellable)))
    const p = r()
    const pay: Pay = p < 0.55 ? 'upi' : p < 0.92 ? 'cash' : 'udhar'
    const cust = pay === 'udhar' || r() < 0.55 ? pick(customers).id : undefined
    return { id: `s${++sid}`, ts: ts.toISOString(), worker: r() < 0.55 ? 'Aman' : 'Ravi', customerId: cust, pay, lines }
  }
  const startToday = new Date(now); startToday.setHours(0, 0, 0, 0)
  for (let d = 90; d >= 1; d--) {
    const day = addDays(startToday, -d)
    const wk = day.getDay()
    if (wk === 2 && r() < 0.5) continue // some Tuesdays closed
    const count = int(9, 17) + (wk === 0 || wk === 6 ? 5 : 0)
    const times = Array.from({ length: count }, () => 10 * 60 + int(0, 10 * 60 + 30)).sort((a, b) => a - b)
    times.forEach((m) => { const t = new Date(day); t.setMinutes(m); sales.push(mkSale(t)) })
  }
  // Today: sales spread over shop hours (10:00 → now, or → 17:00 when the demo runs early/late),
  // so Today looks like a real shop day at any clock time. Three of them sell out an item.
  const outToday = sellable.filter((i) => i.qty === 0).slice(0, 3)
  const todayCount = 14
  const nowMin = now.getHours() * 60 + now.getMinutes()
  const endMin = nowMin > 11 * 60 ? Math.min(nowMin - 5, 21 * 60) : 17 * 60
  for (let k = todayCount; k >= 1; k--) {
    const t = new Date(startToday)
    t.setMinutes(Math.round(10 * 60 + ((endMin - 10 * 60) * (todayCount - k)) / (todayCount - 1)))
    const force = k === 11 ? outToday[0] : k === 7 ? outToday[1] : k === 3 ? outToday[2] : undefined
    const s = mkSale(t, force)
    if (force) { s.lines = [s.lines[0]]; force.outAt = s.ts }
    sales.push(s)
  }

  // ---- expenses ----
  const expenses: Expense[] = []
  let eid = 0
  for (let d = 90; d >= 0; d--) {
    const day = addDays(startToday, -d); day.setHours(12)
    if (day.getDate() === 1) expenses.push({ id: `e${++eid}`, ts: day.toISOString(), label: 'Shop rent', amount: 15000, by: 'Owner' })
    if (day.getDate() === 5) expenses.push({ id: `e${++eid}`, ts: day.toISOString(), label: 'Electricity bill', amount: int(1800, 2600), by: 'Owner' })
    if (r() < 0.6) expenses.push({ id: `e${++eid}`, ts: day.toISOString(), label: pick(['Tea & snacks', 'Courier', 'Packing bags', 'Auto fare', 'Cleaning']), amount: int(3, 25) * 10, by: pick(['Aman', 'Ravi', 'Owner']) })
  }

  // ---- pre-orders ----
  const pre = (i: number, item: string, model: string, total: number, advance: number, status: Data['preorders'][0]['status'], daysAgo: number, cost?: number) => ({
    id: `p${i}`, customerId: customers[i * 3].id, item, model, total, advance, cost, status,
    createdAt: addDays(now, -daysAgo).toISOString(), due: addDays(now, 3 - daysAgo).toISOString(), by: i % 2 ? 'Ravi' : 'Aman',
    edits: [] as Data['preorders'][0]['edits'],
  })
  const preorders = [
    pre(1, 'Folder – Original', 'Samsung A55', 4200, 1000, 'advance', 1),
    pre(2, 'Armor cover', 'Pixel 8a', 449, 100, 'advance', 0),
    pre(3, 'Battery – Original', 'iPhone 11', 2200, 500, 'bought', 2, 1450),
    pre(4, 'Back panel (blue)', 'OnePlus 11R', 1500, 500, 'bought', 4, 900),
    pre(5, 'TWS earbuds ANC', 'Any', 1999, 500, 'bought', 3, 1100),
    pre(6, 'Flip cover', 'Vivo T3', 399, 399, 'delivered', 6, 160),
  ]

  // ---- udhar ----
  const ud = (i: number, cust: number, amount: number, daysAgo: number, note: string, paid: number[] = []) => ({
    id: `u${i}`, customerId: customers[cust].id, amount, original: amount, createdAt: addDays(now, -daysAgo).toISOString(),
    by: i % 2 ? 'Aman' : 'Ravi', note,
    payments: paid.map((amt, k) => ({ amt, ts: addDays(now, -daysAgo + k + 1).toISOString(), by: 'Aman' })), edits: [] as Data['udhar'][0]['edits'],
  })
  const udhar = [
    ud(1, 1, 5000, 9, 'Redmi Note 12 folder + glass', [1000]),
    ud(2, 4, 1200, 3, 'Neckband'),
    ud(3, 7, 650, 15, 'Cover + glass', [200]),
    ud(4, 10, 2400, 22, 'Power bank 20000 PD'),
    ud(5, 13, 400, 1, 'Type-C cable + OTG'),
  ]

  const reorders = [
    { id: 'r1', itemId: outToday[0]?.id, text: outToday[0]?.name ?? 'Cable', qty: 10, by: 'Aman', ts: addDays(now, 0).toISOString() },
    { id: 'r2', text: 'Pixel 8a armor covers', qty: 5, by: 'Ravi', ts: addDays(now, -1).toISOString() },
    { id: 'r3', itemId: items.find((i) => i.qty > 0 && i.qty <= 3)?.id, text: items.find((i) => i.qty > 0 && i.qty <= 3)?.name ?? 'Glass', qty: 20, by: 'Aman', ts: addDays(now, -1).toISOString() },
  ]

  // Never later than now (the demo may run just after midnight).
  const iso = (d: number, h: number, m = 0) => { const t = addDays(startToday, d); t.setHours(h, m); return (t > now ? new Date(now.getTime() - (h * 60 + m) * 1000) : t).toISOString() }
  const activity: Data['activity'] = [
    { id: 'a1', ts: iso(0, 9, 52), who: 'Aman', what: 'Logged in · Redmi Note 12 (Chrome)', kind: 'login' },
    { id: 'a2', ts: iso(0, 10, 4), who: 'Ravi', what: 'Logged in · Samsung A15 (Chrome)', kind: 'login' },
    { id: 'a3', ts: iso(0, 11, 18), who: 'Owner', what: 'Revealed cost · Note 13 folder (display)', kind: 'cost' },
    { id: 'a4', ts: iso(-1, 18, 40), who: 'Owner', what: 'Wrong cost PIN (1 of 5)', kind: 'pin', bad: true },
    { id: 'a5', ts: iso(-1, 17, 15), who: 'Aman', what: 'Edited udhar · Priya Verma ₹5,200 → ₹5,000 · Bargain', kind: 'edit' },
    { id: 'a6', ts: iso(-2, 12, 5), who: 'Owner', what: 'Restocked 20W PD adapter +10', kind: 'stock' },
    { id: 'a7', ts: iso(-3, 20, 11), who: 'Owner', what: 'Logged out device · Old Lenovo tablet', kind: 'device' },
    { id: 'a8', ts: iso(-5, 9, 30), who: 'Owner', what: 'Logged in with email code · new device (iPhone 13)', kind: 'login' },
  ]
  udhar[0].edits.push({ old: 5200, new: 5000, reason: 'Bargain', by: 'Aman', ts: iso(-1, 17, 15) })
  udhar[0].original = 5200
  preorders[0].edits.push({ old: 4400, new: 4200, reason: 'Bargain', by: 'Ravi', ts: iso(-1, 13, 20) })
  const p6 = preorders[5]
  sales.push({ id: `s${++sid}`, ts: iso(-4, 15, 10), worker: p6.by, customerId: p6.customerId, pay: 'cash', advance: p6.advance,
    lines: [{ kind: 'preorder', name: `${p6.item} (${p6.model})`, qty: 1, price: p6.total, cost: p6.cost!, min: 0 }] })

  return {
    version: 4, generatedOn: dayKey(now),
    categories: CATEGORIES, items, repairs: REPAIRS, sales, customers, preorders, udhar,
    reorders, expenses,
    workers: [
      { id: 'w1', name: 'Aman', username: 'aman', active: true, since: addDays(now, -400).toISOString() },
      { id: 'w2', name: 'Ravi', username: 'ravi', active: true, since: addDays(now, -150).toISOString() },
    ],
    activity,
    devices: [
      { id: 'd1', who: 'Owner', name: 'iPhone 13 · Safari', lastSeen: new Date(now).toISOString(), current: true },
      { id: 'd2', who: 'Owner', name: 'Windows PC · Chrome', lastSeen: iso(-1, 21, 2) },
      { id: 'd3', who: 'Aman', name: 'Redmi Note 12 · Chrome', lastSeen: iso(0, 9, 52) },
      { id: 'd4', who: 'Ravi', name: 'Samsung A15 · Chrome', lastSeen: iso(0, 10, 4) },
    ],
    templates: [
      { id: 't1', name: 'Order ready', body: 'Hi {name}, your {item} is ready at {shop}. Balance ₹{balance}. Please collect it between 10 am and 9 pm.' },
      { id: 't2', name: 'Udhar reminder', body: 'Hi {name}, a gentle reminder from {shop}: ₹{balance} is pending. You can pay by UPI or cash. Thank you!' },
      { id: 't3', name: 'Offer', body: 'Hi {name}! {shop} offer this week: 20% off on all covers and glass. Reply STOP to opt out.' },
      { id: 't4', name: 'Reorder list', body: 'Order from {shop}:\n{items}' },
    ],
    lists: [{ id: 'l1', name: 'Cover buyers', ids: customers.slice(0, 6).map((c) => c.id) }],
    settings: { shopName: 'Mobile Point', supplierPhone: '9876501234', defaultLowAt: 3, pinSeconds: 10, pin: '1234' },
  }
}
