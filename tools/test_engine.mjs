// node tools/test_engine.mjs
import {createRequire} from 'node:module';
const require = createRequire(import.meta.url);
const M = require('../data.js');
let n = 0, bad = 0;
const near = (a, b, e = 1e-6) => a === b || Math.abs(a - b) <= e * Math.max(1, Math.abs(b));
function eq(name, got, want){ n++; const ok = typeof want === 'number' ? near(got, want) : JSON.stringify(got) === JSON.stringify(want); if(!ok){ bad++; console.log('✗', name, '\n  得到', got, '\n  應為', want); } }
function ok(name, cond, extra){ n++; if(!cond){ bad++; console.log('✗', name, extra === undefined ? '' : extra); } }

// 1. 經典數字（教科書 ×10）：一起按 (50,10)、大豬按 (40,40)、小豬按 (90,-10)、都不按 (0,0)
let m = M.matrix(M.BASE);
eq('PP', m.PP, [50, 10]); eq('PW', m.PW, [40, 40]); eq('WP', m.WP, [90, -10]); eq('WW', m.WW, [0, 0]);
let a = M.analyze(M.BASE);
eq('經典均衡＝大豬按小豬等', a.ne, ['PW']); eq('類型 pig', a.type, 'pig');
eq('小豬有優勢策略：等', a.dominant.small, 'W'); eq('大豬沒有優勢策略', a.dominant.big, '');
eq('刪劣勢後剩 PW', a.elim.left, 'PW'); eq('搭便車多拿 30', a.freeRide, 30); eq('我方（小豬）收益 40', a.me, 40);

// 2. 八個範本的結局
const want = {tea:'pig', tour:'pig', ev:'pig', veg:'none', course:'both', gift:'reverse', pet:'multi', ai:'pig'};
M.SCENARIOS.forEach(s => eq('範本 ' + s.id, M.analyze(s.x).type, want[s.id]));
let pet = M.analyze(M.SCENARIOS.find(s => s.id === 'pet').x);
eq('寵物鮮食兩個均衡', pet.ne, ['PW', 'WP']);
// 手算：小豬無差異 pb*(20-45)+(1-pb)*(20-0)=0 → pb=20/45=44.44%
ok('寵物鮮食混合機率 44.44%', pet.mixed && near(pet.mixed.pBig, 44.44, 1e-3), pet.mixed);

// 3. 都不按
let veg = M.analyze(M.SCENARIOS.find(s => s.id === 'veg').x);
eq('植物肉都不按', veg.ne, ['WW']);

// 4. 手算：PP:(-40,70) PW:(40,0) WP:(10,80) WW:(0,0) → WP
eq('反過來', M.analyze({V:100, cB:60, cS:10, shBig:0, shSmall:90, shBoth:80, N:1}).type, 'reverse');

// 5. N 家小豬平分
let n4 = M.matrix({V:100, cB:20, cS:20, shBig:40, shSmall:10, shBoth:30, N:4});
eq('N=4 小豬搭便車', n4.PW[1], 10); eq('N=4 一起按', n4.PP[1], -12.5);

// 6. 槓桿
let p2 = M.applyLevers(M.BASE, ['lock']);
eq('鎖住成果 份額 40→25', p2.shBig, 25); eq('一起按 30→20', p2.shBoth, 20);
eq('聯盟 成本', M.applyLevers(M.BASE, ['ally']).cS, 10);
eq('不存在的槓桿忽略', M.applyLevers(M.BASE, ['nope']).shBig, 40);
let ef = M.leverEffects(M.BASE);
eq('槓桿 9 條', ef.length, 9);
ok('小豬視角 lock 不算給我', !ef.find(e => e.id === 'lock').forMe);
ok('快速跟隨對小豬有利', ef.find(e => e.id === 'fast').gain > 0);
ok('植物肉：有槓桿能改變結局', M.leverEffects(M.SCENARIOS.find(s => s.id === 'veg').x).some(e => e.changed));

// 7. 建議與下一步
ok('建議至少 2 條', M.recommend(M.BASE).length >= 2);
Object.keys(M.TYPES).forEach(t => ok('TYPES ' + t + ' 有文字', M.TYPES[t].t && M.TYPES[t].d));
M.SCENARIOS.forEach(s => { ok('建議 ' + s.id, M.recommend(s.x).length >= 1); ok('下一步 ' + s.id, M.nextSteps(s.x)[0].id === 'ogsm'); });

// 8. OGSM 匯出格式
let og = M.toOgsm(Object.assign({}, M.BASE, {product:'穀物奶茶'}), ['fast', 'niche']);
eq('OGSM 策略 2 條', og.strats.length, 2);
ok('OGSM id 格式', og.goals.every(g => /^g[a-z0-9]{1,12}$/.test(g.id)) && og.strats.every(s => /^s[a-z0-9]{1,12}$/.test(s.id) && /^k/.test(s.kpis[0].id) && /^a/.test(s.acts[0].id)));
ok('OGSM 有 O', og.o.length > 5 && og.o.length < 400);
ok('OGSM 數字標推測', og.goals.every(g => g.guess === true));
let url = M.ogsmUrl(M.BASE, []);
ok('OGSM 網址', /^https:\/\/m255525\.github\.io\/ogsm-strategy-planner\/#s=j\.[A-Za-z0-9_-]+$/.test(url));
eq('OGSM 網址可解回', JSON.parse(M.unb64url(url.split('#s=j.')[1])).name, '智豬賽局策略');
ok('沒選槓桿時自動挑對我有利的', M.toOgsm(M.BASE, []).strats.length >= 1);

// 9. 分享連結
let rs = M.readShare(M.shareCode(Object.assign({}, M.BASE, {product:'中文 測試'}), ['lock', 'x']));
eq('分享還原產品', rs.p.product, '中文 測試'); eq('分享只留合法槓桿', rs.l, ['lock']);

// 10. 匯入
let eca = {app:'ecommerce-competitor-analyzer', version:1, records:[{input:{me:{name:'小農果乾', price:300, reviews:20}, comps:[{name:'大廠果乾', price:250, reviews:900}, {name:'B牌', reviews:50}, {name:''}]}}]};
let im = M.fromImport(eca);
eq('競品：大豬是評論最多的', im.patch.bigName, '大廠果乾'); eq('我是小豬', im.patch.role, 'small'); eq('產品', im.patch.product, '小農果乾');
eq('商業模式帶入產品', M.fromImport({app:'business-model-pattern-studio', items:[{state:{ctx:{product:'寵物鮮食訂閱'}}}]}).patch.product, '寵物鮮食訂閱');
let threw = false; try{ M.fromImport({app:'x'}); }catch(e){ threw = true; } ok('看不懂的檔案丟錯誤', threw);

// 11. 一句話
let ps = M.parseSentence('我們是巷口小店，市場大概 200 萬，大廠廣告花 50 萬，附近 3 家同業');
eq('一句話：小廠', ps.patch.role, 'small'); eq('一句話：市場', ps.patch.V, 200); eq('一句話：成本', ps.patch.cB, 50); eq('一句話：家數', ps.patch.N, 3);
eq('一句話：億', M.parseSentence('市場規模 1.5 億').patch.V, 15000);

// 12. 正規化
let p = M.normalize({V:'', cB:-5, shBig:150, N:0.2, role:'x', bigName:'<b>' + 'x'.repeat(50)});
eq('空白用預設', p.V, 100); eq('負成本變 0', p.cB, 0); eq('份額上限', p.shBig, 100); eq('家數至少 1', p.N, 1); eq('角色預設 small', p.role, 'small'); eq('名稱截斷', p.bigName.length, 20);

// 13. 敏感度地圖
let g = M.grid(M.BASE, {n:10});
eq('格數', g.cells.length, 100);
ok('地圖至少兩種結局', new Set(g.cells.map(c => c.type)).size >= 2);

// 14. 亂數：不會 NaN、類型合法、均衡格真的是互相最佳回應
const seen = {};
for(let i = 0; i < 4000; i++){
  const x = {V:Math.random() * 1000, cB:Math.random() * 500, cS:Math.random() * 500, shBig:Math.random() * 100, shSmall:Math.random() * 100, shBoth:Math.random() * 100, N:1 + Math.floor(Math.random() * 6), role:Math.random() < .5 ? 'big' : 'small'};
  const r = M.analyze(x); seen[r.type] = 1;
  ok('亂數 #' + i + ' 類型', M.TYPES[r.type], x);
  ok('亂數 #' + i + ' 收益有限', isFinite(r.me) && isFinite(r.pay[0]), x);
  r.ne.forEach(c => {
    const o = c[0] === 'P' ? 'W' : 'P', os = c[1] === 'P' ? 'W' : 'P';
    ok('亂數 #' + i + ' 大豬不想換', r.m[c][0] >= r.m[o + c[1]][0] - 1e-6, x);
    ok('亂數 #' + i + ' 小豬不想換', r.m[c][1] >= r.m[c[0] + os][1] - 1e-6, x);
  });
  if(r.type === 'cycle') ok('亂數 #' + i + ' 循環有混合策略', r.mixed, x);
  ok('亂數 #' + i + ' 建議', M.recommend(x).length >= 1, x);
}
console.log('亂數出現的結局：' + Object.keys(seen).join(' '));

console.log((bad ? '✗ ' : '✓ ') + (n - bad) + '/' + n + ' 通過');
process.exit(bad ? 1 : 0);
