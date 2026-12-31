import * as THREE from './vendor/three.module.js';
// Geometry is generated entirely in Blood. JS only transfers its mesh, renders it,
// and applies the compact Blood pose to the mesh parts. Input easing, studio
// lights and VFX are presentation only; character curves and IK run in Blood.
const canvas=document.querySelector('#dwarf'),$=id=>document.getElementById(id);
let renderer,scene,camera,model,materials=[],auto=false,wire=false,yaw=.22,pitch=.13,distance=5.1,frames=0;
const target=new THREE.Vector3(.26,1.30,.12),pointers=new Map();let pinch=0,last=0,dirty=true;
let aimGoal=0,aimAmount=0,shotAt=-Infinity,queuedShot=Infinity,lastTrigger=-Infinity,clock=0,demo=false;
function aimToggle(){aimGoal=1-aimGoal;demo=false;if(!aimGoal)queuedShot=Infinity;}
function fire(){if(clock-lastTrigger<.75)return;lastTrigger=clock;aimGoal=1;queuedShot=clock+(aimAmount>.92?0:.32);}
$('aim').onclick=aimToggle;$('fire').onclick=fire;
$('idle').onclick=()=>{aimGoal=0;demo=false;queuedShot=Infinity;};
$('demo').onclick=()=>{demo=!demo;$('demo').setAttribute('aria-pressed',String(demo));};
window.addEventListener('keydown',e=>{if(e.target instanceof HTMLButtonElement)return;if(e.code==='Space'){e.preventDefault();if(!e.repeat)fire();}if(e.code==='KeyA'&&!e.repeat)aimToggle();if(e.code==='KeyI'){aimGoal=0;demo=false;}});
function zoom(scale){distance=THREE.MathUtils.clamp(distance*scale,2.4,8.5);dirty=true;}
function front(){yaw=0;pitch=.12;distance=5.1;dirty=true;}
$('rotate').onclick=()=>{auto=!auto;$('rotate').setAttribute('aria-pressed',String(auto));dirty=true;};
$('wire').onclick=()=>{wire=!wire;for(const m of materials)m.wireframe=wire;$('wire').setAttribute('aria-pressed',String(wire));dirty=true;};
$('front').onclick=front;$('zoom-in').onclick=()=>zoom(.85);$('zoom-out').onclick=()=>zoom(1/.85);
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.001));},{passive:false});
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});auto=false;$('rotate').setAttribute('aria-pressed','false');pinch=0;};
canvas.onpointermove=e=>{const prev=pointers.get(e.pointerId);if(!prev)return;
 if(pointers.size===1){yaw-=(e.clientX-prev.x)*.009;pitch=THREE.MathUtils.clamp(pitch+(e.clientY-prev.y)*.006,-.40,1.05);}
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pointers.size===2){const [a,b]=Array.from(pointers.values());const gap=Math.hypot(a.x-b.x,a.y-b.y);if(pinch>0&&gap>1)zoom(pinch/gap);pinch=gap;}
 dirty=true;
};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{pointers.delete(e.pointerId);pinch=0;};
window.addEventListener('blur',()=>pointers.clear());
window.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)){e.preventDefault();if(e.code==='ArrowLeft')yaw-=.15;if(e.code==='ArrowRight')yaw+=.15;if(e.code==='ArrowUp')zoom(.9);if(e.code==='ArrowDown')zoom(1.1);dirty=true;}if(e.code==='KeyR')front();});
function fail(e){$('loading').hidden=true;$('engine').textContent='VIEWER ERROR';$('error').textContent=`Model açılamadı: ${e.message}. WebGL2 destekleyen bir tarayıcı kullanıp sayfayı yenileyin.`;console.error(e);}
try{
 renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setClearColor(0x000000,0);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;renderer.outputColorSpace=THREE.SRGBColorSpace;
 const gl=renderer.getContext(),gpuExtension=gl.getExtension('WEBGL_debug_renderer_info'),gpu=gpuExtension?gl.getParameter(gpuExtension.UNMASKED_RENDERER_WEBGL):'';
 const softwareGPU=/swiftshader|llvmpipe|software/i.test(gpu);if(softwareGPU){renderer.setPixelRatio(.75);renderer.shadowMap.enabled=false;}
 scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(39,1,.05,30);
 scene.add(new THREE.HemisphereLight('#cfebf3','#74614e',2.2));
 const key=new THREE.DirectionalLight('#fff0d6',4.4);key.position.set(-3,6,5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-3,right:3,top:4,bottom:-2,near:.1,far:16});key.shadow.normalBias=.018;scene.add(key);
 const rim=new THREE.DirectionalLight('#b9e8ff',3.3);rim.position.set(3,3,-4);scene.add(rim);
 const fill=new THREE.DirectionalLight('#f0d7b4',1.3);fill.position.set(4,1.5,4);scene.add(fill);
 // Procedural studio reflection map, not part of the Blood character model.
 const env=document.createElement('canvas');env.width=512;env.height=256;const ec=env.getContext('2d');const grad=ec.createLinearGradient(0,0,0,256);grad.addColorStop(0,'#afc9ce');grad.addColorStop(.5,'#4d6265');grad.addColorStop(1,'#17282d');ec.fillStyle=grad;ec.fillRect(0,0,512,256);ec.fillStyle='#f9edd7';ec.fillRect(80,40,75,110);ec.fillStyle='#ceeaf2';ec.fillRect(340,55,45,95);const envTex=new THREE.CanvasTexture(env);envTex.colorSpace=THREE.SRGBColorSpace;envTex.mapping=THREE.EquirectangularReflectionMapping;const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromEquirectangular(envTex).texture;envTex.dispose();pmrem.dispose();
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.ShadowMaterial({opacity:.3}));ground.rotation.x=-Math.PI/2;ground.position.y=-.003;ground.receiveShadow=true;scene.add(ground);
 const {instance}=await WebAssembly.instantiateStreaming(fetch('./dwarf.wasm?v=3'),{});const e=instance.exports;e.__wasm_call_ctors?.();if(e.dwarf_version()!==3)throw Error('Stale WASM version');const cap=e.dwarf_capacity(),ptr=e.blood_alloc(cap*4,16)>>>0;if(!ptr)throw Error('WASM allocation failed');
 const start=performance.now(),count=e.dwarf_model(ptr,cap),elapsed=performance.now()-start;if(!count||count%3!==0||count*10>cap)throw Error('Invalid Blood mesh output');
 const raw=new Float32Array(e.memory.buffer,ptr,count*10),groups=Array.from({length:22},()=>[]);
 for(let i=0;i<count;i++){const o=i*10,kind=Math.round(raw[o+9]);if(kind<0||kind>=22)throw Error('Invalid part/material');for(let j=0;j<9;j++){if(!Number.isFinite(raw[o+j]))throw Error('Non-finite mesh data');groups[kind].push(raw[o+j]);}}
 model=new THREE.Group();model.position.y=-.24;scene.add(model);
 const parts=Array.from({length:11},()=>new THREE.Group());for(const p of parts){p.matrixAutoUpdate=false;model.add(p);}
 for(let k=0;k<2;k++)materials.push(new THREE.MeshStandardMaterial({vertexColors:true,metalness:k===1?.75:.05,roughness:k===1?.40:.76,side:THREE.DoubleSide}));
 for(let k=0;k<22;k++){
  if(!groups[k].length)continue;const data=new Float32Array(groups[k]),ib=new THREE.InterleavedBuffer(data,9),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.InterleavedBufferAttribute(ib,3,0));g.setAttribute('normal',new THREE.InterleavedBufferAttribute(ib,3,3));g.setAttribute('color',new THREE.InterleavedBufferAttribute(ib,3,6));g.computeBoundingSphere();
  const mesh=new THREE.Mesh(g,materials[k%2]);mesh.castShadow=true;mesh.receiveShadow=true;parts[Math.floor(k/2)].add(mesh);
 }
 e.blood_free(ptr,cap*4);
 const posePtr=e.blood_alloc(36*4,16)>>>0;
 // Map a rest-space limb to the two endpoints returned by the Blood IK solver.
 const V=a=>new THREE.Vector3(...a),M=()=>new THREE.Matrix4();
 function basis(a,b){const y=b.clone().sub(a),x=new THREE.Vector3().crossVectors(y,new THREE.Vector3(0,0,1)).normalize(),z=new THREE.Vector3().crossVectors(x,y).normalize();return M().makeBasis(x,y,z).setPosition(a);}
 const rest=[[-.43,1.72,0],[-.66,1.38,.22],[-.27,1.36,.69],[.44,1.72,0],[.69,1.48,.24],[.75,1.83,.76]].map(V);
 const limbs=[[5,0,1],[6,1,2],[7,3,4],[8,4,5]].map(([part,a,b])=>({part,a,b,inverse:basis(rest[a],rest[b]).invert()}));
 function pivotMatrix(pivot,rx,ry,rz,dx=0,dy=0,dz=0){return M().makeTranslation(pivot[0]+dx,pivot[1]+dy,pivot[2]+dz).multiply(M().makeRotationFromEuler(new THREE.Euler(rx,ry,rz))).multiply(M().makeTranslation(-pivot[0],-pivot[1],-pivot[2]));}
 function effectTexture(smoke){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,smoke?'rgba(191,205,202,.52)':'rgba(255,255,225,1)');g.addColorStop(.24,smoke?'rgba(162,183,181,.35)':'rgba(255,210,90,.95)');g.addColorStop(1,'rgba(100,110,110,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c);}
 const flash=new THREE.Sprite(new THREE.SpriteMaterial({map:effectTexture(false),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})),smoke=new THREE.Sprite(new THREE.SpriteMaterial({map:effectTexture(true),transparent:true,depthWrite:false}));model.add(flash,smoke);const muzzleLight=new THREE.PointLight('#ffbb55',0,3);model.add(muzzleLight);
 let poseValues=[],shotCount=0,maxFlash=0,maxRecoil=0;
 function animateCharacter(t,dt){
  clock=t;if(demo){const phase=t%9;aimGoal=phase>3?1:0;if(phase>5&&phase<8&&t-lastTrigger>1.1)fire();}
  aimAmount+=(aimGoal-aimAmount)*(1-Math.exp(-dt*9));if(t>=queuedShot){shotAt=t;queuedShot=Infinity;shotCount++;}
  const age=Number.isFinite(shotAt)?t-shotAt:-1;e.dwarf_pose(t,aimAmount,age,posePtr,36);const pose=new Float32Array(e.memory.buffer,posePtr,36);poseValues=Array.from(pose);maxFlash=Math.max(maxFlash,pose[9]);maxRecoil=Math.max(maxRecoil,pose[8]);
  parts[1].matrix.makeTranslation(pose[1],pose[0],0);
  parts[3].matrix.copy(pivotMatrix([0,1.90,.1],pose[3],pose[2],0,pose[1],pose[0]*1.3,0));
  const gun=pivotMatrix([.12,1.62,.83],0,0,pose[4],pose[5],pose[6],pose[7]);for(const id of [4,9,10])parts[id].matrix.copy(gun);
  const points=Array.from({length:6},(_,i)=>new THREE.Vector3(pose[12+i*3],pose[13+i*3],pose[14+i*3]));for(const limb of limbs)parts[limb.part].matrix.copy(basis(points[limb.a],points[limb.b]).multiply(limb.inverse));
  for(const p of parts)p.matrixWorldNeedsUpdate=true;
  const muzzle=new THREE.Vector3(pose[30],pose[31],pose[32]);flash.position.copy(muzzle);flash.scale.setScalar(.36+.24*pose[9]);flash.material.opacity=pose[9];flash.visible=pose[9]>.005;smoke.position.copy(muzzle).add(new THREE.Vector3(Math.max(0,age)*.24,Math.max(0,age)*.28,0));smoke.scale.setScalar(.22+Math.max(0,age)*.65);smoke.material.opacity=pose[10];smoke.visible=pose[10]>.005;muzzleLight.position.copy(muzzle);muzzleLight.intensity=pose[9]*3;
  $('anim-state').textContent=age>=0&&age<.5?'ATEŞ / RECOIL':aimAmount>.5?'NİŞAN / AIM':'BEKLEME / IDLE';$('aim').setAttribute('aria-pressed',String(Boolean(aimGoal)));
 }
 flash.visible=false;smoke.visible=false;
 const bounds=new THREE.Box3().setFromObject(model);$('triangles').textContent=(count/3).toLocaleString('tr-TR');$('vertices').textContent=count.toLocaleString('tr-TR');$('engine').textContent='BLOOD MESH + ANIMATION / LIVE';$('loading').hidden=true;
 function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true;}new ResizeObserver(resize).observe(canvas);resize();
 let simTime=0;
 function frame(now){const dt=Math.min((now-(last||now))/1000,.05);last=now;simTime+=dt;animateCharacter(simTime,dt);if(auto)yaw+=dt*.32;camera.position.set(target.x+Math.sin(yaw)*Math.cos(pitch)*distance,target.y+Math.sin(pitch)*distance,target.z+Math.cos(yaw)*Math.cos(pitch)*distance);camera.lookAt(target);renderer.render(scene,camera);frames++;$('angle').textContent=`${Math.round(yaw*180/Math.PI)%360}° / CHARACTER VIEW`;dirty=false;requestAnimationFrame(frame);}
 window.dwarfDebug={version:e.dwarf_version(),gpu,softwareGPU,vertices:count,triangles:count/3,geometryProducer:'Blood WASM dwarf_model',animationProducer:'Blood WASM dwarf_pose + two-bone IK',generationMs:elapsed,bounds:{min:bounds.min.toArray(),max:bounds.max.toArray()},parts:parts.map(p=>p.children.length),get firing(){return {shotCount,maxFlash,maxRecoil}},get frames(){return frames},get pose(){return poseValues},get view(){return {yaw,pitch,distance,auto,wire,aimGoal,aimAmount,demo}},fire,info:()=>({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles})};
 canvas.addEventListener('webglcontextlost',ev=>{ev.preventDefault();fail(Error('WebGL context lost; reload required'));});requestAnimationFrame(frame);
}catch(e){fail(e);}
