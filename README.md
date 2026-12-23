# @hollowpoint/medusa-plugin-product-families

Product families (**Combined Listings**) and sibling-product swatch selectors for [Medusa](https://medusajs.com) v2. Group sibling products (colours, flavours, editions, materials) into an ordered family so each SKU keeps its own SEO URL while shoppers switch between siblings directly on the product page.

Authored by Billy Mahmood. Maintained by [Hollowpoint](https://hollowpoint.io). MIT licensed.

## Install

```bash
npm install @hollowpoint/medusa-plugin-product-families
```

```ts
// medusa-config.ts
module.exports = defineConfig({
  plugins: [
    "@hollowpoint/medusa-plugin-product-families",
  ],
})
```

Then run migrations:

```bash
npx medusa db:migrate
```

Built and tested against Medusa `>=2.17 <3`.

### Medusa Admin Vite Dedupe (npm 10+)

If your Medusa host uses npm 10+ and Admin plugin pages throw `No QueryClient set`, add `resolve.dedupe` under `admin.vite` in `medusa-config.ts` so Vite shares `@medusajs/dashboard`'s single React Query context:

```ts
admin: {
  vite: () => ({
    resolve: {
      dedupe: [
        "react",
        "react-dom",
        "react-router",
        "react-router-dom",
        "@tanstack/react-query",
        "@tanstack/query-core",
      ],
    },
  }),
},
```

## What you get

- **Admin page (`Product Families`)** — create, activate, draft, reorder, and delete product families
- **Product detail widget** — assign or move the current product into a family directly from the Medusa Product page
- **Optional RBAC synergy** — automatically honours `@hollowpoint/medusa-plugin-staff-permissions` when installed, and works out of the box with standard Medusa Admin auth when standalone
- **Fail-soft storefront cache** — five-minute read-through cache with instant invalidation on Admin writes
- **Compensating Medusa workflows** — every product belongs to at most one family at a time

## Storefront

```ts
const res = await fetch(
  `${process.env.MEDUSA_BACKEND_URL}/store/products/${productId}/product-family`,
  {
    headers: {
      "x-publishable-api-key": process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY!,
    },
    next: { revalidate: 300 },
  }
)
const { family, siblings } = await res.json()
// family: { id, handle, title } | null
// siblings: [{ id, handle, title, thumbnail, label, position }]
```

Only active families and published products are returned.

## API

| Method | Path | Notes |
|---|---|---|
| `GET` | `/admin/product-families` | List families |
| `POST` | `/admin/product-families` | Create family |
| `GET` / `POST` / `DELETE` | `/admin/product-families/:id` | Retrieve, update, or delete family |
| `POST` | `/admin/product-families/:id/members` | Set ordered sibling products and labels |
| `GET` | `/admin/products/:id/product-family` | Get a product's family membership |
| `GET` | `/store/products/:id/product-family` | Storefront sibling selector payload |

## Develop

```bash
npm install
npm run leak-scan
npm run lint
npm test
npm run build
```

Need Shopify Combined Listings migrated to Medusa v2? [Hollowpoint](https://hollowpoint.io) builds Medusa storefronts and migrations.
