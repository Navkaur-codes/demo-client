# Shop Manager: click-through prototype

Throwaway UI to show the owner on a phone and settle the screens.
**Sample data only.** No database, no real login, no Supabase. Everything lives in this browser (localStorage).

## Run

```bash
cd clickthrough
npm install
npm run dev
```

Open http://localhost:5175

Build check: `npm run build`

## Open it on a phone (same Wi-Fi)

1. Run `npm run dev` on the PC. Vite prints a **Network** address, e.g. `http://192.168.1.13:5175`.
2. Open that address in the phone's browser. Phone and PC must be on the same Wi-Fi.
3. If it doesn't load, allow Node.js through Windows Firewall for **Private networks** (Windows asks the first time).

## Demo logins

| What | How |
|---|---|
| Owner | **Log in as Owner**, then the email-code step. Tap the demo email box to fill **K7P-4QX-9MZ** and Verify. Typing `owner` in the name field also goes to this step. |
| Worker | **Log in as Worker (Aman)**, or type any name and any password (e.g. `Ravi`). |
| Cost PIN | **1234** (the owner's ⓘ next to `₹ ••••`). 5 wrong tries lock it. |
| Switch role | The small ⇆ Owner / Worker button in the header (demo only). |

Other controls: the eye button (owner) blurs every ₹ · moon/sun = dark mode · More → Shop settings → **Reset sample data**.

## What's where

- **Worker tabs:** Stock · Bill · Orders · Customers · My Day.
  - **Bill** is the one place to bill a customer. Type a code (stock quality like `OA`, or repair like `F1`), or add from **Stock**, **Repair** or **On-spot** (an item not in stock: name + CP + SP). One bill can mix all three.
  - **My Day** → Add expense.
  - **Orders** → a pre-order card has **Bargain** (lower the price with a reason; can't go below the advance).
- **Owner tabs:** Analytics · Stock · Repair · Customers · More.
  - **Repair:** the owner adds repair codes (code, name, cost). Cost is behind ⓘ + PIN. Workers only see code and name.
  - **Analytics:** Stock / Repair / On-spot sales and profit, and **Repairs by code** for any day, month or year.
  - **More → Ledger:** every bill (Sale / Repair / On-spot / Bill), expenses with who added them, udhar payments, advances.

## Sample data

About 25 phone models, ~116 items in 8 categories with types (some with price codes such as `OA`/`OB`/`OC` folders, `BA`/`BB` batteries), some low or out of stock; 11 repair codes (`F1`–`F4`, `B1`, `B2`, `C1`, `G1`, `K1`, `S1`, `W1`);
30 customers; 6 pre-orders in every stage; 5 udhar entries; ~90 days of sales by Aman and Ravi; expenses.
It is generated fresh each day so **Today** always has activity.
