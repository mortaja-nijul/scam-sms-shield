<div align="center">

# Scam SMS Shield

**Bangladesh Edition**

Paste an SMS. Find out if it is a scam, and why.

A web app that checks Bangla, English and Banglish (Romanized Bangla) text messages for fake bKash, Nagad, Rocket, bank, prize and OTP scams. It gives a verdict, a risk score from 0 to 100%, the type of scam, the exact words that gave it away, and what to do next, in English and Bangla.

[![Live demo](https://img.shields.io/badge/Live_demo-Open_app-E24B4A?style=for-the-badge&logo=vercel&logoColor=white&labelColor=555555)](https://scam-sms-shield.vercel.app)
[![CI](https://img.shields.io/github/actions/workflow/status/mortaja-nijul/scam-sms-shield/ci.yml?branch=main&style=for-the-badge&label=CI)](https://github.com/mortaja-nijul/scam-sms-shield/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/License-MIT-17191C?style=for-the-badge&labelColor=555555)](LICENSE)

![Python](https://img.shields.io/badge/Python-3.12-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.170-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-1.10-F7931E?style=for-the-badge&logo=scikitlearn&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-hosting-000000?style=for-the-badge&logo=vercel&logoColor=white)

</div>

---

## Why

Almost everyone in Bangladesh who uses mobile money has received an SMS like this:

> অভিনন্দন! আপনার বিকাশ নম্বরটি লাকি ড্র তে ৫০,০০০ টাকা জিতেছে। পুরস্কার পেতে ৫০০ টাকা প্রসেসিং ফি পাঠান…

Most people know it is fake. Many do not, especially older family members, and the tricks keep changing: a code "sent by mistake", a "wrong transfer" to send back, a stipend that needs a small fee, an account that will be "blocked in 30 minutes". Scam SMS Shield explains each trick in plain words, so the next one is easier to spot.

## Try it

Open the [live demo](https://scam-sms-shield.vercel.app), paste a message or press one of the eight sample buttons. Six samples are scams in Bangla, English and Banglish, and two are genuine bKash and Nagad messages, which should come back as **Safe**.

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

Eleven rules, each for one trick, with regular expressions in English, Bangla and Banglish (`backend/app/engine/rules.py`):

| Rule | Looks for |
|---|---|
| OTP request | "share / tell / send the code", "কোডটি বলুন", "code ta bolen", but not "never share this code" |
| Personal number | "call 017…" in a message that claims to be from a company |
| Urgency | "blocked within 30 minutes", "এখনই", "bondho hoye jabe" |
| Prize or lottery | "congratulations, you won", "অভিনন্দন", "jitechen" |
| Double money | "double your money", "দ্বিগুণ" |
| Advance fee | "processing fee", "ফি পাঠান", "fee diye" |
| Wrong transfer | "sent by mistake, please return", "ভুল করে… ফেরত দিন", "vul kore… ferot din" |
| Government aid | allowance, stipend, "উপবৃত্তি", "vata" |
| Identity request | NID or card details asked for |
| Fake app | "download the app", `.apk` |
| Easy income | "earn from home", "free 50GB", "shocking video" |

Links are checked separately: URL shorteners, look-alike domains (`bkash-kyc-update.xyz`, `bkash.com.cashback-offer.online`), raw IP addresses, APK files and cheap domains are flagged, while official domains such as `bkash.com`, `nagad.com.bd` and `bb.org.bd` count as a safe sign. So do the "never share this code" warning and a real transaction ID.

### Combining the layers

The rule weights are joined with a noisy-OR and then with the model's scam probability (`backend/app/engine/analyzer.py`). A few rules set a minimum score: a request for an OTP or PIN is always at least 80%. When no rule fires, the model alone has to be quite sure before it can raise the score, which keeps normal chat such as "Kal class e asbi?" from being flagged. Safe signs lower the score unless a strong rule has fired.

| Risk score | Verdict |
|---|---|
| 0 to 34 | Safe |
| 35 to 64 | Suspicious |
| 65 to 100 | High Risk Scam |

### Layer 3: optional LLM

Set `LLM_PROVIDER` to `gemini`, `openai` or `anthropic` and add that provider's key in `backend/.env`. The LLM is asked for a risk score and an explanation in both languages, and its score counts for 30% of the result. If the call fails or takes longer than 12 seconds, the result of layers 1 and 2 is used. The provider SDK is only needed for the provider you pick (`backend/requirements-llm.txt`).

## Dataset and results

`data/sms_dataset.csv` has 1,920 messages: 960 genuine and 160 for each of the six scam types, in English (1,018), Bangla (493) and Banglish (409). They are synthetic. `data/build_dataset.py` writes them from 159 templates based on the wording of real scam and real transaction SMS in Bangladesh, with random amounts, dates and transaction IDs. All phone numbers are dummy numbers like `01700000000`, and all links are made up.

`train.py` checks the model with 5-fold cross-validation in which **every message from the same template stays in the same fold**, so each test fold only has phrasings the model has never seen. A plain random split would put near-copies of the test messages in the training data and give almost 100%.

### Scam or genuine

| Engine | Accuracy | Precision | Recall | F1 |
|---|---:|---:|---:|---:|
| ML model alone | 91.20 | 90.65 | 91.87 | 91.26 |
| **ML model + rules** | **99.01** | **98.06** | **100.00** | **99.02** |

Values are percentages, with scam as the positive class. A message counts as flagged when it is Suspicious or High Risk.

### Scam type (ML model alone)

| Type | Precision | Recall | F1 |
|---|---:|---:|---:|
| Legitimate | 91.8 | 90.5 | 91.1 |
| Malicious Link / Fake App | 67.6 | 91.3 | 77.7 |
| Fake Govt Aid / Stipend | 88.8 | 69.4 | 77.9 |
| Urgent Account Block Threat | 74.9 | 78.1 | 76.5 |
| Fake Cash-In / Wrong Transfer | 66.1 | 73.1 | 69.4 |
| Fake Prize / Lottery | 69.7 | 61.9 | 65.6 |
| OTP / PIN Theft | 65.1 | 59.4 | 62.1 |

With the rules added, the scam type is right for 92.7% of messages. Full numbers, the confusion matrix and the score of every fold are in [`backend/models/metrics.json`](backend/models/metrics.json).

> **Read these numbers with care.** The rules were written by the same person, at the same time, as the templates. They are tuned to these phrasings, so the hybrid score is optimistic. The ML-only row is the fairer measure of how the engine handles new wording. Real SMS from real people would be needed to say how well it works in practice.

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
python train.py                      # optional: rebuilds the model and metrics
cd backend && uvicorn app.main:app --reload
```

Windows (PowerShell):

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r backend\requirements-dev.txt
python train.py
cd backend; uvicorn app.main:app --reload
```

The API runs on http://localhost:8000. Interactive docs are at http://localhost:8000/docs.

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

## Tests

```bash
pytest                               # 39 backend tests
cd frontend && npm test              # 8 frontend tests
```

- **Genuine messages stay safe:** real bKash, Nagad and Rocket OTP messages in English and Bangla, a Cash In alert with a transaction ID, and everyday chat in all three languages.
- **Scams are caught:** a fake prize with a fee, OTP theft in Bangla and Banglish, a phishing link, a look-alike domain, a wrong transfer, a fake stipend and an APK link. None of these test messages are in the training data.
- **Explanations line up:** every highlighted span matches the text it points to, and every reason has English and Bangla text.
- **Rules:** "never share your PIN" is not read as a request, and the brand name Pathao is not read as the Banglish word for "send".
- **LLM layer:** blends in when it answers, and falls back to layers 1 and 2 when it fails.
- **API:** empty and too-long messages are refused, and CORS allows localhost and `*.vercel.app` only.
- **Frontend:** a check calls the API and shows the verdict, history stays in the browser, the API being down shows a clear error, and the Bangla, theme and page switches work.

## Deploy

**Frontend on Vercel.** Import the repository, set the root directory to `frontend` and add `VITE_API_URL` with the address of the API. `frontend/vercel.json` sends every path to the app, so `/tips` works on reload.

**Backend on Render.** `render.yaml` describes the service. In Render, choose **New > Blueprint**, pick this repository and press **Apply**. The build installs `backend/requirements.txt` and the start command is `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Add your frontend address to `ALLOWED_ORIGINS` if it is not on `vercel.app`. The backend also runs on Vercel as a Python function from the `backend` folder.

## Project structure

```text
.
├── train.py                 # trains the model and writes backend/models/metrics.json
├── data/
│   ├── build_dataset.py     # writes the synthetic dataset from templates
│   └── sms_dataset.csv
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI app: /health and /analyze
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
    └── vercel.json
```

## Limits

This is an educational tool. A Safe result is not a promise that a message is genuine, and a High Risk result is not proof of fraud. Before you send money, share a code or call a number, confirm with the official helpline. The model has only seen synthetic data, so it can miss new kinds of scams and can flag unusual genuine messages. Very short messages give the engine little to work with. It reads text only: it cannot see the sender's number or open links.

## Roadmap

- Collect real, consented and anonymized SMS to test the engine on, and publish those results next to the synthetic ones
- Try a small multilingual transformer (such as BanglaBERT) and compare it with the TF-IDF model
- Check the sender ID as well as the text
- An Android share target, so a message can be checked straight from the messaging app
- Let people report a missed scam, so new tricks can be added to the rules

## License

[MIT](LICENSE) © 2026 Khandokar Mortaja Nijul

This covers the code, the synthetic dataset and the trained model. The fonts and libraries keep their own licences, listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Names such as bKash, Nagad and Rocket belong to their owners. This project is not connected to them.
