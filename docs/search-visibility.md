# Adire Essence · Search and visitor guide

[Deploy](#1-release-the-right-version-to-the-right-domain) · [Google Search](#2-activate-google-search-console) · [Product listings](#3-set-up-google-product-discovery) · [Bing](#4-activate-bing-and-check-microsoft-citations) · [AI search](#5-help-ai-services-find-the-shop) · [Question bank](#6-use-the-30000-questions-to-decide-what-to-publish) · [Insights](#7-see-who-actually-visits) · [Troubleshooting](#8-what-to-do-when-the-numbers-look-wrong)

**Start here.** The public shop is [www.adiressence.store](https://www.adiressence.store/). A Git push changes the store once the production build succeeds and the domain serves that release. Google, Bing and AI search services run on their own schedules. Nobody can guarantee a first position, a citation, traffic or a sale.

| When | What to do | What to expect |
| --- | --- | --- |
| Before launch | Confirm the production origin, product availability and delivery coverage. | A page anyone can read and a price a buyer can actually pay. |
| As soon as the release is live | Run the public check, verify the domain, submit the sitemap and inspect a few important pages. | You can check the HTML and the website immediately. Submission acknowledges a request. |
| Next few days to a few weeks | Review crawl status and the canonical URL that Google selected. | [Google gives this range for recrawling](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl). Some URLs may never be indexed. |
| After several weeks | Compare impressions, clicks, visitors, product interest and sales. | [Google describes effects ranging from hours to months](https://developers.google.com/search/docs/fundamentals/seo-starter-guide). Use comparable periods and allow for holidays and stock changes. |
| Ongoing | Update products, monitor search and check the best-selling pages. | AI inclusion varies by service, query, location and date. There is no universal waiting period. |

## 1. Release the right version to the right domain

1. Open the store project in Vercel. In **Settings → Domains**, check that `www.adiressence.store` serves production. Try `https://adiressence.store/shop` in a private window. It should redirect to `https://www.adiressence.store/shop` and keep the path. The public domain check for this update found that redirect already in place.
2. In **Settings → Environment Variables** set `NEXT_PUBLIC_BASE_URL` for **Production** to `https://www.adiressence.store`. Use no trailing path. Keep local development URLs out of production. Save and create a new production deployment. [Vercel environment variables](https://vercel.com/docs/environment-variables/managing-environment-variables) apply to new deployments. This origin also matters for links outside search.
3. Check the Git branch configured for production. Include the new guide routes, components, scripts, tests and libraries with your changes. The generated CSV under `output/` stays on your computer. Keep secrets, customer exports, local files and research drafts out of Git. Push the reviewed code to the configured branch or deploy it through your normal release process.
4. In **Deployments**, confirm the intended commit says **Ready** and serves the production domain. Keep preview deployments private. Check the store from a signed-out browser on a phone. Public shoppers and crawlers should reach the shop without a login or firewall challenge.
5. Run this from the project directory in PowerShell after the deployment. It uses public GET requests only.

```powershell
npm.cmd run seo:check
```

The check reads [robots.txt](https://www.adiressence.store/robots.txt), the [sitemap](https://www.adiressence.store/sitemap.xml), the home page, shop, three guides, one category and one product. It checks response codes, canonical links, indexing directives, headings, metadata and structured data. It flags a sampled item with no priced offer. It does not submit URLs, check every listing or query a search engine’s private index.

For a local production test, run `npm.cmd run build`, then `npm.cmd run start -- -p 3252`. In another terminal run `npm.cmd run seo:check -- http://localhost:3252`. By default the check expects public canonical URLs. If the test build intentionally points to a local origin, pass the expected origin as the second argument. Never submit a localhost or preview URL to a search engine.

### Check these pages by hand

| Page | What a customer or crawler should see |
| --- | --- |
| [Storefront](https://www.adiressence.store/) | The live collection, brand identity and a working link to the shop. |
| [All pieces](https://www.adiressence.store/shop?view=all) and [gowns](https://www.adiressence.store/shop?category=gowns) | Links to actual products in populated collections. |
| [Buying guide](https://www.adiressence.store/adire) | Ready-to-wear and tailoring advice, size and care information, and shopping links. |
| [Kampala fabric and Adire](https://www.adiressence.store/adire/kampala) | How Nigerians use the terms, what the fabric name tells you and what to ask before buying. |
| [Modern Nigerian fashion](https://www.adiressence.store/adire/modern-fashion) | Everyday outfit ideas that lead to relevant clothes. |
| An available item from your shop | Product name, original photo, naira price, stock, sizes and a usable path to checkout. |

In Chrome use **View page source**, search for `rel="canonical"` and check the final HTTPS address. A canonical is the preferred URL for the same content. Campaign tags should disappear from it. A category keeps its `?category=` value. A search, filter combination or empty category can deliberately say `noindex`. Account, checkout and staff areas should stay private. A crawler preference does not secure a route. Keep authentication enabled.

## 2. Activate Google Search Console

**Check the property first.** The selector in the top left controls which site Google is showing. If the sitemap box starts with another project’s Vercel address, leave its settings unchanged. Open the selector and switch to **adiressence.store** or **https://www.adiressence.store/**. If neither appears, add the domain below.

You only need to prove ownership once per property while the verification stays valid. Use a business Google account you control. If your domain already exists in Search Console, select it and continue at step 5.

1. Open [Google Search Console](https://search.google.com/search-console). Use the property menu and choose **Add property → Domain**.
2. Enter `adiressence.store` without `https://`, `www` or a slash. This property covers the root domain and its subdomains. Select **Continue**.
3. Choose DNS verification and copy the entire Google TXT value, including `google-site-verification=`. The domain currently uses [Namecheap BasicDNS](https://www.namecheap.com/support/knowledgebase/article.aspx/923/10/what-is-your-basicdns/). In **Namecheap → Domain List → Manage** beside **adiressence.store**, open **Advanced DNS → Host Records → Add New Record**. Choose **TXT Record**, set **Host** to `@`, paste the Google value into **Value**, leave **TTL** on **Automatic** and click the checkmark to save. Keep existing mail, TXT, A and CNAME records. If you move DNS, add the record at the new authoritative provider. See [Namecheap’s TXT instructions](https://www.namecheap.com/support/knowledgebase/article.aspx/317/2237/how-do-i-add-txtspfdkimdmarc-records-for-my-domain/).
4. Return to Search Console and choose **Verify**. If verification fails, check the authoritative DNS host and allow time for propagation. In PowerShell `Resolve-DnsName adiressence.store -Type TXT` should eventually show the new value. Keep that record. If you cannot edit DNS, add a URL-prefix property for `https://www.adiressence.store/`. One alternative is to put Google’s supplied HTML verification file unchanged in `public/`, deploy, open its exact URL signed out and click **Verify**. See [Google’s ownership instructions](https://support.google.com/webmasters/answer/9008080?hl=en).
5. Select **Indexing → Sitemaps** and submit `https://www.adiressence.store/sitemap.xml`. If the form already displays the domain, type only `sitemap.xml`. Watch the last read date, status and discovered pages in the [Sitemaps report](https://support.google.com/webmasters/answer/7451001?hl=en). A successful read does not guarantee every URL will rank.
6. Paste the full home URL into **URL inspection**. Select **Test live URL**. Check that fetching worked, indexing is permitted and the rendered page shows clothing. Choose **Request indexing** if the page is new or recently changed. Repeat for the two new guides, a stocked collection and one available bestseller. Avoid repeatedly requesting the same URL. The sitemap handles the wider catalogue.
7. In **Indexing → Pages**, examine excluded URLs by reason. For a product, compare the declared canonical and Google-selected canonical once crawled. If the product exists only on a preview domain or is behind sign-in, fix that first. Read [Google’s recrawl guidance](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl) before resubmitting.

## 3. Set up Google product discovery

1. Select a product that you can actually buy. Open the [Rich Results Test](https://search.google.com/test/rich-results), paste the full product URL and run a live test. Inspect **Product** and **Merchant listings** where offered. Check the price, NGN currency, photo, product URL and availability against the page. Test another product with size-based pricing. Review [Google’s product requirements](https://developers.google.com/search/docs/appearance/structured-data/merchant-listing) if the test reports missing fields.
2. In **Admin → Inventory**, check the item’s visible status, actual size and colour counts, working photographs and current selling price. For tailored items also check the fabric link, enabled colours, remaining yardage and cut prices. Confirm the public page updates. An unavailable item can have a description without a purchasable offer. Never insert a fake price, stock count, rating or review.
3. Open [Google Merchant Center](https://merchants.google.com/). Create or select the correct business. Use accurate public business details, verify and claim the store URL in the account. Start with Nigeria and NGN. Check [supported countries and account requirements](https://support.google.com/merchants/answer/12472394?hl=en) before adding markets.
4. Under **Settings → Data sources → Product sources → Found by Google**, check for items found on your site and use [automatic product discovery](https://support.google.com/merchants/answer/12158480?hl=en) if offered. If items are missing, use Merchant Center’s current upload template with stable product IDs, landing links, original image URLs, product details, prices, availability and required clothing attributes. Keep size and colour variants aligned with the right photos. Do not submit the question CSV or a private admin workbook.
5. Set up real shipping destinations, handling times, transit times, fees and return rules. Include sewing time for made-to-order pieces. Compare with a test address at checkout before advertising a route. Review [free listings](https://support.google.com/merchants/answer/13889434?hl=en), **Products → Needs attention** and the landing pages for rejected items. Recheck after price or stock changes.
6. A Google Business Profile is optional for a [qualifying business with face-to-face customer contact](https://support.google.com/business/answer/13763036?hl=en). An online-only shop is ineligible. Keep a private dispatch address private.

A feed can help Google discover precise product information. The store already supplies machine-readable page data. See [Google’s guide to sharing product data](https://developers.google.com/search/docs/specialty/ecommerce/share-your-product-data-with-google) for how these work together.

## 4. Activate Bing and check Microsoft citations

1. Open [Bing Webmaster Tools](https://www.bing.com/webmasters). Choose **Add a site** and select **Import from Google Search Console** if available. Sign in with the verified Google account and select only the store.
2. Alternatively add `https://www.adiressence.store/` manually. Follow [Bing’s verification instructions](https://www.bing.com/webmasters/help/add-and-verify-site-12184f8b) using the file or DNS record it supplies. Keep the verification in place.
3. Open **Sitemaps**, check whether the import brought in the correct sitemap and submit `https://www.adiressence.store/sitemap.xml` if missing. Use **URL inspection** to test one guide and a stocked item. Fix crawl errors before requesting another crawl.
4. Review **Search performance** for search clicks. If available, open **AI Performance** to see cited URLs and grounding queries across supported Microsoft experiences. [Bing explains the coverage](https://blogs.bing.com/webmaster/2026/2/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview/). A citation is a reference to the store. It may produce no visit.

## 5. Help AI services find the shop

Start with the checks in sections 1 and 2. No API key, paid chatbot subscription or bulk prompt submission is needed for public discovery. A model can answer from its training, search the web, or use sources chosen by an app developer. Only some answers use current web links.

### Google AI Overviews, AI Mode and Gemini

1. Verify the URL is indexed, can show a text snippet, has useful visible information and has no unexpected `noindex` or `nosnippet` restriction. Ordinary [Google search requirements for generative features](https://developers.google.com/search/docs/appearance/ai-features) apply.
2. In the verified property open **Settings → Search generative AI**. Check that inclusion is enabled or inherited from a parent that allows it. Google describes inclusion as the default. Read the [control and its scope](https://support.google.com/webmasters/answer/16908024?hl=en) before changing it.
3. In Search Console use the [Generative AI performance report for Search](https://support.google.com/webmasters/answer/16984139?hl=en) to review clicks and impressions by page and country. It covers supported Google Search surfaces. Treat the standalone Gemini app separately.
4. For Gemini, review the site’s policy for [Google-Extended](https://developers.google.com/crawling/docs/google-extended). This separate product control covers certain training and grounding uses outside Search. The current public rules do not block it. Choosing to restrict it does not reduce a site’s Google Search ranking. There is no special Gemini ranking key to enter in this project.

### ChatGPT search and product discovery

1. Open [robots.txt](https://www.adiressence.store/robots.txt). The general `User-agent: *` rule permits public guides, collections, product pages and images. Check that a hosting or bot-management service has not added a second rule blocking `OAI-SearchBot`.
2. In your hosting firewall logs look for blocks or challenges on public GET requests. If a rule is blocking search, use the [documented OpenAI search crawler IP ranges](https://openai.com/searchbot.json) to check the source. Keep checkout, APIs and staff paths protected. A claimed browser name by itself is not proof of identity.
3. OpenAI distinguishes `OAI-SearchBot` for search, `ChatGPT-User` for user-directed visits and `GPTBot` for training. Search access and training preferences are separate. [OpenAI’s crawler guide](https://developers.openai.com/api/docs/bots/) allows about 24 hours for its search systems to adjust to a robots rule change. That interval concerns the rule change only. Product discovery and citation timing remain uncertain.
4. For optional product feeds, read [OpenAI’s merchant onboarding and feed guide](https://developers.openai.com/commerce/guides/submit-product-feeds). Check whether your business and market can participate, claim the business if invited or eligible, then use the supported product format and validation process. Keep IDs, prices, stock and URLs current. No feed is connected or uploaded by this code.
5. Test with web search enabled. Try “Where can I buy an Adire two-piece in Nigeria with a size guide?” Open the cited link, confirm the page answers the question, and record the date and source. A personalised result cannot establish a universal position.

### Claude, Perplexity, Grok and Groq

| Service | What to check | Where to verify |
| --- | --- | --- |
| Claude | Permit `Claude-SearchBot` on public pages and `Claude-User` for user-initiated requests. Decide separately how you want `ClaudeBot` training handled. Test a web-enabled search and follow the cited link. | [Anthropic crawler controls](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler) |
| Perplexity | Check `PerplexityBot` for discovery and `Perplexity-User` for user fetches. Compare firewall logs with the provider’s current published ranges. | [Perplexity’s crawler guide](https://docs.perplexity.ai/docs/resources/perplexity-crawlers) |
| Grok | Use an experience with web search enabled. Inspect the cited page and its date. There is no special ranking submission step in this project. | [Grok web search](https://docs.x.ai/developers/tools/web-search) |
| Groq | Groq powers applications that choose their own models and retrieval tools. Discovery depends on the app’s sources. The existing Groq configuration in this store powers app features. Adding a Groq key does not submit the catalogue to external search. | [Groq tools](https://console.groq.com/docs/tool-use/built-in-tools) |

If you use a CDN, check whether its managed AI settings override your site rules. Preserve private path exclusions when changing any bot-specific group. Never expose credentials, customer data or unpublished stock to a crawler. Do not send different product information to robots and shoppers.

## 6. Use the 30,000 questions to decide what to publish

Run the following locally from the project root.

```powershell
npm.cmd run seo:questions
```

Open `output/seo/Adire-Essence-search-questions.csv` in Excel. If Yoruba accents display incorrectly, use **Data → From Text/CSV**, select UTF-8 and comma separation. The generator replaces this file when rerun. Save an annotated copy elsewhere first.

The bank includes 24,000 garment questions across twelve garment groups and 6,000 broader fabric, cultural and styling questions. It contains distinct generated phrases. Many are different ways of asking the same thing. The rows are editorial ideas with no measured volume, ranking or demand attached. They are kept out of public pages and sitemaps.

1. Turn on Excel filters. Begin with the 40 **Start here** rows under **Intent** for direct buying questions, local wording and comparisons. Filter **Market** to Nigeria-related cities or **General**, then filter **Intent** to shopping, colour and stock, sizing or delivery. For overseas research, select one city only after checking that someone there can use the store or send an order to a supported recipient.
2. Group similar questions by the buying decision behind them. Use **Suggested relative URL** as a starting page. Check **Review before use** for stock, technique and shipping details. A research question about Ankara, Aso Oke or Kampala does not imply that the shop sells that fabric.
3. In Search Console select **Performance → Search results → Queries**. Compare the last 28 days with the previous 28. Filter country to Nigeria first, then look at other countries separately. Try a custom query regex such as `adire|àdìrẹ|kampala|tie[ -]?dye|cultural wear|african fashion|two[ -]?piece`. Select a query and open **Pages** to see where visitors land.
4. Prioritise one stocked item or collection with impressions and weak clicks. Write a clear answer near the top, show the actual garment, add its cut, named fabric where confirmed, price, available colour photos, size and care details, and link to the next relevant step. Write for a customer on a phone. Add a meaningful image description that says what the picture shows.
5. Open **Sanity Studio → Products** to edit the listing. Under **Search & Sharing → Search & Social Preview**, fill in **Page Title** and **Search Description** for the item. Use **Admin → Inventory** for current selling options. Publish the intended changes, then check the signed-out page. Guide copy lives in `lib/commerce/style-guides.ts` and the buying guide in `app/(landing)/adire/page.tsx`. Collection descriptions live in `lib/commerce/shop-search.ts`. Code edits require a new deployment.
6. Record the URL, query group, date, old clicks, stock status and the change you made. Review it again after several weeks. Expand only where the next customer question calls for a genuinely different answer. Google treats mass pages made primarily to rank as a [scaled content abuse risk](https://developers.google.com/search/docs/essentials/spam-policies#scaled-content).

### First publishing decisions

| Customer question | Best first destination | What makes it useful |
| --- | --- | --- |
| Where can I buy Nigerian Adire online and see prices? | `/shop?view=all` | Clearly photographed, purchasable pieces with current prices in naira. |
| Is the colourful cloth called Kampala the same as Adire? | `/adire/kampala` | Explain the local names, the difference between dye method and fibre, and how to verify a specific product. See the [Fashion Designers Association of Nigeria](https://fadan.ng/adire/). |
| How do I put together a cool modern African streetwear outfit? | `/adire/modern-fashion` | Show how to style jorts, matching sets or a single patterned shirt. Link to a piece that can be bought. |
| Can I wear Adire to work with a clean aesthetic? | `/shop?category=ties` | Show the tie against a plain shirt and show the real colour choices. |
| What do I measure for a two-piece or long gown? | `/size-guide` and the relevant product | Show both upper and lower measurements and explain how height affects the hem. |
| Can I order a gift for someone in Lagos while I am abroad? | `/shipping-returns` | State delivery coverage, the actual payment options, recipient details and processing time. Test before promising a destination or payment method. |

Keep the brand spelling consistent across the site, social profiles and legitimate partner mentions. Build recognition with original garment photos, styling videos, fit demonstrations and verifiable collaborations. For international searches, state exactly which countries you serve. Publishing a separate copy of a page for each city can mislead shoppers.

## 7. See who actually visits

Sign in with an authorised admin account, open [Insights](https://www.adiressence.store/insights) and use the period selector beside **Download Excel**. This counter runs in the storefront. You do not need a Google Analytics tag for it. No DNS change or new API key is required for these counts. The app’s existing Clerk configuration and server-side Sanity write access must work.

1. Select **Today** or the last **7**, **14**, **30** or **90 days**. For a calendar-length range choose **Last 1 month**, then **3**, **6**, **9** or **12 months** and every three months up to **20 years**. Year-long ranges are labelled in years. For example, [15 months](https://www.adiressence.store/insights?days=15m) appears as **Last 1 year 3 months**. A saved URL advances with today’s date each time you open it.
2. Read the exact dates below the heading. Today is partial and included. Days start at midnight in Lagos. Calendar windows are calculated by stepping back from tomorrow’s date and clamping to a valid day in the starting month. A calendar month and 30 days can differ. Comparisons cover the same number of preceding days.
3. Under **Store visitors**, read the distinct browser total, signed-in visits, guests and unresolved sign-ins. A guest who later signs in on the same first day counts in the signed-in group. Someone who first signs in on a later day stays a guest for the whole selected range, and counts as signed in when looking at that later day alone. This is a browser-reported measurement, never an access check.
4. Choose a chart metric. Short ranges show days, longer ranges switch to weeks, months and eventually years. Weeks begin on Monday. The first and last chart periods may be partial. Expand **Sales and traffic** for the exact boundaries and numbers. The workbook retains daily rows for every range.
5. Check **How visitors found you** for the first recorded source per browser in that range. The site recognises common search, AI and social domains and known `utm_source` values. Apps can hide referrals. **Direct or unknown** includes visits with no usable source. Campaign tags can be edited by the sender. A Google visit alone does not tell you whether the link came from ordinary search or an AI result.
6. Select **Download Excel**. Review **Overview**, **Daily**, **Visitor sources** and **Traffic by day/week/month/year** alongside product demand, profit and size sheets. Keep the workbook private. A fresh export can reflect new visits since the page loaded.

### How the visitor estimate works

If one browser visits Monday and Friday, it adds two daily visits and one distinct browser for that week. The browser keeps a random key that changes each Lagos day and its previous active date. The server stores a day-specific hash with daily counts, a prior date when available, a broad source and sign-in flags. The report counts a browser when its previous active day was before the selected interval or was unknown. It repeats that calculation for each chart interval. Adding the distinct counts for individual weeks can therefore overstate the distinct count for a whole month.

- Earlier daily records without a prior-date measurement remain in daily totals. Insights flags partial coverage. There is no reliable way to rebuild historical sign-ins, referrals or repeat visits from those totals.
- These are browser estimates. Multiple devices, cleared storage, shared devices, network failures, missed events, automation and opt-outs affect accuracy. Page views, signed-in visits and paying accounts measure different things.
- The storefront honours Do Not Track, Global Privacy Control, blocked storage and the visitor’s choice under [Privacy](https://www.adiressence.store/privacy). It skips automated browsers that report WebDriver. The visit event sends no customer name, Clerk account ID or raw referring URL. An existing server rate limiter still processes request information.
- A 20-year filter only covers retained data. It does not create or promise 20 years of history. Sanity stores a record per active browser per day plus daily product counters. The report reads in batches. Check document usage, read latency, quotas and your retention policy as traffic grows. Keep private backup reports where appropriate. At high traffic, plan aggregation in an analytics database before long-range queries reach host time limits. Exported daily totals alone cannot reconstruct distinct browsers across days.

### Test the setup without placing an order

1. Use a fresh browser profile with analytics enabled. Open `https://www.adiressence.store/adire?utm_source=instagram&utm_medium=social&utm_campaign=guide_test`. Test tags represent a campaign you control. Do not label your own links as Google or AI referrals.
2. Stay for several seconds, open a product and select another page. In Chrome **Developer Tools → Network**, filter for `visits`. A successful POST to `/api/visits` returns `204`. There is no need to share a screenshot of the request or an account token.
3. Refresh **Today** in Insights from your admin session after the write settles. Expect the test browser to add one visitor, multiple views and an Instagram source. Ordinary concurrent traffic can move the totals. A subsequent visit that day in the same profile should add activity without another browser.
4. To test sign-in separately, use another fresh browser and sign into the storefront that day, open another page and let the counter send. Check the group and source. A missing Clerk response can appear as **Sign-in unknown**. Test **Turn off visit counting** on the Privacy page and confirm later navigation stops sending visit events.

## 8. What to do when the numbers look wrong

| What you see | Check next |
| --- | --- |
| The old page after pushing | Check the production commit, domain assignment, deployment result and environment. Test in a private window. The sitemap can be cached for an hour. |
| Sitemap has guide URLs but no products | Verify the public Sanity catalogue, published slugs and listing visibility. Restore connectivity and recheck after revalidation. The site can return the static pages if the catalogue was unavailable. |
| Wrong host or a redirect loop | Check the primary domain, canonical links, `NEXT_PUBLIC_BASE_URL` and redirects together. Redeploy after changing the environment. Submit the final HTTPS sitemap. |
| A guide or product returns 403, 429, 500, a login screen or an empty shop | Check hosting logs, firewall rules and Sanity connectivity. Verify the page signed out. Preserve staff and checkout protections. |
| Discovered or crawled, currently not indexed | Test the URL live, check canonical, content and internal links, add useful original detail and wait for another crawl. Do not create duplicate pages or repeatedly submit the same URL. |
| Impressions without clicks | Compare query, title, photograph, price and actual availability. Test a more precise title on one page at a time. |
| Customers click but rarely buy | Open the product on a phone. Check the first available size, photo, price, payment options, lead time, delivery cost and failure messages. Use the demand report to find product clicks without sales. |
| An AI tool mentions the store but Insights shows zero from it | A mention can get no clicks. Check the provider report and try the cited link. Some apps strip the referring domain. A bot crawl is separate from a shopper’s visit. |
| No new visitor activity | Check the privacy choice, storage and browser controls first. A 403 suggests an origin mismatch, 429 a rate limit, and 503 a Sanity write or connectivity problem. Check server logs and the private write credential. Never place that credential in a public environment variable. |

**Review routine.** On release day record the deployed commit, sitemap read and five inspected pages. Each week check indexing, product warnings and popular landing pages. After 30 days compare Search Console clicks with referral estimates and paid orders. After 60 days improve pages that attract interest but lose buyers. After 90 days review which changes coincided with sales and choose the next small group of questions. Account for seasonality, promotions and stock. These dashboards cannot prove which individual search led to a sale.
