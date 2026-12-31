"""Human readable names, advice and helplines for every scam category."""

from __future__ import annotations

CATEGORIES: dict[str, dict[str, str]] = {
    "fake_prize": {"en": "Fake Prize / Lottery", "bn": "ভুয়া পুরস্কার / লটারি"},
    "otp_theft": {"en": "OTP / PIN Theft", "bn": "ওটিপি / পিন চুরি"},
    "wrong_transfer": {"en": "Fake Cash-In / Wrong Transfer", "bn": "ভুয়া ক্যাশ-ইন / ভুল ট্রান্সফার"},
    "account_block": {"en": "Urgent Account Block Threat", "bn": "একাউন্ট বন্ধের হুমকি"},
    "malicious_link": {"en": "Malicious Link / Fake App", "bn": "ক্ষতিকর লিংক / ভুয়া অ্যাপ"},
    "govt_aid": {"en": "Fake Govt Aid / Stipend", "bn": "ভুয়া সরকারি ভাতা / উপবৃত্তি"},
    "legitimate": {"en": "Legitimate", "bn": "বৈধ মেসেজ"},
    "promotional": {"en": "Promotional offer", "bn": "প্রচারমূলক অফার"},
    "unclear": {"en": "Unclear, take care", "bn": "অস্পষ্ট, সাবধান থাকুন"},
}

VERDICTS = {
    "SAFE": {"en": "Safe", "bn": "নিরাপদ"},
    "SUSPICIOUS": {"en": "Suspicious", "bn": "সন্দেহজনক"},
    "SCAM": {"en": "Scam", "bn": "প্রতারণা"},
}

HELPLINES = {
    "bkash": {"name": "bKash", "name_bn": "বিকাশ", "number": "16247"},
    "nagad": {"name": "Nagad", "name_bn": "নগদ", "number": "16167"},
    "rocket": {"name": "Rocket", "name_bn": "রকেট", "number": "16216"},
    "bangladesh_bank": {"name": "Bangladesh Bank", "name_bn": "বাংলাদেশ ব্যাংক", "number": "16236"},
    "emergency": {"name": "National Emergency", "name_bn": "জাতীয় জরুরি সেবা", "number": "999"},
}

COMMON_ADVICE = {
    "en": [
        "Do not reply, call back or send money to the number in this SMS.",
        "Never share your PIN or OTP with anyone, not even someone who says they are from the company.",
    ],
    "bn": [
        "এই এসএমএসের নম্বরে রিপ্লাই, কল বা টাকা পাঠাবেন না।",
        "কাউকে আপনার পিন বা ওটিপি দেবেন না, কোম্পানির লোক বললেও না।",
    ],
}

ADVICE: dict[str, dict[str, list[str]]] = {
    "fake_prize": {
        "en": [
            "You did not win anything. Delete the message and block the sender.",
            'Never pay a "processing fee" to claim a prize.',
        ],
        "bn": ["আপনি কিছুই জেতেননি। মেসেজটি মুছে দিন ও প্রেরককে ব্লক করুন।", 'পুরস্কার পেতে কখনো "প্রসেসিং ফি" দেবেন না।'],
    },
    "otp_theft": {
        "en": [
            "If you already shared a PIN or OTP, change your PIN in the app right now and call your provider's hotline.",
            "A real company only sends you a code. It never asks you to read it back.",
        ],
        "bn": [
            "পিন বা ওটিপি দিয়ে থাকলে এখনই অ্যাপে পিন বদলান এবং হটলাইনে ফোন করুন।",
            "আসল কোম্পানি শুধু কোড পাঠায়, কখনো সেটি জানতে চায় না।",
        ],
    },
    "wrong_transfer": {
        "en": [
            "Open your bKash, Nagad or Rocket app and check your real balance before doing anything.",
            "If money really arrived by mistake, tell the sender to contact the official hotline to reverse it. Do not send it yourself.",
        ],
        "bn": [
            "কিছু করার আগে বিকাশ, নগদ বা রকেট অ্যাপে আসল ব্যালেন্স দেখে নিন।",
            "সত্যি ভুল করে টাকা এলে প্রেরককে হটলাইনে যোগাযোগ করে ফেরত নিতে বলুন, নিজে পাঠাবেন না।",
        ],
    },
    "account_block": {
        "en": [
            "Your account is not blocked because of an SMS. Check it yourself in the official app.",
            "If you are worried, call the official hotline printed on the company's website.",
        ],
        "bn": [
            "এসএমএসের কারণে আপনার একাউন্ট বন্ধ হয় না। অফিসিয়াল অ্যাপে নিজে যাচাই করুন।",
            "চিন্তা হলে কোম্পানির ওয়েবসাইটে দেওয়া অফিসিয়াল হটলাইনে ফোন করুন।",
        ],
    },
    "malicious_link": {
        "en": [
            "Do not open the link. If you already did, do not enter any PIN, password or card details.",
            "Uninstall any app you installed from the link and only use apps from the Play Store or App Store.",
        ],
        "bn": [
            "লিংকটি খুলবেন না। খুলে থাকলে কোনো পিন, পাসওয়ার্ড বা কার্ডের তথ্য দেবেন না।",
            "লিংক থেকে কোনো অ্যাপ ইনস্টল করে থাকলে মুছে ফেলুন। শুধু প্লে স্টোর বা অ্যাপ স্টোরের অ্যাপ ব্যবহার করুন।",
        ],
    },
    "govt_aid": {
        "en": [
            "Government allowances never ask for a fee or your PIN by SMS. Check with your local Upazila office.",
            "Report the number to Bangladesh Bank's helpline 16236.",
        ],
        "bn": [
            "সরকারি ভাতার জন্য এসএমএসে কখনো ফি বা পিন চাওয়া হয় না। স্থানীয় উপজেলা অফিসে যাচাই করুন।",
            "নম্বরটি বাংলাদেশ ব্যাংকের হেল্পলাইন ১৬২৩৬ এ জানান।",
        ],
    },
    "legitimate": {
        "en": ["This looks like a normal message. Still, never share a PIN or OTP, even with people you know."],
        "bn": ["এটি সাধারণ মেসেজ মনে হচ্ছে। তবুও পিন বা ওটিপি কাউকে দেবেন না, পরিচিত হলেও না।"],
    },
    "promotional": {
        "en": [
            "This looks like an ordinary offer. Use it only through the company's own app or official website, "
            "never through a link from an unknown number."
        ],
        "bn": [
            "এটি সাধারণ অফার মনে হচ্ছে। অফারটি শুধু কোম্পানির নিজস্ব অ্যাপ বা অফিসিয়াল ওয়েবসাইট থেকে নিন, অচেনা নম্বরের লিংক থেকে নয়।"
        ],
    },
    "unclear": {
        "en": [
            "Do not call back, reply or open links until you know who sent this.",
            "If it mentions an account or a payment, check it in the official app instead.",
        ],
        "bn": [
            "কে পাঠিয়েছে না জানা পর্যন্ত কল ব্যাক, রিপ্লাই বা লিংক খুলবেন না।",
            "একাউন্ট বা পেমেন্টের কথা থাকলে অফিসিয়াল অ্যাপে যাচাই করুন।",
        ],
    },
}

SUSPICIOUS_ADVICE = {
    "en": "Be careful. Verify through the official app or hotline before you act on this message.",
    "bn": "সাবধান থাকুন। এই মেসেজ অনুযায়ী কিছু করার আগে অফিসিয়াল অ্যাপ বা হটলাইনে যাচাই করুন।",
}

DISCLAIMER = {
    "en": "This is an AI-assisted check, not a guarantee. When in doubt, call the official helpline.",
    "bn": "এটি এআই-সহায়ক যাচাই, নিশ্চয়তা নয়। সন্দেহ হলে অফিসিয়াল হেল্পলাইনে ফোন করুন।",
}

PRIVACY_NOTE = {
    "en": "Your message was analyzed in memory and was not stored on the server.",
    "bn": "আপনার মেসেজটি শুধু মেমোরিতে বিশ্লেষণ করা হয়েছে, সার্ভারে সংরক্ষণ করা হয়নি।",
}

SAVED_PRIVACY_NOTE = {
    "en": "A copy with phone numbers, codes, ids and link paths masked was saved to your history. "
    "You can delete it at any time.",
    "bn": "ফোন নম্বর, কোড, আইডি ও লিংকের অংশ লুকিয়ে একটি কপি আপনার হিস্ট্রিতে রাখা হয়েছে। যেকোনো সময় মুছে দিতে পারেন।",
}
