// 塵芥の店内を、WASDで歩く画面。jinkai.js が、この画面の上にアプリの窓(取引所や棚)を出す
import{SO,hiraku}from'./nimotsu.js';
const $=i=>document.getElementById(i),B=document.body.classList,oya=(na,v)=>parent.postMessage({jinkai:na,v},location.origin);
addEventListener('error',e=>oya('dame',String(e.message)));addEventListener('unhandledrejection',e=>oya('dame',String(e.reason)));
const[{karuku},{DefaultLoadingManager}]=await Promise.all([import(SO+'karuku.js'),import(SO+'three.js')]),MI=new Map;DefaultLoadingManager.setURLModifier(u=>MI.get(u)??u);
// 触れる物 [部屋, 名, 場所, 届く距離, 開く画面]
const MO=[['mise','依頼所',[-4.0,1.65,-3.0],2.4,'counter'],['mise','共有倉庫',[-2.99,1.4,-5.0],2.4,'shelf'],['mise','取引所',[-1.05,.95,-1.8],2.1,'exchange'],['mise','呪文・AF・刻印',[.68,1.5,-4.7],2.4,'spells'],['mise','カインの棚',[2.83,1.5,-4.7],2.4,'kain'],['mise','受け取りと贈り物',[3.52,1.2,-2.35],2.6,'uketori'],['mise','カインと話す',[3.86,1.55,-1.06],2.6,'hanasu'],['mise','店を出る',[-.35,1.35,6.7],2.2,'deru'],['roka','ジューリス',[4.9,1.9,-16],3.4,'juris'],['roka','訓練場',[-4.9,1.4,-16],3,'kunren']];
// 部屋: 重い所をまとめて、歩ける場所の表を読む
const yomu=async(n,o,susumi)=>{for(const[k,v]of await hiraku(n,susumi))MI.set(k,v);const F=f=>fetch(MI.get(SO+f));const[{heya},v,b]=await Promise.all([import(SO+({mise:'a-mise2'}[n]??'a-'+n)+'.js'),F('vox-'+n+'.json').then(r=>r.json()),F('vox-'+n+'.bin').then(r=>new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())]);const h=karuku(await heya(),o);mi.append(h.r.domElement);v.A=new Uint8Array(b);return Object.assign(h,{v})};
const R={};let oto=1;const ookisa=()=>{const k=Math.min(devicePixelRatio,1.5)*oto;for(const n in R)R[n].ookisa(innerWidth*k|0,innerHeight*k|0);const z=Math.min(1.25,innerHeight/900);for(const e of document.querySelectorAll('#te,#so'))e.style.zoom=z};
R.mise=await yomu('mise',{toi:(p,t)=>p.x>5.4&&t>300?4:0},v=>oya('susumi',v));
// 地下の廊下は、店内が出た後に、裏で取って組んでおく。間に合わない時だけ、降りる時に待つ
let rokaP;const roka=()=>rokaP??=yomu('roka',{}).then(h=>{R.roka=h;h.r.domElement.classList.remove('on');ookisa()}).catch(e=>{rokaP=null;throw e});ookisa();addEventListener('resize',ookisa);
let ko='mise',P=[-.35,0,5.2],ya=0,pi=-.03,me=1.6,aku=null,ne=null,KE={},utsuri=0;const heyaE=n=>{ko=n;for(const k in R)R[k].r.domElement.classList.toggle('on',k===n)};heyaE('mise');
// 升を見る
const ada=(v,x,z,y0,y1)=>{const i=Math.floor((x-v.mn[0])/.06),k=Math.floor((z-v.mn[2])/.06);if(i<0||k<0||i>=v.nx||k>=v.nz)return 1;const a=Math.max(0,Math.floor((y0-v.mn[1])/.05)),b=Math.min(v.ny-1,Math.floor((y1-v.mn[1])/.05)),o=v.ny*(i+v.nx*k);for(let j=a;j<=b;j++)if(v.A[(o+j)>>3]>>((o+j)&7)&1)return 1;return 0},
yuka=(v,x,z,y)=>{const i=Math.floor((x-v.mn[0])/.06),k=Math.floor((z-v.mn[2])/.06);if(i<0||k<0||i>=v.nx||k>=v.nz)return null;const o=v.ny*(i+v.nx*k),b=Math.min(v.ny-1,Math.floor((y+.42-v.mn[1])/.05)),a=Math.max(0,Math.floor((y-.62-v.mn[1])/.05));for(let j=b;j>=a;j--)if(v.A[(o+j)>>3]>>((o+j)&7)&1)return v.mn[1]+(j+1)*.05;return null},
MA=[...Array(10)].map((_,i)=>[Math.cos(i*.628)*.23,Math.sin(i*.628)*.23]),ikeru=(x,z)=>{const v=R[ko].v,f=yuka(v,x,z,P[1]);if(f===null)return null;for(const[a,b]of MA)if(ada(v,x+a,z+b,f+.5,f+1.68))return null;return f};
const aruku=dt=>{const f=(KE.KeyW||KE.ArrowUp?1:0)-(KE.KeyS||KE.ArrowDown?1:0),s=(KE.KeyD||KE.ArrowRight?1:0)-(KE.KeyA||KE.ArrowLeft?1:0);if(f||s){const l=Math.hypot(f,s),V=(KE.ShiftLeft||KE.ShiftRight?8.5:5)*dt,S=Math.sin(ya),C=Math.cos(ya),dx=(-S*f+C*s)/l*V,dz=(-C*f-S*s)/l*V,n=Math.max(1,Math.ceil(V/.05));for(let i=0;i<n;i++){const x=P[0]+dx/n,z=P[2]+dz/n;let y=ikeru(x,z);if(y!==null)P=[x,y,z];else if((y=ikeru(x,P[2]))!==null)P=[x,y,P[2]];else if((y=ikeru(P[0],z))!==null)P=[P[0],y,z];else break}if(!B.contains('aruita')){B.add('aruita')}}
 me+=(P[1]+1.6-me)*(1-Math.exp(-dt*22))};
const mieru=()=>{const D=[-Math.sin(ya)*Math.cos(pi),Math.sin(pi),-Math.cos(ya)*Math.cos(pi)];let b=null,q=.72;for(const m of MO){if(m[0]!==ko)continue;const v=[m[2][0]-P[0],m[2][1]-me,m[2][2]-P[2]],l=Math.hypot(...v),c=(v[0]*D[0]+v[1]*D[1]+v[2]*D[2])/l;if(l<m[3]&&c>q){q=c;b=m}}if(b!==ne){ne=b;$('te').style.display=b?'flex':'none';if(b)$('te').lastChild.textContent=b[1]}};
// 階段の先で部屋を替える
const kae=async(n,p,y)=>{utsuri=1;const nai=!R[n];kuro.textContent=nai?'読み込み中':'';kuro.style.opacity=1;if(nai){await new Promise(r=>setTimeout(r,220));try{await roka()}catch{utsuri=0;P=[-3.225,-.6,.75];ya=Math.PI;me=1;kuro.style.opacity=0;return}}setTimeout(()=>{heyaE(n);P=p;ya=y;pi=0;me=p[1]+1.6;utsuri=0;kuro.style.opacity=0},170)};
const saki=()=>{if(utsuri)return;if(ko==='mise'&&P[1]<-1.05)kae('roka',[0,1.9,3.3],0);else if(ko==='roka'&&P[2]>4.6)kae('mise',[-3.225,-.6,.75],Math.PI)};
const tsukamu=()=>mi.requestPointerLock?.()?.catch?.(()=>0),hirakuE=m=>{aku=m;KE={};B.add('aku');document.exitPointerLock?.();oya('sawaru',m[4])};
// 親(jinkai.js)から: 画面を閉じて、また歩く / 休む
const toji=()=>{aku=null;KE={};B.remove('aku');mae=performance.now();window.focus();tsukamu()},yasumu=()=>{aku=aku??[];KE={};B.add('aku');document.exitPointerLock?.()};
addEventListener('keydown',e=>{if(e.repeat)return;if(aku){if(e.code==='Escape')oya('esc');return}if(e.code==='KeyE'){if(ne)hirakuE(ne);return}{KE[e.code]=1;if(/Arrow|Space/.test(e.code))e.preventDefault()}});addEventListener('keyup',e=>KE[e.code]=0);addEventListener('blur',()=>KE={});
mi.onclick=()=>!aku&&tsukamu();let hiki=0;mi.onpointerdown=()=>hiki=1;addEventListener('pointerup',()=>hiki=0);addEventListener('pointermove',e=>{if(aku||!(document.pointerLockElement||hiki))return;ya-=e.movementX*.0023;pi=Math.max(-1.35,Math.min(1.35,pi-e.movementY*.0023))});
const egaku=()=>{const h=R[ko],c=h.cam;c.fov=64;c.far=95;c.position.set(P[0],me,P[2]);c.rotation.set(pi,ya,0,'YXZ');c.updateProjectionMatrix();h.kaku()};
let mae=performance.now(),ko2=0,wa=0;const susumu=dt=>{if(!aku&&!utsuri){aruku(dt);mieru();saki()}egaku()};
const mawasu=t=>{const dt=Math.min(.05,(t-mae)/1000);wa+=t-mae;mae=t;if(++ko2===60){const a=wa/60;ko2=wa=0;if(a>24&&oto>.5){oto*=.85;ookisa()}}if(!window.tomare&&!aku&&!document.hidden)susumu(dt);requestAnimationFrame(mawasu)};
egaku();window.te={roka,toji,yasumu,susumu,KE:k=>KE=k,oku:(n,p,y,q=0)=>{heyaE(n);P=p;ya=y;pi=q;me=p[1]+1.6},ima:()=>({ko,P:P.map(v=>+v.toFixed(2)),ne:ne?.[1],aku:aku?.[1],oto}),muki:(y,q)=>{ya=y;pi=q},ikeru,R};kuro.style.opacity=0;requestAnimationFrame(mawasu);document.title='ok';oya('dekita');setTimeout(()=>roka().catch(()=>0),1200)
