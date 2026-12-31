<div align="center">

# Scam SMS Shield

**Bangla, Banglish and English SMS scam detection for Bangladesh**

Paste an SMS. Find out if it is a scam, and why.

A web app that checks text messages for fake bKash, Nagad, Rocket and bank alerts, OTP theft, prize and lottery tricks, phishing links and fake government aid. Every answer explains itself: a verdict, a risk score, how sure the engine is, the exact words that gave the message away, any links it found (never opened), and what to do next. The whole site switches between English and Bangla, and any result can be saved as a picture to share.

[![Live demo](https://img.shields.io/badge/Live_demo-Open_app-0E7490?style=for-the-badge&logo=vercel&logoColor=white&labelColor=555555)](https://scam-sms-shield.vercel.app)
[![CI](https://img.shields.io/github/actions/workflow/status/mortaja-nijul/scam-sms-shield/ci.yml?branch=main&style=for-the-badge&label=CI)](https://github.com/mortaja-nijul/scam-sms-shield/actions/workflows/ci.yml)
[![Coverage](https://img.shields.io/badge/Coverage-96%25-3FB950?style=for-the-badge&labelColor=555555)](pyproject.toml)
[![Tests](https://img.shields.io/badge/Tests-107_backend_·_53_unit_·_46_browser-3FB950?style=for-the-badge&labelColor=555555)](#tests)
[![License](https://img.shields.io/badge/License-MIT-17191C?style=for-the-badge&labelColor=555555)](LICENSE)

![Python](https://img.shields.io/badge/Python-3.12-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.170-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-1.10-F7931E?style=for-the-badge&logo=scikitlearn&logoColor=white)
![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-2.0-D71F00?style=for-the-badge&logo=sqlalchemy&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-browser_tests-2EAD33?style=for-the-badge&logo=playwright&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)

</div>

---

## The problem

Almost everyone in Bangladesh who uses mobile money has received an SMS like this:

> অভিনন্দন! আপনার বিকাশ নম্বরটি লাকি ড্র তে ৫০,০০০ টাকা জিতেছে। পুরস্কার পেতে ৫০০ টাকা প্রসেসিং ফি পাঠান…

Many people know it is fake. Many do not, especially older family members, and the tricks keep changing: a code "sent by mistake", a "wrong transfer" to send back, a stipend that needs a small fee, an account that will be "blocked in 30 minutes". These messages arrive in Bangla, in English and in Banglish (Bangla written in Latin letters), often mixed in one sentence, so a plain English spam filter misses most of them.

Scam SMS Shield checks a message in all three and explains each trick in plain words, so the next one is easier to spot.

## Try it

Open the [live demo](https://scam-sms-shield.vercel.app/scan), paste a message or press one of the eight sample buttons. Six samples are scams in Bangla, English and Banglish, and two are genuine bKash and Nagad messages, which should come back as **Looks safe**.

<p align="center">
  <img src="docs/screenshots/demo.gif" alt="Typing a fake bKash prize message with a link, getting a Likely a scam verdict with highlighted words and the link listed as text, then checking a real bKash OTP that comes back safe" width="860">
</p>

## Screenshots

| Scanner, scam result | Scanner, safe result (light) |
|---|---|
| ![A Likely a scam result for a fake account block message with a link](docs/screenshots/desktop-scan-scam-dark.png) | ![A Looks safe result for a real Nagad message in light mode](docs/screenshots/desktop-scan-safe-light.png) |
| **Security dashboard** | **Scan history (masked)** |
| ![The dashboard with totals, the risk histogram, scans per day and scam types](docs/screenshots/desktop-dashboard-dark.png) | ![Saved scans with phone numbers and codes replaced by placeholders](docs/screenshots/desktop-history-dark.png) |
| **Landing page** | **Security education center** |
| ![The landing page](docs/screenshots/desktop-landing-dark.png) | ![Guides to bKash, Nagad, OTP and phishing scams](docs/screenshots/desktop-learn-dark.png) |
| **The whole site in Bangla** | **A result saved as a picture** |
| ![The scanner and a Likely a scam result with the interface in Bangla](docs/screenshots/desktop-scan-scam-bn.png) | ![A 1080 by 1350 report card in Bangla with the risk score, scam type, top reasons and helplines](docs/screenshots/report-card-bn.png) |

<p align="center">
  <img src="docs/screenshots/phone-landing-dark.png" alt="The landing page on a phone" width="260">
  <img src="docs/screenshots/phone-scan-scam-dark.png" alt="A Bangla lottery scam result on a phone" width="260">
  <img src="docs/screenshots/phone-dashboard-dark.png" alt="The dashboard on a phone" width="260">
</p>

Every picture is taken from the running app by `web/e2e/screenshots.spec.ts`, which CI runs again on every pull request.

## Features

- **Scanner:** paste or type a message, pick the language or let it be detected, see the character count, and scan with a button or Ctrl+Enter.
- **Three verdicts, never more certain than the evidence:** Safe, Suspicious or Scam, a risk score from 0 to 100, and a confidence level (high, medium or low) that drops when the model and the rules disagree or the score sits close to a verdict boundary.
- **Explanations:** the risky words are highlighted in the message, each reason says whether it came from the ML model, a rule or the link check, in English and Bangla, and the advice names the official helplines (bKash 16247, Nagad 16167, Rocket 16216, Bangladesh Bank 16236, 999).
- **Links are found, never opened:** shorteners, look-alike domains, raw IP addresses, APK files and cheap domains are flagged from the address alone, and the website shows them as plain text, not as links.
- **Scan history, off until you turn it on:** a masked copy (phone numbers, codes, ids, emails and link paths replaced) is kept for 30 days under a random browser id. Filter, delete one, or clear all.
- **Security dashboard:** totals, a risk histogram with the 35 and 65 cut-offs, scans per day, languages and scam types, for your own scans or everyone's, all from the database. Every chart can be shown as a table.
- **Security education center:** how bKash, Nagad and OTP scams, phishing links and fake prizes work, with real-looking examples and what to do.
- **Full Bangla interface:** one switch in the header turns every page, result, error, chart and date into Bangla or back. The choice is kept in the browser and applied before the first paint, so the page never flashes the other language.
- **Save as image:** any result becomes a 1080 x 1350 picture (the verdict, score, scam type, top reasons and helplines) in the chosen language, ready to send to family on WhatsApp or Facebook.
- **Dark and light mode, phone to desktop,** keyboard and screen reader friendly (checked with axe in CI).

## How it works

```mermaid
flowchart LR
    U[Browser] --> W[Next.js website<br/>Vercel]
    W -- "REST /api/v1" --> A[FastAPI<br/>Vercel or Render]
    A --> P[Clean up and<br/>detect language]
    P --> M[Layer 1<br/>TF-IDF + Logistic Regression]
    P --> R[Layer 2<br/>rules and link checks]
    P -. optional .-> L[Layer 3<br/>LLM second opinion]
    M --> C[Combine: verdict, risk,<br/>confidence, reasons]
    R --> C
    L -.-> C
    C -- "only if saving is on" --> K[Mask phones, codes, ids]
    K --> D[(PostgreSQL<br/>SQLite locally)]
    D --> S[History and<br/>statistics endpoints]
```

**Layer 1, the ML model.** TF-IDF on word 1-2 grams and character 2-5 grams, then Logistic Regression over four labels: legitimate, promotional, suspicious and scam. Character n-grams matter here, because the same word is spelled many ways in Banglish (`vul`, `bhul`) and Bangla joins words without spaces. Phone numbers, links and amounts are replaced by placeholder tokens first, so the model learns the shape of a scam and not one number (`backend/app/engine/preprocess.py`). A second small model names the scam type.

**Layer 2, the rules.** Each rule is either an **ask**, the thing a scam wants from you (an OTP, money, a refund, a fee, your NID, an app install), or a **hook**, the story told to get it (a prize, urgency, a wrong transfer, government aid). Almost every scam has an ask, so a hook with nothing asked counts for little: "Congratulations on your result!" stays safe (`backend/app/engine/rules.py`).

**Combining.** The rule weights are joined with a noisy-OR and then with the model's scam probability. A request for an OTP or PIN is always at least 80. Safe signs, such as the "never share this code" warning or an official domain, lower the score unless a strong rule fired. 0 to 34 is Safe, 35 to 64 Suspicious, 65 to 100 Scam (`backend/app/engine/analyzer.py`).

**Layer 3, optional.** Set `LLM_PROVIDER` to `gemini`, `openai` or `anthropic` with a key, and an LLM gives a second opinion that counts for 30%. If it fails or takes more than 12 seconds, layers 1 and 2 decide alone.

## Tech stack

| Part | Choice | Why |
|---|---|---|
| Website | Next.js 16, TypeScript, Tailwind CSS 4, shadcn/ui on Radix, Lucide icons | Typed, fast static pages, accessible components |
| API | FastAPI, Pydantic 2 | Typed requests and answers, OpenAPI docs for free |
| ML | scikit-learn (TF-IDF, Logistic Regression, Linear SVM for comparison) | Small, explainable, trains in seconds, no GPU |
| Database | SQLAlchemy 2, SQLite locally, PostgreSQL in production | One code path, a file locally and a real database live |
| Tests | pytest, Vitest, Testing Library, Playwright with axe | Each layer tested where it lives, plus the whole app in a browser |
| Running | Docker and docker compose, GitHub Actions, Vercel, Render | One command locally, every change checked |

A transformer such as BanglaBERT was considered and left for later: the TF-IDF model already scores well on these tests, explains itself through n-gram weights, and runs on a free server in milliseconds. See the roadmap.

## Dataset

`data/sms_dataset.csv` has **3,360 synthetic messages**: 1,440 scams (240 for each of six types), 360 suspicious, 360 promotional and 1,200 legitimate, in English, Banglish and Bangla. `ml/build_dataset.py` writes them from 285 hand-written templates with random amounts, dates, transaction IDs and dummy phone numbers. **No message is real**, and the data has not been checked against real SMS traffic. The full card, with its limits, is in [data/DATASET.md](data/DATASET.md).

The split is 70 / 15 / 15, and **all messages from one template stay in one split**, so validation and test only hold phrasings the model never saw. A test fails if a template or a message appears in two splits.

## Model evaluation

All numbers come from `ml/train.py` and `ml/evaluate.py` and are written to `backend/models/` and `ml/reports/`. Scam is the positive class, and a message counts as flagged when the verdict is Suspicious or Scam.

### Choosing the model (validation set, 558 messages)

| Model | Setting | Accuracy | Precision | Recall | F1 | ROC-AUC |
|---|---|---:|---:|---:|---:|---:|
| Logistic Regression | C=1 | 92.11 | 87.07 | 95.82 | 91.24 | 97.09 |
| Logistic Regression | C=4 | 91.94 | 87.02 | 95.40 | 91.02 | 97.54 |
| **Logistic Regression** | **C=16** | **92.11** | **87.36** | **95.40** | **91.20** | **97.54** |
| Linear SVM | C=0.1 | 91.58 | 86.36 | 95.40 | 90.66 | 96.32 |
| Linear SVM | C=1 | 91.58 | 86.36 | 95.40 | 90.66 | 97.52 |

Recall was put first, then precision: of the settings that caught at least 95% of scams, Logistic Regression with C=16 had the best precision. The models were close, and Logistic Regression also gives real probabilities, which the confidence level needs. Its scam threshold (0.81) was picked on validation.

### Test set (565 messages, never used for choices)

| Engine | Accuracy | Precision | Recall | F1 |
|---|---:|---:|---:|---:|
| ML model alone (scam vs rest) | 95.22 | 98.72 | 90.62 | 94.50 |
| ML model + rules (flagged) | 93.10 | 93.67 | 93.97 | 93.82 |

Scam ROC-AUC on test is 97.62. The rules raise recall, which is what matters for a scam checker, at a cost of 20 false alarms out of 250 genuine and promotional messages. By language, the full engine gets 98.9% of Bangla, 97.4% of English and 85.1% of Banglish messages right: Banglish, with its many spellings, is the weak spot.

<details>
<summary>Confusion matrix of the four labels (test, ML model alone)</summary>

| True \ predicted | legitimate | promotional | suspicious | scam |
|---|---:|---:|---:|---:|
| legitimate | 129 | 0 | 48 | 3 |
| promotional | 40 | 29 | 1 | 0 |
| suspicious | 1 | 0 | 58 | 0 |
| scam | 11 | 0 | 13 | 232 |

The model mixes up legitimate, promotional and suspicious far more than it misses scams. Promotional messages are often read as legitimate, which does no harm, and 48 legitimate messages are read as suspicious, which the rules then mostly clear.
</details>

### Hand-written test sets

| Set | Messages | ML alone, accuracy | Full engine, accuracy | Precision | Recall | F1 |
|---|---:|---:|---:|---:|---:|---:|
| Development set (used to fix version 1, so optimistic) | 115 | 93.04 | 96.52 | 93.22 | 100.00 | 96.49 |
| **Final test set (never used to change anything)** | **60** | 91.67 | **96.67** | 93.75 | **100.00** | 96.77 |

On the final set every scam was caught. Two genuine messages were called Suspicious, not Scam: a real Nagad "your PIN was changed, call 16167 if this was not you" notice, and a Robi notice about registering an NID. Both read like the scams they warn about. They are listed in `backend/models/final_test_metrics.json` with the rest of the mistakes.

## Setup

You need Python 3.12, Node.js 22 and Git. Docker is optional.

### With Docker (everything at once)

```bash
git clone https://github.com/mortaja-nijul/scam-sms-shield.git
cd scam-sms-shield
docker compose up --build
```

Open http://localhost:3000. The API docs are at http://localhost:8000/docs, and the data is kept in PostgreSQL in a Docker volume.

### Without Docker

**macOS and Linux**

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r backend/requirements-dev.txt
uvicorn app.main:app --app-dir backend --reload          # API on http://localhost:8000

cd web && npm install && npm run dev                      # website on http://localhost:3000, in a second terminal
```

**Windows (PowerShell)**

```powershell
py -3.12 -m venv .venv; .venv\Scripts\Activate.ps1
pip install -r backend\requirements-dev.txt
uvicorn app.main:app --app-dir backend --reload

cd web; npm install; npm run dev
```

Without `DATABASE_URL` the API uses a SQLite file, `scam_sms_shield.db`. All settings are in [.env.example](.env.example); copy it to `backend/.env` to change them.

### Train the model

```bash
python ml/build_dataset.py     # writes data/sms_dataset.csv (fixed seed, same file every time)
python ml/split.py             # template-grouped train, validation and test splits
python ml/train.py             # compares the models, writes backend/models/ and ml/reports/model_report.md
                               # and exports the chosen model to backend/models/sms_model_v2.json
python ml/evaluate.py holdout  # scores the hand-written sets
python ml/evaluate.py final
```

The API reads the exported JSON model with a small pure-Python reader (`backend/app/engine/linear_model.py`), so it runs without scikit-learn, SciPy or NumPy. A fresh server starts in about half a second instead of installing those libraries first, and `backend/tests/test_model_export.py` checks that the JSON model gives the same probabilities as the scikit-learn one on every message in the data sets. Training needs `backend/requirements-ml.txt`, which `requirements-dev.txt` includes.

## API

Interactive docs: `/docs` (Swagger) and `/redoc`. All errors look like `{"error": {"code", "message", "details"}}`.

| Method and path | What it does |
|---|---|
| `POST /api/v1/analyze` | Checks a message. Body: `{"message": "...", "language": "auto", "save": false}` |
| `GET /api/v1/history` | Your saved scans, newest first (`limit`, `offset`, `verdict`). Needs `X-Client-Id` |
| `GET /api/v1/history/{id}` | One saved scan |
| `DELETE /api/v1/history/{id}` | Deletes one scan (`204`) |
| `DELETE /api/v1/history` | Deletes all your scans |
| `GET /api/v1/statistics?scope=mine\|all` | Totals, verdicts, languages, scam types, risk buckets, scans per day |
| `GET /api/v1/health` | Model, LLM and database status |

```bash
curl -X POST http://localhost:8000/api/v1/analyze -H "Content-Type: application/json" \
  -d '{"message": "Bhai vul kore apnar bKash e 4,500 taka chole geche. Plz 01700000000 e ferot den."}'
```

Answer (shortened):

```json
{
  "verdict": "SCAM",
  "risk_score": 97,
  "confidence": { "level": "medium", "note": { "en": "Most signs point the same way, but not all of them.", "bn": "..." } },
  "category": { "id": "wrong_transfer", "en": "Fake Cash-In / Wrong Transfer", "bn": "ভুয়া ক্যাশ-ইন / ভুল ট্রান্সফার" },
  "language": { "id": "banglish", "en": "Banglish", "bn": "বাংলিশ" },
  "reasons": [
    { "id": "refund_request", "source": "rules", "severity": "medium", "evidence": ["ferot den"] },
    { "id": "wrong_transfer_refund", "source": "rules", "severity": "medium", "evidence": ["vul kore"] },
    { "id": "ml_pattern", "source": "ml", "severity": "high", "evidence": [] }
  ],
  "highlights": [{ "start": 5, "end": 13, "text": "vul kore", "reason_id": "wrong_transfer_refund", "severity": "medium" }],
  "links": [],
  "helplines": [{ "name": "bKash", "number": "16247" }],
  "saved": false
}
```

| Limit | Value | Answer when crossed |
|---|---|---|
| Message length | 1 to 2,000 characters | `422` |
| Request body | 16 KB | `413` |
| Checks per client | 30 a minute | `429` with `Retry-After` |

## Security and privacy

- Messages are never written to logs, and nothing is saved unless "Save to my history" is on. Then only a masked copy is kept, for 30 days.
- The server stores only a SHA-256 hash of the browser id, and every history query is filtered by it.
- CORS allows only this site and its preview builds. The API and the website send a Content Security Policy, `nosniff`, no framing, and `no-store` on API answers.
- The rate limit uses the address our own proxy saw, so a made-up `X-Forwarded-For` does not reset it.
- `pip-audit` and `npm audit` run on every pull request.

Each risk, what stops it and the test that checks it are in [docs/security-review.md](docs/security-review.md).

## Tests

```bash
pytest --cov                                   # 107 backend tests, fails under 90% coverage (now 96%)
cd web && npm test                             # 53 unit tests (Vitest and Testing Library)
npx playwright install chromium                # once
npm run build && npm run e2e                   # 46 browser tests on desktop and phone, with the API running
```

CI (`.github/workflows/ci.yml`) runs on every pull request:

- **Backend:** ruff, pytest with coverage against SQLite and a real PostgreSQL 16, and both hand-written test sets.
- **Website:** ESLint, TypeScript, Prettier, Vitest and a production build.
- **Browser tests:** Playwright on a desktop and a Pixel 7 against the real API: scanning samples and pasted text, masked history and delete, the dashboard, opt-in saving, a busy API, the Bangla switch, the saved picture, no sideways scrolling, security headers, and axe accessibility checks on every page in light and dark mode and in Bangla.
- **Docker:** builds both images, starts PostgreSQL, the API and the website with docker compose, and checks that a saved scan reaches the database masked.
- **Dependency audit:** `pip-audit` and `npm audit`.

## Deploy

**Website on Vercel.** Import the repository, set the root directory to `web`, and add `NEXT_PUBLIC_API_URL` with the address of the API.

**API on Vercel.** A second Vercel project with the root directory `backend` runs FastAPI as a Python function. Add a Neon PostgreSQL database from the project's **Storage** tab, which sets `POSTGRES_URL`; without it each running copy has its own temporary SQLite file and history does not stay.

**API on Render.** `render.yaml` describes the Docker service and a PostgreSQL database. Choose **New > Blueprint** in Render and pick this repository. Render's free database is deleted after 30 days, so use a paid one or Neon for anything lasting.

For a fork, set `ALLOWED_ORIGIN_REGEX` (or `ALLOWED_ORIGINS`) to your own website's address.

## Project structure

```text
.
├── data/                    # synthetic dataset, hand-written test sets, DATASET.md
├── ml/
│   ├── build_dataset.py     # writes the dataset from templates
│   ├── split.py             # template-grouped splits
│   ├── train.py             # compares models, trains, writes metrics
│   ├── export_model.py      # writes the model as JSON for the API
│   ├── evaluate.py          # scores the engine on any set
│   ├── reports/             # dataset and model reports
│   └── tests/               # no leaks between splits
├── backend/
│   ├── app/
│   │   ├── api/v1/          # analyze, history, statistics, health
│   │   ├── core/            # settings, errors, limits, logging, security headers
│   │   ├── db/              # SQLAlchemy model and session
│   │   ├── engine/          # preprocessing, language, model, rules, LLM, analyzer
│   │   ├── schemas/         # Pydantic request and answer models
│   │   └── services/        # history and masking
│   ├── models/              # trained model (joblib and JSON) and metrics
│   ├── tests/               # pytest
│   └── Dockerfile
├── web/
│   ├── app/                 # pages: landing, scan, dashboard, history, learn, about
│   ├── components/          # scanner, dashboard, history and ui components
│   ├── lib/                 # API client, types, samples, education content
│   ├── tests/               # Vitest
│   ├── e2e/                 # Playwright tests and README pictures
│   └── Dockerfile
├── docs/                    # screenshots and the security review
├── docker-compose.yml
└── render.yaml
```

## Development milestones

The work went in through pull requests, one per phase, each with small commits:

1. Project structure, settings and CI (#10)
2. Four-label dataset, dataset card and template-grouped splits (#11)
3. Model comparison, training and evaluation (#12)
4. `/api/v1` endpoints with validation, errors and limits (#13)
5. Next.js website: landing, scanner, education, about (#14)
6. Database, masked history and the dashboard (#15), then PostgreSQL support (#16)
7. Security review fixes, security headers and browser tests (#17)
8. Docker, docker compose and Render (#18)
9. This README and the screenshots (#19)
10. The full Bangla interface, and a fix for the saved light theme (#20)
11. Save a result as a picture (#21)
12. Version 2 becomes the main version (#22, #23)

Version 1 (React and Vite, the first engine) is kept on the [`v1`](https://github.com/mortaja-nijul/scam-sms-shield/tree/v1) branch.

## Limitations

This is an educational tool. A Safe result is not a promise that a message is genuine, and a Scam result is not proof of fraud. Before you send money, share a code or call a number, check with the official helpline.

- **Synthetic data, one author.** The model has only seen messages written for this project, so it can miss new kinds of scams and flag unusual genuine messages, like the two on the final test set. Real, consented and anonymized messages are needed to know how it does in practice.
- **Banglish is the weak spot,** at 85% on the test split against 97% to 99% for English and Bangla.
- **Text only.** It cannot see the sender's number or name, and it judges a link by its address alone.
- **The rate limit is per server instance,** so on a serverless host it is a soft limit.
- **The LLM layer is off by default.** When it is on, the message is sent to the chosen provider.

## Roadmap

- Collect real, consented and anonymized SMS to test on, and publish those results next to the synthetic ones
- Try BanglaBERT or XLM-R and compare them with the TF-IDF model on the same final test set
- More Banglish spellings and code-mixed messages, where the model is weakest
- Check the sender ID as well as the text
- An Android share target, so a message can be checked straight from the messaging app
- A shared rate limit store such as Redis

## Contributing

New scam examples are the most useful help. See [CONTRIBUTING.md](CONTRIBUTING.md), and please report security problems privately as [SECURITY.md](SECURITY.md) explains.

## License

[MIT](LICENSE) © 2026 Khandokar Mortaja Nijul

This covers the code, the synthetic dataset and the trained model. The fonts and libraries keep their own licences, listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Names such as bKash, Nagad and Rocket belong to their owners. This project is not connected to them.
