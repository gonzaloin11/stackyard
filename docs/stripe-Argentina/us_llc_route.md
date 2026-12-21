# US LLC route to a working Stripe account for an Argentina-based solo developer (as of December 2026)

Research date: 2026-12-18. Pages fetched on that date unless marked otherwise. Provider claims from companies that sell formation or banking are flagged **[vendor claim]**.

## 1. Does Stripe support Argentina-based businesses, and what does a US Stripe account require of a non-resident-owned US entity?

### Takeaway
Stripe does not support Argentina as a business country: stripe.com/global lists only Brazil and Mexico in Latin America. The supported workaround is a US-registered entity. Stripe accepts a US entity that "operate[s] in another country", but it asks for the address where most business activity happens. It also asks for a local non-US tax ID plus proof of non-US-taxpayer status when the representative has no SSN or ITIN.

### Cited Findings
- stripe.com/global lists 53 countries/regions. The only Latin American ones are **Brazil and Mexico**. Argentina, Chile, Colombia and Peru are not listed. India and Indonesia are "Preview". The page says "with more to come" and has no "coming soon" label. — [Stripe global availability](https://stripe.com/global)
- US Stripe account requirements: "Registered businesses must be registered in the US, even if you operate in another country." — [Stripe Support: Requirements for having a US Stripe account](https://support.stripe.com/questions/requirements-for-having-a-us-stripe-account)
- The same page says the business "must provide the address of the physical location where the majority of your business activity is carried out". PO boxes are not accepted. — [Stripe Support: Requirements for having a US Stripe account](https://support.stripe.com/questions/requirements-for-having-a-us-stripe-account)
- "Unregistered businesses must have a business owner or representative physically located in the US." This applies to unregistered businesses (sole props), not to a registered LLC. — [Stripe Support: Requirements for having a US Stripe account](https://support.stripe.com/questions/requirements-for-having-a-us-stripe-account)
- Stripe verifies "EIN, SSN (or ITIN), and business address" plus legal entity name and type. The page does not mention a US bank account or a US phone requirement. — [Stripe Support: Requirements for having a US Stripe account](https://support.stripe.com/questions/requirements-for-having-a-us-stripe-account)
- Without an SSN or ITIN, Stripe expects the representative to "provide your local non-US tax ID and respective documentation to confirm you aren't a US taxpayer". For an Argentine, that local tax ID would be the CUIT/CUIL. — [Stripe Support: Business Rep/Owner Tax ID requirements for US Companies](https://support.stripe.com/questions/business-rep-owner-tax-id-requirements-for-us-companies)
- Stripe's Connect verification table collects a national ID or verification document from non-US-resident representatives at onboarding. For non-US-resident owners it is collected once volume passes $500K. (Seen through a search snippet of Stripe's Connect docs, not a full fetch.) — [Stripe Docs: Connect integration update](https://docs.stripe.com/connect/connect-integration-update)
- Stripe's sanctions page bars dealings with Cuba, Iran, North Korea, Syria, Crimea, Donetsk and Luhansk. The snippet came from a non-official comparison site, and Stripe points to its restricted-business list for current rules. Argentina is not a sanctioned jurisdiction. — [Stripe Support: Understanding sanctions](https://support.stripe.com/questions/understanding-sanctions); [Stripe restricted businesses](https://stripe.com/us/restricted-businesses/)

### Inferences
- Stripe's text permits a US LLC whose owner operates from Argentina ("even if you operate in another country"). Separately, Stripe asks for the address where most activity is carried out, which for a solo developer in Argentina is Argentina. Many formation vendors steer founders to enter a US mailing or virtual address instead. That conflicts with the literal wording above and is a real account-review risk (possible later re-verification or payout holds). The report should flag this tension, not resolve it.
- A US phone number is not an official Stripe requirement on the pages checked. It mainly speeds the EIN (see Atlas below) and helps with banks.
- No SSN or ITIN is needed for the Stripe account: Stripe states a CUIT plus proof of non-US-taxpayer status is the expected path.

### Gaps
- I did not fetch Stripe's Services Agreement for clauses on owners or operations outside the US. The support page quoted above is the only explicit statement found.
- No official Stripe page confirms the exact Dashboard fields for a non-US representative (for example, whether the representative's home address may be in Argentina). The Dashboard is authoritative per account.

## 2. Stripe Atlas: price, entity type, EIN without SSN/ITIN, bank partners, eligibility for Argentine founders

### Takeaway
Atlas costs $500 one-time. That covers the Delaware filing fee, the EIN application and the first year of registered agent service. After that the agent costs $100/yr, plus Delaware's flat $300/yr LLC tax. Founders from any country may use Atlas, and Argentina is not excluded. Without a US SSN, US address and US phone, Stripe says the EIN "can take several weeks". Atlas's USD Treasury bank account needs a US physical address, so an Argentina-based founder would only qualify for the stablecoin account, or should use an outside bank such as Mercury.

### Cited Findings
- "Atlas costs $500, including Delaware filing fees and your first year of registered agent service." Also included: next-day incorporation, the IRS tax ID (EIN) filing, Cooley-designed documents, founder equity and an 83(b) filing (C-corp). — [Stripe Atlas](https://stripe.com/atlas)
- Registered agent costs **$100/yr** after year one. — [Stripe Atlas](https://stripe.com/atlas)
- Entity choice: a C corporation is "commonly used by startups planning to raise venture capital". An LLC "can be a better fit for a more flexible ownership and tax structure". Delaware is the only formation state. — [Stripe Atlas](https://stripe.com/atlas)
- EIN timing: with a US SSN, US company address and US phone number, the EIN typically arrives in 1–2 business days. Without all three it "can take several weeks". Founders "can still bank, accept payments, and fundraise on Stripe before the EIN arrives." **[vendor claim; Stripe sells Atlas]** — [Stripe Atlas](https://stripe.com/atlas)
- Eligibility: Atlas lists no country restriction. "Founders from anywhere in the world can form a Delaware company", and no US citizenship, residency, address or SSN is needed to incorporate. — [Stripe Atlas](https://stripe.com/atlas)
- Bank: Atlas's banking is provided by **Fifth Third Bank, N.A.**, with prepaid cards from Cross River Bank and Lead Bank. The Treasury account is not opened automatically and has no minimums or monthly fees. Atlas also offers $500 for opening Treasury within 7 days, plus $2.5K in Stripe credits. — [Stripe Atlas](https://stripe.com/atlas)
- Atlas Treasury availability: a **USD** account requires the account representative to have a physical US address. "Your representative's address must reflect their actual physical location", and a registered-agent or virtual address does not count. Representatives outside the US may get a **stablecoin (USDC/OUSD) account** unless their country is restricted. The restricted examples given are China, Japan, Kenya, Pakistan, Qatar, Nepal, Morocco, Russia, Ukraine, Venezuela and Yemen. Argentina was not among the examples, but the full list was not seen. — [Stripe Support: Treasury account availability for Stripe Atlas businesses](https://support.stripe.com/questions/treasury-account-availability-for-stripe-atlas-businesses)
- Delaware LLC annual tax: flat **$300** due **June 1**, with a $200 penalty plus 1.5%/month if late. No annual report is required. — [Stripe Docs: Atlas business taxes](https://docs.stripe.com/atlas/business-taxes)
- Atlas lists the 2026 LLC dates as March 15 (partnership return), April 15 and June 1 (Delaware tax). It suggests partner accountants and does not file taxes itself. — [Stripe Docs: Atlas business taxes](https://docs.stripe.com/atlas/business-taxes)

### Inferences
- For an Argentina-resident solo owner, Atlas mainly saves Stripe onboarding friction. Its own USD bank account is effectively closed to that founder, so a separate US bank (Mercury, or similar) is still needed for USD payouts, unless a stablecoin Treasury account fits.
- Pick an LLC over a C-corp: a solo SaaS with no VC plans avoids C-corp double taxation, and a single-member LLC is a disregarded entity. The caveat is the Form 5472 duty in section 4.

### Gaps
- I did not find the full Atlas Treasury restricted-country list, so I can't confirm Argentina is outside it.
- Atlas's older pages listed Mercury as a partner bank. The current page names only Fifth Third. Whether Atlas still steers founders to Mercury was not confirmed.
- I found no first-hand 2025–2026 report of an Argentine founder going through Atlas.

## 3. Alternatives: doola, Firstbase, and state choice (Delaware vs Wyoming vs New Mexico)

### Takeaway
doola ($297/yr + state fee) and Firstbase ($99 + state fee, with a $299/yr agent) both form Wyoming or other non-Delaware LLCs. Both upsell tax filing at $899–$1,999/yr. On state recurring cost, New Mexico is cheapest (about $50 to form, no annual report), then Wyoming (about $100 + $60/yr), then Delaware ($110 to form + $300/yr tax). Atlas forms Delaware only.

### Cited Findings
- **doola** **[vendor claim]**:
  - Starter: **$297/yr + state fees**, with the EIN, filing in 1–2 business days, help applying to Mercury for a bank account, a US mailing address and the registered agent.
  - Tax and Compliance: **$1,999/yr + state fees**, adding business tax filings, a 1:1 tax consultation and DIY bookkeeping.
  - Business-in-a-Box: **$2,999/yr** or $329/mo + state fees, adding a dedicated bookkeeper.
  - All plans are billed annually. The pricing page does not name Form 5472/1120 explicitly.
  - Source: [doola pricing](https://www.doola.com/pricing/)
- **Firstbase** **[vendor claim]**:
  - Start: **$99** one-time (struck-through $399). The formation fee is waived, the state fee is extra, and the state is Delaware or Wyoming.
  - Registered agent: **$299/yr per state**, including annual report and franchise tax filings.
  - Mailroom: $315/yr Basic or $350/yr Premium. The page says "A US address is required for incorporation."
  - Tax filing for a **non-US-owned single-member LLC: $899/yr** (Form 5472 + pro forma 1120).
  - Firstbase One bundle: $199/mo, billed $2,388/yr.
  - Source: [Firstbase pricing](https://www.firstbase.io/pricing)
- **State fees** (third-party aggregators; state SOS pages not fetched directly):
  - New Mexico: about $50 filing, with no annual report or franchise tax.
  - Wyoming: about $100 filing + $60 annual report. Some sources say $50, and the official WY fee PDF found did not clearly settle the LLC figure.
  - Delaware: $110 filing (one source says $90) + $300/yr LLC tax.
  - Sources: [LLC University: LLC annual fees by state](https://www.llcuniversity.com/llc-annual-fees-by-state/); [llcattorney.com: New Mexico vs Wyoming & Delaware](https://www.llcattorney.com/states/nm/new-mexico-llc-vs-delaware-wyoming); [Wyoming SOS business fees PDF](https://sos.wyo.gov:443/Business/docs/BusinessFees.pdf). Delaware's $300 LLC tax is confirmed by [Stripe Docs: Atlas business taxes](https://docs.stripe.com/atlas/business-taxes).

### Inferences
- Lowest all-in recurring cost: a New Mexico or Wyoming LLC through a cheap provider, then a separate registered agent (roughly $25–$300/yr depending on the provider; not sourced here) and a DIY or cheap 5472 filing.
- Atlas is pricier on recurring state costs because of Delaware's $300/yr. Its edge is Stripe-native onboarding, not cost.
- Vendor "US address included" offers (doola, Firstbase mailroom) give a US mailing address. Per section 1, Stripe and banks ask for the real operating address, so a mailing address is not a substitute where the form asks for the physical location of operations.

### Gaps
- Not covered: LATAM-specific providers (for example, Firmaway, Globalfy, Tailor Brands-type Spanish-language services) and Clerky. Searches returned only vendor pages and Trustpilot listings, no reliable pricing.
- State fees were not verified on the Delaware, Wyoming or New Mexico SOS pages themselves. Treat them as approximate.
- Registered-agent prices for standalone NM/WY agents were not sourced.

## 4. EIN without SSN/ITIN, and ITIN need

### Takeaway
Foreign owners without an SSN or ITIN cannot use the online EIN application. They must call the IRS international line (267-941-1099) or fax or mail Form SS-4. The IRS publishes no turnaround for international applicants. Stripe says "several weeks" without US identifiers. An ITIN is not required for the EIN, for Form 5472, or for the Stripe account.

### Cited Findings
- International applicants:
  - Phone: **267-941-1099**, Mon–Fri, 6 a.m.–11 p.m. ET.
  - Fax: SS-4 to **304-707-9471** for applicants outside the US.
  - Mail: "Internal Revenue Service, Attn: EIN International Operation, Cincinnati, OH 45999."
  - The online application is only for businesses whose principal place of business is in the US.
  - Limit: one EIN per day per responsible party.
  - No timeline is given for international applicants. For US applicants, fax takes about 4 business days and mail about 4 weeks.
  - Source: [IRS: Employer ID Numbers](https://www.irs.gov/businesses/small-businesses-self-employed/employer-id-numbers)
- The IRS page says the application "generally must include the responsible party's SSN, ITIN, or EIN" but doesn't say how to proceed without one. In practice, providers file SS-4 with "Foreign" in the SSN/ITIN line. That last point is common practice, not sourced from IRS text here. — [IRS: Employer ID Numbers](https://www.irs.gov/businesses/small-businesses-self-employed/employer-id-numbers)
- Stripe Atlas: without a US SSN, address and phone, the EIN "can take several weeks". — [Stripe Atlas](https://stripe.com/atlas)
- Form 5472 duty:
  - A foreign-owned single-member LLC (disregarded entity) must file a **pro forma Form 1120 with Form 5472** each year, by the 1120 due date. It cannot be e-filed.
  - Penalty: **$25,000** per failure, plus another $25,000 if the failure continues 90+ days after IRS notice.
  - The foreign owner's US ID is needed only "if any". With no SSN/ITIN, a reference ID number is used instead.
  - Source: [IRS: Instructions for Form 5472](https://www.irs.gov/instructions/i5472)

### Inferences
- An ITIN is not needed anywhere in the zero-to-payout path. It matters only if the owner later needs to file a personal US return (for example, if the LLC has US-effectively-connected income, which is not typical for a remote SaaS developer). That last point is my inference, not sourced.
- Realistic EIN timing for an Argentine owner via fax is "several weeks". Any exact figure (often quoted as 4–8 weeks in forums) is unverified here.

### Gaps
- No official IRS processing time for international EIN applications was found.
- No sourced data on fax-vs-phone success rates for foreign applicants in 2026.

## 5. US business banks open to Argentine non-residents (Mercury, Relay, Wise Business)

### Takeaway
Mercury accepts Argentina-resident owners. Argentina is not on its 50-country prohibited list per a third-party mirror dated 2026-12-06, because Mercury's official page returned 403 to the fetch. Mercury accepts a foreign operating address and a passport. Wise Business and Relay eligibility for Argentine residents could not be confirmed from official pages.

### Cited Findings
- Mercury:
  - The prohibited list (residence of any 25%+ owner, not citizenship) has 50 countries/regions, including Venezuela, Nicaragua, Cuba, Haiti, Ukraine, Russia, Nigeria, Pakistan and Vietnam. **Argentina is not on it.**
  - Required documents: state formation document, EIN letter (CP575, 147C or the returned SS-4), and a passport for non-US owners.
  - The operating address "can be your home or an address outside the US". Registered-agent, virtual, mail-center and PO box addresses are refused.
  - Page last updated 2026-12-06. This is a third-party aggregator; official Mercury pages ([Prohibited countries](https://support.mercury.com/hc/en-us/articles/35628854440468-Prohibited-countries), [Eligibility](https://support.mercury.com/hc/en-us/articles/28770467511060)) returned HTTP 403 to the fetch tool.
  - Source: [CostGoat: Mercury eligibility](https://costgoat.com/pricing/mercury/eligibility)
- Mercury expanded its prohibited list in 2024 and closed accounts tied to Ukraine, Nigeria and others with short notice. The list changes. — [TechCrunch, 2024-07-23](https://techcrunch.com/2024/07/23/mercury-bank-fintech-sanctions-ukraine-nigeria)
- Mercury is a fintech, not a bank. Banking is provided by Choice Financial Group and Column N.A. (seen in a search snippet). — [iProfesional](https://www.iprofesional.com/impuestos/464197-sociedad-llc-eeuu-puede-costar-1000-dolares-mes-a-argentinos)
- doola's Starter plan includes help applying to a Mercury bank account. **[vendor claim]** — [doola pricing](https://www.doola.com/pricing/)
- Wise: Wise's own blog says non-US owners can open a US Wise Business account with a registered US business and US operating address. Third-party guides say eligibility depends on the owner's country of residence. No official Wise statement on Argentina was found. — [Wise blog: LLC for non-US residents](https://wise.com/us/blog/llc-for-non-us-residents); [Wise blog: business bank account without SSN](https://www.wise.com/us/blog/open-a-business-bank-account-without-ssn)
- Stripe's guide says many fintech banks use online passport verification and accept non-resident owners without SSN/ITIN. **[vendor-adjacent; generic]** — [Stripe: Can non-US founders open a US business bank account?](https://stripe.com/resources/more/can-non-us-founders-open-a-us-business-bank-account)

### Inferences
- Mercury is the most-cited working option for Argentina-resident owners. Its home-address-abroad acceptance matters: it lets the founder give the true address without conflicting with Stripe's "actual location" wording.
- Keep a backup (Wise Business, or Payoneer as a receiving account) because of Mercury's history of sudden country removals.

### Gaps
- I did not reach Mercury's official prohibited-country page (403). Verify Argentina by hand before applying.
- Relay (relayfi.com) eligibility for non-resident owners was not checked; no data.
- Wise Business: no official confirmation for Argentina-resident owners of a US LLC.

## 6. Order of steps from LLC filing to first Stripe payout, and total first-year cost

### Takeaway
Sequence: form the LLC, apply for the EIN (weeks without SSN), open Mercury (needs the EIN letter), then activate Stripe with the EIN, the US bank account and the CUIT, and take payouts to Mercury. Then file Form 5472 by the next April 15 and, in Delaware, pay the $300 tax by June 1. A Wyoming or New Mexico setup can be cheaper on recurring fees. Year-one cash outlay runs from roughly $350 DIY to about $1,400 with paid 5472 filing. All figures are estimates from the prices cited above, before Argentine tax costs.

### Cited Findings (inputs to the sequence and cost)
- Atlas: incorporation next day, and Stripe "accept payments … before the EIN arrives". **[vendor claim]** — [Stripe Atlas](https://stripe.com/atlas)
- Mercury needs the EIN letter (CP575/147C/SS-4) to open, so the bank comes after the EIN. — [CostGoat: Mercury eligibility](https://costgoat.com/pricing/mercury/eligibility)
- Stripe US account needs the EIN plus SSN/ITIN, or the local tax ID for non-US representatives. — [Stripe Support: Requirements for having a US Stripe account](https://support.stripe.com/questions/requirements-for-having-a-us-stripe-account); [Stripe Support: Business Rep/Owner Tax ID requirements](https://support.stripe.com/questions/business-rep-owner-tax-id-requirements-for-us-companies)
- Annual duties: Form 5472 + pro forma 1120, $25,000 penalty — [IRS i5472](https://www.irs.gov/instructions/i5472). Delaware LLC tax $300 by June 1 — [Stripe Docs: Atlas business taxes](https://docs.stripe.com/atlas/business-taxes).
- Argentine tax side: iProfesional reports that a US LLC can cost an Argentine about **US$1,000/yr** and can lead to **double taxation**. It says Argentina treats the income as Argentine-source, there is no US–Argentina tax treaty, and AFIP/ARCA does not allow a credit for the tax paid. The article is undated in the snippet, so treat it as possibly older; it is press, not a primary source. — [iProfesional](https://www.iprofesional.com/impuestos/464197-sociedad-llc-eeuu-puede-costar-1000-dolares-mes-a-argentinos)

### Step order (synthesized from the sources above)
1. Pick a provider and state. Atlas means Delaware. doola/Firstbase offer Wyoming or New Mexico.
2. File the LLC. Atlas takes 1 day; doola quotes 1–2 business days **[vendor]**.
3. Apply for the EIN without an SSN: the provider files SS-4, or the owner faxes 304-707-9471 / calls 267-941-1099. Expect several weeks.
4. Create the Stripe account and add the representative's passport/ID and CUIT plus non-US-taxpayer documentation. Atlas lets the account be set up before the EIN.
5. When the EIN letter arrives, open Mercury with the formation doc, EIN letter, passport and real home address in Argentina.
6. Link Mercury as Stripe's payout account and complete verification. The first payout follows Stripe's standard new-account payout schedule (not researched here).
7. Recurring duties: Form 5472 + pro forma 1120 every year by April 15 (extendable). Delaware tax $300 by June 1, or the Wyoming annual report. Renew the registered agent. Separately, report to Argentina.

### Year-one cost estimates (inference, USD)
- **Atlas (Delaware LLC):** $500 setup. The $300 DE tax is due June 1 of the following calendar year. Add 5472 filing: DIY $0, or about $899 with Firstbase as a reference price. Total about **$500–$1,400** in year one, then about $400/yr + filing in later years.
- **doola Starter (WY/NM):** $297/yr + state fee ($50 NM / ~$100 WY) + 5472 filing (DIY, or the $1,999 doola tax plan). Total about **$350–$450** with DIY filing.
- **Firstbase (WY/DE):** $99 + state fee + $299 agent + optional $315 mailroom + $899 tax. Total about **$500–$1,600**.
- Mercury and Stripe have no account-opening fees on the pages checked. Stripe's processing fees are not covered here.

### Gaps
- No verified real-world 2025–2026 timeline from an Argentine founder from zero to first payout. Searches for Reddit r/devsarg and r/argentina threads returned no usable threads.
- Stripe first-payout timing for new US accounts was not researched.
- Argentine tax treatment (ARCA reporting, income source rules) is out of this file's scope beyond the iProfesional flag.
