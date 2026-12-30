import { motion } from 'motion/react'
import { ArrowRight, ShieldCheck } from 'lucide-react'
import Helplines from '../components/Helplines'
import { useApp } from '../context/AppContext'
import { navigate } from '../lib/router'

const HELPLINES = [
  { id: 'bkash', name: 'bKash', name_bn: 'বিকাশ', number: '16247' },
  { id: 'nagad', name: 'Nagad', name_bn: 'নগদ', number: '16167' },
  { id: 'rocket', name: 'Rocket', name_bn: 'রকেট', number: '16216' },
  { id: 'bangladesh_bank', name: 'Bangladesh Bank', name_bn: 'বাংলাদেশ ব্যাংক', number: '16236' },
  { id: 'emergency', name: 'National Emergency', name_bn: 'জাতীয় জরুরি সেবা', number: '999' },
]

const SCAMS = [
  {
    id: 'otp',
    title: { en: 'OTP / PIN theft', bn: 'ওটিপি / পিন চুরি' },
    flags: {
      en: ['Someone asks for the code that was just sent to you', 'They say they are from the office or customer care', 'They call from an ordinary 01X number'],
      bn: ['সদ্য আসা কোডটি কেউ জানতে চাইছে', 'নিজেকে অফিস বা কাস্টমার কেয়ারের লোক বলছে', 'সাধারণ ০১X নম্বর থেকে ফোন করছে'],
    },
    example: { en: '"Bhai, vul kore code chole gese, code ta ektu bolen."', bn: '"ভাই, ভুল করে কোড চলে গেছে, কোডটা একটু বলেন।"' },
    action: { en: 'Never read a code out to anyone. If you did, change your PIN in the app now.', bn: 'কখনো কাউকে কোড বলবেন না। বলে থাকলে এখনই অ্যাপে পিন বদলান।' },
  },
  {
    id: 'prize',
    title: { en: 'Fake prize or lottery', bn: 'ভুয়া পুরস্কার বা লটারি' },
    flags: {
      en: ['You "won" a draw you never entered', 'You must pay a fee first to get the prize', 'Promises to double your money'],
      bn: ['যে ড্রতে অংশ নেননি সেখানে "জিতেছেন"', 'পুরস্কার পেতে আগে ফি দিতে হবে', 'টাকা দ্বিগুণ করার প্রতিশ্রুতি'],
    },
    example: { en: '"Congratulations! You won Tk 50,000. Send Tk 500 processing fee to claim."', bn: '"অভিনন্দন! আপনি ৫০,০০০ টাকা জিতেছেন। পেতে ৫০০ টাকা ফি পাঠান।"' },
    action: { en: 'Delete it. Real prizes never ask you to pay to receive them.', bn: 'মেসেজটি মুছে দিন। আসল পুরস্কারে টাকা দিতে হয় না।' },
  },
  {
    id: 'wrong',
    title: { en: 'Fake cash-in or wrong transfer', bn: 'ভুয়া ক্যাশ-ইন বা ভুল ট্রান্সফার' },
    flags: {
      en: ['An SMS says money arrived, then someone begs for it back', 'The "Cash In" SMS comes from a normal number, not bKash or NAGAD', 'Your real balance did not change'],
      bn: ['টাকা এসেছে বলে এসএমএস, তারপর ফেরত চাওয়া', '"ক্যাশ ইন" এসএমএস বিকাশ বা নগদ নয়, সাধারণ নম্বর থেকে এসেছে', 'আসল ব্যালেন্স বাড়েনি'],
    },
    example: { en: '"Apu, ammu vul kore 4,500 taka pathaise, plz ferot den."', bn: '"আপু, আম্মু ভুল করে ৪,৫০০ টাকা পাঠিয়েছে, প্লিজ ফেরত দিন।"' },
    action: { en: 'Check the balance in your app. If money really came, the sender can ask the company to reverse it.', bn: 'অ্যাপে ব্যালেন্স দেখুন। সত্যি টাকা এলে প্রেরক কোম্পানির মাধ্যমে ফেরত নিতে পারবেন।' },
  },
  {
    id: 'block',
    title: { en: 'Account block threat', bn: 'একাউন্ট বন্ধের হুমকি' },
    flags: {
      en: ['"Your account will be blocked in 30 minutes"', 'Asks you to call a number or open a link to fix it', 'Mentions KYC or NID verification by SMS'],
      bn: ['"৩০ মিনিটের মধ্যে একাউন্ট বন্ধ হয়ে যাবে"', 'ঠিক করতে নম্বরে ফোন বা লিংকে যেতে বলে', 'এসএমএসে কেওয়াইসি বা এনআইডি যাচাইয়ের কথা'],
    },
    example: { en: '"URGENT: your wallet will be blocked within 24 hours. Verify now."', bn: '"জরুরি: ২৪ ঘণ্টার মধ্যে আপনার একাউন্ট ব্লক হয়ে যাবে। এখনই ভেরিফাই করুন।"' },
    action: { en: 'Open the official app yourself. If something is wrong, it will show there.', bn: 'নিজে অফিসিয়াল অ্যাপ খুলে দেখুন। সমস্যা থাকলে সেখানেই দেখাবে।' },
  },
  {
    id: 'link',
    title: { en: 'Malicious link or fake app', bn: 'ক্ষতিকর লিংক বা ভুয়া অ্যাপ' },
    flags: {
      en: ['Short links like bit.ly or odd names like bkash-offer.xyz', 'Asks you to install an .apk file', 'Free internet, easy income or a "shocking video"'],
      bn: ['bit.ly এর মতো শর্ট লিংক বা bkash-offer.xyz এর মতো অদ্ভুত নাম', '.apk ফাইল ইনস্টল করতে বলে', 'ফ্রি ইন্টারনেট, সহজ আয় বা "ভাইরাল ভিডিও"'],
    },
    example: { en: '"Install the new Nagad app for Tk 500 cashback: nagad-bonus.site/nagad.apk"', bn: '"৫০০ টাকা ক্যাশব্যাক পেতে নতুন নগদ অ্যাপ ইনস্টল করুন: nagad-bonus.site/nagad.apk"' },
    action: { en: 'Do not tap the link. Install apps only from the Play Store or App Store.', bn: 'লিংকে ট্যাপ করবেন না। অ্যাপ শুধু প্লে স্টোর বা অ্যাপ স্টোর থেকে নিন।' },
  },
  {
    id: 'govt',
    title: { en: 'Fake government aid or stipend', bn: 'ভুয়া সরকারি ভাতা বা উপবৃত্তি' },
    flags: {
      en: ['Says your name is on an allowance or stipend list', 'Asks for a registration or verification fee', 'Asks for your NID and PIN together'],
      bn: ['ভাতা বা উপবৃত্তির তালিকায় নাম এসেছে বলে', 'নিবন্ধন বা ভেরিফিকেশন ফি চায়', 'এনআইডি ও পিন একসাথে চায়'],
    },
    example: { en: '"Your stipend of Tk 12,000 is ready. Send Tk 300 verification fee to release it."', bn: '"তোমার উপবৃত্তির ১২,০০০ টাকা প্রস্তুত। ছাড় করাতে ৩০০ টাকা ফি পাঠাও।"' },
    action: { en: 'Government payments never ask for a fee by SMS. Ask your Upazila office or school.', bn: 'সরকারি টাকার জন্য এসএমএসে ফি চাওয়া হয় না। উপজেলা অফিস বা স্কুলে জিজ্ঞেস করুন।' },
  },
]

export default function SafetyTips() {
  const { lang, t } = useApp()
  return (
    <div className="pt-8 sm:pt-12">
      <h1 className="text-[34px] font-extrabold leading-[1.08] tracking-tight sm:text-[46px]">{t.tipsTitle}</h1>
      <p className="mt-3 max-w-[64ch] text-[16px] leading-relaxed text-muted sm:text-[17px]">{t.tipsIntro}</p>

      <motion.div
        initial={{ scale: 0.96, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 18 }}
        className="mt-6 flex gap-4 rounded-2xl bg-accent-strong p-5 text-white sm:p-6"
      >
        <ShieldCheck size={34} className="shrink-0" aria-hidden="true" />
        <div>
          <h2 className="text-lg font-bold">{t.tipsGolden}</h2>
          <p className="mt-1 text-[16px] leading-relaxed text-white/95">{t.tipsGoldenText}</p>
        </div>
      </motion.div>

      <ul className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {SCAMS.map((s, i) => (
          <motion.li
            key={s.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.06 * i, type: 'spring', stiffness: 260, damping: 20 }}
            className="flex flex-col rounded-2xl border border-line bg-panel p-5 shadow-panel"
          >
            <h3 className="text-lg font-bold">{s.title[lang]}</h3>
            <p className="mt-3 text-sm font-semibold text-accent-ink">{t.tipsRedFlags}</p>
            <ul className="mt-1.5 flex flex-col gap-1.5">
              {s.flags[lang].map((f) => (
                <li key={f} className="flex gap-2 text-[15px] leading-snug">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                  {f}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm font-semibold text-muted">{t.tipsExample}</p>
            <p className="mt-1 rounded-lg bg-panel-2 p-3 text-[15px] italic leading-relaxed">{s.example[lang]}</p>
            <p className="mt-4 text-sm font-semibold text-safe">{t.tipsDo}</p>
            <p className="mt-1 text-[15px] leading-relaxed">{s.action[lang]}</p>
          </motion.li>
        ))}
      </ul>

      <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className="rounded-2xl border border-line bg-panel p-5 shadow-panel">
          <h2 className="text-lg font-bold">{t.tipsHelpTitle}</h2>
          <p className="mb-4 mt-1 text-[15px] text-muted">{t.tipsHelpText}</p>
          <Helplines helplines={HELPLINES} />
        </section>
        <section className="flex flex-col rounded-2xl border border-line bg-panel p-5 shadow-panel">
          <h2 className="text-lg font-bold">{t.tipsReal}</h2>
          <p className="mt-1 text-[15px] text-muted">{t.tipsRealText}</p>
          <p className="mt-4 rounded-lg border border-safe/40 bg-safe-soft p-3 font-mono text-[13px] leading-relaxed break-words">
            You have received Tk 1,500.00 from 01700000000. Ref rent. Fee Tk 0.00. Balance Tk 4,210.50. TrxID 8KD2H7LQ0P at 29/12/2026 18:20
          </p>
          <button
            type="button"
            onClick={() => navigate('scanner')}
            className="mt-auto flex min-h-11 w-fit items-center gap-2 self-start rounded-lg bg-accent-strong px-5 pt-0 font-semibold text-white hover:brightness-90 max-lg:mt-5 lg:mt-5"
          >
            {t.backToScanner} <ArrowRight size={17} aria-hidden="true" />
          </button>
        </section>
      </div>
    </div>
  )
}
