# @hollowpoint-io/medusa-plugin-product-families

Product families for Medusa v2. Group sibling products into an ordered family
and expose published members to storefront product selectors.

Authored by Billy Mahmood. Maintained by Hollowpoint. MIT licensed.

## Distribution

This is a private Hollowpoint source package. It is not published to a public
registry. Its manifest has `private: true`, and `prepublishOnly` exits non-zero;
CI verifies that a normal `npm publish` command is rejected. Do not bypass the
guard with `npm publish --ignore-scripts`. Build the reviewed local tarball from
a pinned commit or tag:

    npm ci
    npm run leak-scan
    npm run lint
    npm test
    npm run build
    npm pack --ignore-scripts

Copy the resulting tarball into the target client's private repository, then
install it from the backend. Keeping the artifact under `vendor/hollowpoint/`
makes `npm ci` reproducible in that client's CI without exposing the source:

    cp hollowpoint-io-medusa-plugin-product-families-0.1.2.tgz \
      <client-repo>/vendor/hollowpoint/
    cd <client-repo>/apps/backend
    npm install ../../vendor/hollowpoint/hollowpoint-io-medusa-plugin-product-families-0.1.2.tgz

Register the plugin:

    plugins: [
      "@hollowpoint-io/medusa-plugin-product-families",
    ]

Apply its migration:

    npx medusa db:migrate

Built and tested against Medusa 2.19. Supported range: Medusa 2.17 to 2.x and
Node 20.19+ or 22.12+.

Do not install a GitHub source archive. Medusa consumes the compiled
`.medusa/server` payload included in the reviewed tarball.

## What you get

- Product families Admin page for create, activate, draft, and delete actions.
- Product detail widget for assigning or removing the current product.
- GET /admin/product-families
- POST /admin/product-families
- GET, POST, DELETE /admin/product-families/:id
- POST /admin/product-families/:id/members
- GET /admin/products/:id/product-family
- GET /store/products/:id/product-family

All mutations use compensating Medusa workflows. A product can belong to one
family at a time; assigning it elsewhere moves the existing membership.

## Storefront

Use the configured Medusa SDK for the custom Store route:

    const result = await sdk.client.fetch(
      "/store/products/" + productId + "/product-family"
    )

The response is:

    {
      family: { id, handle, title } | null,
      siblings: [{ id, handle, title, thumbnail, label, position }]
    }

Only active families and published products appear. The plugin uses a
five-minute fail-soft read-through cache; Admin writes invalidate the local
instance immediately.

## Develop

    npm install
    npm run leak-scan
    npm run lint
    npm test
    npm run build
    npm pack --dry-run --ignore-scripts
