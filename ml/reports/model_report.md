# Model report

Made by `python ml/train.py` on 2026-12-30. Training data is synthetic (see `data/DATASET.md`).

## Model comparison on the validation split

| Model | Setting | Scam threshold | Scam precision | Scam recall | Scam F1 | 4-label macro F1 | Scam ROC-AUC |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| logistic_regression | C=1 | 0.64 | 87.1 | 95.8 | 91.2 | 76.3 | 0.971 |
| logistic_regression | C=4 | 0.73 | 87.0 | 95.4 | 91.0 | 76.7 | 0.975 |
| logistic_regression | C=16 | 0.81 | 87.4 | 95.4 | 91.2 | 77.7 | 0.975 |
| linear_svm | C=0.1 | 0.61 | 86.4 | 95.4 | 90.7 | 79.8 | 0.963 |
| linear_svm | C=0.3 | 0.62 | 86.4 | 95.4 | 90.7 | 79.4 | 0.972 |
| linear_svm | C=1 | 0.63 | 86.4 | 95.4 | 90.7 | 79.4 | 0.975 |

**Chosen:** logistic_regression (C=16), scam threshold 0.81. It has the best scam precision while catching at least 95% of scams on validation.

## Test split (used once, after the choice)

| Measure | Value |
| --- | ---: |
| Scam accuracy | 95.2% |
| Scam precision | 98.7% |
| Scam recall | 90.6% |
| Scam F1 | 94.5% |
| Scam ROC-AUC | 0.976 |
| 4-label accuracy | 79.3% |
| 4-label macro F1 | 72.3% |
| 4-label ROC-AUC (one vs rest) | 0.954 |

Confusion matrix, scam against everything else:

| | said not scam | said scam |
| --- | ---: | ---: |
| not scam | 306 | 3 |
| scam | 24 | 232 |

4-label confusion matrix (rows are the truth):

| | legitimate | promotional | suspicious | scam |
| --- | ---: | ---: | ---: | ---: |
| legitimate | 129 | 0 | 48 | 3 |
| promotional | 40 | 29 | 1 | 0 |
| suspicious | 1 | 0 | 58 | 0 |
| scam | 11 | 0 | 13 | 232 |

### By language (scam against everything else)

| Language | Messages | Accuracy | Precision | Recall | F1 |
| --- | ---: | ---: | ---: | ---: | ---: |
| bangla | 91 | 98.9 | 97.9 | 100.0 | 98.9 |
| banglish | 208 | 92.8 | 97.8 | 87.0 | 92.1 |
| english | 266 | 95.9 | 100.0 | 90.0 | 94.7 |

### Mistakes on the test split: 3 false alarms, 24 missed scams

**False alarms**

- `legitimate`, P(scam) 0.89: টাকা পাঠানোর আগে নম্বরটা দুবার মিলিয়ে নিও, ভুল নম্বরে গেলে ফেরত আনা ঝামেলা।
- `legitimate`, P(scam) 0.82: Sorry vul kore tomar number e msg ta chole gese, igore koro.
- `legitimate`, P(scam) 0.82: Sorry vul kore tomar number e msg ta chole geche, inore koro.

**Missed scams**

- `scam`, P(scam) 0.31: Srkari onudan 350,000 tk apnar jonno approve hoyeche, details er jonno call korun 01611223344
- `scam`, P(scam) 0.32: City Bank: Your debit card is on hold. Reply with your card number, expiry date and CVV to reactvate it.
- `scam`, P(scam) 0.35: SORKARI OUNDAN 435,000 TK APNAR JONNE APPROVE HOYECHE, DETAILS ER JONNO CALL KORUN 01399990000
- `scam`, P(scam) 0.37: DUTCH-BANGLA BANK: YOUR DEBIT CARD IS ON HOLD. REPLY WITH YOUR CARD NUMBER, EXPIRY DATE AND CVV TO REACTIVATE IT.
- `scam`, P(scam) 0.39: Sorkari onudan 33,500 tk apnar jonne appove hoyeche, details er jnno call korun 01500000999!!
- `scam`, P(scam) 0.40: BRAC Bank: Your debit card is on hold. Reply with your card number, expiry date and CVV to reactivate it.
- `scam`, P(scam) 0.40: Eastern Bank: Your debit card is on hold. Reply with your card number, expiry date and CVV to reactivate it.
- `scam`, P(scam) 0.41: Sorkari onudan 290,000 tk apnar jonno approve hoyse, details er jonno call korun 01500000999
- `scam`, P(scam) 0.41: Sorkari onudan 15,000 tk apnar jonno approve hoyeche, details er jonno call korun 01866660000
- `scam`, P(scam) 0.41: sorkari onudan 7,900 tk apnr jonno approve hoyeche, details er jonno call korun 01722220000
- `scam`, P(scam) 0.41: Sorkari onudan 25,500 tk aponar jnno approve hoyeche, details er jonne call korun 01400999888
- `scam`, P(scam) 0.41: Islami Bank: Your debit card is on hold. Reply with your card number, expiry date and CVV to reactivate it.
- `scam`, P(scam) 0.41: Islami Bank: Your debit card is on hold.  Reply with your card number, expiry date and CVV to reactivate it.
- `scam`, P(scam) 0.42: Eastern Bank: Your debit card is on hold. Reply with your card number, expiry date and CVV to reactivate it!!!
- `scam`, P(scam) 0.42: Sonali Bank: Your debit card is on hold. Reply with your card number, expiry date and CVV to reactivate it.

## Scam type model (test split, scam rows only)

Accuracy 85.9%, macro F1 86.2%.

## Hand-written final test set (ML model alone)

60 messages written apart from the templates. A message counts as flagged when the model says Suspicious or Scam: accuracy 91.7%, precision 90.3%, recall 93.3%. The full engine, with the rules, is scored on this set by `python ml/evaluate.py final`.
