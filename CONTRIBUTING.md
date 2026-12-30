# Contributing to Scam SMS Shield

Thanks for helping people in Bangladesh stay safe from SMS scams. Bug reports, new scam examples and code changes are all welcome.

## Report a scam message the tool missed

This is the most useful help you can give. Open an issue with the **Missed scam** template and paste the message.

- Replace every real phone number with a dummy one like `01700000000`.
- Remove names, account numbers and anything else that points to a real person.
- Never paste your own OTP, PIN or password.

## Set up the project

Follow **Run it locally** in the [README](README.md). In short:

```bash
python -m venv venv && source venv/bin/activate
pip install -r backend/requirements-dev.txt
pytest --cov
cd frontend && npm ci && npm test
```

## Change the detection engine

1. Add training templates in `ml/build_dataset.py`, or a rule in `backend/app/engine/rules.py`.
2. Rebuild and retrain: `python ml/build_dataset.py && python ml/train.py`.
3. Run `pytest --cov` (coverage must stay at 90% or more) and `python ml/evaluate.py holdout`.
4. Do not change rules or templates to fix a message in `data/final_test_sms.csv`. That set stays untouched so its score stays honest. Add new hard cases to `data/holdout_sms.csv` instead.

## Change the website

Run `npm test` for unit tests and `npm run test:e2e` for browser tests (needs `npx playwright install chromium` once). Keep both English and Bangla text in `frontend/src/lib/i18n.js` in step.

## Pull requests

- Keep each pull request to one change, with a short Before and After in the description.
- CI must pass: backend tests with coverage, frontend tests and build, and browser tests.
