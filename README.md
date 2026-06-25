# USLS Bookstore — Netlify + Supabase Edition

Student ordering flow: browse catalog → add to cart → checkout → confirmation, with stock deducted atomically when an order is placed. Same features as the PHP version, rebuilt for Netlify (static frontend + serverless functions) with Supabase as the database.

## Files
```
usls-bookstore-netlify/
├── netlify.toml                  ← Netlify build/redirect config
├── package.json                  ← dependency: @supabase/supabase-js
├── supabase-schema.sql           ← run this in Supabase first
├── netlify/functions/
│   ├── _supabase.js              ← shared Supabase client (server-side only)
│   ├── get-products.js           ← GET catalog + categories
│   ├── checkout.js                ← POST place an order (atomic)
│   └── get-order.js               ← GET one order for the confirmation page
└── public/                        ← static site Netlify serves
    ├── index.html                 ← catalog
    ├── cart.html                  ← cart (stored in browser localStorage)
    ├── checkout.html
    ├── success.html
    ├── css/style.css
    └── js/cart.js
```

## Step 1 — Set up Supabase (the database)
1. Go to [supabase.com](https://supabase.com), create a free account and a new project.
2. Once it's ready, open **SQL Editor → New query**, paste in the contents of `supabase-schema.sql`, and run it. This creates the tables, sample products, and an atomic `place_order` function that safely checks stock and deducts it.
3. Go to **Project Settings → API**. You'll need two values for the next step:
   - **Project URL** (looks like `https://xxxxx.supabase.co`)
   - **service_role key** (NOT the `anon` key — this one has full access and must stay server-side only)

## Step 2 — Deploy to Netlify
**Drag-and-drop (no terminal, no git needed):**
1. Go to [app.netlify.com](https://app.netlify.com) → **Add new site → Deploy manually**.
2. Drag the whole `usls-bookstore-netlify` folder onto the upload area.
   - Netlify reads `netlify.toml` automatically and knows `public/` is the site and `netlify/functions/` holds the functions.
   - Netlify also needs to install `@supabase/supabase-js` from `package.json` — drag-and-drop deploys skip this step, so if functions fail with a "module not found" error, use the **Git-connected deploy** instead (push this folder to a GitHub repo, then "Import an existing project" in Netlify) so Netlify can run its build and install dependencies. This only needs git for the *deploy trigger* — you still never touch a terminal yourself; GitHub's web uploader works fine for this, same as your other projects.

## Step 3 — Add environment variables
In Netlify: **Site settings → Environment variables → Add a variable**, add:
| Key | Value |
|---|---|
| `SUPABASE_URL` | your Project URL from Step 1 |
| `SUPABASE_SERVICE_ROLE_KEY` | your service_role key from Step 1 |

Then **trigger a redeploy** (Deploys tab → Trigger deploy) so the functions pick up the new variables.

## Step 4 — Test it
Visit your Netlify URL. Browse the catalog, add an item, go to cart, check out with a test name/student number/email, and confirm you land on the order confirmation page with stock reduced back on the catalog.

## How it's different from the PHP version
- **Cart** lives in the browser's `localStorage` instead of a PHP session — same effect (no login needed), but it persists across browser restarts on that device rather than clearing when the tab closes.
- **Stock safety** is handled by the `place_order` Postgres function (`supabase-schema.sql`), which locks each product row and re-validates stock/price before creating the order — equivalent to the transaction in the PHP version.
- **Secrets**: the Supabase service_role key only ever lives in Netlify's environment variables and is used inside the functions (`netlify/functions/*.js`) — it's never sent to the browser.

## Editing products for now
Until an admin panel exists, manage products directly in Supabase: **Table Editor → products** — add/edit rows for name, description, price, stock_quantity, category_id.

## Next planned piece
The inventory/admin side (stock tracking, low-stock alerts, order status updates) can be added the same way — a few more pages under `public/admin/` plus matching functions, using this same Supabase database. Let me know when you're ready.
