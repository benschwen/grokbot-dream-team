# Revenue desk research — December 9, 2026

This note records a research pass and the product decisions it informed. It contains public, generic examples. A business owner's facts and outcomes belong in private storage.

## What the desk should optimize

Revenue work spans customer demand, positioning, acquisition, conversion, fulfillment, retention and collection. Diagnose the business using the period and metric the owner actually chose. Distinguish collected cash, invoices, signed work and prospective pipeline. Direct costs and timing determine whether revenue contributes to cash and sustainable operation. These are related measures and should each retain their own definition.

Google Analytics documents separate events for generated, qualified and converted leads. Those events describe funnel stages; they do not by themselves prove the causal contribution of a channel or a final cash receipt. [Google Analytics recommended events](https://support.google.com/analytics/answer/9267735), [Google Analytics attribution](https://support.google.com/analytics/answer/12958241?hl=en).

## Gaps and additions

| Gap | Added specialist | Practical contribution | Evidence |
| --- | --- | --- | --- |
| Customer discovery | Teresa Torres | Gather a specific past customer story, map opportunities, then test assumptions. | [Product Talk interviews](https://www.producttalk.org/customer-interviews/), [opportunity solution trees](https://www.producttalk.org/opportunity-solution-trees/) |
| Competitive positioning | April Dunford | Identify customer alternatives, differentiated capabilities, value and best-fit buyers. | [Positioning and competition](https://www.aprildunford.com/post/positioning-and-competition), [quickstart](https://www.aprildunford.com/post/a-quickstart-guide-to-positioning) |
| Retention and activation | Andrew Chen | Compare cohorts with clear denominators and test why customers stop returning. | [Cohort retention deck](https://andrewchen.com/wp-content/uploads/2018/11/a16z_growth_deck.pdf#page=76), [retention excerpt](https://andrewchen.com/wp-content/uploads/2022/01/ColdStartProb_9780062969743_AS0928_cc20_Final.pdf#page=208) |
| Delivery capacity | Eliyahu Goldratt | Find a supported constraint, improve its use and reassess as it moves. | [Goldratt Research Labs](https://www.goldrattresearchlabs.com/introduction-to-toc/) |
| Cash and job economics | Mike Michalowicz | Review collection timing, direct costs and job-level contribution. Treat allocation as a planning method. | [Profit First](https://mikemichalowicz.com/profit-first/), [job-level economics](https://mikemichalowicz.com/you-dont-have-a-profitable-business-you-have-a-few-profitable-jobs/) |
| Leadership and execution | Patrick Lencioni | Clarify shared outcomes, constructive disagreement, commitments and ownership. | [The Table Group](https://www.tablegroup.com/topics-and-resources/teamwork-5-dysfunctions/) |
| Negotiation | Chris Voss | Use attentive listening to surface constraints and negotiate a mutually workable agreement. | [Closing a negotiation](https://www.blackswanltd.com/newsletter/3-keys-to-closing-a-negotiation-brilliantly), [tactical empathy](https://www.blackswanltd.com/newsletter/how-to-use-the-key-to-tactical-empathy) |

These are coaching lenses based on public work, not endorsements or forecasts. They do not establish that a method will work for every business. The repository retains the existing ethics rules.

## Current signals worth investigating

- On December 8, Shopify described a new session filter. Some new reports and marketing reports can include sessions without detected browser activity, while default dashboards and saved reports retain the detected filter. Shopify says orders and sales are unaffected. Compare like-for-like session filters before attributing a change in conversion rate to a campaign. [Shopify changelog](https://changelog.shopify.com/posts/analytics-can-now-count-sessions-that-browser-tracking-misses)
- On November 23, Shopify announced agentic checkout for ChatGPT for eligible stores. Eligibility depends on the store, products, channel and settings. Audit those details before treating AI checkout as an available growth channel. Whether it produces incremental revenue for a particular merchant remains a hypothesis. [Shopify changelog](https://changelog.shopify.com/posts/manage-whether-ai-agents-can-buy-your-products-for-shoppers-through-chatgpt), [Shopify eligibility](https://help.shopify.com/en/manual/online-sales-channels/agentic-storefronts/)
- Google's December 1 guidance says its generative search features use core Search ranking and quality systems. An initial test can focus on accurate, useful information and measurable Search Console results rather than promising placement. [Google Search Central](https://developers.google.com/search/blog/2026/12/the-ai-search-conversation)
- YouTube says Shorts recommendations depend on viewer personalization and performance signals, and that no minimum posting cadence is required. Compare like-for-like content and connect attention to qualified inquiry and cash when those data are available. [YouTube Shorts discovery](https://support.google.com/youtube/answer/11914225?hl=en)
- In an April 2026 vendor-commissioned survey of 1,000 residential contractors, 74% saw AI as important for efficiency while about 25% reported using it. This supports investigating workflow adoption barriers and measurable operational pain; it does not establish demand for any particular offer. [ServiceTitan survey release](https://www.servicetitan.com/press/servicetitan-report-finds-74-of-residential-contractors-see-ai-as-key)
- Health-product marketing requires particular care with evidence and product status. FTC guidance addresses substantiation of express and implied claims; FDA has issued product-specific warning letters involving peptide products. Product legality and appropriate claims depend on the specific facts and current rules. [FTC guidance](https://www.ftc.gov/business-guidance/resources/health-products-compliance-guidance), [FDA example](https://www.fda.gov/inspections-compliance-enforcement-and-criminal-investigations/warning-letters/peptide-partners-llc-735063-08242026)

These are dated platform announcements and guidance, not proof of a trend preceding the market. Recheck rollout, eligibility, definitions and applicability before advising a particular customer.

## Changes selected

- Expanded the roster and added playbooks for discovery, economics, activation, operations, leadership, negotiation, local discovery, AI commerce, trend research and revenue diagnosis.
- Updated existing positioning, growth, retention, pricing, content and measurement guidance to encourage evidence-based tests.
- Added an opt-in trend scan, private first-seen history, source freshness and error reporting. The daily learning command runs a scan when invoked. Scanned titles are untrusted leads for a person or research agent to verify; the scanner does not autonomously modify playbooks or guarantee early detection.
- Added `revenue.diagnose` for caller-supplied, same-period metrics. It leaves missing values unknown and flags incompatible funnel counts.
- Added a replay cache for deterministic SQLite history, with invalidation and forced rebuild. Extended artifact tracking to support lower-is-better metrics and a future evaluation time.
- On the research machine, `npm run benchmark:learning` replayed 10,000 synthetic outcomes in 1,214 ms on the first read and 40–44 ms on two cached reads. This measures one in-process workload, excludes startup and data generation, and does not predict every history or host.
- Added bounded retry for a SQLite journal-mode race when two processes first open a new local database. Histories needing fresh routing bypass the replay cache to preserve correctness.

## Remaining work

- Validate this expanded roster on real tasks and outcomes without treating each small sample as causal proof. Maintain explicit holdouts for any routing changes that materially affect decisions.
- Test broader sources, region and industry coverage. Public feeds have different refresh intervals and may omit niche or local signals. A signal requires relevance checks, customer validation and a commercial experiment.
- Live private learning is per machine. A shared hosted service and its access model need separate implementation if multiple hosts must see the same outcomes immediately.
- The daily job runs only when invoked by an existing scheduler or user. No new scheduler was deployed in this research pass.
