# Dataset report

Made by `python ml/split.py` from `data/sms_dataset.csv`. All messages are synthetic.

| Split | Messages | Templates | legitimate | promotional | scam | suspicious |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| train | 2,237 | 195 | 825 | 226 | 945 | 241 |
| val | 558 | 44 | 195 | 64 | 239 | 60 |
| test | 565 | 46 | 180 | 70 | 256 | 59 |

| Split | bangla | banglish | english |
| --- | ---: | ---: | ---: |
| train | 571 | 618 | 1,048 |
| val | 127 | 151 | 280 |
| test | 91 | 208 | 266 |

No message text and no template appears in more than one split.
