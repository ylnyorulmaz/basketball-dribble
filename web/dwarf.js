import * as THREE from './vendor/three.module.js';
// Geometry is generated entirely in Blood. JS only transfers its mesh, renders it,
// and handles the inspection camera. No character primitives are built here.
const canvas=document.querySelector('#dwarf'),$=id=>document.getElementById(id);
let renderer,scene,camera,model,materials=[],auto=false,wire=false,yaw=.22,pitch=.13,distance=5.1,frames=0;
const target=new THREE.Vector3(.26,1.30,.12),pointers=new Map();let pinch=0,last=0,dirty=true;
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
 scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(39,1,.05,30);
 scene.add(new THREE.HemisphereLight('#cfebf3','#74614e',2.2));
 const key=new THREE.DirectionalLight('#fff0d6',4.4);key.position.set(-3,6,5);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-3,right:3,top:4,bottom:-2,near:.1,far:16});key.shadow.normalBias=.018;scene.add(key);
 const rim=new THREE.DirectionalLight('#b9e8ff',3.3);rim.position.set(3,3,-4);scene.add(rim);
 const fill=new THREE.DirectionalLight('#f0d7b4',1.3);fill.position.set(4,1.5,4);scene.add(fill);
 // Procedural studio reflection map, not part of the Blood character model.
 const env=document.createElement('canvas');env.width=512;env.height=256;const ec=env.getContext('2d');const grad=ec.createLinearGradient(0,0,0,256);grad.addColorStop(0,'#afc9ce');grad.addColorStop(.5,'#4d6265');grad.addColorStop(1,'#17282d');ec.fillStyle=grad;ec.fillRect(0,0,512,256);ec.fillStyle='#f9edd7';ec.fillRect(80,40,75,110);ec.fillStyle='#ceeaf2';ec.fillRect(340,55,45,95);const envTex=new THREE.CanvasTexture(env);envTex.colorSpace=THREE.SRGBColorSpace;envTex.mapping=THREE.EquirectangularReflectionMapping;const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromEquirectangular(envTex).texture;envTex.dispose();pmrem.dispose();
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.ShadowMaterial({opacity:.3}));ground.rotation.x=-Math.PI/2;ground.position.y=-.003;ground.receiveShadow=true;scene.add(ground);
 const {instance}=await WebAssembly.instantiateStreaming(fetch('./dwarf.wasm'),{});const e=instance.exports;e.__wasm_call_ctors?.();const cap=e.dwarf_capacity(),ptr=e.blood_alloc(cap*4,16)>>>0;if(!ptr)throw Error('WASM allocation failed');
 const start=performance.now(),count=e.dwarf_model(ptr,cap),elapsed=performance.now()-start;if(!count||count%3!==0||count*10>cap)throw Error('Invalid Blood mesh output');
 const raw=new Float32Array(e.memory.buffer,ptr,count*10),groups=[[],[]];
 for(let i=0;i<count;i++){const o=i*10,kind=Math.round(raw[o+9]);if(kind<0||kind>1)throw Error('Invalid material');for(let j=0;j<9;j++){if(!Number.isFinite(raw[o+j]))throw Error('Non-finite mesh data');groups[kind].push(raw[o+j]);}}
 model=new THREE.Group();scene.add(model);
 for(let k=0;k<2;k++){
  const data=new Float32Array(groups[k]),ib=new THREE.InterleavedBuffer(data,9),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.InterleavedBufferAttribute(ib,3,0));g.setAttribute('normal',new THREE.InterleavedBufferAttribute(ib,3,3));g.setAttribute('color',new THREE.InterleavedBufferAttribute(ib,3,6));g.computeBoundingSphere();
  const material=new THREE.MeshStandardMaterial({vertexColors:true,metalness:k===1?.75:.05,roughness:k===1?.40:.76,side:THREE.DoubleSide});materials.push(material);const mesh=new THREE.Mesh(g,material);mesh.castShadow=true;mesh.receiveShadow=true;model.add(mesh);
 }
 e.blood_free(ptr,cap*4);
 const bounds=new THREE.Box3().setFromObject(model);$('triangles').textContent=(count/3).toLocaleString('tr-TR');$('vertices').textContent=count.toLocaleString('tr-TR');$('engine').textContent='BLOOD MESH / LIVE';$('loading').hidden=true;
 function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true;}new ResizeObserver(resize).observe(canvas);resize();
 function frame(now){const dt=Math.min((now-(last||now))/1000,.05);last=now;if(auto){yaw+=dt*.32;dirty=true;}if(dirty){camera.position.set(target.x+Math.sin(yaw)*Math.cos(pitch)*distance,target.y+Math.sin(pitch)*distance,target.z+Math.cos(yaw)*Math.cos(pitch)*distance);camera.lookAt(target);renderer.render(scene,camera);frames++;$('angle').textContent=`${Math.round(yaw*180/Math.PI)%360}° / STUDIO VIEW`;dirty=false;}requestAnimationFrame(frame);}
 window.dwarfDebug={vertices:count,triangles:count/3,geometryProducer:'Blood WASM dwarf_model',generationMs:elapsed,bounds:{min:bounds.min.toArray(),max:bounds.max.toArray()},get frames(){return frames},get view(){return {yaw,pitch,distance,auto,wire}},info:()=>({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles})};
 canvas.addEventListener('webglcontextlost',ev=>{ev.preventDefault();fail(Error('WebGL context lost; reload required'));});requestAnimationFrame(frame);
}catch(e){fail(e);}
