# Dataset card

## What it is

`sms_dataset.csv` holds 3,360 **synthetic** SMS messages in Bangla, English and Banglish (Bangla written in Latin letters), made for training and testing Scam SMS Shield. It is not a collection of real messages and has not been checked against real traffic.

| Label | Messages | What it means |
| --- | ---: | --- |
| `scam` | 1,440 | Clear fraud, in six types of 240 each: fake prize, OTP or PIN theft, fake cash in or wrong transfer, account block threat, malicious link or fake app, fake government aid |
| `suspicious` | 360 | A red flag without clear fraud: a call-back request from an unknown number, an unbranded link, a loan or job offer on WhatsApp |
| `promotional` | 360 | Real offers and adverts from shops, banks, telecoms and mobile money services |
| `legitimate` | 1,200 | Real transaction alerts, OTP messages that say "do not share", delivery and bank notices, and personal chat |

Columns: `id`, `text`, `language` (`bangla`, `english`, `banglish`), `label`, `category` (the scam type for scam rows, the label otherwise) and `template_id`.

## How it was made

`ml/build_dataset.py` writes every row from 285 hand-written templates, filling in random amounts, dates, transaction IDs, names of shops, banks and couriers, and one of eight made-up phone numbers such as `01700000000`. The templates follow the wording of scam and service messages common in Bangladesh. Banglish rows get random everyday spellings (`apnar`, `apner`, `apnr`), and some rows get a typo. The seed is fixed, so the file is the same on every run.

No message comes from a real person. There are no real phone numbers, OTPs, account numbers or names of private people.

## Splits

`ml/split.py` writes `processed/train.csv`, `processed/val.csv` and `processed/test.csv`, about 70%, 15% and 15%. **All messages from one template go to the same split**, so the validation and test sets only hold phrasings the model never saw in training. The split is done per scam type and label, so every split has every label and every scam type. `ml/tests/test_dataset.py` fails if a template or a message appears in two splits. Current counts are in `ml/reports/dataset_report.md`.

Two hand-written sets sit apart from all of this:

- `holdout_sms.csv` (115 messages) was used to find and fix weak spots in version 1, so its score is optimistic.
- `final_test_sms.csv` (60 messages) was written after that and is never used to change anything. Both versions of the app are scored on it.

## Limits

- **One author.** The templates and both hand-written sets were written by one person. Real scammers use wording this data does not cover.
- **Templates repeat.** Each template makes between 1 and 44 messages that differ only in the filled-in values, so the data is less varied than its size suggests.
- **Language mix is uneven.** English has the most rows and Bangla the fewest, and the split can leave one language thin in a split.
- **A label audit.** The first model run showed that "unusual login, review it at this link" messages had been labelled suspicious. They are phishing, so they were moved to scam, and suspicious messages now link only to unbranded sites. The split was made again after that fix.
- **The labels are judgement calls.** "Suspicious" and "promotional" in particular are the author's reading of what a careful person would do with the message.
- **No sender information.** Real SMS carry a sender ID, which this data leaves out.

Real, consented and anonymized messages are needed to know how well a model trained on this data works in practice.
