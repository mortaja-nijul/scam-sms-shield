<div align="center">

# Scam SMS Shield

**Bangladesh Edition**

Paste an SMS. Find out if it is a scam, and why.

A web app that checks Bangla, English and Banglish (Romanized Bangla) text messages for fake bKash, Nagad, Rocket, bank, prize and OTP scams. It gives a verdict, a risk score from 0 to 100%, the type of scam, the exact words that gave it away, and what to do next, in English and Bangla.

[![Live demo](https://img.shields.io/badge/Live_demo-Open_app-E24B4A?style=for-the-badge&logo=vercel&logoColor=white&labelColor=555555)](https://scam-sms-shield.vercel.app)
[![CI](https://img.shields.io/github/actions/workflow/status/mortaja-nijul/scam-sms-shield/ci.yml?branch=main&style=for-the-badge&label=CI)](https://github.com/mortaja-nijul/scam-sms-shield/actions/workflows/ci.yml)
[![Coverage](https://img.shields.io/badge/Coverage-92%25-3FB950?style=for-the-badge&labelColor=555555)](.coveragerc)
[![Tests](https://img.shields.io/badge/Tests-56_backend_·_11_unit_·_33_browser-3FB950?style=for-the-badge&labelColor=555555)](#tests)
[![License](https://img.shields.io/badge/License-MIT-17191C?style=for-the-badge&labelColor=555555)](LICENSE)

![Python](https://img.shields.io/badge/Python-3.12-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.170-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-1.10-F7931E?style=for-the-badge&logo=scikitlearn&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-browser_tests-2EAD33?style=for-the-badge&logo=playwright&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-hosting-000000?style=for-the-badge&logo=vercel&logoColor=white)

</div>

---

## Why

Almost everyone in Bangladesh who uses mobile money has received an SMS like this:

> অভিনন্দন! আপনার বিকাশ নম্বরটি লাকি ড্র তে ৫০,০০০ টাকা জিতেছে। পুরস্কার পেতে ৫০০ টাকা প্রসেসিং ফি পাঠান…

Most people know it is fake. Many do not, especially older family members, and the tricks keep changing: a code "sent by mistake", a "wrong transfer" to send back, a stipend that needs a small fee, an account that will be "blocked in 30 minutes". Scam SMS Shield explains each trick in plain words, so the next one is easier to spot.

## Try it

Open the [live demo](https://scam-sms-shield.vercel.app), paste a message or press one of the eight sample buttons. Six samples are scams in Bangla, English and Banglish, and two are genuine bKash and Nagad messages, which should come back as **Safe**.

<p align="center">
  <img src="docs/screenshots/demo.gif" alt="Pasting a fake bKash OTP message, getting a High Risk Scam verdict with highlighted words, then checking a real bKash OTP and switching the interface to Bangla" width="860">
</p>

## Screenshots

| Desktop, dark | Desktop, light |
|---|---|
| ![High Risk Scam result for a fake bKash OTP message](docs/screenshots/desktop-result-dark.png) | ![Safe result for a real Nagad message](docs/screenshots/desktop-safe-light.png) |
| **Bangla interface** | **Safety tips in Bangla** |
| ![The scanner in Bangla with a lottery scam result](docs/screenshots/desktop-result-bangla.png) | ![The safety tips page in Bangla](docs/screenshots/desktop-tips-bangla.png) |

<p align="center">
  <img src="docs/screenshots/phone-home-dark.png" alt="The scanner on a phone" width="260">
  <img src="docs/screenshots/phone-result-dark.png" alt="A scam result on a phone" width="260">
  <img src="docs/screenshots/phone-result-bangla.png" alt="A Bangla result on a phone" width="260">
</p>

All pictures are taken from the real app by the browser tests in CI (`frontend/e2e/screenshots.spec.js`).

## Features

| | |
|---|---|
| **Verdict** | `SAFE`, `SUSPICIOUS` or `HIGH RISK SCAM`, with a risk score from 0 to 100%. |
| **Scam type** | Fake Prize / Lottery, OTP / PIN Theft, Fake Cash-In / Wrong Transfer, Urgent Account Block Threat, Malicious Link / Fake App, Fake Govt Aid / Stipend, or Legitimate. |
| **Highlighted words** | The exact phrases that triggered the alert are marked in the message. Tap one to jump to its reason. |
| **Reasons in two languages** | Every reason is explained in English and in Bangla, whatever the interface language. |
| **What to do now** | Advice for that type of scam and the official helplines: bKash 16247, Nagad 16167, Rocket 16216, Bangladesh Bank 16236 and National Emergency 999. |
| **Language badge** | Bangla, English or Banglish is detected while you type. |
| **Bangla interface** | One button switches the whole interface between English and Bangla, including the digits. |
| **Share a warning** | Copy a short warning to paste into a family group, or save the report as a 1080 × 1350 image. |
| **History** | The last 20 checks are kept in your browser only, with a button to clear them. |
| **Safety tips** | A page with the six common tricks, their red flags, an example of each and what to do. |
| **Dark and light** | A security dashboard look in dark mode, with a light mode one click away. |
| **Private** | Messages are checked in memory and never stored or logged on the server. |
| **Safe for a public API** | Bodies over 16 KB are refused, messages are capped at 2,000 characters, and each client can make 30 checks a minute. |
| **Accessible** | Checked with axe in dark and light mode on desktop, tablet and phone sizes, with no serious or critical problems. |

## How it works

Three layers look at every message. The first two always run and need no API key. The third is optional.

```mermaid
flowchart LR
    A[SMS text] --> B[Clean up and detect language]
    B --> C[Layer 1<br/>TF-IDF + Logistic Regression]
    B --> D[Layer 2<br/>Rule and link engine]
    B -. optional .-> E[Layer 3<br/>LLM second opinion]
    C --> F[Combine scores]
    D --> F
    E -.-> F
    F --> G[Verdict, risk score, scam type,<br/>highlighted words, advice]
```

### Layer 1: the ML model

A scikit-learn pipeline: TF-IDF on word 1-2 grams and character 2-5 grams, then multinomial Logistic Regression with balanced class weights. Character n-grams matter here, because the same word is spelled many ways in Banglish (`vul`, `bhul`, `vul kore`) and Bangla has no spaces inside compound words. Before the model sees a message, phone numbers, links and amounts are replaced by placeholder tokens, so it learns the shape of a scam and not the exact numbers in it (`backend/app/engine/preprocess.py`).

### Layer 2: the rule engine

Thirteen rules, each for one trick, with regular expressions in English, Bangla and Banglish (`backend/app/engine/rules.py`). Each rule is either an **ask**, the thing a scam wants from you, or a **hook**, the story told to get it. Almost every scam has an ask. A hook with nothing asked counts for little, so "Congratulations on your result!" or "the office is closed for a government holiday" stays safe.

| Rule | Kind | Looks for |
|---|---|---|
| OTP request | ask | "share / tell / send the code", "কোডটি বলুন", "code ta bolen", but not "never share this code", program code or a wifi password |
| Personal number | ask | "call 017…" in a message that claims to be from a company |
| Money request | ask | "send Tk 2,000", "taka pathan", "টাকা পাঠান" |
| Refund request | ask | "send it back", "ferot din", "ফেরত দিন" |
| Double money | ask | "double your money", "দ্বিগুণ", "1000 dile 3000 paben" |
| Advance fee | ask | processing, customs, joining or security fee, "ফি পাঠান", "fee diye" |
| Identity request | ask | NID or card details asked for |
| Fake app | ask | "download the app", `.apk` |
| Urgency | hook | "blocked within 30 minutes", "এখনই", "bondho hoye jabe" |
| Prize or lottery | hook | "congratulations, you won", "অভিনন্দন", "jitechen" |
| Wrong transfer | hook | "sent by mistake", "ভুল করে", "vul kore" |
| Government aid | hook | allowance, stipend, "উপবৃত্তি", "vata" |
| Easy income | hook | "earn from home", "free 50GB", "shocking video" |

Links are checked separately, without ever opening them: URL shorteners, look-alike domains (`bkash-kyc-update.xyz`, `bkash.com.cashback-offer.online`), raw IP addresses, APK files and cheap domains count as an ask, a plain link to an unknown site as a hook, while official domains such as `bkash.com`, `nagad.com.bd` and `bb.org.bd` count as a safe sign. So do the "never share this code" warning and a real transaction ID.

### Combining the layers

The rule weights are joined with a noisy-OR and then with the model's scam probability (`backend/app/engine/analyzer.py`). A few rules set a minimum score: a request for an OTP or PIN is always at least 80%. When nothing is asked, hooks keep only 40% of their weight and the model alone has to be quite sure before it can raise the score, which keeps normal chat such as "Kal class e asbi?" from being flagged. Safe signs lower the score unless a strong rule has fired.

| Risk score | Verdict |
|---|---|
| 0 to 34 | Safe |
| 35 to 64 | Suspicious |
| 65 to 100 | High Risk Scam |

### Layer 3: optional LLM

Set `LLM_PROVIDER` to `gemini`, `openai` or `anthropic` and add that provider's key in `backend/.env`. The LLM is asked for a risk score and an explanation in both languages, and its score counts for 30% of the result. If the call fails or takes longer than 12 seconds, the result of layers 1 and 2 is used. The provider SDK is only needed for the provider you pick (`backend/requirements-llm.txt`).

## Dataset and results

### Training data

`data/sms_dataset.csv` has 3,120 messages: 1,560 genuine and 260 for each of the six scam types, in English (1,529), Banglish (839) and Bangla (752). They are **synthetic**. `ml/build_dataset.py` writes them from 248 templates based on the wording of real scam and real transaction SMS in Bangladesh, with random amounts, dates and transaction IDs. Banglish rows get random everyday spellings (`apnar`, `apner`, `apnr`) and some rows get a thumb typo, so the model learns words and not one spelling of them. All phone numbers are dummy numbers like `01700000000`, and all links are made up.

### Three ways the engine is measured

| Test | What it is | Messages |
|---|---|---:|
| Cross-validation | 5 folds of the training data, **every message from the same template kept in one fold**, so each fold tests phrasings the model has never seen | 3,120 |
| Development set | Hand-written, apart from the templates: tricky genuine messages (bank OTPs, real Cash In alerts, courier notices, chat that mentions codes or money) and scams in new words. Its mistakes were read and used to improve the engine | 115 |
| Final test set | Hand-written after all that work and **never used to change anything**. This is the honest score | 60 |

### Results

Scam is the positive class. A message counts as flagged when it is Suspicious or High Risk. Values are percentages.

| Engine | Test | Accuracy | Precision | Recall | F1 |
|---|---|---:|---:|---:|---:|
| ML model alone | Cross-validation | 92.76 | 93.65 | 91.73 | 92.68 |
| ML model + rules | Cross-validation | 97.79 | 96.16 | 99.55 | 97.83 |
| ML model + rules, first version | Development set | 82.61 | 75.36 | 94.55 | 83.87 |
| ML model + rules, now | Development set | 100.00 | 100.00 | 100.00 | 100.00 |
| ML model alone | **Final test set** | **98.33** | **100.00** | **96.67** | **98.31** |
| **ML model + rules** | **Final test set** | **98.33** | **96.77** | **100.00** | **98.36** |

Confusion matrices (rows are the truth, columns what the engine said):

| | Cross-validation, ML + rules | | Final test set, ML + rules | |
|---|---:|---:|---:|---:|
| | **said genuine** | **said scam** | **said genuine** | **said scam** |
| **genuine** | 1,498 | 62 | 29 | 1 |
| **scam** | 7 | 1,553 | 0 | 30 |

On the final test set the engine was right for every Bangla and Banglish message and for 28 of 29 English ones, and it named the right scam type for 89% of the scams.

**What it got wrong on the final test set:**

- *False alarm:* "Your Robi number will be barred for outgoing calls if NID is not registered by 31 Jan. Visit any Robi center with your NID." This is a real kind of notice, but the deadline and the NID request look like a scam. It scored 51% (Suspicious).
- *Missed by the model, caught by the rules:* "Bangladesh Bank Notice: Your account is under investigation. Pay Tk 5,000 security fee…" The model gave it 46%. The advance fee and money request rules raised it to 87%.

**What the development set taught.** The first version flagged 17 of 60 genuine messages: courier notices, "your PIN was changed" alerts, "Congratulations bro! A+ peyechis", "share the code for the lab assignment" and a government holiday notice. That led to the ask and hook split, the narrower meaning of "code", and new genuine and scam templates. After those changes the development set scores 100%, but that number is optimistic because the fixes were made while looking at it.

### Scam type (ML model alone, cross-validation)

| Type | Precision | Recall | F1 |
|---|---:|---:|---:|
| Legitimate | 91.9 | 93.8 | 92.8 |
| Malicious Link / Fake App | 71.1 | 95.8 | 81.6 |
| Urgent Account Block Threat | 77.6 | 78.5 | 78.0 |
| Fake Cash-In / Wrong Transfer | 71.4 | 79.6 | 75.3 |
| Fake Prize / Lottery | 73.0 | 66.5 | 69.6 |
| OTP / PIN Theft | 76.4 | 63.5 | 69.3 |
| Fake Govt Aid / Stipend | 80.2 | 53.1 | 63.9 |

With the rules added, the scam type is right for 91.1% of messages. Full numbers are in [`backend/models/metrics.json`](backend/models/metrics.json), [`holdout_metrics.json`](backend/models/holdout_metrics.json) and [`final_test_metrics.json`](backend/models/final_test_metrics.json). Run them yourself:

```bash
python ml/train.py           # cross-validation, then trains the final model
python ml/evaluate.py holdout  # development set
python ml/evaluate.py final    # final test set
```

> **Read these numbers with care.** Every message here, in training and in both test sets, was written by one person. The test sets use new words and new kinds of message, but they come from the same mind as the templates, so they are easier than real SMS from strangers. 60 messages is also a small test: one more mistake would move the score by 1.7 points. Real, consented and anonymized SMS are needed to say how well the engine works in practice.

## Setup

You need Python 3.12 or newer and Node.js 20 or newer.

```bash
git clone https://github.com/mortaja-nijul/scam-sms-shield.git
cd scam-sms-shield
```

### Backend

macOS / Linux:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements-dev.txt
python ml/train.py                   # optional: rebuilds the model and metrics
cd backend && uvicorn app.main:app --reload
```

Windows (PowerShell):

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r backend\requirements-dev.txt
python ml/train.py
cd backend; uvicorn app.main:app --reload
```

The API runs on http://localhost:8000. Interactive docs are at http://localhost:8000/docs (Swagger) and http://localhost:8000/redoc, and the OpenAPI schema is at `/openapi.json`.

### Frontend

```bash
cd frontend
npm install
cp .env.example .env                 # Windows: copy .env.example .env
npm run dev
```

The app runs on http://localhost:5173 and talks to the API at `VITE_API_URL`.

### Optional LLM layer

```bash
cp .env.example backend/.env         # then set LLM_PROVIDER, LLM_MODEL and one API key
pip install -r backend/requirements-llm.txt
```

## API

`POST /analyze`

```json
{ "message": "Bhai vul kore apnar bKash e 4,500 taka chole geche. Plz 01711111111 e ferot den." }
```

Answer (shortened):

```json
{
  "verdict": "HIGH RISK SCAM",
  "risk_score": 96,
  "category": { "id": "wrong_transfer", "en": "Fake Cash-In / Wrong Transfer", "bn": "ভুয়া ক্যাশ-ইন / ভুল ট্রান্সফার" },
  "language": { "id": "banglish", "en": "Banglish", "bn": "বাংলিশ" },
  "reasons": [{ "id": "wrong_transfer_refund", "title": { "en": "...", "bn": "..." }, "evidence": ["vul kore", "ferot den"] }],
  "highlights": [{ "start": 5, "end": 13, "text": "vul kore", "severity": "medium" }],
  "advice": { "en": ["..."], "bn": ["..."] },
  "helplines": [{ "name": "bKash", "number": "16247" }],
  "layers": { "ml": { "scam_probability": 0.995 }, "rules": { "fired": ["wrong_transfer_refund"] }, "llm": { "used": false } }
}
```

`GET /health` reports whether the model is loaded and whether the LLM layer is on.

| Limit | Value | Answer when crossed |
|---|---|---|
| Message length | 1 to 2,000 characters | `422` |
| Request body | 16 KB | `413` |
| Checks per client | 30 a minute (`RATE_LIMIT_PER_MINUTE`) | `429` with `Retry-After` |

The rate limit is kept in memory, so each server process, or each serverless instance on Vercel, counts on its own. That stops one client from flooding a small free deployment. A shared store such as Redis would be the next step for a busy service.

## Tests

```bash
pytest --cov                         # 56 backend tests, fails under 90% coverage (now 92%)
cd frontend && npm test              # 11 unit tests with Vitest
npx playwright install chromium      # once
npm run test:e2e                     # 33 browser tests on desktop, tablet and phone
```

- **Genuine messages stay safe:** real bKash, Nagad and Rocket OTP messages in English and Bangla, a Cash In alert, congratulations, a holiday notice, "sent to the wrong number, ignore it", and everyday chat in all three languages.
- **Scams are caught:** a fake prize with a fee, OTP theft in Bangla and Banglish, a phishing link, a look-alike domain, a wrong transfer, a fake stipend, an APK link, an investment scheme, a job deposit and a customs fee. None of these test messages are in the training data.
- **Explanations line up:** every highlighted span matches the text it points to, and every reason has English and Bangla text.
- **Rules:** "never share your PIN" is not a request, program code and wifi passwords are not secrets, and the brand name Pathao is not the Banglish word for "send".
- **API:** empty and too-long messages are refused, large bodies get `413`, the rate limit answers `429` and counts clients behind a proxy apart, the docs links work, and CORS allows localhost and `*.vercel.app` only.
- **LLM layer:** blends in when it answers, and falls back to layers 1 and 2 when it fails.
- **Frontend:** a check calls the API and shows the verdict, history stays in the browser, a down or busy API shows a clear message, and the Bangla, theme and page switches work.
- **Browser tests** (Playwright, real backend and built frontend): pasting a scam, safe chat, sample chips, history after a reload, the Bangla interface, the theme toggle, the safety tips page, no sideways scrolling, and axe accessibility checks in dark and light mode, each on a 1366 px desktop, an 820 px tablet and a Pixel 7 phone.

CI runs all of this on every pull request, scores both hand-written test sets and refreshes the README screenshots.

## Deploy

**Frontend on Vercel.** Import the repository, set the root directory to `frontend` and add `VITE_API_URL` with the address of the API. `frontend/vercel.json` sends every path to the app, so `/tips` works on reload.

**Backend on Render.** `render.yaml` describes the service. In Render, choose **New > Blueprint**, pick this repository and press **Apply**. The build installs `backend/requirements.txt` and the start command is `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Add your frontend address to `ALLOWED_ORIGINS` if it is not on `vercel.app`. The backend also runs on Vercel as a Python function from the `backend` folder.

## Project structure

```text
.
├── train.py                 # cross-validates, trains and writes backend/models/metrics.json
├── evaluate.py              # scores the hand-written test sets
├── data/
│   ├── build_dataset.py     # writes the synthetic dataset from templates
│   ├── sms_dataset.csv      # training data (synthetic)
│   ├── holdout_sms.csv      # development set (hand-written)
│   └── final_test_sms.csv   # final test set (hand-written, never tuned on)
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI app: /health and /analyze
│   │   ├── limits.py        # body size cap and rate limit
│   │   ├── schemas.py
│   │   ├── config.py        # settings from environment variables
│   │   └── engine/
│   │       ├── preprocess.py
│   │       ├── language.py  # Bangla, English or Banglish
│   │       ├── classifier.py
│   │       ├── rules.py     # rules, link checks and safe signs
│   │       ├── llm.py       # optional Gemini, OpenAI or Anthropic layer
│   │       ├── analyzer.py  # combines the layers
│   │       └── catalog.py   # names, advice and helplines
│   └── models/              # trained model and metrics
├── tests/                   # pytest
└── frontend/
    ├── src/
    │   ├── pages/           # Scanner and Safety tips
    │   ├── components/      # gauge, highlighted message, reasons, report image
    │   ├── lib/             # API client, text in two languages, history
    │   └── test/            # Vitest
    ├── e2e/                 # Playwright browser tests and README screenshots
    └── vercel.json
```

## Limits

This is an educational tool. A Safe result is not a promise that a message is genuine, and a High Risk result is not proof of fraud. Before you send money, share a code or call a number, confirm with the official helpline.

- **Synthetic data.** The model has only seen messages written for this project, so it can miss new kinds of scams and can flag unusual genuine messages, like the Robi NID notice above.
- **Text only.** It cannot see the sender's number or name, and it never opens links, so it judges a link by its address alone.
- **Short messages** give the engine little to work with.
- **The rate limit is per instance**, as explained under API.
- **The LLM layer is off by default.** When it is on, the message is sent to the chosen provider.

## Roadmap

- Collect real, consented and anonymized SMS to test the engine on, and publish those results next to the synthetic ones
- Try a small multilingual transformer (such as BanglaBERT) and compare it with the TF-IDF model
- Check the sender ID as well as the text
- An Android share target, so a message can be checked straight from the messaging app
- A "report a missed scam" button in the app that opens the issue template

## Contributing

New scam examples are the most useful help. See [CONTRIBUTING.md](CONTRIBUTING.md), and please report security problems privately as [SECURITY.md](SECURITY.md) explains.

## License

[MIT](LICENSE) © 2026 Khandokar Mortaja Nijul

This covers the code, the synthetic dataset and the trained model. The fonts and libraries keep their own licences, listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Names such as bKash, Nagad and Rocket belong to their owners. This project is not connected to them.
