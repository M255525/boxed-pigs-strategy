# 端對端測試：python tools/e2e_bps.py [截圖資料夾]
# 自己在 port 8930 起靜態伺服器（不佔用正式預覽的 8920）
# 範本產生的部分只驗標準配備；這個工具自己的功能測試加在「主功能」那段。
import sys, io, os, json, subprocess, time, urllib.request
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', line_buffering=True)
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SHOTS = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'tools', '_shots')
os.makedirs(SHOTS, exist_ok=True)
PORT = 8930
BASE = 'http://127.0.0.1:%d/' % PORT
fails = []
def ok(name, cond, extra=''):
    print(('✓ ' if cond else '✗ ') + name + (('  ' + str(extra)) if extra and not cond else ''))
    if not cond: fails.append(name)

srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1', '--directory', ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
for _ in range(40):
    try: urllib.request.urlopen(BASE, timeout=1); break
    except Exception: time.sleep(.25)
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={'width': 1280, 'height': 900})
        # 擋掉訪客計數器，測試不灌「工具使用分析」的數字
        ctx.route('**/visitor-badge.laobi.icu/**', lambda r: r.abort())
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(BASE); pg.wait_for_timeout(700)

        # ---------- 標準配備 ----------
        ok('首次造訪跳出警語', pg.locator('#modal.show').count() == 1 and '使用警語' in pg.inner_text('#modalBox'))
        pg.click('#modalBox [data-act=close]')
        ok('重新整理不再跳警語', (pg.reload(), pg.wait_for_timeout(500), pg.locator('#modal.show').count() == 0)[2])
        ok('沒有 JS 錯誤', not errs, errs)
        ok('頁面上看得到警語入口', pg.locator('.warn-line [data-act=warn]').count() == 1)
        ok('頁尾有創作者、手冊、計數器', '創作者' in pg.inner_text('.foot') and pg.locator('.foot a[href="manual.html"]').count() == 1 and pg.locator('.foot img[src*="page_id=m255525.boxedpigsstrategy"]').count() == 1)
        ok('跑馬燈存在且沒有關閉鈕', pg.locator('#marqueeBar #marqueeTrack').count() == 1 and pg.locator('#marqueeBar button').count() == 0)
        css = pg.evaluate("Array.from(document.styleSheets).map(s=>{try{return Array.from(s.cssRules).map(r=>r.cssText).join('\\n')}catch(e){return ''}}).join('\\n')")
        ok('跑馬燈滑鼠移入暫停', 'paused' in css and '#marqueeBar:hover' in css)
        ok('[hidden] 有 !important', '[hidden] { display: none !important; }' in css)

        pg.click('[data-act=settings]')
        ok('⚙ 常用設定是收合式', pg.locator('#modalBox details.set-sec').count() >= 3 and pg.locator('#modalBox details.set-sec[open]').count() == 0)
        ok('設定裡沒有跑馬燈開關', '跑馬燈' not in pg.inner_text('#modalBox'))
        pg.click('#modalBox details[data-sec=about] > summary')
        about = pg.inner_text('#modalBox details[data-sec=about]')
        ok('關於本工具集中五項入口', all(k in about for k in ('創作者', '操作手冊', '使用警語', '加入主畫面', '訪客數')), about)
        pg.click('[data-act=close]'); pg.click('[data-act=settings]')
        ok('記住展開狀態', pg.locator('#modalBox details[data-sec=about][open]').count() == 1)
        pg.click('#modalBox details[data-sec=view] > summary'); pg.click('[data-fontsize=xl]')
        ok('大字', pg.evaluate("document.documentElement.dataset.fsize") == 'xl')
        pg.click('[data-fontsize=m]'); pg.click('[data-act=close]')

        # ---------- 主功能 ----------
        ok('預設是經典智豬結構', '大豬按、小豬等' in pg.inner_text('#result'), pg.inner_text('#result'))
        ok('豬圈有兩隻豬', pg.locator('#pigBig').count() == 1 and pg.locator('#pigSmall').count() == 1)
        pg.wait_for_timeout(1500)
        ok('3D 豬圈載入（Three.js）', pg.evaluate("!!window.PEN3D && !!document.querySelector('#pen.has3d .pen3d canvas')"))
        ok('3D 標籤顯示名字', '大豬' in pg.inner_text('.p3-tag.big'))
        ok('大豬在踏板', 'press' in (pg.get_attribute('#pigBig', 'class') or ''))
        q = pg.locator('[data-f=V]'); q.fill(''); q.type('120')
        ok('輸入時焦點還在', pg.evaluate("document.activeElement.dataset.f") == 'V')
        ok('結果即時更新（收益 120×40%）', '48' in pg.inner_text('#result'), pg.inner_text('#result'))
        pg.fill('[data-f=shBig]', ''); pg.press('[data-f=shBig]', 'Tab')
        ok('空白欄位離開後整理回合法值', pg.input_value('[data-f=shBig]') == '40')
        pg.reload(); pg.wait_for_timeout(400)
        ok('重新整理後資料還在', pg.input_value('[data-f=V]') == '120')
        # 範本：8 個各自的結局
        want = {'tea':'大豬按、小豬等', 'veg':'都不按', 'course':'兩邊都按', 'gift':'小豬按、大豬等', 'pet':'兩個可能的結局'}
        for k, w in want.items():
            pg.click('[data-scn=%s]' % k); pg.wait_for_timeout(150)
            ok('範本 %s → %s' % (k, w), w in pg.inner_text('#result'), pg.inner_text('#result'))
        pg.click('[data-role=big]'); pg.wait_for_timeout(100)
        ok('切換角色', pg.get_attribute('[data-role=big]', 'aria-pressed') == 'true')
        pg.click('[data-scn=tea]')
        # 一句話
        pg.click('.more > summary'); pg.fill('#sentence', '我們是巷口小店，市場大概 200 萬，大廠廣告花 50 萬，附近 3 家同業')
        pg.click('[data-act=parse]'); pg.wait_for_timeout(200)
        ok('一句話規則解析', pg.input_value('[data-f=V]') == '200' and pg.input_value('[data-f=N]') == '3')
        # 貼回 AI JSON
        pg.click('.more > summary') if pg.locator('.more[open]').count() == 0 else None
        pg.fill('#aiPaste', '好的：{"product":"測試品","V":300,"cB":40,"cS":30,"shBig":35,"shSmall":10,"shBoth":25,"N":2,"role":"small"}')
        pg.click('[data-act=aiPasteApply]'); pg.wait_for_timeout(200)
        ok('貼回 AI 回覆會標推測', pg.input_value('[data-f=V]') == '300' and '推測' in pg.inner_text('#guessTag'))
        # 上游匯入：競品分析 JSON
        eca = os.path.join(SHOTS, 'eca.json')
        json.dump({'app':'ecommerce-competitor-analyzer', 'version':1, 'records':[{'input':{'me':{'name':'小農果乾', 'reviews':20}, 'comps':[{'name':'大廠果乾', 'reviews':900}]}}]}, open(eca, 'w', encoding='utf-8'), ensure_ascii=False)
        if pg.locator('.more[open]').count() == 0: pg.click('.more > summary')
        pg.set_input_files('#importFile', eca); pg.wait_for_timeout(300)
        ok('從競品分析帶入大廠名稱', pg.input_value('[data-f=bigName]') == '大廠果乾' and pg.input_value('[data-f=product]') == '小農果乾')
        pg.click('[data-scn=tea]')
        # 收益矩陣
        pg.click('[data-tab=matrix]')
        ok('矩陣有一個均衡格', pg.locator('#panel-matrix td.cell.ne').count() == 1)
        ok('矩陣數字', '50' in pg.inner_text('#panel-matrix') and '-10' in pg.inner_text('#panel-matrix'))
        # 敏感度地圖
        pg.click('[data-tab=map]')
        ok('地圖 576 格', pg.locator('#panel-map svg.heat rect').count() == 576)
        pg.locator('#panel-map svg.heat rect').nth(575).click(); pg.wait_for_timeout(200)
        pg.click('[data-tab=game]')
        ok('點地圖會套用數字', pg.input_value('[data-f=shBig]') != '40')
        pg.click('[data-scn=tea]')
        # 槓桿
        pg.click('[data-tab=lever]')
        ok('9 個槓桿', pg.locator('[data-lever]').count() == 9)
        pg.check('[data-lever=fast]'); pg.wait_for_timeout(200)
        ok('套用前後比較', '套用後' in pg.inner_text('#panel-lever') and pg.locator('#panel-lever table.mx').count() == 2)
        # 建議與下游
        pg.click('[data-tab=report]')
        href = pg.get_attribute('a.nx.ogsm', 'href')
        ok('OGSM 連結格式', href.startswith('https://m255525.github.io/ogsm-strategy-planner/#s=j.'))
        og = json.loads(pg.evaluate("s => BPS.unb64url(s)", href.split('#s=j.')[1]))
        ok('OGSM 帶入選的槓桿', og['strats'][0]['t'] == '快速跟隨', og)
        ok('下游工具卡片', pg.locator('#panel-report a.nx').count() >= 3)
        ctx.grant_permissions(['clipboard-read', 'clipboard-write'], origin=BASE.rstrip('/'))
        pg.click('[data-act=share]'); pg.wait_for_timeout(200)
        link = pg.evaluate('navigator.clipboard.readText()')
        ok('分享連結', '#s=' in link)
        with pg.expect_download() as dl: pg.click('[data-act=md]')
        mdp = os.path.join(SHOTS, 'r.md'); dl.value.save_as(mdp)
        ok('Markdown 報告', '收益矩陣' in open(mdp, encoding='utf-8').read())
        pg.click('[data-scn=veg]') if pg.locator('[data-scn=veg]').is_visible() else None
        sp = ctx.new_page(); sp.goto(link); sp.wait_for_timeout(600)
        if sp.locator('#modal.show').count(): sp.click('#modalBox [data-act=close]')
        ok('開分享連結還原設定與槓桿', sp.evaluate("_tool.S.levers.join()") == 'fast' and '#s=' not in sp.url)
        sp.close()
        pg.reload(); pg.wait_for_timeout(400)
        pg.click('[data-tab=game]')

        # 備份還原
        pg.click('[data-act=settings]')
        if pg.locator('#modalBox details[data-sec=data][open]').count() == 0: pg.click('#modalBox details[data-sec=data] > summary')
        with pg.expect_download() as dl: pg.click('[data-act=backup]')
        path = os.path.join(SHOTS, 'backup.json'); dl.value.save_as(path)
        j = json.load(open(path, encoding='utf-8'))
        ok('備份檔格式', j.get('app') == 'boxed-pigs-strategy' and j['state']['input']['V'] == 100 and j['state']['levers'] == ['fast'])
        pg.click('[data-act=wipe]'); pg.click('[data-act=wipeYes]')
        ok('清除後回到預設', pg.input_value('[data-f=product]') == '')
        pg.click('[data-act=settings]')
        if pg.locator('#modalBox details[data-sec=data][open]').count() == 0: pg.click('#modalBox details[data-sec=data] > summary')
        pg.set_input_files('#restoreFile', path); pg.wait_for_timeout(300)
        ok('從備份還原', pg.input_value('[data-f=product]') == '穀物奶茶')

        # ---------- AI（不連外，只測設定與複製提示詞） ----------
        pg.click('[data-tab=report]')
        pg.click('[data-act=aiExplain]')
        ok('沒金鑰時提示去設定', '還沒有設定 AI 金鑰' in pg.inner_text('#aiOut'))
        pg.click('[data-act=aiCopy]'); pg.wait_for_timeout(200)
        ok('複製提示詞', '不要更改任何數字' in pg.evaluate('navigator.clipboard.readText()'))
        pg.click('[data-act=settings]')
        if pg.locator('#modalBox details[data-sec=ai][open]').count() == 0: pg.click('#modalBox details[data-sec=ai] > summary')
        ok('AI 設定有 7 家', pg.locator('#aiProv option').count() == 7)
        pg.fill('#aiKey', 'sample-value-123')
        ok('金鑰只存本機', 'sample-value-123' in (pg.evaluate("localStorage.getItem('bps.ai')") or ''))
        pg.select_option('#aiProv', 'custom'); pg.wait_for_timeout(200)
        ok('切到自訂端點會出現網址欄', pg.locator('#aiBase').count() == 1)
        pg.click('[data-ai-clear]'); pg.click('#modalBox [data-act=close]')
        ok('Gemini 舊模型自動換新', pg.evaluate("TOOL_AI.geminiModelFix('gemini-2.0-flash')") != 'gemini-2.0-flash')

        # ---------- PWA、手冊、列印 ----------
        pg.wait_for_timeout(800)
        ok('service worker 已註冊', pg.evaluate("navigator.serviceWorker.getRegistration().then(r=>!!r)"))
        mf = json.loads(urllib.request.urlopen(BASE + 'manifest.json').read().decode('utf-8'))
        ok('manifest 圖示', len(mf.get('icons', [])) == 3 and all(os.path.exists(os.path.join(ROOT, i['src'])) for i in mf['icons']))
        sw = open(os.path.join(ROOT, 'service-worker.js'), encoding='utf-8').read()
        ok('SW 只刪自己前綴的快取', "k.indexOf(CACHE_NAME.replace(" in sw)
        pg.emulate_media(media='print')
        ok('列印有浮水印', pg.evaluate("getComputedStyle(document.getElementById('pdfWatermark')).display") == 'flex')
        pg.emulate_media(media='screen')
        mp = ctx.new_page(); mp.goto(BASE + 'manual.html')
        ok('手冊有完整版創作者資料', mp.locator('#creator .mk-creator').count() == 1 and len(mp.inner_text('#creator')) > 400)
        ok('手冊有手冊計數器', mp.locator('img[src*="m255525.boxedpigsstrategy.manual"]').count() == 1)
        mp.close()

        # ---------- 手機寬度 ----------
        pg.set_viewport_size({'width': 390, 'height': 800}); pg.wait_for_timeout(200)
        ok('390px 不橫向捲動', pg.evaluate("document.documentElement.scrollWidth <= 391"))
        pg.screenshot(path=os.path.join(SHOTS, 'mobile.png'), full_page=True)
        pg.set_viewport_size({'width': 1280, 'height': 900}); pg.screenshot(path=os.path.join(SHOTS, 'desktop.png'), full_page=True)
        ok('全程沒有 JS 錯誤', not errs, errs)
        b.close()
finally:
    srv.terminate()

print('\n' + ('全部通過' if not fails else '失敗 %d 項：%s' % (len(fails), '、'.join(fails))))
sys.exit(1 if fails else 0)
