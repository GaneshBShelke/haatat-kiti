# haatat-kiti
हातात किती? (How much in hand?): a free, mobile-first Marathi web page that helps Maharashtra's onion farmers compare mandis by the money they take home after transport and other costs.
# हातात किती? (Haatat Kiti)

**How much will I actually take home?**

शेतमाल विकण्याआधी जाणून घ्या: सगळा खर्च वजा जाता तुमच्या हातात किती पैसे येतील.

A free, mobile-first Marathi web page that helps onion farmers in Maharashtra compare mandis by **money in hand**, not just by market price.

> **Status:** In development. Not yet tested with farmers.
>
> **Live page (after first release):** https://ganeshbshelke.github.io/haatat-kiti/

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

## Planned for version 1

- [ ] Simple Marathi form with one question per screen
- [ ] Mandi comparison by money in hand
- [ ] Warning when a trip is likely to lose money
- [ ] Sale receipt (*patti*) check for arithmetic errors and unclear deductions
- [ ] Voice input on phones whose browser supports it
- [ ] Date and source shown with every price

## How the calculation works

```text
Money in hand = (quantity × price per quintal)
                − transport
                − loading and unloading
                − weighing
                − other deductions
```

The page uses plain formulas, not AI, so every result can be checked by hand.

## Why not another farmer chatbot?

Government services such as [Bharat-VISTAAR](https://pib.gov.in/PressReleasePage.aspx?PRID=2229256) and MahaVISTAAR already offer crop advice, weather and mandi prices, including by voice. This project focuses on one decision: what is left after costs?

## Assumptions and risks

| Assumption | What could go wrong | How it will be tested or reduced |
|---|---|---|
| Farmers can choose between mandis | Many may have only one practical buyer | Ask farmers where they sold last time, and why |
| Knowing the net amount changes the decision | Price information alone may not raise income | Check whether anyone changes where or when they sell |
| Prices are recent enough to be useful | Reported prices can be late or missing | Show the date and source, and let farmers enter their own price |
| Farmers can be reached through WhatsApp | A platform we don't own can change its rules | Keep the tool as an open web page that works from any link |

## Privacy

The page does not ask for names, phone numbers or logins.

## Important

Results are estimates. Prices and charges change daily, so please confirm them with the mandi before travelling.

## Tech

HTML, CSS and JavaScript, hosted free on GitHub Pages.

## Feedback

Found a wrong price, a wrong charge or unclear Marathi? Please [open an issue](https://github.com/GaneshBShelke/haatat-kiti/issues).

## Author

**Ganesh Shelke**, Product Manager · [LinkedIn](https://www.linkedin.com/in/ganeshbshelke)

Built with help from Claude.
