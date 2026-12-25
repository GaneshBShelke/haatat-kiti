# हातात किती? (Haatat Kiti)

**How much will I actually take home?**

शेतमाल विकण्याआधी जाणून घ्या: सगळा खर्च वजा जाता तुमच्या हातात किती पैसे येतील.

A free, mobile-first Marathi web page that helps onion farmers in Maharashtra compare mandis by **money in hand**, not just by market price.

> **Status:** First working version. Not yet tested with farmers.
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

**कुठे विकू? (Where should I sell?)** Compares up to 3 mandis and shows:

- money in hand at the usual price and at a low price
- the lowest price that still covers the trip
- the price a farther mandi must pay to be worth the journey
- profit or loss, if the farmer adds a lump-sum growing cost

**पट्टी तपासा (Check my receipt)** Takes the figures from a sale receipt (*patti*) and shows:

- whether the sale value and final payment add up
- which deductions to ask about, such as commission or a cut for quality

It works on small phones, accepts Marathi or English digits, takes voice input where the browser supports it, and opens without a signal after the first visit.

### Why farmers enter the price themselves

Onion prices can change sharply within weeks, and the same mandi can pay very different rates on one day. An old price would give a confident wrong answer, so the page asks for today's price and a low price.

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

Run the calculation tests with `node --test tests/calc.test.js`.

## Why not another farmer chatbot?

Government services such as [Bharat-VISTAAR](https://pib.gov.in/PressReleasePage.aspx?PRID=2229256) and MahaVISTAAR already offer crop advice, weather and mandi prices, including by voice. This project focuses on one decision: what is left after costs?

## Assumptions and risks

| Assumption | What could go wrong | How it will be tested or reduced |
|---|---|---|
| Farmers can choose between mandis | Many may have only one practical buyer | Ask farmers where they sold last time, and why |
| Knowing the net amount changes the decision | Price information alone may not raise income | Check whether anyone changes where or when they sell |
| Farmers can find out today's price before leaving | They may only learn it at the auction | Ask how they got the price, and whether the low-price answer helped |
| Farmers can be reached through WhatsApp | A platform we don't own can change its rules | Keep the tool as an open web page that works from any link |

## Privacy

The page does not ask for names, phone numbers or logins, and does not send typed figures anywhere. They stay in the browser tab. Voice input is optional and uses the browser's own speech service (for example, Google's), which may process the audio online.

## Important

Results are estimates. Prices and charges change daily, so please confirm them with the mandi before travelling.

## Tech

HTML, CSS and JavaScript, hosted free on GitHub Pages.

## Feedback

Found a wrong price, a wrong charge or unclear Marathi? Please [open an issue](https://github.com/GaneshBShelke/haatat-kiti/issues).

## Author

**Ganesh Shelke**, Product Manager · [LinkedIn](https://www.linkedin.com/in/ganeshbshelke)

Built with help from Claude.
