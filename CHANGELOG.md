# Changelog

## 0.2.0

- First public release under `@hollowpoint/medusa-plugin-product-families`.
- Decouple Admin UI from hard `staff-access` requirement: integrates automatically with `@hollowpoint/medusa-plugin-staff-permissions` when installed and works standalone with standard Medusa Admin auth otherwise.
- Add `medusa-plugin-integration` directory keyword, exclude test files from tarballs, trim test/CLI peers, and add GitHub Actions OIDC release workflow.
