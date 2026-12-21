# Non-US company routes to a Stripe account for an Argentina-based solo developer, plus Stripe-free alternatives (as of December 2026)

Scope note: research run on 2026-12-18. About 19 tool calls. Official sources were preferred: stripe.com, docs.stripe.com, e-resident.gov.ee, gov.uk / HMRC, polar.sh/docs and paddle.com/help. Formation-agent and affiliate claims are flagged as such. Some figures (UK corporation tax rates, Polar fee percentage) were not re-fetched in this session and are flagged where used.

## Which jurisdictions can an Argentine use to hold a Stripe account, and which LatAm countries does Stripe support?

### Takeaway
Stripe still does not support Argentina, Chile, Uruguay, Colombia or Peru as account countries. In Latin America it supports only Brazil and Mexico. The UK, Estonia, Ireland and Singapore are all supported. For a non-resident solo founder, the UK Ltd and the Estonian OÜ (through e-Residency) are the two realistic non-US routes. Mexico and Brazil are technically supported but unrealistic without local residency or local partners.

### Cited Findings
- Stripe's global page lists Brazil and Mexico as the only available Latin American countries. Chile, Uruguay, Colombia, Peru and Argentina are not listed. India and Indonesia are marked "Preview". — [Stripe Global](https://stripe.com/global)
- The page lists these countries as available: Austria, Belgium, Bulgaria, Croatia, Cyprus, Czech Republic, Denmark, Estonia, Finland, France, Germany, Gibraltar, Greece, Hungary, Ireland, Italy, Latvia, Liechtenstein, Lithuania, Luxembourg, Malta, Netherlands, Norway, Poland, Portugal, Romania, Slovakia, Slovenia, Spain, Sweden, Switzerland, the United Kingdom, Brazil, Canada, Mexico, the United States, Australia, Hong Kong, Japan, Malaysia, New Zealand, Singapore, Thailand and the UAE. — [Stripe Global](https://stripe.com/global)
- Stripe's own support site says it supports companies registered in Estonia through e-Residency. Stripe Atlas (a US company) is its suggested route for founders in countries where Stripe is not available. — [Stripe Support: companies registered in Estonia through e-residency](https://support.stripe.com/questions/supporting-companies-that-registered-in-estonia-through-e-residency)

### Inferences
- Mexico and Brazil are on Stripe's list but are not practical for an Argentina-resident solo developer. A Mexican company needs an RFC and e.firma, and a Brazilian company needs a CNPJ with a locally resident administrator or attorney. This is general knowledge and was not verified in this session (see Gaps). Neither country offers a remote, e-Residency-style formation process. Both also bring heavy local tax filing (Mexico's CFDI e-invoicing, Brazil's multi-tax regime), which is worse than the UK or Estonia for a one-person SaaS.
- Ireland and Singapore are supported by Stripe but cost more and are harder for a non-resident. Ireland requires an EEA-resident director or a bond. Singapore requires a locally resident director (nominee director services cost thousands of USD a year). Neither was verified in this session; see Gaps.
- Uruguay and Chile are not Stripe countries, so incorporating there does not help with Stripe.

### Gaps
- Current Mexico and Brazil incorporation requirements for a non-resident foreigner were not researched in this session: RFC/e.firma for Mexico, CNPJ and resident-administrator rules for Brazil.
- Ireland's EEA-resident director requirement (s.137 bond) and Singapore's local-director rule and nominee costs were not fetched.
- The stripe.com/global page carries no date. The "not listed" status of Chile, Uruguay and other countries reflects the page as fetched on 2026-12-18.

## UK Ltd for a non-resident: fees, registered office, Stripe UK, banking, tax and central management and control risk

### Takeaway
A UK Ltd is cheap to incorporate: the digital Companies House fee has been £100 since 1 February 2026, and the confirmation statement fee is £50. The founder needs a UK registered-office service and a UK business account, realistically Wise Business or similar, because high-street banks want a UK resident. It is the simplest route to Stripe UK. Its big structural risk is tax residency. Under UK case law a company is resident where its central management and control is exercised, so a sole director running everything from Argentina gives Argentina a strong claim, which undercuts the point of the structure. Argentina's CFC ("transparencia fiscal") rules add a second layer of risk.

### Cited Findings
- Companies House fees rose on 1 February 2026: digital incorporation is now £100 (up from £50), paper incorporation £124, and the confirmation statement digital fee £50. — [GOV.UK: Companies House fees are changing from 1 February 2026](https://www.gov.uk/government/news/companies-house-fees-are-changing-from-1-february-2026); [ICAEW](https://www.icaew.com/insights/viewpoints-on-the-news/2025/nov-2025/significant-hikes-to-companies-house-fees-in-2026)
- Identity verification: the gov.uk announcement said compulsory identity verification for directors would start on 18 November 2025. A later practitioner update says compulsory verification for people filing documents comes "no earlier than November 2026", and sources conflict on the timing for other categories. — [GOV.UK news](https://www.gov.uk/government/news/companies-house-fees-are-changing-from-1-february-2026); [ACCA Companies House update, Feb 2026](https://www.accaglobal.com/vn/en/technical-activities/uk-tech/in-practice-ezine-archive/In-Practice-archive-2026/February/Companies-House-Update.html)
- Formation-agent non-resident packages were quoted at about £149.99 rising to £199.99, or £69.99 rising to £119.99, after the fee change. These are private agent prices, not government fees. — [Rapid Formations blog](https://www.rapidformations.co.uk/blog/companies-house-fees-increase/) (seller of formation services)
- UK banking for non-resident directors: Wise Business can issue a UK account number and sort code, subject to approval. A Rapid Formations forum reply reports Wise accepting a UAE-resident sole director. — [Wise: best business accounts for non-residents](https://wise.com/gb/blog/best-business-account-non-residents); [Rapid Formations: business bank accounts for non-UK residents](https://www.rapidformations.co.uk/blog/business-bank-accounts-for-non-uk-residents/) (both commercial sources)
- Tide: sources conflict. Wise says Tide is for UK-resident owners. Finder says Tide accepts non-residents who have a UK residential address and phone number. — [Wise blog](https://wise.com/gb/blog/open-tide-business-account); [Finder UK](https://www.finder.com/uk/business-banking/business-bank-accounts-for-non-uk-residents)
- High-street banks such as NatWest generally require at least one UK-resident person on the application. Risk flags that make approval harder include non-resident PSCs, a virtual registered office, no UK trading address, no trading history and overseas shareholders. — [Compare Business Banking](https://comparebusinessbanking.pages.dev/articles/business-bank-account-for-non-resident-uk-director/) (low-authority site)
- No official Stripe source stating Stripe UK requirements for a non-resident director was found. The only hit was an unanswered 2022 forum question. — (search result; see Gaps)
- HMRC: "the place from which an individual exercises central management and control is the relevant factor for locating the residence of a company rather than the territory in which their personal tax liabilities arise." — [HMRC INTM120170](https://gov.uk/hmrc-internal-manuals/international-manual/intm120170)
- HMRC's central management and control case-law guidance is at INTM120060 and INTM120210. HMRC says a company does not necessarily become non-UK resident because a few board meetings or decisions take place abroad for a short time. — [INTM120060](https://www.gov.uk/hmrc-internal-manuals/international-manual/intm120060); [INTM120210](https://gov.uk/hmrc-internal-manuals/international-manual/intm120210); [INTM120185](https://gov.uk/hmrc-internal-manuals/international-manual/intm120185)
- A law-firm note says HMRC gives great weight to where the board meets. — [Macfarlanes: corporate residence and central management and control](https://macfarlanes.com/media/1667/corporate-residence-central-management-and-control.pdf)
- UK corporation tax: 19% small profits rate up to £50k and 25% main rate above £250k, with marginal relief between. Not re-fetched this session; from the standing HMRC page. — [GOV.UK: Corporation Tax rates](https://www.gov.uk/corporation-tax-rates)

### Inferences
- Under UK rules, a UK Ltd incorporated in the UK is UK-resident by incorporation in any case. The central management and control risk sits on the Argentine side: Argentina taxes residents on worldwide income and has its own place-of-effective-management and CFC concepts. A dual-residence conflict would then fall to the UK–Argentina double tax treaty's tie-breaker, which looks at place of effective management. For a solo director who decides everything from Buenos Aires, that points to Argentina. Practical result: corporation tax filings in both countries are plausible, and treaty relief would have to be claimed. Get Argentine tax advice before choosing this route.
- Argentine CFC ("transparencia fiscal internacional") rules in the Ley de Impuesto a las Ganancias (cited as art. 130 or 133 depending on the consolidated text) can attribute a controlled foreign company's profits to the Argentine owner. This applies especially to companies without substance, or with 50% or more passive income. An active SaaS company may fall outside the passive-income limb, but the substance test is a risk for a one-person shell. — [CPCE Entre Ríos consult](https://cpceer.org.ar/sites/default/files/documentos/consultas-impositivas/tratamiento-tributario-sociedades-del-exterior-ig-y-bp-y-reg-informacion.pdf); [Ámbito: sustancia y transparencia fiscal](https://www.ambito.com/problemas-sustancia-y-transparencia-fiscal-el-impuesto-las-ganancias-n5046874); [UNLP article](https://revistas.unlp.edu.ar/econo/article/download/6204/5127/16779). Sources disagree on the article number.
- Rough first-year cost of a UK Ltd: Companies House £100, registered office and service address about £50–150 a year, confirmation statement £50, accountant for annual accounts and CT600 about £500–1,500, Wise Business about £50 one-off. Total about £700–1,800, before any Argentine accountant. Service-fee ranges are a general market estimate, not verified this session.

### Gaps
- Stripe UK's exact KYC rules for a non-resident sole director (whether a UK-resident representative is required, which documents are accepted) were not confirmed from Stripe's docs. Check docs.stripe.com/connect/required-verification-information for GB, or Stripe support.
- The current status of Companies House director identity verification in December 2026 is unclear because sources conflict. Check gov.uk directly.
- The text of the UK–Argentina double tax treaty tie-breaker was not fetched.
- No current price list for UK accountants serving non-residents was fetched.

## Estonia e-Residency OÜ: costs, steps, pick-up, service providers, Stripe, tax and permanent establishment risk

### Takeaway
An Argentine can apply online for e-Residency (state fee €150 in 2026, rising to a flat €165 from 1 January 2027). The card is collected at a mobile pick-up point in Buenos Aires, held every three months on set dates. Mexico City became an additional option on 12 October 2026. The OÜ registration state fee is €265. A service provider such as Xolo charges about €59 a month and up, with a 6-month minimum, and runs promotions until 31 January 2027. Stripe explicitly supports e-Resident OÜs. Estonia taxes only distributed profit, at 22/78 since 2025, and the government says no further changes are planned for 2026–2027. However, an OÜ managed entirely from Argentina is the textbook case for an Argentine permanent establishment or residency claim, plus Argentine CFC attribution. The tax deferral is therefore largely illusory for an Argentine resident.

### Cited Findings
- From 1 January 2027 the e-Residency card state fee becomes a flat €165, for both application and renewal. Corporate income tax on distributed profits rose to 22/78 in 2025, and the page says "no further changes are planned for 2026 or 2027". The standard VAT rate is 24% from 1 July 2025. Mobile biometric collection is planned for 2027, so applicants would no longer need to visit an embassy. — [e-Residency: Changes to e-Residency in 2025 and beyond](https://www.e-resident.gov.ee/et/blog/posts/changes-to-e-residency-in-2025-and-beyond/)
- Xolo lists "State fee for e-Residency: €150" and "State fee for company registration in Estonia: €265". — [Xolo FAQ: how much is it to set up a company](https://www.xolo.io/ee-en/faq/xolo-leap/category/get-started/article/how-much-is-it-to-set-up-a-company) (provider page)
- Payoneer gives an older figure of €100–120 for the application fee. This is outdated. — [Payoneer guide](https://www.payoneer.com/resources/a-guide-to-starting-a-business-in-estonia-as-a-non-citizen/)
- Buenos Aires is a mobile pick-up point. The Police and Border Guard Board issues cards there every three months on set dates, and applicants from 2025 can choose the new mobile points. — [e-Residency blog: pick up in Bangkok, São Paulo or Buenos Aires](https://www.e-resident.gov.ee/blog/posts/pick-up-your-e-resident-digital-id-card-in-bangkok-sao-paulo-or-buenos-aires/); [e-Residency pick-up locations](https://e-resident.gov.ee/pick-up-locations/)
- Mexico City becomes available as a pick-up location on 12 October 2026. — [e-Residency: Mexico City pickup location](https://www.e-resident.gov.ee/en/blog/posts/mexico-city-pickup-location)
- Argentine press coverage of e-Residency for Argentine founders: [La Nación, 29 April 2025](https://www.lanacion.com.ar/tecnologia/e-residency-estonia-permite-crear-una-start-up-en-europa-sin-moverte-de-la-argentina-nid29042025); [iProfesional, 25 August 2026](https://www.iprofesional.com/tecnologia/429350-oportunidad-para-emprendedores-argentinos-que-ventajas-ofrece-estonia)
- Xolo Leap: plans start at about €59 a month with accounting included. Older reviews describe a €59 Starter tier capped at 5 sales and 10 bank transactions a month, and a €259 Premium tier. There is a 6-month minimum term, and leaving early means repaying the covered registration fees and free months. — [Freaking Nomads: Xolo review](https://freakingnomads.com/resources/xolo) (affiliate review, tier details possibly dated); [Xolo FAQ: monthly fees](https://www.xolo.io/ee-en/faq/xolo-leap/category/get-started/article/what-are-the-monthly-fees-for-xolo-leap-plans)
- Xolo promotion from 25 November 2026 to 31 January 2027: Estonian company registration paid for, plus 2 months free on any Leap plan, through a Revolut Business partner offer. — [Xolo blog: Leap Revolut Business offer](https://blog.xolo.io/xolo-leap-revolut-business-offer) (provider marketing)
- Third-party comparisons list Xolo or Unicount as the cheapest self-service providers and compare monthly accounting prices across providers, including Companio. — [Enty comparison](https://enty.io/comparison/estonian-monthly-accounting-included); [Nomadgate: e-Residency service providers](https://nomadgate.com/estonian-e-residency-service-providers/) (comparison sites with affiliate interests)
- Formation requires an Estonian contact person and legal address, and the management board's foreign address must be listed. — [e-Residency checklist (2022 PDF)](https://www.e-resident.gov.ee/wp-content/uploads/2022/02/E-Residency-Checklist.pdf) (older document)
- Standard OÜ share capital is €2,500, payable in cash or as a non-monetary contribution. — [bizcomply blog](https://bizcomply.pages.dev/how-to-start-a-o-in-estonia-for-non-residents-remotely) (low-authority source)
- Stripe supports e-Resident Estonian companies. — [Stripe Support](https://support.stripe.com/questions/supporting-companies-that-registered-in-estonia-through-e-residency); [e-Residency: Stripe, TransferWise, Paysera join the marketplace](https://www.e-resident.gov.ee/blog/posts/e-residency-welcomes-stripe-transferwise-paysera-to-the-marketplace/)
- The tax benefits of an Estonian company depend on genuine management and control in Estonia. — [bizcomply: economic substance for OÜ](https://bizcomply.pages.dev/economic-substance-requirements-for-o-in-estonia) (low-authority source; consistent with general treaty principles)

### Inferences
- Estonia's 0% tax on retained profit only helps if Estonia is the sole taxing country. For an Argentine resident running the OÜ alone from Argentina:
  - Argentina can treat the business as an Argentine permanent establishment or the company as Argentine-managed.
  - Argentina's CFC rules can attribute the profits to the owner each year.
  - I found no Argentina–Estonia double tax treaty, though this was not verified; Argentina's treaty network is small.
  - Without a treaty, Estonian 22/78 tax on later distributions may not be creditable, so double taxation is possible.
- Steps and timeline: apply online, pay €150 (in 2026), receive approval in a few weeks, then collect the card in Buenos Aires on the next quarterly mobile date (or in Mexico City). With the card, register the OÜ online (€265 state fee, or paid by Xolo under the promotion), engage a service provider for the address, contact person and accounting, open a bank or EMI account (Wise, Revolut Business, LHV), then apply to Stripe Estonia. The quarterly Buenos Aires schedule means a realistic total of 1–4 months.
- Rough first-year cost: e-Residency €150 + OÜ fee €265 (possibly waived by promotion) + provider about €59–100 a month × 12 (about €700–1,200) + bank about €0–300. Total about €1,100–1,900, before Argentine tax advice. Share capital of €2,500 can be deferred in practice if the founder is liable for it, but this was not verified.
- Ongoing obligations: monthly TSD declarations if salaries or distributions are paid, an annual report to the Business Register, VAT registration only above the threshold or for EU B2C sales (where OSS rules apply to digital services), and EU VAT on B2C digital sales to EU customers. These are general knowledge, not verified this session.

### Gaps
- No direct confirmation of the exact Argentina–Estonia treaty status was obtained; I believe there is none.
- The current e-Residency processing time and the next Buenos Aires mobile pick-up date were not obtained. The PBGB contact is ppa@politsei.ee.
- Companio's and Unicount's live 2026 prices were not fetched.
- The rule for deferring share capital payment and the VAT registration threshold for 2026 were not verified on emta.ee.
- Whether the Estonian Tax and Customs Board (EMTA) has issued 2025–2026 guidance on permanent establishment for e-Resident companies managed abroad was not checked.

## Merchant-of-record alternatives (Polar, Paddle) and Stripe Global Payouts to Argentina

### Takeaway
Both Polar and Paddle let an Argentine individual sell SaaS subscriptions without a foreign company:
- **Polar** lists Argentina as a supported payout country through Stripe Connect Express, and individuals can sell where Connect Express supports individuals.
- **Paddle** does not list Argentina among unsupported countries. It pays out by bank wire or by Payoneer (USD only), with a $100 minimum.

Stripe Global Payouts added Argentine recipient bank accounts on 25 March 2026. This is a sender-side product for licensed businesses in the US and GB (private preview in the EEA), not a way for an Argentine to accept payments. Its practical meaning for an Argentine seller is that US or UK platforms built on Stripe, such as merchants of record, can now pay out to Argentine bank accounts more easily.

### Cited Findings
- Polar's payout table lists "South America | Argentina, Bolivia, Chile, Colombia, Ecuador, Guyana, Paraguay, Peru, Uruguay". Polar pays out through Stripe Connect Express, so "Stripe Payments doesn't need to be available in your country". Individuals can sell "if Stripe Connect Express supports individuals in your country". Payout minimums and fees per currency are on a separate "Balance and payouts" page. — [Polar docs: supported countries](https://polar.sh/docs/merchant-of-record/supported-countries)
- Paddle's unsupported-countries list includes Afghanistan, Belarus, Cuba, Iran, Nicaragua, North Korea, Russia, Venezuela and Zimbabwe, among others. Argentina is not on it. The page says the list can change and Paddle may request more information before releasing payments. — [Paddle help: which countries are supported](https://www.paddle.com/help/legal/sanctions/which-countries-are-supported-by-paddle)
- Paddle sells in ARS with tax-inclusive pricing for Argentine buyers. — [Paddle developer docs: supported countries and locales](https://developer.paddle.com/concepts/sell/supported-countries-locales)
- Paddle payout methods are wire transfer or Payoneer:
  - A wire is typically free when the payout currency matches the bank country's currency. Otherwise it goes by SWIFT, with a fee of about $15, €15 or £15 (third-party figure).
  - Payoneer payouts are in USD only, and Payoneer's own fees apply.
  - The minimum payout threshold is $100, adjustable up to $100,000.
  - According to a third-party article, payouts are monthly.
  - [Paddle help: when and how do I get paid](https://www.paddle.com/help/manage/get-paid/when-and-how-do-i-get-paid); [Paddle help: is there a fee for payouts](https://www.paddle.com/help/manage/get-paid/is-there-a-fee-taken-for-payouts); [Winvesta blog on Paddle payouts](https://www.winvesta.in/blog/businesses/paddle-payouts-india-fees-timing-bank-options) (third party)
- Payoneer has a public Argentina country guide, but it publishes no public list of supported countries. Support is confirmed at sign-up. — [Payoneer Argentina guide](https://www.payoneer.com/resources/country-guides/argentine); [Freemius: supported countries](https://freemius.com/help/documentation/selling-with-freemius/supported-countries)
- Stripe changelog, 25 March 2026: "Adds support for Global Payouts recipient bank accounts in Argentina, Colombia, and Egypt", with the new `ar_bank_account` value on the v2 Account `recipient` configuration. Recipients in those countries "can now create bank accounts and receive cross-border payouts using Global Payouts". The API version is `2026-03-25.preview`. — [Stripe changelog 2026-03-25](https://docs.stripe.com/changelog/dahlia/2026-03-25/cross-border-payouts-new-countries)
- Global Payouts sends to "customers, affiliates, sellers, or any third party" and requires Stripe Treasury. It "is best for businesses that already hold the licenses required to move money themselves". Senders must be in GB or the US; the EEA (including EE and IE) is in private preview. — [Stripe docs: Global Payouts](https://docs.stripe.com/global-payouts)
- Standard Connect cross-border payouts only work between the US, UK, EEA, Switzerland, Canada, Singapore and Australia. Accounts under the recipient service agreement must use Global Payouts. — [Stripe docs: Connect cross-border payouts](https://docs.stripe.com/connect/cross-border-payouts)

### Inferences
- Polar's Argentina support through Connect Express probably relies on Stripe's recipient-country payout capability: recipient service agreement or Global Payouts, now with `ar_bank_account`. The Argentine seller receives a Stripe Express payout account but cannot charge customers directly. Polar is the seller of record and handles global sales tax and VAT.
- For an Argentine individual, the merchant-of-record route avoids a foreign company, foreign corporate tax filings, and the risks of central management and control, permanent establishment and CFC rules. The income is Argentine-source service or export income of the individual, declared under Argentina's monotributo or general regime, which is a separate topic. The trade-off is higher per-transaction fees than plain Stripe, and dependence on the merchant of record's payout rails and Argentine FX and bank rules for incoming USD.
- Paddle has historically been stricter about approving very small or new sellers. Its domain-review and onboarding requirements were not researched here.
- Rough first-year cost of the merchant-of-record route: no fixed formation cost; costs are percentage fees plus payout or FX costs. Paddle's published rate (5% + 50¢) and Polar's (4% + 40¢ plus Stripe pass-through items) were not re-fetched this session, so verify both.

### Gaps
- Polar's current fee percentage and its "Balance and payouts" page (minimums and fees for USD payouts to Argentina) were not fetched.
- Paddle's current transaction fee and whether it pays out in local currency to Argentina were not verified. The payout-currency list was not fetched, and an ARS wire is unlikely.
- Whether Argentine individuals (as opposed to businesses) pass Stripe Connect Express onboarding, via Stripe's required-verification tool for AR, was not checked live.
- Global Payouts' sender eligibility (GB and US only) was confirmed, but no pricing for AR payouts was found.
- Comparable merchants of record such as Lemon Squeezy (now owned by Stripe) and Creem were not covered.

## Why choose each route, and rough first-year cost per route

### Takeaway
- **Merchant of record (Polar or Paddle)** is cheapest and fastest. It has no fixed cost and no foreign tax exposure, but higher fees and less control. It is best for validating a small SaaS.
- **UK Ltd** is cheap to form (about £700–1,800 in year one), sits in English-language common law, and gives direct Stripe UK access. It carries a real dual-residence and CFC risk for a sole director in Argentina.
- **Estonian OÜ** costs about €1,100–1,900 in year one, is fully remote with bundled accounting, and is EU-based (VAT OSS for EU buyers). Its tax-deferral appeal largely disappears for an Argentine resident.
- **Mexico, Brazil, Ireland and Singapore** are Stripe-supported but impractical or expensive for a non-resident solo developer.

### Cited Findings
- Cost inputs used above: Companies House £100 and confirmation statement £50 — [GOV.UK](https://www.gov.uk/government/news/companies-house-fees-are-changing-from-1-february-2026); e-Residency €150 (2026), €165 from 2027 — [Xolo FAQ](https://www.xolo.io/ee-en/faq/xolo-leap/category/get-started/article/how-much-is-it-to-set-up-a-company), [e-Residency](https://www.e-resident.gov.ee/et/blog/posts/changes-to-e-residency-in-2025-and-beyond/); OÜ registration €265 — [Xolo FAQ](https://www.xolo.io/ee-en/faq/xolo-leap/category/get-started/article/how-much-is-it-to-set-up-a-company); Xolo Leap from about €59 a month with a 6-month minimum — [Freaking Nomads](https://freakingnomads.com/resources/xolo); Paddle payout $100 minimum and SWIFT fee — [Paddle help](https://www.paddle.com/help/manage/get-paid/when-and-how-do-i-get-paid)

### Inferences
- Decision heuristic for this profile (Argentina resident, solo, small subscriptions):
  1. Start with a merchant of record (Polar or Paddle) to avoid entity costs and foreign tax exposure.
  2. Move to an entity only when revenue justifies about $1.5–3k a year of compliance plus Argentine tax advice.
  3. Even then, compare against a US LLC through Stripe Atlas, covered by another researcher. It is often the default for Argentines, and the CFC and residency analysis applies to it too.
- Under every company route, the Argentine-side obligations (worldwide income declaration, CFC attribution, Bienes Personales on the shares, FX repatriation rules) are the main cost and risk drivers, not the foreign formation fee.
- Claims that an Estonian or UK company "pays 0% tax" come from formation sellers (Xolo, formation agents) and ignore the founder's home-country rules. Treat them as marketing.

### Gaps
- No 2025–2026 founder write-up from an Argentine specifically comparing the UK Ltd and the OÜ for Stripe was found within the tool budget.
- The Argentine-side costs (contador fees, Bienes Personales on foreign shares, BCRA and FX rules for receiving USD in 2026) were not researched here and need a separate check.
