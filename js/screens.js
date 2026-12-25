// One function per screen. Each returns the HTML for <main>.
const section = (title, empty) => `<h2>${title}</h2><p class="empty">${empty}</p>`;

export const screens = {
  today: () => `
    <h1>আজ</h1>
    <p class="lead">একবারে একটাই বদল।</p>
    <div class="ring">
      <svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="92"/><circle class="dot" cx="100" cy="8" r="5"/></svg>
      <div><b>৪৮</b><span>এখন কোনো বদল পরীক্ষায় নেই</span></div>
    </div>
    ${section('আজকের রুটিন', 'রুটিনে এখনো কোনো ব্যায়াম নেই।')}`,
  exercises: () => `
    <h1>ব্যায়াম</h1>
    <p class="lead">আপনার ফিজিও যেগুলো দিয়েছেন।</p>
    ${section('আমার রুটিন', 'খালি')}
    ${section('পরীক্ষাধীন', 'খালি')}
    ${section('অপেক্ষায়', 'খালি')}
    ${section('বিরতিতে', 'খালি')}`,
  timeline: () => `
    <h1>টাইমলাইন</h1>
    <p class="lead">কোন বদলের পর ব্যথা কেমন ছিল।</p>
    ${section('গত কয়েক দিন', 'প্রথম চেক-ইনের পর এখানে দেখা যাবে।')}`,
  me: () => `
    <h1>আমি</h1>
    <p class="lead">আপনার তথ্য আপনার ফোনেই থাকবে।</p>
    ${section('ব্যাকআপ', 'এখনো তৈরি হয়নি।')}`,
};
