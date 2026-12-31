"""Layer 2: explainable rule and heuristic engine.

Each rule looks for one well known scam trick and, when it fires, returns the
exact text spans that triggered it together with a plain explanation in
English and Bangla. Rules never see the ML model, so every flag they raise can
be traced back to words in the message.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from urllib.parse import urlsplit

from .preprocess import PHONE_RE, URL_RE, to_ascii_digits

FLAGS = re.IGNORECASE | re.UNICODE

# Bangla script has no \b word boundary for regex, so Bangla patterns are
# matched as plain substrings and English/Banglish ones with \b.


def _rx(pattern: str) -> re.Pattern[str]:
    return re.compile(pattern, FLAGS)


@dataclass(frozen=True)
class Rule:
    id: str
    category: str
    weight: float
    title_en: str
    title_bn: str
    why_en: str
    why_bn: str
    patterns: tuple[re.Pattern[str], ...]
    negatable: bool = False
    # "ask" rules catch what a scam wants from you (a code, money, a call, a
    # tap on a link). "hook" rules catch the story told to get it (a prize, a
    # deadline, a mistake). A hook alone counts for little.
    kind: str = "hook"
    requires: tuple[re.Pattern[str], ...] = ()


@dataclass
class Match:
    start: int
    end: int
    text: str


@dataclass
class RuleHit:
    rule: Rule
    matches: list[Match] = field(default_factory=list)
    weight: float = 0.0


# ---------------------------------------------------------------------------
# Shared vocabularies
# ---------------------------------------------------------------------------

# A bare "code" is only a secret when nothing says it is program code, a
# promo code or similar ("share the code for the lab assignment").
_PLAIN_CODE = (
    r"(?<!source\s)(?<!python\s)(?<!java\s)(?<!promo\s)(?<!coupon\s)(?<!discount\s)(?<!referral\s)(?<!qr\s)(?<!lab\s)(?<!zip\s)(?<!post\s)(?<!dress\s)"
    r"code(?!\s+(?:for|of)\s+(?:the\s+|my\s+|your\s+|this\s+|that\s+|our\s+)?(?:lab|assignment|project|homework|program|app|website|task|problem|class|course|bug|function))"
)
SECRET_EN = rf"(?:otp|o\.t\.p|pin|pin\s*(?:number|no)|verification\s*code|security\s*code|secret\s*code|(?<!wifi\s)(?<!wi-fi\s)password|{_PLAIN_CODE})"
SECRET_BN = r"(?:ওটিপি|পিন|পিন\s*নম্বর|কোড|কোডটি|কোডটা|ভেরিফিকেশন\s*কোড|গোপন\s*কোড|পাসওয়ার্ড)"
GIVE_EN = r"(?:share|sharing|send|sending|tell|telling|give|provide|providing|forward|forwarding|reply|replying|confirm|submit|enter|bolun|bolen|bolo|din|den|dao|pathan|(?<!your\s)pathao(?!\s+(?:login|ride|food|parcel|courier|order|app))|janan|share\s*koren|share\s*korun|reply\s*den)"
GIVE_BN = r"(?:বলুন|বলেন|বলো|দিন|দেন|দাও|পাঠান|পাঠাও|জানান|শেয়ার\s*করুন|শেয়ার\s*করেন|রিপ্লাই\s*দিন|জমা\s*দিন)"

BRAND_RE = r"(?:bkash|b-kash|bikash|nagad|rocket|dbbl|dutch[-\s]?bangla|upay|tap|বিকাশ|নগদ|রকেট|ব্যাংক|bank)"
CALL_RE = r"(?:call|contact|phone|dial|whatsapp|imo|jogajog|kol|call\s*korun|call\s*koren|call\s*den|কল|যোগাযোগ|ফোন)"

RULES: tuple[Rule, ...] = (
    Rule(
        id="otp_request",
        kind="ask",
        category="otp_theft",
        weight=0.85,
        title_en="Asks for your OTP, PIN or secret code",
        title_bn="ওটিপি, পিন বা গোপন কোড চাওয়া হয়েছে",
        why_en="No bank, bKash, Nagad or Rocket staff will ever ask for your PIN or OTP. Anyone who has it can empty your account.",
        why_bn="কোনো ব্যাংক, বিকাশ, নগদ বা রকেটের কর্মী কখনো আপনার পিন বা ওটিপি চায় না। এটি পেলে যে কেউ আপনার একাউন্ট খালি করে দিতে পারে।",
        patterns=(
            _rx(rf"\b{GIVE_EN}\b[^.!?\n]{{0,40}}?\b{SECRET_EN}\b"),
            _rx(rf"\b{SECRET_EN}\b(?:\s*(?:ta|ti|gula|number|no))?[^.!?\n]{{0,30}}?\b{GIVE_EN}\b"),
            _rx(rf"{SECRET_BN}[^।!?\n]{{0,35}}?{GIVE_BN}"),
            _rx(rf"{GIVE_BN}[^।!?\n]{{0,6}}{SECRET_BN}"),
        ),
        negatable=True,
    ),
    Rule(
        id="personal_number_contact",
        kind="ask",
        category="",
        weight=0.45,
        title_en="Tells you to contact a personal mobile number",
        title_bn="ব্যক্তিগত মোবাইল নম্বরে যোগাযোগ করতে বলা হয়েছে",
        why_en="Real companies use short official hotlines like 16247 (bKash) or 16167 (Nagad), never an ordinary 11 digit mobile number.",
        why_bn="আসল প্রতিষ্ঠান ১৬২৪৭ (বিকাশ) বা ১৬১৬৭ (নগদ) এর মতো অফিসিয়াল হটলাইন ব্যবহার করে, কখনো সাধারণ ১১ সংখ্যার মোবাইল নম্বর নয়।",
        patterns=(
            _rx(rf"{CALL_RE}[^.!?।\n]{{0,40}}?(?:\+?88)?01[3-9]\d{{8}}"),
            _rx(r"(?:\+?88)?01[3-9]\d{8}[^.!?।\n]{0,12}?(?:নম্বরে\s*)?(?:কল|call|যোগাযোগ)"),
            _rx(
                r"(?:agent|প্রতিনিধি|customer\s*care|customer\s*service|office|অফিস)[^.!?।\n]{0,40}?(?:\+?88)?01[3-9]\d{8}"
            ),
        ),
    ),
    Rule(
        id="urgency_threat",
        category="account_block",
        weight=0.4,
        title_en="Creates panic with a deadline or a block threat",
        title_bn="সময়সীমা বা একাউন্ট বন্ধের ভয় দেখানো হয়েছে",
        why_en="Scammers rush you so you act before you think. A real account problem can always be checked by calling the official hotline.",
        why_bn="প্রতারকরা তাড়াহুড়া করায় যাতে আপনি ভাবার সময় না পান। আসল সমস্যা হলে অফিসিয়াল হটলাইনে ফোন করে সবসময় যাচাই করা যায়।",
        patterns=(
            _rx(
                r"\b(?:will\s+be\s+)?(?:blocked|suspended|deactivated|locked|closed\s+permanently|permanently\s+closed|terminated)\b"
            ),
            _rx(r"\bwithin\s+\d+\s*(?:minutes?|mins?|hours?|hrs?)\b"),
            _rx(r"\b(?:blocked|suspended|deactivated|closed|locked)\s+in\s+\d+\s*(?:minutes?|mins?|hours?|hrs?)\b"),
            _rx(
                r"\b(?:urgent|immediately|final\s+warning|last\s+warning|last\s+chance|act\s+now|right\s+now|asap|before\s+it\s+expires)\b"
            ),
            _rx(r"\b(?:block|bondho|lock)\s+(?:hoye|kora|hobe|hoise|hoyeche)\b(?:\s+jabe)?"),
            _rx(r"\b\d+\s*(?:minute|ghonta|ghontar)\s*(?:er)?\s*moddhe\b"),
            _rx(r"\b(?:ekhoni|ekhuni)\b"),
            _rx(r"(?:ব্লক|বন্ধ|লক|স্থগিত)\s*(?:হয়ে\s*যাবে|করা\s*হয়েছে|করা\s*হবে|হবে)"),
            _rx(r"\d+\s*(?:মিনিটের|ঘণ্টার)\s*মধ্যে"),
            _rx(r"(?:এখনই|জরুরি|শেষ\s*সতর্কবার্তা|দ্রুত|আজকের\s*মধ্যে|আজ\s*রাতেই)"),
        ),
    ),
    Rule(
        id="prize_lottery",
        category="fake_prize",
        weight=0.55,
        title_en="Promises a prize, lottery win or free money",
        title_bn="পুরস্কার, লটারি বা ফ্রি টাকার লোভ দেখানো হয়েছে",
        why_en="You cannot win a lottery you never entered. bKash, Nagad and Rocket do not run SMS lotteries that ask you to call or pay.",
        why_bn="যে লটারিতে আপনি অংশই নেননি, সেটা জেতা সম্ভব না। বিকাশ, নগদ বা রকেট এসএমএসে লটারি জিতিয়ে ফোন করতে বা টাকা দিতে বলে না।",
        patterns=(
            _rx(
                r"\b(?:congratulations|congrats|you\s+(?:have\s+)?won|winner|lucky\s+draw|lottery|jackpot|prize\s+money|cash\s+reward|mega\s+offer|gift\s+bonus)\b"
            ),
            _rx(r"\b(?:ovinondon|jitese|jitechen|jitecen|puroskar|bijoyi|lottery|winner\s+hoyechen)\b"),
            _rx(r"(?:অভিনন্দন|জিতেছে|জিতেছেন|লটারি|পুরস্কার|বিজয়ী|লাকি\s*ড্র|মেগা\s*অফার)"),
        ),
    ),
    Rule(
        id="double_money",
        kind="ask",
        category="fake_prize",
        weight=0.7,
        title_en="Offers to double your money",
        title_bn="টাকা দ্বিগুণ করার প্রস্তাব",
        why_en="Nobody can double money you send. This is one of the oldest mobile money scams in Bangladesh.",
        why_bn="পাঠানো টাকা কেউ দ্বিগুণ করে দিতে পারে না। এটি বাংলাদেশের সবচেয়ে পুরনো মোবাইল টাকার প্রতারণাগুলোর একটি।",
        patterns=(
            _rx(
                r"\b(?:double\s+(?:your\s+)?money|double\s+taka|taka\s+digun|digun\s+taka|double\s+back|100%\s+(?:guaranteed|sure|profit))"
            ),
            _rx(r"\b\d[\d,]*\s*(?:dile|pathale|invest\s+korle)\b[^.!?\n]{0,25}?\b\d[\d,]*\s*(?:hoy|hobe|paben|pabe)\b"),
            _rx(r"\b(?:\d+\s*(?:gun|guna|times)|triple|double)\s+(?:profit|lav|labh|lab|return)\b"),
            _rx(r"(?:দ্বিগুণ|ডাবল\s*টাকা)"),
        ),
    ),
    Rule(
        id="advance_fee",
        kind="ask",
        category="fake_prize",
        weight=0.6,
        title_en="Asks you to pay a fee to receive money",
        title_bn="টাকা পেতে আগে ফি দিতে বলা হয়েছে",
        why_en="Real prizes, refunds and government payments never ask for a processing, registration or verification fee first.",
        why_bn="আসল পুরস্কার, ফেরত বা সরকারি টাকা পেতে কখনো আগে প্রসেসিং, নিবন্ধন বা ভেরিফিকেশন ফি দিতে হয় না।",
        patterns=(
            _rx(
                r"\b(?:processing|registration|verification|delivery|activation|service|shipping|customs|clearance|tax|joining|release)\s+(?:fee|charge)s?\b"
            ),
            _rx(r"\bsecurity\s+deposit\b"),
            _rx(r"\bfee\b[^.!?\n]{0,20}?\b(?:bkash|nagad|rocket)\s*(?:korun|koren|kore\s+din|den|din)\b"),
            _rx(
                r"\b(?:pay|send)\s+(?:tk|taka|bdt)?\s*[\d,]+[^.!?\n]{0,30}?\b(?:to\s+(?:claim|receive|release|activate|unlock)|fee)\b"
            ),
            _rx(r"\b(?:fee|charge)\s+(?:diye|din|pathan|pathao|dite)\b"),
            _rx(
                r"ফি\s*(?:পাঠান|পাঠাও|দিন|দিয়ে|দিতে)|(?:প্রসেসিং\s*ফি|নিবন্ধন\s*ফি|রেজিস্ট্রেশন\s*ফি|ভেরিফিকেশন\s*ফি|ডেলিভারি\s*চার্জ|সামান্য\s*প্রসেসিং\s*ফি)"
            ),
        ),
    ),
    Rule(
        id="wrong_transfer_refund",
        category="wrong_transfer",
        weight=0.4,
        title_en="Says money was sent to you by mistake",
        title_bn="ভুল করে টাকা পাঠানোর গল্প বলা হয়েছে",
        why_en='Scammers send a fake "Cash In" SMS and then claim it was a mistake. Check your real balance in the app first.',
        why_bn='প্রতারকরা ভুয়া "ক্যাশ ইন" এসএমএস পাঠিয়ে বলে ভুল করে গেছে। আগে অ্যাপে আসল ব্যালেন্স দেখুন।',
        patterns=(
            _rx(
                r"\b(?:by\s+mistake|mistakenly|wrongly\s+sent|sent\s+wrongly|was\s+sent\s+wrongly|wrong\s+(?:number|transaction|transfer)|instead\s+of\s+mine|(?:made|sent)\s+in\s+error)\b"
            ),
            _rx(r"\b(?:vul\s+kore|bhul\s+kore|vulvoshoto|mistake\s+kore)\b"),
            _rx(r"(?:ভুল\s*করে|ভুলবশত)"),
        ),
    ),
    Rule(
        id="refund_request",
        kind="ask",
        category="wrong_transfer",
        weight=0.5,
        title_en="Asks you to send money back",
        title_bn="টাকা ফেরত পাঠাতে বলা হয়েছে",
        why_en="Never send money back yourself. If money really arrived by mistake, the sender can ask bKash, Nagad or Rocket to reverse it.",
        why_bn="নিজে কখনো টাকা ফেরত পাঠাবেন না। সত্যি ভুল করে টাকা এলে প্রেরক বিকাশ, নগদ বা রকেটের মাধ্যমে ফেরত নিতে পারবেন।",
        patterns=(
            _rx(
                r"\b(?:send\s+(?:it|the\s+(?:money|amount|same\s+amount))\s+back|send\s+back|return\s+(?:it|the\s+money)|please\s+refund|refund\s+to\s+the\s+same)\b"
            ),
            _rx(
                r"\b(?:ferot\s+(?:din|den|dite|pathan|pathale|na\s+dile|diben|diyen)|back\s+(?:koren|dite|den|din)|pathiye\s+den)\b"
            ),
            _rx(r"(?:ফেরত\s*(?:দিন|দেন|পাঠান|পাঠালে|না\s*দিলে|দিবেন)|সেন্ড\s*মানি\s*করে\s*(?:দিন|দেন|ফেরত))"),
        ),
    ),
    Rule(
        id="money_request",
        kind="ask",
        category="",
        weight=0.45,
        title_en="Asks you to send money",
        title_bn="টাকা পাঠাতে বলা হয়েছে",
        why_en="A message from someone you don't know that asks you to send money is the core of almost every SMS scam.",
        why_bn="অচেনা কেউ টাকা পাঠাতে বললে সেটাই প্রায় সব এসএমএস প্রতারণার মূল উদ্দেশ্য।",
        patterns=(
            _rx(r"\b(?:send|pay|transfer)\s+(?:me\s+)?(?:tk|taka|bdt)\s*[\d,]+"),
            _rx(
                r"\b[\d,]+\s*(?:tk|taka)\s+(?:bkash|nagad|rocket|send)\s*(?:korun|koren|kore\s+din|den|din|korte\s+hobe)\b"
            ),
            _rx(r"\b(?:taka|tk)\s+(?:pathan|pathiye\s+din|send\s+korun)\b"),
            _rx(r"টাকা\s*(?:পাঠান|পাঠাও|দিয়ে\s*মীমাংসা)"),
        ),
    ),
    Rule(
        id="govt_aid",
        category="govt_aid",
        weight=0.45,
        title_en="Claims to be a government allowance, grant or stipend",
        title_bn="সরকারি ভাতা, অনুদান বা উপবৃত্তির কথা বলা হয়েছে",
        why_en="Government allowances are paid through official lists and offices. They never ask for a fee, your PIN or a call to a personal number by SMS.",
        why_bn="সরকারি ভাতা অফিসিয়াল তালিকা ও অফিসের মাধ্যমে দেওয়া হয়। এসএমএসে কখনো ফি, পিন বা ব্যক্তিগত নম্বরে ফোন করতে বলা হয় না।",
        patterns=(
            _rx(
                r"\b(?:government|govt|prime\s+minister'?s?\s+office|ministry\s+of|relief\s+fund|allowance|stipend|grant\s+(?:is\s+)?approved|cash\s+support)\b"
            ),
            _rx(r"\b(?:sorkari|onudan|vata|bhata|upobritti|prodhanmontri\w*)\b"),
            _rx(r"(?:সরকারি|অনুদান|ভাতা|উপবৃত্তি|প্রধানমন্ত্রী|মন্ত্রণালয়|সহায়তা)"),
        ),
    ),
    Rule(
        id="identity_request",
        kind="ask",
        category="otp_theft",
        weight=0.35,
        title_en="Asks for your NID or personal details",
        title_bn="এনআইডি বা ব্যক্তিগত তথ্য চাওয়া হয়েছে",
        why_en="Your NID number and personal details can be used to open accounts or SIMs in your name. Never send them to an unknown number.",
        why_bn="আপনার এনআইডি নম্বর ও তথ্য দিয়ে আপনার নামে একাউন্ট বা সিম খোলা যায়। অচেনা নম্বরে কখনো পাঠাবেন না।",
        patterns=(
            _rx(r"\b(?:nid|national\s+id|card\s+details|card\s+number)\b"),
            _rx(r"(?:এনআইডি|জাতীয়\s*পরিচয়পত্র)"),
        ),
        requires=(_rx(rf"\b{GIVE_EN}\b|{GIVE_BN}|\b(?:with\s+your|submit|enter|update)\b|জমা\s*দিন"),),
    ),
    Rule(
        id="fake_app",
        kind="ask",
        category="malicious_link",
        weight=0.5,
        title_en="Asks you to install an app from a link",
        title_bn="লিংক থেকে অ্যাপ ইনস্টল করতে বলা হয়েছে",
        why_en="Apps from SMS links can steal your PIN and read your OTPs. Only install bKash, Nagad or Rocket from the Google Play Store or Apple App Store.",
        why_bn="এসএমএসের লিংক থেকে নামানো অ্যাপ আপনার পিন চুরি করতে ও ওটিপি পড়তে পারে। বিকাশ, নগদ বা রকেট শুধু প্লে স্টোর বা অ্যাপ স্টোর থেকে ইনস্টল করুন।",
        patterns=(
            _rx(r"\b(?:download|install|update)\b[^.!?\n]{0,35}?\b(?:app|apk|version)\b"),
            _rx(r"\b(?:app|apk)\b[^.!?\n]{0,20}?\b(?:download|install)\b"),
            _rx(r"\.apk\b"),
            _rx(r"(?:অ্যাপ|এপ)[^।!?\n]{0,25}?(?:ডাউনলোড|ইনস্টল)"),
        ),
    ),
    Rule(
        id="too_good_income",
        category="malicious_link",
        weight=0.4,
        title_en="Promises easy income, free data or a viral video",
        title_bn="সহজ আয়, ফ্রি ইন্টারনেট বা ভাইরাল ভিডিওর লোভ",
        why_en='"Earn from home", "free 50GB" and "shocking video" are classic bait to get you to open a harmful link.',
        why_bn='"ঘরে বসে আয়", "ফ্রি ৫০ জিবি" বা "ভাইরাল ভিডিও" হলো ক্ষতিকর লিংকে ঢোকানোর পুরনো ফাঁদ।',
        patterns=(
            _rx(
                r"\b(?:earn\s+(?:tk|taka)?\s*[\d,]*\s*(?:daily|per\s+day|from\s+home)|free\s+\d+\s*gb|shocking\s+video|going\s+viral|share\s+with\s+\d+\s+friends)\b"
            ),
            _rx(r"\b(?:ghore\s+bose|protidin\s+[\d,]+\s*(?:tk|taka)?\s*income|free\s+\d+\s*gb)\b"),
            _rx(r"(?:ঘরে\s*বসে|প্রতিদিন\s*[\d,০-৯]+\s*টাকা\s*আয়|ফ্রি\s*[\d০-৯]+\s*জিবি|ভাইরাল\s*ভিডিও)"),
        ),
    ),
)

# ---------------------------------------------------------------------------
# Link analysis (handled in code, not as a plain regex rule)
# ---------------------------------------------------------------------------

OFFICIAL_DOMAINS = (
    "bkash.com",
    "bka.sh",
    "nagad.com.bd",
    "dutchbanglabank.com",
    "rocket.com.bd",
    "bb.org.bd",
    "gov.bd",
    "bracbank.com",
    "ebl.com.bd",
    "citybankplc.com",
    "islamibankbd.com",
    "sonalibank.com.bd",
    "grameenphone.com",
    "robi.com.bd",
    "banglalink.net",
    "teletalk.com.bd",
    "play.google.com",
    "apps.apple.com",
    "daraz.com.bd",
    "pathao.com",
    "foodpanda.com.bd",
)
SHORTENERS = (
    "bit.ly",
    "tinyurl.com",
    "cutt.ly",
    "rb.gy",
    "t.co",
    "is.gd",
    "shorturl.at",
    "goo.gl",
    "ow.ly",
    "tiny.cc",
    "s.id",
    "rebrand.ly",
    "t.ly",
    "bitly.com",
)
CHEAP_TLDS = (".xyz", ".top", ".online", ".site", ".info", ".live", ".click", ".link", ".shop", ".icu", ".buzz", ".cc")
BRAND_WORDS = (
    "bkash",
    "b-kash",
    "bikash",
    "nagad",
    "rocket",
    "dbbl",
    "dutchbangla",
    "upay",
    "bangladeshbank",
    "gov",
    "sorkari",
    "vata",
)

LINK_TEXT = {
    "shortener": (
        "Uses a link shortener that hides the real website",
        "লিংক শর্টনার দিয়ে আসল ওয়েবসাইট লুকানো হয়েছে",
        "Shortened links hide where they lead. Official bKash, Nagad and bank messages link to their own website.",
        "শর্ট লিংকে আসল ঠিকানা লুকানো থাকে। অফিসিয়াল বিকাশ, নগদ বা ব্যাংকের মেসেজে তাদের নিজের ওয়েবসাইটের লিংক থাকে।",
        0.6,
    ),
    "lookalike": (
        "Link pretends to be bKash, Nagad, a bank or the government",
        "লিংকটি বিকাশ, নগদ, ব্যাংক বা সরকারের নকল",
        "The website name copies a trusted brand but is not its real domain. Fake login pages like this steal PINs.",
        "ওয়েবসাইটের নামে বিশ্বস্ত ব্র্যান্ডের নাম আছে কিন্তু এটি আসল ডোমেইন নয়। এ ধরনের নকল পেজ পিন চুরি করে।",
        0.75,
    ),
    "ip": (
        "Link points to a raw IP address",
        "লিংকটি সরাসরি একটি আইপি ঠিকানা",
        "Real companies never send links made only of numbers. This is a common way to hide a malicious server.",
        "আসল প্রতিষ্ঠান কখনো শুধু সংখ্যা দিয়ে তৈরি লিংক পাঠায় না। ক্ষতিকর সার্ভার লুকানোর এটি একটি সাধারণ কৌশল।",
        0.7,
    ),
    "apk": (
        "Link downloads an APK app file",
        "লিংকে একটি এপিকে অ্যাপ ফাইল আছে",
        "An .apk file installs an app outside the Play Store. Fake banking apps like this can read your SMS and steal OTPs.",
        "এপিকে ফাইল প্লে স্টোরের বাইরে থেকে অ্যাপ বসায়। এ ধরনের ভুয়া অ্যাপ আপনার এসএমএস পড়ে ওটিপি চুরি করতে পারে।",
        0.8,
    ),
    "cheap_tld": (
        "Link uses a cheap, throwaway domain",
        "লিংকে সস্তা ও অস্থায়ী ডোমেইন ব্যবহার করা হয়েছে",
        "Domains ending in .xyz, .top, .online and similar are cheap to buy and popular with phishing sites.",
        ".xyz, .top, .online এর মতো ডোমেইন সস্তায় কেনা যায় এবং ফিশিং সাইটে বেশি ব্যবহার হয়।",
        0.5,
    ),
    "insecure": (
        "Link does not use a secure https connection",
        "লিংকে নিরাপদ https সংযোগ নেই",
        "Pages without https can be tampered with, and real payment sites always use https.",
        "https ছাড়া পেজে তথ্য চুরি হতে পারে। আসল পেমেন্ট সাইট সবসময় https ব্যবহার করে।",
        0.25,
    ),
    "unknown": (
        "Contains a link to a website that is not an official one",
        "অফিসিয়াল নয় এমন একটি ওয়েবসাইটের লিংক আছে",
        "The link is not on a known official domain. Do not open it or enter any details there.",
        "লিংকটি পরিচিত কোনো অফিসিয়াল ডোমেইনের নয়। এটি খুলবেন না বা কোনো তথ্য দেবেন না।",
        0.3,
    ),
}


@dataclass
class LinkFinding:
    kind: str
    match: Match
    host: str


def _host_of(raw: str) -> str:
    candidate = raw if "://" in raw else f"http://{raw}"
    try:
        host = urlsplit(candidate).hostname or ""
    except ValueError:
        host = ""
    return host.lower().strip(".")


def _is_official(host: str) -> bool:
    return any(host == d or host.endswith("." + d) for d in OFFICIAL_DOMAINS)


def analyze_links(text: str) -> tuple[list[LinkFinding], list[Match]]:
    """Return (risky link findings, official links)."""
    findings: list[LinkFinding] = []
    official: list[Match] = []
    for m in URL_RE.finditer(text):
        raw = m.group(0).rstrip(".,!?)")
        match = Match(m.start(), m.start() + len(raw), raw)
        host = _host_of(raw)
        if not host:
            continue
        if _is_official(host):
            official.append(match)
            continue
        flat = host.replace("-", "").replace(".", "")
        if re.fullmatch(r"(?:\d{1,3}\.){3}\d{1,3}", host):
            kind = "ip"
        elif raw.lower().split("?")[0].endswith(".apk") or "/apk" in raw.lower():
            kind = "apk"
        elif host in SHORTENERS:
            kind = "shortener"
        elif any(b in flat for b in BRAND_WORDS):
            kind = "lookalike"
        elif host.endswith(CHEAP_TLDS):
            kind = "cheap_tld"
        elif raw.lower().startswith("http://"):
            kind = "insecure"
        else:
            kind = "unknown"
        findings.append(LinkFinding(kind=kind, match=match, host=host))
    return findings, official


# ---------------------------------------------------------------------------
# Safety signals: things genuine messages contain
# ---------------------------------------------------------------------------

SAFE_SIGNALS = (
    (
        "never_share_warning",
        0.55,
        (
            _rx(r"\b(?:never|do\s*not|don'?t)\s+(?:share|disclose|give)\b[^.!?\n]{0,30}?\b(?:code|otp|pin|anyone)\b"),
            _rx(r"\b(?:will\s+)?never\s+ask\s+for\s+your\s+(?:pin|otp|code|password)"),
            _rx(r"(?:কাউকে|কারো\s*সাথে)\s*(?:দিবেন|দেবেন|বলবেন|শেয়ার\s*করবেন)\s*না"),
            _rx(r"কখনো\s*আপনার\s*পিন"),
        ),
    ),
    ("transaction_receipt", 0.3, (_rx(r"\b(?:trxid|txnid|trx\s*id|txn\s*id|transaction\s*id)\s*:?\s*[a-z0-9]{6,}"),)),
    (
        "balance_line",
        0.15,
        (
            _rx(r"\b(?:balance|avl\s*bal|available\s*balance)\s*:?\s*(?:tk|bdt)\s*[\d,]+"),
            _rx(r"ব্যালেন্স\s*[\d,০-৯]+"),
        ),
    ),
)


@dataclass
class RuleResult:
    hits: list[RuleHit]
    link_findings: list[LinkFinding]
    official_links: list[Match]
    safe_signals: list[str]
    personal_numbers: list[Match]


NEG_BEFORE = _rx(r"(?:never|do\s*not|don'?t|not|kauke|কাউকে|কারো\s*সাথে|কখনো|কখনই)\W*(?:\w+\W+){0,2}$")
NEG_AFTER = _rx(r"^\W*(?:with\s+anyone|to\s+anyone|না|na\b|diben\s+na|korben\s+na)")


def _negated(text: str, start: int, end: int) -> bool:
    """True when the phrase is a warning ("never share your PIN") not a request."""
    return bool(NEG_BEFORE.search(text[max(0, start - 30) : start]) or NEG_AFTER.search(text[end : end + 20]))


def run_rules(text: str) -> RuleResult:
    """Run every rule over ``text`` and return what fired."""
    work = to_ascii_digits(text)  # same length as text, so spans still line up
    hits: list[RuleHit] = []

    for rule in RULES:
        if rule.requires and not any(r.search(work) for r in rule.requires):
            continue
        matches: list[Match] = []
        for pattern in rule.patterns:
            for m in pattern.finditer(work):
                if rule.negatable and _negated(work, m.start(), m.end()):
                    continue
                matches.append(Match(m.start(), m.end(), text[m.start() : m.end()]))
        if matches:
            hits.append(RuleHit(rule=rule, matches=_merge(matches, text), weight=rule.weight))

    link_findings, official_links = analyze_links(work)
    for finding in link_findings:
        finding.match.text = text[finding.match.start : finding.match.end]
    for m in official_links:
        m.text = text[m.start : m.end]

    safe = [name for name, _w, patterns in SAFE_SIGNALS if any(p.search(work) for p in patterns)]
    numbers = [Match(m.start(), m.end(), text[m.start() : m.end()]) for m in PHONE_RE.finditer(work)]
    return RuleResult(
        hits=hits,
        link_findings=link_findings,
        official_links=official_links,
        safe_signals=safe,
        personal_numbers=numbers,
    )


def safe_signal_weight(name: str) -> float:
    for signal, weight, _ in SAFE_SIGNALS:
        if signal == name:
            return weight
    return 0.0


def _merge(matches: list[Match], source: str) -> list[Match]:
    """Join overlapping spans so a phrase is highlighted once."""
    spans = sorted((m.start, m.end) for m in matches)
    merged: list[list[int]] = []
    for start, end in spans:
        if merged and start <= merged[-1][1]:
            merged[-1][1] = max(merged[-1][1], end)
        else:
            merged.append([start, end])
    return [Match(start, end, source[start:end]) for start, end in merged]
