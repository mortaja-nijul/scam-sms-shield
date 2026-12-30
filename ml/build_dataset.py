"""Build the synthetic SMS dataset used to train Scam SMS Shield.

The messages are written from templates that follow the wording of real
scam and real transaction SMS seen in Bangladesh, in Bangla, English and
Banglish (Romanized Bangla). Slots such as amounts, times and transaction
IDs are filled at random, so every row is a new message.

All phone numbers are dummy placeholder numbers, every link is a made-up
domain, and no message belongs to a real person.

Usage:
    python ml/build_dataset.py            # writes data/sms_dataset.csv
"""

from __future__ import annotations

import csv
import random
import re
import string
from pathlib import Path

SEED = 2026
OUT_PATH = Path(__file__).resolve().parents[1] / "data" / "sms_dataset.csv"

SCAM_ROWS_PER_CATEGORY = 240
SUSPICIOUS_ROWS = 360
PROMOTIONAL_ROWS = 360
LEGIT_ROWS = 1200

# Each message gets one of four labels. "category" keeps the scam type for
# scam rows and repeats the label for the others.
NON_SCAM = ("suspicious", "promotional", "legitimate")

# ---------------------------------------------------------------------------
# Slot values
# ---------------------------------------------------------------------------

# Dummy numbers only (repeated or sequential digits), never real people.
DUMMY_NUMBERS = [
    "01700000000",
    "01711111111",
    "01812345678",
    "01987654321",
    "01555000111",
    "01300000123",
    "01611223344",
    "01400999888",
    "01900112233",
    "01822334455",
    "01733445566",
    "01644556677",
    "01500000999",
    "01399990000",
    "01866660000",
    "01722220000",
]

BRANDS = ["bKash", "Nagad", "Rocket"]
BN_BRANDS = {"bKash": "বিকাশ", "Nagad": "নগদ", "Rocket": "রকেট"}

BANKS = ["Dutch-Bangla Bank", "BRAC Bank", "Islami Bank", "City Bank", "Sonali Bank", "Eastern Bank"]
BN_BANKS = ["ডাচ-বাংলা ব্যাংক", "ব্র্যাক ব্যাংক", "ইসলামী ব্যাংক", "সিটি ব্যাংক", "সোনালী ব্যাংক", "ইস্টার্ন ব্যাংক"]

MERCHANTS = ["Shwapno", "Daraz", "Foodpanda", "Pathao", "Agora", "Aarong", "Bata", "Unimart", "Chaldal"]
COURIERS = ["RedX", "Steadfast", "Pathao Courier", "Sundarban Courier", "eCourier", "Paperfly", "SA Paribahan"]
TELCOS = ["Grameenphone", "Robi", "Banglalink", "Teletalk", "Airtel"]
INSTITUTES = ["DIU", "NSU", "BRAC University", "Dhaka College", "BUET", "AIUB", "IUB"]
OFFICES = ["police station", "cyber crime unit", "RAB", "court", "customs office", "BTRC"]

# Made-up phishing links in the styles scammers use: URL shorteners,
# look-alike brand domains, cheap TLDs, raw IPs and APK files.
SCAM_URLS = [
    "bit.ly/bkash-bonus26",
    "tinyurl.com/nagad-gift",
    "http://bkash-offer.xyz/claim",
    "nagad-bd.top/verify",
    "rocket-dbbl.online/update",
    "cutt.ly/govt-vata",
    "http://103.145.22.10/apk",
    "bkash-app.site/download.apk",
    "sorkari-vata.info/apply",
    "rb.gy/x7k2pq",
    "shorturl.at/bkLm2",
    "http://b-kash.click/reward",
    "nagad-cashback.live/win",
    "is.gd/rocket24",
    "my-bkash-help.com/kyc",
    "bd-allowance.online/form",
    "free-gp-net.top/50gb",
    "parcel-bd.info/pay",
    "tiny.cc/stipend2026",
    "http://dbbl-secure.xyz/login",
]

PLAIN_URLS = [
    "resultbd-info.com/check",
    "dailynews24.site/story/88",
    "jobcircular-bd.com/apply",
    "freepdf-books.net/dl",
]
OFFICIAL_URLS = ["https://www.bkash.com", "https://bka.sh/app", "https://nagad.com.bd", "https://www.bb.org.bd"]

FIRST_NAMES = ["Rahim", "Karim", "Sumaiya", "Nusrat", "Tanvir", "Farhana", "Rakib", "Mim", "Arif", "Jannat"]
PLACES = ["Mirpur", "Dhanmondi", "Uttara", "Banani", "Mohakhali", "Farmgate", "Ashulia", "Savar", "Gulshan"]

BN_DIGITS = str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯")


def bn(text: str) -> str:
    return text.translate(BN_DIGITS)


def money(rng: random.Random, low: int, high: int, step: int = 50) -> int:
    return rng.randrange(low, high + 1, step)


def fmt_tk(value: int) -> str:
    return f"{value:,}"


def trx_id(rng: random.Random) -> str:
    return "".join(rng.choices(string.ascii_uppercase + string.digits, k=10))


def make_slots(rng: random.Random) -> dict[str, str]:
    brand = rng.choice(BRANDS)
    bank_i = rng.randrange(len(BANKS))
    amount = rng.choice([money(rng, 500, 9_500), money(rng, 10_000, 95_000, 500), money(rng, 100_000, 500_000, 5_000)])
    small = money(rng, 50, 2_000, 10)
    fee = rng.choice([250, 300, 500, 550, 1_000, 1_200, 1_500, 2_000])
    bal = money(rng, 20, 60_000, 1)
    day = rng.randint(1, 28)
    month = rng.randint(1, 12)
    hour = rng.randint(0, 23)
    minute = rng.randint(0, 59)
    date = f"{day:02d}/{month:02d}/2026"
    slots = {
        "brand": brand,
        "bn_brand": BN_BRANDS[brand],
        "bank": BANKS[bank_i],
        "bn_bank": BN_BANKS[bank_i],
        "merchant": rng.choice(MERCHANTS),
        "num": rng.choice(DUMMY_NUMBERS),
        "url": rng.choice(SCAM_URLS),
        "official_url": rng.choice(OFFICIAL_URLS),
        "plain_url": rng.choice(PLAIN_URLS),
        "amount": fmt_tk(amount),
        "bn_amount": bn(fmt_tk(amount)),
        "small": fmt_tk(small),
        "bn_small": bn(fmt_tk(small)),
        "double": fmt_tk(small * 2),
        "fee": fmt_tk(fee),
        "bn_fee": bn(fmt_tk(fee)),
        "bal": f"{bal:,}.{rng.randint(0, 99):02d}",
        "bn_bal": bn(f"{bal:,}.{rng.randint(0, 99):02d}"),
        "cofee": f"{amount * 0.0185:,.2f}",
        "trx": trx_id(rng),
        "trx_num": str(rng.randint(10**9, 10**10 - 1)),
        "ref": rng.choice(["1", "rent", "bazar", "Eid", "tuition", "food", "N/A", str(rng.randint(100, 999))]),
        "code": f"{rng.randint(0, 999_999):06d}",
        "last4": f"{rng.randint(0, 9999):04d}",
        "date": date,
        "bn_date": bn(date),
        "time": f"{hour:02d}:{minute:02d}",
        "mins": str(rng.choice([10, 15, 20, 30, 45])),
        "bn_mins": bn(str(rng.choice([10, 15, 20, 30, 45]))),
        "name": rng.choice(FIRST_NAMES),
        "place": rng.choice(PLACES),
        "clock": str(rng.choice([3, 4, 5, 6, 7, 8])),
        "courier": rng.choice(COURIERS),
        "telco": rng.choice(TELCOS),
        "inst": rng.choice(INSTITUTES),
        "office": rng.choice(OFFICES),
        "pct": str(rng.choice([20, 30, 40, 50, 100, 200])),
        "times": str(rng.choice([2, 3, 5, 10])),
        "track": f"https://{rng.choice(['redx.com.bd/track', 'steadfast.com.bd/t', 'pathao.com/courier/track', 'daraz.com.bd/orders', 'paperfly.com.bd/track'])}/{rng.randint(10**6, 10**7 - 1)}",
        "month_name": rng.choice(
            [
                "January",
                "February",
                "March",
                "April",
                "May",
                "June",
                "July",
                "August",
                "September",
                "October",
                "November",
                "December",
            ]
        ),
        "bn_clock": bn(str(rng.choice([3, 4, 5, 6, 7, 8]))),
    }
    return slots


# ---------------------------------------------------------------------------
# Templates: (language, text)
# ---------------------------------------------------------------------------

TEMPLATES: dict[str, list[tuple[str, str]]] = {
    "fake_prize": [
        ("english", "Invest Tk {small} in our {brand} trading group and earn {pct}% profit every day. Join now: {url}"),
        ("english", "Earn {times}x your money in 7 days with our crypto plan. Send Tk {small} to {num} to start."),
        (
            "english",
            "Congratulations, you are selected for a job at {telco}. Pay Tk {fee} registration fee to {num} to confirm your joining letter.",
        ),
        (
            "english",
            "Hello dear, I sent you a gift parcel from London. The courier needs Tk {fee} customs fee. Kindly send it to {num}.",
        ),
        ("bangla", "মাত্র {bn_small} টাকা বিনিয়োগ করে প্রতিদিন {pct}% লাভ করুন। এখনই যোগ দিন {url}"),
        (
            "bangla",
            "অভিনন্দন! {telco} এ চাকরির জন্য আপনি নির্বাচিত। জয়েনিং নিশ্চিত করতে {bn_fee} টাকা নিবন্ধন ফি পাঠান {num} নম্বরে।",
        ),
        ("banglish", "{small} tk invest korle protidin {pct}% lav, 100% sure profit. Join: {url}"),
        ("banglish", "Ghore boshe chakri! Registration fee {fee} tk {brand} korun {num} e, kal theke kaj shuru."),
        (
            "banglish",
            "Apnar nam e ekta gift parcel ashche. Customs charge {fee} tk diye parcel ta niye nin, jogajog {num}",
        ),
        (
            "banglish",
            "Ovinondon apni {telco} er job e select hoyechen. Joining er jonno {fee} taka fee pathiye din {num} e.",
        ),
        (
            "english",
            "Congratulations! Your {brand} number has won Tk {amount} in the {brand} Lucky Draw 2026. To claim your prize call {num} now.",
        ),
        (
            "english",
            "Dear customer, you are the lucky winner of the {brand} anniversary lottery. Prize money Tk {amount}. Send Tk {fee} processing fee to {num} to receive it.",
        ),
        ("english", "CONGRATS! You won a smartphone + Tk {amount} cash from the {brand} Mega Offer. Claim here: {url}"),
        (
            "english",
            "Double your money! Send Tk {small} to {num} via {brand} and get Tk {double} back within 1 hour. 100% guaranteed.",
        ),
        (
            "english",
            "Winner alert: your SIM won 3rd prize (Tk {amount}) in the national mobile lottery. Contact our agent at {num} with your NID number.",
        ),
        (
            "english",
            "You have been chosen for a Tk {amount} cash reward from {brand}. Only 5 winners left. Call {num} immediately.",
        ),
        ("bangla", "অভিনন্দন! আপনার {bn_brand} নম্বরটি লাকি ড্র তে {bn_amount} টাকা জিতেছে। পুরস্কার পেতে এখনই কল করুন {num}"),
        (
            "bangla",
            "প্রিয় গ্রাহক, আপনি {bn_brand} এর বর্ষপূর্তি লটারিতে বিজয়ী হয়েছেন। পুরস্কারের {bn_amount} টাকা পেতে {bn_fee} টাকা প্রসেসিং ফি পাঠান {num} নম্বরে।",
        ),
        (
            "bangla",
            "আপনার সিম নম্বরটি ঈদ উপহার লটারিতে নির্বাচিত হয়েছে। {bn_amount} টাকা ও একটি মোবাইল ফোন পেতে যোগাযোগ করুন {num}",
        ),
        ("bangla", "টাকা দ্বিগুণ অফার! {bn_brand} এ {bn_small} টাকা পাঠান {num} নম্বরে এবং ১ ঘণ্টার মধ্যে দ্বিগুণ টাকা ফেরত পান।"),
        (
            "bangla",
            "অভিনন্দন! আপনি আমাদের মেগা অফারে {bn_amount} টাকার পুরস্কার জিতেছেন। পুরস্কার নিতে আপনার নাম ও এনআইডি নম্বর পাঠান {num} নম্বরে।",
        ),
        ("bangla", "{bn_brand} উপহার: আপনি {bn_amount} টাকার ক্যাশ পুরস্কার জিতেছেন! দাবি করতে ভিজিট করুন {url}"),
        (
            "banglish",
            "Ovinondon! Apnar {brand} number ti lucky draw te {amount} taka jitese. Puroskar pete ekhoni call korun {num}",
        ),
        (
            "banglish",
            "Priyo grahok, apni {brand} er lottery te bijoyi hoyechen. {amount} taka pete {fee} taka processing fee pathan {num} e.",
        ),
        (
            "banglish",
            "Apnar SIM number eid lottery te select hoyeche. {amount} tk o ekta mobile pete jogajog korun {num}",
        ),
        (
            "banglish",
            "Taka digun offer! {brand} e {small} tk send korun {num} e, 1 ghontar moddhe double taka ferot paben.",
        ),
        (
            "banglish",
            "Apni amader mega offer e winner hoyechen, {amount} taka puroskar. Nam ar NID number pathan {num} e.",
        ),
    ],
    "otp_theft": [
        (
            "english",
            "{bank}: Your debit card is on hold. Reply with your card number, expiry date and CVV to reactivate it.",
        ),
        (
            "english",
            "Hello, this is {brand} head office. To stop the fraud on your account, read out the code you received just now.",
        ),
        ("bangla", "{bn_brand} অফিস থেকে বলছি। আপনার একাউন্ট সুরক্ষিত রাখতে মোবাইলে আসা কোডটি এখনই আমাদের বলুন।"),
        ("bangla", "আপনার কার্ড বন্ধ হয়ে গেছে। চালু করতে কার্ড নম্বর ও সিভিভি এই নম্বরে পাঠান {num}"),
        (
            "banglish",
            "Vai apnar mobile e ekta code jabe, oita amake bolben please, amar account er code vul kore apnar number disi.",
        ),
        (
            "banglish",
            "{brand} theke bolchi, apnar account update er jonno pin number ta bolun naile account off hoye jabe.",
        ),
        ("banglish", "apner {brand} acount verify korte otp ta reply den, nahole 24 ghontay bondho hobe."),
        (
            "english",
            "Dear {brand} customer, we are updating your account. Please share the 6 digit verification code we just sent you to complete the update.",
        ),
        (
            "english",
            "This is {brand} customer care. Your account needs verification. Tell us your PIN and the OTP sent to your phone to avoid suspension.",
        ),
        (
            "english",
            "Hi, I sent a code to your number by mistake. It is for my account. Please send me that code, it's urgent.",
        ),
        ("english", "{bank}: Reply with the OTP you received to verify your identity and keep your card active."),
        (
            "english",
            "Your {brand} account KYC is incomplete. Call {num} and provide your PIN and verification code to update KYC.",
        ),
        (
            "english",
            "Sir, I am calling from the {brand} office. A code has been sent to your phone, please forward that SMS to {num}.",
        ),
        (
            "english",
            "To receive your refund of Tk {amount}, please confirm your {brand} PIN by replying to this message.",
        ),
        ("bangla", "প্রিয় গ্রাহক, আপনার {bn_brand} একাউন্ট আপডেট করা হচ্ছে। আপনার ফোনে পাঠানো ৬ সংখ্যার কোডটি আমাদের বলুন।"),
        ("bangla", "আমি {bn_brand} অফিস থেকে বলছি। আপনার একাউন্ট ভেরিফাই করতে পিন নম্বর ও ওটিপি কোড দিন।"),
        ("bangla", "ভাই, ভুল করে আপনার নম্বরে একটা কোড চলে গেছে। কোডটা আমাকে একটু পাঠান, খুব জরুরি।"),
        (
            "bangla",
            "আপনার {bn_brand} একাউন্টের কেওয়াইসি অসম্পূর্ণ। আপডেট করতে {num} নম্বরে কল করে আপনার পিন ও ভেরিফিকেশন কোড জানান।",
        ),
        ("bangla", "{bn_amount} টাকা ফেরত পেতে আপনার {bn_brand} পিন নম্বরটি এই নম্বরে রিপ্লাই দিন।"),
        ("bangla", "আপনার মোবাইলে একটি গোপন কোড গেছে, কোডটি আমাদের প্রতিনিধিকে শেয়ার করুন {num}"),
        (
            "banglish",
            "Priyo grahok, apnar {brand} account update hocche. Apnar phone e pathano 6 digit code ta amake bolun.",
        ),
        ("banglish", "Ami {brand} office theke bolchi. Account verify korte apnar PIN ar OTP code ta din."),
        ("banglish", "Bhai vul kore apnar number e ekta code chole geche, code ta ektu pathan plz, khub urgent."),
        ("banglish", "Apnar {brand} account er KYC incomplete. {num} e call kore PIN ar verification code bolen."),
        ("banglish", "{amount} taka ferot pete apnar {brand} PIN ta reply den."),
        ("banglish", "Apnar mobile e ekta secret code gese, oita amader agent ke share koren {num}"),
    ],
    "wrong_transfer": [
        (
            "english",
            "Please help, my father sent Tk {amount} to your {brand} number by mistake. He is in hospital. Kindly send back to {num}.",
        ),
        (
            "english",
            "Tk {amount} was transferred to your account in error. Please return the same amount to {num} or we will file a complaint.",
        ),
        ("bangla", "আমার আব্বু ভুল করে আপনার নম্বরে {bn_amount} টাকা পাঠিয়েছে। দয়া করে টাকাটা {num} নম্বরে ফেরত দিন।"),
        ("banglish", "bhai plz amar {amount} tk ta back den, vul kore apnar number e chole gese. amar number {num}"),
        ("banglish", "Apu ami gorib manush, vulvoshoto apnar {brand} e {amount} tk gese, ektu ferot diyen {num} e."),
        (
            "english",
            "Hello, I mistakenly sent Tk {amount} to your {brand} number. Please send it back to {num}. I am a poor student, please help.",
        ),
        (
            "english",
            "Brother, by mistake I sent you {amount} taka on {brand}. Kindly return it via Send Money to {num}.",
        ),
        (
            "english",
            "Cash In Tk {amount} received from {num}. Balance Tk {amount}. This was sent wrongly, please refund to the same number.",
        ),
        (
            "english",
            "Dear user, Tk {amount} was transferred to your account by mistake. Return it within {mins} minutes or your account will be blocked. Send to {num}.",
        ),
        (
            "english",
            "Sorry brother, my mother sent Tk {amount} to your number instead of mine. Please send it back to {num}, Allah will bless you.",
        ),
        (
            "english",
            "Wrong transaction! Tk {amount} went to your {brand} wallet by mistake. Please return it to {num} as soon as possible.",
        ),
        ("bangla", "ভাই, ভুল করে আপনার {bn_brand} নম্বরে {bn_amount} টাকা চলে গেছে। দয়া করে টাকাটা {num} নম্বরে ফেরত দিন।"),
        (
            "bangla",
            "ক্যাশ ইন {bn_amount} টাকা সফল হয়েছে, প্রেরক {num}। টাকাটা ভুলবশত পাঠানো হয়েছে, অনুগ্রহ করে সেন্ড মানি করে ফেরত দিন।",
        ),
        ("bangla", "আপু, আমার আম্মু ভুল করে আপনার নম্বরে {bn_amount} টাকা পাঠিয়েছে। টাকাটা {num} নম্বরে ফেরত পাঠালে খুব উপকার হয়।"),
        (
            "bangla",
            "আপনার একাউন্টে ভুলবশত {bn_amount} টাকা জমা হয়েছে। {bn_mins} মিনিটের মধ্যে {num} নম্বরে ফেরত না দিলে একাউন্ট বন্ধ হয়ে যাবে।",
        ),
        ("bangla", "আমি একজন গরিব ছাত্র, ভুল করে আপনাকে {bn_amount} টাকা পাঠিয়ে ফেলেছি। প্লিজ ফেরত দিন {num}"),
        ("banglish", "Bhai vul kore apnar {brand} e {amount} taka chole geche. Doya kore taka ta {num} e ferot din."),
        (
            "banglish",
            "Cash In {amount} tk successful from {num}. Taka ta vul kore pathano hoyeche, send money kore ferot den plz.",
        ),
        (
            "banglish",
            "Apu amar ammu vul kore apnar number e {amount} tk pathaise, {num} e ferot pathale onek upokar hoy.",
        ),
        (
            "banglish",
            "Apnar account e vulvoshoto {amount} taka joma hoyeche. {mins} minute er moddhe {num} e ferot na dile account bondho hoye jabe.",
        ),
        ("banglish", "Ami gorib student, mistake kore apnake {amount} tk pathiye felsi. Plz ferot den {num}"),
    ],
    "account_block": [
        (
            "english",
            "{office}: A case has been filed against your number for cyber crime. Call {num} within 1 hour to settle it.",
        ),
        (
            "english",
            "Your {telco} SIM will be deactivated today due to incomplete biometric. Call {num} to keep it active.",
        ),
        (
            "english",
            "Final warning: your {brand} wallet is suspended for suspicious activity. Verify now at {url} or lose your balance.",
        ),
        ("bangla", "{office} থেকে বলছি। আপনার নম্বরের বিরুদ্ধে মামলা হয়েছে। মীমাংসা করতে এখনই কল করুন {num}"),
        ("bangla", "আপনার সিম আজ বন্ধ হয়ে যাবে। চালু রাখতে এই নম্বরে কল করুন {num}"),
        ("banglish", "Apnar number er nam e cyber case hoyeche. Bachte chaile ekhoni {num} e call din."),
        ("banglish", "apnar {brand} accout block kora hobe aj rat 12 tar moddhe. thik korte call korun {num}"),
        (
            "english",
            "Your {brand} account has been temporarily suspended due to suspicious activity. Call {num} within {mins} minutes to reactivate.",
        ),
        ("english", "URGENT: Your {brand} wallet will be blocked in 24 hours. Verify now at {url}"),
        (
            "english",
            "{bank} ALERT: Your account is locked. Update your information immediately to avoid permanent closure: {url}",
        ),
        ("english", "Dear user, your SIM will be deactivated today because your NID is not verified. Call {num} now."),
        (
            "english",
            "Final warning! Your {brand} account will be closed permanently. Contact customer service {num} immediately.",
        ),
        (
            "english",
            "Your debit card has been blocked due to wrong PIN attempts. To unblock, visit {url} and enter your card details.",
        ),
        (
            "bangla",
            "আপনার {bn_brand} একাউন্টটি সন্দেহজনক লেনদেনের কারণে সাময়িকভাবে বন্ধ করা হয়েছে। {bn_mins} মিনিটের মধ্যে {num} নম্বরে কল করুন।",
        ),
        ("bangla", "জরুরি: ২৪ ঘণ্টার মধ্যে আপনার {bn_brand} একাউন্ট ব্লক হয়ে যাবে। এখনই ভেরিফাই করুন {url}"),
        ("bangla", "শেষ সতর্কবার্তা! আপনার {bn_brand} একাউন্ট স্থায়ীভাবে বন্ধ হয়ে যাবে। এখনই যোগাযোগ করুন {num}"),
        ("bangla", "আপনার এনআইডি ভেরিফাই না হওয়ায় আজ রাতেই আপনার সিম বন্ধ হয়ে যাবে। এখনই কল করুন {num}"),
        ("bangla", "{bn_bank}: আপনার একাউন্ট লক করা হয়েছে। স্থায়ীভাবে বন্ধ হওয়া এড়াতে এখনই তথ্য আপডেট করুন {url}"),
        (
            "banglish",
            "Apnar {brand} account ti sondehojonok lenden er karone bondho kora hoyeche. {mins} minute er moddhe {num} e call korun.",
        ),
        ("banglish", "Urgent: 24 ghontar moddhe apnar {brand} account block hoye jabe. Ekhoni verify korun {url}"),
        ("banglish", "Last warning! Apnar {brand} account permanently bondho hoye jabe. Ekhoni jogajog korun {num}"),
        ("banglish", "Apnar NID verify na howay aj rate apnar SIM bondho hoye jabe. Ekhoni call den {num}"),
        ("banglish", "Apnar account lock kora hoise. Bondho howa theke bachte ekhoni info update koren {url}"),
    ],
    "malicious_link": [
        ("english", "Dear user, unusual login on your account. Review it at {url}"),
        ("bangla", "আপনার একাউন্টে অস্বাভাবিক লগইন হয়েছে। দেখতে এই লিংকে যান {url}"),
        ("english", "{courier}: Your parcel is held due to an unpaid fee of Tk 25. Pay now to release it: {url}"),
        ("english", "Free {pct}GB internet from {telco}! Activate before midnight: {url}"),
        ("english", "Part time job, earn Tk {small} daily from your phone. Apply here: {url}"),
        ("bangla", "আপনার পার্সেলের ঠিকানা অসম্পূর্ণ। ঠিকানা আপডেট করতে লিংকে যান {url}"),
        ("bangla", "{telco} দিচ্ছে ফ্রি {pct}জিবি ইন্টারনেট! এখনই চালু করুন {url}"),
        ("banglish", "{courier} parcel deliver kora jacche na. Address update korun ei link e: {url}"),
        ("banglish", "Mobile diye ghore boshe income koren daily {small} tk. Details: {url}"),
        ("english", "Download the new {brand} app now to get Tk {small} cashback: {url}"),
        ("english", "{brand} update required. Your current app is outdated. Install the latest version from {url}"),
        ("english", "Earn Tk {small} daily from home! Install our app and start earning: {url}"),
        ("english", "Your parcel could not be delivered. Pay Tk 49 delivery charge here: {url}"),
        ("english", "Shocking video of you is going viral!! Watch before it gets deleted {url}"),
        ("english", "Get free 50GB internet for 30 days. Click {url} and share with 10 friends to activate."),
        ("bangla", "নতুন {bn_brand} অ্যাপ ডাউনলোড করে {bn_small} টাকা ক্যাশব্যাক নিন: {url}"),
        ("bangla", "আপনার {bn_brand} অ্যাপটি পুরনো হয়ে গেছে। সর্বশেষ ভার্সন ইনস্টল করুন এই লিংক থেকে {url}"),
        ("bangla", "ঘরে বসে প্রতিদিন {bn_small} টাকা আয় করুন! আমাদের অ্যাপ ইনস্টল করুন: {url}"),
        ("bangla", "আপনার পার্সেলটি ডেলিভারি করা যায়নি। ৪৯ টাকা ডেলিভারি চার্জ দিন এখানে: {url}"),
        ("bangla", "ফ্রি ৫০ জিবি ইন্টারনেট পেতে এই লিংকে ক্লিক করুন {url} এবং ১০ জন বন্ধুকে শেয়ার করুন।"),
        ("banglish", "Notun {brand} app download kore {small} tk cashback nin: {url}"),
        ("banglish", "Apnar {brand} app ta purono hoye geche. Latest version install korun ei link theke {url}"),
        ("banglish", "Ghore bose protidin {small} taka income korun! Amader app install koren: {url}"),
        ("banglish", "Apnar parcel delivery kora jayni. 49 tk delivery charge din ekhane {url}"),
        ("banglish", "Free 50GB internet pete ei link e click koren {url} ar 10 jon friend ke share koren."),
    ],
    "govt_aid": [
        (
            "english",
            "Social Welfare Dept: Your disability allowance of Tk {amount} is ready. Submit your details at {url}",
        ),
        (
            "english",
            "Your family is selected for the TCB family card. Send your NID number and PIN to {num} to activate it.",
        ),
        ("bangla", "সমাজসেবা অধিদপ্তর: আপনার বয়স্ক ভাতার {bn_amount} টাকা ছাড় হয়েছে। তথ্য দিতে লিংকে যান {url}"),
        ("bangla", "উপবৃত্তির টাকা পেতে আজকের মধ্যে {bn_fee} টাকা ফি পাঠাও {num} নম্বরে।"),
        ("banglish", "Boishko vata 2027 er list e apnar nam ase. Taka tulte {fee} tk fee din {num} e."),
        ("banglish", "Sorkari onudan {amount} tk apnar jonno approve hoyeche, details er jonno call korun {num}"),
        (
            "english",
            "Government relief fund: you are selected for Tk {amount} cash support. Pay Tk {fee} registration fee to {num} to receive it.",
        ),
        (
            "english",
            "Prime Minister's Office: your family is approved for a monthly allowance of Tk {amount}. Complete registration at {url}",
        ),
        (
            "english",
            "Dear student, your stipend of Tk {amount} is ready. Send Tk {fee} verification fee to {num} to release the payment.",
        ),
        (
            "english",
            "Govt elderly allowance list published. Your name is included. Call {num} to confirm with a small processing fee.",
        ),
        (
            "english",
            "Ministry of Social Welfare: a Tk {amount} grant is approved for you. Click {url} and submit your NID and {brand} PIN.",
        ),
        (
            "bangla",
            "সরকারি অনুদান: আপনি {bn_amount} টাকা নগদ সহায়তার জন্য নির্বাচিত হয়েছেন। টাকা পেতে {bn_fee} টাকা নিবন্ধন ফি পাঠান {num} নম্বরে।",
        ),
        ("bangla", "প্রধানমন্ত্রীর কার্যালয়: আপনার পরিবারের জন্য মাসিক {bn_amount} টাকা ভাতা অনুমোদন হয়েছে। নিবন্ধন সম্পন্ন করুন {url}"),
        (
            "bangla",
            "প্রিয় শিক্ষার্থী, তোমার উপবৃত্তির {bn_amount} টাকা প্রস্তুত। টাকা ছাড় করাতে {bn_fee} টাকা ভেরিফিকেশন ফি পাঠাও {num} নম্বরে।",
        ),
        ("bangla", "বয়স্ক ভাতার তালিকায় আপনার নাম এসেছে। সামান্য প্রসেসিং ফি দিয়ে নিশ্চিত করতে কল করুন {num}"),
        ("bangla", "সমাজকল্যাণ মন্ত্রণালয়: আপনার জন্য {bn_amount} টাকা অনুদান মঞ্জুর হয়েছে। লিংকে গিয়ে এনআইডি ও পিন জমা দিন {url}"),
        ("bangla", "বিধবা ভাতা ও প্রতিবন্ধী ভাতার টাকা পেতে আজকের মধ্যে {bn_fee} টাকা পাঠান {num} নম্বরে।"),
        (
            "banglish",
            "Sorkari onudan: apni {amount} taka sohayotar jonno nirbachito hoyechen. Taka pete {fee} tk registration fee pathan {num} e.",
        ),
        (
            "banglish",
            "Prodhanmontrir karjaloy: apnar poribarer jonno masik {amount} taka vata anumodon hoyeche. Registration korun {url}",
        ),
        (
            "banglish",
            "Priyo shikkharthi, tomar upobritti er {amount} taka ready. Release korte {fee} tk verification fee pathao {num} e.",
        ),
        ("banglish", "Boyosko vatar list e apnar nam esheche. Olpo processing fee diye confirm korte call korun {num}"),
        ("banglish", "Bidhoba vata ar protibondhi vatar taka pete ajker moddhe {fee} tk pathan {num} e."),
    ],
    "suspicious": [
        ("english", "Read the full story before it gets deleted: {plain_url}"),
        ("bangla", "চাকরির নতুন বিজ্ঞপ্তি দেখুন এই লিংকে {plain_url}"),
        ("banglish", "Notun job circular ber hoise, details dekhun {plain_url}"),
        ("english", "Hello, we tried to reach you about your parcel. Please call back on {num} as soon as possible."),
        ("english", "Your number has been selected for a short survey with a reward. Reply YES to take part."),
        ("english", "Instant loan up to Tk {amount} without documents. WhatsApp {num} for details."),
        ("english", "Hi, is this {name}? We met at the {place} event, add me on WhatsApp please."),
        ("english", "Check your exam result here: {plain_url}"),
        ("english", "Join our free signals group and learn how to trade crypto. Contact {num}."),
        ("english", "Part time work available for students. Message {num} on Telegram."),
        ("english", "Your SIM card offer is waiting. Call {num} to activate the special package."),
        ("bangla", "আপনার পার্সেল নিয়ে কথা বলতে চাই। দয়া করে এই নম্বরে ফোন করুন {num}"),
        ("bangla", "কোনো কাগজ ছাড়াই {bn_amount} টাকা পর্যন্ত ঋণ। বিস্তারিত জানতে হোয়াটসঅ্যাপ করুন {num}"),
        ("bangla", "আপনার পরীক্ষার ফলাফল দেখতে এই লিংকে যান {plain_url}"),
        ("bangla", "শিক্ষার্থীদের জন্য পার্ট টাইম কাজ। টেলিগ্রামে যোগাযোগ করুন {num}"),
        ("banglish", "Apnar parcel niye kotha bolte chai, ei number e call back korun {num}"),
        ("banglish", "Kono kagoj chara {amount} tk porjonto loan, whatsapp korun {num}"),
        ("banglish", "Hi, apni ki {name}? {place} er program e dekha hoyechilo, whatsapp e add koren."),
        ("banglish", "Result dekhte ei link e jan: {plain_url}"),
        ("banglish", "Student der jonno part time kaj ache, telegram e msg din {num}"),
        ("banglish", "Free crypto signal group e join korun, details er jonno {num} e knock din."),
    ],
    "promotional": [
        (
            "english",
            "Get up to Tk {small} cashback on bKash payment at {merchant} this week. T&C apply. Details: {official_url}",
        ),
        ("english", "Enjoy 5% cashback on mobile recharge with Nagad till 31 Dec. Dial *167# for details."),
        ("english", "{telco}: Get 30GB internet for 30 days at Tk 399. Dial *121# or use the app to buy."),
        ("english", "{merchant} winter sale: up to 50% off on selected items till {date}. Shop in the app."),
        ("english", "{bank}: Enjoy 15% discount at partner restaurants with your credit card this month. T&C apply."),
        ("english", "Pay your electricity bill with Rocket and get Tk 20 cashback. Offer valid till {date}."),
        ("english", "New on {merchant}: free delivery on orders above Tk 499 this weekend."),
        ("english", "{telco} Eid offer: 100 minutes to any number at Tk 98. Dial *123*98#."),
        ("bangla", "এই সপ্তাহে {merchant} এ বিকাশ পেমেন্টে {bn_small} টাকা পর্যন্ত ক্যাশব্যাক। বিস্তারিত: {official_url}"),
        ("bangla", "{telco}: মাত্র ৩৯৯ টাকায় ৩০ দিনের জন্য ৩০ জিবি ইন্টারনেট। কিনতে ডায়াল করুন *১২১#"),
        ("bangla", "{merchant} শীতকালীন সেল: নির্বাচিত পণ্যে ৫০% পর্যন্ত ছাড়, চলবে {bn_date} পর্যন্ত।"),
        ("bangla", "নগদে মোবাইল রিচার্জে ৫% ক্যাশব্যাক, অফার চলবে মাস শেষ পর্যন্ত। বিস্তারিত অ্যাপে।"),
        ("bangla", "{bn_bank}: ক্রেডিট কার্ডে পার্টনার রেস্টুরেন্টে ১৫% ছাড়। শর্ত প্রযোজ্য।"),
        ("banglish", "{merchant} e winter sale cholche, 50% porjonto chhar, app e dekhun."),
        ("banglish", "{telco} offer: 399 tk te 30 GB internet 30 din, *121# dial korun."),
        ("banglish", "bKash diye {merchant} e payment korle {small} tk porjonto cashback, offer ei shoptaho."),
        ("banglish", "Rocket e bidyut bill dile 20 tk cashback, offer {date} porjonto."),
    ],
    "legitimate": [
        (
            "english",
            "{courier}: Your parcel #{trx_num} from {merchant} will be delivered today. Please keep Tk {small} ready.",
        ),
        ("english", "{courier}: Your order is out for delivery. Track: {track}"),
        ("english", "Your {merchant} order has been delivered. Thank you for shopping with us."),
        ("english", "{courier}: The rider could not reach you today. We will try again tomorrow between 10am and 5pm."),
        ("bangla", "{courier}: আপনার পার্সেলটি আজ ডেলিভারি হবে। ডেলিভারি ম্যান পৌঁছানোর আগে আপনাকে ফোন করবে।"),
        ("bangla", "আপনার {merchant} অর্ডারটি পাঠানো হয়েছে। {bn_date} এর মধ্যে পৌঁছে যাবে।"),
        ("banglish", "{courier} theke bolchi, apnar parcel ta kal deliver hobe, bashay thakben please."),
        (
            "english",
            "Your {brand} PIN was changed on {date} at {time}. If you did not do this, call the official helpline.",
        ),
        (
            "english",
            "For your safety, your {brand} account locks after 3 wrong PIN attempts. Reset your PIN from the app.",
        ),
        (
            "english",
            "{bank}: A new device logged in to your app on {date}. If this was not you, call our helpline from the back of your card.",
        ),
        ("english", "Your {telco} SIM registration is complete. Thank you for staying with us."),
        (
            "bangla",
            "আপনার {bn_brand} পিন {bn_date} তারিখে পরিবর্তন করা হয়েছে। আপনি না করে থাকলে অফিসিয়াল হেল্পলাইনে যোগাযোগ করুন।",
        ),
        ("bangla", "নিরাপত্তার জন্য পরপর ৩ বার ভুল পিন দিলে আপনার {bn_brand} একাউন্ট লক হয়ে যাবে। অ্যাপ থেকে পিন রিসেট করুন।"),
        ("bangla", "{bn_bank}: {bn_date} তারিখে নতুন ডিভাইস থেকে লগইন হয়েছে। আপনি না হলে কার্ডের পেছনের নম্বরে কল করুন।"),
        ("english", "{bank}: Your e-statement for {month_name} is ready. Log in to internet banking to view it."),
        (
            "english",
            "{bank}: Your credit card bill of BDT {amount} is due on {date}. Please pay on time to avoid late fees.",
        ),
        (
            "english",
            "{inst}: Your course registration for the new semester is complete. See the student portal for your routine.",
        ),
        ("english", "{inst}: Mid term exams start on {date}. Check the notice board for the routine."),
        ("english", "Dear {name}, your salary for {month_name} has been credited to your account. HR"),
        ("english", "Office will remain closed tomorrow for the national holiday."),
        ("bangla", "সরকারি ছুটি উপলক্ষে আগামী {bn_date} অফিস বন্ধ থাকবে।"),
        ("bangla", "{inst}: নতুন সেমিস্টারের রেজিস্ট্রেশন সম্পন্ন হয়েছে। রুটিন পোর্টালে দেখুন।"),
        ("bangla", "উপবৃত্তির ফরম জমা দেওয়ার শেষ তারিখ {bn_date}। বিস্তারিত বিদ্যালয়ের নোটিশ বোর্ডে।"),
        ("banglish", "Upobritti er form jomar last date {date}, school office e giye joma dite hobe."),
        ("banglish", "Kal {inst} te registration er last din, porjonto bhule jas na."),
        ("english", "Congrats on your result {name}! So proud of you, treat when?"),
        ("english", "Congratulations on the new job! Let's celebrate this weekend."),
        ("english", "Can you share the code for the project? The one we wrote in class."),
        ("english", "Did the money reach you? I sent it from Nagad an hour ago."),
        ("english", "Sorry, that last message was meant for someone else. Please ignore it."),
        (
            "english",
            "Check the number twice before sending money on bKash. Wrong number transfers are hard to get back.",
        ),
        ("english", "Please send me the Wi-Fi password, the guest network one."),
        ("english", "I won the quiz at the club today, got a book as the prize!"),
        ("bangla", "অভিনন্দন {name}! রেজাল্ট দেখে অনেক খুশি হলাম, ট্রিট কবে দিচ্ছিস?"),
        ("bangla", "দুঃখিত, ভুল করে তোমার নম্বরে মেসেজটা চলে গেছে। কিছু মনে করো না।"),
        ("bangla", "টাকা পাঠানোর আগে নম্বরটা দুবার মিলিয়ে নিও, ভুল নম্বরে গেলে ফেরত আনা ঝামেলা।"),
        ("bangla", "বিকাশে টাকা পেয়েছো? একটু জানিও।"),
        ("banglish", "Congrats dost! A+ peyechis shunlam, treat kobe dibi?"),
        ("banglish", "Sorry vul kore tomar number e msg ta chole gese, ignore koro."),
        ("banglish", "Taka ta pathaisi, Nagad e dekh to aisa kina."),
        ("banglish", "Bhai project er code ta github e push kore de, ami kal dekhbo."),
        ("banglish", "Taka pathanor age number ta double check koris, vul number e gele ferot ana jhamela."),
        ("banglish", "Wifi er password ta ki? Bashay guest ashche."),
        ("banglish", "Kal er quiz e first hoyechi, prize hisebe ekta boi dise!"),
        ("banglish", "Ami {place} e achi, meeting shesh hole call dibo. Report ta ready rakho please."),
        ("bangla", "আজকে meeting টা {bn_clock}টায়, laptop টা নিয়ে এসো।"),
        ("bangla", "Exam এর routine দিয়েছে, notice board এ দেখে নিস।"),
        # Real transaction alert formats
        (
            "english",
            "You have received Tk {amount}.00 from {num}. Ref {ref}. Fee Tk 0.00. Balance Tk {bal}. TrxID {trx} at {date} {time}",
        ),
        (
            "english",
            "Cash In Tk {amount}.00 from {num} successful. Fee Tk 0.00. Balance Tk {bal}. TrxID {trx} at {date} {time}",
        ),
        (
            "english",
            "Send Money Tk {small}.00 to {num} successful. Ref {ref}. Fee Tk 5.00. Balance Tk {bal}. TrxID {trx} at {date} {time}",
        ),
        ("english", "Payment Tk {small}.00 to {merchant} successful. Balance Tk {bal}. TrxID {trx} at {date} {time}"),
        ("english", "Mobile Recharge Tk {small} to {num} successful. Balance Tk {bal}. TrxID {trx} at {date} {time}"),
        (
            "english",
            "Cash Out Tk {amount}.00 to {num} successful. Fee Tk {cofee}. Balance Tk {bal}. TrxID {trx} at {date} {time}",
        ),
        (
            "english",
            "Money Received. Amount: Tk {amount}.00 Sender: {num} Ref: {ref} TxnID: {trx} Balance: Tk {bal} {date} {time}",
        ),
        ("english", "Cash Out Tk {amount}.00 successful. Fee: Tk {cofee}. Balance: Tk {bal}. TxnID: {trx}"),
        (
            "english",
            "Tk{small} received from A/C:{num} Fee:Tk0, Your A/C Balance: Tk{bal} TxnId:{trx_num} Date:{date} {time}",
        ),
        (
            "english",
            "Dear Customer, your A/C XXXX{last4} has been credited with BDT {amount}.00 on {date}. Avl Bal BDT {bal}. {bank}",
        ),
        (
            "english",
            "Dear Customer, BDT {small}.00 has been debited from your A/C XXXX{last4} on {date} {time}. Avl Bal BDT {bal}. {bank}",
        ),
        (
            "english",
            "{bank}: Your card ending {last4} was used for BDT {small} at {merchant} on {date}. If this was not you, call the number on the back of your card.",
        ),
        # Genuine OTP delivery messages
        (
            "english",
            "Your bKash verification code is {code}. Never share this code with anyone. bKash will never ask for your PIN or verification code.",
        ),
        ("english", "{code} is your Nagad OTP. It is valid for 2 minutes. Do not share it with anyone."),
        (
            "english",
            "Your OTP for {bank} internet banking is {code}. Do not disclose it to anyone, including bank staff.",
        ),
        ("english", "Use {code} as your {merchant} login code. Do not share this code with anyone."),
        ("english", "{code} is your verification code. It expires in 5 minutes."),
        # Service messages
        ("english", "Your bill of Tk {small} is due on {date}. Please pay through the app or any service point."),
        ("english", "Your {merchant} order #{trx_num} is on the way. The rider will arrive in about 20 minutes."),
        (
            "english",
            "Your parcel from {merchant} has been shipped and will be delivered by {date}. Track it in the app.",
        ),
        (
            "english",
            "Bangladesh Bank never asks for your PIN or OTP. Do not share your card or MFS information with anyone. Helpline 16236.",
        ),
        ("english", "Your ride receipt: Tk {small}. Thanks for riding with us, {name}!"),
        (
            "english",
            "Your appointment with Dr. {name} is confirmed for {date} at {clock} PM. Please arrive 15 minutes early.",
        ),
        # Personal chat
        ("english", "I'll be late today, traffic is terrible near {place}."),
        ("english", "Meeting moved to {clock} pm, please bring the report."),
        ("english", "Can you send me the class notes from yesterday?"),
        ("english", "Mom, I reached the hostel safely. Will call you at night."),
        ("english", "Let's meet at {place} at {clock}. {name} is coming too."),
        ("english", "Sent you the money for the tickets, check your bKash."),
        ("english", "Happy birthday {name}! Have an amazing year ahead."),
        ("english", "Did you submit the assignment? The deadline is tonight at 12."),
        ("bangla", "আপনি {num} থেকে {bn_amount} টাকা পেয়েছেন। ফি ০.০০ টাকা। ব্যালেন্স {bn_bal} টাকা। TrxID {trx} {bn_date}"),
        ("bangla", "আপনার বিকাশ ভেরিফিকেশন কোড {code}। এই কোড কাউকে দিবেন না। বিকাশ কখনো আপনার পিন বা কোড জানতে চায় না।"),
        ("bangla", "আপনার নগদ ওটিপি {code}। কোডটি কারো সাথে শেয়ার করবেন না।"),
        ("bangla", "প্রিয় গ্রাহক, আপনার হিসাব XXXX{last4} এ {bn_amount} টাকা জমা হয়েছে। {bn_bank}"),
        ("bangla", "আপনার বিদ্যুৎ বিল {bn_small} টাকা, শেষ তারিখ {bn_date}। অ্যাপ থেকে সহজেই পরিশোধ করুন।"),
        ("bangla", "বাংলাদেশ ব্যাংক: কারো সাথে আপনার পিন বা ওটিপি শেয়ার করবেন না। প্রতারণা থেকে সাবধান থাকুন।"),
        ("bangla", "কাল সকালে ক্লাস আছে, সময়মতো চলে আসিস।"),
        ("bangla", "আম্মু, আমি ঠিকমতো পৌঁছে গেছি। চিন্তা করো না।"),
        ("bangla", "ভাইয়া, বিকেলে বাসায় আসবে? আব্বু ডেকেছে।"),
        ("bangla", "শুভ জন্মদিন {name}! তোমার দিনটা অনেক সুন্দর কাটুক।"),
        ("bangla", "আজকে মিটিং বিকাল {bn_clock}টায়, রিপোর্টটা নিয়ে এসো।"),
        ("bangla", "বাজার থেকে আসার সময় দুধ আর রুটি নিয়ে এসো।"),
        ("bangla", "টাকাটা বিকাশে পাঠিয়ে দিয়েছি, একটু দেখে নিও।"),
        ("bangla", "{place} এ অনেক জ্যাম, আসতে একটু দেরি হবে।"),
        ("banglish", "Dost taka pathaisi bKash e, check koris."),
        ("banglish", "Kal rate e khela dekhte jabi? {name} o ashbe."),
        ("banglish", "Ammu bolse ajke taratari bashay ashte."),
        ("banglish", "Bhai notes gula whatsapp e diye dish."),
        ("banglish", "Class cancel hoise, sir ashben na aj."),
        ("banglish", "Ajke {place} e onek traffic, ektu late hobe."),
        ("banglish", "Eid e bari jabi kobe? Ticket kata hoise?"),
        ("banglish", "Bill ta ami Nagad e pay kore disi, tension nis na."),
        ("banglish", "Assignment er deadline kal raat 12 ta porjonto."),
        ("banglish", "{clock} tay {place} e dekha korbo, deri koris na."),
        ("banglish", "Apu, tuition er taka ta pathay dilam. {small} tk."),
    ],
}

# ---------------------------------------------------------------------------
# Light noise so rows do not look copy-pasted
# ---------------------------------------------------------------------------


# People spell Banglish in many ways. Each word maps to spellings seen in
# everyday texts, so the model learns the word and not one spelling of it.
BANGLISH_VARIANTS = {
    "apnar": ["apner", "apnr", "apnar", "aponar"],
    "korun": ["koren", "krn", "korun", "koro"],
    "koren": ["korun", "kren", "koren"],
    "ekhoni": ["ekhuni", "akhoni", "ekhon", "ekhoni"],
    "number": ["nmbr", "nambar", "number", "num"],
    "pathan": ["pathaan", "patan", "pathan", "pathiye din"],
    "hoyeche": ["hoise", "hoyse", "hoyeche", "hoyche"],
    "hoyechen": ["hoisen", "hoyechen", "hoychen"],
    "taka": ["tk", "taka", "takaa", "tka"],
    "jonno": ["jnno", "jonne", "jonno"],
    "moddhe": ["moddhe", "modhe", "moidde"],
    "bhai": ["vai", "bhai", "bro", "vaia"],
    "vai": ["bhai", "vai", "vaiya"],
    "please": ["plz", "pls", "please", "plss"],
    "account": ["acount", "accnt", "account", "ac"],
    "kal": ["kal", "kaal", "kalke"],
    "ajke": ["ajke", "aj", "aaj"],
    "jogajog": ["jogajog", "jogajug", "zogazog"],
    "din": ["den", "din", "diben"],
    "den": ["din", "den", "diyen"],
    "dibo": ["dibo", "dimu", "debo"],
    "kore": ["kore", "kre", "koira"],
    "ache": ["ase", "ache", "asey"],
    "gese": ["gese", "geche", "gece"],
    "paben": ["paben", "pabn", "piben"],
}
_WORD = re.compile(r"[A-Za-z]+")


def respell(rng: random.Random, text: str) -> str:
    def swap(match: re.Match[str]) -> str:
        word = match.group(0)
        options = BANGLISH_VARIANTS.get(word.lower())
        if not options or rng.random() > 0.5:
            return word
        return rng.choice(options)

    return _WORD.sub(swap, text)


def typo(rng: random.Random, text: str) -> str:
    """Drop or swap one letter in one longer word, the way thumbs do."""
    words = text.split(" ")
    spots = [i for i, w in enumerate(words) if len(w) > 4 and w.isalpha()]
    if not spots:
        return text
    i = rng.choice(spots)
    w = words[i]
    j = rng.randrange(1, len(w) - 2)
    words[i] = w[:j] + w[j + 1 :] if rng.random() < 0.5 else w[:j] + w[j + 1] + w[j] + w[j + 2 :]
    return " ".join(words)


def add_noise(rng: random.Random, text: str, language: str, label: str) -> str:
    if language == "banglish":
        text = respell(rng, text)
    if language != "bangla" and rng.random() < 0.15:
        text = typo(rng, text)
    if language != "bangla":
        roll = rng.random()
        if label == "scam" and roll < 0.08:
            text = text.upper()
        elif roll < 0.15:
            text = text.lower()
        if rng.random() < 0.25:
            text = text.replace(" Tk ", rng.choice([" TK ", " tk ", " Taka ", " BDT "]))
    if label == "scam" and rng.random() < 0.12:
        text = text.rstrip(".") + rng.choice(["!!", "!!!", " ..", " Thank you."])
    if rng.random() < 0.05:
        text = text.replace(". ", ".  ", 1)
    return text


def build(rng: random.Random) -> list[dict[str, str]]:
    rows: list[dict[str, str]] = []
    seen: set[str] = set()

    def generate(category: str, target: int) -> None:
        label = category if category in NON_SCAM else "scam"
        templates = TEMPLATES[category]
        attempts = 0
        made = 0
        while made < target and attempts < target * 40:
            attempts += 1
            t_index = rng.randrange(len(templates))
            language, template = templates[t_index]
            text = add_noise(rng, template.format(**make_slots(rng)), language, label)
            if text in seen:
                continue
            seen.add(text)
            rows.append(
                {
                    "text": text,
                    "language": language,
                    "label": label,
                    "category": category,
                    "template_id": f"{category}_{t_index:02d}",
                }
            )
            made += 1

    for category in TEMPLATES:
        if category not in NON_SCAM:
            generate(category, SCAM_ROWS_PER_CATEGORY)
    generate("suspicious", SUSPICIOUS_ROWS)
    generate("promotional", PROMOTIONAL_ROWS)
    generate("legitimate", LEGIT_ROWS)

    rng.shuffle(rows)
    for i, row in enumerate(rows, start=1):
        row["id"] = str(i)
    return rows


def main() -> None:
    rng = random.Random(SEED)
    rows = build(rng)
    with OUT_PATH.open("w", encoding="utf-8", newline="") as fh:
        writer = csv.DictWriter(fh, fieldnames=["id", "text", "language", "label", "category", "template_id"])
        writer.writeheader()
        writer.writerows(rows)
    counts: dict[str, int] = {}
    for row in rows:
        counts[row["category"]] = counts.get(row["category"], 0) + 1
    print(f"Wrote {len(rows)} rows to {OUT_PATH}")
    for name, count in sorted(counts.items()):
        print(f"  {name:<16} {count}")


if __name__ == "__main__":
    main()
