# Dataset report

Made by `python ml/split.py` from `data/sms_dataset.csv`. All messages are synthetic.

| Split | Messages | Templates | legitimate | promotional | scam | suspicious |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| train | 2,253 | 193 | 840 | 213 | 962 | 238 |
| val | 547 | 45 | 180 | 61 | 241 | 65 |
| test | 560 | 44 | 180 | 86 | 237 | 57 |

| Split | bangla | banglish | english |
| --- | ---: | ---: | ---: |
| train | 538 | 630 | 1,085 |
| val | 172 | 104 | 271 |
| test | 111 | 190 | 259 |

No message text and no template appears in more than one split.
