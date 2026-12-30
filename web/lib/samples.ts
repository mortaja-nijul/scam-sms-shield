// One-click test messages: scams, a suspicious offer, a promotion and genuine
// notices, in Bangla, English and Banglish. Phone numbers are dummy values.
export type SampleKind = "scam" | "suspicious" | "safe";

export interface Sample {
  id: string;
  label: string;
  kind: SampleKind;
  text: string;
}

export const SAMPLES: Sample[] = [
  {
    id: "bl-prize-link",
    label: "Prize with a link (Banglish)",
    kind: "scam",
    text: "Congratulations! Apni 50,000 taka bKash prize jitsechen. Claim korte ei link e jan: example-suspicious-link.com",
  },
  {
    id: "bn-prize-fee",
    label: "Lottery fee (Bangla)",
    kind: "scam",
    text: "অভিনন্দন! আপনার বিকাশ নম্বরটি নববর্ষ লাকি ড্র তে ৫০,০০০ টাকা জিতেছে। পুরস্কার পেতে ৫০০ টাকা প্রসেসিং ফি পাঠান 01812345678 নম্বরে।",
  },
  {
    id: "en-otp",
    label: "OTP request (English)",
    kind: "scam",
    text: "Dear customer, this is Nagad customer care. Your account needs verification today. Please tell us the 6 digit code we just sent to your phone to avoid suspension.",
  },
  {
    id: "bl-wrong-transfer",
    label: "Wrong transfer (Banglish)",
    kind: "scam",
    text: "Bhai vul kore apnar bKash e 4,500 taka chole geche. Ammu hospital e, plz taka ta 01711111111 e ferot den.",
  },
  {
    id: "en-block-link",
    label: "Account block link (English)",
    kind: "scam",
    text: "URGENT: Your bKash account will be blocked within 24 hours due to incomplete KYC. Verify now: http://bkash-kyc-update.xyz/login",
  },
  {
    id: "en-loan",
    label: "Instant loan offer (English)",
    kind: "suspicious",
    text: "Instant loan up to Tk 50,000 without documents. WhatsApp 01711111111 for details.",
  },
  {
    id: "en-real-otp",
    label: "Real bKash OTP",
    kind: "safe",
    text: "Your bKash verification code is 482910. Never share this code with anyone. bKash will never ask for your PIN or verification code.",
  },
  {
    id: "en-real-nagad",
    label: "Real Nagad money received",
    kind: "safe",
    text: "Money Received. Amount: Tk 2,500.00 Sender: 01700000000 Ref: tuition TxnID: 7HD2K9LQ4M Balance: Tk 6,840.50 29/12/2026 18:20",
  },
];
