// Content for the Learn page. Every example message is made up, and every
// phone number in it is a dummy value.
export interface Topic {
  id: string;
  title: string;
  titleBn: string;
  summary: string;
  howItWorks: string[];
  example: string;
  redFlags: string[];
  whatToDo: string[];
}

export const TOPICS: Topic[] = [
  {
    id: "bkash",
    title: "How bKash scams work",
    titleBn: "বিকাশ প্রতারণা যেভাবে হয়",
    summary:
      "Scammers send SMS that look like bKash alerts, then call or message to get your PIN, your OTP, or money.",
    howItWorks: [
      "A message says your account will be blocked, or that you won cashback, and gives a personal mobile number to call.",
      "The caller says they are from bKash customer care and asks for the code that bKash just sent you.",
      "With that code and your PIN they can log in to your account and send your money out.",
    ],
    example:
      "bKash: Apnar account 30 minute er moddhe block hoye jabe. Ekhoni 01811111111 number e call korun.",
    redFlags: [
      "Real bKash alerts come from the name bKash, not from a personal 01 number.",
      "bKash never asks for your PIN or verification code, by SMS or on a call.",
      "Short deadlines like 30 minutes are there to stop you from thinking.",
    ],
    whatToDo: [
      "Do not call the number in the SMS. Call bKash on 16247 from the number on its card or app.",
      "If you shared a code or PIN, call 16247 at once and ask them to lock the account.",
    ],
  },
  {
    id: "nagad",
    title: "How Nagad scams work",
    titleBn: "নগদ প্রতারণা যেভাবে হয়",
    summary:
      "Fake Nagad messages offer bonuses, government allowances or a new app, and lead to a fee, a code or a fake download.",
    howItWorks: [
      "A message says an allowance or stipend is waiting in your Nagad account and only needs a small fee to release.",
      'Another asks you to install a "new Nagad app" from a link, which is a fake app that steals your login.',
      "Some say money was sent to you by mistake and ask you to send it back to a different number.",
    ],
    example: "নগদ: আপনার সরকারি ভাতার ৮,০০০ টাকা আটকে আছে। ছাড় করাতে ২০০ টাকা ফি পাঠান 01900000000 নম্বরে।",
    redFlags: [
      "Government payments never ask you to pay a fee first.",
      "Apps come from Google Play or the App Store, never from a link ending in .apk.",
      "If money really came by mistake, the sender can ask Nagad to sort it out. You never need to send it to a number someone gives you.",
    ],
    whatToDo: [
      "Check your balance in the real Nagad app before you believe any message about money.",
      "Report the number to Nagad on 16167.",
    ],
  },
  {
    id: "otp",
    title: "How OTP theft happens",
    titleBn: "ওটিপি চুরি যেভাবে হয়",
    summary:
      "An OTP (one-time code) is the key to your account for a few minutes. Every OTP scam is a trick to make you read it out.",
    howItWorks: [
      "The scammer starts a login or a PIN reset on your account, which makes the real service send you an OTP.",
      "At the same moment they call or SMS you with a story: a prize, a refund, a verification, an account problem.",
      "When you tell them the code, they finish the login and take over the account.",
    ],
    example:
      "Dear customer, this is Rocket support. Please tell us the 6 digit code we just sent to your phone to avoid suspension.",
    redFlags: [
      "Any person who asks for a code you just received is trying to steal it.",
      'A real OTP SMS itself says "do not share this code". That message is safe; the person asking for it is not.',
    ],
    whatToDo: [
      "Never read an OTP to anyone, not even someone who says they are from the company.",
      "If you shared one, change your PIN in the app and call the helpline at once.",
    ],
  },
  {
    id: "phishing",
    title: "How phishing links work",
    titleBn: "ফিশিং লিংক যেভাবে কাজ করে",
    summary:
      "A phishing link opens a page that copies a real login page. Whatever you type there goes to the scammer.",
    howItWorks: [
      'The SMS says your account is on hold or your KYC is incomplete and gives a link to "verify".',
      "The link uses a name that looks right, like bkash-kyc-update.xyz or nagad.com.secure-login.online.",
      "The page asks for your number, PIN and OTP, then uses them on the real service.",
    ],
    example:
      "URGENT: Your DBBL account is on hold. Login to restore access: http://dbbl-verify-login.xyz/secure",
    redFlags: [
      "The real site is the name just before the first single slash. In nagad.com.secure-login.online/ that is secure-login.online, not nagad.com.",
      "Cheap endings like .xyz, .top or .online, link shorteners and raw number addresses are common in scams.",
      "Pages that start with http:// instead of https:// are not secure.",
    ],
    whatToDo: [
      "Do not open links in unexpected SMS. Type the company's address yourself or open its app.",
      "If you entered details on such a page, call the bank or wallet helpline right away.",
    ],
  },
  {
    id: "prize",
    title: "How to spot fake prize messages",
    titleBn: "ভুয়া পুরস্কারের মেসেজ চেনার উপায়",
    summary:
      "You cannot win a draw you never entered. Fake prize SMS always end with a fee, a code or a link.",
    howItWorks: [
      "The message says your number won cash, a phone or a bike in a lucky draw.",
      "To claim it you must pay a processing fee, give an OTP, or fill in a form on a link.",
      "Once you pay, the scammer asks for more fees, or simply disappears.",
    ],
    example:
      "অভিনন্দন! আপনার নম্বরটি লাকি ড্র তে ৫০,০০০ টাকা জিতেছে। পুরস্কার পেতে ৫০০ টাকা প্রসেসিং ফি পাঠান 01812345678 নম্বরে।",
    redFlags: [
      "A prize that needs a payment first is never a prize.",
      'Words like "Congratulations", "lucky draw" and "claim now" from an unknown number.',
    ],
    whatToDo: ["Delete the message and block the sender.", "Never pay any fee to receive money."],
  },
  {
    id: "protect",
    title: "How to protect your accounts",
    titleBn: "আপনার অ্যাকাউন্ট সুরক্ষিত রাখার উপায়",
    summary: "A few habits stop almost every SMS scam before it starts.",
    howItWorks: [
      "Keep your PIN to yourself, and change it if anyone else might know it.",
      "Use the official app to check your balance and any transfer before you believe an SMS about it.",
      "Lock your phone, and do not let others use the app on it.",
    ],
    example: "Your bKash verification code is 482910. Never share this code with anyone.",
    redFlags: [
      "This example is a genuine OTP. It is safe to receive. The danger is only when someone asks you for it.",
    ],
    whatToDo: [
      "Save the helplines: bKash 16247, Nagad 16167, Rocket 16216, Bangladesh Bank 16236, emergency 999.",
      "Tell family members about these tricks, so they know what to look for.",
    ],
  },
];
