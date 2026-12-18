# Se Fire Links — independent static Cloudflare build

This product-specific build uses only Node's built-in filesystem APIs. It does not run or deploy the inherited repository's legacy application, API or provider files. All other product branches remain intact. No Base44, Stripe, Vercel or third-party runtime is required for the directory itself.

Run npm ci, npm run build, and npm test. The only published assets are dist/index.html, dist/robots.txt and dist/sitemap.xml. The directory's canonical, social metadata, self link, and search engine files use its verified Cloudflare production origin. Other outbound Vercel links remain unchanged until the matching production apps are independently verified. No customer data or payment service is changed. The directory itself has no checkout.

Production deployment: the existing Cloudflare Worker product-sefirelinks. Use a production deployment command, not a preview command, only after verifying that no legacy provider deploy is triggered. The previews block supports separately configured preview deployment.
