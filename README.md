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

## Sample data

About 25 phone models, ~116 items in 8 categories with types (some with price codes such as `OA`/`OB`/`OC` folders, `BA`/`BB` batteries), some low or out of stock;
30 customers; 6 pre-orders in every stage; 5 udhar entries; ~90 days of sales by Aman and Ravi; expenses.
It is generated fresh each day so **Today** always has activity.
