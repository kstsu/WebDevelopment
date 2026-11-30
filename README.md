<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/brand/naokoffi-logo-white.png">
    <img src="docs/logo-dark.png" alt="naokoffi" width="140">
  </picture>
</p>

# naokoffi Inventory

The stock room for naokoffi, in one place. Staff check what's on the shelf, managers record deliveries and usage, and the owner sees what the inventory is worth, all from a laptop at the counter or a phone in the back room.

![Dashboard](docs/screenshots/dashboard.png)

## What it tracks

| | |
| --- | --- |
| **Products** | Beans, tea, pastries, syrups and takeaway supplies, each with a SKU, shelf location, unit, cost and selling price, and a reorder point |
| **Categories** | Coffee Beans, Tea & Beverages, Pastries & Bakery, Syrups & Ingredients, Cups & Takeaway, or your own |
| **Suppliers** | Who supplies what, with the contact person, email, phone and address |
| **Inventory history** | Every delivery, usage and correction, with the quantity, the stock left afterwards and a note |

Prices are in Philippine pesos (₱).

## Who can do what

Everyone signs in with their own account. What you see depends on your role.

| Role | Can do |
| --- | --- |
| **Staff** | Look up any product, category or supplier and read the inventory history. Staff can't change stock or records. |
| **Admin** | Everything Staff can, plus record stock in and out, add and edit products, categories and suppliers, and create Staff accounts |
| **Owner** | Everything Admin can, plus create Admin accounts |

Accounts can be deactivated (blocks sign-in and ends open sessions), reactivated or deleted from **Accounts**. Nobody can deactivate or delete their own account or the Owner. Sessions end after eight hours.

## A tour

### Signing in

Use the email and password your manager gave you. If they reset your password, you'll be asked to choose a new one (12 characters or more) before the inventory opens.

![Sign-in page](docs/screenshots/login.png)

### Dashboard

The first thing you see after signing in. The top line tells you how many products need restocking. Below it:

- **Stock health:** the share of products above their reorder point.
- **Totals:** product count, inventory value at cost and at retail, and low and out-of-stock counts.
- **Charts:** units on hand and value by category.
- **Needs Attention:** every product at or below its reorder point. Admins can restock straight from this list.
- **Recent Movements:** the latest deliveries and usage.

A product is **Low Stock** once its quantity drops to its reorder point and **Out of Stock** at zero.

### Products

The full catalog. Search by name, SKU or description, filter by category or stock status, and sort by name, stock level or value. The bar under each quantity shows how far it is above the reorder point.

![Products](docs/screenshots/products.png)

Searching "beans" narrows the list to coffee:

![Searching products](docs/screenshots/products-search.png)

Admins and the Owner also see **Add Product**, and each row gets an actions menu with **Stock in**, **Stock out**, **Edit** and **Delete**. Stock out won't let you issue more than is on the shelf.

### Categories and suppliers

![Categories](docs/screenshots/categories.png)

![Suppliers](docs/screenshots/suppliers.png)

A category or supplier can't be deleted while products are still linked to it, so nothing ends up orphaned.

### Inventory history

Every change to stock, newest first. Filter by **Stock In**, **Stock Out** or **Adjustment**, or search by product or note ("Weekend breakfast service", "Fresh pastry delivery…"). The history keeps the product name even after a product is deleted.

![Inventory history](docs/screenshots/inventory-history.png)

### Dark mode and phones

Switch between light and dark mode with the moon/sun button in the sidebar or on the sign-in page; the naokoffi logo follows the theme. On a phone, the menu button at the top left opens the navigation.

![Dashboard in dark mode](docs/screenshots/dashboard-dark.png)

<p>
  <img src="docs/screenshots/mobile-dashboard.png" alt="Dashboard on a phone" width="260">
  &nbsp;
  <img src="docs/screenshots/mobile-menu.png" alt="Navigation menu on a phone" width="260">
</p>

---

## Running it

You need Node.js 22 LTS and npm.

```bash
npm ci
cp .env.example .env.local   # then fill it in, see below
npm run dev                  # http://localhost:3000
```

For production, `npm run build`, then `npm run start`.

### Where the data lives

Inventory and accounts are stored separately, and each can run locally or on MongoDB Atlas.

| | Local (default) | MongoDB Atlas |
| --- | --- | --- |
| **Inventory** | Saved in each browser's local storage. Fine for trying the app; not shared between devices. | Set `DATABASE_URL` (Atlas connection string including the database name) and `NEXT_PUBLIC_DATABASE_ENABLED=true`, then restart or rebuild. |
| **Accounts and sessions** | `.auth/accounts.json` on the server (Git-ignored). Single server process only. | Set `AUTH_DATABASE_NAME` to a separate database, e.g. `naokoffi_accounts_dev`. The app creates `Account` and `Session` collections. |

In browser-only mode, Admins get a **Reset sample inventory** button for demos. With the database enabled there is no in-app reset: the Atlas records are the shop's real stock, and the reset endpoint is refused on the server.

**For a real shop, use Atlas for both.** Browser storage is per-device, and someone with access to the browser can edit it. Only the server-side database is authoritative.

The Atlas database user needs `readWrite` on both the inventory and accounts databases. Turning on Atlas doesn't copy anything across: existing browser inventory isn't uploaded, and accounts in `.auth/accounts.json` aren't imported, so recreate them under **Accounts**. If Atlas is unreachable, sign-in fails; the app doesn't fall back to local accounts.

### Creating the first Owner

Set these in the server environment and restart:

```
AUTH_OWNER_EMAIL="owner@your-cafe.ph"
AUTH_OWNER_PASSWORD="<unique, 12–256 characters>"
```

Sign in with them once, then **remove both variables**. They only create an Owner if none exists; they never promote an existing account or reset a password.

### Local test accounts

With local account storage (no `AUTH_DATABASE_NAME`) in development only, the app seeds three test accounts and lists them on the sign-in page:

| Role | Email | Password |
| --- | --- | --- |
| Owner | `owner@example.com` | `owner123` |
| Admin | `admin@example.com` | `admin123` |
| Staff | `staff@example.com` | `staff123` |

They are never created in production or on Atlas. Never deploy a development `.auth` directory.

### Security notes

- The browser only holds an HttpOnly session cookie; passwords are salted scrypt hashes.
- Roles are enforced on the server for pages, account actions and every inventory API request, regardless of which buttons are shown. A signed-out API request returns 401; a write from Staff returns 403.
- Keep database credentials server-side. Anyone with direct write access to the accounts database can bypass app roles.
- Authentication lives in `src/server/auth.ts`; the inventory API is under `src/app/api/`.

### Release checklist

- [ ] Signed out, open `/inventory` and `/accounts` directly: both return to sign-in. A wrong password shows an error.
- [ ] As Staff, browse every view on desktop and phone. Accounts, Add, Edit, Delete, Restock, stock changes and Reset aren't available; `/accounts` returns to inventory.
- [ ] As Admin, create a category and supplier, a product linked to them, change its stock and find it in Inventory History. Delete the test records, product first.
- [ ] Switching tabs keeps the URL at `/inventory`. Check Accounts and Suppliers in light and dark mode.
- [ ] Create a Staff account, sign in with it and confirm Staff restrictions.
- [ ] As Owner, the role selector offers only Staff and Admin. A new Admin's role selector is fixed to Staff.
- [ ] With a temporary account: deactivating ends its session and blocks sign-in; reactivating allows a fresh sign-in; deleting removes its card. Admins have no actions on Owner or Admin cards.

### Built with

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui, Zustand, Recharts, Framer Motion and the MongoDB Node.js driver.

Screenshots in `docs/screenshots/` were taken from a Staff account, so they show the read-only view.
