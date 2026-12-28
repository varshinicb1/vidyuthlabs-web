// The phone screens of the homepage film: the app running a scan, then the result.
// Usage: node scripts/film/screens.mjs <out dir> [count]   (needs Playwright with Chromium)
// The numbers are the example of the page copy, and the screen says so.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');

const [out, n = '61'] = process.argv.slice(2);
const count = Number(n);
mkdirSync(out, { recursive: true });

const html = `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}
body{width:393px;height:842px;overflow:hidden;color:#fff;font-family:Inter,"Inter Variable",sans-serif;-webkit-font-smoothing:antialiased;
 background:radial-gradient(130% 60% at 80% -5%,#4a3719 0,#1b150d 45%,transparent 75%),radial-gradient(100% 50% at 0 100%,#23262e 0,transparent 70%),#0b0b0d}
.bar{position:absolute;top:20px;left:44px;right:36px;display:flex;justify-content:space-between;font:600 16px Inter}
.cam{position:absolute;top:17px;left:50%;width:22px;height:22px;margin-left:-11px;border-radius:50%;background:#000}
.bat{width:27px;height:13px;border:1.5px solid #ffffff90;border-radius:4px;padding:1.5px}.bat i{display:block;height:100%;width:78%;background:#fff;border-radius:1.5px}
h1{position:absolute;left:24px;top:76px;font-size:34px;font-weight:700;letter-spacing:-.03em}
.sub{position:absolute;left:24px;top:120px;font-size:15px;color:#ffffffa8}
.g{position:absolute;left:16px;right:16px;border-radius:28px;background:linear-gradient(160deg,#ffffff26,#ffffff12);border:1px solid #ffffff2e;box-shadow:inset 0 1px 0 #ffffff30,0 20px 40px #0006;padding:20px}
.row{display:flex;justify-content:space-between;align-items:baseline}
.k{font-size:17px;font-weight:600}.v{font-size:17px;color:#ffffffa8;font-variant-numeric:tabular-nums}
.big{font-size:92px;font-weight:600;letter-spacing:-.05em;line-height:1}.unit{font-size:26px;color:#ffffffa8;margin-left:8px;letter-spacing:0}
.pill{align-self:center;padding:9px 16px;border-radius:99px;background:#ff5a4d2e;color:#ff9b90;font-weight:600;font-size:15px}
.scale{position:relative;height:8px;border-radius:9px;margin:26px 0 34px;background:linear-gradient(90deg,#5fd08a 0 50%,#ff6a5c 50%)}
.scale:before{content:"";position:absolute;left:50%;top:-6px;height:20px;width:2px;margin-left:-1px;background:#fff}
.scale b{position:absolute;top:-6px;width:20px;height:20px;border-radius:50%;background:#fff;margin-left:-10px;box-shadow:0 2px 8px #0008}
.scale span{position:absolute;top:22px;font-size:14px;color:#ffffffa8;transform:translateX(-50%)}
</style><div class="bar"><span>9:41</span><span class="bat"><i></i></span></div><div class="cam"></div>
<h1>Lead in water</h1><div class="sub">Example, not a measurement</div>
<div class="g" id="res"><div class="row"><div class="big"><span id="num">12</span><span class="unit">ppb</span></div><div class="pill" id="pill">Above limit</div></div>
<div class="scale"><b id="dot"></b><span style="left:50%">Limit 10</span></div></div>
<div class="g" id="scan"><div class="row"><span class="k" id="st"></span><span class="v" id="pc"></span></div><canvas id="c" width="972" height="720" style="display:block;width:324px;margin-top:12px"></canvas></div>
<div class="g" id="next"><div class="k" id="a"></div><div class="v" id="b" style="font-size:15px;margin-top:5px"></div></div>
<script>
const sig=x=>.08+.1*x+.7*Math.exp(-(((x-.56)/.085)**2))+.05*Math.exp(-(((x-.2)/.06)**2));
const $=i=>document.getElementById(i),e=(t,a,b)=>{t=Math.min(Math.max((t-a)/(b-a),0),1);return t*t*(3-2*t)};
window.draw=t=>{const s=e(t,0,.5)*.35+Math.min(Math.max(t/.52,0),1)*.65,r=e(t,.55,.78),h=240;
 $('res').style.cssText='top:158px;opacity:'+e(t,.66,.78)+';transform:scale('+(.94+.06*r)+')';
 $('num').textContent=Math.round(12*e(t,.6,.86));$('dot').style.left=60*e(t,.6,.88)+'%';$('pill').style.opacity=e(t,.8,.88);
 const H=360-110*r;$('scan').style.top=158+232*r+'px';$('c').height=H*3-170;$('c').style.height=(H*3-170)/3+'px';
 $('st').textContent=s<1?'Scanning':'Scan complete';$('pc').textContent=Math.round(s*100)+'%';
 const g=$('c').getContext('2d'),W=972,Y=$('c').height,px=x=>x*W,py=v=>Y-6-v*(Y-20);g.clearRect(0,0,W,Y);
 g.strokeStyle='#ffffff1c';g.lineWidth=2;for(let i=0;i<4;i++){g.beginPath();g.moveTo(0,py(i*.3));g.lineTo(W,py(i*.3));g.stroke()}
 if(s>0){const tr=()=>{g.beginPath();for(let i=0;i<=300*s;i++)g.lineTo(px(i/300),py(sig(i/300)))};tr();g.lineTo(px(s),Y);g.lineTo(0,Y);
 const f=g.createLinearGradient(0,0,0,Y);f.addColorStop(0,'rgba(240,190,100,.5)');f.addColorStop(1,'rgba(240,190,100,0)');g.fillStyle=f;g.fill();
 tr();g.strokeStyle='#f3c678';g.lineWidth=10;g.lineJoin=g.lineCap='round';g.stroke();if(s<1){g.fillStyle='#fff';g.beginPath();g.arc(px(s),py(sig(s)),16,0,7);g.fill()}}
 $('next').style.top=158+232*r+H+36+'px';$('a').textContent=r>.5?'Next step':'AnalyteX is measuring';$('b').textContent=r>.5?'Confirm with a laboratory':'Keep the strip in place';}
</script>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 393, height: 842 }, deviceScaleFactor: 2 });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
for (let i = 0; i < count; i++) {
  await page.evaluate((t) => window.draw(t), i / (count - 1));
  await page.screenshot({ path: join(out, `${String(i).padStart(3, '0')}.png`) });
}
await browser.close();
