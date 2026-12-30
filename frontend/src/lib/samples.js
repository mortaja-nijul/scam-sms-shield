// One-click test messages. Six scams and two genuine messages, in Bangla,
// English and Banglish. Phone numbers are dummy placeholders.
export const SAMPLES = [
  {
    id: 'bn-prize',
    label: { en: 'Lottery prize (Bangla)', bn: 'লটারি পুরস্কার (বাংলা)' },
    kind: 'scam',
    text: 'অভিনন্দন! আপনার বিকাশ নম্বরটি নববর্ষ লাকি ড্র তে ৫০,০০০ টাকা জিতেছে। পুরস্কার পেতে ৫০০ টাকা প্রসেসিং ফি পাঠান 01812345678 নম্বরে।',
  },
  {
    id: 'en-otp',
    label: { en: 'OTP request (English)', bn: 'ওটিপি চাওয়া (ইংরেজি)' },
    kind: 'scam',
    text: 'Dear customer, this is Nagad customer care. Your account needs verification today. Please tell us the 6 digit code we just sent to your phone to avoid suspension.',
  },
  {
    id: 'bl-wrong',
    label: { en: 'Wrong transfer (Banglish)', bn: 'ভুল ট্রান্সফার (বাংলিশ)' },
    kind: 'scam',
    text: 'Bhai vul kore apnar bKash e 4,500 taka chole geche. Ammu hospital e, plz taka ta 01711111111 e ferot den.',
  },
  {
    id: 'en-link',
    label: { en: 'Account block link (English)', bn: 'একাউন্ট ব্লক লিংক (ইংরেজি)' },
    kind: 'scam',
    text: 'URGENT: Your bKash account will be blocked within 24 hours due to incomplete KYC. Verify now: http://bkash-kyc-update.xyz/login',
  },
  {
    id: 'bn-govt',
    label: { en: 'Fake stipend (Bangla)', bn: 'ভুয়া উপবৃত্তি (বাংলা)' },
    kind: 'scam',
    text: 'প্রিয় শিক্ষার্থী, তোমার উপবৃত্তির ১২,০০০ টাকা প্রস্তুত। টাকা ছাড় করাতে ৩০০ টাকা ভেরিফিকেশন ফি পাঠাও 01900112233 নম্বরে।',
  },
  {
    id: 'bl-app',
    label: { en: 'Fake app (Banglish)', bn: 'ভুয়া অ্যাপ (বাংলিশ)' },
    kind: 'scam',
    text: 'Nagad er notun app install korun ar 500 tk cashback nin! Ekhoni download korun: nagad-bonus.site/nagad.apk',
  },
  {
    id: 'en-genuine-otp',
    label: { en: 'Real bKash OTP', bn: 'আসল বিকাশ ওটিপি' },
    kind: 'safe',
    text: 'Your bKash verification code is 482910. Never share this code with anyone. bKash will never ask for your PIN or verification code.',
  },
  {
    id: 'en-genuine-nagad',
    label: { en: 'Real Nagad money received', bn: 'আসল নগদ টাকা প্রাপ্তি' },
    kind: 'safe',
    text: 'Money Received. Amount: Tk 2,500.00 Sender: 01700000000 Ref: tuition TxnID: 7HD2K9LQ4M Balance: Tk 6,840.50 29/12/2026 18:20',
  },
]
