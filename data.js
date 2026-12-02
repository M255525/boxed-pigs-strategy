/* 智豬賽局策略台：計算引擎（瀏覽器 window.BPS，node 可 require）
   純函式、不碰 DOM。改了這支檔案跑 node tools/test_engine.mjs
   模型：大豬（市場大廠）與小豬（我們或其他小廠）各自決定「按踏板」（出錢做市場教育／研發／廣告）或「等」。
   按了之後市場多出一塊餅 V；誰先吃到多少看三種情況下小豬的份額。按的人另外付成本。
   沒人按＝這塊新餅不存在（收益 0，原本的生意不計入，因為四種情況都一樣，不影響判斷）。 */
(function(root){
'use strict';

function num(v, d){ if(v === '' || v == null || typeof v === 'boolean') return d; v = Number(v); return isFinite(v) ? v : d; }
function clamp(v, lo, hi, d){ v = num(v, d); return Math.min(hi, Math.max(lo, v)); }
function str(v, n){ return (typeof v === 'string' ? v : typeof v === 'number' && isFinite(v) ? String(v) : '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n || 40); }
function r2(v){ return Math.round(v * 100) / 100; }

// 經典教科書數字放大 10 倍：一起按 (50,10)、大豬按 (40,40)、小豬按 (90,-10)、都不按 (0,0)
var BASE = {V:100, cB:20, cS:20, shBig:40, shSmall:10, shBoth:30, N:1, unit:'萬元', product:'', bigName:'市場大廠', smallName:'我們', role:'small'};
var NUMS = {V:[0, 1e9], cB:[0, 1e9], cS:[0, 1e9], shBig:[0, 100], shSmall:[0, 100], shBoth:[0, 100], N:[1, 50]};

function normalize(x){
  x = x || {};
  var p = {};
  Object.keys(NUMS).forEach(function(k){ p[k] = clamp(x[k], NUMS[k][0], NUMS[k][1], BASE[k]); });
  p.N = Math.round(p.N);
  p.unit = str(x.unit, 8) || BASE.unit;
  p.product = str(x.product, 40);
  p.bigName = str(x.bigName, 20) || BASE.bigName;
  p.smallName = str(x.smallName, 20) || BASE.smallName;
  p.role = x.role === 'big' ? 'big' : 'small';
  return p;
}

/* ---------- 收益矩陣：key 第一個字是大豬、第二個字是小豬；P＝按、W＝等 ---------- */
var CELLS = ['PP', 'PW', 'WP', 'WW'];
var CELL_NAME = {PP:'兩邊都按', PW:'大豬按、小豬等', WP:'小豬按、大豬等', WW:'都不按'};
function matrix(x){
  var p = normalize(x), V = p.V, N = p.N;
  // 小豬份額是「全部小廠」拿到的比例，N 家平分；收益是代表性的一家小廠
  return {
    PP:[r2(V * (1 - p.shBoth / 100) - p.cB), r2(V * p.shBoth / 100 / N - p.cS)],
    PW:[r2(V * (1 - p.shBig / 100) - p.cB), r2(V * p.shBig / 100 / N)],
    WP:[r2(V * (1 - p.shSmall / 100)), r2(V * p.shSmall / 100 / N - p.cS)],
    WW:[0, 0]
  };
}
var EPS = 1e-9;
function other(s){ return s === 'P' ? 'W' : 'P'; }
// 最佳回應：對方出 s 時我出什麼最好（平手兩個都算）
function bestBig(m, s){ var a = m['P' + s][0], b = m['W' + s][0]; return Math.abs(a - b) < EPS ? ['P', 'W'] : a > b ? ['P'] : ['W']; }
function bestSmall(m, b){ var a = m[b + 'P'][1], c = m[b + 'W'][1]; return Math.abs(a - c) < EPS ? ['P', 'W'] : a > c ? ['P'] : ['W']; }
// 嚴格優勢策略：不管對方怎麼做都比較好
function dominant(m, who){
  var r = ['P', 'W'].filter(function(me){
    return ['P', 'W'].every(function(op){
      var a = who === 'big' ? m[me + op][0] : m[op + me][1], b = who === 'big' ? m[other(me) + op][0] : m[op + other(me)][1];
      return a > b + EPS;
    });
  });
  return r[0] || '';
}
function pareto(m){
  // 被別的格子「兩邊都不比較差、至少一邊比較好」壓過的格子
  var bad = {};
  CELLS.forEach(function(a){ CELLS.forEach(function(b){ if(a !== b && m[b][0] >= m[a][0] - EPS && m[b][1] >= m[a][1] - EPS && (m[b][0] > m[a][0] + EPS || m[b][1] > m[a][1] + EPS)) bad[a] = b; }); });
  return bad;
}
function mixed(m){
  // 大豬按的機率 pb 讓小豬按或等一樣好；小豬按的機率 qs 讓大豬一樣好
  var dS = (m.PP[1] - m.PW[1]) - (m.WP[1] - m.WW[1]), dB = (m.PP[0] - m.WP[0]) - (m.PW[0] - m.WW[0]);
  if(Math.abs(dS) < EPS || Math.abs(dB) < EPS) return null;
  var pb = (m.WW[1] - m.WP[1]) / dS, qs = (m.WW[0] - m.PW[0]) / dB;
  if(!(pb > EPS && pb < 1 - EPS && qs > EPS && qs < 1 - EPS)) return null;
  var ev = function(i){ return pb * qs * m.PP[i] + pb * (1 - qs) * m.PW[i] + (1 - pb) * qs * m.WP[i] + (1 - pb) * (1 - qs) * m.WW[i]; };
  return {pBig:r2(pb * 100), pSmall:r2(qs * 100), pay:[r2(ev(0)), r2(ev(1))]};
}
// 重複刪去嚴格劣勢策略，寫成白話步驟
function eliminate(m, p){
  var B = ['P', 'W'], S = ['P', 'W'], steps = [], ch = true, nm = {P:'按踏板', W:'等'};
  while(ch){
    ch = false;
    if(B.length === 2){
      var bd = B.filter(function(me){ return S.every(function(op){ return m[me + op][0] > m[other(me) + op][0] + EPS; }); })[0];
      if(bd){ steps.push(p.bigName + '（大豬）不管對方怎麼做，「' + nm[bd] + '」都比較好 → 刪掉「' + nm[other(bd)] + '」'); B = [bd]; ch = true; }
    }
    if(S.length === 2){
      var sd = S.filter(function(me){ return B.every(function(op){ return m[op + me][1] > m[op + other(me)][1] + EPS; }); })[0];
      if(sd){ steps.push((p.role === 'small' ? p.smallName : '小廠') + '（小豬）在剩下的情況裡，「' + nm[sd] + '」都比較好 → 刪掉「' + nm[other(sd)] + '」'); S = [sd]; ch = true; }
    }
  }
  if(!steps.length) steps.push('兩邊都沒有「不管對方怎麼做都比較好」的選擇，要看對方會怎麼做（找互相最佳回應）。');
  return {steps:steps, left:B.length === 1 && S.length === 1 ? B[0] + S[0] : ''};
}

/* ---------- 結果類型 ---------- */
var TYPES = {
  pig:{t:'智豬結構：大豬按、小豬等', short:'大豬按小豬等', color:'#C9732E', d:'大廠自己按踏板最划算，小廠等著搭便車反而賺得多。這就是智豬賽局的典型結果。'},
  reverse:{t:'反過來：小豬按、大豬等', short:'小豬按大豬等', color:'#5C8A3A', d:'大廠覺得自己按不划算，小廠反而有動力先開路（通常是小廠成本低、先開路能吃到大塊）。'},
  both:{t:'兩邊都按', short:'都按', color:'#2F6F8F', d:'誰不按誰吃虧：投入能留住大部分成果，所以大家都投入，變成正面競爭。'},
  none:{t:'都不按：市場沒人教育', short:'都不按', color:'#8A7F72', d:'按踏板太貴或成果被別人吃走太多，誰都不想先出錢，新市場就一直打不開。'},
  multi:{t:'兩個可能的結局', short:'兩種結局', color:'#A0527A', d:'有兩種「誰都不想改」的結局，最後走到哪一個，要看誰先表態、誰比較撐得住。'},
  cycle:{t:'沒有穩定結局', short:'沒有穩定點', color:'#6B5B95', d:'不管停在哪一格，總有一方想換做法，雙方會互相猜，只能用機率來看。'}
};
function analyze(x){
  var p = normalize(x), m = matrix(p);
  var ne = CELLS.filter(function(c){ return bestBig(m, c[1]).indexOf(c[0]) >= 0 && bestSmall(m, c[0]).indexOf(c[1]) >= 0; });
  var type = ne.length === 1 ? {PW:'pig', WP:'reverse', PP:'both', WW:'none'}[ne[0]] : ne.length > 1 ? 'multi' : 'cycle';
  var mx = ne.length !== 1 ? mixed(m) : null;
  var pay;
  if(ne.length === 1) pay = m[ne[0]].slice();
  else if(ne.length > 1) pay = [r2(ne.reduce(function(a, c){ return a + m[c][0]; }, 0) / ne.length), r2(ne.reduce(function(a, c){ return a + m[c][1]; }, 0) / ne.length)];
  else pay = mx ? mx.pay : [0, 0];
  var pb = pareto(m), dom = {big:dominant(m, 'big'), small:dominant(m, 'small')};
  var welfare = {}; CELLS.forEach(function(c){ welfare[c] = r2(m[c][0] + m[c][1] * p.N); });
  var best = CELLS.reduce(function(a, c){ return welfare[c] > welfare[a] + EPS ? c : a; }, 'WW');
  return {p:p, m:m, ne:ne, type:type, info:TYPES[type], mixed:mx, pay:pay, me:p.role === 'big' ? pay[0] : pay[1],
    dominant:dom, pareto:pb, inefficient:ne.filter(function(c){ return pb[c]; }), welfare:welfare, bestWelfare:best,
    elim:eliminate(m, p), freeRide:r2(m.PW[1] - m.PP[1]), isPig:type === 'pig'};
}

/* ---------- 敏感度地圖：橫軸＝按踏板成本、縱軸＝小豬搭便車份額 ---------- */
function setAxis(p, key, v){
  var q = Object.assign({}, p);
  if(key === 'cost'){ var ratio = p.cB > 0 ? p.cS / p.cB : 1; q.cB = v; q.cS = v * ratio; }
  else q[key] = v;
  return q;
}
function grid(x, opt){
  var p = normalize(x); opt = opt || {};
  var n = Math.max(4, Math.min(40, opt.n || 20));
  var xMax = opt.xMax || Math.max(p.V * 0.8, p.cB * 1.6, 1), yKey = opt.yKey || 'shBig', yMax = opt.yMax || 100;
  var cells = [];
  for(var j = 0; j < n; j++){
    for(var i = 0; i < n; i++){
      var xv = (i + 0.5) / n * xMax, yv = (j + 0.5) / n * yMax;
      var q = setAxis(setAxis(p, 'cost', xv), yKey, yv);
      cells.push({i:i, j:j, x:r2(xv), y:r2(yv), type:analyze(q).type});
    }
  }
  return {n:n, xMax:xMax, yMax:yMax, yKey:yKey, cells:cells, cur:{x:p.cB, y:p[yKey]}};
}

/* ---------- 改變賽局的槓桿（規則式；數字是示意幅度，可在畫面上看前後差別） ---------- */
var LEVERS = [
  {id:'niche', side:'small', t:'利基卡位', how:'先佔住大廠顧不到的細分客群或地區，大廠教育完市場時，那塊需求自然流到你這裡。', not:'不跟大廠搶同一批主流客人', kpi:'利基客群的回購率', unit:'%', act:'訪談 10 位利基客群，寫出他們和主流客人不同的需求',
    apply:function(p){ return {shBig:Math.min(100, p.shBig + 10), shBoth:Math.min(100, p.shBoth + 5)}; }, eff:'小豬搭便車份額 +10、一起按份額 +5'},
  {id:'fast', side:'small', t:'快速跟隨', how:'盯著大廠的廣告與新品，市場一熱就在最短時間內上架相近商品，接住被教育出來的需求。', not:'不搶在市場還沒熱之前大量投入', kpi:'大廠推新品到我方上架的天數', unit:'天', act:'建立大廠新品與廣告的追蹤表，每週更新',
    apply:function(p){ return {shBig:Math.min(100, p.shBig + 10)}; }, eff:'小豬搭便車份額 +10'},
  {id:'cheap', side:'small', t:'小規模試水溫', how:'真的要自己推的時候，用小預算、短檔期、只在一個通路測，把按踏板的成本壓到最低。', not:'不一次砸大預算做全面廣告', kpi:'每次測試的花費', unit:p0(), act:'設計一個 2 週、單一通路的小測試',
    apply:function(p){ return {cS:p.cS * 0.5}; }, eff:'小豬按踏板成本 ×0.5'},
  {id:'lock', side:'big', t:'鎖住成果', how:'用會員、專利、獨家通路、綁約，讓自己教育出來的客人優先留在自己這裡。', not:'不做讓同業也能直接受惠的通用型廣告', kpi:'新客中加入會員的比例', unit:'%', act:'規劃新客入會禮與第一次回購優惠',
    apply:function(p){ return {shBig:Math.max(0, p.shBig - 15), shBoth:Math.max(0, p.shBoth - 10)}; }, eff:'小豬搭便車份額 −15、一起按份額 −10'},
  {id:'first', side:'big', t:'先行者品牌', how:'讓消費者把「這個新品類」直接和你的品牌連在一起，別家跟進時看起來就像模仿者。', not:'廣告只講品類好處、不講品牌', kpi:'品類聯想第一名的品牌提及率', unit:'%', act:'所有市場教育素材都放品牌名稱與識別',
    apply:function(p){ return {shBig:Math.max(0, p.shBig - 10)}; }, eff:'小豬搭便車份額 −10'},
  {id:'cut', side:'big', t:'降低按踏板成本', how:'用數位工具、合作夥伴或政府補助分擔市場教育費用，讓自己出手更划算。', not:'不全部自己出錢', kpi:'每位新客的市場教育成本', unit:p0(), act:'盤點可申請的補助與可合作的通路',
    apply:function(p){ return {cB:p.cB * 0.6}; }, eff:'大豬按踏板成本 ×0.6'},
  {id:'grow', side:'big', t:'把餅做大', how:'教育的目標從「搶現有客人」改成「讓更多人開始用這類產品」，新增的需求夠大，被分走一些也划算。', not:'不只打價格戰', kpi:'品類整體市場規模', unit:p0(), act:'找出還沒用過這類產品的族群，設計第一次體驗',
    apply:function(p){ return {V:p.V * 1.3}; }, eff:'市場餅 ×1.3'},
  {id:'gate', side:'big', t:'設門檻', how:'推動認證、標準或規格，想賣這類產品的人都要自己付出一定成本，不能只等別人教育。', not:'不讓沒投入的人無條件跟進', kpi:'通過認證或標準的業者數', unit:'家', act:'和公協會討論品類標準的草案',
    apply:function(p){ return {shBig:p.shBig * 0.3}; }, eff:'小豬搭便車份額 ×0.3'},
  {id:'ally', side:'both', t:'產業聯盟一起推', how:'同業一起出錢做品類推廣（公協會、聯合活動），每家分攤的成本變小，市場也比較快打開。', not:'不各自重複做一樣的教育', kpi:'參與聯合推廣的業者數', unit:'家', act:'邀 3 家同業討論聯合推廣的分攤方式',
    apply:function(p){ return {cB:p.cB * 0.7, cS:p.cS * 0.5}; }, eff:'大豬成本 ×0.7、小豬成本 ×0.5'}
];
function p0(){ return '萬元'; }
function leverById(id){ for(var i = 0; i < LEVERS.length; i++) if(LEVERS[i].id === id) return LEVERS[i]; return null; }
function applyLevers(x, ids){
  var p = normalize(x);
  (ids || []).forEach(function(id){ var l = leverById(id); if(l) p = normalize(Object.assign({}, p, l.apply(p))); });
  return p;
}
// 每個槓桿單獨套用後，結局與「我方收益」怎麼變
function leverEffects(x){
  var p = normalize(x), a0 = analyze(p);
  return LEVERS.map(function(l){
    var a1 = analyze(applyLevers(p, [l.id]));
    return {id:l.id, side:l.side, t:l.t, eff:l.eff, before:a0.type, after:a1.type, changed:a0.type !== a1.type, me0:a0.me, me1:a1.me, gain:r2(a1.me - a0.me), forMe:l.side === 'both' || l.side === p.role};
  });
}

/* ---------- 策略建議（規則式） ---------- */
function recommend(x){
  var a = analyze(x), p = a.p, big = p.role === 'big', out = [], u = p.unit;
  var me = big ? p.bigName : p.smallName;
  function add(t, why){ out.push({t:t, why:why}); }
  if(a.type === 'pig'){
    if(big){
      add('接受「我按、別人搭便車」，但要算清楚值不值得', '你按踏板的收益 ' + a.m.PW[0] + ' ' + u + ' 仍大於不按的 0，所以按比較好；只是小廠不出錢也能拿到 ' + a.m.PW[1] + ' ' + u + '。');
      add('用「鎖住成果」或「先行者品牌」縮小別人白吃的份額', '小廠搭便車多拿的部分是 ' + a.freeRide + ' ' + u + '（等 vs 一起按的差距），這就是你可以想辦法收回來的。');
    } else {
      add('先不要自己出錢教育市場，讓大廠先按', '你等的收益 ' + a.m.PW[1] + ' ' + u + ' 比一起按的 ' + a.m.PP[1] + ' ' + u + ' 多 ' + a.freeRide + ' ' + u + '。');
      add('把資源放在「接住需求」：上架速度、通路、價格、利基客群', '大廠教育出來的客人要找得到你，搭便車才吃得到。');
      add('盯緊大廠會不會鎖住成果', '如果大廠開始做會員綁定、獨家通路，你的份額會下降，結局可能變成你也得自己投入。');
    }
  } else if(a.type === 'reverse'){
    if(big) add('先觀望，讓小廠開路，再評估要不要跟進', '你自己按的收益 ' + a.m.PW[0] + ' ' + u + ' 不划算，小廠開路後你不出錢也能拿 ' + a.m.WP[0] + ' ' + u + '。');
    else {
      add('你是開路的人：小規模先做，成果要鎖住', '你按的收益 ' + a.m.WP[1] + ' ' + u + ' 大於等待的 0；但大廠不出錢就能拿 ' + a.m.WP[0] + ' ' + u + '。');
      add('用利基與品牌讓客人記得是你開的路', '避免大廠之後用通路與價格把你教育出來的市場拿走。');
    }
  } else if(a.type === 'both'){
    add('這是正面競爭的市場，不投入就落後', '對' + me + '來說，不管對方怎麼做，投入都比較好或至少不差。');
    add('投入要做出差異，不要和對方做一模一樣的教育', '兩邊都投入時成本重疊，差異化才能讓成果留在自己這邊。');
  } else if(a.type === 'none'){
    add('不要一個人先衝', '目前誰先按都虧：大廠單獨按得到 ' + a.m.PW[0] + ' ' + u + '、小廠單獨按得到 ' + a.m.WP[1] + ' ' + u + '。');
    add('找同業一起分攤（產業聯盟）、申請補助，或先把餅做大', '要讓「有人按」變得划算，得降低成本或提高回收。');
    if(a.inefficient.length) add('這是大家都可惜的結局', '「' + CELL_NAME[a.pareto.WW] + '」對兩邊都更好，但沒有人願意先出手，聯合行動才打得開。');
  } else if(a.type === 'multi'){
    add('搶先表態，讓對方相信你會（或不會）出手', '有 ' + a.ne.map(function(c){ return '「' + CELL_NAME[c] + '」'; }).join('與') + ' 兩種結局，誰先明確承諾，就比較可能走到對自己有利的那一個。');
    add('評估自己撐得住多久', '如果是「誰先撐不住誰出錢」的局面，資金比較厚的一方通常可以等。');
  } else {
    add('結局會一直變動，用小步測試代替大筆押注', '照機率來看，大廠按的機率約 ' + (a.mixed ? a.mixed.pBig : '—') + '%、小廠按的機率約 ' + (a.mixed ? a.mixed.pSmall : '—') + '%。');
  }
  var ef = leverEffects(p).filter(function(e){ return e.forMe && e.gain > 0; }).sort(function(x, y){ return y.gain - x.gain; });
  if(ef.length) add('對你最有幫助的槓桿：' + ef.slice(0, 3).map(function(e){ return e.t + '（+' + e.gain + ' ' + u + '）'; }).join('、'), '依「套用後的結局」重新算出來的我方收益（幅度是示意值，請依實際情況調整）。');
  return out;
}

/* ---------- 下一步：接到其他工具 ---------- */
var SITE = 'https://m255525.github.io/';
var NEXT = {
  ogsm:['OGSM 策略規劃表', 'ogsm-strategy-planner', '把選好的槓桿變成目標、策略與衡量指標'],
  brand:['品牌命名與商標初篩', 'brand-name-checker', '利基卡位或先行者品牌，先把名字定好'],
  npd:['新品開發系統化工作坊', 'new-product-dev-system', '做出和大廠不一樣的產品'],
  points:['會員點數制度設計', 'member-points-designer', '用會員制度鎖住自己教育出來的客人'],
  bmp:['商業模式組合工作室', 'business-model-pattern-studio', '換一種賺錢方式，改變賽局的收益'],
  wwh:['商業策略工作室', 'where-what-how-strategy-studio', '重新選要打的市場（Where）'],
  site:['開店選址評估', 'shop-site-selector', '實體店：選在大廠已經教育過的商圈'],
  sim:['我的第一家店：開店經營模擬', 'my-first-shop-sim', '先在模擬裡試試看搭便車與自己投入的差別'],
  eca:['AI 電商競品分析系統', 'ecommerce-competitor-analyzer', '先把大廠與對手的價格、評論看清楚']
};
function nextSteps(x){
  var a = analyze(x), big = a.p.role === 'big', ids = ['ogsm'];
  if(a.type === 'pig') ids = ids.concat(big ? ['points', 'brand'] : ['site', 'npd', 'eca']);
  else if(a.type === 'reverse') ids = ids.concat(big ? ['eca', 'bmp'] : ['brand', 'points']);
  else if(a.type === 'both') ids = ids.concat(['npd', 'brand']);
  else if(a.type === 'none') ids = ids.concat(['bmp', 'wwh']);
  else ids = ids.concat(['wwh', 'sim']);
  if(ids.indexOf('sim') < 0) ids.push('sim');
  return ids.map(function(id){ var n = NEXT[id]; return {id:id, name:n[0], url:SITE + n[1] + '/', why:n[2]}; });
}

/* ---------- 帶到 OGSM 策略規劃表（格式對應 ogsm-strategy-planner 的 sanitizePlan，由 OGSM 端再過濾一次） ---------- */
function toOgsm(x, ids){
  var p = normalize(x), a0 = analyze(p), a1 = analyze(applyLevers(p, ids)), big = p.role === 'big';
  var ls = (ids || []).map(leverById).filter(Boolean);
  if(!ls.length) ls = leverEffects(p).filter(function(e){ return e.forMe; }).sort(function(x, y){ return y.gain - x.gain; }).slice(0, 2).map(function(e){ return leverById(e.id); });
  var name = (p.product ? p.product + '・' : '') + '智豬賽局策略';
  var o = (big ? '身為市場大廠，' : '身為小廠，') + (p.product ? '在「' + p.product + '」' : '在這個市場') + (big ? '把市場教育的成果留在自己這邊' : '用最少的投入接住市場成長的需求');
  var goals = [{id:'g1', t:'我方從這塊新市場拿到的收益', base:a0.me, target:Math.max(a1.me, a0.me), unit:p.unit, dir:'up', acc:'level', guess:true}];
  if(big) goals.push({id:'g2', t:'小廠搭便車拿走的份額', base:p.shBig, target:applyLevers(p, ids).shBig, unit:'%', dir:'down', acc:'level', guess:true});
  else goals.push({id:'g2', t:'我方自己負擔的市場教育成本', base:p.cS, target:applyLevers(p, ids).cS, unit:p.unit, dir:'down', acc:'level', guess:true});
  var strats = ls.map(function(l, i){
    return {id:'s' + (i + 1), t:l.t, how:l.how, not:l.not, links:{g1:''}, kpis:[{id:'k' + (i + 1), t:l.kpi, base:'', target:'', unit:l.unit === '萬元' ? p.unit : l.unit, dir:/天|成本|花費/.test(l.kpi) ? 'down' : 'up', acc:'level', guess:true, freq:'month', owner:'', lead:true}],
      acts:[{id:'a' + (i + 1), t:l.act, owner:'', from:'', to:'', cost:'', st:'todo'}]};
  });
  return {name:name, unit:big ? p.bigName : p.smallName, o:o, goals:goals, strats:strats};
}
function b64url(s){
  var b;
  if(typeof Buffer !== 'undefined' && typeof btoa === 'undefined') b = Buffer.from(s, 'utf8').toString('base64');
  else { var u = new TextEncoder().encode(s), t = ''; for(var i = 0; i < u.length; i += 8192) t += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); b = btoa(t); }
  return b.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function unb64url(s){
  s = String(s).replace(/-/g, '+').replace(/_/g, '/');
  if(typeof Buffer !== 'undefined' && typeof atob === 'undefined') return Buffer.from(s, 'base64').toString('utf8');
  var t = atob(s), u = new Uint8Array(t.length); for(var i = 0; i < t.length; i++) u[i] = t.charCodeAt(i);
  return new TextDecoder().decode(u);
}
// OGSM 的 #s= 接受 j.<base64url JSON>（不壓縮的格式）
function ogsmUrl(x, ids){ return SITE + 'ogsm-strategy-planner/#s=j.' + b64url(JSON.stringify(toOgsm(x, ids))); }

/* ---------- 自己的分享連結 #s=（只放設定，不放別的） ---------- */
function shareCode(x, ids){ var p = normalize(x); return b64url(JSON.stringify({v:1, p:p, l:(ids || []).filter(leverById)})); }
function readShare(code){
  var j = JSON.parse(unb64url(code));
  if(!j || j.v !== 1 || !j.p) throw new Error('格式不對');
  return {p:normalize(j.p), l:Array.isArray(j.l) ? j.l.filter(function(id){ return typeof id === 'string' && leverById(id); }).slice(0, LEVERS.length) : []};
}

/* ---------- 上游匯入：只讀白名單欄位 ---------- */
function pickNum(v){ v = Number(v); return isFinite(v) && v >= 0 ? v : 0; }
function fromImport(j){
  if(!j || typeof j !== 'object') throw new Error('不是 JSON');
  if(j.app === 'ecommerce-competitor-analyzer'){
    var rec = Array.isArray(j.records) && j.records[0], inp = rec && rec.input;
    if(!inp || !inp.me) throw new Error('競品分析檔裡沒有資料');
    var me = {name:str(inp.me.name, 20), reviews:pickNum(inp.me.reviews), price:pickNum(inp.me.price)};
    var comps = (Array.isArray(inp.comps) ? inp.comps : []).filter(function(c){ return c && str(c.name); }).slice(0, 8).map(function(c){ return {name:str(c.name, 20), reviews:pickNum(c.reviews), price:pickNum(c.price)}; });
    if(!comps.length) throw new Error('競品分析檔裡沒有競品名稱');
    // 評論數最多的當作大豬（評論數是銷量的粗略代理）
    var top = comps.slice().sort(function(a, b){ return b.reviews - a.reviews; })[0];
    var role = me.reviews > top.reviews ? 'big' : 'small';
    return {from:'AI 電商競品分析系統', patch:{product:me.name, smallName:role === 'small' ? (me.name || '我們') : top.name, bigName:role === 'big' ? (me.name || '我們') : top.name, role:role, N:Math.min(50, Math.max(1, role === 'small' ? comps.length : comps.length))},
      note:'評論數最多的「' + top.name + '」（' + top.reviews + ' 則）' + (role === 'big' ? '比你少，所以你是大豬' : '當作大豬') + '。評論數只是銷量的粗略代理，請自己確認。'};
  }
  if(j.app === 'business-model-pattern-studio'){
    var it = Array.isArray(j.items) && j.items[0], st = it && it.state;
    var prod = st && st.ctx && str(st.ctx.product, 40);
    if(!prod) throw new Error('商業模式檔裡沒有產品名稱');
    return {from:'商業模式組合工作室', patch:{product:prod}, note:'帶入產品「' + prod + '」。市場規模與成本請自己估。'};
  }
  if(j.app === 'boxed-pigs-strategy' && j.state && j.state.input) return {from:'智豬賽局策略台備份', patch:normalize(j.state.input), note:'已還原設定。'};
  throw new Error('看不懂這個檔案（支援：AI 電商競品分析系統、商業模式組合工作室的 JSON 匯出檔）');
}

/* ---------- 一句話設定（規則式，沒有金鑰也能用） ---------- */
function parseSentence(s){
  s = String(s || ''); var patch = {}, hit = [];
  if(/(我們|我)(是|算|屬於)?.{0,4}(龍頭|大廠|最大|領導品牌|市佔第一)/.test(s)){ patch.role = 'big'; hit.push('你是大廠'); }
  else if(/(我們|我)(是|算|屬於)?.{0,4}(小店|小廠|新創|小品牌|個人|工作室|小公司)/.test(s)){ patch.role = 'small'; hit.push('你是小廠'); }
  var m = /(市場|商機|規模|營收)[^0-9]{0,6}([0-9.]+)\s*(億|萬)/.exec(s); if(m){ patch.V = Number(m[2]) * (m[3] === '億' ? 10000 : 1); hit.push('市場餅 ' + patch.V + ' 萬元'); }
  m = /(廣告|行銷|教育|研發|推廣)[^0-9]{0,8}([0-9.]+)\s*(億|萬)/.exec(s); if(m){ patch.cB = Number(m[2]) * (m[3] === '億' ? 10000 : 1); patch.cS = patch.cB; hit.push('按踏板成本 ' + patch.cB + ' 萬元'); }
  m = /([0-9]+)\s*家(同業|小店|小廠|競爭|對手)/.exec(s); if(m){ patch.N = Number(m[1]); hit.push('小廠 ' + patch.N + ' 家'); }
  m = /(大廠|龍頭|對手)[是叫為：:]\s*([^\s，,。]{1,12})/.exec(s); if(m){ patch.bigName = m[2]; hit.push('大廠「' + m[2] + '」'); }
  m = /(產品|賣|做)[是：:]?\s*「?([^\s，,。」]{2,16})/.exec(s); if(m){ patch.product = m[2]; hit.push('產品「' + m[2] + '」'); }
  return {patch:patch, hit:hit};
}

/* ---------- 情境範本（全部虛構） ---------- */
var SCENARIOS = [
  {id:'tea', t:'新口味手搖飲', d:'連鎖大品牌打廣告推「穀物奶茶」，巷口小店要不要也花錢宣傳？', x:{V:100, cB:20, cS:20, shBig:40, shSmall:10, shBoth:30, N:1, product:'穀物奶茶', bigName:'連鎖茶飲品牌', smallName:'巷口茶飲店', role:'small'}},
  {id:'tour', t:'老街觀光行銷', d:'大型民宿集團想推老街夜遊，老街上 4 家小店要不要一起出錢？', x:{V:80, cB:20, cS:15, shBig:40, shSmall:15, shBoth:30, N:4, product:'老街夜遊', bigName:'民宿集團', smallName:'老街小店', role:'small'}},
  {id:'ev', t:'電動機車換電站', d:'大品牌自建換電網，2 家小品牌要不要自己蓋？', x:{V:300, cB:80, cS:60, shBig:35, shSmall:10, shBoth:25, N:2, product:'換電服務', bigName:'電動車大品牌', smallName:'小品牌', role:'small'}},
  {id:'veg', t:'植物肉便當', d:'消費者還不熟植物肉，教育成本很高，誰都不想先做。', x:{V:50, cB:40, cS:30, shBig:40, shSmall:10, shBoth:30, N:1, product:'植物肉便當', bigName:'便當連鎖', smallName:'素食小館', role:'small'}},
  {id:'course', t:'線上課程平台', d:'投入做內容的人能留住大部分學員，大小平台都在投入。', x:{V:200, cB:20, cS:15, shBig:10, shSmall:50, shBoth:35, N:1, product:'職場線上課', bigName:'大型課程平台', smallName:'講師個人品牌', role:'small'}},
  {id:'gift', t:'地方伴手禮新口味', d:'手作小廠成本低、反應快，大廠覺得自己推不划算。', x:{V:60, cB:40, cS:10, shBig:50, shSmall:40, shBoth:40, N:1, product:'在地果乾禮盒', bigName:'伴手禮大廠', smallName:'手作工坊', role:'small'}},
  {id:'pet', t:'寵物鮮食', d:'兩邊單獨推都划算，但一起推就重複了：看誰先出手。', x:{V:100, cB:30, cS:25, shBig:45, shSmall:45, shBoth:45, N:1, product:'寵物鮮食', bigName:'寵物用品通路', smallName:'鮮食工作室', role:'small'}},
  {id:'ai', t:'中小企業導入 AI 工具', d:'大型軟體公司辦講座教大家用 AI，3 家顧問公司要不要也辦？從大廠角度看。', x:{V:500, cB:120, cS:40, shBig:30, shSmall:10, shBoth:25, N:3, product:'AI 導入顧問', bigName:'我們（軟體公司）', smallName:'顧問公司', role:'big'}}
];

function money(v, u){ return isFinite(v) ? (Math.round(v * 100) / 100).toLocaleString('en-US') + ' ' + (u || '萬元') : '—'; }

var API = {BASE:BASE, NUMS:NUMS, CELLS:CELLS, CELL_NAME:CELL_NAME, TYPES:TYPES, LEVERS:LEVERS, SCENARIOS:SCENARIOS, NEXT:NEXT,
  normalize:normalize, matrix:matrix, analyze:analyze, mixed:mixed, grid:grid, leverById:leverById, applyLevers:applyLevers, leverEffects:leverEffects,
  recommend:recommend, nextSteps:nextSteps, toOgsm:toOgsm, ogsmUrl:ogsmUrl, shareCode:shareCode, readShare:readShare, b64url:b64url, unb64url:unb64url,
  fromImport:fromImport, parseSentence:parseSentence, money:money};
if(typeof module !== 'undefined' && module.exports) module.exports = API; else root.BPS = API;
})(this);
