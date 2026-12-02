/* 智豬賽局策略台：3D 豬圈（Three.js 0.160.0，MIT 授權；全部程式自繪，沒有外部模型或貼圖）
   window.PEN3D.attach(容器)、PEN3D.update({bigAt, smallAt, bigName, smallName})；at＝'P' 按踏板、'W' 等（在食槽吃）、'?' 猶豫
   載入失敗或不支援 WebGL 時不會建立 PEN3D，app.js 會繼續用 2D 的 SVG 豬圈。 */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

(function(){
  'use strict';
  var renderer;
  try{
    var test = document.createElement('canvas');
    if(!(test.getContext('webgl2') || test.getContext('webgl'))) return;
    renderer = new THREE.WebGLRenderer({antialias:true});
  }catch(e){ return; }
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  var wrap = document.createElement('div'); wrap.className = 'pen3d';
  wrap.appendChild(renderer.domElement);
  var tagB = document.createElement('div'), tagS = document.createElement('div');
  tagB.className = 'p3-tag big'; tagS.className = 'p3-tag small';
  wrap.appendChild(tagB); wrap.appendChild(tagS);
  var hint = document.createElement('div'); hint.className = 'p3-hint'; hint.textContent = '↔ 拖曳可轉動視角';
  wrap.appendChild(hint);

  var scene = new THREE.Scene();
  scene.background = new THREE.Color('#F6E9C8');
  scene.fog = new THREE.Fog('#F6E9C8', 22, 40);
  var camera = new THREE.PerspectiveCamera(34, 2, 0.1, 100);

  scene.add(new THREE.HemisphereLight('#FFF6E0', '#B89558', 1.0));
  var sun = new THREE.DirectionalLight('#FFE9C2', 1.6);
  sun.position.set(6, 12, 8); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  var sc = sun.shadow.camera; sc.left = -11; sc.right = 11; sc.top = 9; sc.bottom = -7; sc.near = 1; sc.far = 40;
  sun.shadow.bias = -0.0008;
  scene.add(sun);

  function mat(c, o){ return new THREE.MeshStandardMaterial(Object.assign({color:c, roughness:.75, metalness:0}, o || {})); }
  function mesh(geo, m, x, y, z, parent){ var me = new THREE.Mesh(geo, m); me.position.set(x || 0, y || 0, z || 0); me.castShadow = true; me.receiveShadow = true; (parent || scene).add(me); return me; }
  // 固定亂數：每次畫面都一樣
  var seed = 7; function rnd(){ seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

  /* ---------- 場景：地面、穀倉牆、圍欄、稻草 ---------- */
  var ground = mesh(new THREE.PlaneGeometry(40, 20), mat('#E2CC8E'), 0, 0, 0); ground.rotation.x = -Math.PI / 2; ground.castShadow = false;
  var mud = mesh(new THREE.CircleGeometry(2.4, 40), mat('#BE9260'), 0, .012, 1.6); mud.rotation.x = -Math.PI / 2; mud.scale.set(1.7, 1, 1); mud.castShadow = false;
  var straw = mat('#EBC867'), straw2 = mat('#D9AE4A');
  for(var i = 0; i < 140; i++){
    var t = mesh(new THREE.ConeGeometry(.035, .32 + rnd() * .25, 4), rnd() < .5 ? straw : straw2, (rnd() - .5) * 20, .12, -3 + rnd() * 8);
    t.rotation.set((rnd() - .5) * 1.4, rnd() * 3, (rnd() - .5) * 1.4); t.castShadow = false;
  }
  // 穀倉牆：紅色木板＋白色飾條
  var barnRed = mat('#A23B2C'), barnDark = mat('#7E2B20'), white = mat('#F7EFE0');
  mesh(new THREE.BoxGeometry(26, 5, .4), barnRed, 0, 2.5, -4.2);
  for(var x = -12.5; x <= 12.5; x += 1.1) mesh(new THREE.BoxGeometry(.06, 5, .05), barnDark, x, 2.5, -3.98);
  mesh(new THREE.BoxGeometry(26, .25, .5), white, 0, 5, -4.1);
  mesh(new THREE.BoxGeometry(26, .25, .5), white, 0, .15, -4.0);
  // 穀倉牆上的白色 X 門（裝飾）
  var door = new THREE.Group(); door.position.set(0, 2.1, -3.95); scene.add(door);
  mesh(new THREE.BoxGeometry(3.4, 3.6, .12), barnDark, 0, 0, 0, door);
  [[3.4, .2, 0, 1.7], [3.4, .2, 0, -1.7], [.2, 3.6, 1.6, 0], [.2, 3.6, -1.6, 0]].forEach(function(b){ mesh(new THREE.BoxGeometry(b[0], b[1], .16), white, b[2], b[3], .05, door); });
  var d1 = mesh(new THREE.BoxGeometry(4.6, .2, .16), white, 0, 0, .06, door); d1.rotation.z = Math.atan2(3.4, 3.0);
  var d2 = mesh(new THREE.BoxGeometry(4.6, .2, .16), white, 0, 0, .06, door); d2.rotation.z = -Math.atan2(3.4, 3.0);
  // 兩側圍欄
  var wood = mat('#8A5A34'), woodDark = mat('#5C3A1E'), woodLight = mat('#A97644');
  [-9, 9].forEach(function(fx){
    for(var z = -3.6; z <= 3.6; z += 1.8){ var p = mesh(new THREE.BoxGeometry(.28, 1.6, .28), woodDark, fx, .8, z); p.rotation.y = rnd() * .2; }
    mesh(new THREE.BoxGeometry(.14, .22, 7.4), wood, fx, 1.25, 0); mesh(new THREE.BoxGeometry(.14, .22, 7.4), wood, fx, .65, 0);
  });

  // 木牌文字（canvas 貼圖）
  function sign(text, w, h){
    var cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
    var c = cv.getContext('2d');
    c.fillStyle = '#C9A36A'; c.fillRect(0, 0, 256, 128);
    c.strokeStyle = '#5C3A1E'; c.lineWidth = 10; c.strokeRect(5, 5, 246, 118);
    c.fillStyle = '#3E2814'; c.font = '900 64px "Noto Serif TC","Microsoft JhengHei",serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(text, 128, 68);
    var tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({map:tex, roughness:.9}));
    m.castShadow = true; return m;
  }

  /* ---------- 踏板（左）＋送料管＋食槽（右） ---------- */
  var LEVER_X = -6.4, TROUGH_X = 5.8;
  mesh(new THREE.BoxGeometry(1.1, 2.6, 1.1), wood, LEVER_X - .4, 1.3, -.3);
  mesh(new THREE.BoxGeometry(1.3, .2, 1.3), woodDark, LEVER_X - .4, 2.65, -.3);
  var s1 = sign('踏板', 1.3, .65); s1.position.set(LEVER_X - .4, 1.75, .27); scene.add(s1);
  var pedal = new THREE.Group(); pedal.position.set(LEVER_X + .15, .55, -.3); scene.add(pedal);
  mesh(new THREE.BoxGeometry(1.5, .22, 1.0), mat('#D9822B'), .75, 0, 0, pedal);
  mesh(new THREE.BoxGeometry(1.5, .05, 1.0), mat('#F2A65A'), .75, .13, 0, pedal);
  // 送料管：從踏板柱子沿穀倉牆到食槽上方的漏斗
  var pipeM = mat('#9AA3A8', {metalness:.4, roughness:.45});
  var pipe = mesh(new THREE.CylinderGeometry(.16, .16, TROUGH_X - LEVER_X + .4, 16), pipeM, (LEVER_X + TROUGH_X) / 2, 3.2, -2.6); pipe.rotation.z = Math.PI / 2;
  var up = mesh(new THREE.CylinderGeometry(.16, .16, 1.6, 16), pipeM, LEVER_X - .4, 2.6, -1.7); up.rotation.x = Math.PI / 2 * .55;
  var drop = mesh(new THREE.CylinderGeometry(.16, .16, 1.6, 16), pipeM, TROUGH_X, 2.5, -1.9); drop.rotation.x = -Math.PI / 4;
  var hopper = mesh(new THREE.CylinderGeometry(.55, .2, .7, 20, 1, true), mat('#B9C0C4', {metalness:.4, roughness:.4, side:THREE.DoubleSide}), TROUGH_X, 1.75, -1.15);
  // 食槽
  var trough = new THREE.Group(); trough.position.set(TROUGH_X, 0, .1); scene.add(trough);
  mesh(new THREE.BoxGeometry(2.8, .14, 1.2), woodDark, 0, .42, 0, trough);
  mesh(new THREE.BoxGeometry(2.8, .5, .14), woodLight, 0, .66, .6, trough);
  mesh(new THREE.BoxGeometry(2.8, .5, .14), woodLight, 0, .66, -.6, trough);
  mesh(new THREE.BoxGeometry(.14, .5, 1.34), woodLight, 1.4, .66, 0, trough);
  mesh(new THREE.BoxGeometry(.14, .5, 1.34), woodLight, -1.4, .66, 0, trough);
  [[-1.2, .45], [1.2, .45], [-1.2, -.45], [1.2, -.45]].forEach(function(l){ mesh(new THREE.BoxGeometry(.16, .4, .16), woodDark, l[0], .2, l[1], trough); });
  var foodM = [mat('#E39A3B'), mat('#D2762A'), mat('#F2C14E'), mat('#9BBF4A')], food = [];
  for(i = 0; i < 46; i++){ var f = mesh(new THREE.SphereGeometry(.09 + rnd() * .05, 8, 6), foodM[i % 4], (rnd() - .5) * 2.4, .58 + rnd() * .12, (rnd() - .5) * .95, trough); f.castShadow = false; food.push(f); }
  var s2 = sign('食槽', 1.2, .6); s2.position.set(TROUGH_X + 2.1, 1.3, -.4); s2.rotation.y = -.35; scene.add(s2);
  mesh(new THREE.BoxGeometry(.14, 1.3, .14), woodDark, TROUGH_X + 2.1, .65, -.48);
  // 掉下來的飼料
  var falling = [];
  for(i = 0; i < 14; i++){ var fb = mesh(new THREE.SphereGeometry(.1, 8, 6), foodM[i % 4], TROUGH_X, -5, -1.1); fb.castShadow = false; falling.push({m:fb, t:i / 14}); }

  /* ---------- 豬：球體＋圓柱＋圓錐組成，模型朝 +x ---------- */
  function buildPig(big){
    var g = new THREE.Group(), pink = mat(big ? '#F1A9B4' : '#F8C3CB', {roughness:.6}), pinkD = mat(big ? '#E2899A' : '#EFA2B0', {roughness:.6});
    var snoutM = mat('#EC8E9F', {roughness:.5}), dark = mat('#2E1F18', {roughness:.3}), hoof = mat('#6B3A40');
    var body = mesh(new THREE.SphereGeometry(1, 32, 24), pink, 0, 1.35, 0, g);
    body.scale.set(big ? 1.45 : 1.15, big ? 1.02 : .95, big ? 1.05 : .95);
    var legs = [];
    [[.75, .5], [.75, -.5], [-.75, .5], [-.75, -.5]].forEach(function(p){
      var lg = new THREE.Group(); lg.position.set(p[0] * (big ? 1 : .8), .78, p[1] * (big ? 1 : .85)); g.add(lg);
      mesh(new THREE.CylinderGeometry(.22, .2, .66, 14), pinkD, 0, -.33, 0, lg);
      mesh(new THREE.CylinderGeometry(.21, .22, .14, 14), hoof, 0, -.7, 0, lg);
      legs.push(lg);
    });
    if(!big){ var spot = mesh(new THREE.SphereGeometry(1, 20, 12), mat('#C98A6B', {roughness:.7}), -.25, 2.18, .15, g); spot.scale.set(.48, .14, .42); }
    // 捲尾巴
    var tail = mesh(new THREE.TorusGeometry(.2, .055, 8, 20, Math.PI * 1.7), pinkD, big ? -1.5 : -1.2, 1.75, 0, g); tail.rotation.y = Math.PI / 2;
    // 頭（可點頭吃東西）
    var head = new THREE.Group(); head.position.set(big ? 1.2 : 1.0, 1.75, 0); g.add(head);
    var hr = big ? .72 : .82;
    mesh(new THREE.SphereGeometry(hr, 28, 20), pink, hr * .55, 0, 0, head);
    var snout = mesh(new THREE.CylinderGeometry(.34, .36, .34, 24), snoutM, hr * 1.38, -.12, 0, head); snout.rotation.z = Math.PI / 2;
    [.12, -.12].forEach(function(z){ var n = mesh(new THREE.SphereGeometry(.07, 10, 8), mat('#7A3A40'), hr * 1.38 + .17, -.12, z, head); n.scale.set(.4, 1.3, 1); });
    [.3, -.3].forEach(function(z){
      var e = mesh(new THREE.SphereGeometry(big ? .085 : .11, 12, 10), dark, hr * 1.12, .22, z * (big ? 1 : 1.1), head);
      mesh(new THREE.SphereGeometry(.03, 8, 6), mat('#FFFFFF'), hr * 1.12 + .07, .26, z * (big ? 1 : 1.1) + (z > 0 ? -.02 : .02), head);
      var ch = mesh(new THREE.SphereGeometry(.14, 12, 8), mat('#F27C92', {roughness:.8}), hr * 1.0, -.18, z * 1.45, head); ch.scale.set(.6, .5, .3);
      var ear = mesh(new THREE.ConeGeometry(.24, .5, 14), pinkD, hr * .35, hr * .85, z * 1.3, head);
      ear.rotation.set(z > 0 ? .5 : -.5, 0, big ? -.25 : .35);
    });
    if(big){ [.3, -.3].forEach(function(z){ var br = mesh(new THREE.BoxGeometry(.2, .04, .05), dark, hr * 1.1, .38, z, head); br.rotation.x = z > 0 ? .2 : -.2; }); }
    g.scale.setScalar(big ? 1.0 : .7);
    return {g:g, legs:legs, head:head, big:big, x:0, z:0, tx:0, tz:0, ry:0, at:'?'};
  }
  var pigB = buildPig(true), pigS = buildPig(false);
  scene.add(pigB.g); scene.add(pigS.g);
  var SPOT = {
    big:{P:[LEVER_X + 2.9, -.3], W:[TROUGH_X - 2.6, .1], '?':[-.4, .4]},
    small:{P:[LEVER_X + 2.6, 1.4], W:[TROUGH_X - 2.2, .9], '?':[.9, 1.9]}
  };
  function place(p, key, at, other, instant){
    var sp = SPOT[key][at] || SPOT[key]['?'];
    p.tx = sp[0]; p.tz = sp[1];
    // 兩隻都在同一邊時錯開
    if(at === other && at === 'P'){ if(key === 'small'){ p.tx = LEVER_X + 5.2; p.tz = 1.5; } }
    else if(at === other && at === 'W'){ if(key === 'big') p.tx -= .8; else p.tx += .6; }
    p.at = at;
    if(instant){ p.x = p.tx; p.z = p.tz; }
  }
  place(pigB, 'big', 'P', 'W', true); place(pigS, 'small', 'W', 'P', true);

  /* ---------- 相機：可左右拖曳 ---------- */
  var narrow = false, az = 0, azT = 0, dragging = false, lastX = 0;
  var cv = renderer.domElement;
  cv.style.touchAction = 'pan-y';
  cv.addEventListener('pointerdown', function(e){ dragging = true; lastX = e.clientX; hint.style.opacity = 0; try{ cv.setPointerCapture(e.pointerId); }catch(x){} });
  cv.addEventListener('pointermove', function(e){ if(!dragging) return; azT = Math.max(-.75, Math.min(.75, azT + (e.clientX - lastX) * .006)); lastX = e.clientX; wake(); });
  cv.addEventListener('pointerup', function(){ dragging = false; });
  cv.addEventListener('pointercancel', function(){ dragging = false; });

  function size(){
    var w = wrap.clientWidth || 600, h = Math.round(Math.min(380, Math.max(220, w * .46)));
    renderer.setSize(w, h, false); cv.style.width = '100%'; cv.style.height = h + 'px';
    camera.aspect = w / h;
    narrow = w < 520; camera.fov = narrow ? 44 : 36;
    camera.updateProjectionMatrix();
  }
  if(window.ResizeObserver) new ResizeObserver(function(){ size(); wake(); }).observe(wrap);

  /* ---------- 動畫 ---------- */
  var feed = 1, anyPress = true, clock = new THREE.Clock(), T = 0, running = false, visible = true;
  var v = new THREE.Vector3();
  function facing(p){
    var dx = p.tx - p.x, dz = p.tz - p.z;
    if(Math.hypot(dx, dz) > .08) return Math.atan2(-dz, dx);
    if(p.at === 'P') return Math.PI - (p.big ? 0 : .25);
    if(p.at === 'W') return p.big ? 0 : .2;
    return -Math.PI / 2 + Math.sin(T * .9 + (p.big ? 0 : 2)) * .5;   // 猶豫：左右張望
  }
  function stepPig(p, dt){
    var dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz), sp = (p.big ? 3.2 : 4) * dt;
    var moving = d > .02;
    if(moving){ var k = Math.min(1, sp / d); p.x += dx * k; p.z += dz * k; }
    var want = facing(p), diff = Math.atan2(Math.sin(want - p.ry), Math.cos(want - p.ry));
    p.ry += diff * Math.min(1, dt * 7);
    p.g.position.set(p.x, 0, p.z); p.g.rotation.y = p.ry;
    var swing = moving && !reduce ? Math.sin(T * 14) * .55 : 0;
    p.legs[0].rotation.z = swing; p.legs[3].rotation.z = swing; p.legs[1].rotation.z = -swing; p.legs[2].rotation.z = -swing;
    var arrived = !moving;
    var bob = arrived && p.at === 'P' && !reduce ? Math.abs(Math.sin(T * 6)) * .22 : 0;
    p.g.position.y = bob;
    p.head.rotation.z = arrived && p.at === 'W' && !reduce ? (anyPress ? -.35 + Math.sin(T * 7) * .18 : -.15 + Math.sin(T * 1.2) * .05) : (p.at === 'P' && arrived ? .1 : 0);
    return arrived && p.at === 'P';
  }
  function tag(el, p){
    v.set(p.big ? 1.9 : 1.7, p.big ? 3.1 : 3.4, 0); p.g.localToWorld(v); v.project(camera);
    var w = cv.clientWidth, h = cv.clientHeight;
    el.style.transform = 'translate(-50%,-100%) translate(' + ((v.x + 1) / 2 * w).toFixed(1) + 'px,' + ((1 - v.y) / 2 * h).toFixed(1) + 'px)';
  }
  var idle = 0;
  function frame(){
    if(!running) return;
    var dt = Math.min(.05, clock.getDelta()); T += dt;
    az += (azT - az) * Math.min(1, dt * 6);
    var a = az + (reduce || dragging ? 0 : Math.sin(T * .25) * .05), R = narrow ? 15 : 12.2;
    camera.position.set(Math.sin(a) * R, 4.6, Math.cos(a) * R + 1); camera.lookAt(0, 1.4, .2);
    var pressB = stepPig(pigB, dt), pressS = stepPig(pigS, dt), pressing = pressB || pressS;
    feed += ((pressing ? 1 : 0) - feed) * Math.min(1, dt * 1.5);
    food.forEach(function(f, i){ var on = feed > i / food.length; f.visible = on; });
    pedal.rotation.z = pressing ? -.22 - (reduce ? 0 : Math.abs(Math.sin(T * 6)) * .1) : 0;
    falling.forEach(function(fp){
      if(!pressing || reduce){ fp.m.position.y = -5; return; }
      fp.t = (fp.t + dt * .9) % 1;
      fp.m.position.set(TROUGH_X + Math.sin(fp.t * 40) * .12, 1.45 - fp.t * .95, -1.1 + fp.t * 1.1);
    });
    renderer.render(scene, camera);
    tag(tagB, pigB); tag(tagS, pigS);
    var still = !dragging && Math.abs(azT - az) < .001 && Math.hypot(pigB.tx - pigB.x, pigB.tz - pigB.z) < .02 && Math.hypot(pigS.tx - pigS.x, pigS.tz - pigS.z) < .02;
    idle = still && reduce ? idle + dt : 0;
    if(!visible || document.hidden || idle > .5){ running = false; return; }
    requestAnimationFrame(frame);
  }
  function wake(){ if(running || !wrap.isConnected) return; running = true; clock.getDelta(); requestAnimationFrame(frame); }
  if(window.IntersectionObserver) new IntersectionObserver(function(es){ visible = es[0].isIntersecting; if(visible) wake(); }).observe(wrap);
  document.addEventListener('visibilitychange', function(){ if(!document.hidden) wake(); });

  var NM = {P:'按', W:'等', '?':'猶豫'};
  window.PEN3D = {
    attach:function(el){ if(wrap.parentNode !== el){ el.appendChild(wrap); size(); } wake(); },
    update:function(o){
      var first = !this._seen; this._seen = true;
      anyPress = o.bigAt === 'P' || o.smallAt === 'P'; if(first) feed = anyPress ? 1 : 0;
      place(pigB, 'big', o.bigAt, o.smallAt, first); place(pigS, 'small', o.smallAt, o.bigAt, first);
      tagB.textContent = '大豬・' + o.bigName + '：' + NM[o.bigAt];
      tagS.textContent = '小豬・' + o.smallName + '：' + NM[o.smallAt];
      wake();
    }
  };
  window.dispatchEvent(new Event('pen3d-ready'));
})();
