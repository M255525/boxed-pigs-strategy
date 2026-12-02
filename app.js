/* 智豬賽局策略台：畫面
   範本產生的骨架：跑馬燈、⚙ 常用設定（收合式）、首訪警語、手冊／創作者／加入主畫面／訪客數、
   備份還原、大字、列印浮水印都已接好。功能寫在「主功能」區塊（mainHTML／refresh）。 */
(function(){
'use strict';
var D = window.BPS, PFX = 'bps.';
function lsGet(k){ try{ return localStorage.getItem(PFX + k); }catch(e){ return null; } }
function lsSet(k, v){ try{ localStorage.setItem(PFX + k, v); }catch(e){} }
function lsDel(k){ try{ localStorage.removeItem(PFX + k); }catch(e){} }
function lsJson(k, d){ try{ var v = JSON.parse(lsGet(k)); return v == null ? d : v; }catch(e){ return d; } }
function $(id){ return document.getElementById(id); }
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]; }); }
function today(){ var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }

var COUNTER = 'https://visitor-badge.laobi.icu/badge?page_id=m255525.boxedpigsstrategy';
var standalone = window.matchMedia && matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
var ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
var TABS = [['game', '🐷 設定賽局'], ['matrix', '📊 收益矩陣'], ['map', '🗺 敏感度地圖'], ['lever', '🔧 改變賽局'], ['report', '📄 建議與下一步'], ['about', '說明']];
var V = {tab:lsGet('tab') || 'game', yKey:lsGet('yKey') || 'shBig'};
if(!TABS.some(function(t){ return t[0] === V.tab; })) V.tab = 'game';

/* ---------- 資料 ---------- */
function defaults(){ return {input:Object.assign({}, D.BASE), levers:[], guess:false, src:''}; }
function fixState(s){ s = s && typeof s === 'object' ? s : {}; return {input:D.normalize(s.input), levers:Array.isArray(s.levers) ? s.levers.filter(function(id){ return D.leverById(id); }) : [], guess:s.guess === true, src:typeof s.src === 'string' ? s.src.slice(0, 80) : ''}; }
function load(){ var s = lsJson('state', null); return s && s.input ? fixState(s) : defaults(); }
var S = load();
function save(){ lsSet('state', JSON.stringify(S)); }
function P(){ return D.normalize(S.input); }
var NM = {P:'按', W:'等'};

/* ---------- 畫面 ---------- */
function render(){
  var licTop = '';
  var h ='<div class="print-head"><h1>智豬賽局策略台</h1><div class="small">列印日期 ' + today() + '</div></div>' +
    '<div class="bar"><h1><span class="seal">豬</span>智豬賽局策略台<small>市場教育、研發、廣告：自己出錢，還是等別人先按？</small></h1>' +
    licTop + '<a class="ibtn noprint" href="manual.html">📖 操作手冊</a><button class="ibtn" data-act="print">🖨 列印</button><button class="ibtn" data-act="settings" aria-label="常用設定">⚙</button></div>' +
    '<p class="warn-line">本工具以賽局理論做策略推演，數字為使用者假設或推測值，結果僅供思考與教學參考，不構成投資或經營保證。<button data-act="warn">⚠ 使用警語</button></p>' +
    '<nav class="tabs" role="tablist">' + TABS.map(function(t){ return '<button role="tab" data-tab="' + t[0] + '" aria-selected="' + (V.tab === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</nav>' +
    TABS.map(function(t){ return '<section class="panel" data-p="' + t[0] + '" id="panel-' + t[0] + '"' + (V.tab === t[0] ? '' : ' hidden') + '></section>'; }).join('') +
    '<footer class="foot">👤 創作者 Mark Tsai（蔡豐全）・<a href="manual.html">📖 操作手冊</a>・<a href="#" data-act="warn">⚠ 使用警語</a>' + (standalone ? '' : '・<a href="#" data-act="install">📲 加入主畫面</a>') +
    '<br><img src="' + COUNTER + '" alt="訪客次數" height="20" loading="lazy" style="vertical-align:middle;margin-top:.4rem"></footer>';
  $('app').innerHTML = h;
  $('panel-game').innerHTML = gameHTML();
  $('panel-about').innerHTML = aboutHTML();
  refresh();
}
function fld(k, label, hint, type){
  var v = S.input[k];
  return '<label class="fld">' + label + '<input type="' + (type || 'number') + '"' + (type ? ' maxlength="40"' : ' inputmode="decimal" step="any"') + ' data-f="' + k + '" value="' + esc(v) + '">' + (hint ? '<small>' + hint + '</small>' : '') + '</label>';
}
function gameHTML(){
  var p = P(), u = esc(p.unit);
  var h = '<div class="card sign"><h3>📚 從範本開始（全部虛構）</h3><div class="chips">' +
    D.SCENARIOS.map(function(s){ return '<button class="chip" data-scn="' + s.id + '" title="' + esc(s.d) + '">' + esc(s.t) + '</button>'; }).join('') + '</div>' +
    '<details class="more noprint"><summary>💬 用一句話設定・📥 從其他工具帶入</summary>' +
    '<label class="fld">描述你的情況<textarea id="sentence" rows="2" placeholder="例：我們是巷口小店，市場大概 200 萬，大廠廣告花 50 萬，附近 3 家同業"></textarea></label>' +
    '<div class="btns"><button class="btn" data-act="parse">🔎 規則解析（免金鑰）</button><button class="btn alt" data-act="aiGuess">🤖 請 AI 估數字</button><button class="btn alt" data-act="aiGuessCopy">📋 複製估數字提示詞</button></div>' +
    '<label class="fld" style="margin-top:.5rem">貼回 AI 的回覆（JSON）<textarea id="aiPaste" rows="2" placeholder="沒有金鑰時：把提示詞貼到任何 AI，再把它的回覆貼在這裡"></textarea></label><div class="btns"><button class="btn alt" data-act="aiPasteApply">套用貼回的回覆</button></div>' +
    '<p class="small" style="margin-top:.6rem">📥 上游工具：<b>AI 電商競品分析系統</b>的「匯出 JSON」、<b>商業模式組合工作室</b>的歷史紀錄 JSON，都可以直接開啟帶入（檔案只在這台瀏覽器讀取，不會上傳）。</p>' +
    '<div class="btns"><button class="btn alt" data-act="import">📂 開啟 JSON 檔帶入</button></div><input type="file" id="importFile" accept=".json,application/json" hidden><div id="parseMsg" class="small"></div></details></div>';
  h += '<div class="card pen-card"><div id="pen"></div><div class="result" id="result"></div></div>';
  h += '<div class="card sign"><h3>🐷 誰是大豬、誰是小豬</h3>' +
    '<div class="seg" role="radiogroup" aria-label="我方角色"><button data-role="small" aria-pressed="' + (p.role === 'small') + '">我們是小豬（小廠）</button><button data-role="big" aria-pressed="' + (p.role === 'big') + '">我們是大豬（大廠）</button></div>' +
    '<div class="row">' + fld('product', '產品／新市場', '例：穀物奶茶', 'text') + fld('bigName', '大豬（大廠）名稱', '', 'text') + fld('smallName', '小豬（小廠）名稱', '', 'text') + fld('unit', '金額單位', '例：萬元', 'text') + '</div></div>';
  h += '<div class="card sign"><h3>🥕 這塊餅與踏板 <span id="guessTag"></span></h3><div class="row">' +
    fld('V', '市場餅 V（' + u + '）', '有人按踏板（做市場教育／研發／廣告）後，多出來的總收益') +
    fld('cB', '大豬按踏板成本（' + u + '）', '大廠自己做要花多少') +
    fld('cS', '小豬按踏板成本（' + u + '）', '一家小廠自己做要花多少') +
    fld('N', '小廠家數', '多家小廠平分小豬份額') + '</div>' +
    '<p class="small" style="margin:.7rem 0 .2rem"><b>小豬（全部小廠）能吃到這塊餅的幾 %？</b>按踏板的要先跑去按，另一邊站在食槽旁先吃。</p><div class="row">' +
    fld('shBig', '大豬按、小豬等（%）', '小豬搭便車吃到的份額') + fld('shSmall', '小豬按、大豬等（%）', '小豬跑去按，大豬先吃') + fld('shBoth', '兩邊都按（%）', '一起投入時小豬的份額') + '</div>' +
    '<div class="btns"><button class="btn alt" data-act="reset">恢復經典數字</button></div></div>';
  return h;
}

/* ---------- 豬圈：程式自繪 ---------- */
// 豬：程式自繪（朝右）。big＝壯碩的成豬；small＝小豬（頭大、身體圓、背上一塊斑）
function pigSVG(id, s, kind){
  var big = kind === 'big', g = big ? 'gBig' : 'gSmall', ln = big ? '#B0566A' : '#C26A7A', dk = big ? '#D98793' : '#E79AA6';
  var hx = big ? 40 : 34, hy = big ? -8 : -12, hr = big ? 19 : 21;
  var leg = function(x, far){ return '<g' + (far ? ' opacity=".85"' : '') + '><rect x="' + x + '" y="12" width="' + (big ? 10 : 9) + '" height="' + (big ? 20 : 18) + '" rx="4" fill="' + (far ? dk : 'url(#' + g + ')') + '" stroke="' + ln + '" stroke-width="1.6"/>' +
    '<path d="M' + x + ' ' + (big ? 28 : 26) + ' h' + (big ? 10 : 9) + ' v3 a3 3 0 0 1 -3 3 h-' + (big ? 4 : 3) + ' a3 3 0 0 1 -3 -3z" fill="#8A4A52"/></g>'; };
  var body = big ? 'M-44 2 C-46 -22 -20 -30 6 -29 C32 -28 46 -16 46 2 C46 21 26 29 0 29 C-27 29 -44 22 -44 2Z'
                 : 'M-34 4 C-36 -16 -16 -24 4 -24 C24 -24 34 -12 34 4 C34 20 18 26 0 26 C-20 26 -34 20 -34 4Z';
  var tx = big ? -44 : -34;
  return '<g id="' + id + '" class="pig"><ellipse class="shadow" cx="' + (4 * s) + '" cy="' + (34 * s) + '" rx="' + (46 * s) + '" ry="' + (6 * s) + '" fill="#5C3A1E" opacity=".18"/><g class="bob"><g transform="scale(' + s + ')">' +
    // 捲尾巴
    '<path d="M' + tx + ' -2 c-9 -3 -15 4 -10 9 c5 4 11 -2 6 -7 c-3 -3 -8 -1 -9 2" fill="none" stroke="' + ln + '" stroke-width="3" stroke-linecap="round"/>' +
    // 遠側兩條腿在身體後面
    leg(big ? -30 : -24, true) + leg(big ? 18 : 12, true) +
    '<path d="' + body + '" fill="url(#' + g + ')" stroke="' + ln + '" stroke-width="2"/>' +
    // 背上高光、肚子陰影
    '<ellipse cx="' + (big ? -6 : -4) + '" cy="' + (big ? -18 : -15) + '" rx="' + (big ? 24 : 16) + '" ry="5" fill="#fff" opacity=".38"/>' +
    '<path d="' + (big ? 'M-30 20 Q0 32 30 20' : 'M-22 18 Q0 28 22 18') + '" fill="none" stroke="' + ln + '" stroke-width="1.4" opacity=".35"/>' +
    (big ? '' : '<path d="M-20 -14 q8 -8 16 -2 q4 8 -6 10 q-12 2 -10 -8z" fill="#C98A6B" opacity=".55"/>') +
    // 近側兩條腿
    leg(big ? -22 : -16, false) + leg(big ? 26 : 20, false) +
    // 頭
    '<g class="head">' +
    '<path d="M' + (hx - 12) + ' ' + (hy - 14) + ' l-1 -' + (big ? 14 : 16) + ' l13 9 z" fill="' + dk + '" stroke="' + ln + '" stroke-width="1.5"/>' +
    '<circle cx="' + hx + '" cy="' + hy + '" r="' + hr + '" fill="url(#' + g + ')" stroke="' + ln + '" stroke-width="2"/>' +
    '<path d="M' + (hx - 2) + ' ' + (hy - 16) + ' q6 -' + (big ? 16 : 18) + ' 16 -4 q-6 4 -8 10 z" fill="url(#' + g + ')" stroke="' + ln + '" stroke-width="1.5"/>' +
    '<path d="M' + (hx + 1) + ' ' + (hy - 15) + ' q5 -9 10 -3" fill="none" stroke="#E47E8E" stroke-width="2.5" stroke-linecap="round"/>' +
    '<ellipse cx="' + (hx + 6) + '" cy="' + (hy + 8) + '" rx="5" ry="3" fill="#F07D90" opacity=".45"/>' +
    '<ellipse cx="' + (hx + 2) + '" cy="' + (hy - 4) + '" rx="' + (big ? 2.6 : 3.4) + '" ry="' + (big ? 3 : 4) + '" fill="#2E1F18"/><circle cx="' + (hx + 3) + '" cy="' + (hy - 5.5) + '" r="1.1" fill="#fff"/>' +
    (big ? '<path d="M' + (hx - 3) + ' ' + (hy - 10) + ' q5 -3 9 0" fill="none" stroke="#7A3A40" stroke-width="1.4" stroke-linecap="round"/>' : '') +
    '<ellipse cx="' + (hx + hr - 2) + '" cy="' + (hy + 3) + '" rx="' + (big ? 9 : 8) + '" ry="' + (big ? 7.5 : 7) + '" fill="url(#gSnout)" stroke="' + ln + '" stroke-width="1.6"/>' +
    '<ellipse cx="' + (hx + hr - 5) + '" cy="' + (hy + 3) + '" rx="1.5" ry="2.4" fill="#7A3A40"/><ellipse cx="' + (hx + hr + 1) + '" cy="' + (hy + 3) + '" rx="1.5" ry="2.4" fill="#7A3A40"/>' +
    '<path d="M' + (hx + 4) + ' ' + (hy + 12) + ' q4 3 8 0" fill="none" stroke="#7A3A40" stroke-width="1.4" stroke-linecap="round"/>' +
    '</g></g></g></g>';
}
function penHTML(){
  var plank = '';
  for(var i = 0; i < 9; i++) plank += '<rect x="' + (i * 64) + '" y="0" width="60" height="22" rx="3" fill="#8A5A34" stroke="#5C3A1E"/>';
  return '<svg viewBox="0 0 560 210" role="img" aria-label="豬圈示意：左邊是踏板，右邊是食槽">' +
    '<defs><radialGradient id="gBig" cx="40%" cy="30%" r="75%"><stop offset="0" stop-color="#FFD9DD"/><stop offset=".6" stop-color="#F4B1BA"/><stop offset="1" stop-color="#E4919E"/></radialGradient>' +
    '<radialGradient id="gSmall" cx="40%" cy="30%" r="75%"><stop offset="0" stop-color="#FFEAEC"/><stop offset=".6" stop-color="#F9C6CD"/><stop offset="1" stop-color="#EDA5B0"/></radialGradient>' +
    '<radialGradient id="gSnout" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#FBC3CB"/><stop offset="1" stop-color="#E68A99"/></radialGradient></defs>' +
    '<rect x="0" y="0" width="560" height="210" fill="#E9D8A6"/><path d="M0 150 Q140 135 280 150 T560 148 V210 H0Z" fill="#CDB77A" opacity=".6"/>' +
    '<g>' + plank + '</g><g transform="translate(0,188)">' + plank + '</g>' +
    '<g transform="translate(40,96)"><rect x="-14" y="-10" width="46" height="60" rx="4" fill="#7A4B2A"/><rect id="lever" x="-6" y="34" width="30" height="10" rx="2" fill="#C9732E" stroke="#5C3A1E"/><text x="9" y="68" text-anchor="middle" class="pen-t">踏板</text></g>' +
    '<g transform="translate(470,140)"><path d="M-48 0 h96 l-10 26 h-76z" fill="#6B4423" stroke="#3E2814"/><ellipse cx="0" cy="2" rx="44" ry="6" fill="#E3B04B"/><circle cx="-18" cy="-1" r="4" fill="#D9822B"/><circle cx="6" cy="-2" r="4" fill="#E59A3A"/><circle cx="22" cy="0" r="3.5" fill="#C96F28"/><text x="52" y="22" text-anchor="start" class="pen-t">食槽</text></g>' +
    pigSVG('pigBig', 1.25, 'big') + pigSVG('pigSmall', .78, 'small') +
    '<text id="tagBig" class="pig-tag" text-anchor="middle"></text><text id="tagSmall" class="pig-tag" text-anchor="middle"></text></svg>';
}
// 依結局把兩隻豬放到踏板或食槽旁
function placePigs(a){
  var c = a.ne.length === 1 ? a.ne[0] : a.type === 'multi' ? a.ne[0] : '';
  var bigAt = c ? c[0] : '?', smallAt = c ? c[1] : '?';
  function pos(at, big){ return at === 'P' ? (big ? 120 : 110) : at === 'W' ? (big ? 360 : 400) : 250; }
  var bx = pos(bigAt, true), sx = pos(smallAt, false);
  if(bigAt === 'P' && smallAt === 'P'){ bx = 135; sx = 262; }
  else if(bigAt === 'W' && smallAt === 'W'){ bx = 300; sx = 405; }
  var gb = $('pigBig'), gs = $('pigSmall'); if(!gb) return;
  gb.style.transform = 'translate(' + bx + 'px,128px)'; gs.style.transform = 'translate(' + sx + 'px,150px)';
  gb.classList.toggle('press', bigAt === 'P'); gs.classList.toggle('press', smallAt === 'P');
  gb.classList.toggle('eat', bigAt === 'W'); gs.classList.toggle('eat', smallAt === 'W');
  $('lever').classList.toggle('down', bigAt === 'P' || smallAt === 'P');
  var tb = $('tagBig'), ts = $('tagSmall'), p = a.p;
  tb.setAttribute('x', bx); tb.setAttribute('y', 62); tb.textContent = '大豬・' + p.bigName + (bigAt === '?' ? '（猶豫）' : '：' + NM[bigAt]);
  ts.setAttribute('x', sx); ts.setAttribute('y', 112); ts.textContent = '小豬・' + p.smallName + (smallAt === '?' ? '（猶豫）' : '：' + NM[smallAt]);
  // 3D 豬圈（pen3d.js 載入成功才有；失敗就留 2D）
  if(window.PEN3D){ var pen = $('pen'); pen.classList.add('has3d'); PEN3D.attach(pen); PEN3D.update({bigAt:bigAt, smallAt:smallAt, bigName:p.bigName, smallName:p.smallName}); }
}

/* ---------- 收益矩陣 ---------- */
function matrixTable(a, cap){
  var p = a.p, u = esc(p.unit), m = a.m;
  function cell(c){
    var ne = a.ne.indexOf(c) >= 0, pd = a.pareto[c];
    return '<td class="cell' + (ne ? ' ne' : '') + '"><div class="cn">' + D.CELL_NAME[c] + (ne ? ' <span class="star">★ 均衡</span>' : '') + '</div>' +
      '<div class="pay"><span class="pb">大 <b class="num">' + m[c][0] + '</b></span><span class="ps">小 <b class="num">' + m[c][1] + '</b></span></div>' +
      (pd ? '<div class="small">兩邊都不如「' + D.CELL_NAME[pd] + '」</div>' : '') + '</td>';
  }
  return '<table class="mx"><caption>' + (cap || '') + '收益（' + u + '）：每格「大＝' + esc(p.bigName) + '、小＝每一家' + esc(p.smallName) + '」</caption>' +
    '<tr><th></th><th>小豬 按</th><th>小豬 等</th></tr><tr><th>大豬 按</th>' + cell('PP') + cell('PW') + '</tr><tr><th>大豬 等</th>' + cell('WP') + cell('WW') + '</tr></table>';
}
function matrixHTML(a){
  var p = a.p, u = esc(p.unit);
  var h = '<div class="card sign">' + matrixTable(a) + '</div>';
  h += '<div class="card sign"><h3>🔍 一步一步推</h3><ol class="steps">' + a.elim.steps.map(function(s){ return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' +
    '<p><b>互相最佳回應（奈許均衡）：</b>' + (a.ne.length ? a.ne.map(function(c){ return '「' + D.CELL_NAME[c] + '」'; }).join('、') : '沒有，雙方會一直想換') + '</p>' +
    (a.mixed ? '<p><b>用機率看：</b>大豬按的機率約 <span class="num">' + a.mixed.pBig + '%</span>、小豬按的機率約 <span class="num">' + a.mixed.pSmall + '%</span>，平均收益 大 <span class="num">' + a.mixed.pay[0] + '</span>／小 <span class="num">' + a.mixed.pay[1] + '</span> ' + u + '。</p>' : '') +
    '<p><b>小豬搭便車多拿：</b><span class="num">' + a.freeRide + '</span> ' + u + '（大豬按時，小豬「等」比「也按」多賺的部分）</p>' +
    '<p class="small">整體來看收益最高的格子是「' + D.CELL_NAME[a.bestWelfare] + '」（大豬＋全部小豬合計 ' + a.welfare[a.bestWelfare] + ' ' + u + '）' + (a.ne.indexOf(a.bestWelfare) < 0 ? '，但它不是均衡，沒人會自己走過去。' : '。') + '</p></div>';
  return h;
}

/* ---------- 敏感度地圖 ---------- */
var YK = {shBig:'小豬搭便車份額（大豬按、小豬等）', shBoth:'兩邊都按時小豬份額', shSmall:'小豬按、大豬等時小豬份額'};
function mapHTML(a){
  var yk = V.yKey || 'shBig', g = D.grid(S.input, {n:24, yKey:yk}), W = 480, H = 300, L = 54, B = 40, cw = W / g.n, ch = H / g.n;
  var s = '<svg class="heat" viewBox="0 0 ' + (W + L + 10) + ' ' + (H + B + 10) + '" role="img" aria-label="敏感度地圖">';
  g.cells.forEach(function(c){ s += '<rect data-cx="' + c.x + '" data-cy="' + c.y + '" x="' + (L + c.i * cw) + '" y="' + (10 + H - (c.j + 1) * ch) + '" width="' + (cw + .5) + '" height="' + (ch + .5) + '" fill="' + D.TYPES[c.type].color + '"><title>成本 ' + c.x + '、份額 ' + c.y + '%：' + D.TYPES[c.type].short + '</title></rect>'; });
  for(var t = 0; t <= 4; t++){
    s += '<text class="ax" x="' + (L + t / 4 * W) + '" y="' + (H + 28) + '" text-anchor="middle">' + Math.round(t / 4 * g.xMax) + '</text>';
    s += '<text class="ax" x="' + (L - 6) + '" y="' + (14 + H - t / 4 * H) + '" text-anchor="end">' + Math.round(t / 4 * g.yMax) + '%</text>';
  }
  var cx = L + Math.min(1, g.cur.x / g.xMax) * W, cy = 10 + H - g.cur.y / g.yMax * H;
  s += '<circle cx="' + cx + '" cy="' + cy + '" r="9" fill="none" stroke="#fff" stroke-width="4"/><circle cx="' + cx + '" cy="' + cy + '" r="9" fill="none" stroke="#2E2219" stroke-width="2"/><text class="ax me" x="' + (cx + 12) + '" y="' + (cy - 10) + '">現在</text></svg>';
  var used = {}; g.cells.forEach(function(c){ used[c.type] = 1; });
  return '<div class="card sign"><h3>🗺 換個數字，結局會變嗎？</h3><p class="small">橫軸：大豬按踏板成本（' + esc(a.p.unit) + '，小豬成本跟著等比例變）。縱軸可選。點任一格就把那組數字套用到設定。</p>' +
    '<label class="fld noprint" style="max-width:24rem">縱軸<select id="yKey">' + Object.keys(YK).map(function(k){ return '<option value="' + k + '"' + (k === yk ? ' selected' : '') + '>' + YK[k] + '</option>'; }).join('') + '</select></label>' +
    '<div class="heat-wrap">' + s + '</div><div class="legend">' + Object.keys(D.TYPES).filter(function(k){ return used[k]; }).map(function(k){ return '<span><i style="background:' + D.TYPES[k].color + '"></i>' + D.TYPES[k].short + '</span>'; }).join('') + '</div></div>';
}

/* ---------- 改變賽局的槓桿 ---------- */
function leverHTML(a){
  var ef = D.leverEffects(S.input), u = esc(a.p.unit), side = {small:'小豬招式', big:'大豬招式', both:'一起'};
  var h = '<div class="card sign"><h3>🔧 改變賽局的槓桿</h3><p class="small">勾選想採用的做法，下方會用「套用後」的數字重算。幅度是示意值，請依實際情況改設定。標 ⭐ 的是你這一方可以出手的。</p><div class="levers">';
  ef.forEach(function(e){
    var l = D.leverById(e.id), on = S.levers.indexOf(e.id) >= 0;
    h += '<label class="lever' + (on ? ' on' : '') + (e.forMe ? ' mine' : '') + '"><input type="checkbox" data-lever="' + e.id + '"' + (on ? ' checked' : '') + '>' +
      '<span class="lt">' + (e.forMe ? '⭐ ' : '') + esc(l.t) + ' <em>' + side[l.side] + '</em></span><span class="small">' + esc(l.how) + '</span>' +
      '<span class="le">' + esc(e.eff) + '｜結局：' + D.TYPES[e.before].short + (e.changed ? ' → <b>' + D.TYPES[e.after].short + '</b>' : '（不變）') + '｜我方 ' + (e.gain >= 0 ? '+' : '') + e.gain + ' ' + u + '</span></label>';
  });
  h += '</div></div>';
  if(S.levers.length){
    var a1 = D.analyze(D.applyLevers(S.input, S.levers));
    h += '<div class="card sign"><h3>⚖ 套用前 vs 套用後</h3><div class="two">' + matrixTable(a, '套用前・') + matrixTable(a1, '套用後・') + '</div>' +
      '<p>結局：<b>' + a.info.short + '</b> → <b>' + a1.info.short + '</b>；我方收益 <span class="num">' + a.me + '</span> → <span class="num">' + a1.me + '</span> ' + u + '</p>' +
      '<div class="btns noprint"><button class="btn alt" data-act="bake">把套用後的數字寫回設定</button></div></div>';
  }
  return h;
}

/* ---------- 策略建議與下一步 ---------- */
function reportHTML(a){
  var rec = D.recommend(S.input), nx = D.nextSteps(S.input), u = esc(a.p.unit);
  var h = '<div class="card sign"><h3>📄 策略建議' + (a.p.product ? '：' + esc(a.p.product) : '') + '</h3>' +
    '<p class="verdict" style="border-color:' + a.info.color + '"><b>' + a.info.t + '</b><br>' + a.info.d + '</p>' +
    '<p class="small">我方是' + (a.p.role === 'big' ? '大豬（' + esc(a.p.bigName) + '）' : '小豬（' + esc(a.p.smallName) + '）') + '，照目前數字的收益約 <span class="num">' + a.me + '</span> ' + u + (S.guess ? '　<span class="tag">含 AI 推測數字</span>' : '') + (S.src ? '　<span class="tag">來源：' + esc(S.src) + '</span>' : '') + '</p>' +
    '<ol class="rec">' + rec.map(function(r){ return '<li><b>' + esc(r.t) + '</b><br><span class="small">' + esc(r.why) + '</span></li>'; }).join('') + '</ol>' +
    (S.levers.length ? '<p class="small">已選的槓桿：' + S.levers.map(function(id){ return D.leverById(id).t; }).join('、') + '</p>' : '') + '</div>';
  h += '<div class="card sign"><h3>➡ 下一步：接到其他工具</h3><div class="next">' +
    nx.map(function(n){ return n.id === 'ogsm' ? '<a class="nx ogsm" href="' + esc(D.ogsmUrl(S.input, S.levers)) + '" target="_blank" rel="noopener" data-act="toOgsm"><b>🧭 帶到 ' + n.name + '</b><span>' + n.why + '（自動帶入 O、G、S、M，數字標「推測」）</span></a>' :
      '<a class="nx" href="' + esc(n.url) + '" target="_blank" rel="noopener"><b>' + n.name + '</b><span>' + n.why + '</span></a>'; }).join('') + '</div></div>';
  h += '<div class="card sign noprint"><h3>💾 帶走結果</h3><div class="btns"><button class="btn" data-act="share">🔗 複製分享連結</button><button class="btn alt" data-act="md">⬇ 下載 Markdown</button><button class="btn alt" data-act="print">🖨 列印／存 PDF</button></div></div>';
  h += '<div class="card sign noprint"><h3>🤖 AI 寫成給團隊看的說明</h3><p class="small">AI 只把規則算好的結果寫成白話，不改結局與數字；AI 產生的文字請自行確認後再使用。沒有金鑰也可以複製提示詞，貼到任何 AI。</p>' +
    '<div class="btns"><button class="btn" data-act="aiExplain">✨ 請 AI 寫說明</button><button class="btn alt" data-act="aiCopy">📋 複製提示詞</button></div><div id="aiOut" class="small" style="white-space:pre-wrap;margin-top:.5rem"></div></div>';
  return h;
}

// 輸入時只更新結果、不重繪表單，焦點才不會跑掉
function refresh(){
  var a = D.analyze(S.input);
  if($('pen') && !$('pigBig')) $('pen').innerHTML = penHTML();
  placePigs(a);
  var el = $('result');
  if(el){ el.style.borderLeftColor = a.info.color; el.innerHTML = '<div class="rt">' + a.info.t + '</div><div>' + a.info.d + '</div><div class="small2">我方收益約 <b>' + a.me + '</b> ' + esc(a.p.unit) + '　・　看 <a href="#" data-goto="matrix">📊 收益矩陣</a>、<a href="#" data-goto="lever">🔧 改變賽局</a>、<a href="#" data-goto="report">📄 建議</a></div>'; }
  var gt = $('guessTag'); if(gt) gt.innerHTML = S.guess ? '<span class="tag">含 AI 推測數字，請確認</span>' : '';
  document.querySelectorAll('.chip').forEach(function(b){ var sc = D.SCENARIOS.filter(function(x){ return x.id === b.dataset.scn; })[0]; b.classList.toggle('on', !!sc && JSON.stringify(D.normalize(sc.x)) === JSON.stringify(a.p)); });
  document.querySelectorAll('[data-role]').forEach(function(b){ b.setAttribute('aria-pressed', b.dataset.role === a.p.role); });
  if($('panel-matrix')) $('panel-matrix').innerHTML = matrixHTML(a);
  if($('panel-map')) $('panel-map').innerHTML = mapHTML(a);
  if($('panel-lever')) $('panel-lever').innerHTML = leverHTML(a);
  if($('panel-report')) $('panel-report').innerHTML = reportHTML(a);
}
function setInput(patch, src, guess){
  S.input = D.normalize(Object.assign({}, S.input, patch)); S.src = src || ''; S.guess = !!guess; save(); render();
}
function gotoTab(t){ V.tab = t; lsSet('tab', t); document.querySelectorAll('.tabs button').forEach(function(b){ b.setAttribute('aria-selected', b.dataset.tab === t); }); document.querySelectorAll('.panel').forEach(function(s){ s.hidden = s.dataset.p !== t; }); window.scrollTo(0, 0); }

/* ---------- AI ---------- */
function factText(){
  var a = D.analyze(S.input), p = a.p, rec = D.recommend(S.input);
  return '產品／市場：' + (p.product || '（未填）') + '\n大豬（大廠）：' + p.bigName + '；小豬（小廠）：' + p.smallName + '（' + p.N + ' 家）；我方是' + (p.role === 'big' ? '大豬' : '小豬') + '\n' +
    '市場餅 ' + p.V + ' ' + p.unit + '；大豬按踏板成本 ' + p.cB + '、小豬 ' + p.cS + '；小豬份額：大豬按時 ' + p.shBig + '%、小豬按時 ' + p.shSmall + '%、都按 ' + p.shBoth + '%\n' +
    '收益矩陣（大, 每家小）：' + D.CELLS.map(function(c){ return D.CELL_NAME[c] + ' (' + a.m[c].join(', ') + ')'; }).join('；') + '\n' +
    '規則判斷的結局：' + a.info.t + '（' + a.info.d + '）\n規則建議：\n' + rec.map(function(r, i){ return (i + 1) + '. ' + r.t + '——' + r.why; }).join('\n') +
    (S.levers.length ? '\n已選槓桿：' + S.levers.map(function(id){ return D.leverById(id).t; }).join('、') : '');
}
function aiPrompt(){
  return '請用親切、具體的繁體中文（台灣用語），把下面「智豬賽局」的分析寫成一段給團隊看的說明（300 字內）：先講結論，再講為什麼，最後列 3 個這個月可以做的行動。\n規則：不要更改任何數字與結局判斷；不要編造公司名、人名或統計數字；不要模仿任何真實人物的說話方式；不確定的地方標示【請查證】。\n\n' + factText();
}
function guessPrompt(sentence){
  return '我想用「智豬賽局」分析下面的情況。請依情況推估數字（推估即可，我會再確認），只回傳 JSON，不要其他文字。\n\n情況：' + (sentence || '（未填）') + '\n\n' +
    'JSON 格式：{"product":"產品或新市場","bigName":"大廠名稱（可寫類型，不要編造真實公司）","smallName":"小廠名稱","role":"small 或 big（我方是哪一邊）","unit":"萬元","V":市場教育成功後多出來的總收益,"cB":大廠做市場教育的成本,"cS":一家小廠做的成本,"shBig":大廠做、小廠等時全部小廠吃到的百分比,"shSmall":小廠做、大廠等時全部小廠吃到的百分比,"shBoth":兩邊都做時全部小廠吃到的百分比,"N":小廠家數}';
}
function applyAiJson(txt){
  var j = window.TOOL_AI ? TOOL_AI.parseJson(txt) : JSON.parse(txt);
  var keep = {}; ['product', 'bigName', 'smallName', 'role', 'unit', 'V', 'cB', 'cS', 'shBig', 'shSmall', 'shBoth', 'N'].forEach(function(k){ if(j[k] !== undefined) keep[k] = j[k]; });
  if(!Object.keys(keep).length) throw new Error('回覆裡沒有可用的欄位');
  setInput(keep, 'AI 推測', true); toast('已套用 AI 推測的數字，請逐一確認');
}
function copyText(text, msg){
  function fb(){ var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try{ document.execCommand('copy'); toast(msg); }catch(e){ toast('複製失敗，請手動選取'); } ta.remove(); }
  if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function(){ toast(msg); }, fb); else fb();
}
function aboutHTML(){
  return '<div class="card sign"><h3>什麼是智豬賽局</h3><p>豬圈的一頭有踏板，按下去另一頭的食槽會掉出食物。按的那隻要先跑過去按、再跑回來，另一隻站在食槽旁先吃。結果常常是：<b>大豬去按，小豬等著吃</b>——小豬「什麼都不做」反而是最好的選擇。</p>' +
    '<p>換到商場上：踏板＝市場教育、研發、品類廣告這類「大家都會受益」的投入；大豬＝市場大廠；小豬＝小廠或新創。這個工具幫你算：照你的情況，誰該出錢、誰可以搭便車，以及怎麼改變遊戲規則。</p>' +
    '<p class="small">智豬賽局是賽局理論的公開概念（常見於經濟學與管理學教科書），本工具的說明、範例與槓桿清單為自行撰寫，範例情境與名稱全部虛構。結局由規則計算，AI 只負責寫說明。</p>' +
    '<h3 style="margin-top:.8rem">上下游怎麼接</h3><ul><li>⬅ 上游：<b>AI 電商競品分析系統</b>（匯出 JSON，評論數最多的當大豬）、<b>商業模式組合工作室</b>（歷史紀錄 JSON 帶入產品）。</li><li>➡ 下游：<b>OGSM 策略規劃表</b>（一鍵帶入 O／G／S／M）、品牌命名與商標初篩、會員點數制度設計、新品開發系統化工作坊、開店選址評估、開店經營模擬等，依結局推薦。</li></ul>' +
    '<p class="small">詳細步驟請看 <a href="manual.html">📖 操作手冊</a>。</p></div>';
}
/* ---------- 彈窗、警語、設定 ---------- */
function openModal(h){ $('modalBox').innerHTML = h; $('modal').classList.add('show'); $('modalBox').scrollTop = 0; var f = $('modalBox').querySelector('button,a,input'); if(f) f.focus(); }
function closeModal(){ $('modal').classList.remove('show'); }
var toastT;
function toast(m){ var o = document.querySelector('.toast'); if(o) o.remove(); var t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = m; document.body.appendChild(t); clearTimeout(toastT); toastT = setTimeout(function(){ t.remove(); }, 3000); }
// 使用警語：頁面上看得到（warn-line、頁尾、⚙），首次造訪自動跳出一次
var WARN_HTML = '<h2>⚠ 使用警語</h2><ul>' +
  '<li>本工具以賽局理論做策略推演，數字為使用者假設或推測值，結果僅供思考與教學參考，不構成投資或經營保證。</li>' +
  '<li>資料只存在這台裝置的瀏覽器，不會上傳；換裝置前請先在 ⚙ 下載備份檔。</li>' +
  '<li>結局（均衡）與建議由工具的規則計算；「改變賽局的槓桿」的影響幅度是自訂的示意值，不是實證數據。</li>' +
  '<li>範本情境、公司與品牌名稱全部虛構；AI 推測的數字會標示「推測」，請自行確認。</li>' +
  '<li>智豬賽局是公開的賽局理論概念；本工具的說明與範例為自行撰寫。真實市場還有法規、資金、時間等因素，請搭配實際查證與專業意見。</li>' +
  '<li>本工具為非官方工具，與可選用的 AI 服務（Gemini、OpenAI、Claude 等）無隸屬或合作關係，各名稱為其所有者的商標。</li></ul>';
function showWarn(){ openModal(WARN_HTML + '<div class="vstack"><button class="btn" data-act="close">我知道了</button></div>'); }
function sec(id, title, val, body){ return '<details class="set-sec" data-sec="' + id + '"><summary><span class="sst">' + title + '</span><span class="ssv">' + esc(val) + '</span></summary><div class="set-body">' + body + '</div></details>'; }
function openSettings(){
  var xl = lsGet('fsize') === 'xl';
  openModal('<div class="bar"><h2 style="flex:1 1 0">⚙ 常用設定</h2><button class="ibtn" data-act="foldall">全部展開／收合</button></div>' +
    sec('data', '資料', '只存在這台裝置', '<p class="small">換電腦或手機前先下載備份檔，再到新裝置還原。</p><div class="vstack"><button class="btn" data-act="backup">下載備份檔</button><button class="btn alt" data-act="restore">從備份檔還原</button><button class="btn alt" data-act="undoShare">復原開分享連結前的設定</button><button class="btn red" data-act="wipe">清除全部資料</button></div><input type="file" id="restoreFile" accept=".json,application/json" hidden>') +
    sec('ai', '🤖 AI 設定', window.TOOL_AI ? TOOL_AI.status() : '', window.TOOL_AI ? TOOL_AI.settingsHTML() : '') +
    sec('view', '顯示', xl ? '大字' : '標準字', '<div class="vstack"><button class="btn' + (xl ? ' alt' : '') + '" data-fontsize="m">標準字</button><button class="btn' + (xl ? '' : ' alt') + '" data-fontsize="xl">大字</button></div>') +
    sec('about', '關於本工具', '', '<p>👤 創作者 Mark Tsai（蔡豐全）<br><a href="manual.html#creator">創作者資料與聯絡方式</a></p><div class="vstack"><a class="btn alt" href="manual.html">📖 操作手冊</a><button class="btn alt" data-act="warn">⚠ 使用警語</button>' +
      (standalone ? '' : '<button class="btn alt" data-act="install">📲 加入主畫面</button>') + '</div><p class="small" style="margin-top:.5rem">訪客數 <img src="' + COUNTER + '" alt="訪客次數" height="20" loading="lazy" style="vertical-align:middle"></p>') +
    '<div class="vstack"><button class="btn" data-act="close">關閉</button></div>');
  var open = lsJson('fold', []);
  document.querySelectorAll('.set-sec').forEach(function(d){ d.open = open.indexOf(d.dataset.sec) >= 0; d.addEventListener('toggle', saveFold); });
  $('restoreFile').addEventListener('change', restoreFile);
  if(window.TOOL_AI) TOOL_AI.bind(function(){ openSettings(); var d = document.querySelector('.set-sec[data-sec="ai"]'); if(d) d.open = true; });
}
function saveFold(){ var o = []; document.querySelectorAll('.set-sec').forEach(function(d){ if(d.open) o.push(d.dataset.sec); }); lsSet('fold', JSON.stringify(o)); }
function applyView(){ document.documentElement.dataset.fsize = lsGet('fsize') === 'xl' ? 'xl' : 'm'; }

/* ---------- 檔案 ---------- */
function download(name, text, type){ var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type:type})); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 500); }
function restoreFile(ev){
  var f = ev.target.files[0]; if(!f) return;
  var rd = new FileReader();
  rd.onload = function(){
    try{ var j = JSON.parse(rd.result); if(j.app !== 'boxed-pigs-strategy' || !j.state || !j.state.input) throw 0; S = fixState(j.state); save(); closeModal(); render(); toast('已還原備份'); }
    catch(e){ toast('這不是智豬賽局策略台的備份檔'); }
  };
  rd.readAsText(f);
}

/* ---------- 事件 ---------- */
var ACT = {
  settings:openSettings, close:closeModal, warn:showWarn, print:function(){ window.print(); },
  foldall:function(){ var d = document.querySelectorAll('.set-sec'), any = Array.prototype.some.call(d, function(x){ return !x.open; }); d.forEach(function(x){ x.open = any; }); saveFold(); },
  reset:function(){ S.input = Object.assign({}, D.BASE, {product:S.input.product, bigName:S.input.bigName, smallName:S.input.smallName, role:S.input.role, unit:S.input.unit}); S.guess = false; save(); render(); toast('已換回經典數字'); },
  parse:function(){ var r = D.parseSentence($('sentence').value); if(!r.hit.length){ $('parseMsg').textContent = '沒有找到可以用的資訊。可以寫：我們是小店／大廠、市場多少萬、廣告花多少萬、幾家同業。'; return; } setInput(r.patch, '一句話設定', false); toast('找到：' + r.hit.join('、')); },
  aiGuessCopy:function(){ copyText(guessPrompt($('sentence').value), '已複製提示詞，貼到任何 AI 後把回覆貼回下方'); },
  aiGuess:function(){
    var msg = $('parseMsg'), sen = $('sentence').value;
    if(!sen.trim()){ msg.textContent = '請先描述你的情況'; return; }
    if(!window.TOOL_AI || !TOOL_AI.ready()){ msg.textContent = '還沒有設定 AI 金鑰：到 ⚙ 常用設定 →「🤖 AI 設定」填入，或按「📋 複製估數字提示詞」。'; return; }
    msg.textContent = 'AI 推估中…';
    TOOL_AI.callLLM(guessPrompt(sen), null, true, function(m){ msg.textContent = m; }).then(function(t){ try{ applyAiJson(t); }catch(e){ msg.textContent = '❌ ' + e.message; } }, function(e){ msg.textContent = '❌ ' + e.message; });
  },
  aiPasteApply:function(){ try{ applyAiJson($('aiPaste').value); }catch(e){ $('parseMsg').textContent = '❌ ' + e.message; } },
  import:function(){ $('importFile').click(); },
  bake:function(){ var p = D.applyLevers(S.input, S.levers); S.levers = []; setInput(p, S.src, S.guess); toast('已把套用後的數字寫回設定'); },
  toOgsm:function(){ toast('已在新分頁打開 OGSM 策略規劃表，記得在那邊存成自己的'); },
  share:function(){ copyText(location.origin + location.pathname + '#s=' + D.shareCode(S.input, S.levers), '已複製分享連結（只含設定，不含其他資料）'); },
  md:function(){ download('智豬賽局-' + (P().product || '策略') + '-' + today() + '.md', mdText(), 'text/markdown'); },
  aiCopy:function(){ copyText(aiPrompt(), '已複製提示詞，可以貼到任何 AI'); },
  aiExplain:function(){
    var out = $('aiOut');
    if(!window.TOOL_AI || !TOOL_AI.ready()){ out.textContent = '還沒有設定 AI 金鑰：到 ⚙ 常用設定 →「🤖 AI 設定」填入，或按「📋 複製提示詞」貼到任何 AI。'; return; }
    out.textContent = 'AI 思考中…';
    TOOL_AI.callLLM(aiPrompt(), null, false, function(m){ out.textContent = m; }).then(function(t){ out.textContent = t; }, function(e){ out.textContent = '❌ ' + e.message; });
  },
  backup:function(){ download('智豬賽局策略台備份-' + today() + '.json', JSON.stringify({app:'boxed-pigs-strategy', v:1, saved:new Date().toISOString(), state:S}, null, 1), 'application/json'); },
  restore:function(){ $('restoreFile').click(); },
  undoShare:function(){ var pv = lsJson('prev', null); if(!pv){ toast('沒有可以復原的設定'); return; } S = fixState(pv); lsDel('prev'); save(); closeModal(); render(); toast('已復原'); },
  wipe:function(){ openModal('<h2>清除全部資料？</h2><p>這台裝置上的資料都會刪掉，無法復原。建議先下載備份檔。</p><div class="vstack"><button class="btn red" data-act="wipeYes">確定清除</button><button class="btn alt" data-act="close">取消</button></div>'); },
  wipeYes:function(){ lsDel('state'); S = defaults(); closeModal(); render(); toast('已清除'); },
  install:function(){
    var m = ios ? '請按 Safari 下方的「分享」圖示，選「加入主畫面」。' : '請按瀏覽器網址列右側的安裝圖示，或右上角選單的「安裝應用程式／加到主畫面」。';
    if(window._dp){ window._dp.prompt(); window._dp.userChoice.then(function(){ window._dp = null; }); }
    else openModal('<h2>📲 加入主畫面</h2><p>' + m + '</p><div class="vstack"><button class="btn" data-act="close">知道了</button></div>');
  }
};
document.addEventListener('click', function(ev){
  var el = ev.target.closest('[data-act],[data-tab],[data-fontsize],[data-scn],[data-role],[data-goto],[data-cx]');
  if(!el){ if(ev.target.id === 'modal') closeModal(); return; }
  var ds = el.dataset;
  if(ds.act){ if(el.tagName === 'A' && ds.act !== 'toOgsm') ev.preventDefault(); if(ACT[ds.act]) ACT[ds.act](); return; }
  if(ds.scn){ var sc = D.SCENARIOS.filter(function(x){ return x.id === ds.scn; })[0]; if(sc){ S.levers = []; setInput(sc.x, '範本：' + sc.t, false); toast(sc.t + '：' + sc.d); } return; }
  if(ds.role){ setInput({role:ds.role}, S.src, S.guess); return; }
  if(ds.goto){ ev.preventDefault(); gotoTab(ds.goto); return; }
  if(ds.cx){ var q = {cB:Number(ds.cx)}; q.cS = S.input.cB > 0 ? Math.round(S.input.cS / S.input.cB * Number(ds.cx) * 100) / 100 : Number(ds.cx); q[V.yKey] = Number(ds.cy); setInput(q, S.src, S.guess); toast('已套用：成本 ' + ds.cx + '、份額 ' + ds.cy + '%'); return; }
  if(ds.tab){ V.tab = ds.tab; lsSet('tab', V.tab); document.querySelectorAll('.tabs button').forEach(function(b){ b.setAttribute('aria-selected', b.dataset.tab === V.tab); }); document.querySelectorAll('.panel').forEach(function(s){ s.hidden = s.dataset.p !== V.tab; }); return; }
  if(ds.fontsize){ lsSet('fsize', ds.fontsize); applyView(); openSettings(); return; }
});
document.addEventListener('input', function(ev){
  var t = ev.target, ds = t.dataset;
  if(ds.f){ S.input[ds.f] = t.type === 'number' ? (t.value === '' ? '' : Number(t.value)) : t.value; save(); refresh(); }
  else if(ds.lever){ var id = ds.lever; S.levers = S.levers.filter(function(x){ return x !== id; }); if(t.checked) S.levers.push(id); save(); refresh(); }
  else if(t.id === 'yKey'){ V.yKey = t.value; lsSet('yKey', t.value); refresh(); }
});
// 離開欄位時把空白或超出範圍的數字整理回合法值（只有真的被修正才動，避免吃掉使用者的下一次點擊）
document.addEventListener('change', function(ev){
  var t = ev.target;
  if(t.id === 'importFile') return importFile(t);
  if(t.dataset.f && t.type === 'number'){ var k = t.dataset.f, n = D.normalize(S.input); if(S.input[k] !== n[k]){ S.input[k] = n[k]; t.value = n[k]; save(); refresh(); } }
});
document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && $('modal').classList.contains('show')) closeModal(); });

/* ---------- 跑馬燈（工作區共用公告，不可關） ---------- */
function initMarquee(){
  var URL_ = "https://script.google.com/macros/s/AKfycbwKX0DNNbY8y4nf90BFTHtxgfqJcHHcZasRrgycl4QAe52_hkjMWSkYk4xOsqU-JPCROw/exec";
  var REFRESH = 20 * 60 * 1000, bar = $('marqueeBar'), track = $('marqueeTrack'), lastKey = null;
  function appendText(c, text){ var re = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, li = 0, m; while((m = re.exec(text))){ if(m.index > li) c.appendChild(document.createTextNode(text.slice(li, m.index))); var a = document.createElement('a'); a.href = m[2]; a.textContent = m[1]; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.style.color = 'inherit'; a.style.textDecoration = 'underline'; c.appendChild(a); li = re.lastIndex; } if(li < text.length) c.appendChild(document.createTextNode(text.slice(li))); }
  function renderM(items){
    if(!items || !items.length) return;
    var k = JSON.stringify(items); if(k === lastKey) return; lastKey = k; track.innerHTML = '';
    var fr = document.createDocumentFragment();
    function pass(){ items.forEach(function(it, i){ if(i > 0) fr.appendChild(document.createTextNode('　★　')); appendText(fr, String(it)); }); }
    pass(); fr.appendChild(document.createTextNode('　★　')); pass(); track.appendChild(fr);
    bar.classList.add('show'); document.body.classList.add('has-marquee');
    track.style.animationDuration = Math.max(track.scrollWidth / 2 / 60, 12) + 's';
  }
  function fetchM(){ fetch(URL_, {method:'POST', body:JSON.stringify({serial:''})}).then(function(r){ return r.json(); }).then(function(d){ if(d && Array.isArray(d.marquee) && d.marquee.length){ lsSet('marquee', JSON.stringify(d.marquee)); renderM(d.marquee); } }).catch(function(){}); }
  renderM(lsJson('marquee', [])); fetchM(); setInterval(fetchM, REFRESH);
}

/* ---------- 啟動 ---------- */
window.addEventListener('pen3d-ready', function(){ refresh(); });
window.addEventListener('beforeinstallprompt', function(e){ e.preventDefault(); window._dp = e; });
if('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('service-worker.js').catch(function(){});
(function(){ if(!window.TOOL_WATERMARK) return; var w = document.createElement('div'); w.id = 'pdfWatermark'; w.setAttribute('aria-hidden', 'true'); w.innerHTML = '<img alt="" src="' + window.TOOL_WATERMARK + '">'; document.body.appendChild(w); })();
function importFile(inp){
  var f = inp.files[0]; if(!f) return;
  var rd = new FileReader();
  rd.onload = function(){
    try{ var r = D.fromImport(JSON.parse(rd.result)); setInput(r.patch, r.from, false); toast('已從「' + r.from + '」帶入'); var m = $('parseMsg'); if(m) m.textContent = r.note; }
    catch(e){ var m2 = $('parseMsg'); if(m2) m2.textContent = '❌ ' + e.message; toast('帶入失敗'); }
    inp.value = '';
  };
  rd.readAsText(f);
}
function mdText(){
  var a = D.analyze(S.input), p = a.p, m = a.m, u = p.unit;
  return '# 智豬賽局策略' + (p.product ? '：' + p.product : '') + '\n\n- 日期：' + today() + '\n- 大豬：' + p.bigName + '；小豬：' + p.smallName + '（' + p.N + ' 家）；我方是' + (p.role === 'big' ? '大豬' : '小豬') + '\n- 市場餅 ' + p.V + ' ' + u + '；按踏板成本 大 ' + p.cB + '／小 ' + p.cS + '；小豬份額 ' + p.shBig + '%／' + p.shSmall + '%／' + p.shBoth + '%' + (S.guess ? '（含 AI 推測數字）' : '') +
    '\n\n## 收益矩陣（' + u + '，大, 每家小）\n\n| | 小豬 按 | 小豬 等 |\n|---|---|---|\n| 大豬 按 | ' + m.PP.join(', ') + ' | ' + m.PW.join(', ') + ' |\n| 大豬 等 | ' + m.WP.join(', ') + ' | ' + m.WW.join(', ') + ' |\n\n## 結局\n\n**' + a.info.t + '**：' + a.info.d +
    '\n\n## 建議\n\n' + D.recommend(S.input).map(function(r, i){ return (i + 1) + '. **' + r.t + '**——' + r.why; }).join('\n') +
    (S.levers.length ? '\n\n已選槓桿：' + S.levers.map(function(id){ return D.leverById(id).t; }).join('、') : '') +
    '\n\n## 下一步\n\n' + D.nextSteps(S.input).map(function(n){ return '- [' + n.name + '](' + n.url + ')：' + n.why; }).join('\n') + '\n\n> 智豬賽局策略台產生。數字為假設或推測，結果僅供思考參考。\n';
}
function readHash(){
  var mm = /^#s=([A-Za-z0-9_-]+)$/.exec(location.hash); if(!mm) return;
  try{ var r = D.readShare(mm[1]); lsSet('prev', JSON.stringify(S)); S = {input:r.p, levers:r.l, guess:false, src:'分享連結'}; save(); render(); toast('已載入分享的設定（原本的設定可在 ⚙ 資料 復原）'); }
  catch(e){ toast('這個分享連結打不開，可能沒有複製完整'); }
  history.replaceState(null, '', location.pathname + location.search);
}
applyView(); render(); initMarquee(); readHash();
if(!lsGet('warnSeen')){ lsSet('warnSeen', '1'); showWarn(); }
// 測試掛鉤
window._tool = {render:render, get S(){ return S; }, get V(){ return V; }};
})();
