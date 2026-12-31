# IndusBridge

[Live Vercel demo](https://indusbridge-rosy.vercel.app/) | [Offline browser demo](https://yaswanth-001.github.io/indusbridge/) | [Download the Windows app](https://github.com/yaswanth-001/indusbridge/releases/latest) | [React frontend](frontend/) | [Spring Boot backend](backend/)

IndusBridge connects manufacturers and suppliers across four markets. Compare bids for a custom part, reserve surplus stock, rent machinery or arrange collection of reusable materials.

## Try it in a browser

Select **Buyer** and click **Sign in**. Open the flanged coupling, compare the three bids and propose a lower unit price. Sign out and choose **Supplier** to respond in the same tab. The public demo uses sample data in your browser. You can also open `docs/index.html` offline.

## Run the full application on your computer

- **Windows** — Download the Windows ZIP from Releases. Extract all files and double-click `Start-IndusBridge.cmd` with Java 17 or 21 installed. It checks the app before opening Chrome Incognito. Keep the command window open. The server tries http://127.0.0.1:8091/ first and prints a different address if necessary.
- **Docker** — From the repository root run `docker build -t indusbridge .`, then `docker run --rm -p 127.0.0.1:8091:8080 indusbridge`. Open http://127.0.0.1:8091/.
- **Source** — Use the local setup below. On Windows the launcher can build from source with JDK 17 and Maven 3.9 using the bundled browser assets.

Spring Boot serves React and the REST API together. Local data is held in an in-memory H2 database and clears on shutdown. A hosted Spring service can use PostgreSQL.

## Demo roles

Choose a credential card to fill in the form and click Sign in. Usernames are buyer, supplier, inventory, equipment, recycling and admin. All use the public sample password Bridge@2026. Sign out to change roles. The connected server checks the credentials and uses the session role for writes. Signing out ends access but keeps the fictional workspace in that browser so another role can continue the transaction. Sessions expire after 30 minutes of inactivity. The offline login is a simulation.

| Role | Tasks |
| --- | --- |
| Buyer | Request and award work, reserve stock, rent equipment, request collection and confirm receipt |
| Supplier | Quote, negotiate and progress manufacturing through dispatch |
| Inventory Manager | Publish surplus stock and dispatch reservations |
| Equipment Owner | Publish rentals, record deposits, hand over equipment and inspect returns |
| Recycling Partner | List reusable materials and record approved collections |
| Admin | Review session activity and material holds, reset MakeMatch |

## AI Procurement Copilot

Sign in as Buyer (or use **Explore as demo buyer**) and open **AI Copilot** in the top bar. The intelligence runs locally in React, including in the offline portfolio demo, rather than depending on a paid API or a running backend. When connected, it reads the visitor's actual Spring session records.

| Tool | Try it |
| --- | --- |
| Sourcing assistant | Ask "Rent a forklift for 3 days under INR 10,000". It uses TF-IDF retrieval, synonyms and hard constraints (availability, quantity, date, budget, city and material grade), then shows actual matching records. Refine with "In Pune", "Cheapest", "Any budget", or "Clear filters". |
| Quote intelligence | Compare order totals, delivery time, time-adjusted cost, supplier capabilities, current-price median, anomalies and a negotiation benchmark based on the lowest eligible current quote. |
| RFQ analysis | Paste "Part: mounting bracket; SS 316L; Laser cutting; Quantity: 120; Lead time: 14". The local extractor flags missing/ambiguous fields and opens an editable draft; the buyer must publish it manually. |
| Risk radar | Review no-quote or single-quote requests, pending negotiations, schedule buffer, price-review signals and material holds. |
| Listing intelligence | See actual session stock commitments, 30-day equipment booking utilization, earliest unreserved day and simulated accepted reuse quantities. |

Search uses text relevance, not calibrated probability. The assistant does not generate new suppliers, prices or orders, and is not a general-purpose LLM. Quotes and rental estimates are based on current demo data; shipping, taxes, production capacity, real supplier identities and compliance are not verified. Unapproved materials are never recommended for transfer. A recommendation cannot bypass role permissions, counteroffer rules, availability checks or human confirmation.

## Try the sourcing tools

- Under Find the right market, enter “rent a forklift”. A nearest-neighbour classifier uses TF-IDF similarity against eight labelled examples. The model runs locally and may miss unfamiliar phrasing.
- In New request, paste “500 SS 304 flanged couplings, CNC machining, 30 days”. Fill empty fields and review. The parser uses patterns for a limited vocabulary. Matching suppliers must list both the process and grade. Capacity is unverified.
- For the flanged coupling, enter 5000 as the daily cost. Delta wins on combined cost. Add a 245000 order budget and Vertex wins. The calculation adds daily cost times lead time to the order total. The cap applies to the order itself. Price alerts require three quotes and a deviation of at least 25% from the median.

## Local setup

Use Java 17, Maven 3.9 and Node 22. In frontend run npm install, npm test and npm run build. From the repository root run mvn -f backend/pom.xml spring-boot:run and open http://localhost:8080/. The default database is in-memory H2. Spring serves the connected UI. Without RENDER_ORIGIN the standalone dist and docs builds use browser storage.

## Demo limits
All six public accounts belong to the demo. Do not give them access to real data. There is no company identity verification or payment processing. The drawings are illustrative. All four modules use sample transactions. Visitor sessions simulate both sides. Before using persistent storage publicly add rate limits, cleanup for expired workspaces, migrations and access controls. Do not enter sensitive data.

## Try a negotiation
1. Open the flanged coupling request. Sort by lead time and check the difference between the fastest and cheapest quotes.
2. Propose 440 rupees per piece to Vertex Precision. Switch to Supplier and accept the offer.
3. Switch to Buyer. The revised total for 500 pieces is 220,000 rupees. Award the order and use the print button to save a sample PDF.
4. As Supplier advance production through dispatch. As Buyer confirm delivery. Switch to Admin and reset MakeMatch to start over.

The demo allows one counteroffer per quote. A decline retains the original price. Pending counters block all awards on that request. An award must include the current price. The server checks the version of a request when saving concurrent changes. Supplier matching requires both the process and material to match exactly after normalizing common aliases, case and spaces. No capacity or availability is implied.

## Checks
Run `npm test` in frontend for the static workflow and `mvn -f backend/pom.xml test` for Spring integration tests. The tests include stale prices, duplicate awards, visitor isolation, counteroffers, CSRF validation, natural-language constraints, multi-turn refinement, listing holds, rental dates, quote analytics and RFQ extraction. The static and Java versions are separate demo implementations. Keep both test suites up to date when changing the workflow.

## Three more exchanges

Use the market tabs to switch modules within the same browser session. MakeMatch reset only resets manufacturing requests.

| Market | Try this | Check |
| --- | --- | --- |
| StockExchange | Reserve 300 kg of cold rolled steel. Cancel it, then reserve again and sign in as Inventory Manager to dispatch. | Available stock drops from 2,400 kg to 2,100 kg. Only cancellation before dispatch restores it. |
| EquipShare | Book the CNC milling centre for three days. Sign in as Equipment Owner. Record a deposit, hand over the machine and add a return inspection note. | Rent totals 19,500 rupees. The deposit is separate. Both boundary days count. A second overlapping booking is blocked. |
| WasteTrade | Open the unclassified sample, then request 100 kg of the sample cardboard. Confirm collection as Recycling Partner and accept as Buyer. | Only the pre-reviewed fixture can transfer. User listings stay on hold. |

The demo has no real review authority, regulatory checks, identity verification, document processing, funds movement or refund settlement. Dates use India time. A rental can be walked through without waiting for its dates. The sample inventory and machinery listings assume ordinary, unrestricted goods.

Exchange.jsx renders the three markets. exchange.mjs supplies the standalone data and rules. In Spring, GET and POST /api/demo/exchanges use ExchangeApi, Listings and Listing. Each visitor has an isolated set of listings. A version field detects conflicting updates to the same listing. Deal history is stored with each listing.

## Deploy the connected demo

Use the same Git branch for both services. Push the full repository including frontend/api and backend/src. The docs folder is a separate browser-only preview.

1. On Render, create a Docker web service at the repository root with ./Dockerfile or use render.yaml. Set SPRING_PROFILES_ACTIVE=production, DB_URL=jdbc:postgresql://HOST:5432/DATABASE?sslmode=require, DB_USER and DB_PASSWORD using a dedicated PostgreSQL database. Keep credentials on Render. Check /health for a successful response.
2. On Vercel select frontend as the root, Other as the framework, npm run build as the build command and dist as the output. Use Node 22. Set RENDER_ORIGIN to the full Render HTTPS origin without /api, then deploy. For a portfolio-only Vercel build instead, leave RENDER_ORIGIN unset and set DEMO_MODE=offline; no Render or external AI service is required. The three Node functions in frontend/api forward session cookies and CSRF tokens to fixed Spring routes.
3. Open the Vercel URL in a private window. Select Buyer and click Sign in. Confirm the footer says Temporary server session. Publish a request, sign out and sign back in to check it remains. A different private session should have its own sample records. Never upload dist alone for the connected version.

