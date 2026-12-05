/* ==========================================================================
   soul_quiz.js  —  圈圈板免費免登入病毒引流小工具「💘 36 生活圈層靈魂測驗」
   v20261205_1   （數發部長）
   --------------------------------------------------------------------------
   - 首頁入口卡（免登入）→ 5 題情境測驗彈窗（進度條 1/5→5/5、可回上一題）
   - 12 種靈魂原型（對映交友主站 36 圈層真實代碼）→ 深色病毒結果卡
       稀有度 % / 3 個性格關鍵字 / 最適靈魂拍檔圈層
   - 分享（複製文案+連結）／重新測驗／主站轉化（?c=<code>）
   - 多語系：完整支援 繁體中文 / 日本語 / English（其他語系回退 zh-TW）
   ※ 不觸及 OAuth / 網址列 token；純前端、免登入。
   ========================================================================== */
(function () {
  'use strict';

  var MAIN = 'https://taichung-ai-dev.github.io/taichung-dating-mvp/?c=';
  var BOARD = 'https://taichung-ai-dev.github.io/circle-board/';

  /* ---- 12 種靈魂原型（code = 交友主站真實圈層代碼）---- */
  var ARCH = [
    { code: 'NIGHT_OWL',       emoji: '🌙', rarity: 4.8, partner: 'INDIE_MUSIC' },
    { code: 'TECH_DEV',        emoji: '💻', rarity: 7.2, partner: 'CREATIVE_SOUL' },
    { code: 'CREATIVE_SOUL',   emoji: '🎨', rarity: 9.1, partner: 'INDIE_MUSIC' },
    { code: 'AVIATION_NOMAD',  emoji: '✈️', rarity: 5.6, partner: 'GAP_RECHARGE' },
    { code: 'CRAFT_MASTER',    emoji: '☕', rarity: 6.4, partner: 'BAR_DINING' },
    { code: 'BAR_DINING',      emoji: '🍸', rarity: 5.1, partner: 'NIGHT_OWL' },
    { code: 'HERO_GUARD',      emoji: '🛡️', rarity: 5.9, partner: 'TECH_DEV' },
    { code: 'ACG_CORE',        emoji: '🎮', rarity: 8.3, partner: 'INDIE_MUSIC' },
    { code: 'INDIE_MUSIC',     emoji: '🎸', rarity: 6.8, partner: 'ACG_CORE' },
    { code: 'GAP_RECHARGE',    emoji: '🍃', rarity: 7.7, partner: 'AVIATION_NOMAD' },
    { code: 'CARE_HEAL',       emoji: '🫧', rarity: 6.1, partner: 'NIGHT_OWL' },
    { code: 'DINK_FREE',       emoji: '🥂', rarity: 4.4, partner: 'CREATIVE_SOUL' }
  ];

  /* ---- 圈層名稱（3 語）---- */
  var NAMES = {
    NIGHT_OWL:      { 'zh-TW': '深夜微光大夜班族', ja: '深夜微光の大夜勤族',   en: 'Night Owl Circle' },
    TECH_DEV:       { 'zh-TW': '科技爆肝研發圈',   ja: 'テック開発サークル',   en: 'Tech & Dev Circle' },
    CREATIVE_SOUL:  { 'zh-TW': '創意設計視覺藝術圈', ja: 'クリエイティブ＆デザイン', en: 'Creative & Design' },
    AVIATION_NOMAD: { 'zh-TW': '跨時區移動遠端遊牧族', ja: '時差ノマド',       en: 'Cross-timezone Nomad' },
    CRAFT_MASTER:   { 'zh-TW': '甜點烘焙精品咖啡職人', ja: 'スイーツ・珈琲職人', en: 'Coffee & Pastry Artisan' },
    BAR_DINING:     { 'zh-TW': '餐飲調酒夜生活職人', ja: 'バー・飲食の夜職人', en: 'Bar & Dining Pro' },
    HERO_GUARD:     { 'zh-TW': '警消軍職守護者',   ja: '警消・軍の守護者',     en: 'Guardians' },
    ACG_CORE:       { 'zh-TW': '硬核動漫電競玩家圈', ja: 'ガチ勢アニメ・ゲーマー', en: 'Hardcore Anime & Gamer' },
    INDIE_MUSIC:    { 'zh-TW': '獨立樂團音樂祭聽團仔', ja: 'インディーズ音楽フェス仲間', en: 'Indie Music Fans' },
    GAP_RECHARGE:   { 'zh-TW': '待業轉職Gap Year充電圈', ja: '転職・Gap Year 充電組', en: 'Gap Year & Career Break' },
    CARE_HEAL:      { 'zh-TW': '家庭照護內向療癒避風港', ja: '家庭ケア・内向ヒーリング', en: 'Introvert Healing Haven' },
    DINK_FREE:      { 'zh-TW': '頂客族不婚不生主義圈', ja: 'DINKs 子なし主義', en: 'DINK / Childfree' }
  };

  /* ---- 各原型結果（稱號 / 3 關鍵字）---- */
  var RES = {
    NIGHT_OWL:      { 'zh-TW': { t: '深夜微光的守夜人', k: ['沉靜', '獨立', '細膩'] }, ja: { t: '深夜微光の夜番人', k: ['静か', '自立', '繊細'] }, en: { t: 'Keeper of the Night Glow', k: ['Calm', 'Independent', 'Sensitive'] } },
    TECH_DEV:       { 'zh-TW': { t: '爆肝黑科技的邏輯靈魂', k: ['理性', '專注', '好奇'] }, ja: { t: 'テックな論理の魂', k: ['合理', '集中', '好奇心'] }, en: { t: 'The Logical Tech Soul', k: ['Rational', 'Focused', 'Curious'] } },
    CREATIVE_SOUL:  { 'zh-TW': { t: '繆思的偏執美學家', k: ['敏銳', '浪漫', '原創'] }, ja: { t: 'ミューズの美学主義者', k: ['鋭い', 'ロマン', '独創'] }, en: { t: 'Muse’s Aesthetic Purist', k: ['Sharp', 'Romantic', 'Original'] } },
    AVIATION_NOMAD: { 'zh-TW': { t: '時區旅人的自由靈魂', k: ['自由', '適應', '遠方'] }, ja: { t: '時差を生きる自由人', k: ['自由', '適応', '旅心'] }, en: { t: 'Free Soul of Time Zones', k: ['Free', 'Adaptable', 'Faraway'] } },
    CRAFT_MASTER:   { 'zh-TW': { t: '職人感十足的暖香靈魂', k: ['細膩', '療癒', '講究'] }, ja: { t: '職人の温かい香りの魂', k: ['丁寧', '癒し', 'こだわり'] }, en: { t: 'The Warm Artisan Soul', k: ['Delicate', 'Soothing', 'Ritual'] } },
    BAR_DINING:     { 'zh-TW': { t: '城市夜生活的感官玩家', k: ['世故', '熱情', '品味'] }, ja: { t: '都市の夜を遊ぶ感覚派', k: ['洗練', '情熱', 'センス'] }, en: { t: 'The Urban Night Sensualist', k: ['Worldly', 'Passionate', 'Tasteful'] } },
    HERO_GUARD:     { 'zh-TW': { t: '紀律與守護的行動派', k: ['可靠', '果斷', '義氣'] }, ja: { t: '規律と守護の行動派', k: ['頼れる', '果断', '義理'] }, en: { t: 'Disciplined Guardian', k: ['Reliable', 'Decisive', 'Loyal'] } },
    ACG_CORE:       { 'zh-TW': { t: '次元裂隙的熱血宅魂', k: ['熱血', '專注', '想像'] }, ja: { t: '次元の熱血オタク魂', k: ['熱血', '没頭', '想像'] }, en: { t: 'Multiverse Otaku Soul', k: ['Passionate', 'Devoted', 'Imaginative'] } },
    INDIE_MUSIC:    { 'zh-TW': { t: '聽團浪人的自由節拍', k: ['感性', '自由', '真誠'] }, ja: { t: 'フェスを巡る自由なビート', k: ['感性', '自由', '誠実'] }, en: { t: 'The Indie Beat Wanderer', k: ['Emotional', 'Free', 'Sincere'] } },
    GAP_RECHARGE:   { 'zh-TW': { t: '正在充電的緩坡靈魂', k: ['柔軟', '自省', '勇氣'] }, ja: { t: '充電中のゆるやかな魂', k: ['柔軟', '内省', '勇気'] }, en: { t: 'The Recharging Soul', k: ['Soft', 'Reflective', 'Brave'] } },
    CARE_HEAL:      { 'zh-TW': { t: '溫柔的內向療癒者', k: ['溫柔', '共感', '沉靜'] }, ja: { t: '優しい内向ヒーラー', k: ['優しい', '共感', '静か'] }, en: { t: 'The Gentle Introvert Healer', k: ['Gentle', 'Empathic', 'Quiet'] } },
    DINK_FREE:      { 'zh-TW': { t: '享受當下的自由靈魂', k: ['自主', '灑脫', '品味'] }, ja: { t: '今を楽しむ自由人', k: ['自主', '洒脱', 'センス'] }, en: { t: 'The Free-Spirited Hedonist', k: ['Autonomous', 'Easygoing', 'Tasteful'] } }
  };

  /* ---- 5 題情境題（每選項對應加權）---- */
  var Q = [
    { 'zh-TW': { q: '你的作息節奏最像哪一種？', o: ['越晚越清醒，深夜才是我的主場', '固定早睡早起，白天效率最高', '日夜輪班，作息隨時差切換', '沒有固定時間，跟著心情走'] },
      ja: { q: 'あなたの生活リズムに一番近いのは？', o: ['夜になるほど冴える、深夜が主戦場', '早寝早起き、昼が最も効率的', '交代勤務で、時差のように切り替え', '決まった時間はなく、気分次第'] },
      en: { q: 'Which best matches your daily rhythm?', o: ['I wake up at night — late hours are my prime time', 'Early to bed, early to rise — daytime is peak', 'Shift work — I switch like jet lag', 'No fixed schedule, I go with the flow'] },
      w: [ { NIGHT_OWL: 3, INDIE_MUSIC: 1 }, { HERO_GUARD: 3, TECH_DEV: 1 }, { HERO_GUARD: 2, AVIATION_NOMAD: 2 }, { GAP_RECHARGE: 3, DINK_FREE: 1 } ] },
    { 'zh-TW': { q: '社交場合結束後，你通常…', o: ['需要獨處充電，安靜太久才回血', '意猶未盡，還想續攤認識更多人', '看對象，合拍才充電', '線上聊天更自在，訊息比見面輕鬆'] },
      ja: { q: '集まりの後、あなたは？', o: ['一人で充電が必要、静けさで回復', 'まだ物足りない、もっと語りたい', '相手次第で、気が合えば充電', 'オンラインの方が楽、メッセージが気楽'] },
      en: { q: 'After a social event, you usually…', o: ['Need alone time to recharge', 'Want to keep going and meet more people', 'Depends who — kindred spirits recharge me', 'Feel freer online; texting beats meeting'] },
      w: [ { CARE_HEAL: 3, NIGHT_OWL: 1 }, { BAR_DINING: 3, INDIE_MUSIC: 1 }, { DINK_FREE: 2, CREATIVE_SOUL: 2 }, { ACG_CORE: 3, TECH_DEV: 1 } ] },
    { 'zh-TW': { q: '理想週末的畫面是？', o: ['宅在家追劇打電動，哪裡都不去', '往山裡或海邊跑，曬太陽流汗', '泡咖啡店、看展、逛選物店', '沒有計畫，想到哪走到哪'] },
      ja: { q: '理想の週末は？', o: ['家で一気見・ゲーム、どこにも行かない', '山や海へ、太陽と汗', 'カフェ・美術展・セレクトショップ巡り', '予定なし、気の向くままに'] },
      en: { q: 'Your ideal weekend looks like…', o: ['Couch, binge-watch and games — nowhere to be', 'Head to mountains or sea — sun and sweat', 'Cafe, exhibitions, indie shops', 'No plan — wherever the mood takes me'] },
      w: [ { ACG_CORE: 3, NIGHT_OWL: 1 }, { AVIATION_NOMAD: 3, HERO_GUARD: 1 }, { CREATIVE_SOUL: 3, CRAFT_MASTER: 1 }, { GAP_RECHARGE: 3, DINK_FREE: 1 } ] },
    { 'zh-TW': { q: '對「吃」這件事，你是？', o: ['巷弄小店挖寶，越隱密越想去', '重訓後的高蛋白餐最踏實', '自己做甜點或手沖咖啡才講究', '深夜還能開著的宵夜最療癒'] },
      ja: { q: '「食」へのこだわりは？', o: ['路地裏の名店探し、隠れ家ほど行きたい', '筋トレ後の高タンパク飯が一番', 'お菓子やハンドドリップを自分で', '深夜も開いてる〆飯が最高'] },
      en: { q: 'About food, you are…', o: ['A hidden-gem hunter in back alleys', 'Post-workout high-protein meals', 'You make your own desserts or pour-over', 'Late-night spots still open at 2am'] },
      w: [ { BAR_DINING: 2, CRAFT_MASTER: 2 }, { HERO_GUARD: 3, TECH_DEV: 1 }, { CRAFT_MASTER: 3, CREATIVE_SOUL: 1 }, { NIGHT_OWL: 3, BAR_DINING: 1 } ] },
    { 'zh-TW': { q: '你理想中和另一半的相處模式是？', o: ['各自獨立，需要時都在', '黏在一起，天天分享生活細節', '一起探索新鮮事，當彼此的隊友', '安靜陪伴，不說話也自在'] },
      ja: { q: '理想のパートナーとの距離感は？', o: ['お互い自立、必要な時にそばに', 'べったり、毎日細かく共有', '新しいことに一緒に挑む相棒', '静かに寄り添う、無言でも心地よい'] },
      en: { q: 'Your ideal way to be with a partner?', o: ['Independent — there when it matters', 'Attached — share the little things daily', 'Teammates — explore new things together', 'Quiet company — comfortable in silence'] },
      w: [ { DINK_FREE: 3, AVIATION_NOMAD: 1 }, { CARE_HEAL: 3, CRAFT_MASTER: 1 }, { TECH_DEV: 2, HERO_GUARD: 2 }, { CARE_HEAL: 2, NIGHT_OWL: 2 } ] }
  ];

  /* ---- 介面文字 ---- */
  var UI = {
    'zh-TW': { entryTitle: '💘 10 秒測出你的「36 生活圈層靈魂原型」', entrySub: '不用註冊，看看全台灣有多少跟你同頻率的人！', entryBtn: '✨ 立即免費開始測驗',
      quizTitle: '💘 36 生活圈層靈魂測驗', prev: '← 上一題', share: '📋 複製炫耀結果與測驗連結', restart: '🔄 重新測一次',
      cta: '🔥 前往圈圈 CircleMatch 認識同圈好友 →', partnerLabel: '最適合你的靈魂拍檔圈層', rarity: '全站僅 {r}% 的稀有靈魂', copied: '已複製！快貼到 Threads / FB / LINE 吧 🚀',
      shareTpl: '我在圈圈板測出我的「36 生活圈層靈魂原型」是「{t}」，全站僅 {r}% 的稀有靈魂！你也來測 👉 {u}' },
    'ja': { entryTitle: '💘 10秒でわかる「36生活サークル魂」診断', entrySub: '登録不要。台灣にあなたと同じ周波数の人が何人いるか見てみよう！', entryBtn: '✨ 今すぐ無料で診断スタート',
      quizTitle: '💘 36生活サークル魂 診断', prev: '← 前の質問', share: '📋 結果とリンクをコピー', restart: '🔄 もう一度',
      cta: '🔥 CircleMatch で同サークルの友達を探す →', partnerLabel: 'あなたに最適なソウルパートナー', rarity: '全站でわずか {r}% の希少な魂', copied: 'コピーしました！Threads / FB / LINE にどうぞ 🚀',
      shareTpl: 'サークルボードで私の「36生活サークル魂」は「{t}」。全站でわずか {r}% の希少な魂！あなたも 👉 {u}' },
    'en': { entryTitle: '💘 Find your “36 Circle Soul Archetype” in 10 seconds', entrySub: 'No sign-up. See how many kindred souls share your vibe across Taiwan!', entryBtn: '✨ Start the free quiz',
      quizTitle: '💘 36 Circle Soul Quiz', prev: '← Previous', share: '📋 Copy result & quiz link', restart: '🔄 Retake',
      cta: '🔥 Meet your circle on CircleMatch →', partnerLabel: 'Your best-matching soul circle', rarity: 'Only {r}% share this rare soul', copied: 'Copied! Paste it to Threads / FB / LINE 🚀',
      shareTpl: 'My “36 Circle Soul” archetype is “{t}” — only {r}% share it! Take the quiz 👉 {u}' }
  };

  function lang() {
    var ls = document.getElementById('langSelect');
    var v = ls && ls.value;
    return (v === 'ja' || v === 'en') ? v : 'zh-TW';
  }
  function L(obj) { return obj[lang()] || obj['zh-TW']; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }

  var toastTimer = null;
  function toast(msg) {
    var t = document.getElementById('sqToast');
    if (!t) { t = document.createElement('div'); t.id = 'sqToast'; t.className = 'sq-toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('show'); }, 3000);
  }

  function injectStyles() {
    if (document.getElementById('sqStyle')) { return; }
    var css = ''
      + '.sq-toast{position:fixed;left:50%;bottom:26px;transform:translateX(-50%) translateY(20px);z-index:100095;max-width:88vw;'
      + 'background:rgba(22,24,31,.97);color:#fde7d7;border:1px solid rgba(168,85,247,.5);border-radius:14px;padding:11px 16px;'
      + 'font-size:.84rem;line-height:1.5;text-align:center;box-shadow:0 12px 34px rgba(0,0,0,.5);opacity:0;pointer-events:none;transition:.28s ease;}'
      + '.sq-toast.show{opacity:1;transform:translateX(-50%) translateY(0);}'
      /* 入口卡 */
      + '.sq-entry{margin:18px 0;background:linear-gradient(160deg,rgba(38,30,54,.95),rgba(20,18,30,.97));'
      + 'border:1px solid rgba(168,85,247,.42);box-shadow:0 0 0 1px rgba(236,72,153,.15),0 16px 44px rgba(168,85,247,.22);'
      + 'border-radius:18px;padding:20px 18px;color:#e5e7eb;}'
      + '.sq-entry h3{margin:0 0 6px;font-size:1.12rem;line-height:1.45;background:linear-gradient(90deg,#c084fc,#f472b6);'
      + '-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;}'
      + '.sq-entry p{margin:0 0 14px;font-size:.85rem;color:#c7c9d4;line-height:1.6;}'
      + '.sq-entry-btn{display:block;width:100%;border:none;border-radius:999px;padding:14px;font-size:.95rem;font-weight:800;color:#fff;cursor:pointer;'
      + 'background:linear-gradient(135deg,#a855f7,#ec4899);box-shadow:0 10px 28px rgba(168,85,247,.38);}'
      + '.sq-entry-btn:hover{opacity:.93;}'
      /* 彈窗 */
      + '.sq-modal{position:fixed;inset:0;z-index:100080;display:none;align-items:center;justify-content:center;padding:16px;overflow:auto;'
      + 'background:radial-gradient(circle at 50% 25%,rgba(168,85,247,.20),rgba(5,6,8,.86) 62%);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);}'
      + '.sq-modal.show{display:flex;}'
      + '.sq-card{width:100%;max-width:430px;max-height:92vh;overflow:auto;border-radius:22px;padding:20px 18px;color:#e5e7eb;'
      + 'background:linear-gradient(160deg,rgba(32,32,44,.97),rgba(15,16,24,.98));border:1px solid rgba(168,85,247,.30);'
      + 'box-shadow:0 24px 60px rgba(0,0,0,.6);}'
      + '.sq-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px;}'
      + '.sq-head h3{margin:0;font-size:1.12rem;}'
      + '.sq-x{background:rgba(255,255,255,.08);border:none;color:#cbd5e1;border-radius:10px;padding:6px 11px;cursor:pointer;font-size:1rem;}'
      + '.sq-prog{display:flex;gap:6px;margin-bottom:16px;}'
      + '.sq-seg{flex:1;height:6px;border-radius:999px;background:rgba(255,255,255,.14);transition:.25s;}'
      + '.sq-seg.on{background:linear-gradient(90deg,#a855f7,#ec4899);}'
      + '.sq-q{font-size:1.06rem;font-weight:800;line-height:1.5;margin:0 0 14px;}'
      + '.sq-opts{display:flex;flex-direction:column;gap:10px;}'
      + '.sq-opt{width:100%;text-align:left;background:rgba(255,255,255,.05);color:#e8eaf0;border:1.5px solid rgba(255,255,255,.12);'
      + 'border-radius:14px;padding:14px 15px;font-size:.92rem;line-height:1.45;font-weight:600;cursor:pointer;transition:.16s;}'
      + '.sq-opt:hover{border-color:rgba(168,85,247,.6);}'
      + '.sq-opt.sel{border-color:#a855f7;background:rgba(168,85,247,.16);}'
      + '.sq-nav{display:flex;justify-content:flex-start;margin-top:16px;}'
      + '.sq-prev{background:rgba(255,255,255,.06);color:#cbd5e1;border:1px solid rgba(255,255,255,.18);border-radius:12px;padding:11px 16px;font-size:.85rem;cursor:pointer;}'
      + '.sq-prev[disabled]{opacity:.35;cursor:default;}'
      /* 結果卡 */
      + '.sq-result{text-align:center;}'
      + '.sq-res-emoji{font-size:3rem;line-height:1;}'
      + '.sq-res-name{margin:6px 0 4px;font-size:1.35rem;font-weight:800;background:linear-gradient(90deg,#c084fc,#f472b6);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;}'
      + '.sq-res-rarity{display:inline-block;font-size:.8rem;font-weight:700;color:#fcd34d;background:rgba(245,158,11,.14);border:1px solid rgba(245,158,11,.35);border-radius:999px;padding:5px 12px;margin-bottom:12px;}'
      + '.sq-kws{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-bottom:14px;}'
      + '.sq-kw{font-size:.82rem;font-weight:700;color:#d8b4fe;background:rgba(168,85,247,.14);border:1px solid rgba(168,85,247,.35);border-radius:999px;padding:5px 13px;}'
      + '.sq-partner{font-size:.85rem;color:#cbd5e1;background:rgba(255,255,255,.05);border:1px dashed rgba(255,255,255,.2);border-radius:12px;padding:12px;margin-bottom:16px;}'
      + '.sq-act{display:flex;flex-direction:column;gap:10px;}'
      + '.sq-act button,.sq-act a{border:none;border-radius:999px;padding:13px;font-size:.9rem;font-weight:800;cursor:pointer;text-decoration:none;text-align:center;}'
      + '.sq-share{background:linear-gradient(135deg,#a855f7,#ec4899);color:#fff;}'
      + '.sq-cta{background:linear-gradient(135deg,#f97316,#ec4899);color:#fff;}'
      + '.sq-restart{background:rgba(255,255,255,.08);color:#cbd5e1;}';
    var st = document.createElement('style'); st.id = 'sqStyle'; st.textContent = css;
    document.head.appendChild(st);
  }

  /* ---- 入口卡 ---- */
  function buildEntry() {
    var wrap = document.createElement('div');
    wrap.id = 'soulQuizEntry';
    wrap.className = 'sq-entry';
    renderEntry(wrap);
    return wrap;
  }
  function renderEntry(wrap) {
    var u = L(UI);
    wrap.innerHTML =
      '<h3>' + esc(u.entryTitle) + '</h3>' +
      '<p>' + esc(u.entrySub) + '</p>' +
      '<button type="button" class="sq-entry-btn" id="sqStartBtn">' + esc(u.entryBtn) + '</button>';
    var b = wrap.querySelector('#sqStartBtn');
    if (b) { b.addEventListener('click', openQuiz); }
  }
  function place() {
    var entry = document.getElementById('soulQuizEntry');
    if (!entry) { entry = buildEntry(); }
    var cols = document.getElementById('cbColumns');
    if (cols && cols.parentNode) {
      if (entry.parentNode !== cols.parentNode || entry.nextElementSibling !== cols) {
        cols.parentNode.insertBefore(entry, cols);
      }
    } else if (!entry.parentNode) {
      var main = document.querySelector('main');
      if (main && main.firstChild) { main.insertBefore(entry, main.firstChild); }
      else if (main) { main.appendChild(entry); }
    }
  }

  /* ---- 測驗狀態 ---- */
  var state = { idx: 0, answers: [] };

  function ensureModal() {
    if (document.getElementById('sqModal')) { return; }
    var m = document.createElement('div');
    m.id = 'sqModal'; m.className = 'sq-modal';
    m.innerHTML = '<div class="sq-card" id="sqCard"></div>';
    document.body.appendChild(m);
    m.addEventListener('click', function (ev) { if (ev.target === m) { closeQuiz(); } });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') { closeQuiz(); } });
  }
  function openQuiz() { ensureModal(); state = { idx: 0, answers: [] }; document.getElementById('sqModal').classList.add('show'); renderQuestion(); }
  function closeQuiz() { var m = document.getElementById('sqModal'); if (m) { m.classList.remove('show'); } }

  function renderQuestion() {
    var card = document.getElementById('sqCard'); if (!card) { return; }
    var u = L(UI); var qd = L(Q[state.idx]); var total = Q.length; var n = state.idx + 1;
    var segs = '';
    for (var i = 0; i < total; i++) { segs += '<span class="sq-seg' + (i < n ? ' on' : '') + '"></span>'; }
    var opts = qd.o.map(function (o, i) {
      var sel = (state.answers[state.idx] === i) ? ' sel' : '';
      return '<button type="button" class="sq-opt' + sel + '" data-i="' + i + '">' + esc(o) + '</button>';
    }).join('');
    card.innerHTML =
      '<div class="sq-head"><h3>' + esc(u.quizTitle) + '</h3><button type="button" class="sq-x" id="sqX">✕</button></div>' +
      '<div class="sq-prog">' + segs + '</div>' +
      '<p class="sq-q">' + n + '/' + total + '　' + esc(qd.q) + '</p>' +
      '<div class="sq-opts">' + opts + '</div>' +
      '<div class="sq-nav"><button type="button" class="sq-prev" id="sqPrev"' + (state.idx === 0 ? ' disabled' : '') + '>' + esc(u.prev) + '</button></div>';
    card.querySelector('#sqX').addEventListener('click', closeQuiz);
    card.querySelector('#sqPrev').addEventListener('click', function () { if (state.idx > 0) { state.idx--; renderQuestion(); } });
    card.querySelectorAll('.sq-opt').forEach(function (b) {
      b.addEventListener('click', function () { answer(parseInt(b.getAttribute('data-i'), 10)); });
    });
  }

  function answer(i) {
    state.answers[state.idx] = i;
    if (state.idx < Q.length - 1) {
      state.idx++;
      renderQuestion();               /* 平滑切換下一題 */
    } else {
      showResult();
    }
  }

  function computeResult() {
    var score = {};
    state.answers.forEach(function (ai, qi) {
      var w = Q[qi].w[ai] || {};
      for (var k in w) { score[k] = (score[k] || 0) + w[k]; }
    });
    var best = ARCH[0].code, bestScore = -1;
    ARCH.forEach(function (a) { var s = score[a.code] || 0; if (s > bestScore) { bestScore = s; best = a.code; } });
    return best;
  }
  function archByCode(code) { for (var i = 0; i < ARCH.length; i++) { if (ARCH[i].code === code) { return ARCH[i]; } } return ARCH[0]; }
  function nameOf(code) { var n = NAMES[code] || {}; return n[lang()] || n['zh-TW'] || code; }

  function showResult() {
    var card = document.getElementById('sqCard'); if (!card) { return; }
    var u = L(UI);
    var code = computeResult();
    var a = archByCode(code);
    var r = L(RES[code]);
    var p = archByCode(a.partner);
    window.__sqResult = { code: code, emoji: a.emoji, title: r.t, rarity: a.rarity, partner: a.partner };
    card.innerHTML =
      '<div class="sq-head"><h3>' + esc(u.quizTitle) + '</h3><button type="button" class="sq-x" id="sqX">✕</button></div>' +
      '<div class="sq-result">' +
        '<div class="sq-res-emoji">' + a.emoji + '</div>' +
        '<div class="sq-res-name">' + esc(r.t) + '</div>' +
        '<div class="sq-res-rarity">' + esc(u.rarity.replace('{r}', a.rarity)) + '</div>' +
        '<div class="sq-kws">' + r.k.map(function (k) { return '<span class="sq-kw">' + esc(k) + '</span>'; }).join('') + '</div>' +
        '<div class="sq-partner">' + esc(u.partnerLabel) + '<br><b>' + p.emoji + ' ' + esc(nameOf(a.partner)) + '</b></div>' +
        '<div class="sq-act">' +
          '<button type="button" class="sq-share" id="sqShare">' + esc(u.share) + '</button>' +
          '<a class="sq-cta" href="' + MAIN + esc(code) + '">' + esc(u.cta) + '</a>' +
          '<button type="button" class="sq-restart" id="sqRestart">' + esc(u.restart) + '</button>' +
        '</div>' +
      '</div>';
    card.querySelector('#sqX').addEventListener('click', closeQuiz);
    card.querySelector('#sqShare').addEventListener('click', share);
    card.querySelector('#sqRestart').addEventListener('click', function () { openQuiz(); });
  }

  function share() {
    var u = L(UI); var R = window.__sqResult || {};
    var text = (u.shareTpl || '').replace('{t}', R.title || '').replace('{r}', R.rarity || '').replace('{u}', BOARD);
    function done() { toast(u.copied); }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
      } else { fallbackCopy(text); done(); }
    } catch (e) { fallbackCopy(text); done(); }
  }
  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea'); ta.value = text;
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    } catch (e) {}
  }

  /* ---- 多語系：語言切換時重繪入口卡與（若開啟中的）彈窗 ---- */
  function syncLang() {
    var entry = document.getElementById('soulQuizEntry');
    if (entry) { renderEntry(entry); }
    var m = document.getElementById('sqModal');
    if (m && m.classList.contains('show')) {
      if (window.__sqResult && document.getElementById('sqShare')) { showResult(); }
      else { renderQuestion(); }
    }
  }

  function boot() {
    injectStyles();
    place();
    var ls = document.getElementById('langSelect');
    if (ls && !ls.__sqLang) { ls.__sqLang = true; ls.addEventListener('change', function () { setTimeout(syncLang, 0); }); }
    setInterval(function () { place(); syncLang(); }, 1800);
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', boot); } else { boot(); }
})();
