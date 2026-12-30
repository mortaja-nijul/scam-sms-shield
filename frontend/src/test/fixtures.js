export const SCAM_RESULT = {
  verdict: 'HIGH RISK SCAM',
  verdict_label: { en: 'High Risk Scam', bn: 'উচ্চ ঝুঁকির প্রতারণা' },
  risk_score: 97,
  category: { id: 'fake_prize', en: 'Fake Prize / Lottery', bn: 'ভুয়া পুরস্কার / লটারি' },
  language: { id: 'english', en: 'English', bn: 'ইংরেজি' },
  reasons: [
    {
      id: 'prize_lottery', source: 'rules', severity: 'medium', weight: 0.55,
      title: { en: 'Promises a prize, lottery win or free money', bn: 'পুরস্কার, লটারি বা ফ্রি টাকার লোভ দেখানো হয়েছে' },
      explanation: { en: 'You cannot win a lottery you never entered.', bn: 'যে লটারিতে আপনি অংশই নেননি, সেটা জেতা সম্ভব না।' },
      evidence: ['Congratulations'],
    },
  ],
  highlights: [{ start: 0, end: 15, text: 'Congratulations', reason_id: 'prize_lottery', severity: 'medium' }],
  advice: { en: ['You did not win anything.'], bn: ['আপনি কিছুই জেতেননি।'] },
  helplines: [{ id: 'bkash', name: 'bKash', name_bn: 'বিকাশ', number: '16247' }],
  layers: {
    ml: { scam_probability: 0.95, top_category: 'fake_prize', probabilities: {} },
    rules: { score: 0.6, fired: ['prize_lottery'], safety_signals: [] },
    llm: { enabled: false, used: false, provider: null, model: null },
  },
  privacy: { en: 'Your message was analyzed in memory and was not stored on the server.', bn: 'সংরক্ষণ করা হয়নি।' },
  engine_version: '1.0.0',
  processing_ms: 9.5,
}
