import fs from 'node:fs';
import assert from 'node:assert/strict';
const binary=new URL('../web/dwarf.wasm',import.meta.url);
const {instance}=await WebAssembly.instantiate(fs.readFileSync(binary),{});
const e=instance.exports;e.__wasm_call_ctors?.();
assert.equal(e.dwarf_version(),3);
const cap=e.dwarf_capacity(),ptr=e.blood_alloc(cap*4,16)>>>0;
const n=e.dwarf_model(ptr,cap);assert(n>0&&n%3===0&&n*10<=cap);
const data=new Float32Array(e.memory.buffer,ptr,n*10),tags=new Set();let minY=Infinity;
for(let i=0;i<n;i++){
 for(let j=0;j<10;j++)assert(Number.isFinite(data[i*10+j]));
 minY=Math.min(minY,data[i*10+1]);tags.add(Math.floor(data[i*10+9]/2));
}
assert(Math.abs(minY-.24)<1e-5,'Boot soles must be lowest geometry (no terrain)');
for(const p of [0,1,3,4,5,6,7,8,9,10])assert(tags.has(p),`Missing rig piece ${p}`);
e.blood_free(ptr,cap*4);
const pp=e.blood_alloc(144,16)>>>0;let samples=0,maxIKError=0;
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const lengths=[Math.hypot(.23,.34,.22),Math.hypot(.39,.02,.47),Math.hypot(.25,.24,.24),Math.hypot(.06,.35,.52)];
for(const aim of [0,.5,1])for(const t of [0,1,2])for(const age of [-1,0,.03,.5,2]){
 e.dwarf_pose(t,aim,age,pp,36);const v=new Float32Array(e.memory.buffer,pp,36);
 assert(Array.from(v).every(Number.isFinite));assert.equal(v[34],aim);
 const points=Array.from({length:6},(_,i)=>Array.from(v.slice(12+i*3,15+i*3)));
 const got=[dist(points[0],points[1]),dist(points[1],points[2]),dist(points[3],points[4]),dist(points[4],points[5])];
 got.forEach((g,i)=>{maxIKError=Math.max(maxIKError,Math.abs(g-lengths[i]));assert(Math.abs(g-lengths[i])<1e-4,'IK changed arm length');});
 if(age<0)assert.equal(v[9],0);if(age===0)assert.equal(v[9],1);if(age===.03)assert(v[8]>.5);if(age===2)assert(v[8]<1e-8);
 samples++;
}
e.blood_free(pp,144);
console.log(JSON.stringify({version:3,vertices:n,triangles:n/3,rigParts:tags.size,minY,finitePoseSamples:samples,maxIKError,result:'PASS'},null,2));
