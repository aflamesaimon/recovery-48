// Ten exercises that appear in published lumbar disc herniation programmes. Drafts: a physiotherapist has not reviewed them.
// The app never picks one for anybody. People add only what their own physiotherapist has given them.
export const SOURCES = [
  ['OrthoIndy, ডিস্ক হার্নিয়েশনের থেরাপি নির্দেশনা', 'https://www.orthoindy.com/wp-content/uploads/Lumbar-Herniated-Disc-Physical-Therapy-Prescription-1.pdf'],
  ['Physiogain, হার্নিয়েটেড ডিস্ক (পেলভিক টিল্ট)', 'https://physiogain.com/recover/conditions/herniated-disc/'],
];
export const PHASES = [
  ['শুরুর দিকের', 'হালকা নড়াচড়া। কোনটা আপনার জন্য, ফিজিও ঠিক করবেন।'],
  ['পরের ধাপের', 'শক্তি বাড়ানোর ব্যায়াম। পায়ের ব্যথা কোমরের দিকে উঠে আসার আগে এগুলো সাধারণত শুরু হয় না।'],
];
export const LIBRARY = [
  { id: 'elbows', phase: 0, name: 'কনুইয়ে ভর দিয়ে শোয়া', en: 'Prone on elbows', steps: ['উপুড় হয়ে শুয়ে শরীর ঢিলা করুন।', 'কনুইয়ে ভর দিয়ে বুক আস্তে তুলুন।', 'কোমর মেঝেতে রেখে একটু থাকুন, তারপর নামুন।'] },
  { id: 'pressup', phase: 0, name: 'প্রেস আপ', en: 'Prone press-up', steps: ['উপুড় হয়ে শুয়ে হাত কাঁধের পাশে রাখুন।', 'হাতে ঠেলে বুক তুলুন, কোমর মেঝেতেই থাকবে।', 'যতটুকু আরামে হয় ততটুকু, তারপর নামুন।'] },
  { id: 'standext', phase: 0, name: 'দাঁড়িয়ে পেছনে হেলা', en: 'Standing extension', steps: ['পা ফাঁক করে দাঁড়ান, দুই হাত কোমরে।', 'হাঁটু সোজা রেখে আস্তে পেছনে হেলুন।', 'একটু থেমে আবার সোজা হোন।'], caution: 'পড়ে যাওয়ার ভয় থাকলে পেছনে টেবিল বা দেয়াল রাখুন।' },
  { id: 'tilt', phase: 0, name: 'পেলভিক টিল্ট', en: 'Pelvic tilt', steps: ['চিৎ হয়ে শুয়ে দুই হাঁটু ভাঁজ করুন।', 'কোমর আস্তে মেঝের দিকে চেপে সমান করুন।', 'একটু ধরে রাখুন, তারপর ছেড়ে দিন।'] },
  { id: 'knee', phase: 0, name: 'নি টু চেস্ট', en: 'Knee to chest', steps: ['চিৎ হয়ে শুয়ে দুই হাঁটু ভাঁজ করুন।', 'এক হাঁটু আস্তে বুকের দিকে আনুন।', 'দুই হাতে ধরে রাখুন, তারপর নামিয়ে অন্য পা।'], caution: 'এতে কোমর সামনে বাঁকে, যা ডিস্কের অনেক রোগীকে শুরুতে এড়াতে বলা হয়। ফিজিও না বললে করবেন না।' },
  { id: 'march', phase: 1, name: 'শুয়ে পা তোলা', en: 'Supine march', steps: ['চিৎ হয়ে শুয়ে দুই হাঁটু ভাঁজ করুন।', 'হাঁটু ভাঁজ রেখেই এক পা তুলুন।', 'কোমর না নাড়িয়ে নামান, তারপর অন্য পা।'] },
  { id: 'bridge', phase: 1, name: 'ব্রিজ', en: 'Bridge', steps: ['চিৎ হয়ে শুয়ে হাঁটু ভাঁজ করুন, পা মেঝেতে।', 'নিতম্ব শক্ত করে কোমর তুলুন।', 'কাঁধ থেকে হাঁটু এক রেখায় রেখে আস্তে নামুন।'] },
  { id: 'clam', phase: 1, name: 'ক্ল্যাম', en: 'Clam', steps: ['কাত হয়ে শুয়ে দুই হাঁটু ভাঁজ করুন।', 'গোড়ালি একসঙ্গে রেখে ওপরের হাঁটু খুলুন।', 'কোমর পেছনে না ঘুরিয়ে নামান, পরে অন্য পাশ।'] },
  { id: 'hipext', phase: 1, name: 'উপুড় হয়ে পা তোলা', en: 'Prone hip extension', steps: ['উপুড় হয়ে শুয়ে কপাল হাতের ওপর রাখুন।', 'হাঁটু সোজা রেখে এক পা অল্প তুলুন।', 'কোমর বেশি না বাঁকিয়ে নামান, তারপর অন্য পা।'] },
  { id: 'birddog', phase: 1, name: 'বার্ড ডগ', en: 'Bird dog', steps: ['হাত আর হাঁটুতে ভর দিন, পিঠ সমান।', 'এক হাত আর উল্টো পা সোজা বাড়ান।', 'পিঠ না দুলিয়ে ফিরুন, তারপর অন্য পাশ।'] },
].map((x) => ({ ...x, fig: x.id }));
// The user's own earlier pick. It is not in the lists above, so it stays outside the ten.
const EXTRA = { plank: ['পা সোজা করে বসুন, হাত পেছনে মেঝেতে।', 'হাত আর গোড়ালিতে ভর দিয়ে কোমর তুলুন।', 'কাঁধ থেকে গোড়ালি সোজা রাখুন, তারপর নামুন।'] };
export const entry = (id) => LIBRARY.find((x) => x.id === id);
export const steps = (fig) => entry(fig)?.steps ?? EXTRA[fig];
