# GaonKart
web/ = website (customer at /, partner at /partner/, admin at /admin/). Backend settings are in web/config.js.
Never put a secret key in this folder or in GitHub.

## 1. Supabase (SQL Editor)
1. GaonKart-setup-v2.sql (once, with your admin password). Skip if already run.
2. supabase/pages.sql
Online payment is off ("Coming soon"). Do not run payments.sql or create the pay function yet.

## 2. GitHub Pages
1. Create a repository and upload this folder with GitHub Desktop (it keeps the hidden .github folder).
2. Settings > Pages > Source: GitHub Actions. (Free plan needs a public repository.)

## 3. Custom domain or another host later
All links are relative, so upload web/ to any host. For a custom domain, add it in the host's settings
No code change. Customers' saved cart and orders stay with the old
address, so move to your domain before the public launch.
