# हातात किती? (Haatat Kiti)

**How much will I actually take home?**

शेतमाल विकण्याआधी जाणून घ्या: सगळा खर्च वजा जाता तुमच्या हातात किती पैसे येतील.

A free, mobile-first Marathi web page that helps onion farmers in Maharashtra compare mandis by **money in hand**, not just by market price.

> **Status:** Version 2, with daily mandi rates. Not yet tested with farmers. See [what changed](CHANGELOG.md).
>
> **Try it:** https://ganeshbshelke.github.io/haatat-kiti/

## The problem

The mandi price is not what a farmer keeps. Transport, loading, weighing and other charges come out of it. In May 2026, a Maharashtra farmer who took 1,262 kg of onions to market reportedly [ended up owing the trader Re 1](https://agronom.info/en/news/maharashtra-onion-growers-sink-into-losses-as-market-prices-fall-below-costs-526804.html).

A higher price can still mean less money. This example uses made-up numbers for 20 quintals:

| | Mandi A (near) | Mandi B (far) |
|---|---:|---:|
| Price per quintal | ₹1,200 | ₹1,350 |
| Sale value | ₹24,000 | ₹27,000 |
| Transport | − ₹3,000 | − ₹7,000 |
| Other charges | − ₹1,000 | − ₹1,200 |
| **Money in hand** | **₹20,000** | **₹18,800** |

Mandi B has the better price, but Mandi A leaves the farmer with ₹1,200 more.

## Who it is for

Small onion farmers in Maharashtra who are deciding where to sell, or whether to sell this week.

## What it does

**ताजे बाजारभाव (Latest mandi rates)** Shows official onion rates for mandis within about 350 km of Pune:

- usual, lowest and highest price, with the date it was reported
- approximate distance, and what is left after transport once the farmer enters quantity and rate per km
- pick up to 3 mandis and get the full money-in-hand comparison, with prices already filled in

**कुठे विकू? (Where should I sell?)** Compares up to 3 mandis and shows:

- money in hand at the usual price and at a low price
- the lowest price that still covers the trip
- the price a farther mandi must pay to be worth the journey
- profit or loss, if the farmer adds a lump-sum growing cost

**पट्टी तपासा (Check my receipt)** Takes the figures from a sale receipt (*patti*) and shows:

- whether the sale value and final payment add up
- which deductions to ask about, such as commission or a cut for quality

It works on small phones, accepts Marathi or English digits, takes voice input where the browser supports it, and opens without a signal after the first visit.

### Where the rates come from

```text
Mandis report to Agmarknet (Government of India)
  -> data.gov.in, the government's open data site
  -> vivekg7/mandi, an open-source project that copies it from inside India 4 times a day
  -> a scheduled job in this repository, which checks it and saves data/onion.json
  -> this page
```

The middle step exists because developers report that data.gov.in refuses connections from servers outside India, where GitHub runs its jobs. On 25 December 2026, sample rows for Pune, Moshi, Pimpri, Manmad, Vita, Wai and Solapur matched two other sites that show Agmarknet figures.

These are daily reports, not a live auction feed. The page therefore:

- shows the date on every rate, and lists rates more than 3 days old last
- drops impossible rows, such as a usual price above the highest price
- marks prices far from the other mandis (above 1.8 times or below half the middle price) and never puts them on top
- lets the farmer change any price after a phone call

Known gaps: the data does not say how much onion each mandi received, so a small mandi may not take a full load. Distances are straight-line distances times 1.2, rounded to 10 km.

### Where the receipt questions come from

The page points to two sections of the [Maharashtra Agricultural Produce Marketing Act, 1963](https://www.indiacode.nic.in/bitstream/123456789/15835/1/apmc_2026_updated.pdf), read on 25 December 2026: section 31(2), which says commission (*adat*) is charged to the buyer, and section 39, on deductions for quality or weight. It suggests questions to ask. It is not legal advice.

## How the calculation works

```text
Money in hand = (quantity × price per quintal)
                − transport
                − loading and unloading
                − weighing
                − other deductions
```

The page uses plain formulas, not AI, so every result can be checked by hand.

Growing cost is optional. When a farmer sells only part of the crop, only that part's share is counted:

```text
Growing cost for this load = total growing cost × (quantity sold now ÷ total saleable crop)
Profit or loss             = money in hand − growing cost for this load
```

Growing cost is the same whichever mandi is chosen, so it never changes which mandi comes out best.

Run the tests with `node --test tests/calc.test.js tests/rates.test.mjs`.

## Why not another farmer chatbot?

Government services such as [Bharat-VISTAAR](https://pib.gov.in/PressReleasePage.aspx?PRID=2229256) and MahaVISTAAR already offer crop advice, weather and mandi prices, including by voice. This project focuses on one decision: where will the farmer keep the most money after costs?

## Assumptions and risks

| Assumption | What could go wrong | How it will be tested or reduced |
|---|---|---|
| Farmers can choose between mandis | Many may have only one practical buyer | Ask farmers where they sold last time, and why |
| Knowing the net amount changes the decision | Price information alone may not raise income | Check whether anyone changes where or when they sell |
| Yesterday's official rate is a useful guide to today | Prices can move a lot in a day, and quality changes the price | Compare the shown rate with what farmers were actually paid |
| The rate feed keeps working | It depends on a volunteer project and government data we don't control, and either can stop | Keep the last dated rates, warn when they are old, and let farmers enter their own price. Next step: run our own job inside India |
| Farmers can be reached through WhatsApp | A platform we don't own can change its rules | Keep the tool as an open web page that works from any link |

## Privacy

The page does not ask for names, phone numbers or logins, and does not send typed figures anywhere. They stay in the browser tab. Voice input is optional and uses the browser's own speech service (for example, Google's), which may process the audio online.

## Important

Results are estimates. Rates contain data from Agmarknet, published on data.gov.in under the Government Open Data License - India. Prices and charges change daily, so please confirm them with the mandi before travelling.

## Tech

HTML, CSS and JavaScript, hosted free on GitHub Pages. A GitHub Actions job updates the rates.

## Feedback

Found a wrong price, a wrong charge or unclear Marathi? Please [open an issue](https://github.com/GaneshBShelke/haatat-kiti/issues).

## Author

**Ganesh Shelke**, Product Manager · [LinkedIn](https://www.linkedin.com/in/ganeshbshelke)

Built with help from Claude.
