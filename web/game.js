// Host glue: input, WASM ABI, and Canvas rendering only. All simulation is Blood.
const canvas = document.querySelector('#court'), ctx = canvas.getContext('2d');
const status = document.querySelector('#status'), keys = new Set(), held = new Set();
let wasm, ptr, paused = false, pointer = null, last = 0, accumulator = 0, frames = 0;
const W = 960, H = 540, step = 1 / 120;
const btn = id => document.getElementById(id);
function clearInput() { keys.clear(); held.clear(); pointer = null; document.querySelectorAll('.active').forEach(e => e.classList.remove('active')); }
function reset() { wasm?.game_init(ptr); accumulator = 0; }
function pause() { paused = !paused; btn('pause').textContent = paused ? '▶ Resume' : 'P Pause'; clearInput(); }
const used = ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','Space','ShiftLeft','ShiftRight'];
window.addEventListener('keydown', e => {
  if (used.includes(e.code)) { e.preventDefault(); keys.add(e.code); }
  if (!e.repeat && e.code === 'KeyR') reset();
  if (!e.repeat && e.code === 'KeyP') pause();
});
window.addEventListener('keyup', e => keys.delete(e.code));
window.addEventListener('blur', clearInput);
document.addEventListener('visibilitychange', () => { clearInput(); last = 0; accumulator = 0; });
for (const id of ['left','right','fast','high']) {
  const b = btn(id);
  b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); held.add(id); b.classList.add('active'); };
  b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => { held.delete(id); b.classList.remove('active'); };
}
btn('reset').onclick = reset; btn('pause').onclick = pause;
canvas.oncontextmenu = e => e.preventDefault();
function pointerPosition(e) { const r = canvas.getBoundingClientRect(); return (e.clientX - r.left) * W / r.width; }
canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); canvas.focus(); pointer = {x:pointerPosition(e), high:e.button === 2}; };
canvas.onpointermove = e => { if(pointer) pointer.x = pointerPosition(e); };
canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = () => { pointer = null; };
function state() { return new Float64Array(wasm.memory.buffer, ptr, 16); }
function line(points, color, width=3) { ctx.beginPath(); points.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y)); ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke(); }
function ellipse(x,y,rx,ry,color) { ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill(); }
function court() {
  const bg=ctx.createLinearGradient(0,0,0,450);bg.addColorStop(0,'#1e322b');bg.addColorStop(1,'#314437');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  // Architectural wall / perforated acoustic panels.
  for(let i=0;i<16;i++){ctx.fillStyle=i%2?'#ffffff03':'#00000006';ctx.fillRect(i*64,0,64,350);}
  ctx.fillStyle='#192e25';ctx.fillRect(0,239,W,20);
  ctx.fillStyle='#b8c5a5';ctx.font='900 100px system-ui';ctx.globalAlpha=.12;ctx.textAlign='center';ctx.fillText('STAY IN MOTION',480,180);ctx.globalAlpha=1;
  const wood=ctx.createLinearGradient(0,340,0,H);wood.addColorStop(0,'#bc8b53');wood.addColorStop(1,'#d9aa6d');ctx.fillStyle=wood;ctx.fillRect(0,340,W,200);
  for(let i=0;i<20;i++){ctx.fillStyle=i%2?'#00000005':'#ffffff05';ctx.fillRect(i*48,340,48,200);line([[i*48,340],[i*48,540]],'#80593626',1);}
  for(let y=360;y<540;y+=40)line([[0,y],[960,y]],'#80593620',1);
  ctx.strokeStyle='#fff4d8a0';ctx.lineWidth=2;ctx.strokeRect(32,359,896,159);
  line([[480,359],[480,518]],'#fff4d8a0',2);
  ctx.beginPath();ctx.ellipse(480,437,105,66,0,0,Math.PI*2);ctx.stroke();
  ctx.beginPath();ctx.ellipse(40,438,225,95,0,-Math.PI/2,Math.PI/2);ctx.stroke();
  ctx.beginPath();ctx.ellipse(920,438,225,95,0,Math.PI/2,Math.PI*1.5);ctx.stroke();
  // Background hoop.
  line([[827,338],[827,168]],'#142a22',9);ctx.fillStyle='#c9d4c288';ctx.fillRect(775,105,103,71);ctx.strokeStyle='#eff4df';ctx.lineWidth=3;ctx.strokeRect(775,105,103,71);ctx.strokeRect(810,139,32,28);
  line([[800,176],[852,176]],'#f38c4a',5);
  for(let i=0;i<6;i++)line([[802+i*9,178],[812+i*5,204]],'#ece9d488',1);
  line([[812,204],[837,204]],'#ece9d488',1);
}
function player(s) {
  const x=s[0], direction=s[8], run=Math.min(1,Math.abs(s[1])/180), stride=Math.sin(s[6])*run, bob=Math.abs(Math.sin(s[6]))*4*run;
  const hip=371-bob, shoulder=293-bob, head=259-bob;
  ellipse(x,453,42,8,'#28331c38');
  // Legs: shorts, skin, compression sleeve, shoes.
  line([[x-12,hip],[x-18-stride*18,407],[x-25+stride*25,441]],'#b77e58',15);
  line([[x+12,hip],[x+20+stride*18,407],[x+23-stride*25,441]],'#b77e58',15);
  line([[x+15,391],[x+20+stride*18,409]],'#26342e',15);
  line([[x-25+stride*25,441],[x-15+stride*25,447]],'#f1f0dc',13);
  line([[x+23-stride*25,441],[x+35-stride*25,447]],'#f1f0dc',13);
  ctx.fillStyle='#182a25';ctx.beginPath();ctx.moveTo(x-25,347-bob);ctx.lineTo(x+25,347-bob);ctx.lineTo(x+27,383-bob);ctx.lineTo(x+3,383-bob);ctx.lineTo(x,369-bob);ctx.lineTo(x-3,383-bob);ctx.lineTo(x-27,383-bob);ctx.closePath();ctx.fill();
  // Off-hand swing.
  line([[x-direction*20,shoulder+5],[x-direction*36-stride*6,329-bob],[x-direction*31-stride*13,349-bob]],'#b77e58',12);
  // Jersey.
  ctx.fillStyle='#d5f17b';ctx.beginPath();ctx.moveTo(x-20,shoulder-7);ctx.lineTo(x+20,shoulder-7);ctx.lineTo(x+25,350-bob);ctx.lineTo(x-25,350-bob);ctx.closePath();ctx.fill();
  line([[x-23,343-bob],[x+23,343-bob]],'#273b27',3);
  ctx.fillStyle='#263a28';ctx.textAlign='center';ctx.font='bold 11px system-ui';ctx.fillText('BLOOD',x,312-bob);ctx.font='900 26px system-ui';ctx.fillText('01',x,337-bob);
  line([[x,shoulder-11],[x,head+14]],'#b77e58',14);
  ellipse(x,head,17,21,'#c38c63');ellipse(x,head-12,17,12,'#17251e');
  line([[x-15,head-8],[x+14,head-8]],'#d5f17b',4);
  // Dribbling hand follows ball, clamped to reachable arm extension.
  const handY=Math.max(302-bob,Math.min(372-bob,s[3]-22)), handX=x+direction*47;
  line([[x+direction*21,shoulder+3],[x+direction*36,handY-14],[handX,handY]],'#c38c63',12);
  line([[handX-7,handY],[handX+8,handY+2]],'#c38c63',7);
}
function ball(s) {
  const x=s[2],y=s[3],r=s[15],sq=s[9],height=433-y;
  ellipse(x,454,Math.max(8,21-height*.035),Math.max(3,6-height*.01),'#29351d33');
  ctx.save();ctx.translate(x,y);ctx.scale(1+sq*.15,1-sq*.18);ctx.rotate(s[5]*1.3+s[0]*.012);
  const g=ctx.createRadialGradient(-6,-7,1,1,3,23);g.addColorStop(0,'#ffb25d');g.addColorStop(.6,'#eb792d');g.addColorStop(1,'#b8491f');ellipse(0,0,r,r,g);
  ctx.strokeStyle='#77351f';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();line([[-r,0],[r,0]],'#77351f',1.3);line([[0,-r],[0,r]],'#77351f',1.3);
  ctx.beginPath();ctx.ellipse(0,0,8,r,0,0,Math.PI*2);ctx.stroke();ctx.restore();
}
function render(s) { court();player(s);ball(s);btn('count').textContent=String(Math.floor(s[7])).padStart(3,'0'); }
function frame(now) {
  if(!last)last=now;
  accumulator += paused ? 0 : Math.min((now-last)/1000,.05);last=now;
  let s=state();
  let axis=(keys.has('ArrowRight')||keys.has('KeyD')||held.has('right')?1:0)-(keys.has('ArrowLeft')||keys.has('KeyA')||held.has('left')?1:0);
  if(pointer)axis=Math.max(-1,Math.min(1,(pointer.x-s[0])/35));
  const fast=keys.has('Space')||keys.has('ArrowDown')||held.has('fast')||(pointer&&!pointer.high)?1:0;
  const high=keys.has('ShiftLeft')||keys.has('ShiftRight')||keys.has('ArrowUp')||held.has('high')||pointer?.high?1:0;
  try {
    while(accumulator>=step){wasm.game_step(ptr,step,axis,fast,high);accumulator-=step;}
    render(state());frames++;status.textContent=paused?'PAUSED':'LIVE / WASM PHYSICS';requestAnimationFrame(frame);
  }catch(e){ fail(e); }
}
function fail(e) { status.textContent='ENGINE STOPPED';btn('error').textContent=`WASM error: ${e.message}. Reload to restart.`;console.error(e); }
try {
  const {instance}=await WebAssembly.instantiateStreaming(fetch('./game.wasm'),{});
  wasm=instance.exports;wasm.__wasm_call_ctors?.();ptr=wasm.blood_alloc(128,16)>>>0;
  if(!ptr)throw Error('State allocation failed');reset();
  // Read-only observation hooks for reproducible browser smoke tests.
  window.gameDebug={snapshot:()=>Array.from(state()),get frames(){return frames},get paused(){return paused}};
  requestAnimationFrame(frame);
}catch(e){fail(e);}
