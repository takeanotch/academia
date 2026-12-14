// @ts-nocheck
/* Visualiseur 3D des composants PC / laptop (three.js 0.128). Appelé par hardware-viewer.tsx. */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export function startCours(stage) {
const $doc={getElementById:(i)=>stage.parentElement.querySelector('#'+i),querySelector:(s)=>stage.parentElement.querySelector(s),querySelectorAll:(s)=>stage.parentElement.querySelectorAll(s),createElement:(t)=>document.createElement(t),body:document.body};
let ro = null;
const TT = { ...THREE, OrbitControls, RoomEnvironment };
const T=TT,L=133.35,H=31.25,TH=1.27,PX=15.36,PI=Math.PI;
const r=new T.WebGLRenderer({antialias:true,alpha:true,logarithmicDepthBuffer:true});
r.setPixelRatio(Math.min(devicePixelRatio,2));r.outputEncoding=T.sRGBEncoding;
r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=.88;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;
stage.appendChild(r.domElement);
const sc=new T.Scene();
if(T.RoomEnvironment){const pm=new T.PMREMGenerator(r);sc.environment=pm.fromScene(new T.RoomEnvironment(),.04).texture}
const cam=new T.PerspectiveCamera(30,1,1,4000);
const ctl=new T.OrbitControls(cam,r.domElement);
Object.assign(ctl,{enableDamping:true,dampingFactor:.08,enablePan:false,autoRotate:true,autoRotateSpeed:1.4});
sc.add(new T.HemisphereLight(0xffffff,0x20232a,.22));
const key=new T.DirectionalLight(0xfff6ee,1.15);key.position.set(80,140,160);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.radius=4;
Object.assign(key.shadow.camera,{left:-180,right:180,top:180,bottom:-180,near:10,far:600});key.shadow.bias=-.0005;sc.add(key);
const rim=new T.DirectionalLight(0xffc9a8,.45);rim.position.set(-160,60,-140);sc.add(rim);
const floor=new T.Mesh(new T.PlaneGeometry(1200,1200),new T.ShadowMaterial({opacity:.35}));floor.rotation.x=-PI/2;floor.receiveShadow=true;sc.add(floor);

const cv=(w,h,f)=>{const c=$doc.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=r.capabilities.getMaxAnisotropy();return t};
const std=o=>new T.MeshStandardMaterial(Object.assign({envMapIntensity:.6},o));
const plane=(w,h,map,basic)=>new T.Mesh(new T.PlaneGeometry(w,h),basic?new T.MeshBasicMaterial({map,transparent:true}):std({map,roughness:.85}));

/* ---------- shared parts ---------- */
const gold=std({color:0xf2c15a,metalness:1,roughness:.18});
const chipSide=std({color:0x0e0f10,roughness:.6});
const capBody=std({color:0x9d7b52,roughness:.55});
const tin=std({color:0xd8dadc,metalness:1,roughness:.3});
const resBody=std({color:0x0d0d0d,roughness:.5});
const nickel=std({color:0xd9dce0,metalness:1,roughness:.3});
function rrect(w,h,rad,cx=0,cy=0){const s=new T.Shape(),x=cx-w/2,y=cy-h/2;s.moveTo(x+rad,y);s.lineTo(x+w-rad,y);s.quadraticCurveTo(x+w,y,x+w,y+rad);s.lineTo(x+w,y+h-rad);s.quadraticCurveTo(x+w,y+h,x+w-rad,y+h);s.lineTo(x+rad,y+h);s.quadraticCurveTo(x,y+h,x,y+h-rad);s.lineTo(x,y+rad);s.quadraticCurveTo(x,y,x+rad,y);return s}
const chipTex=(a,b,c='KOREA')=>cv(320,360,(g,w,h)=>{g.fillStyle='#17181a';g.fillRect(0,0,w,h);
 const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,'rgba(255,255,255,.05)');gr.addColorStop(1,'rgba(0,0,0,.1)');g.fillStyle=gr;g.fillRect(0,0,w,h);
 g.fillStyle='rgba(200,200,200,.62)';g.font='600 44px system-ui,sans-serif';g.fillText(a,30,120);g.font='500 32px system-ui,sans-serif';g.fillText(b,30,170);g.fillText('2645',30,215);g.fillText(c,30,260);
 g.beginPath();g.arc(42,52,12,0,7);g.fillStyle='#2b2c2f';g.fill()});
function chip(g,x,y,w,h,d,map,z0=TH+.15,mat){
 const geo=new T.ExtrudeGeometry(rrect(w-.3,h-.3,.4),{depth:d,bevelEnabled:true,bevelSize:.15,bevelThickness:.15,bevelSegments:2,curveSegments:4});
 let m=mat||chipSide;if(map){map=map.clone();map.needsUpdate=true;map.repeat.set(1/w,1/h);map.offset.set(.5,.5);m=[std({map,roughness:.5,metalness:.05}),chipSide]}
 const o=new T.Mesh(geo,m);o.position.set(x,y,z0);o.castShadow=o.receiveShadow=true;g.add(o);return o}
function passives(g,list,z=TH){const n=list.length,b=new T.InstancedMesh(new T.BoxGeometry(.7,.5,.5),capBody,n),e=new T.InstancedMesh(new T.BoxGeometry(.26,.52,.52),tin,n*2),m=new T.Matrix4(),q=new T.Quaternion(),s=new T.Vector3(1,1,1),p=new T.Vector3(),ax=new T.Vector3(0,0,1);
 list.forEach(([x,y,rot],i)=>{q.setFromAxisAngle(ax,rot?PI/2:0);m.compose(p.set(x,y,z+.25),q,s);b.setMatrixAt(i,m);
  const dx=rot?0:.45,dy=rot?.45:0;m.compose(p.set(x-dx,y-dy,z+.26),q,s);e.setMatrixAt(i*2,m);m.compose(p.set(x+dx,y+dy,z+.26),q,s);e.setMatrixAt(i*2+1,m)});
 b.castShadow=e.castShadow=true;g.add(b,e)}
const box=(g,w,h,d,mat,x,y,z)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),mat);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o};
const cyl=(g,rad,h,mat,x,y,z,seg=48)=>{const o=new T.Mesh(new T.CylinderGeometry(rad,rad,h,seg),mat);o.rotation.x=PI/2;o.position.set(x,y,z+h/2);o.castShadow=o.receiveShadow=true;g.add(o);return o};
const sticker=(t1,t2,t3)=>cv(800,260,(g,w,h)=>{g.fillStyle='#ececea';g.fillRect(0,0,w,h);g.fillStyle='#111';g.font='700 66px system-ui,sans-serif';g.fillText(t1,32,86);
 g.font='500 34px system-ui,sans-serif';g.fillText(t2,32,140);g.fillText(t3,32,186);for(let i=0;i<60;i++){g.fillRect(500+i*4.4,40,(i*7)%5?2:4,150)}g.font='22px monospace';g.fillText('S/N 2645 0918 7731',500,226)});
const brushed=base=>{const t=cv(512,512,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<3000;i++){g.fillStyle=`rgba(${Math.random()<.5?'255,255,255':'0,0,0'},${Math.random()*.07})`;g.fillRect(Math.random()*w,Math.random()*h,40+Math.random()*220,1)}});t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1/150,1/150);return t};
const silk=(txt,w=520)=>cv(w,64,(c)=>{c.fillStyle='rgba(235,240,235,.8)';c.font='600 40px system-ui,sans-serif';c.fillText(txt,4,46)});

/* ---------- RAM ---------- */
function pcbTex(o){return cv(2048,480,(g,w,h)=>{
 g.fillStyle=o.mask;g.fillRect(0,0,w,h);
 for(let i=0;i<9000;i++){g.fillStyle=`rgba(255,255,255,${Math.random()*.025})`;g.fillRect(Math.random()*w,Math.random()*h,2,2)}
 const X=x=>(x+L/2)*PX,Y=y=>(H-y)*PX;
 g.lineCap='round';g.lineJoin='round';
 const via=(x,y)=>{g.fillStyle=o.via;g.beginPath();g.arc(X(x),Y(y),.32*PX,0,7);g.fill();g.fillStyle=o.mask;g.beginPath();g.arc(X(x),Y(y),.14*PX,0,7);g.fill()};
 const fx=[];for(let i=0;i<144;i++){const b=-L/2+5.8+i*.85,x=b+(b>o.key-1?1.2:0);if(x>L/2-4)break;fx.push(x)}
 g.strokeStyle=o.trace;g.lineWidth=.3*PX;
 fx.forEach((x,i)=>{const vy=6+(i%2)*1.2;g.beginPath();g.moveTo(X(x),Y(4.4));g.lineTo(X(x),Y(vy));g.stroke();via(x,vy)});
 g.lineWidth=.2*PX;
 for(let j=0;j<7;j++){const y=25.3+j*.45,e=L/2-10+j*.45;g.beginPath();g.moveTo(X(-e),Y(y-1.6));g.lineTo(X(-e+1.6),Y(y));g.lineTo(X(e-1.6),Y(y));g.lineTo(X(e),Y(y-1.6));g.stroke();via(-e,y-1.6);via(e,y-1.6)}
 g.strokeStyle='rgba(235,240,235,.75)';g.lineWidth=2;
 o.chips.forEach(x=>{g.strokeRect(X(x-5.9),Y(24.6),11.8*PX,13.2*PX);g.beginPath();g.arc(X(x-5.2),Y(24),3,0,7);g.fillStyle='rgba(235,240,235,.75)';g.fill()});
 for(let i=0;i<4;i++){const cx=X(-L/2+2.6+(i>1?L-5.2:0)),cy=Y(i%2?H-2.6:18);g.beginPath();g.arc(cx,cy,10,0,7);g.fillStyle='#c9b37a';g.fill();g.fillStyle='#111';g.beginPath();g.arc(cx,cy,5,0,7);g.fill()}
})}
function pcbShape(k,yb){const s=new T.Shape(),a=-L/2,b=L/2,n=.75,d=4.2;let done=false;
 s.moveTo(a,1.2);s.lineTo(a+1.2,yb(a+1.2));
 for(let x=a+2;x<b-1.2;x+=1.5){if(!done&&x>k-n){s.lineTo(k-n,yb(k-n));s.lineTo(k-n,d-.75);s.absarc(k,d-.75,n,PI,0,true);s.lineTo(k+n,yb(k+n));done=true;if(x<=k+n)continue}s.lineTo(x,yb(x))}
 s.lineTo(b-1.2,yb(b-1.2));s.lineTo(b,1.2);
 s.lineTo(b,9);s.absarc(b,11,2,-PI/2,PI/2,true);s.lineTo(b,H-1);s.quadraticCurveTo(b,H,b-1,H);s.lineTo(a+1,H);s.quadraticCurveTo(a,H,a,H-1);
 s.lineTo(a,13);s.absarc(a,11,2,PI/2,-PI/2,true);s.lineTo(a,1.2);return s}
function heatsink(o){const g=new T.Group(),s=new T.Shape(),a=-L/2+2.5,b=L/2-2.5,y0=7.5,top=H+4,z=TH+2.1;
 s.moveTo(a,y0);s.lineTo(b,y0);s.lineTo(b,top-6);s.lineTo(b-6,top);
 for(let i=0;i<6;i++){const x=b-14-i*18;s.lineTo(x+4,top);s.lineTo(x,top-3.2);s.lineTo(x-6,top-3.2);s.lineTo(x-10,top)}
 s.lineTo(a+6,top);s.lineTo(a,top-6);s.lineTo(a,y0);
 const geo=new T.ExtrudeGeometry(s,{depth:1.1,bevelEnabled:true,bevelSize:.35,bevelThickness:.35,bevelSegments:3,curveSegments:6});
 const m=std({color:o.hs,metalness:.9,roughness:.32});
 const f=new T.Mesh(geo,m);f.position.z=z;const bk=f.clone();bk.position.z=-1.6-1.1-.35;f.castShadow=bk.castShadow=true;g.add(f,bk);
 const sm=std({color:0xff4f00,emissive:0xff4f00,emissiveIntensity:.6,roughness:.4});
 box(g,L-30,.7,.25,sm,0,top-5.2,z+1.1+.45);box(g,L-30,.7,.25,sm,0,top-5.2,-1.6-1.1-.35-.55);
 const lg=plane(34,6,cv(680,120,(c)=>{c.fillStyle='rgba(255,255,255,.85)';c.font='800 92px system-ui,sans-serif';c.fillText(o.hsText,6,95)}),1);lg.position.set(-L/2+28,17,z+1.1+.36);g.add(lg);
 g.visible=false;return g}
function ram(o){const outer=new T.Group(),g=new T.Group();outer.add(g);g.position.set(0,-H/2,-TH/2);
 const tx=pcbTex(o);tx.repeat.set(1/L,1/H);tx.offset.set(.5,0);
 const pcb=new T.Mesh(new T.ExtrudeGeometry(pcbShape(o.key,o.yb),{depth:TH,bevelEnabled:false,curveSegments:10}),[std({map:tx,roughness:.6,metalness:0}),std({color:o.edge,roughness:.7})]);
 pcb.castShadow=pcb.receiveShadow=true;g.add(pcb);
 const im=new T.InstancedMesh(new T.BoxGeometry(.6,1,.035),gold,300),m4=new T.Matrix4(),q=new T.Quaternion(),s3=new T.Vector3(),p=new T.Vector3();let n=0;
 for(let i=0;i<144;i++){const b=-L/2+5.8+i*.85,x=b+(b>o.key-1?1.2:0);if(x>L/2-4)break;const by=o.yb(x)+.35,hh=4.2-by;
  s3.set(1,hh,1);m4.compose(p.set(x,by+hh/2,TH+.018),q,s3);im.setMatrixAt(n++,m4);m4.compose(p.set(x,by+hh/2,-.018),q,s3);im.setMatrixAt(n++,m4)}
 im.count=n;g.add(im);
 const t=chipTex(o.mark,o.part);o.chips.forEach(x=>chip(g,x,18,10,11.5,.85,t));
 o.extra(g);
 const sl=plane(26,3.2,silk(o.silk),1);sl.position.set(L/2-22,29.3,TH+.005);g.add(sl);
 const st=plane(62,20.15,sticker(o.name,o.cap,o.cap2));st.position.set(0,18,-.01);st.rotation.y=PI;g.add(st);
 const hs=heatsink(o);g.add(hs);outer.userData={acc:hs,size:[L,H]};return outer}
const curve=x=>{const a=Math.abs(x);return a<=34?-.6:a<=56?-.6*(56-a)/22:0};
const d4=ram({name:'DDR4-3200 16GB',cap:'PC4-25600 CL22  1.2 V',cap2:'1Rx8  UDIMM  288-pin',mark:'D4 8Gb',part:'x8 3200AA',silk:'DDR4 UDIMM',
 mask:'#0a4a2c',trace:'rgba(90,190,125,.45)',via:'#c9b37a',edge:0x1c3b2a,key:-4.9,yb:curve,hs:0x2a2d33,hsText:'DDR4',
 chips:[-55.5,-42.5,-29.5,-16.5,16.5,29.5,42.5,55.5],
 extra:g=>{box(g,3,2.2,.7,chipSide,0,8.6,TH+.35);
  const L1=[];[-49,-36,-23,-10,10,23,36,49].forEach(x=>{L1.push([x,9.2,0],[x,27.6,0],[x+2,27.6,0])});[-3,3].forEach(x=>L1.push([x,12,1],[x,22,1],[x,25,1]));passives(g,L1);
  [-60,-47,-34,-21,21,34,47,60].forEach(x=>box(g,2.4,1.1,.45,resBody,x,10.2,TH+.22))}});
const d5=ram({name:'DDR5-6000 32GB',cap:'PC5-48000 CL30  1.1 V',cap2:'2Rx8  UDIMM  288-pin',mark:'D5 16Gb',part:'x8 6000',silk:'DDR5 UDIMM',
 mask:'#101c2b',trace:'rgba(80,130,190,.5)',via:'#c9b37a',edge:0x0c141d,key:-1.4,yb:()=>0,hs:0xc9ccd2,hsText:'DDR5',
 chips:[-58,-46,-34,-22,22,34,46,58],
 extra:g=>{chip(g,0,20.5,6,6,.7,null);
  const ind=std({color:0x3b3d40,roughness:.75,metalness:.2});
  [[-11,22.5],[11,22.5],[-11,15],[11,15]].forEach(([x,y])=>box(g,4.2,4.2,1.9,ind,x,y,TH+.95));
  chip(g,-6,10.5,3.2,3.2,.6,null);chip(g,6,10.5,2,2,.5,null);
  const L1=[];for(let i=0;i<7;i++)L1.push([-6+i*2,26.8,0],[-6+i*2,14.2,0]);[-52,-40,-28,28,40,52].forEach(x=>L1.push([x,9.4,0],[x,27.4,0]));passives(g,L1);
  [-16.5,16.5].forEach(x=>box(g,1.6,3.2,1.4,std({color:0x111111,roughness:.4}),x,24,TH+.7))}});

/* ---------- 120 mm case fan ---------- */
function caseFan(){const outer=new T.Group(),g=new T.Group();outer.add(g);g.position.z=-12.5;const S=120,D=25,R=56.5;
 const fm=std({color:0x16171a,roughness:.55,metalness:.1}),bm=std({color:0x1d1f23,roughness:.45,metalness:.1});
 const fs=rrect(S,S,7),ch=new T.Path();ch.absarc(0,0,R+1.5,0,2*PI,true);fs.holes.push(ch);
 [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([a,b])=>{const h=new T.Path();h.absarc(a*52.5,b*52.5,2.2,0,2*PI,true);fs.holes.push(h)});
 const fr=new T.Mesh(new T.ExtrudeGeometry(fs,{depth:D,bevelEnabled:true,bevelSize:.6,bevelThickness:.6,bevelSegments:3,curveSegments:72}),fm);fr.castShadow=fr.receiveShadow=true;g.add(fr);
 const rg=std({color:0xff4f00,emissive:0xff4f00,emissiveIntensity:.7,roughness:.4});
 const rs=new T.Shape();rs.absarc(0,0,R+3.2,0,2*PI,false);const rh=new T.Path();rh.absarc(0,0,R+2.2,0,2*PI,true);rs.holes.push(rh);
 const ring=new T.Mesh(new T.ExtrudeGeometry(rs,{depth:.4,bevelEnabled:false,curveSegments:96}),rg);ring.position.z=D+.55;g.add(ring);
 const bs=new T.Shape(),r0=19;bs.moveTo(r0,-8);bs.quadraticCurveTo(38,-20,R,-15);bs.quadraticCurveTo(R+.8,0,R-1,12);bs.quadraticCurveTo(38,9,r0,7);bs.lineTo(r0,-8);
 const bg=new T.ExtrudeGeometry(bs,{depth:1.2,bevelEnabled:true,bevelSize:.3,bevelThickness:.3,bevelSegments:2,curveSegments:14});
 const rot=new T.Group();rot.position.z=D/2+1;rot.rotation.z=.3;g.add(rot);
 for(let i=0;i<7;i++){const pv=new T.Group();pv.rotation.z=i*2*PI/7;const b=new T.Mesh(bg,bm);b.rotation.x=.5;b.castShadow=true;pv.add(b);rot.add(pv)}
 cyl(rot,r0,16,bm,0,0,-9,64);
 const cap=new T.Mesh(new T.CircleGeometry(r0-.6,64),std({map:cv(512,512,(c)=>{c.fillStyle='#15161a';c.fillRect(0,0,512,512);c.strokeStyle='#ff4f00';c.lineWidth=18;c.beginPath();c.arc(256,256,200,0,7);c.stroke();c.fillStyle='#2a2c31';c.beginPath();c.arc(256,256,120,0,7);c.fill();c.fillStyle='rgba(255,255,255,.7)';c.font='600 44px system-ui,sans-serif';c.textAlign='center';c.fillText('120 mm',256,272)}),roughness:.5}));cap.position.z=7.05;rot.add(cap);
 cyl(g,20,4,fm,0,0,.4,64);
 [PI/4,3*PI/4,5*PI/4,7*PI/4].forEach(a=>{const sb=box(g,R-18,3.2,3,fm,0,0,2);sb.geometry.translate((R-18)/2+19,0,0);sb.rotation.z=a+.12});
 const cb=new T.CatmullRomCurve3([new T.Vector3(40,-40,2),new T.Vector3(52,-52,2.5),new T.Vector3(66,-58,4),new T.Vector3(76,-50,8),new T.Vector3(78,-34,10)]);
 [-.7,0,.7].forEach((o,i)=>{const tb=new T.Mesh(new T.TubeGeometry(cb,60,.55,8),std({color:[0x111111,0xd8222a,0xe6c21a][i],roughness:.5}));tb.position.set(o*.7,o*.7,0);tb.castShadow=true;g.add(tb)});
 box(g,7.6,5,3.2,std({color:0x111214,roughness:.55}),78,-31,10);
 outer.userData={acc:new T.Group(),size:[130,130]};return outer}

/* ---------- M.2 2280 NVMe SSD ---------- */
function ssd(){const outer=new T.Group(),g=new T.Group();outer.add(g);const W=80,D=22,t=.8,ky=-4.4,P=20;g.position.z=-t/2;
 const s=new T.Shape();s.moveTo(-39.5,-11);s.lineTo(40,-11);s.lineTo(40,-1.75);s.absarc(40,0,1.75,-PI/2,PI/2,true);s.lineTo(40,11);s.lineTo(-39.5,11);s.lineTo(-40,10.5);
 s.lineTo(-40,ky+.6);s.lineTo(-37.4,ky+.6);s.absarc(-37.4,ky,.6,PI/2,-PI/2,true);s.lineTo(-40,ky-.6);s.lineTo(-40,-10.5);s.lineTo(-39.5,-11);
 const tx=cv(W*P,D*P,(c,w,h)=>{const X=x=>(x+40)*P,Y=y=>(11-y)*P;c.fillStyle='#0b0c0e';c.fillRect(0,0,w,h);
  for(let i=0;i<4000;i++){c.fillStyle=`rgba(255,255,255,${Math.random()*.03})`;c.fillRect(Math.random()*w,Math.random()*h,2,2)}
  c.strokeStyle='rgba(120,130,140,.35)';c.lineCap='round';c.lineWidth=.18*P;
  const via=(x,y)=>{c.fillStyle='#8f8566';c.beginPath();c.arc(X(x),Y(y),.28*P,0,7);c.fill();c.fillStyle='#0b0c0e';c.beginPath();c.arc(X(x),Y(y),.12*P,0,7);c.fill()};
  for(let y=-10.25,i=0;y<=10.3;y+=.5,i++){if(Math.abs(y-ky)<1)continue;const vx=-35.2+(i%2)*.9;c.beginPath();c.moveTo(X(-38),Y(y));c.lineTo(X(vx),Y(y));c.stroke();via(vx,y)}
  for(const [a,b] of [[-19.6,-16.6],[-9.9,-6.8]])for(let j=0;j<8;j++){const y=-7+j*2;c.beginPath();c.moveTo(X(a),Y(y));c.lineTo(X(b),Y(y));c.stroke()}
  for(let j=0;j<6;j++){const y=-9.6+j*.45;c.beginPath();c.moveTo(X(8.5),Y(y));c.lineTo(X(12.5),Y(y));c.stroke()}
  c.strokeStyle='rgba(235,240,235,.7)';c.lineWidth=2;[[-26.5,0,13.6,13.6],[-13.5,0,7.6,11.6],[1.5,0,13.6,18.6],[19.5,0,13.6,18.6]].forEach(([x,y,w2,h2])=>c.strokeRect(X(x-w2/2),Y(y+h2/2),w2*P,h2*P));
  c.fillStyle='rgba(235,240,235,.75)';c.font=`600 ${1.3*P}px system-ui,sans-serif`;c.fillText('M.2 2280  NVMe  PCIe 4.0 x4',X(-33),Y(-9.4))});
 tx.repeat.set(1/W,1/D);tx.offset.set(.5,.5);
 const pcb=new T.Mesh(new T.ExtrudeGeometry(s,{depth:t,bevelEnabled:false,curveSegments:16}),[std({map:tx,roughness:.55}),std({color:0x1a1b1d,roughness:.7})]);pcb.castShadow=pcb.receiveShadow=true;g.add(pcb);
 const im=new T.InstancedMesh(new T.BoxGeometry(2.4,.34,.03),gold,90),m4=new T.Matrix4();let n=0;
 for(let y=-10.25,i=0;y<=10.3;y+=.5,i++){if(Math.abs(y-ky)<1)continue;m4.makeTranslation(-38.6,y,i%2?t+.016:-.016);im.setMatrixAt(n++,m4)}im.count=n;g.add(im);
 const z0=t+.12;
 chip(g,-26.5,0,13,13,.9,null,z0);
 const lid=new T.Mesh(new T.ExtrudeGeometry(rrect(9.5,9.5,.8),{depth:.25,bevelEnabled:true,bevelSize:.12,bevelThickness:.1,bevelSegments:2}),nickel);lid.position.set(-26.5,0,z0+1.15);lid.castShadow=true;g.add(lid);
 const lm=plane(8,8,cv(400,400,(c)=>{c.fillStyle='rgba(40,42,46,.7)';c.font='700 64px system-ui,sans-serif';c.fillText('NVMe',40,120);c.font='500 40px system-ui,sans-serif';c.fillText('CTRL  E26',40,190);c.fillText('PS5026-2645',40,250)}),1);lm.position.set(-26.5,0,z0+1.56);g.add(lm);
 chip(g,-13.5,0,7.2,11,.8,chipTex('DRAM','LPDDR4 1GB'),z0);
 const nt=chipTex('NAND','TLC 512GB','3D 232L');chip(g,1.5,0,13,18,1,nt,z0);chip(g,19.5,0,13,18,1,nt,z0);
 chip(g,31.5,-6,4,4,.6,null,z0);box(g,3.6,3.6,1.6,std({color:0x3b3d40,roughness:.75}),31.5,1.5,t+.8);
 const pl=[];for(let i=0;i<6;i++)pl.push([-34.5,-8+i*3.2,1],[-7.8,-8+i*3.2,1]);for(let i=0;i<4;i++)pl.push([28.5+i*1.4,6.5,0],[28.5+i*1.4,-9.5,0]);passives(g,pl,t);
 const st=plane(46,18,sticker('NVMe SSD 1TB','PCIe 4.0 x4  M.2 2280','Read 7000 MB/s'));st.position.set(8,0,-.01);st.rotation.y=PI;g.add(st);
 // heatsink accessory
 const hs=new T.Group(),am=std({color:0x1f2227,metalness:.85,roughness:.35}),zb=t+2.4;
 const pad=box(hs,66,20,.9,std({color:0x8a8f96,roughness:.9}),4,0,zb-.45);
 const base=new T.Mesh(new T.ExtrudeGeometry(rrect(70,21.4,1.5),{depth:1.6,bevelEnabled:true,bevelSize:.3,bevelThickness:.3,bevelSegments:2}),am);base.position.set(4,0,zb);base.castShadow=true;hs.add(base);
 for(let i=0;i<9;i++){const f=new T.Mesh(new T.ExtrudeGeometry(rrect(66,1.1,.5),{depth:4.2,bevelEnabled:true,bevelSize:.15,bevelThickness:.15,bevelSegments:2}),am);f.position.set(4,-9.2+i*2.3,zb+1.8);f.castShadow=true;hs.add(f)}
 box(hs,66,.7,.3,std({color:0xff4f00,emissive:0xff4f00,emissiveIntensity:.6}),4,10.3,zb+6.2);
 hs.visible=false;g.add(hs);void pad;
 outer.userData={acc:hs,size:[W,D]};return outer}

/* ---------- 3.5" HDD ---------- */
function hdd(){const outer=new T.Group(),g=new T.Group();outer.add(g);const W=147,D=101.6,Z=26.1;g.position.z=-Z/2;
 const alu=std({map:brushed('#a9aeb5'),metalness:.8,roughness:.42});
 const fl=new T.Mesh(new T.ExtrudeGeometry(rrect(W,D,3),{depth:3,bevelEnabled:false}),alu);fl.receiveShadow=fl.castShadow=true;g.add(fl);
 const ws=rrect(W,D,3);ws.holes.push(rrect(W-6,D-6,2));
 const wall=new T.Mesh(new T.ExtrudeGeometry(ws,{depth:Z-1.2,bevelEnabled:false}),alu);wall.castShadow=wall.receiveShadow=true;g.add(wall);
 const dark=std({color:0x222428,metalness:.6,roughness:.4});
 for(let i=0;i<10;i++){const x=i<5?-W/2+1.5+((W-3)/4)*i:-W/2+1.5+((W-3)/4)*(i-5),y=i<5?D/2-1.5:-D/2+1.5;if(i%5===2)continue;cyl(g,1,.4,dark,x,y,Z-1.2)}
 // platters + spindle
 const C=new T.Vector2(-22,0),pr=47.5;
 const ptx=cv(1024,1024,(c,w,h)=>{const m=w/2;let gr;if(c.createConicGradient){gr=c.createConicGradient(0,m,m);['#8e949c','#f4f6f8','#9aa0a8','#e3e6ea','#8e949c','#f4f6f8','#9aa0a8','#e3e6ea','#8e949c'].forEach((s,i)=>gr.addColorStop(i/8,s))}else gr='#c8ccd1';
  c.fillStyle=gr;c.beginPath();c.arc(m,m,m,0,7);c.fill();c.strokeStyle='rgba(0,0,0,.06)';for(let rr=150;rr<m;rr+=5){c.lineWidth=1+(rr%3);c.beginPath();c.arc(m,m,rr,0,7);c.stroke()}});
 const pmat=std({map:ptx,metalness:.95,roughness:.12}),pside=std({color:0xb8bcc2,metalness:1,roughness:.2});
 const spin=new T.Group();spin.position.set(C.x,C.y,0);g.add(spin);
 [7.5,13].forEach(z=>{const p=new T.Mesh(new T.CylinderGeometry(pr,pr,1.27,128),[pside,pmat,pmat]);p.rotation.x=PI/2;p.position.z=z+.635;p.castShadow=p.receiveShadow=true;spin.add(p)});
 cyl(spin,12.5,14.5,std({color:0xc4c8ce,metalness:1,roughness:.25}),0,0,3);
 const clamp=cyl(spin,15,.8,std({color:0xdadde1,metalness:1,roughness:.2}),0,0,17.5);void clamp;
 for(let i=0;i<6;i++){const a=i*PI/3;cyl(spin,1.3,.6,dark,Math.cos(a)*10.5,Math.sin(a)*10.5,18.3,16)}
 cyl(spin,3,.6,dark,0,0,18.3,24);
 // actuator
 const Pv=new T.Vector2(46,-34),AL=60.5;
 const dC=Math.atan2(C.y-Pv.y,C.x-Pv.x),dist=a=>Math.hypot(Pv.x+AL*Math.cos(a)-C.x,Pv.y+AL*Math.sin(a)-C.y);
 let a1=dC,a2=dC;for(let k=0;k<500;k++){const a=dC+k*.003,d=dist(a);if(d<20)a1=a;if(d<44)a2=a}
 const arm=new T.Group();arm.position.set(Pv.x,Pv.y,0);g.add(arm);
 const steel=std({color:0xd7dbe0,metalness:1,roughness:.22});
 const as=new T.Shape();as.moveTo(-5,-6);as.lineTo(10,-5.5);as.lineTo(46,-2);as.lineTo(46,2);as.lineTo(10,5.5);as.lineTo(-5,6);as.absarc(-5,0,6,PI/2,3*PI/2,false);
 const hp=new T.Path();hp.moveTo(15,-2.6);hp.lineTo(34,-1.2);hp.lineTo(34,1.2);hp.lineTo(15,2.6);hp.lineTo(15,-2.6);as.holes.push(hp);
 [14.3,8.8].forEach(z=>{const m=new T.Mesh(new T.ExtrudeGeometry(as,{depth:.9,bevelEnabled:true,bevelSize:.2,bevelThickness:.2,bevelSegments:2}),steel);m.position.z=z;m.castShadow=true;arm.add(m);
  const ss=new T.Shape();ss.moveTo(44,-1.5);ss.lineTo(AL-.5,-.5);ss.lineTo(AL-.5,.5);ss.lineTo(44,1.5);ss.lineTo(44,-1.5);
  const su=new T.Mesh(new T.ExtrudeGeometry(ss,{depth:.15,bevelEnabled:false}),std({color:0xeef0f3,metalness:1,roughness:.15}));su.position.z=z-.05;arm.add(su);
  box(arm,1.4,1.1,.4,std({color:0x2a2b2e,roughness:.4}),AL,0,z-.25)});
 const cs=new T.Shape();cs.absarc(0,0,22,PI-.55,PI+.55,false);cs.absarc(0,0,8,PI+.55,PI-.55,true);
 const coil=new T.Mesh(new T.ExtrudeGeometry(cs,{depth:2,bevelEnabled:true,bevelSize:.2,bevelThickness:.2,bevelSegments:2,curveSegments:16}),std({color:0xb87333,metalness:.9,roughness:.35}));coil.position.z=12.6;coil.castShadow=true;arm.add(coil);
 cyl(arm,5.5,15,steel,0,0,3);cyl(arm,3.6,1,dark,0,0,18);
 const ribbon=new T.Mesh(new T.PlaneGeometry(24,4),std({color:0xc98a2b,roughness:.5,side:T.DoubleSide,metalness:.3}));ribbon.position.set(Pv.x+6,Pv.y-12,12);ribbon.rotation.x=PI/2;g.add(ribbon);
 const vcm=new T.Mesh(new T.ExtrudeGeometry(rrect(30,24,7),{depth:2.4,bevelEnabled:true,bevelSize:.3,bevelThickness:.3,bevelSegments:2}),nickel);
 const vd=(a1+a2)/2+PI;vcm.position.set(Pv.x+Math.cos(vd)*15,Pv.y+Math.sin(vd)*15,15.6);vcm.rotation.z=vd;vcm.castShadow=true;g.add(vcm);
 cyl(g,1.3,.5,dark,vcm.position.x,vcm.position.y,18.3,16);
 const ramp=box(g,6,4,6,std({color:0x1c1d20,roughness:.6}),0,0,8.5+3);const ra=a2+.07;ramp.position.set(Pv.x+(AL-2)*Math.cos(ra),Pv.y+(AL-2)*Math.sin(ra),11.5);ramp.rotation.z=ra;
 box(g,14,3,10,std({color:0xf2f2ee,roughness:.9}),-W/2+12,D/2-10,3+5).rotation.z=.6;
 // corner bosses (casting) + side detail
 const cast=std({map:brushed('#8d9299'),metalness:.75,roughness:.5});
 const cx0=W/2-4.2,cy0=D/2-4.2;
 [[-cx0,-cy0],[cx0,-cy0],[-cx0,cy0],[cx0,cy0],[8,-D/2+4],[8,D/2-4]].forEach(([x,y])=>cyl(g,4.4,Z-1.2,cast,x,y,0,28));
 [1,-1].forEach(sd=>{box(g,W-26,.5,7,std({color:0x6e737a,metalness:.7,roughness:.55}),-2,sd*(D/2+.05),12.5)});
 // ---- bottom PCB (green, chips, traces) ----
 const PW=112,PD=96,px=W/2-PW/2-3,MR=17;
 const ps=rrect(PW,PD,3,px,0),mh=new T.Path();mh.absarc(C.x,C.y,MR,0,2*PI,true);ps.holes.push(mh);
 const PX0=px+PW/2,X=x=>(PX0-x)*10,Y=y=>(PD/2-y)*10;
 const chipsB=[[44,-16,15,15,'NV88i','SoC'],[44,19,11,9,'D3 2G','DRAM'],[4,-31,9,9,'SMX9','MOTOR'],[14,24,6,5,'25Q','FLASH'],[-14,-37,5,5,'REG','5V'],[-2,35,5,5,'REG','12V']];
 const ptex=cv(PW*10,PD*10,(c,w,h)=>{c.fillStyle='#0e5a32';c.fillRect(0,0,w,h);
  for(let i=0;i<14000;i++){c.fillStyle=`rgba(255,255,255,${Math.random()*.03})`;c.fillRect(Math.random()*w,Math.random()*h,2,2)}
  c.lineCap='round';c.lineJoin='round';
  const tr=(pts,wd)=>{c.lineWidth=wd;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(X(x),Y(y)):c.moveTo(X(x),Y(y)));c.stroke()};
  c.strokeStyle='rgba(120,210,140,.28)';
  for(let i=0;i<10;i++){tr([[36,-8+i*.9-4],[26,-8+i*.9-4],[20,-2+i*.9],[20,12+i*.9]],3)}
  for(let i=0;i<8;i++){tr([[44,10-i*.8],[44-7-i,4-i*.8],[44-7-i,-8]],3)}
  for(let i=0;i<6;i++){tr([[36,-20-i*1.1],[14,-20-i*1.1],[8,-26-i*.2]],3)}
  for(let i=0;i<7;i++){tr([[52+i*.9,-24],[52+i*.9,-40],[66,-44+i*.9]],3)}
  for(let i=0;i<5;i++){tr([[30,30-i],[60,30-i],[66,24-i]],3)}
  c.strokeStyle='rgba(120,210,140,.18)';for(let i=0;i<22;i++){const y=-44+i*4;tr([[-38,y],[-30,y+2],[-10,y+2]],4)}
  c.fillStyle='#c9b37a';for(let i=0;i<120;i++){const x=-38+Math.random()*104,y=-45+Math.random()*90;if(Math.hypot(x-C.x,y-C.y)<MR+3)continue;c.beginPath();c.arc(X(x),Y(y),4,0,7);c.fill()}
  c.strokeStyle='rgba(240,245,240,.8)';c.lineWidth=3;chipsB.forEach(([x,y,ww,hh])=>c.strokeRect(X(x+ww/2+.8),Y(y+hh/2+.8),(ww+1.6)*10,(hh+1.6)*10));
  c.fillStyle='rgba(240,245,240,.85)';c.font='600 30px system-ui,sans-serif';c.fillText('NOVA  PCB 100-726  REV A',X(66),Y(-41));c.fillText('U1',X(37),Y(-7));c.fillText('U2',X(39),Y(25.5));c.fillText('U3',X(-1),Y(-25));
  c.font='500 24px monospace';c.fillText('2645-A91  ROHS',X(66),Y(44));
  c.strokeStyle='#d8b45a';c.lineWidth=14;[[-36,40],[-36,-40],[64,40],[64,-40]].forEach(([x,y])=>{c.beginPath();c.arc(X(x),Y(y),26,0,7);c.stroke()});
  c.fillStyle='#d4d4cf';c.fillRect(X(-2),Y(14),180,110);c.fillStyle='#111';for(let i=0;i<30;i++)c.fillRect(X(-2)+12+i*5,Y(14)+14,(i*7)%3?2:3,58);c.font='500 16px monospace';c.fillText('PCBA 2645A',X(-2)+12,Y(14)+96)});
 ptex.repeat.set(-1/PW,1/PD);ptex.offset.set(PX0/PW,.5);
 const pcb=new T.Mesh(new T.ExtrudeGeometry(ps,{depth:1.6,bevelEnabled:false,curveSegments:40}),[std({map:ptex,roughness:.55}),std({color:0x0a3f22,roughness:.7})]);pcb.position.z=-1.6;pcb.castShadow=pcb.receiveShadow=true;g.add(pcb);
 chipsB.forEach(([x,y,ww,hh,a,b])=>{const c=chip(g,x,y,ww,hh,.9,chipTex(a,b,'NOVA'),0);c.rotation.y=PI;c.position.set(x,y,-1.6)});
 const pg=new T.Group();pg.scale.z=-1;pg.position.z=-1.6;g.add(pg);
 const pl=[];for(let i=0;i<70;i++){const x=-34+Math.random()*98,y=-44+Math.random()*88;if(Math.hypot(x-C.x,y-C.y)<MR+3)continue;if(chipsB.some(([cx,cy,ww,hh])=>Math.abs(x-cx)<ww/2+2&&Math.abs(y-cy)<hh/2+2))continue;pl.push([x,y,i%2])}passives(pg,pl,0);
 // spindle motor seen through the PCB hole
 const mot=std({map:brushed('#b3b8be'),metalness:.9,roughness:.3});
 cyl(g,MR-1.2,1.4,mot,C.x,C.y,-1.4,64);cyl(g,9,.3,std({color:0x1b1c1f,roughness:.6}),C.x,C.y,-1.7,48);cyl(g,2.4,.4,nickel,C.x,C.y,-2,20);
 // connectors on the back edge: SATA data, SATA power, jumper
 const blk=std({color:0x161719,roughness:.5});
 box(g,6,44,4,blk,W/2-6,-14,-2.6);sata(g,W/2+1,-30,-2.6,10.5,7,1);sata(g,W/2+1,-9,-2.6,22,15,1);
 for(let i=0;i<4;i++)for(let j=0;j<2;j++)box(g,7,.64,.64,gold,W/2-2,10+i*2.54,-1.6-j*2.54);box(g,4,11,5.2,blk,W/2-6,13.8,-2.8);
 // ---- top cover ----
 const cov=new T.Group(),zc=Z-1.2;
 const cm=std({map:brushed('#d3d7dc'),metalness:.82,roughness:.3});
 const a=W/2-.6,b=D/2-.6,rc=7.2,DR=17,AR=10;
 const cvs=new T.Shape();cvs.moveTo(-a+rc,-b);cvs.lineTo(1.5,-b);cvs.absarc(8,-b,6.5,PI,0,true);cvs.lineTo(a-rc,-b);cvs.absarc(a,-b,rc,PI,PI/2,true);cvs.lineTo(a,b-rc);cvs.absarc(a,b,rc,3*PI/2,PI,true);
 cvs.lineTo(14.5,b);cvs.absarc(8,b,6.5,0,-PI,true);cvs.lineTo(-a+rc,b);cvs.absarc(-a,b,rc,0,-PI/2,true);cvs.lineTo(-a,-b+rc);cvs.absarc(-a,-b,rc,PI/2,0,true);
 [[C.x,C.y,DR],[Pv.x,Pv.y,AR]].forEach(([x,y,rr])=>{const p=new T.Path();p.absarc(x,y,rr,0,2*PI,true);cvs.holes.push(p)});
 const lid=new T.Mesh(new T.ExtrudeGeometry(cvs,{depth:.6,bevelEnabled:true,bevelSize:.5,bevelThickness:.35,bevelSegments:3,curveSegments:48}),cm);lid.position.z=zc+.35;lid.castShadow=lid.receiveShadow=true;cov.add(lid);
 const top=zc+.35+.6+.35;
 // pressed dishes (motor hub + actuator pivot)
 const dish=(x,y,R,dep)=>{const pts=[[0,-dep],[R-3.2,-dep],[R-1.6,-dep*.75],[R-.6,-dep*.25],[R+.4,0]].map(([u,v])=>new T.Vector2(u,v));
  const m=new T.Mesh(new T.LatheGeometry(pts,72),std({map:brushed('#c9cdd2'),metalness:.88,roughness:.26,side:T.DoubleSide}));m.rotation.x=PI/2;m.position.set(x,y,top);m.castShadow=m.receiveShadow=true;cov.add(m)};
 dish(C.x,C.y,DR,1.4);dish(Pv.x,Pv.y,AR,1);
 const scr=(x,y,z,rr=1.9)=>{cyl(cov,rr,.5,nickel,x,y,z,28);const s=cv(64,64,(c)=>{c.fillStyle='#111';c.translate(32,32);for(let i=0;i<6;i++){c.rotate(PI/3);c.beginPath();c.ellipse(0,-10,5,12,0,0,7);c.fill()}c.beginPath();c.arc(0,0,9,0,7);c.fill()});
  const tp=new T.Mesh(new T.CircleGeometry(rr*.62,24),new T.MeshBasicMaterial({map:s,transparent:true}));tp.position.set(x,y,z+.51);cov.add(tp)};
 scr(C.x,C.y,top-1.4,2.6);scr(Pv.x,Pv.y,top-1,2.2);
 [[-W/2+5,0],[W/2-5,8]].forEach(([x,y])=>scr(x,y,top));
 [[-cx0,-cy0],[cx0,-cy0],[-cx0,cy0],[cx0,cy0],[8,-D/2+4],[8,D/2-4]].forEach(([x,y])=>scr(x,y,zc,2.1));
 // big white label with cut-outs for the dishes
 const LW=W-14,LH=D-13,lx=0,ly=0,LX=x=>(x-lx+LW/2)*10,LY=y=>(ly+LH/2-y)*10;
 const lt=cv(LW*10,LH*10,(c,w,h)=>{c.fillStyle='#f4f4f1';c.fillRect(0,0,w,h);
  const gr=c.createLinearGradient(0,0,w,h);gr.addColorStop(0,'rgba(255,255,255,.4)');gr.addColorStop(1,'rgba(0,0,0,.05)');c.fillStyle=gr;c.fillRect(0,0,w,h);
  c.fillStyle='#ff4f00';c.fillRect(0,0,w,18);c.fillStyle='#16181c';
  c.font='900 96px system-ui,sans-serif';c.fillText('NOVA',40,120);
  c.font='700 40px system-ui,sans-serif';c.fillText('DeskStore 7K2   4 TB',330,78);c.font='500 28px system-ui,sans-serif';c.fillText('3.5-inch  SATA 6 Gb/s  ·  7200 RPM  ·  256 MB cache',330,118);
  c.font='400 19px system-ui,sans-serif';['Assembled in Thailand. Protected by patents. Handle with care:','electrostatic sensitive device. Do not cover the breather hole.','Warranty void if label is removed or damaged.'].forEach((s,i)=>c.fillText(s,40,170+i*26));
  // jumper diagram
  c.strokeStyle='#16181c';c.lineWidth=2;for(let i=0;i<4;i++){c.strokeRect(40+i*34,270,26,26);c.strokeRect(40+i*34,300,26,26)}c.fillRect(40+34,270,26,56);c.font='500 17px system-ui,sans-serif';c.fillText('1.5 Gb/s limit',40,352);
  // fragile icon
  const fx=LX(C.x)+250,fy=200;c.lineWidth=5;c.beginPath();c.moveTo(fx-30,fy-40);c.lineTo(fx+30,fy-40);c.quadraticCurveTo(fx+30,fy+20,fx,fy+22);c.quadraticCurveTo(fx-30,fy+20,fx-30,fy-40);c.stroke();
  c.beginPath();c.moveTo(fx,fy+22);c.lineTo(fx,fy+70);c.moveTo(fx-22,fy+70);c.lineTo(fx+22,fy+70);c.stroke();c.beginPath();c.moveTo(fx-6,fy-40);c.lineTo(fx+4,fy-18);c.lineTo(fx-6,fy-4);c.stroke();c.font='600 18px system-ui,sans-serif';c.fillText('FRAGILE',fx-38,fy+100);
  // specs + barcodes
  c.font='500 24px monospace';['MDL: ND4000-7K2','S/N: ZX7K2645A91','P/N: 9YN162-645','FW: CC45   DATE: 2026-11'].forEach((s,i)=>c.fillText(s,40,430+i*34));
  const bars=(x,y,n,hh,seed)=>{for(let i=0;i<n;i++){const ww=((i*seed)%5)<2?3:6;if((i*seed+3)%4)c.fillRect(x+i*5.5,y,ww/2,hh)}};bars(40,580,90,64,7);bars(40,680,80,56,11);
  c.font='500 22px system-ui,sans-serif';c.fillText('DC +5V  0.55A',LX(Pv.x)-260,LY(Pv.y)-60);c.fillText('DC +12V 0.45A',LX(Pv.x)-260,LY(Pv.y)-30);
  for(let y=0;y<10;y++)for(let x=0;x<10;x++)if((x*5+y*3+x*y)%3)c.fillRect(LX(Pv.x)-250+x*9,LY(Pv.y)+20+y*9,9,9);
  c.lineWidth=3;c.beginPath();c.arc(LX(Pv.x)-90,LY(Pv.y)+60,32,0,7);c.stroke();c.font='700 20px system-ui,sans-serif';c.fillText('e3',LX(Pv.x)-102,LY(Pv.y)+67);
  // breather hole note
  c.beginPath();c.arc(LX(-50),LY(36),10,0,7);c.fillStyle='#16181c';c.fill();c.font='500 15px system-ui,sans-serif';c.fillText('DO NOT COVER THIS HOLE',LX(-50)+18,LY(36)+6);
  // cut-outs
  c.globalCompositeOperation='destination-out';[[C.x,C.y,DR+1.2],[Pv.x,Pv.y,AR+1.2]].forEach(([x,y,rr])=>{c.beginPath();c.arc(LX(x),LY(y),rr*10,0,7);c.fill()});
  [[-cx0,-cy0],[cx0,-cy0],[-cx0,cy0],[cx0,cy0],[8,-D/2+4],[8,D/2-4],[-W/2+5,0],[W/2-5,8]].forEach(([x,y])=>{c.beginPath();c.arc(LX(x),LY(y),45,0,7);c.fill()});c.globalCompositeOperation='source-over'});
 const lab=new T.Mesh(new T.PlaneGeometry(LW,LH),std({map:lt,roughness:.62,metalness:0,transparent:true,alphaTest:.5}));lab.position.set(lx,ly,top+.03);lab.receiveShadow=true;cov.add(lab);
 g.add(cov);
 // side + bottom mounting holes
 const hole=std({color:0x0a0a0b,roughness:.6});
 [-W/2+28.5,-W/2+70.5,W/2-12].forEach(x=>[1,-1].forEach(sd=>{const m=new T.Mesh(new T.CylinderGeometry(1.8,1.8,.3,20),hole);m.position.set(x,sd*(D/2+.3),6.35);g.add(m)}));
 arm.rotation.z=a1+(a2-a1)*.55;
 outer.userData={acc:cov,inv:true,size:[W,D]};return outer}

/* ---------- PCIe card helpers ---------- */
function cardShape(o){const s=new T.Shape(),n=.8;
 s.moveTo(o.xa,8);s.lineTo(o.x0,8);s.lineTo(o.x0,.6);s.lineTo(o.x0+.6,0);s.lineTo(o.key-n,0);s.lineTo(o.key-n,3.2);s.absarc(o.key,3.2,n,PI,0,true);s.lineTo(o.key+n,0);
 s.lineTo(o.x0+o.tl-.6,0);s.lineTo(o.x0+o.tl,.6);s.lineTo(o.x0+o.tl,8);s.lineTo(o.xb-2,8);s.lineTo(o.xb,10);s.lineTo(o.xb,o.h-2);s.lineTo(o.xb-2,o.h);s.lineTo(o.xa,o.h);s.lineTo(o.xa,8);return s}
function cardTex(o){const P=8,w=(o.xb-o.xa)*P,h=o.h*P;const t=cv(w,h,(c)=>{const X=x=>(x-o.xa)*P,Y=y=>(o.h-y)*P;c.fillStyle=o.mask;c.fillRect(0,0,w,h);
 for(let i=0;i<w*h/200;i++){c.fillStyle=`rgba(255,255,255,${Math.random()*.03})`;c.fillRect(Math.random()*w,Math.random()*h,2,2)}
 c.strokeStyle=o.trace;c.lineWidth=.35*P;c.lineCap='round';
 for(let x=o.x0+1.2,i=0;x<o.x0+o.tl-1;x+=1,i++){if(Math.abs(x-o.key)<1.3)continue;const vy=9.5+(i%2)*1.3;c.beginPath();c.moveTo(X(x),Y(7.5));c.lineTo(X(x),Y(vy));c.stroke();c.fillStyle=o.via;c.beginPath();c.arc(X(x),Y(vy),.35*P,0,7);c.fill()}
 c.lineWidth=.25*P;for(let j=0;j<8;j++){const y=13+j*.8;c.beginPath();c.moveTo(X(o.x0+2),Y(y));c.lineTo(X(o.x0+o.tl+12+j*.8),Y(y));c.lineTo(X(o.x0+o.tl+12+j*.8),Y(y+10));c.stroke()}
 c.fillStyle='#c9b37a';[[o.xa+4,o.h-4],[o.xb-4,o.h-4],[o.xb-4,14]].forEach(([x,y])=>{c.beginPath();c.arc(X(x),Y(y),2.2*P,0,7);c.fill()});c.fillStyle='#000';[[o.xa+4,o.h-4],[o.xb-4,o.h-4],[o.xb-4,14]].forEach(([x,y])=>{c.beginPath();c.arc(X(x),Y(y),1.2*P,0,7);c.fill()})});
 t.repeat.set(1/(o.xb-o.xa),1/o.h);t.offset.set(-o.xa/(o.xb-o.xa),0);return t}
function cardPcb(g,o){const m=new T.Mesh(new T.ExtrudeGeometry(cardShape(o),{depth:1.6,bevelEnabled:false,curveSegments:8}),[std({map:cardTex(o),roughness:.55}),std({color:o.edge,roughness:.7})]);m.castShadow=m.receiveShadow=true;g.add(m);
 const n=Math.floor(o.tl-1.5),im=new T.InstancedMesh(new T.BoxGeometry(.7,6.2,.035),gold,n*2),m4=new T.Matrix4();let c=0;
 for(let i=0;i<n;i++){const x=o.x0+1.2+i;if(Math.abs(x-o.key)<1.3)continue;m4.makeTranslation(x,4.1,1.618);im.setMatrixAt(c++,m4);m4.makeTranslation(x,4.1,-.018);im.setMatrixAt(c++,m4)}im.count=c;g.add(im)}
const bracketTex=cv(256,1024,(c,w,h)=>{c.fillStyle='#b9bdc3';c.fillRect(0,0,w,h);for(let i=0;i<1500;i++){c.fillStyle=`rgba(${Math.random()<.5?'255,255,255':'0,0,0'},${Math.random()*.08})`;c.fillRect(Math.random()*w,Math.random()*h,1,30+Math.random()*90)}});
function bracket(g,x,y0,y1,z0,z1,vents,cuts){const m=std({map:brushed('#b9bdc3'),metalness:.9,roughness:.35});
 const s=new T.Shape();s.moveTo(z0,y0);s.lineTo(z1,y0);s.lineTo(z1,y1);s.lineTo(z0,y1);s.lineTo(z0,y0);(cuts||[]).forEach(c=>s.holes.push(c));
 edge(g,s,1,m,x-.5,0,0,-1);box(g,11,1,z1-z0,m,x+5,y1-.5,(z0+z1)/2);box(g,1,10,5,m,x,y0-4.5,z0+3);
 if(vents){const vm=std({color:0x050506,roughness:.8});for(let i=0;i<vents.n;i++)for(let j=0;j<vents.c;j++)box(g,.3,vents.h,2.2,vm,x-.62,vents.y+i*(vents.h+1.6),vents.z+j*3.4)}
 return m}
function port(g,x,y,z,w,h,mat){box(g,2.4,w,h,mat||nickel,x-1.4,y,z);box(g,.4,w-1.8,h-1.8,std({color:0x050506,roughness:.9}),x-2.65,y,z)}

/* ---------- Graphics card ---------- */
function gpu(){const outer=new T.Group(),g=new T.Group();outer.add(g);g.position.set(-8,-58,-14);
 const o={xa:-125,xb:120,h:105,x0:-83,tl:89,key:-71.4,mask:'#0b0c0e',trace:'rgba(130,135,145,.3)',via:'#8f8566',edge:0x15161a};cardPcb(g,o);
 const dk=std({color:0x1a1c20,metalness:.55,roughness:.42}),fin=std({color:0x8d939b,metalness:.9,roughness:.35}),cu=std({color:0xc8743a,metalness:1,roughness:.25});
 const fi=new T.InstancedMesh(new T.BoxGeometry(.35,86,25),fin,130),m4=new T.Matrix4();for(let i=0;i<130;i++){m4.makeTranslation(-118+i*1.98,60,11.5);fi.setMatrixAt(i,m4)}fi.geometry.scale(1,1,16/25);fi.castShadow=true;g.add(fi);
 [6,10.3,14.6,18.9].forEach(z=>{const p=new T.Mesh(new T.CylinderGeometry(2.8,2.8,240,20),cu);p.rotation.z=PI/2;p.position.set(5,104.5,z);p.castShadow=true;g.add(p)});
 const ss=new T.Shape();ss.moveTo(-122,14);ss.lineTo(128,14);ss.lineTo(140,26);ss.lineTo(140,98);ss.lineTo(130,108);ss.lineTo(-112,108);ss.lineTo(-122,98);ss.lineTo(-122,14);
 const fx=[-72,12,96];fx.forEach(x=>{const hp=new T.Path();hp.absarc(x,60,41.5,0,2*PI,true);ss.holes.push(hp)});
 const shroud=new T.Mesh(new T.ExtrudeGeometry(ss,{depth:2.6,bevelEnabled:true,bevelSize:.8,bevelThickness:.8,bevelSegments:3,curveSegments:64}),dk);shroud.position.z=31;shroud.castShadow=true;g.add(shroud);
 [[-122,61,1,94],[140,61,1,72]].forEach(([x,y,w,h])=>box(g,w*2,h,28,dk,x+(x<0?1:-1),y,17));
 box(g,250,1.6,28,dk,9,15,17);
 const acc=std({color:0xff4f00,emissive:0xff4f00,emissiveIntensity:.8,roughness:.4});
 box(g,200,.9,.6,acc,0,108.6,33.8);box(g,1,40,.6,acc,140.5,62,33.8);
 const bm=std({color:0x121316,roughness:.5,metalness:.1}),R=39.5;
 const bs=new T.Shape();bs.moveTo(R*.3,-R*.1);bs.quadraticCurveTo(R*.68,-R*.34,R*.98,-R*.2);bs.quadraticCurveTo(R*1.02,R*.04,R*.96,R*.17);bs.quadraticCurveTo(R*.62,R*.13,R*.3,R*.1);bs.lineTo(R*.3,-R*.1);
 const bg=new T.ExtrudeGeometry(bs,{depth:.6,bevelEnabled:true,bevelSize:.2,bevelThickness:.2,bevelSegments:2,curveSegments:10});
 const hubTex=cv(256,256,(c,w,h)=>{c.fillStyle='#16171a';c.beginPath();c.arc(128,128,128,0,7);c.fill();c.strokeStyle='#ff4f00';c.lineWidth=10;c.beginPath();c.arc(128,128,96,0,7);c.stroke();c.fillStyle='#2a2c31';c.beginPath();c.arc(128,128,60,0,7);c.fill()});
 fx.forEach((x,k)=>{const f=new T.Group();f.position.set(x,60,25);f.rotation.z=k*.4;g.add(f);
  for(let i=0;i<11;i++){const pv=new T.Group();pv.rotation.z=i*2*PI/11;const b=new T.Mesh(bg,bm);b.rotation.x=.45;b.castShadow=true;pv.add(b);f.add(pv)}
  cyl(f,R*.3,8,bm,0,0,-4,40);const cap=new T.Mesh(new T.CircleGeometry(R*.29,40),std({map:hubTex,roughness:.5}));cap.position.z=4.05;f.add(cap);
  const rs=new T.Shape();rs.absarc(0,0,R+2.4,0,2*PI,false);const rh=new T.Path();rh.absarc(0,0,R+1,0,2*PI,true);rs.holes.push(rh);
  const ring=new T.Mesh(new T.ExtrudeGeometry(rs,{depth:5,bevelEnabled:false,curveSegments:64}),dk);ring.position.z=-4;f.add(ring);
  [0,2*PI/3,4*PI/3].forEach(a=>{const sp=box(f,R*.72,1.4,1.4,dk,0,0,-3.2);sp.geometry.translate(R*.62,0,0);sp.rotation.z=a+.5})});
 const bp=new T.Mesh(new T.ExtrudeGeometry(rrect(244,96,3,-2,57),{depth:1.2,bevelEnabled:true,bevelSize:.4,bevelThickness:.4,bevelSegments:2}),std({map:cv(1220,480,(c,w,h)=>{c.fillStyle='#202227';c.fillRect(0,0,w,h);c.fillStyle='#0d0e10';for(let i=0;i<14;i++)for(let j=0;j<3;j++)c.fillRect(760+i*30,150+j*70,16,50);c.strokeStyle='#ff4f00';c.lineWidth=4;c.beginPath();c.moveTo(40,440);c.lineTo(700,440);c.stroke()}),metalness:.6,roughness:.45}));
 bp.material.map.repeat.set(1/244,1/96);bp.material.map.offset.set(.5+2/244,-57/96+.5);bp.position.z=-3;bp.castShadow=true;g.add(bp);
 box(g,15,9,12,std({color:0x141414,roughness:.6}),98,109.5,7.6);for(let i=0;i<4;i++)for(let j=0;j<2;j++)box(g,2.6,.4,2.6,std({color:0x000000}),93.5+i*3,114.1,4.6+j*6);
 bracket(g,-126.5,-4,116,-4,38,{n:12,c:3,h:2.2,y:14,z:22},[cutR(12,9,16.3,6.5),cutR(30,9,16.3,6.5),cutR(48,9,16.3,6.5),cutR(66,9,14.7,4.9)]);
 [12,30,48].forEach(y=>dp(g,-127.05,y,9,-1));hdmi(g,-127.05,66,9,-1);
 outer.userData={acc:new T.Group(),size:[270,125]};return outer}

/* ---------- Network card ---------- */
function nic(){const outer=new T.Group(),g=new T.Group();outer.add(g);g.position.set(0,-52,-8);
 const o={xa:-60,xb:60,h:68,x0:-20,tl:25,key:-8.4,mask:'#0d4f87',trace:'rgba(120,180,240,.35)',via:'#c9b37a',edge:0x0a2a48};cardPcb(g,o);
 const z=1.6,met=std({color:0xcfd3d8,metalness:1,roughness:.3});
 chip(g,12,34,12,12,.9,null,z+.12);
 const hs=std({color:0x2a2d33,metalness:.8,roughness:.35});box(g,18,18,2,hs,12,34,z+2.6);for(let i=0;i<7;i++)box(g,18,1,7,hs,12,26.5+i*2.5,z+7);
 box(g,1.5,7,.3,std({color:0xff4f00,emissive:0xff4f00,emissiveIntensity:.5}),21.4,34,z+10.4);
 chip(g,-26,34,15,9,4.5,chipTex('MAG','1000BT','2x'),z+.1);
 chip(g,30,14,5,5,.6,chipTex('SPI','16Mb'),z+.1);
 const cr=new T.Mesh(new T.ExtrudeGeometry(rrect(6,2.6,1.2),{depth:1,bevelEnabled:true,bevelSize:.2,bevelThickness:.2}),met);cr.position.set(30,24,z);g.add(cr);
 const pl=[];for(let i=0;i<8;i++)pl.push([2+i*2.2,47,0],[2+i*2.2,21,0]);for(let i=0;i<5;i++)pl.push([26,40+i*2,1],[40,30+i*2.4,1]);passives(g,pl,z);
 [[44,52,0x2bd86a],[47,52,0xffa020]].forEach(([x,y,c])=>box(g,1.6,.9,.8,std({color:c,emissive:c,emissiveIntensity:.4}),x,y,z+.4));
 const sl=plane(30,3.6,silk('1 GbE  x1  2-PORT',600),1);sl.position.set(30,62,z+.01);g.add(sl);
 bracket(g,-61.5,-4,116,-1,18,null,[cutR(22,z+6.75,15.7,13.2,.5),cutR(46,z+6.75,15.7,13.2,.5)]);
 [22,46].forEach(y=>rj45(g,-62.05,y,z+6.75,-1));
 outer.userData={acc:new T.Group(),size:[128,125]};return outer}

/* ---------- CPU ---------- */
function cpu(){const outer=new T.Group(),g=new T.Group();outer.add(g);const S=37.5,t=1.2,h=S/2;g.position.z=-1.6;
 // substrate: square with the two orientation notches
 const s=new T.Shape(),k=.5;s.moveTo(-h+k,-h);s.lineTo(h-k,-h);s.lineTo(h,-h+k);s.lineTo(h,8.6);s.absarc(h,10,1.4,-PI/2,PI/2,true);s.lineTo(h,h-k);s.lineTo(h-k,h);s.lineTo(-h+k,h);s.lineTo(-h,h-k);s.lineTo(-h,11.4);s.absarc(-h,10,1.4,PI/2,-PI/2,true);s.lineTo(-h,-h+k);s.lineTo(-h+k,-h);
 const X=x=>(x+h)*24,Y=y=>(h-y)*24;
 const tx=cv(S*24,S*24,(c,w,hh)=>{c.fillStyle='#1d5650';c.fillRect(0,0,w,hh);
  for(let i=0;i<9000;i++){c.fillStyle=`rgba(${Math.random()<.5?'255,255,255':'0,0,0'},${Math.random()*.05})`;c.fillRect(Math.random()*w,Math.random()*hh,2,2)}
  const gr=c.createLinearGradient(0,0,w,hh);gr.addColorStop(0,'rgba(120,200,190,.10)');gr.addColorStop(1,'rgba(0,0,0,.12)');c.fillStyle=gr;c.fillRect(0,0,w,hh);
  c.fillStyle='#e0bd62';c.beginPath();c.moveTo(X(-h+.9),Y(-h+.9));c.lineTo(X(-h+3.6),Y(-h+.9));c.lineTo(X(-h+.9),Y(-h+3.6));c.fill();
  c.fillStyle='rgba(210,235,228,.55)';c.font='500 22px monospace';c.save();c.translate(X(h-1.1),Y(-6));c.rotate(-PI/2);c.fillText('2645A091  X8',0,0);c.restore();
  c.save();c.translate(X(-h+1.3),Y(-10));c.rotate(-PI/2);c.fillText('L6 · e4',0,0);c.restore();
  c.fillStyle='#c9a24e';for(let i=0;i<5;i++){c.beginPath();c.arc(X(h-2.4-i*1.6),Y(h-1.3),5,0,7);c.fill()}});
 tx.repeat.set(1/S,1/S);tx.offset.set(.5,.5);
 const sub=new T.Mesh(new T.ExtrudeGeometry(s,{depth:t,bevelEnabled:true,bevelSize:.06,bevelThickness:.06,bevelSegments:1,curveSegments:16}),[std({map:tx,roughness:.48,metalness:.05}),std({color:0x14403b,roughness:.7})]);sub.castShadow=sub.receiveShadow=true;g.add(sub);
 // LGA pads underneath (round gold lands), with the usual key gaps
 const im=new T.InstancedMesh(new T.CylinderGeometry(.31,.31,.05,12).rotateX(PI/2),gold,1600),m4=new T.Matrix4();let n=0;
 const gap=(x,y)=>(Math.abs(x)<7.6&&Math.abs(y)<8.6)||(Math.abs(x)<2.2&&Math.abs(y)>15.5)||(Math.abs(y)<1.8&&Math.abs(x)>15.5)||(Math.abs(x+9)<1.4&&Math.abs(y)>16)||(Math.abs(y-9)<1.4&&Math.abs(x)>16);
 for(let i=0;i<40;i++)for(let j=0;j<40;j++){const x=-17.55+i*.9,y=-17.55+j*.9;if(gap(x,y))continue;m4.makeTranslation(x,y,-.085);im.setMatrixAt(n++,m4)}im.count=n;g.add(im);
 // center caps on the bottom + silk frame
 const pg=new T.Group();pg.scale.z=-1;pg.position.z=-.06;g.add(pg);
 const bl=[];for(let i=0;i<6;i++)for(let j=0;j<7;j++)bl.push([-5.4+i*2.16,-6.6+j*2.2,j%2]);passives(pg,bl,0);
 const fr=new T.Mesh(new T.PlaneGeometry(15,17.2),new T.MeshBasicMaterial({map:cv(300,344,(c,w,hh)=>{c.strokeStyle='rgba(200,230,225,.55)';c.lineWidth=4;c.strokeRect(6,6,w-12,hh-12)}),transparent:true,side:T.BackSide}));fr.position.z=-.07;g.add(fr);
 // die + small caps under the IHS (seen when it is removed)
 chip(g,0,0,11,15.5,.55,null,t+.06,std({color:0x2d3546,metalness:.55,roughness:.12}));
 box(g,13,17.5,.12,std({color:0x7d8186,roughness:.8}),0,0,t+.08);
 // caps on the top side, outside the IHS
 const tp=[];for(let i=0;i<9;i++)tp.push([-11+i*2.4,h-3.1,0]);for(let i=0;i<6;i++)tp.push([h-2.2,-13+i*2.2,1]);for(let i=0;i<5;i++)tp.push([-h+2.2,-14+i*2.2,1]);passives(g,tp,t);
 // integrated heat spreader: flange with side ears + raised plate
 const ihs=new T.Group(),nm=std({map:brushed('#c9cdd2'),metalness:.9,roughness:.34});
 const fs=new T.Shape(),fw=15.2,fh=15.4,ew=1.6;
 fs.moveTo(-fw+1,-fh);fs.lineTo(fw-1,-fh);fs.quadraticCurveTo(fw,-fh,fw,-fh+1);fs.lineTo(fw,-11);fs.lineTo(fw+ew,-10);fs.lineTo(fw+ew,-4.5);fs.lineTo(fw,-3.5);fs.lineTo(fw,3.5);fs.lineTo(fw+ew,4.5);fs.lineTo(fw+ew,10);fs.lineTo(fw,11);
 fs.lineTo(fw,fh-1);fs.quadraticCurveTo(fw,fh,fw-1,fh);fs.lineTo(-fw+1,fh);fs.quadraticCurveTo(-fw,fh,-fw,fh-1);fs.lineTo(-fw,11);fs.lineTo(-fw-ew,10);fs.lineTo(-fw-ew,4.5);fs.lineTo(-fw,3.5);fs.lineTo(-fw,-3.5);fs.lineTo(-fw-ew,-4.5);fs.lineTo(-fw-ew,-10);fs.lineTo(-fw,-11);fs.lineTo(-fw,-fh+1);fs.quadraticCurveTo(-fw,-fh,-fw+1,-fh);
 const fl=new T.Mesh(new T.ExtrudeGeometry(fs,{depth:.4,bevelEnabled:true,bevelSize:.12,bevelThickness:.12,bevelSegments:2}),nm);fl.position.z=t+.2;fl.castShadow=fl.receiveShadow=true;ihs.add(fl);
 const pt=new T.Mesh(new T.ExtrudeGeometry(rrect(27.6,29,2.2),{depth:1.6,bevelEnabled:true,bevelSize:.7,bevelThickness:.6,bevelSegments:4}),nm);pt.position.z=t+.72;pt.castShadow=pt.receiveShadow=true;ihs.add(pt);
 // laser engraving
 const en=new T.Mesh(new T.PlaneGeometry(26,27.4),new T.MeshStandardMaterial({map:cv(780,822,(c,w,hh)=>{c.fillStyle='rgba(70,74,80,.72)';c.textAlign='center';
   c.font='800 120px system-ui,sans-serif';c.fillText('NOVA',w/2,250);c.lineWidth=7;c.strokeStyle='rgba(70,74,80,.72)';c.beginPath();c.ellipse(w/2,212,250,120,-.08,PI*.12,PI*1.05);c.stroke();
   c.font='600 64px system-ui,sans-serif';c.fillText('CORE  X8',w/2,440);c.font='500 38px system-ui,sans-serif';c.fillText('8C/16T  ·  4.6 GHz  ·  65 W',w/2,520);
   c.textAlign='left';c.font='500 34px monospace';c.fillText('SRK2645',70,660);c.fillText('L2645A091',70,712);
   for(let y=0;y<12;y++)for(let x=0;x<12;x++)if((x*7+y*5+x*y)%3)c.fillRect(560+x*13,620+y*13,13,13)}),transparent:true,roughness:.6,metalness:.3,polygonOffset:true,polygonOffsetFactor:-2}));
 en.position.z=t+.72+1.6+.6+.01;ihs.add(en);
 g.add(ihs);
 outer.userData={acc:ihs,inv:true,size:[S,S]};return outer}

function coolAssembly(z0){
 const cool=new T.Group(),cu=std({color:0xc87a45,metalness:1,roughness:.28}),pl=std({color:0x1a1b1f,roughness:.6}),stl=std({color:0xb9bdc3,metalness:.9,roughness:.35});
 const cpl=new T.Mesh(new T.ExtrudeGeometry(rrect(34,22,2),{depth:1.6,bevelEnabled:true,bevelSize:.3,bevelThickness:.3,bevelSegments:2}),cu);cpl.position.set(-40,0,z0+1.6);cpl.castShadow=true;cool.add(cpl);
 [[[-28,3],[-60,3],[-74,22],[-84,44],[-100,55],[-146,55]],[[-28,-4],[-64,-4],[-80,20],[-90,40],[-104,50.5],[-146,50.5]]].forEach(pts=>{
  const tg=new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(([x,y])=>new T.Vector3(x,y,0))),80,2.7,12);tg.scale(1,1,.42);const m=new T.Mesh(tg,cu);m.position.z=z0+5;m.castShadow=true;cool.add(m)});
 [[-70,20],[-10,20],[-70,-20],[-10,-20]].forEach(([x,y])=>{const dx=-40-x,dy=-y,len=Math.hypot(dx,dy)-12,b=box(cool,len,4.5,.6,stl,x+dx*len/2/Math.hypot(dx,dy),y+dy*len/2/Math.hypot(dx,dy),z0+3.9);b.rotation.z=Math.atan2(dy,dx);
  cyl(cool,2.6,1.4,nickel,x,y,z0+4.1,20);cyl(cool,1.1,.1,hole,x,y,z0+5.5,6)});
 const fi=new T.InstancedMesh(new T.BoxGeometry(.25,9,7),cu,44),m4=new T.Matrix4();for(let i=0;i<44;i++){m4.makeTranslation(-146+i*1.1,53,z0+1.5);fi.setMatrixAt(i,m4)}fi.castShadow=true;cool.add(fi);
 const hs=rrect(54,40,5,-121,29);const hh=rrect(51,37,4,-121,29);hs.holes.push(hh);
 const wall=new T.Mesh(new T.ExtrudeGeometry(hs,{depth:8,bevelEnabled:false}),pl);wall.position.z=-3;cool.add(wall);
 const bot=new T.Mesh(new T.ExtrudeGeometry(rrect(54,40,5,-121,29),{depth:.6,bevelEnabled:false}),pl);bot.position.z=-3.6;cool.add(bot);
 const ts=rrect(54,40,5,-121,29),th=new T.Path();th.absarc(-124,28,15.5,0,2*PI,true);ts.holes.push(th);
 const top=new T.Mesh(new T.ExtrudeGeometry(ts,{depth:.5,bevelEnabled:true,bevelSize:.2,bevelThickness:.2,bevelSegments:2,curveSegments:48}),std({color:0x2a2c31,metalness:.7,roughness:.4}));top.position.z=5;top.castShadow=true;cool.add(top);
 const fan=new T.Group();fan.position.set(-124,28,0);cool.add(fan);cool.userData.fan=[wall,bot,top,fan];
 for(let i=0;i<36;i++){const pv=new T.Group();pv.rotation.z=i*2*PI/36;const b=box(pv,6.5,.45,6.5,pl,11.5,0,1.2);b.rotation.z=.35;fan.add(pv)}
 cyl(fan,7.5,7,pl,0,0,-2.4,40);const fc=new T.Mesh(new T.CircleGeometry(7,40),std({map:cv(256,256,(c)=>{c.fillStyle='#16171a';c.fillRect(0,0,256,256);c.strokeStyle='#ff4f00';c.lineWidth=12;c.beginPath();c.arc(128,128,96,0,7);c.stroke()}),roughness:.5}));fc.position.z=4.65;fan.add(fc);
 const fw=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(-97,14,z0+1),new T.Vector3(-92,16,z0+2),new T.Vector3(-86,18,z0+3)]),20,.6,8),std({color:0x111111}));cool.add(fw);
 cool.visible=false;return cool}
/* ---------- desktop / laptop equivalents ---------- */
const hsM=std({color:0x2b2e34,metalness:.8,roughness:.35}),orEm=std({color:0xff4f00,emissive:0xff4f00,emissiveIntensity:.7,roughness:.4});
function atxMB(){const outer=new T.Group(),g=new T.Group();outer.add(g);g.position.z=-6;const W=305,Hh=244,t=1.6,z0=t,P=5;
 const holes=[[-138,110],[-6,110],[146,110],[-138,-28],[-6,-28],[146,-28],[-138,-112],[-6,-112],[146,-112]];
 const s=rrect(W,Hh,2);holes.forEach(([x,y])=>{const h=new T.Path();h.absarc(x,y,2,0,2*PI,true);s.holes.push(h)});
 const tx=cv(W*P,Hh*P,(c,w,h)=>{const X=x=>(x+W/2)*P,Y=y=>(Hh/2-y)*P;c.fillStyle='#111317';c.fillRect(0,0,w,h);for(let i=0;i<20000;i++){c.fillStyle=`rgba(255,255,255,${Math.random()*.03})`;c.fillRect(Math.random()*w,Math.random()*h,2,2)}
  c.strokeStyle='rgba(150,160,175,.28)';c.lineWidth=.3*P;c.lineCap='round';c.lineJoin='round';
  const bus=(x1,y1,x2,y2,n,sp)=>{const d=Math.abs(y2-y1),sg=Math.sign(x2-x1),xm=(x1+x2)/2-sg*d/2;for(let i=0;i<n;i++){const o=i*sp;c.beginPath();c.moveTo(X(x1),Y(y1+o));c.lineTo(X(xm),Y(y1+o));c.lineTo(X(xm+sg*d),Y(y2+o));c.lineTo(X(x2),Y(y2+o));c.stroke()}};
  bus(-17,30,26,20,18,.8);bus(-17,60,26,70,14,.8);bus(-17,24,72,-50,10,.8);bus(-63,40,-100,60,10,.8);
  for(let i=0;i<20;i++){const x=-56+i*.8;c.beginPath();c.moveTo(X(x),Y(22));c.lineTo(X(x),Y(-36));c.stroke()}
  for(let i=0;i<8;i++){c.beginPath();c.moveTo(X(130),Y(-60+i*.9));c.lineTo(X(146),Y(-60+i*.9));c.lineTo(X(146),Y(-36+i*.9));c.stroke()}
  c.fillStyle='rgba(255,255,255,.03)';c.fillRect(X(-100),Y(120),60*P,30*P);
  c.strokeStyle='rgba(235,240,235,.6)';c.lineWidth=.25*P;
  [[-40,48,50,56],[45.5,40,40,132],[-66,-40,92,10],[-66,-100,92,10],[-98,-70,28,10],[-55,-15,86,28],[30,-72,86,28],[100,-75,60,60],[146,55,10,56]].forEach(([x,y,ww,hh])=>c.strokeRect(X(x-ww/2),Y(y+hh/2),ww*P,hh*P));
  c.fillStyle='rgba(235,240,235,.65)';c.font=`600 ${2.4*P}px system-ui,sans-serif`;
  [['CPU1',-64,78],['DIMM_A1',24,110],['DIMM_B2',66,110],['PCIEX16_1',-110,-30],['PCIEX16_2',-110,-90],['PCIEX1',-110,-61],['M.2_1',-96,-2],['M.2_2',-12,-56],['ATX_24P',134,86],['SATA6G',128,-6],['CPU_FAN',-14,122],['BIOS',60,-110]].forEach(([s2,x,y])=>c.fillText(s2,X(x),Y(y)));
  c.font=`700 ${4*P}px system-ui,sans-serif`;c.fillText('ATX  B760-X  REV 1.0',X(-60),Y(-116));
  holes.forEach(([x,y])=>{c.fillStyle='#c9b37a';c.beginPath();c.arc(X(x),Y(y),4*P,0,7);c.fill()})});
 tx.repeat.set(1/W,1/Hh);tx.offset.set(.5,.5);
 const pcb=new T.Mesh(new T.ExtrudeGeometry(s,{depth:t,bevelEnabled:false,curveSegments:16}),[std({map:tx,roughness:.5}),std({color:0x1a1d22,roughness:.7})]);pcb.castShadow=pcb.receiveShadow=true;g.add(pcb);
 // socket
 const sx=-40,sy=48;box(g,46,54,3,std({color:0x1a1b1e,roughness:.6}),sx,sy,z0+1.5);
 const lga=plane(34,38,cv(340,380,(c,w,h)=>{c.fillStyle='#2a2b2e';c.fillRect(0,0,w,h);c.fillStyle='#c9a24e';for(let y=6;y<h;y+=8)for(let x=6;x<w;x+=8)if(!(x>120&&x<220&&y>130&&y<250))c.fillRect(x+(y%16?4:0)-2,y-2,3,3)}));lga.position.set(sx,sy,z0+3.05);g.add(lga);
 const lp=rrect(44,50,2);lp.holes.push(rrect(35,39,1.5));const plate=new T.Mesh(new T.ExtrudeGeometry(lp,{depth:.8,bevelEnabled:true,bevelSize:.2,bevelThickness:.2,bevelSegments:2}),std({map:brushed('#c8ccd1'),metalness:.95,roughness:.3}));plate.position.set(sx,sy,z0+3.1);plate.castShadow=true;g.add(plate);
 const lev=new T.Mesh(new T.CylinderGeometry(.7,.7,52,12),nickel);lev.position.set(sx+25,sy,z0+3.8);g.add(lev);box(g,6,1.6,1.6,nickel,sx+22,sy+26,z0+3.8);
 // VRM heatsinks
 for(let i=0;i<7;i++)box(g,74,1.5,14,hsM,sx+6,94+i*2.4,z0+7);box(g,74,.7,.4,orEm,sx+6,109,z0+14.2);
 for(let i=0;i<6;i++)box(g,1.5,70,14,hsM,-94+i*2.4,sy-6,z0+7);
 // IO shroud
 const ss=P2([[-138,0],[-104,0],[-104,92],[-112,118],[-138,118]]);const shr=new T.Mesh(new T.ExtrudeGeometry(ss,{depth:28,bevelEnabled:true,bevelSize:.8,bevelThickness:.8,bevelSegments:3}),std({color:0x1b1d21,metalness:.4,roughness:.45}));shr.position.z=z0;shr.castShadow=true;g.add(shr);
 box(g,1,90,.6,orEm,-104.2,46,z0+28.4);
 // rear ports
 const X0=-152.4;hdmi(g,X0,104,z0+3,-1);dp(g,X0,86,z0+4,-1);[68,51].forEach(y=>{usbA(g,X0,y,z0+3.6,-1);usbA(g,X0,y,z0+11.2,-1)});
 rj45(g,X0,32,z0+7.4,-1);usbC(g,X0,17,z0+3,-1);usbC(g,X0,17,z0+8.5,-1);[0x37b34a,0xe56ba8,0x3b82f6].forEach((c,i)=>jack(g,X0,4,z0+3.4+i*7,-1,c));
 // RAM slots
 const sm=std({color:0x1c1d21,roughness:.55}),sl=std({color:0x60656e,roughness:.5});
 [30,39,52,61].forEach((x,i)=>{box(g,6.2,128,5,i%2?sm:sl,x,40,z0+2.5);box(g,1.8,122,.2,hole,x,40,z0+5.02);box(g,6.6,6,7.5,i%2?sm:sl,x,107,z0+3.75);box(g,6.6,4,5.6,i%2?sm:sl,x,-26,z0+2.8)});
 // power connectors
 box(g,8,52,12,std({color:0x151618,roughness:.55}),146,55,z0+6);for(let i=0;i<12;i++)for(let j=0;j<2;j++)box(g,.2,3.2,3.2,hole,150.05,32+i*4.2,z0+3.4+j*5.2);
 box(g,20,9,12,std({color:0x151618,roughness:.55}),-95,116,z0+6);for(let i=0;i<4;i++)for(let j=0;j<2;j++)box(g,3.2,3.2,.2,hole,-100.5+i*4.2,113.8+j*4.4,z0+12.05);
 // PCIe
 const steel=std({map:brushed('#c3c7cc'),metalness:.9,roughness:.3});
 [[-40,1],[-100,0]].forEach(([y,arm])=>{box(g,89,7,11,arm?steel:sm,-66,y,z0+5.5);box(g,86,1.8,.2,hole,-66,y,z0+11.05);box(g,6,8,9,sm,-18,y,z0+4.5)});
 box(g,25,7,11,sm,-98,-70,z0+5.5);box(g,22,1.8,.2,hole,-98,-70,z0+11.05);
 // M.2 heatsinks
 [[-55,-15],[30,-72]].forEach(([x,y])=>{const m=new T.Mesh(new T.ExtrudeGeometry(rrect(82,24,3),{depth:4,bevelEnabled:true,bevelSize:.5,bevelThickness:.5,bevelSegments:2}),hsM);m.position.set(x,y,z0+1);m.castShadow=true;g.add(m);
  for(let i=0;i<5;i++)box(g,60,.5,.2,hole,x-6,y-6+i*3,z0+5.55);box(g,10,.8,.3,orEm,x+30,y+8,z0+5.6)});
 // chipset
 const cs=new T.Mesh(new T.ExtrudeGeometry(rrect(56,56,6),{depth:7,bevelEnabled:true,bevelSize:.8,bevelThickness:.8,bevelSegments:3}),hsM);cs.position.set(100,-75,z0);cs.castShadow=true;g.add(cs);
 const ct=plane(50,50,cv(500,500,(c,w,h)=>{c.fillStyle='#2b2e34';c.fillRect(0,0,w,h);c.strokeStyle='#ff4f00';c.lineWidth=10;c.beginPath();c.moveTo(60,440);c.lineTo(440,60);c.stroke();c.strokeStyle='rgba(255,255,255,.08)';c.lineWidth=2;for(let i=0;i<30;i++){c.beginPath();c.moveTo(0,i*18);c.lineTo(w,i*18-200);c.stroke()}}),1);ct.position.set(100,-75,z0+7.85);g.add(ct);
 // SATA
 [[-14,1],[-30,1]].forEach(([y])=>[0,1].forEach(j=>sata(g,152.4,y,z0+2.4+j*5,10.5,7,1)));box(g,6,36,10,std({color:0x151618}),146,-22,z0+5);
 // misc
 cyl(g,10,3,nickel,100,-28,z0,40);[[-5,118],[100,118]].forEach(([x,y])=>box(g,10,4,5,std({color:0xf0ede4,roughness:.6}),x,y,z0+2.5));
 for(let i=0;i<10;i++)for(let j=0;j<2;j++)box(g,.6,.6,6,gold,10+i*2.54,-116+j*2.54,z0+3);
 const ac=std({color:0xc9a44a,metalness:.6,roughness:.35});[[-140,-86],[-130,-86],[-120,-86],[-140,-96]].forEach(([x,y])=>{cyl(g,3,7,ac,x,y,z0,20);cyl(g,2.4,.15,nickel,x,y,z0+7,20)});
 const ash=new T.Mesh(new T.ExtrudeGeometry(rrect(24,14,1.5),{depth:2.2,bevelEnabled:true,bevelSize:.3,bevelThickness:.3}),std({map:brushed('#2a2c31'),metalness:.85,roughness:.35}));ash.position.set(-128,-110,z0);g.add(ash);
 chip(g,60,-104,8,8,.7,chipTex('BIOS','256Mb'),z0+.1);chip(g,-2,-50,10,10,.8,chipTex('SIO','IT8689'),z0+.1);
 const pl=[];for(let i=0;i<14;i++)pl.push([-62+i*3.2,18,0],[-14,26+i*3.6,1]);passives(g,pl,z0);
 atxDetails(g,z0);
 outer.userData={acc:new T.Group(),size:[310,250]};return outer}

function laptopCPU(){const outer=new T.Group(),g=new T.Group();outer.add(g);g.position.z=-1.2;
 const sub=new T.Mesh(new T.ExtrudeGeometry(rrect(46,26,.8),{depth:1.1,bevelEnabled:false}),[std({map:cv(460,260,(c,w,h)=>{c.fillStyle='#1d4a35';c.fillRect(0,0,w,h);for(let i=0;i<3000;i++){c.fillStyle=`rgba(255,255,255,${Math.random()*.04})`;c.fillRect(Math.random()*w,Math.random()*h,2,2)}c.fillStyle='#d8b45a';c.beginPath();c.moveTo(8,h-8);c.lineTo(40,h-8);c.lineTo(8,h-40);c.fill()}),roughness:.5}),std({color:0x143626})]);
 sub.material[0].map.repeat.set(1/46,1/26);sub.material[0].map.offset.set(.5,.5);sub.castShadow=true;g.add(sub);
 const si=std({color:0x2c3446,metalness:.55,roughness:.1});chip(g,-7,0,15,11,.45,null,1.15,si);chip(g,11,0,9,10,.45,null,1.15,si);
 const cp=[];for(let i=0;i<12;i++)cp.push([-20+i*2.4,10.8,0],[-20+i*2.4,-10.8,0]);for(let i=0;i<5;i++)cp.push([19.5,-6+i*3,1],[-20.5,-6+i*3,1]);passives(g,cp,1.1);
 const bg=new T.InstancedMesh(new T.SphereGeometry(.28,8,6),std({color:0xc9ccd0,metalness:.9,roughness:.3}),2400),m4=new T.Matrix4();let n=0;
 for(let i=0;i<68;i++)for(let j=0;j<37;j++){const x=-21.8+i*.65,y=-11.7+j*.65;if(Math.abs(x)<6&&Math.abs(y)<4)continue;m4.makeTranslation(x,y,-.15);bg.setMatrixAt(n++,m4)}bg.count=n;g.add(bg);
 outer.userData={acc:new T.Group(),size:[50,30]};return outer}

function laptopCooler(){const outer=new T.Group(),c=coolAssembly(0);c.visible=true;c.position.set(79,-19,-2);outer.add(c);outer.userData={acc:new T.Group(),size:[145,84]};return outer}
function blowerPart(){const outer=new T.Group(),c=coolAssembly(0);c.visible=true;c.children.forEach(o=>o.visible=c.userData.fan.includes(o));c.position.set(122,-29,-1);outer.add(c);
 const cb=new T.CatmullRomCurve3([new T.Vector3(-97,14,1),new T.Vector3(-88,10,1),new T.Vector3(-80,14,1.2)].map(v=>v.add(new T.Vector3(0,0,0))));const w=new T.Mesh(new T.TubeGeometry(cb,24,.6,8),std({color:0x111111}));c.add(w);box(c,5,3,2.6,std({color:0xf0ede4,roughness:.6}),-78,14,1.2);
 outer.userData={acc:new T.Group(),size:[66,48]};return outer}

function mxm(){const outer=new T.Group(),g=new T.Group();outer.add(g);g.position.set(0,-52,-1);const W=82,Hh=105,t=1.2;
 const s=new T.Shape(),k=-20;s.moveTo(-W/2,0);s.lineTo(k-.6,0);s.lineTo(k-.6,3);s.absarc(k,3,.6,PI,0,true);s.lineTo(k+.6,0);s.lineTo(W/2,0);s.lineTo(W/2,Hh);s.lineTo(-W/2,Hh);s.lineTo(-W/2,0);
 [[-36,100],[36,100],[-36,40],[36,40]].forEach(([x,y])=>{const h=new T.Path();h.absarc(x,y,1.6,0,2*PI,true);s.holes.push(h)});
 const pcb=new T.Mesh(new T.ExtrudeGeometry(s,{depth:t,bevelEnabled:false,curveSegments:12}),[std({color:0x0e0f12,roughness:.5}),std({color:0x15161a})]);pcb.castShadow=pcb.receiveShadow=true;g.add(pcb);
 const im=new T.InstancedMesh(new T.BoxGeometry(.3,3,.03),gold,330),m4=new T.Matrix4();let n=0;for(let x=-W/2+1.2;x<W/2-1;x+=.5){if(Math.abs(x-k)<.9)continue;m4.makeTranslation(x,1.8,t+.016);im.setMatrixAt(n++,m4);m4.makeTranslation(x,1.8,-.016);im.setMatrixAt(n++,m4)}im.count=n;g.add(im);
 const fr=rrect(44,44,2,0,62);fr.holes.push(rrect(38,38,1.5,0,62));const st=new T.Mesh(new T.ExtrudeGeometry(fr,{depth:.8,bevelEnabled:false}),nickel);st.position.z=t;g.add(st);
 const sb=new T.Mesh(new T.ExtrudeGeometry(rrect(36,36,1),{depth:1,bevelEnabled:false}),std({color:0x1d4a35,roughness:.5}));sb.position.set(0,62,t);g.add(sb);
 chip(g,0,62,20,18,.5,null,t+1.05,std({color:0x2c3446,metalness:.55,roughness:.1}));
 const gt=chipTex('GDDR6','16Gb');[[-30,82],[-30,62],[-30,42],[30,82],[30,62],[30,42],[-12,90],[12,90]].forEach(([x,y],i)=>{const c=chip(g,x,y,i>5?12:14,i>5?10:12,.8,gt,t+.1);void c});
 const ch=std({color:0x3a3d42,roughness:.7,metalness:.25});for(let i=0;i<6;i++){box(g,6,6,3,ch,-28+i*11,20,t+1.5);box(g,4,4.5,.9,chipSide,-28+i*11,12,t+.45)}
 const pl=[];for(let i=0;i<14;i++)pl.push([-18+i*2.6,40,0],[-18+i*2.6,84,0]);passives(g,pl,t);
 outer.userData={acc:new T.Group(),size:[90,112]};return outer}

function charger(){const outer=new T.Group(),g=new T.Group();outer.add(g);g.position.set(-30,10,-14);
 const bm=std({color:0x141518,roughness:.6}),cm=std({color:0x17181b,roughness:.5});
 const b=new T.Mesh(new T.ExtrudeGeometry(rrect(110,50,8),{depth:24,bevelEnabled:true,bevelSize:2,bevelThickness:2,bevelSegments:5}),bm);b.position.z=2;b.castShadow=b.receiveShadow=true;g.add(b);
 const lab=plane(90,38,cv(900,380,(c,w,h)=>{c.fillStyle='#1b1c20';c.fillRect(0,0,w,h);c.fillStyle='#fff';c.font='800 96px system-ui,sans-serif';c.fillText('65 W',30,110);c.fillStyle='#ff4f00';c.fillRect(30,135,120,8);
  c.fillStyle='rgba(255,255,255,.75)';c.font='500 30px system-ui,sans-serif';['INPUT  100-240V~ 1.6A 50/60Hz','OUTPUT  19.5V ⎓ 3.33A','Bloc d’alimentation laptop'].forEach((s2,i)=>c.fillText(s2,30,200+i*45));
  c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=4;c.strokeRect(700,40,80,80);c.strokeRect(712,52,56,56);c.font='700 34px system-ui,sans-serif';c.fillText('CE',720,180)}));lab.position.z=28.05;g.add(lab);
 box(g,2.2,.6,.6,std({color:0x2bd86a,emissive:0x2bd86a,emissiveIntensity:.9}),40,18,28.2);
 // AC inlet (C6) + mains cord with C5 plug and wall plug
 const ig=new T.Group();ig.position.set(-63,0,14);g.add(ig);
 shell(ig,()=>P2([[6,-9],[6,9],[-6,9],[-6,-9]]),()=>P2([[4.4,-7.5],[4.4,7.5],[-4.4,7.5],[-4.4,-7.5]]),6,plast,-.8,0,0,-1);
 const c5=new T.Mesh(new T.ExtrudeGeometry(rrect(12,20,5),{depth:14,bevelEnabled:true,bevelSize:1,bevelThickness:1,bevelSegments:3}),cm);c5.rotation.y=-PI/2;c5.position.set(-65,0,14);c5.castShadow=true;g.add(c5);
 const sr1=new T.Mesh(new T.CylinderGeometry(3.4,4.4,12,20),cm);sr1.rotation.z=PI/2;sr1.position.set(-86,0,14);g.add(sr1);
 const ac=[[-92,0,14],[-104,2,12],[-116,14,10],[-118,34,8],[-104,46,8],[-80,48,8],[-60,52,8]].map(p=>new T.Vector3(...p));
 const acc=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(ac),160,2.6,12),cm);acc.castShadow=true;g.add(acc);
 const wp=new T.Group();wp.position.set(-46,54,8);wp.rotation.z=-.15;g.add(wp);
 const wb=new T.Mesh(new T.CylinderGeometry(9,13,22,28),cm);wb.rotation.z=PI/2;wb.castShadow=true;wp.add(wb);
 const fc=new T.Mesh(new T.CylinderGeometry(17,17,4,40),cm);fc.rotation.z=PI/2;fc.position.x=12;wp.add(fc);
 [-4.8,4.8].forEach(y=>{const pn=new T.Mesh(new T.CylinderGeometry(2,2,19,16),nickel);pn.rotation.z=PI/2;pn.position.set(23,y,0);pn.castShadow=true;wp.add(pn)});
 // DC cord, always attached to the brick, with its ferrite bead and velcro strap
 const sr2=new T.Mesh(new T.CylinderGeometry(2.6,4.2,12,20),bm);sr2.rotation.z=PI/2;sr2.position.set(62,0,14);g.add(sr2);
 const dc=[[67,0,14],[80,-2,12],[96,-14,10],[100,-30,8],[90,-42,8],[74,-40,8],[70,-28,9],[80,-20,10],[100,-22,10],[120,-30,10],[136,-34,10],[150,-36,10]].map(p=>new T.Vector3(...p));
 const dcc=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(dc),220,1.9,12),bm);dcc.castShadow=true;g.add(dcc);
 const fer=new T.Mesh(new T.CylinderGeometry(5.6,5.6,20,28),bm);fer.position.set(132,-33.5,10);fer.castShadow=true;g.add(fer);
 const fd=new T.Vector3(.97,-.24,0).normalize();fer.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),fd);[-8.5,8.5].forEach(o=>{const e=new T.Mesh(new T.TorusGeometry(5.3,.7,8,28),bm);e.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),fd);e.position.set(132+fd.x*o,-33.5+fd.y*o,10);g.add(e)});
 const vel=new T.Mesh(new T.TorusGeometry(3.2,1.3,8,28),std({color:0x22242a,roughness:.95}));vel.rotation.y=PI/2;vel.position.set(84,-1.6,12);vel.scale.set(1,1.15,1);g.add(vel);box(g,3,14,1,std({color:0x22242a,roughness:.95}),84,-10,12.5);
 // barrel DC plug
 const pg=new T.Group();pg.position.set(152,-36,10);pg.rotation.z=-.1;g.add(pg);
 const ph=new T.Mesh(new T.CylinderGeometry(4.6,4,22,24),bm);ph.rotation.z=PI/2;ph.position.x=11;ph.castShadow=true;pg.add(ph);
 const tip=new T.Mesh(new T.CylinderGeometry(2.4,2.4,12,24,1,true),std({map:brushed('#c3c7cc'),metalness:.95,roughness:.25,side:T.DoubleSide}));tip.rotation.z=PI/2;tip.position.x=28;pg.add(tip);
 const pin=new T.Mesh(new T.CylinderGeometry(.9,.9,11,12),std({color:0x101113}));pin.rotation.z=PI/2;pin.position.x=28;pg.add(pin);
 const ring=new T.Mesh(new T.CylinderGeometry(4.7,4.7,1.6,24),std({color:0x1f6fe0,roughness:.4}));ring.rotation.z=PI/2;ring.position.x=21.6;pg.add(ring);
 outer.userData={acc:new T.Group(),size:[300,120]};return outer}

function ethDongle(){const outer=new T.Group(),g=new T.Group();outer.add(g);g.position.set(-30,0,-8);
 const al=std({map:brushed('#8c9198'),metalness:.85,roughness:.38});
 const b=new T.Mesh(new T.ExtrudeGeometry(rrect(30,24,5,-10,0),{depth:14,bevelEnabled:true,bevelSize:1,bevelThickness:1,bevelSegments:4}),al);b.position.z=1;b.castShadow=true;g.add(b);
 box(g,30,.6,.3,orEm,-10,-12.6,10);
 rj45(g,25.2,0,8,1);
 const pts=[[-22,0,8],[-34,0,8],[-48,6,9],[-62,-4,10],[-74,0,10]].map(([x,y,z])=>new T.Vector3(x,y,z));const cab=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),80,1.6,12),std({color:0x16171a,roughness:.55}));g.add(cab);
 const plug=new T.Group();plug.position.set(-84,0,10);g.add(plug);box(plug,20,10,6,al,0,0,0);const ms=new T.Mesh(new T.ExtrudeGeometry(rrect(2.5,8.3,1.2),{depth:6.6,bevelEnabled:false}),nickel);ms.rotation.y=-PI/2;ms.position.set(-10,0,0);plug.add(ms);
 outer.userData={acc:new T.Group(),size:[150,40]};return outer}

function wifiPCIe(){const outer=new T.Group(),g=new T.Group();outer.add(g);g.position.set(10,-80,-8);
 const o={xa:-60,xb:60,h:68,x0:-20,tl:25,key:-8.4,mask:'#0b0c0e',trace:'rgba(140,145,155,.3)',via:'#c9b37a',edge:0x15161a};cardPcb(g,o);const z=1.6;
 const hb=new T.Mesh(new T.ExtrudeGeometry(rrect(36,26,2),{depth:3,bevelEnabled:true,bevelSize:.4,bevelThickness:.4,bevelSegments:2}),hsM);hb.position.set(14,36,z);hb.castShadow=true;g.add(hb);for(let i=0;i<6;i++)box(g,36,1.2,4,hsM,14,25+i*4.4,z+5.2);box(g,30,.7,.3,orEm,14,48.6,z+7.4);
 chip(g,-20,40,8,8,.6,null,z+.1);const pl=[];for(let i=0;i<8;i++)pl.push([-30+i*2.4,20,0]);passives(g,pl,z);
 [30,56].forEach((y,i)=>{const cc=new T.Mesh(new T.ExtrudeGeometry(rrect(6,8,.4,0,0),{depth:2,bevelEnabled:false}),gold);void cc;
  const sm=new T.Mesh(new T.CylinderGeometry(3.2,3.2,8,6),gold);sm.rotation.z=PI/2;sm.position.set(-65.5,y,z+6);g.add(sm);
  const ant=new T.Group();ant.position.set(-70,y,z+6);ant.rotation.z=i?-.12:.12;g.add(ant);
  const knuckle=cyl(ant,4.2,6,std({color:0x141518,roughness:.5}),0,0,-3,20);knuckle.rotation.set(0,PI/2,0);knuckle.position.set(-3,0,0);
  const rod=new T.Mesh(new T.CylinderGeometry(3.4,4.2,105,24),std({color:0x141518,roughness:.45}));rod.position.set(-3,56,0);rod.castShadow=true;ant.add(rod);
  const tip=new T.Mesh(new T.SphereGeometry(3.4,20,12,0,2*PI,0,PI/2),rod.material);tip.position.set(-3,108.5,0);ant.add(tip);box(ant,7.2,.8,7.2,orEm,-3,20,0)});
 bracket(g,-61.5,-4,116,-1,18,null,[cutC(30,z+6,3.4),cutC(56,z+6,3.4)]);
 outer.userData={acc:new T.Group(),size:[150,200]};return outer}

function usbSound(){const outer=new T.Group(),g=new T.Group();outer.add(g);g.position.set(-6,0,-5);
 const b=new T.Mesh(new T.ExtrudeGeometry(rrect(46,22,5),{depth:9,bevelEnabled:true,bevelSize:1,bevelThickness:1,bevelSegments:4}),std({color:0x16171a,roughness:.45}));b.position.z=.5;b.castShadow=true;g.add(b);
 box(g,30,.6,.3,orEm,-2,-11.8,7);
 const plug=new T.Group();plug.position.set(-24,0,5.5);g.add(plug);
 const sh=rrect(4.6,12.2,.3);sh.holes.push(rrect(4,11.6,.2));edge(plug,sh,12,nickel,-12,0,0,-1);
 box(plug,11,11,1.8,std({color:0xf0f0ee,roughness:.6}),-6.5,0,-1.1);[-3.75,-1.25,1.25,3.75].forEach(o=>box(plug,4,1,.06,gold,-9.5,o,-.17));
 [[-4.6,0x37b34a],[4.6,0xe56ba8]].forEach(([y,c])=>jack(g,24.2,y,5.5,1,c));
 box(g,1.6,.6,.5,std({color:0x2bd86a,emissive:0x2bd86a,emissiveIntensity:.8}),10,8,10.6);
 outer.userData={acc:new T.Group(),size:[84,30]};return outer}

function dvdDesk(){const outer=new T.Group(),g=new T.Group();outer.add(g);g.position.z=-21;const W=148,D=170,Z=42;
 box(g,W-2,D,Z-1,std({map:brushed('#b8bcc2'),metalness:.85,roughness:.38}),0,2,Z/2);
 const lb=plane(80,50,sticker('DVD±RW  24x','SATA  5V 1.5A  12V 1.5A','5.25" internal drive'));lb.position.set(0,10,Z+.02);g.add(lb);
 const bz=new T.Mesh(new T.ExtrudeGeometry(rrect(W,Z,2),{depth:4,bevelEnabled:true,bevelSize:.6,bevelThickness:.6,bevelSegments:3}),std({color:0x0d0e10,roughness:.3,metalness:.2}));bz.rotation.x=PI/2;bz.position.set(0,-D/2+3,Z/2);bz.castShadow=true;g.add(bz);
 box(g,W-18,.4,12,std({color:0x1a1b1e,roughness:.4}),0,-D/2-1.7,Z/2+6);box(g,W-18,.5,.5,hole,0,-D/2-1.8,Z/2-.5);
 box(g,14,1.4,5,std({color:0x2a2b2f,roughness:.45}),W/2-20,-D/2-2,Z/2-12);box(g,2.6,.6,1.2,std({color:0xff4f00,emissive:0xff4f00,emissiveIntensity:.8}),W/2-34,-D/2-1.9,Z/2-12);
 const dr=new T.Mesh(new T.TorusGeometry(5,.5,8,32),std({color:0x55585e,metalness:.6,roughness:.4}));dr.rotation.x=PI/2;dr.position.set(-W/2+20,-D/2-1.6,Z/2-12);g.add(dr);
 const sg=new T.Group();sg.position.set(30,D/2+3,12);sg.rotation.z=-PI/2;g.add(sg);sata(sg,-1,8,0,10.5,7,-1);sata(sg,-1,-12,0,22,15,-1);
 outer.userData={acc:new T.Group(),size:[150,176]};return outer}

/* ---------- Laptop motherboard ---------- */
function edge(g,shape,depth,mat,xFront,y,z,side){const m=new T.Mesh(new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:12}),mat);
 m.rotation.y=side<0?-PI/2:PI/2;m.position.set(side<0?xFront+depth:xFront-depth,y,z);m.castShadow=true;g.add(m);return m}
const hole=std({color:0x050506,roughness:.9});
const plast=std({color:0x0c0d0f,roughness:.75});
const P2=pts=>{const s=new T.Shape();pts.forEach(([a,b],i)=>i?s.lineTo(a,b):s.moveTo(a,b));return s};
const ix=(x,side,d)=>x-side*d;
function shell(g,outF,inF,depth,mat,x,y,z,side){const s=outF();s.holes.push(inF());edge(g,s,depth,mat,x,y,z,side);edge(g,inF(),.6,plast,ix(x,side,depth-.6),y,z,side)}
function pins(g,n,x,yc,pitch,z,w,len){for(let i=0;i<n;i++)box(g,len,w,.06,gold,x,yc-(n-1)*pitch/2+i*pitch,z)}
const cutR=(y,z,wy,hz,r=.4)=>rrect(hz,wy,r,z,y);
const cutC=(y,z,r)=>{const s=new T.Shape();s.absarc(z,y,r,0,2*PI,false);return s};
function usbC(g,x,y,z,side){const d=7.5,tl=4.8;shell(g,()=>rrect(3.3,9,1.6),()=>rrect(2.7,8.4,1.3),d,nickel,x,y,z,side);
 box(g,tl,6.6,.7,plast,ix(x,side,d-.6-tl/2),y,z);const px=ix(x,side,d-.6-tl+1.6);pins(g,12,px,y,.5,z+.38,.25,2.6);pins(g,12,px,y,.5,z-.38,.25,2.6)}
function usbA(g,x,y,z,side){const d=13,tl=9;shell(g,()=>rrect(5.8,13.2,.4),()=>rrect(5.2,12.6,.3),d,nickel,x,y,z,side);
 box(g,tl,11.2,1.8,std({color:0x1f5fd6,roughness:.5}),ix(x,side,d-.6-tl/2),y,z+1.1);const pz=z+.17;
 [-3.75,-1.25,1.25,3.75].forEach(o=>box(g,4,1,.06,gold,ix(x,side,d-.6-tl+2.4),y+o,pz));for(let i=0;i<5;i++)box(g,1.6,.6,.06,gold,ix(x,side,d-.6-tl+6.4),y-3+i*1.5,pz);
 [-3,3].forEach(o=>box(g,2.2,1.4,.08,plast,ix(x,side,4),y+o,z+2.93))}
const hdOut=()=>P2([[2.3,-7.2],[2.3,7.2],[-.6,7.2],[-2.3,5.4],[-2.3,-5.4],[-.6,-7.2]]),hdIn=()=>P2([[1.8,-6.6],[1.8,6.6],[-.4,6.6],[-1.8,5],[-1.8,-5],[-.4,-6.6]]);
function hdmi(g,x,y,z,side){const d=11,tl=7;shell(g,hdOut,hdIn,d,nickel,x,y,z,side);
 box(g,tl,10.4,.9,plast,ix(x,side,d-.6-tl/2),y,z+.35);const px=ix(x,side,d-.6-tl+2.2);pins(g,10,px,y,1,z+.83,.4,3);pins(g,9,px,y,1,z-.13,.4,3)}
function dp(g,x,y,z,side){const d=9,tl=6.4;shell(g,()=>P2([[3.1,-8],[3.1,8],[-3.1,8],[-3.1,-6.3],[-1.4,-8]]),()=>P2([[2.6,-7.5],[2.6,7.5],[-2.6,7.5],[-2.6,-6],[-1.2,-7.5]]),d,nickel,x,y,z,side);
 box(g,tl,12,.9,plast,ix(x,side,d-.6-tl/2),y,z-.4);const px=ix(x,side,d-.6-tl+2.2);pins(g,10,px,y,1,z+.08,.45,3);pins(g,10,px,y,1,z-.88,.45,3)}
function jack(g,x,y,z,side,col){const d=10;let x0=x;
 if(col){const r=cutC(0,0,3.3),h=new T.Path();h.absarc(0,0,1.8,0,2*PI,true);r.holes.push(h);edge(g,r,2.4,std({color:col,roughness:.45}),x,y,z,side);x0=ix(x,side,2.4)}
 const s=rrect(5.2,6.4,.8),h=new T.Path();h.absarc(0,0,1.8,0,2*PI,true);s.holes.push(h);edge(g,s,d,std({color:0x141517,roughness:.55}),x0,y,z,side);
 edge(g,cutC(0,0,1.8),.5,hole,ix(x0,side,d-.5),y,z,side);
 const tr=new T.Mesh(new T.TorusGeometry(1.8,.2,8,28),nickel);tr.rotation.y=PI/2;tr.position.set(ix(x,side,1.2),y,z);g.add(tr)}
function rj45(g,x,y,z,side){const d=21,op=()=>P2([[4.2,-5.8],[4.2,5.8],[-4,5.8],[-4,3],[-5.5,3],[-5.5,-3],[-4,-3],[-4,-5.8]]);
 const sh=rrect(13.5,16,.6);sh.holes.push(rrect(12.7,15.2,.4));edge(g,sh,d,nickel,x,y,z,side);
 const ins=rrect(12.7,15.2,.4);ins.holes.push(op());edge(g,ins,d-.4,plast,x,y,z,side);edge(g,op(),.6,plast,ix(x,side,d-1),y,z,side);
 for(let i=0;i<8;i++){const c=box(g,6,.42,.2,gold,ix(x,side,9),y-4.45+i*1.27,z+3.2);c.rotation.y=side*.3}
 [[-5.6,0x2bd86a],[5.6,0xffa020]].forEach(([o,c])=>box(g,.3,2.2,1.2,std({color:c,emissive:c,emissiveIntensity:.8}),x+side*.1,y+o,z+5.3))}
function sata(g,x,y,z,w,n,side){const d=4;shell(g,()=>rrect(3.6,w,.4),()=>rrect(2.3,w-1.4,.2),d,plast,x,y,z,side);
 box(g,d-1.2,w-2.6,.6,plast,ix(x,side,(d-.6)/2+.6),y,z+.4);pins(g,n,ix(x,side,(d-.6)/2+.6),y,(w-3.6)/(n-1),z+.07,.55,2.4)}
function mbTex(holes){const P=6;return cv(300*P,104*P,(c,w,h)=>{const X=x=>(x+150)*P,Y=y=>(52-y)*P;
 c.fillStyle='#101317';c.fillRect(0,0,w,h);for(let i=0;i<14000;i++){c.fillStyle=`rgba(255,255,255,${Math.random()*.03})`;c.fillRect(Math.random()*w,Math.random()*h,2,2)}
 c.fillStyle='rgba(255,255,255,.035)';[[-94,-36,22,62],[-60,-50,46,9],[-14,-51,40,8]].forEach(([x,y,ww,hh])=>c.fillRect(X(x),Y(y+hh),ww*P,hh*P));
 c.strokeStyle='rgba(150,160,175,.3)';c.lineWidth=.28*P;c.lineCap='round';c.lineJoin='round';
 const bus=(x1,y1,x2,y2,n,sp)=>{const d=Math.abs(y2-y1),s=Math.sign(x2-x1),xm=(x1+x2)/2-s*d/2;for(let i=0;i<n;i++){const o=i*sp;c.beginPath();c.moveTo(X(x1),Y(y1+o));c.lineTo(X(xm),Y(y1+o));c.lineTo(X(xm+s*d),Y(y2+o));c.lineTo(X(x2),Y(y2+o));c.stroke()}};
 bus(-17,-12,24,-40,10,.7);bus(-17,-3,24,-11,8,.7);bus(-17,5,108,-33,8,.7);bus(-17,10.5,72,24,6,.7);bus(-63,-11,-136,-40,6,.7);bus(-63,-6,-136,-24,6,.7);bus(-30,-13,-5,-30,5,.7);
 for(let i=0;i<14;i++){const x=-55+i*.8;c.beginPath();c.moveTo(X(x),Y(13));c.lineTo(X(x),Y(30));c.lineTo(X(x+6),Y(36));c.lineTo(X(x+6),Y(47));c.stroke()}
 const via=(x,y)=>{c.fillStyle='#8f8566';c.beginPath();c.arc(X(x),Y(y),.3*P,0,7);c.fill();c.fillStyle='#101317';c.beginPath();c.arc(X(x),Y(y),.13*P,0,7);c.fill()};
 for(let x=-64;x<=-16;x+=1.6){via(x,15);via(x,-15)}for(let y=-13;y<=13;y+=1.6){via(-66,y);via(-14,y)}
 c.strokeStyle='rgba(235,240,235,.7)';c.lineWidth=.22*P;
 [[-40,0,50,30],[-84,-12,9,50],[57,-45,78,9],[57,-8,78,9],[0,-28,15,15],[5,-48,30,8],[120,-6,26,84],[85,32,26,34]].forEach(([x,y,ww,hh])=>c.strokeRect(X(x-ww/2),Y(y+hh/2),ww*P,hh*P));
 c.fillStyle='rgba(235,240,235,.7)';c.font=`600 ${2*P}px system-ui,sans-serif`;
 [['CPU1',-64,17],['PL1',-90,22],['JDIMM1',20,-38],['JDIMM2',20,-1],['U12',-8,-19],['JBATT1',-12,-44],['JSSD1',108,40],['JWLAN1',73,49],['JEDP1',-62,46],['PBT1',-128,-8]].forEach(([s,x,y])=>c.fillText(s,X(x),Y(y)));
 c.font=`700 ${3*P}px system-ui,sans-serif`;c.fillText('MB-14X  REV 1.0',X(-86),Y(-47));
 holes.forEach(([x,y])=>{c.fillStyle='#c9b37a';c.beginPath();c.arc(X(x),Y(y),3.2*P,0,7);c.fill()})})}

function sodimm(o){const g=new T.Group(),W=69.6,Hh=30,t=1,k=o.k;
 const s=new T.Shape();s.moveTo(-W/2,0);s.lineTo(k-.6,0);s.lineTo(k-.6,2.8);s.absarc(k,2.8,.6,PI,0,true);s.lineTo(k+.6,0);s.lineTo(W/2,0);s.lineTo(W/2,19);s.absarc(W/2,20.2,1.2,-PI/2,PI/2,true);s.lineTo(W/2,Hh);s.lineTo(-W/2,Hh);s.lineTo(-W/2,21.4);s.absarc(-W/2,20.2,1.2,PI/2,-PI/2,true);s.lineTo(-W/2,0);
 const tx=cv(696,300,(c,w,h)=>{c.fillStyle=o.mask;c.fillRect(0,0,w,h);c.strokeStyle=o.trace;c.lineWidth=2.4;for(let x=-33;x<33;x+=1){if(Math.abs(x-k)<1.2)continue;c.beginPath();c.moveTo((x+W/2)*10,h-30);c.lineTo((x+W/2)*10,h-45-(Math.round(x)%2?8:0));c.stroke()}});
 tx.repeat.set(1/W,1/Hh);tx.offset.set(.5,0);
 const p=new T.Mesh(new T.ExtrudeGeometry(s,{depth:t,bevelEnabled:false,curveSegments:8}),[std({map:tx,roughness:.55}),std({color:o.edge})]);p.castShadow=p.receiveShadow=true;g.add(p);
 const im=new T.InstancedMesh(new T.BoxGeometry(.3,2.6,.03),gold,280),m4=new T.Matrix4();let n=0;for(let x=-W/2+1.6;x<W/2-1.4;x+=.5){if(Math.abs(x-k)<.9)continue;m4.makeTranslation(x,1.5,t+.016);im.setMatrixAt(n++,m4);m4.makeTranslation(x,1.5,-.016);im.setMatrixAt(n++,m4)}im.count=n;g.add(im);
 const ct=chipTex(o.mark,o.part);[-25,-8.5,8.5,25].forEach(x=>chip(g,x,18.5,10,11,.7,ct,t+.1));
 if(o.pmic){chip(g,-14,7,4,4,.5,null,t+.1);[-20,-8].forEach(x=>box(g,2.6,2.6,1.2,std({color:0x3b3d40,roughness:.75}),x,7,t+.6))}chip(g,14,7,2.5,2.5,.4,null,t+.1);
 const sk=plane(60,22,sticker(o.name,o.cap,o.cap2));sk.position.set(0,17,-.01);sk.rotation.y=PI;g.add(sk);
 const sl=plane(22,2.8,silk(o.silk),1);sl.position.set(20,27.6,t+.01);g.add(sl);const pl=[];for(let i=0;i<12;i++)pl.push([-26+i*4.7,4.5,0]);passives(g,pl,t);
 return g}
function wifi(){const g=new T.Group(),t=.8;const s=rrect(22,30,1,0,15);
 const p=new T.Mesh(new T.ExtrudeGeometry(s,{depth:t,bevelEnabled:false}),std({color:0x0b0c0e,roughness:.55}));p.castShadow=true;g.add(p);
 const im=new T.InstancedMesh(new T.BoxGeometry(.35,2.4,.03),gold,80),m4=new T.Matrix4();let n=0;for(let x=-10.2;x<10.3;x+=.5){if(Math.abs(x-4)<.8)continue;m4.makeTranslation(x,1.4,t+.016);im.setMatrixAt(n++,m4)}im.count=n;g.add(im);
 const sh=new T.Mesh(new T.ExtrudeGeometry(rrect(18,17,.8),{depth:1.4,bevelEnabled:true,bevelSize:.15,bevelThickness:.15,bevelSegments:2}),nickel);sh.position.set(0,13,t);sh.castShadow=true;g.add(sh);
 const sl=plane(14,4,cv(280,80,(c)=>{c.fillStyle='rgba(30,32,36,.6)';c.font='700 40px system-ui,sans-serif';c.fillText('Wi-Fi 6E',10,55)}),1);sl.position.set(0,13,t+1.72);g.add(sl);
 [-5,5].forEach((x,i)=>{cyl(g,1,1,gold,x,26.5,t);const cm=std({color:i?0x9a9ea5:0x1a1a1c,roughness:.5});
  const cur=new T.CatmullRomCurve3([new T.Vector3(x,26.5,t+1.2),new T.Vector3(x,29,t+2.4),new T.Vector3(x+(i?6:-8),36,3.2),new T.Vector3(x+(i?14:-20),48,3.6),new T.Vector3(x+(i?18:-30),62,3.8)]);
  const tb=new T.Mesh(new T.TubeGeometry(cur,48,.55,8),cm);tb.castShadow=true;g.add(tb)});
 return g}

function laptopMB(){const outer=new T.Group(),g=new T.Group();outer.add(g);g.position.z=-3;const t=1.2,z0=t;
 const holes=[[-120,-45],[-86,44],[0,46],[100,47],[144,44],[105,-46],[-70,20],[-10,20],[-70,-20],[-10,-20]];
 const s=new T.Shape();s.moveTo(-146,-52);s.lineTo(132,-52);s.lineTo(150,-34);s.lineTo(150,48);s.quadraticCurveTo(150,52,146,52);s.lineTo(-88,52);s.quadraticCurveTo(-92,52,-92,48);s.lineTo(-92,12);s.quadraticCurveTo(-92,8,-96,8);s.lineTo(-146,8);s.quadraticCurveTo(-150,8,-150,4);s.lineTo(-150,-48);s.quadraticCurveTo(-150,-52,-146,-52);
 holes.forEach(([x,y])=>{const h=new T.Path();h.absarc(x,y,1.7,0,2*PI,true);s.holes.push(h)});
 const tx=mbTex(holes);tx.repeat.set(1/300,1/104);tx.offset.set(.5,.5);
 const pcb=new T.Mesh(new T.ExtrudeGeometry(s,{depth:t,bevelEnabled:false,curveSegments:16}),[std({map:tx,roughness:.5}),std({color:0x1a1d22,roughness:.7})]);pcb.castShadow=pcb.receiveShadow=true;g.add(pcb);
 // CPU (BGA, bare dies)
 const sub=new T.Mesh(new T.ExtrudeGeometry(rrect(46,26,.8),{depth:.9,bevelEnabled:false}),std({color:0x1d4a35,roughness:.5}));sub.position.set(-40,0,z0);sub.castShadow=true;g.add(sub);
 const si=std({color:0x2c3446,metalness:.55,roughness:.1});
 chip(g,-47,0,15,11,.45,null,z0+.95,si);chip(g,-29,0,9,10,.45,null,z0+.95,si);
 const cp=[];for(let i=0;i<10;i++)cp.push([-60+i*2.2,10.5,0],[-60+i*2.2,-10.5,0]);for(let i=0;i<4;i++)cp.push([-21+i*1.5,8.8,1],[-21+i*1.5,-8.8,1]);passives(g,cp,z0+.9);
 // VRM
 const ch=std({color:0x3a3d42,roughness:.7,metalness:.25});[-30,-18,-6,6].forEach(y=>{const c=box(g,6.5,6.5,3.2,ch,-84,y,z0+1.6);void c;box(g,3.5,4.5,.9,chipSide,-76,y,z0+.45)});
 const vp=[];for(let i=0;i<10;i++)vp.push([-68,-14+i*3,1],[-90.5,-30+i*4,1]);passives(g,vp);
 for(let i=0;i<3;i++)box(g,7.3,4.3,2.8,std({color:0x161616,roughness:.4}),-48+i*9,-41,z0+1.4);
 // memory
 const slot=std({color:0x121315,roughness:.55});
 [[-45,0],[-8,0]].forEach(([y,full])=>{box(g,74,6.5,4,slot,57,y,z0+2);box(g,66,1,.12,gold,57,y,z0+4.06);
  [20,94].forEach(x=>box(g,2.6,10,4.6,nickel,x,y+(full?21:16),z0+2.3))});
 // SSD + Wi-Fi
 box(g,23,5,4,slot,120,-47,z0+2);cyl(g,1.6,3.4,nickel,120,35.4,z0,16);
 box(g,23,5,4,slot,85,15.5,z0+2);cyl(g,1.5,3,nickel,85,45.6,z0,16);
 // chips
 chip(g,0,-28,12,12,.8,chipTex('EC','KB9058'),z0+.1);chip(g,5,-8,5,6,.8,chipTex('SPI','25Q256'),z0+.1);chip(g,103,-5,5,5,.6,null,z0+.1);chip(g,102,10,9,9,.7,chipTex('TBT','USB4'),z0+.1);chip(g,-30,-35,5,5,.6,null,z0+.1);
 const xt=new T.Mesh(new T.ExtrudeGeometry(rrect(6,2.6,1.2),{depth:.9,bevelEnabled:true,bevelSize:.2,bevelThickness:.2}),nickel);xt.position.set(-5,18,z0);g.add(xt);
 const mp=[];for(let i=0;i<12;i++)mp.push([-4+i*1.6,-36,0],[96+i*.0,-12+i*1.8,1]);for(let i=0;i<8;i++)mp.push([8+i*2,4,0],[-4+i*2,30,0]);passives(g,mp);
 // connectors
 box(g,28,6,3,std({color:0xe7e2d3,roughness:.6}),5,-48,z0+1.5);for(let i=0;i<12;i++)box(g,.8,1.2,.2,gold,-6+i*2,-50.4,z0+3.05);
 box(g,28,4.5,2.2,slot,-45,48.5,z0+1.1);box(g,26,.8,.15,gold,-45,47.5,z0+2.25);
 box(g,24,4.5,1.6,std({color:0xf0ede4,roughness:.6}),35,46,z0+.8);box(g,24,1.6,.6,std({color:0x2a2420}),35,47.4,z0+1.9);
 box(g,14,4,1.6,std({color:0xf0ede4,roughness:.6}),-100,-46,z0+.8);box(g,14,1.4,.6,std({color:0x2a2420}),-100,-44.8,z0+1.9);
 box(g,6,3,3,std({color:0xf0ede4,roughness:.6}),-84,18,z0+1.5);box(g,4,2.6,2.6,std({color:0xf0ede4,roughness:.6}),-100,-30,z0+1.3);
 // CMOS battery
 cyl(g,9.5,3,std({color:0xe8b21c,roughness:.45,metalness:.1}),-115,-22,z0);const cb=cyl(g,8.6,.2,nickel,-115,-22,z0+3);void cb;
 const lab=plane(16,8,sticker('MB 14X','SN 2645 A091','')),zz=z0+.02;lab.position.set(55,34,zz);g.add(lab);
 // ports
 const pz=z0+1.9;
 usbC(g,-150.4,-40,pz,-1);usbC(g,-150.4,-27,pz,-1);hdmi(g,-150.4,-11,pz+.4,-1);
 usbA(g,150.4,-18,pz+1,1);jack(g,150.4,0,pz+.6,1);usbC(g,150.4,17,pz,1);usbC(g,150.4,31,pz,1);
 laptopDetails(g,z0);
 const cool=coolAssembly(z0);
 cool.visible=false;g.add(cool);
 outer.userData={acc:cool,size:[300,112]};return outer}

/* ---------- small soldered details for motherboards ---------- */
const mbD={cap:std({map:brushed('#b9bec5'),metalness:.85,roughness:.3}),capTop:null,chk:std({color:0x3b3e44,roughness:.55,metalness:.3}),blk:std({color:0x101113,roughness:.45}),wht:std({color:0xf0ede4,roughness:.6}),blu:std({color:0x1f5fd0,roughness:.5}),ylw:std({color:0x2a2b2e,roughness:.5}),mlcc:std({color:0x8a7454,roughness:.55}),res:std({color:0x15161a,roughness:.5}),pad:std({color:0xd9c27a,metalness:.9,roughness:.35})};
function mbCapTop(){if(!mbD.capTop)mbD.capTop=cv(128,128,(c,w,h)=>{c.fillStyle='#c6cbd1';c.fillRect(0,0,w,h);c.fillStyle='#5b2f8f';c.beginPath();c.moveTo(0,0);c.lineTo(w,0);c.lineTo(w,26);c.lineTo(0,26);c.fill();c.strokeStyle='rgba(40,44,50,.6)';c.lineWidth=5;c.beginPath();c.moveTo(30,64);c.lineTo(98,64);c.moveTo(64,30);c.lineTo(64,98);c.stroke()});return mbD.capTop}
function solidCaps(g,list,z,r,h){const geo=new T.CylinderGeometry(r,r,h,20);geo.rotateX(PI/2);const m=new T.InstancedMesh(geo,[mbD.cap,std({map:mbCapTop(),metalness:.7,roughness:.35}),mbD.cap],list.length),M=new T.Matrix4();list.forEach(([x,y],i)=>{M.makeTranslation(x,y,z+h/2);m.setMatrixAt(i,M)});m.castShadow=true;g.add(m);
 const bs=new T.InstancedMesh(new T.BoxGeometry(r*2.1,r*2.1,.5),mbD.blk,list.length);list.forEach(([x,y],i)=>{M.makeTranslation(x,y,z+.25);bs.setMatrixAt(i,M)});g.add(bs)}
function chokes(g,list,z,s,hh,label){const tx=cv(128,128,(c,w,h)=>{c.fillStyle='#3b3e44';c.fillRect(0,0,w,h);c.fillStyle='rgba(230,232,235,.75)';c.textAlign='center';c.font='700 40px monospace';c.fillText(label||'R22',w/2,78)});
 const m=new T.InstancedMesh(new T.BoxGeometry(s,s,hh),[mbD.chk,mbD.chk,mbD.chk,mbD.chk,std({map:tx,roughness:.55,metalness:.3}),mbD.chk],list.length),M=new T.Matrix4();list.forEach(([x,y],i)=>{M.makeTranslation(x,y,z+hh/2);m.setMatrixAt(i,M)});m.castShadow=true;g.add(m)}
function smd(g,list,z,sx,sy,sz,mat){const body=new T.InstancedMesh(new T.BoxGeometry(sx,sy,sz),mat,list.length),ends=new T.InstancedMesh(new T.BoxGeometry(sx*.22,sy*1.02,sz*1.02),tin,list.length*2),M=new T.Matrix4(),q=new T.Quaternion(),s=new T.Vector3(1,1,1),p=new T.Vector3(),ax=new T.Vector3(0,0,1);
 list.forEach(([x,y,r],i)=>{q.setFromAxisAngle(ax,r?PI/2:0);M.compose(p.set(x,y,z+sz/2),q,s);body.setMatrixAt(i,M);const dx=r?0:sx*.4,dy=r?sx*.4:0;M.compose(p.set(x-dx,y-dy,z+sz/2),q,s);ends.setMatrixAt(i*2,M);M.compose(p.set(x+dx,y+dy,z+sz/2),q,s);ends.setMatrixAt(i*2+1,M)});g.add(body,ends)}
function soic(g,x,y,z,w,h,n,a,b,rot){const grp=new T.Group();grp.position.set(x,y,z);grp.rotation.z=rot?PI/2:0;g.add(grp);chip(grp,0,0,w,h,.9,chipTex(a,b||''),.25);
 const lg=new T.InstancedMesh(new T.BoxGeometry(.45,1.4,.25),tin,n*2),M=new T.Matrix4(),sp=(w-1.2)/(n-1||1);for(let i=0;i<n;i++){M.makeTranslation(-w/2+.6+i*sp,h/2+.5,.35);lg.setMatrixAt(i*2,M);M.makeTranslation(-w/2+.6+i*sp,-h/2-.5,.35);lg.setMatrixAt(i*2+1,M)}grp.add(lg)}
function pinHdr(g,x,y,z,cols,rows,opt){opt=opt||{};const p=2.54,W=cols*p,H=rows*p;
 if(opt.shroud){const sh=new T.Shape(),o=rrect(W+2.4,H+2.4,.4);o.holes.push(rrect(W+.6,H+.6,.2));const m=new T.Mesh(new T.ExtrudeGeometry(o,{depth:8.6,bevelEnabled:false}),opt.mat||mbD.blk);m.position.set(x,y,z);m.castShadow=true;g.add(m);box(g,4,1.2,8.6,opt.mat||mbD.blk,x,y-H/2-1.6,z+4.3);void sh}
 box(g,W,H,2.5,opt.base||mbD.blk,x,y,z+1.25);
 const pins=new T.InstancedMesh(new T.BoxGeometry(.64,.64,6),gold,cols*rows),M=new T.Matrix4();let k=0;for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){if(opt.skip&&opt.skip(i,j)){M.makeScale(0,0,0)}else M.makeTranslation(x-W/2+p/2+i*p,y-H/2+p/2+j*p,z+3.5);pins.setMatrixAt(k++,M)}g.add(pins)}
function fanHdr(g,x,y,z,rot){const grp=new T.Group();grp.position.set(x,y,z);grp.rotation.z=rot||0;g.add(grp);box(grp,10.4,5,6,mbD.wht,0,0,3);box(grp,9.4,1,5,mbD.wht,0,3,2.5);
 const pins=new T.InstancedMesh(new T.BoxGeometry(.64,.64,6),gold,4),M=new T.Matrix4();for(let i=0;i<4;i++){M.makeTranslation(-3.81+i*2.54,0,4);pins.setMatrixAt(i,M)}grp.add(pins)}
function testPads(g,list,z){const m=new T.InstancedMesh(new T.CylinderGeometry(.55,.55,.06,10).rotateX(PI/2),mbD.pad,list.length),M=new T.Matrix4();list.forEach(([x,y],i)=>{M.makeTranslation(x,y,z+.03);m.setMatrixAt(i,M)});g.add(m)}
function smdLeds(g,list,z){list.forEach(([x,y,c])=>box(g,1.6,.8,.6,std({color:c,emissive:c,emissiveIntensity:.9}),x,y,z+.3))}
function freeScatter(n,x0,x1,y0,y1,occ,rot){const out=[];let tries=0;while(out.length<n&&tries<n*30){tries++;const x=x0+Math.random()*(x1-x0),y=y0+Math.random()*(y1-y0);if(occ.some(([cx,cy,w,h])=>Math.abs(x-cx)<w/2+1&&Math.abs(y-cy)<h/2+1))continue;out.push([x,y,rot==null?(Math.random()<.5?1:0):rot])}return out}
function mosfets(g,list,z){list.forEach(([x,y])=>{box(g,5,6,1,chipSide,x,y,z+.5);box(g,4,1.2,.3,tin,x,y+3.4,z+.15)})}
function atxDetails(g,z0){
 // VRM: chokes + MOSFETs + solid caps around the socket
 chokes(g,[-64,-54,-44,-34,-24,-14,-4].map(x=>[x,85]),z0,7.4,5.2,'R22');
 chokes(g,[25,35,45,55,65].map(y=>[-71.5,y]),z0,7.4,5.2,'R22');
 mosfets(g,[-64,-54,-44,-34,-24,-14,-4].map(x=>[x,78.3]),z0);
 solidCaps(g,[[-8,30],[-8,37],[-8,44],[-8,51],[-8,58],[-8,65],[-1,30],[-1,37],[-1,44],[-1,51]],z0,2.6,7.5);
 solidCaps(g,[[-64,15],[-57,15],[-50,15],[-43,15],[-36,15],[-29,15]],z0,2.6,7.5);
 solidCaps(g,[[136,96],[136,103],[136,110],[126,110],[118,110],[100,96],[110,96]],z0,3.1,9);
 chokes(g,[[118,96],[126,96]],z0,6,4.5,'1R0');
 solidCaps(g,[[78,-20],[85,-20],[78,-28],[70,-108],[77,-108],[84,-108]],z0,2.6,7.5);
 // headers: front panel, USB 2.0 x2, USB 3.0, front audio, TPM, fans, CLR_CMOS
 pinHdr(g,-104,-116,z0,5,2,{skip:(i,j)=>i===4&&j===1});pinHdr(g,-36,-116,z0,5,2,{skip:(i,j)=>i===4&&j===1});pinHdr(g,-14,-116,z0,5,2,{skip:(i,j)=>i===4&&j===1});
 pinHdr(g,146,-82,z0,2,10,{shroud:true,mat:mbD.blu,base:mbD.blu,skip:(i,j)=>i===1&&j===9});
 pinHdr(g,44,-116,z0,7,2,{skip:(i,j)=>i===6&&j===0});
 fanHdr(g,126,-116,z0);fanHdr(g,146,112,z0,PI/2);fanHdr(g,-150+8,-60,z0,PI/2);
 pinHdr(g,116,-42,z0,2,1);
 // chips: LAN, audio codec, clock, TPM, power ICs, crystals
 chip(g,-122,-14,8,8,.8,chipTex('LAN','2.5G'),z0+.1);chip(g,-128,-98,7,7,.8,chipTex('HDA','codec'),z0+.1);
 soic(g,20,-38,z0,5,4,4,'CLK','',0);soic(g,-120,-60,z0,6,5,5,'TPM','2.0',1);soic(g,88,-6,z0,5,4,4,'5V','',0);
 [[-114,-4],[14,-30],[60,-92]].forEach(([x,y])=>{const xt=new T.Mesh(new T.ExtrudeGeometry(rrect(6,2.6,1.2),{depth:.9,bevelEnabled:true,bevelSize:.2,bevelThickness:.2}),nickel);xt.position.set(x,y,z0);g.add(xt)});
 // debug LEDs
 smdLeds(g,[[74,117,0xff3030],[78,117,0xffb020],[82,117,0xffffff],[86,117,0x2bd86a]],z0);
 // scattered SMD parts, kept off the large components
 const occ=[[-40,48,48,56],[-34,101,78,18],[-87,48,16,72],[-121,59,36,120],[45.5,43,40,140],[146,55,12,56],[-95,116,22,10],[-66,-40,92,12],[-66,-100,92,12],[-98,-70,28,12],[-55,-15,84,26],[30,-72,84,26],[100,-75,58,58],[146,-22,14,40],[100,-28,22,22],[-128,-110,26,16],[-130,-91,26,16],[60,-104,10,10],[-2,-50,12,12],[-34,84,74,10],[-71.5,45,9,50],[-4,47,14,42],[-46,15,40,7],[124,104,30,20],[146,-82,8,28],[22,-116,60,8],[-104,-116,16,8],[126,-116,12,8],[-122,-14,10,10],[-120,-60,10,10],[20,-38,8,8],[88,-6,8,8],[80,-24,12,14]];
 const rw=(x,y,n,dx,dy,r)=>Array.from({length:n},(_,i)=>[x+i*dx,y+i*dy,r]);void occ;
 smd(g,[...rw(-128,-8,5,2.4,0,1),...rw(-131,-92,4,2.4,0,1),...rw(-8,-43,5,2.4,0,1),...rw(54,-98,5,2.4,0,1),...rw(14,-44,4,2.4,0,1)],z0,1.6,.8,.5,mbD.mlcc);
 smd(g,[...rw(-130,-20,4,0,2.4,0),...rw(5,-54,4,0,2.4,0),...rw(-125,-66,4,2.4,0,1)],z0,1.6,.8,.45,mbD.res);
 testPads(g,[...rw(30,-32,6,3,0),...rw(-118,-30,4,3,0)],z0)}
function laptopDetails(g,z0){
 // tantalum/polymer caps near the CPU and memory, small chokes
 smd(g,[[-60,17,0],[-53,17,0],[-46,17,0],[-39,17,0],[-60,-17,0],[-53,-17,0],[-24,17,0]],z0,3.5,2.8,1.5,std({color:0x16171a,roughness:.4}));
 chokes(g,[[112,-28],[112,-20],[-6,-40]],z0,5,3,'1R0');
 // audio codec under a shield, charger IC, extra controllers
 const sh=new T.Mesh(new T.ExtrudeGeometry(rrect(16,12,.8),{depth:1.4,bevelEnabled:false}),std({map:brushed('#c9cdd2'),metalness:.9,roughness:.3}));sh.position.set(124,28,z0);sh.castShadow=true;g.add(sh);
 chip(g,124,8,6,6,.7,chipTex('HDA','codec'),z0+.1);chip(g,-118,-42,6,6,.7,chipTex('CHG','PD'),z0+.1);soic(g,22,-16,z0,4.4,3.6,4,'25Q','',0);chip(g,30,30,5,5,.6,chipTex('PMIC',''),z0+.1);
 // extra FPC (ZIF) connectors: touchpad + speakers
 [[125,-26,12],[-125,-6,10]].forEach(([x,y,w])=>{box(g,w,3.2,1.4,mbD.blk,x,y,z0+.7);box(g,w-1,.7,.3,gold,x,y-1.2,z0+1.55);box(g,w,1.2,.5,std({color:0x3a3d44,roughness:.4}),x,y+1.4,z0+1.65)});
 // status LEDs + test points + scattered SMD
 smdLeds(g,[[-142,-49,0xffffff],[146,-49,0x2bd86a]],z0);
 const occ=[[-40,0,48,28],[-84,-12,10,46],[-76,-12,6,42],[-39,-41,28,7],[57,-45,78,8],[57,-8,78,8],[20,-26,5,30],[94,-26,5,30],[120,-47,26,7],[120,35,4,4],[85,15.5,26,7],[85,45.6,4,4],[0,-28,14,14],[5,-8,7,8],[103,-5,7,7],[102,10,11,11],[-30,-35,7,7],[-5,18,8,4],[5,-48,30,8],[-45,48.5,30,6],[35,46,26,6],[-100,-46,16,6],[-84,18,8,5],[-100,-30,6,5],[-115,-22,22,22],[55,34,18,10],[-150,-25,10,50],[150,10,12,60],[-55,17,24,5],[112,-24,7,14],[-6,-40,7,7],[124,28,18,14],[124,8,8,8],[-118,-42,8,8],[22,-16,8,8],[30,30,7,7],[125,-26,14,6],[-125,-6,12,6],[-120,30,60,50]];
 const rw=(x,y,n,dx,dy,r)=>Array.from({length:n},(_,i)=>[x+i*dx,y+i*dy,r]);void occ;
 smd(g,[...rw(118,14,4,2,0,1),...rw(-123,-48,4,2,0,1),...rw(17,-21,4,2,0,1),...rw(26,25,4,2,0,1)],z0,1.2,.6,.4,mbD.mlcc);
 smd(g,[...rw(130,4,4,0,2,0),...rw(-112,-46,3,0,2,0)],z0,1.2,.6,.35,mbD.res);
 testPads(g,[...rw(40,-30,5,2.6,0),...rw(-20,-44,4,2.6,0)],z0)}
/* ---------- more components ---------- */
const hexTex=(w,h,col)=>cv(w,h,(c)=>{c.fillStyle=col;c.fillRect(0,0,w,h);c.fillStyle='#030304';const r=9;for(let y=0,row=0;y<h+r;y+=r*1.6,row++)for(let x=(row%2)*r*.9;x<w+r;x+=r*1.8){c.beginPath();for(let i=0;i<6;i++){const a=PI/6+i*PI/3;c.lineTo(x+Math.cos(a)*r*.78,y+Math.sin(a)*r*.78)}c.fill()}});
function facePlane(g,w,h,map,x,y,z,face){const m=plane(w,h,map);if(face==='-y')m.rotation.x=PI/2;if(face==='+y')m.rotation.x=-PI/2;if(face==='+x'){m.rotation.y=PI/2}if(face==='-x'){m.rotation.y=-PI/2}m.position.set(x,y,z);g.add(m);return m}

function psu(){const outer=new T.Group(),g=new T.Group();outer.add(g);const W=150,Dp=140,Hz=86;g.position.z=-Hz/2;
 const body=std({color:0x17181b,metalness:.55,roughness:.5}),inner=std({color:0x09090a,roughness:.9});
 const sh=rrect(W,Dp,4),fh=new T.Path();fh.absarc(0,4,61,0,2*PI,true);sh.holes.push(fh);
 const b=new T.Mesh(new T.ExtrudeGeometry(sh,{depth:Hz-2,bevelEnabled:true,bevelSize:1,bevelThickness:1,bevelSegments:3,curveSegments:96}),body);b.position.z=1;b.castShadow=b.receiveShadow=true;g.add(b);
 const fl=new T.Mesh(new T.ExtrudeGeometry(rrect(W-2,Dp-2,3),{depth:1.5,bevelEnabled:false}),inner);fl.position.z=.4;g.add(fl);
 const bm=std({color:0x1d1f23,roughness:.45}),R=57;
 const bs=new T.Shape();bs.moveTo(18,-8);bs.quadraticCurveTo(38,-20,R,-14);bs.quadraticCurveTo(R+.6,0,R-1,11);bs.quadraticCurveTo(38,8,18,7);bs.lineTo(18,-8);
 const bg=new T.ExtrudeGeometry(bs,{depth:1.1,bevelEnabled:true,bevelSize:.3,bevelThickness:.3,bevelSegments:2,curveSegments:12});
 const rot=new T.Group();rot.position.set(0,4,Hz-14);g.add(rot);
 for(let i=0;i<9;i++){const pv=new T.Group();pv.rotation.z=i*2*PI/9;const m=new T.Mesh(bg,bm);m.rotation.x=.5;pv.add(m);rot.add(pv)}
 cyl(rot,18,12,bm,0,0,-6,48);const cap=new T.Mesh(new T.CircleGeometry(17.5,48),std({map:cv(256,256,(c)=>{c.fillStyle='#15161a';c.fillRect(0,0,256,256);c.strokeStyle='#ff4f00';c.lineWidth=10;c.beginPath();c.arc(128,128,100,0,7);c.stroke()}),roughness:.5}));cap.position.z=6.05;rot.add(cap);
 const gm=std({color:0x2b2d31,metalness:.85,roughness:.35});
 [20,29,38,47,56].forEach(r=>{const t=new T.Mesh(new T.TorusGeometry(r,.7,8,120),gm);t.position.set(0,4,Hz+.1);g.add(t)});
 for(let i=0;i<6;i++){const sb=box(g,42,1.6,1.4,gm,0,4,Hz+.1);sb.geometry.translate(21+16,0,0);sb.rotation.z=i*PI/3}
 const ring=new T.Mesh(new T.TorusGeometry(61.3,.55,8,140),std({color:0xff4f00,emissive:0xff4f00,emissiveIntensity:.7}));ring.position.set(0,4,Hz);g.add(ring);
 facePlane(g,W-8,Hz-10,hexTex(740,380,'#1c1d21'),0,-Dp/2-1.08,Hz/2,'-y');
 const ig=new T.Group();ig.position.set(-46,-Dp/2,Hz/2+14);ig.rotation.z=PI/2;g.add(ig);
 shell(ig,()=>P2([[9.5,-12],[9.5,12],[-6,12],[-9.5,8.5],[-9.5,-8.5],[-6,-12]]),()=>P2([[7.5,-9.5],[7.5,9.5],[-4.5,9.5],[-7.5,6.5],[-7.5,-6.5],[-4.5,-9.5]]),9,plast,-9.4,0,0,-1);
 [[0,3.5,1.2,3.6],[-6.5,-2.5,3.6,1.2],[6.5,-2.5,3.6,1.2]].forEach(([y,z,w,h])=>box(ig,5,w,h,nickel,-4.4,y,z));
 box(g,13,3,20,std({color:0x111214,roughness:.4}),-14,-Dp/2-1.4,Hz/2+14);box(g,11,1,8,std({color:0xff4f00,emissive:0xff4f00,emissiveIntensity:.3}),-14,-Dp/2-3,Hz/2+18);
 facePlane(g,W-10,Hz-14,cv(700,360,(c,w,h)=>{c.fillStyle='#121316';c.fillRect(0,0,w,h);c.fillStyle='rgba(255,255,255,.7)';c.font='600 20px system-ui,sans-serif';
  const sk=[['CPU',40,40,2],['PCIe',220,40,3],['SATA',40,210,3],['24-pin',480,40,1]];sk.forEach(([t,x,y,n])=>{c.fillText(t,x,y-10);for(let i=0;i<n;i++){c.fillStyle='#050506';c.fillRect(x+i*62,y,54,i>=0&&t==='24-pin'?220:110);c.fillStyle='#2a2b2f';for(let a=0;a<2;a++)for(let b2=0;b2<(t==='24-pin'?12:4);b2++)c.fillRect(x+i*62+6+a*24,y+6+b2*17,18,13);c.fillStyle='rgba(255,255,255,.7)'}})}),0,Dp/2+1.08,Hz/2,'+y').rotation.z=PI;
 facePlane(g,118,64,cv(1180,640,(c,w,h)=>{c.fillStyle='#ececea';c.fillRect(0,0,w,h);c.fillStyle='#111';c.fillRect(0,0,w,110);c.fillStyle='#fff';c.font='800 70px system-ui,sans-serif';c.fillText('750 W',40,82);c.fillStyle='#ff4f00';c.fillRect(w-330,25,290,60);c.fillStyle='#fff';c.font='700 34px system-ui,sans-serif';c.fillText('80 PLUS GOLD',w-312,67);
  c.fillStyle='#111';c.font='500 30px system-ui,sans-serif';c.fillText('AC INPUT 100-240V~ 10-5A 50/60Hz',40,170);
  const rows=[['DC OUTPUT','+3.3V','+5V','+12V','-12V','+5Vsb'],['MAX','20A','20A','62.5A','0.3A','3A']];rows.forEach((r,i)=>r.forEach((v,j)=>{c.strokeRect(40+j*180,210+i*60,180,60);c.fillText(v,52+j*180,250+i*60)}));
  for(let i=0;i<110;i++)c.fillRect(40+i*6,420,(i*13)%5?2:4,120);c.lineWidth=4;c.strokeRect(780,420,120,120);c.font='700 36px system-ui,sans-serif';c.fillText('CE',940,500)}),W/2+1.08,0,Hz/2,'+x').rotation.z=PI/2;
 outer.userData={acc:new T.Group(),size:[W,Dp]};return outer}

function cooler(){const outer=new T.Group(),g=new T.Group();outer.add(g);
 const al=std({color:0xc5c9ce,metalness:.9,roughness:.3}),cu=std({color:0xc87a45,metalness:1,roughness:.25});
 const fi=new T.InstancedMesh(new T.BoxGeometry(125,.45,52),al,62),m4=new T.Matrix4();for(let i=0;i<62;i++){m4.makeTranslation(0,-46+i*2,0);fi.setMatrixAt(i,m4)}fi.castShadow=fi.receiveShadow=true;g.add(fi);
 for(let i=0;i<4;i++){const a=14+i*10,z=-9+i*6;const pts=[[-a,79],[-a,-48],[-a*.8,-66],[-a*.35,-74],[a*.35,-74],[a*.8,-66],[a,-48],[a,79]].map(([x,y])=>new T.Vector3(x,y,z));
  const p=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),120,3,14),cu);p.castShadow=true;g.add(p)}
 const base=new T.Mesh(new T.ExtrudeGeometry(rrect(40,40,2),{depth:6,bevelEnabled:true,bevelSize:.4,bevelThickness:.4,bevelSegments:2}),cu);base.rotation.x=PI/2;base.position.set(0,-76,0);base.castShadow=true;g.add(base);
 box(g,92,3,12,std({color:0x1a1b1f,metalness:.6,roughness:.4}),0,-68,0);[-42,42].forEach(x=>{cyl(g,2.6,2,nickel,x,-66.5,-1,20).rotation.x=0});
 const topc=new T.Mesh(new T.ExtrudeGeometry(rrect(128,54,4),{depth:3,bevelEnabled:true,bevelSize:.6,bevelThickness:.6,bevelSegments:3}),std({color:0x16171a,metalness:.5,roughness:.4}));topc.rotation.x=-PI/2;topc.position.set(0,77,0);topc.castShadow=true;g.add(topc);
 box(g,110,.6,1,std({color:0xff4f00,emissive:0xff4f00,emissiveIntensity:.7}),0,80.7,0);
 const f=caseFan();f.position.set(0,16,26+13.4);g.add(f);
 outer.userData={acc:new T.Group(),size:[130,168]};return outer}

function ssdSata(){const outer=new T.Group(),g=new T.Group();outer.add(g);const W=100,D=69.85,Z=7;g.position.z=-Z/2;
 const b=new T.Mesh(new T.ExtrudeGeometry(rrect(W,D,3),{depth:Z-1,bevelEnabled:true,bevelSize:.5,bevelThickness:.5,bevelSegments:3}),std({map:brushed('#3a3d43'),metalness:.8,roughness:.4}));b.position.z=.5;b.castShadow=b.receiveShadow=true;g.add(b);
 const lab=plane(90,60,cv(900,600,(c,w,h)=>{const gr=c.createLinearGradient(0,0,w,h);gr.addColorStop(0,'#1c1e23');gr.addColorStop(1,'#0e0f12');c.fillStyle=gr;c.fillRect(0,0,w,h);
  c.fillStyle='#ff4f00';c.beginPath();c.moveTo(w*.62,0);c.lineTo(w,0);c.lineTo(w,h);c.lineTo(w*.42,h);c.fill();
  c.fillStyle='#fff';c.font='800 130px system-ui,sans-serif';c.fillText('1 TB',50,200);c.font='600 44px system-ui,sans-serif';c.fillText('SSD  2.5"',50,280);
  c.fillStyle='rgba(255,255,255,.7)';c.font='500 32px system-ui,sans-serif';c.fillText('SATA III  6 Gb/s',50,380);c.fillText('Read 560 MB/s',50,430);c.fillText('Write 530 MB/s',50,480)}));
 lab.position.z=Z+.52;g.add(lab);
 const bt=plane(80,50,sticker('SSD 2.5" 1TB','SATA III  5V 1.4A','S/N 2645 SS91'));bt.rotation.y=PI;bt.position.z=-.02;g.add(bt);
 const blk=std({color:0x111214,roughness:.55});
 sata(g,W/2+3.6,19,3.2,15,7,1);sata(g,W/2+3.6,-6,3.2,22,15,1);
 [[-1,1],[1,1],[-1,-1],[1,-1]].forEach(([a,s2])=>{const m=new T.Mesh(new T.CylinderGeometry(1.4,1.4,.3,16),hole);m.position.set(a*(W/2-14),s2*(D/2+.05),3.2);g.add(m)});
 outer.userData={acc:new T.Group(),size:[W,D]};return outer}

function soundCard(){const outer=new T.Group(),g=new T.Group();outer.add(g);g.position.set(-15,-56,-8);
 const o={xa:-60,xb:100,h:92,x0:-20,tl:25,key:-8.4,mask:'#0b0c0e',trace:'rgba(140,145,155,.3)',via:'#c9b37a',edge:0x15161a};cardPcb(g,o);const z=1.6;
 const sh=new T.Shape();[[-56,12],[36,12],[44,20],[44,86],[-56,86]].forEach(([x,y],i)=>i?sh.lineTo(x,y):sh.moveTo(x,y));
 const shield=new T.Mesh(new T.ExtrudeGeometry(sh,{depth:7,bevelEnabled:true,bevelSize:.5,bevelThickness:.5,bevelSegments:3}),std({map:brushed('#2a2c31'),metalness:.85,roughness:.35}));shield.position.z=z;shield.castShadow=true;g.add(shield);
 const ac=std({color:0xff4f00,emissive:0xff4f00,emissiveIntensity:.7});box(g,94,.8,.4,ac,-6,82,z+7.7);box(g,.8,58,.4,ac,40.5,50,z+7.7);
 chip(g,64,52,12,12,.8,chipTex('DSP','HD AUDIO'),z+.1);chip(g,64,30,5,4,.6,null,z+.1);chip(g,78,30,5,4,.6,null,z+.1);
 const gc=std({color:0xc9a44a,metalness:.6,roughness:.35}),kc=std({color:0x151515,roughness:.4});
 [[52,74,gc],[60,74,gc],[68,74,kc],[76,74,kc],[84,74,gc],[90,48,kc],[90,60,kc]].forEach(([x,y,m])=>{cyl(g,3,7.5,m,x,y,z,24);cyl(g,2.4,.15,nickel,x,y,z+7.5,24)});
 for(let i=0;i<9;i++)for(let j=0;j<2;j++)box(g,.6,.6,6,gold,80+i*2.54-10,86+j*2.54-2,z+3);box(g,24,6,2.5,std({color:0x111111}),80,85,z+1.25);
 const pl=[];for(let i=0;i<8;i++)pl.push([52+i*4,40,0],[52+i*4,20,0]);passives(g,pl,z);
 const cols=[0x37b34a,0xe56ba8,0x3b82f6,0xff8a1f,0x1d1d1f];
 bracket(g,-61.5,-4,116,-1,18,null,cols.map((c,i)=>cutC(14+i*13,z+5,3.4)).concat([cutR(82,z+5,8.2,7.2,.6)]));
 cols.forEach((col,i)=>jack(g,-62.05,14+i*13,z+5,-1,col));
 shell(g,()=>rrect(7,8,.6),()=>rrect(4.4,4.4,.4),8,plast,-62.05,82,z+5,-1);box(g,.2,3.6,3.6,std({color:0x3a0606,emissive:0x5a0808,emissiveIntensity:.6}),-62.05+7.3,82,z+5);
 outer.userData={acc:new T.Group(),size:[168,125]};return outer}

function battery(){const outer=new T.Group(),g=new T.Group();outer.add(g);const W=230,D=78,Z=7;g.position.z=-Z/2;
 const fr=new T.Mesh(new T.ExtrudeGeometry(rrect(W,D,4),{depth:Z-1,bevelEnabled:true,bevelSize:.6,bevelThickness:.6,bevelSegments:3}),std({color:0x121315,roughness:.7}));fr.position.z=.6;fr.castShadow=fr.receiveShadow=true;g.add(fr);
 const cell=std({color:0x1a1d22,roughness:.28,metalness:.2});
 [-84,-28,28,84].forEach(x=>{const c=new T.Mesh(new T.ExtrudeGeometry(rrect(52,68,4),{depth:.3,bevelEnabled:true,bevelSize:.8,bevelThickness:.5,bevelSegments:4}),cell);c.position.set(x,0,Z+.1);c.castShadow=true;g.add(c)});
 const lab=plane(150,46,cv(1500,460,(c,w,h)=>{c.fillStyle='#d9dcdf';c.fillRect(0,0,w,h);c.fillStyle='#111';c.font='800 70px system-ui,sans-serif';c.fillText('Li-ion  56 Wh',40,100);
  c.font='500 36px system-ui,sans-serif';c.fillText('11.55 V  ⎓  4850 mAh   3-cell',40,170);c.fillText('Rechargeable Li-ion battery pack',40,225);
  c.fillStyle='#ff4f00';c.beginPath();c.moveTo(1180,60);c.lineTo(1260,200);c.lineTo(1100,200);c.fill();c.fillStyle='#111';c.font='800 90px system-ui,sans-serif';c.fillText('!',1165,185);
  c.lineWidth=6;c.strokeRect(1300,70,120,130);c.beginPath();c.moveTo(1290,60);c.lineTo(1430,210);c.stroke();
  for(let i=0;i<160;i++)c.fillRect(40+i*6,300,(i*13)%5?2:4,110);c.font='28px monospace';c.fillText('S/N BT2645A0918',1040,400)}));lab.position.set(-14,0,Z+.95);g.add(lab);
 box(g,16,40,1.2,std({color:0x0c5a3a,roughness:.5}),W/2-12,8,Z+.6);
 const kap=std({color:0xb8742a,roughness:.4,metalness:.2});box(g,30,7,.3,kap,W/2+8,14,Z-.2);box(g,9,9,3.2,std({color:0x111214}),W/2+26,14,Z-.2);box(g,6,.5,.2,gold,W/2+26,9.4,Z-.2);
 [[-1,24],[-1,-24],[1,-28]].forEach(([a,y])=>{const t=new T.Mesh(new T.ExtrudeGeometry(rrect(12,10,2.5),{depth:.6,bevelEnabled:false}),nickel);t.position.set(a*(W/2+3),y,.6);g.add(t);cyl(g,1.8,.7,hole,a*(W/2+5),y,.6,16)});
 outer.userData={acc:new T.Group(),size:[W+40,D]};return outer}

function dvd(){const outer=new T.Group(),g=new T.Group();outer.add(g);const W=128,D=127,Z=9.5;g.position.z=-Z/2;
 box(g,W,D,8.3,std({color:0x141517,roughness:.6}),0,0,4.15);
 const st=new T.Mesh(new T.ExtrudeGeometry(rrect(W-1,D-2,2),{depth:.6,bevelEnabled:true,bevelSize:.3,bevelThickness:.3,bevelSegments:2}),std({map:brushed('#b8bcc2'),metalness:.9,roughness:.35}));st.position.z=8.3;st.castShadow=true;g.add(st);
 const rs=new T.Shape();rs.absarc(0,0,24,0,2*PI,false);const rh=new T.Path();rh.absarc(0,0,20,0,2*PI,true);rs.holes.push(rh);
 const emb=new T.Mesh(new T.ExtrudeGeometry(rs,{depth:.2,bevelEnabled:true,bevelSize:.4,bevelThickness:.3,bevelSegments:3,curveSegments:64}),st.material);emb.position.set(-8,4,9.2);g.add(emb);
 cyl(g,8,.3,hole,-8,4,9.2,40);
 const lb=plane(54,30,sticker('DVD±RW','8x  Slim 9.5 mm','SATA  5V 1.5A'));lb.position.set(30,-36,9.25);g.add(lb);
 box(g,W,1.6,Z,std({color:0x0b0b0c,roughness:.25,metalness:.2}),0,-D/2-.8,Z/2);
 box(g,W-20,.3,.4,std({color:0x2a2b2f}),0,-D/2-1.7,Z/2);
 box(g,9,1,2.6,std({color:0x1f2023,roughness:.5}),W/2-16,-D/2-1.9,Z/2-1.6);box(g,1.6,.6,1,std({color:0x2bd86a,emissive:0x2bd86a,emissiveIntensity:.8}),W/2-26,-D/2-1.8,Z/2-1.6);
 box(g,16,2.4,3,std({color:0x111214}),-W/2+30,D/2+1,3);box(g,14,.3,1,gold,-W/2+30,D/2+2.25,3);
 outer.userData={acc:new T.Group(),size:[W,D+4]};return outer}

function lapBoard(g,W,H,draw){const t=1.2,X=x=>(x+W/2)*12,Y=y=>(H/2-y)*12;
 const tx=cv(W*12,H*12,(c,w,h)=>{c.fillStyle='#101317';c.fillRect(0,0,w,h);for(let i=0;i<9000;i++){c.fillStyle=`rgba(255,255,255,${Math.random()*.03})`;c.fillRect(Math.random()*w,Math.random()*h,2,2)}
  c.lineCap='round';c.lineJoin='round';c.strokeStyle='rgba(150,160,175,.26)';c.lineWidth=3;
  for(let i=0;i<26;i++){const y=-H/2+3+i*(H-6)/25;c.beginPath();c.moveTo(X(-W/2),Y(y));c.lineTo(X(-W/2+6+(i%5)*2),Y(y));c.stroke()}
  c.fillStyle='#b9a46c';[[-W/2+3,-H/2+3],[-W/2+3,H/2-3],[W/2-3,H/2-3]].forEach(([x,y])=>{c.beginPath();c.arc(X(x),Y(y),26,0,7);c.fill();c.fillStyle='#050506';c.beginPath();c.arc(X(x),Y(y),15,0,7);c.fill();c.fillStyle='#b9a46c'});
  c.setLineDash([14,10]);c.strokeStyle='rgba(255,255,255,.18)';c.lineWidth=2;c.strokeRect(6,6,w-12,h-12);c.setLineDash([]);
  draw(c,X,Y)});
 tx.repeat.set(1/W,1/H);tx.offset.set(.5,.5);
 const pcb=new T.Mesh(new T.ExtrudeGeometry(rrect(W,H,2),{depth:t,bevelEnabled:false}),[std({map:tx,roughness:.5}),std({color:0x1a1d22,roughness:.7})]);pcb.castShadow=pcb.receiveShadow=true;g.add(pcb);return t}
function laptopNIC(){const outer=new T.Group(),g=new T.Group();outer.add(g);const W=78,H=46;g.position.z=-4;
 const t=lapBoard(g,W,H,(c,X,Y)=>{c.strokeStyle='rgba(205,175,110,.55)';c.lineWidth=4;
  for(let i=0;i<8;i++){const y=-4.4+i*1.27;c.beginPath();c.moveTo(X(-10),Y(-1.5+i*.5));c.lineTo(X(-6),Y(-1.5+i*.5));c.lineTo(X(-3),Y(y*1.2));c.lineTo(X(2),Y(y*1.2));c.stroke()}
  for(let i=0;i<8;i++){const y=-4.4+i*1.27;c.beginPath();c.moveTo(X(14),Y(y*1.2));c.lineTo(X(20),Y(y));c.stroke()}
  c.strokeStyle='rgba(150,160,175,.35)';c.lineWidth=3;for(let i=0;i<6;i++){c.beginPath();c.moveTo(X(-W/2),Y(12-i*1.2));c.lineTo(X(-30),Y(12-i*1.2));c.lineTo(X(-20),Y(4-i*.4));c.stroke()}
  c.fillStyle='rgba(235,240,235,.85)';c.font='600 30px system-ui,sans-serif';c.fillText('U47  LAN',X(-22),Y(9));c.fillText('T1',X(3),Y(10));c.fillText('Y3',X(-31),Y(-9.5));
  c.font='600 26px system-ui,sans-serif';c.fillText('Carte réseau intégrée (Ethernet sur carte mère)',X(-W/2+3),Y(-H/2+2.2))});
 chip(g,-14,0,7,7,.9,chipTex('GbE','LAN 2.5G','QFN56'),t);
 const xf=chip(g,8,0,12,8.5,3,chipTex('XFMR','LAN 1:1','H5007'),t);void xf;
 for(let i=0;i<12;i++){box(g,.5,1.4,.4,tin,8-5.2+i*.95,4.8,t+.2);box(g,.5,1.4,.4,tin,8-5.2+i*.95,-4.8,t+.2)}
 const cr=new T.Mesh(new T.ExtrudeGeometry(rrect(5,3.2,1),{depth:1.1,bevelEnabled:true,bevelSize:.15,bevelThickness:.15,bevelSegments:2}),nickel);cr.position.set(-28,-8,t);cr.castShadow=true;g.add(cr);
 const pl=[];for(let i=0;i<7;i++)pl.push([-20+i*2,-6,0],[-20+i*2,6.5,0]);for(let i=0;i<5;i++)pl.push([-25,-4+i*2,1],[-1,-5+i*2.5,1]);for(let i=0;i<6;i++)pl.push([-34+i*3,-15,i%2],[-34+i*3,15,i%2]);passives(g,pl,t);
 rj45(g,W/2+1,0,t+6.9,1);
 const sh=std({color:0xc3c7cc,metalness:.9,roughness:.3});box(g,6,18,.3,sh,W/2-3,0,t+13.9);
 outer.userData={acc:new T.Group(),size:[W+6,H]};return outer}
function laptopAudio(){const outer=new T.Group(),g=new T.Group();outer.add(g);const W=64,H=40;g.position.set(0,8,-3);
 const t=lapBoard(g,W,H,(c,X,Y)=>{c.strokeStyle='rgba(150,160,175,.35)';c.lineWidth=3;
  for(let i=0;i<4;i++){c.beginPath();c.moveTo(X(4),Y(-1+i*1.2));c.lineTo(X(14),Y(-1+i*1.2));c.lineTo(X(24),Y(-2+i*1.5));c.stroke()}
  for(let i=0;i<4;i++){c.beginPath();c.moveTo(X(-4),Y(-4-i*1));c.lineTo(X(-10),Y(-10-i*1));c.lineTo(X(-12),Y(-12-i));c.stroke()}
  for(let i=0;i<8;i++){c.beginPath();c.moveTo(X(-W/2),Y(10-i*1.1));c.lineTo(X(-8),Y(10-i*1.1));c.lineTo(X(-4),Y(4-i*.3));c.stroke()}
  c.fillStyle='rgba(235,240,235,.85)';c.font='600 30px system-ui,sans-serif';c.fillText('U61  CODEC',X(-6),Y(7.5));c.fillText('U62 AMP',X(-17),Y(-6.5));c.fillText('SPK',X(-W/2+3),Y(-11));c.fillText('JACK',X(18),Y(10));
  c.font='600 26px system-ui,sans-serif';c.fillText('Son intégré à la carte mère',X(-W/2+3),Y(-H/2+2.2))});
 chip(g,0,0,6.5,6.5,.9,chipTex('HDA','CODEC','QFN48'),t);
 chip(g,-12,-11,3.6,3.6,.6,chipTex('AMP','2x2W'),t);
 const pl=[];for(let i=0;i<6;i++)pl.push([-5+i*2,-5.5,0],[-5+i*2,5.5,0]);for(let i=0;i<4;i++)pl.push([6,-3+i*2,1],[-6.5,-3+i*2,1]);for(let i=0;i<5;i++)pl.push([-18+i*2,-15,0]);passives(g,pl,t);
 [[10,-10],[14,-10]].forEach(([x,y])=>{cyl(g,1.5,2.6,std({color:0x1d1e22,roughness:.4}),x,y,t,20);cyl(g,1.55,.15,std({color:0x9aa0a8,metalness:.8,roughness:.3}),x,y,t+2.6,20)});
 jack(g,W/2+1,4,t+2.9,1);
 // speaker connector + wires + the two laptop speakers
 const wh=std({color:0xf1efe8,roughness:.6});box(g,7,4,3,wh,-W/2+6,-14,t+1.5);
 const sp=(x,y,rz)=>{const s=new T.Group();s.position.set(x,y,0);s.rotation.z=rz;outer.add(s);
  const body=new T.Mesh(new T.ExtrudeGeometry(rrect(34,13,3),{depth:5,bevelEnabled:true,bevelSize:.6,bevelThickness:.6,bevelSegments:3}),std({color:0x17181b,roughness:.55}));body.position.z=-3;body.castShadow=body.receiveShadow=true;s.add(body);
  const gr=cv(340,130,(c,w,h)=>{c.fillStyle='#0b0c0e';c.fillRect(0,0,w,h);c.fillStyle='#3a3d44';for(let yy=8;yy<h;yy+=11)for(let xx=8+((yy/11)%2)*5;xx<w;xx+=11){c.beginPath();c.arc(xx,yy,3.4,0,7);c.fill()}});
  const m=new T.Mesh(new T.PlaneGeometry(26,8),std({map:gr,roughness:.5,metalness:.3}));m.position.set(-2,0,2.65);s.add(m);
  cyl(s,2,.5,std({color:0xa7abb2,metalness:.8,roughness:.3}),14,4,2.6,20);cyl(s,2,.5,std({color:0xa7abb2,metalness:.8,roughness:.3}),14,-4,2.6,20);
  return s};
 sp(-46,-24,0);sp(46,-24,0);
 const wire=(pts,col)=>{const tg=new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),false,'centripetal'),60,.45,8);const m=new T.Mesh(tg,std({color:col,roughness:.5}));m.castShadow=true;outer.add(m)};
 const cx=-W/2+6,cy=8-14,cz=-3+t+1.6;
 [[-.6,0xc8242b],[.6,0x141414]].forEach(([o,col])=>{wire([[cx-3.5,cy+o,cz],[cx-10,cy-6+o,cz],[-38,-22+o,0],[-31,-24+o,1.5]],col);wire([[cx-3.5,cy+o+1.2,cz],[cx+6,cy-12+o,cz],[20,-34+o,.5],[40,-30+o,1.5],[61,-24+o,1.5]],col)});
 outer.userData={acc:new T.Group(),size:[130,76]};return outer}

/* ---------- extra components (what ships inside the machine) ---------- */
const tubeM=(pts,r0,col,seg)=>{const m=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),false,'centripetal'),seg||80,r0,10),std({color:col,roughness:.5}));m.castShadow=true;return m};
function gpuSoldered(){const outer=new T.Group(),g=new T.Group();outer.add(g);const W=96,H=64;g.position.z=-3;
 const mem=[[12,13],[12,-13],[31,13],[31,-13]];
 const t=lapBoard(g,W,H,(c,X,Y)=>{c.strokeStyle='rgba(205,175,110,.4)';c.lineWidth=3;
  mem.forEach(([x,y])=>{for(let i=0;i<7;i++){c.beginPath();c.moveTo(X(-3),Y(y*.3+(i-3)*.8));c.lineTo(X(x-9),Y(y+(i-3)*.9));c.lineTo(X(x-6),Y(y+(i-3)*.9));c.stroke()}});
  c.strokeStyle='rgba(150,160,175,.3)';for(let i=0;i<6;i++){c.beginPath();c.moveTo(X(-40),Y(-24+i*9.5));c.lineTo(X(-34),Y(-12+i*5));c.stroke()}
  c.fillStyle='rgba(235,240,235,.85)';c.font='600 30px system-ui,sans-serif';c.fillText('GPU',X(-22),Y(19));c.fillText('VRAM',X(17),Y(28));c.fillText('VRM',X(-47),Y(28));
  c.font='600 26px system-ui,sans-serif';c.fillText('GPU soudé sur la carte mère (laptop)',X(-W/2+3),Y(-H/2+2.2))});
 const sub=new T.Mesh(new T.ExtrudeGeometry(rrect(32,32,1),{depth:.9,bevelEnabled:false}),std({color:0x1d4a35,roughness:.5}));sub.position.set(-18,0,t);sub.castShadow=true;g.add(sub);
 chip(g,-18,0,15,12,.7,null,t+.9,std({color:0x2c3446,metalness:.55,roughness:.1}));
 const pl=[];for(let i=0;i<9;i++){pl.push([-29+i*1.4+.7,9.5,0],[-29+i*1.4+.7,-9.5,0])}for(let i=0;i<6;i++){pl.push([-28.5,-6+i*2.4,1],[-7.5,-6+i*2.4,1])}passives(g,pl,t+.9);
 mem.forEach(([x,y])=>chip(g,x,y,12,14,1,chipTex('GDDR6','16Gb 14G','D9ZQW'),t));
 [-18,-6,6,18].forEach(y=>{chip(g,-41,y,8,8,4,chipTex('R22','','  '),t,std({color:0x3b3e44,roughness:.45,metalness:.3}))});
 const ml=[];for(let i=0;i<4;i++)ml.push([-41,-12+i*8,0]);passives(g,ml,t);
 outer.userData={acc:new T.Group(),size:[W+4,H+4]};return outer}
function cmosCell(){const outer=new T.Group(),g=new T.Group();outer.add(g);const W=46,H=40;g.position.z=-3;
 const t=lapBoard(g,W,H,(c,X,Y)=>{c.fillStyle='rgba(235,240,235,.85)';c.font='600 26px system-ui,sans-serif';c.fillText('BAT1  CR2032',X(-W/2+3),Y(H/2-4));c.fillText('Pile CMOS (BIOS / horloge)',X(-W/2+3),Y(-H/2+2.2));
  c.strokeStyle='rgba(235,240,235,.7)';c.lineWidth=3;c.beginPath();c.arc(X(0),Y(0),12.6*12,0,7);c.stroke()});
 const hs=new T.Shape();hs.absarc(0,0,12.2,0,2*PI,false);const hh=new T.Path();hh.absarc(0,0,10.5,0,2*PI,true);hs.holes.push(hh);
 const ring=new T.Mesh(new T.ExtrudeGeometry(hs,{depth:3.4,bevelEnabled:true,bevelSize:.2,bevelThickness:.2,bevelSegments:2,curveSegments:64}),std({color:0x111214,roughness:.6}));ring.position.z=t;ring.castShadow=true;g.add(ring);
 cyl(g,10.5,.3,std({color:0x18191c,roughness:.7}),0,0,t,48);
 const top=cv(512,512,(c,w,h)=>{const gr=c.createRadialGradient(w*.4,h*.35,20,w/2,h/2,w/2);gr.addColorStop(0,'#eef0f2');gr.addColorStop(1,'#9aa0a7');c.fillStyle=gr;c.fillRect(0,0,w,h);
  c.fillStyle='rgba(40,44,50,.78)';c.textAlign='center';c.font='800 92px system-ui,sans-serif';c.fillText('CR2032',w/2,h/2-10);c.font='600 64px system-ui,sans-serif';c.fillText('3V  +',w/2,h/2+80);c.font='500 34px system-ui,sans-serif';c.fillText('LITHIUM',w/2,h/2+140)});
 const steel=std({map:brushed('#c3c7cc'),metalness:.9,roughness:.28});
 const cell=new T.Mesh(new T.CylinderGeometry(10,10,3.2,64),[steel,std({map:top,metalness:.85,roughness:.3}),steel]);cell.rotation.x=PI/2;cell.position.z=t+.3+1.6;cell.castShadow=true;g.add(cell);
 const clip=box(g,8,3.2,.45,nickel,9.5,0,t+3.9);clip.rotation.y=-.18;box(g,3,6,3.6,nickel,13.4,0,t+1.8);
 outer.userData={acc:new T.Group(),size:[W+4,H+4]};return outer}
function pasteP(){const outer=new T.Group(),g=new T.Group();outer.add(g);g.position.set(0,14,0);
 const barrel=new T.Mesh(new T.CylinderGeometry(6,6,62,48,1,true),std({color:0xf4f6f8,roughness:.18,transparent:true,opacity:.42,side:T.DoubleSide,depthWrite:false}));barrel.rotation.z=PI/2;g.add(barrel);
 const pst=new T.Mesh(new T.CylinderGeometry(5.5,5.5,44,40),std({color:0x9ea3aa,roughness:.55,metalness:.25}));pst.rotation.z=PI/2;pst.position.x=-8;pst.castShadow=true;g.add(pst);
 const lbl=new T.Mesh(new T.CylinderGeometry(6.08,6.08,30,48,1,true),std({map:cv(760,300,(c,w,h)=>{c.fillStyle='#16181c';c.fillRect(0,0,w,h);c.fillStyle='#ff4f00';c.fillRect(0,0,w,26);c.fillStyle='#fff';c.font='800 72px system-ui,sans-serif';c.fillText('NOVA TX-8',30,130);c.font='500 40px system-ui,sans-serif';c.fillText('Pâte thermique · 8,5 W/m·K · 4 g',30,200)}),roughness:.5,side:T.DoubleSide}));lbl.rotation.z=PI/2;lbl.position.x=-4;g.add(lbl);
 const noz=new T.Mesh(new T.CylinderGeometry(4.6,1.4,14,32),std({color:0xf4f6f8,roughness:.25,transparent:true,opacity:.6}));noz.rotation.z=PI/2;noz.position.x=-38;g.add(noz);
 const cap=new T.Mesh(new T.CylinderGeometry(2.6,4.8,10,32),std({color:0x16181c,roughness:.4}));cap.rotation.z=PI/2;cap.position.x=-48;g.add(cap);
 box(g,2,24,10,std({color:0xeef0f2,roughness:.4}),31,0,0);
 const rod=new T.Mesh(new T.CylinderGeometry(1.8,1.8,24,20),std({color:0xeef0f2,roughness:.4}));rod.rotation.z=PI/2;rod.position.x=40;g.add(rod);
 const th=new T.Mesh(new T.CylinderGeometry(7,7,2,40),std({color:0xeef0f2,roughness:.4}));th.rotation.z=PI/2;th.position.x=52;th.castShadow=true;g.add(th);
 const sp=new T.Mesh(new T.ExtrudeGeometry(rrect(36,36,2),{depth:1.6,bevelEnabled:true,bevelSize:.5,bevelThickness:.4,bevelSegments:3}),std({map:brushed('#c9cdd2'),metalness:.9,roughness:.34}));sp.position.set(-8,-42,-1.6);sp.castShadow=sp.receiveShadow=true;outer.add(sp);
 const dot=new T.Mesh(new T.SphereGeometry(5.2,32,16),std({color:0x9ea3aa,roughness:.55,metalness:.25}));dot.scale.set(1,1,.4);dot.position.set(-8,-42,.4);dot.castShadow=true;outer.add(dot);
 outer.userData={acc:new T.Group(),size:[120,96]};return outer}
function cablesD(){const outer=new T.Group();
 // SATA data cable (red) with its two plugs
 const sata1=new T.Group();sata1.position.set(0,32,0);outer.add(sata1);
 const path=[[-78,0,0],[-50,0,0],[-20,16,4],[20,-14,4],[50,0,0],[78,0,0]];
 const rb=tubeM(path,2.6,0xd8222a,120);rb.scale.z=.45;sata1.add(rb);
 [[-84,0],[84,0]].forEach(([x])=>{box(sata1,13,10,7,std({color:0x111214,roughness:.5}),x,0,0);box(sata1,1.2,7,4,std({color:0x050506}),x+Math.sign(x)*6.6,0,0)});box(sata1,2,6,.5,nickel,-84,0,3.8);
 // ATX 24-pin connector + wire bundle
 const atx=new T.Group();atx.position.set(0,-28,0);outer.add(atx);
 box(atx,16,54,13,std({color:0x111214,roughness:.5}),60,0,0);
 for(let i=0;i<12;i++)for(let j=0;j<2;j++){box(atx,.6,3.2,3.2,std({color:0x030304}),68.2,-22+i*4.2,-3.2+j*6.4)}
 box(atx,8,6,2,std({color:0x111214,roughness:.5}),58,0,8);
 const cols=[0xf2c230,0xd8222a,0x111214,0xf28a1e,0x2bb04a,0x7a4fc2,0x8e939a,0x2f6fd8,0xeeeeee,0x111214,0xd8222a,0xf2c230];
 for(let i=0;i<12;i++)for(let j=0;j<2;j++){const y=-22+i*4.2,z=-3.2+j*6.4,c=cols[(i+j*5)%12];atx.add(tubeM([[52,y,z],[20,y*.7,z*.8],[-20,y*.32,z*.5],[-80,y*.25,z*.4]],.95,c,40))}
 const sl=tubeM([[-30,0,0],[-82,0,0]],5.2,0x1a1b1f,10);atx.add(sl);
 outer.userData={acc:new T.Group(),size:[200,120]};return outer}
function cablesL(){const outer=new T.Group();
 // flat flex cable (nappe) with ZIF ends
 const fg=new T.PlaneGeometry(130,14,80,1),pos=fg.attributes.position;for(let i=0;i<pos.count;i++){const x=pos.getX(i),u=(x+65)/130;pos.setZ(i,10*(1-Math.cos(u*PI*2))/2*(u>.35&&u<.65?1:Math.sin(u*PI)))}fg.computeVertexNormals();
 const ftx=cv(1300,140,(c,w,h)=>{c.fillStyle='#c4801e';c.fillRect(0,0,w,h);c.strokeStyle='rgba(240,190,110,.75)';c.lineWidth=2;for(let i=0;i<20;i++){const y=10+i*6.2;c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke()}
  c.fillStyle='#e0b040';c.fillRect(0,0,70,h);c.fillRect(w-70,0,70,h);c.fillStyle='#111';c.font='600 26px monospace';c.fillText('FPC 40P 0.5mm  eDP',420,90)});
 const ff=new T.Mesh(fg,std({map:ftx,roughness:.4,metalness:.3,side:T.DoubleSide}));ff.position.y=26;ff.castShadow=true;outer.add(ff);
 [-1,1].forEach(s=>{box(outer,8,15,.4,std({color:0x1b2a5a,roughness:.5}),s*61,26,-.4);for(let i=0;i<20;i++)box(outer,5,.4,.08,gold,s*63,26-6+i*.63,.26)});
 const zb=new T.Group();zb.position.set(80,26,0);outer.add(zb);box(zb,7,20,3,std({color:0x111214,roughness:.5}),0,0,1.5);box(zb,3,20,1.2,std({color:0x3a3d44,roughness:.4}),-4,0,3.4);
 // battery / speaker wire with JST plug
 outer.add(tubeM([[-70,-24,0],[-30,-30,2],[10,-18,2],[50,-26,0]],.8,0xd8222a,60),tubeM([[-70,-22.2,0],[-30,-28.2,2],[10,-16.2,2],[50,-24.2,0]],.8,0x111214,60));
 box(outer,8,7,5,std({color:0xf1efe8,roughness:.6}),55,-25,0);box(outer,8,7,5,std({color:0xf1efe8,roughness:.6}),-75,-23,0);
 outer.userData={acc:new T.Group(),size:[180,90]};return outer}
function lcdPanel(){const outer=new T.Group(),g=new T.Group();outer.add(g);const W=310,H=178,d=2.8;
 const back=new T.Mesh(new T.ExtrudeGeometry(rrect(W,H,2.5),{depth:d,bevelEnabled:true,bevelSize:.4,bevelThickness:.4,bevelSegments:2}),std({map:brushed('#a6abb1'),metalness:.85,roughness:.38}));back.position.z=-d;back.castShadow=back.receiveShadow=true;g.add(back);
 box(g,W-.4,H-.4,.6,std({color:0x050506,roughness:.2,metalness:.2}),0,0,.3);
 const scr=cv(1240,700,(c,w,h)=>{const gr=c.createLinearGradient(0,0,w,h);gr.addColorStop(0,'#0b1a33');gr.addColorStop(.55,'#22305a');gr.addColorStop(1,'#ff6a26');c.fillStyle=gr;c.fillRect(0,0,w,h);
  c.fillStyle='rgba(255,255,255,.08)';c.beginPath();c.moveTo(0,0);c.lineTo(w*.45,0);c.lineTo(w*.2,h);c.lineTo(0,h);c.fill();c.fillStyle='rgba(255,255,255,.9)';c.font='800 70px system-ui,sans-serif';c.fillText('nova',60,h-80)});
 const act=new T.Mesh(new T.PlaneGeometry(W-8,H-14),new T.MeshStandardMaterial({map:scr,emissiveMap:scr,emissive:0xffffff,emissiveIntensity:.55,roughness:.15,metalness:.1}));act.position.set(0,3,.62);g.add(act);
 box(g,W-60,9,1.4,std({color:0x0c3a24,roughness:.55}),0,-H/2+8,-d-.9);
 for(let i=0;i<6;i++)box(g,14,7,.6,chipSide,-110+i*44,-H/2+8,-d-1.9);
 box(g,16,6,2.4,std({color:0x111214,roughness:.5}),70,-H/2+24,-d-1.4);
 const lb=plane(70,22,sticker('LCD 14.0" FHD IPS','eDP 30 broches · 1920×1080','60 Hz · 300 nits'));lb.rotation.y=PI;lb.position.set(-40,20,-d-.42);g.add(lb);
 outer.userData={acc:new T.Group(),size:[W,H]};return outer}
function touchpadP(){const outer=new T.Group(),g=new T.Group();outer.add(g);g.position.y=14;
 const pad=new T.Mesh(new T.ExtrudeGeometry(rrect(112,68,6),{depth:1,bevelEnabled:true,bevelSize:.4,bevelThickness:.4,bevelSegments:3}),std({color:0x2b2d33,roughness:.32,metalness:.25}));pad.castShadow=pad.receiveShadow=true;g.add(pad);
 const pcb=new T.Mesh(new T.ExtrudeGeometry(rrect(106,62,5),{depth:1,bevelEnabled:false}),std({color:0x0c3a24,roughness:.6}));pcb.position.z=-1.4;g.add(pcb);
 const ch=chip(g,20,8,7,7,.8,chipTex('TP','I2C HID','PTP'),0);ch.rotation.y=PI;ch.position.set(20,8,-1.4);
 const pg=new T.Group();pg.scale.z=-1;pg.position.z=-1.4;g.add(pg);const pl=[];for(let i=0;i<10;i++)pl.push([4+i*2.4,-6,i%2]);passives(pg,pl,0);
 box(g,6,3,1.4,std({color:0xd7dbe0,metalness:.9,roughness:.25}),0,-31.5,-2);
 const fp=new T.Mesh(new T.PlaneGeometry(12,46),std({map:cv(120,460,(c,w,h)=>{c.fillStyle='#c4801e';c.fillRect(0,0,w,h);c.strokeStyle='rgba(240,190,110,.8)';c.lineWidth=2;for(let i=0;i<8;i++){c.beginPath();c.moveTo(12+i*13,0);c.lineTo(12+i*13,h);c.stroke()}c.fillStyle='#e0b040';c.fillRect(0,h-40,w,40)}),roughness:.4,metalness:.3,side:T.DoubleSide}));
 fp.position.set(-30,-50,-2.2);g.add(fp);box(g,13,5,.4,std({color:0x1b2a5a}),-30,-71,-2.2);
 outer.userData={acc:new T.Group(),size:[120,120]};return outer}
function webcamMod(){const outer=new T.Group(),g=new T.Group();outer.add(g);g.position.y=10;
 const p=new T.Mesh(new T.ExtrudeGeometry(rrect(88,9,2),{depth:1,bevelEnabled:false}),std({color:0x101317,roughness:.55}));p.castShadow=true;g.add(p);
 cyl(g,4.2,3.4,std({color:0x111214,roughness:.4}),0,0,1,40);
 const gl=new T.Mesh(new T.CircleGeometry(2.6,40),std({color:0x101a30,metalness:.9,roughness:.05}));gl.position.z=4.45;g.add(gl);
 const lr=new T.Mesh(new T.TorusGeometry(2.9,.25,8,40),nickel);lr.position.z=4.42;g.add(lr);
 box(g,1.6,1,.6,std({color:0x2bd86a,emissive:0x2bd86a,emissiveIntensity:.8}),8,0,1.3);
 [-26,26].forEach(x=>{box(g,3,2.4,1.2,std({color:0x9aa0a8,metalness:.8,roughness:.3}),x,0,1.6)});
 const pl=[];for(let i=0;i<8;i++)pl.push([-18+i*2,-2.5,0],[12+i*1.6,2.5,1]);passives(g,pl,1);
 chip(g,-10,1,5,4,.5,chipTex('ISP','1080p'),1);
 const fp=new T.Mesh(new T.PlaneGeometry(8,60),std({map:cv(80,600,(c,w,h)=>{c.fillStyle='#c4801e';c.fillRect(0,0,w,h);c.strokeStyle='rgba(240,190,110,.8)';c.lineWidth=2;for(let i=0;i<5;i++){c.beginPath();c.moveTo(10+i*14,0);c.lineTo(10+i*14,h);c.stroke()}c.fillStyle='#e0b040';c.fillRect(0,h-40,w,40)}),roughness:.4,metalness:.3,side:T.DoubleSide}));
 fp.position.set(36,-34,-.3);g.add(fp);box(g,10,5,2,std({color:0xf1efe8,roughness:.6}),36,-66,0);
 outer.userData={acc:new T.Group(),size:[96,84]};return outer}

function cmosLaptop(){const outer=new T.Group();
 const cell=new T.Group();cell.position.set(-22,0,0);outer.add(cell);
 const wrap=new T.Mesh(new T.CylinderGeometry(11.2,11.2,3.8,64),[std({color:0x1b1c20,roughness:.35,metalness:.1}),std({map:cv(512,512,(c,w,h)=>{c.fillStyle='#1b1c20';c.fillRect(0,0,w,h);const gr=c.createRadialGradient(w*.35,h*.3,10,w/2,h/2,w/2);gr.addColorStop(0,'rgba(255,255,255,.18)');gr.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=gr;c.fillRect(0,0,w,h);
  c.fillStyle='#f2c230';c.fillRect(90,190,332,132);c.fillStyle='#16181c';c.textAlign='center';c.font='800 64px system-ui,sans-serif';c.fillText('CR2032',w/2,262);c.font='600 40px system-ui,sans-serif';c.fillText('3V  220mAh',w/2,306)}),roughness:.35,metalness:.1}),std({color:0x1b1c20,roughness:.35})]);
 wrap.rotation.x=PI/2;wrap.position.z=1.9;wrap.castShadow=true;cell.add(wrap);
 const edgeT=new T.Mesh(new T.TorusGeometry(11.1,.9,10,64),std({color:0x1b1c20,roughness:.35}));edgeT.position.z=1.9;edgeT.scale.z=1.9;cell.add(edgeT);
 const board=new T.Group();board.position.set(30,-2,-2);outer.add(board);
 const t=lapBoard(board,36,26,(c,X,Y)=>{c.fillStyle='rgba(235,240,235,.85)';c.font='600 24px system-ui,sans-serif';c.fillText('RTC_BAT',X(-15),Y(10));c.fillText('Pile CMOS laptop',X(-16),Y(-10))});
 box(board,9,5,4,std({color:0xf1efe8,roughness:.6}),-6,2,t+2);box(board,3,5,3,std({color:0xf1efe8,roughness:.6}),-12,2,t+1.5);
 [[-.9,0xd8222a],[.9,0x111214]].forEach(([o,col])=>outer.add(tubeM([[-11,2+o,2],[0,6+o,4],[10,1+o,4],[19,0+o,t+0]],.7,col,50)));
 outer.userData={acc:new T.Group(),size:[96,50]};return outer}

/* ---------- scene control ---------- */
/* ---------- free orientation: drag = rotate in any direction, 2 fingers = zoom + twist + move ---------- */
function viewCtl(onAuto){
 const V3=T.Vector3,Q=T.Quaternion,el=r.domElement,ac=new AbortController(),sig={signal:ac.signal};
 ctl.enabled=false;ctl.autoRotate=false;
 const piv=new T.Group();sc.add(piv);
 const HOME=new Q().setFromEuler(new T.Euler(.1,-.4,0)),DIR=new V3(0,.14,1).normalize(),UP=new V3(0,1,0);
 const VIEWS={f:new T.Euler(0,0,0),b:new T.Euler(0,PI,0),t:new T.Euler(PI/2,0,0),u:new T.Euler(-PI/2,0,0),s:new T.Euler(0,-PI/2,0),s2:new T.Euler(0,PI/2,0)};
 let inited=false,dist=300,d0=300,R=100,auto=true,tw=null,mode='rot',g2=null,lastT=0,moved=0,tapT=0,tapX=0,tapY=0,side=0,hint=null;
 const pan=new V3(),vel=new V3(),ptrs=new Map(),tmp=new V3(),qq=new Q();
 piv.quaternion.copy(HOME);
 const ez=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;
 const clampD=d=>Math.min(d0*3.2,Math.max(d0*.22,d));
 const setAuto=on=>{auto=on;onAuto&&onAuto(on)};
 const touched=()=>{if(auto)setAuto(false);if(hint){hint.style.opacity='0';const hh=hint;hint=null;setTimeout(()=>hh.remove(),600)}};
 const axes=()=>{cam.updateMatrixWorld();return[new V3().setFromMatrixColumn(cam.matrixWorld,0),new V3().setFromMatrixColumn(cam.matrixWorld,1),new V3().setFromMatrixColumn(cam.matrixWorld,2).negate()]};
 const rot=(dx,dy,dt)=>{const len=Math.hypot(dx,dy);if(!len)return;const k=3.6/Math.max(240,Math.min(el.clientWidth,el.clientHeight));
  const [rx,ry]=axes(),ax=rx.multiplyScalar(dy).add(ry.multiplyScalar(dx)).normalize(),a=len*k;
  piv.quaternion.premultiply(qq.setFromAxisAngle(ax,a)).normalize();if(dt)vel.lerp(ax.multiplyScalar(Math.min(14,a/dt)),.55)};
 const roll=da=>{const f=axes()[2];piv.quaternion.premultiply(qq.setFromAxisAngle(f,da)).normalize()};
 const panBy=(dx,dy)=>{const [rx,ry]=axes(),wpp=2*dist*Math.tan(T.MathUtils.degToRad(cam.fov/2))/Math.max(1,el.clientHeight);
  pan.addScaledVector(rx,dx*wpp).addScaledVector(ry,-dy*wpp);if(pan.length()>R)pan.setLength(R)};
 const geo2=()=>{const [a,b]=[...ptrs.values()];return{x:(a.x+b.x)/2,y:(a.y+b.y)/2,s:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),a:Math.atan2(b.y-a.y,b.x-a.x)}};
 const goTo=(q,dd,keepPan)=>{tw={q0:piv.quaternion.clone(),q1:q.clone(),d0:dist,d1:dd==null?dist:dd,p0:pan.clone(),keep:!!keepPan,t:0};vel.set(0,0,0)};
 const reset=()=>goTo(HOME,d0);
 const view=v=>{touched();if(v==='home'){reset();return}if(v==='s'){side^=1;v=side?'s':'s2'}goTo(new Q().setFromEuler(VIEWS[v]),d0)};
 el.addEventListener('pointerdown',e=>{try{el.setPointerCapture(e.pointerId)}catch(_){}ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});tw=null;vel.set(0,0,0);moved=0;lastT=performance.now();
  g2=ptrs.size>=2?geo2():null;mode=e.pointerType==='mouse'&&(e.button===1||e.button===2||e.shiftKey)?'pan':e.pointerType==='mouse'&&(e.altKey||e.ctrlKey)?'roll':'rot'},sig);
 el.addEventListener('pointermove',e=>{const p=ptrs.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);
  const now=performance.now(),dt=Math.max(.004,(now-lastT)/1000);lastT=now;if(moved>5)touched();
  if(ptrs.size>=2){const g=geo2();if(g2){dist=clampD(dist*g2.s/g.s);let da=g.a-g2.a;if(da>PI)da-=2*PI;if(da<-PI)da+=2*PI;roll(da);panBy(g.x-g2.x,g.y-g2.y)}g2=g;vel.set(0,0,0);return}
  if(mode==='pan')panBy(dx,dy);else if(mode==='roll')roll(dx*.01);else rot(dx,dy,dt)},sig);
 const up=e=>{if(!ptrs.has(e.pointerId))return;ptrs.delete(e.pointerId);g2=ptrs.size>=2?geo2():null;
  if(!ptrs.size){const now=performance.now();if(now-lastT>80||mode!=='rot')vel.set(0,0,0);
   if(moved<7&&e.type==='pointerup'){if(now-tapT<330&&Math.hypot(e.clientX-tapX,e.clientY-tapY)<34){touched();reset();tapT=0}else{tapT=now;tapX=e.clientX;tapY=e.clientY}}}};
 el.addEventListener('pointerup',up,sig);el.addEventListener('pointercancel',up,sig);el.addEventListener('lostpointercapture',up,sig);
 el.addEventListener('contextmenu',e=>e.preventDefault(),sig);
 el.addEventListener('wheel',e=>{e.preventDefault();touched();const k=e.ctrlKey?.01:.0016;dist=clampD(dist*Math.exp(e.deltaY*(e.deltaMode?18:1)*k))},{passive:false,signal:ac.signal});
 window.addEventListener('keydown',e=>{const tg=e.target&&e.target.tagName;if(tg==='INPUT'||tg==='TEXTAREA')return;const st=PI/12,[rx,ry,f]=axes();let q=null;
  if(e.key==='ArrowLeft')q=qq.setFromAxisAngle(ry,-st);else if(e.key==='ArrowRight')q=qq.setFromAxisAngle(ry,st);else if(e.key==='ArrowUp')q=qq.setFromAxisAngle(rx,-st);else if(e.key==='ArrowDown')q=qq.setFromAxisAngle(rx,st);
  else if(e.key==='q'||e.key==='Q')q=qq.setFromAxisAngle(f,-st);else if(e.key==='e'||e.key==='E')q=qq.setFromAxisAngle(f,st);
  else if(e.key==='+'||e.key==='=')dist=clampD(dist*.85);else if(e.key==='-'||e.key==='_')dist=clampD(dist/.85);else if(e.key==='0'||e.key==='Home')reset();else return;
  touched();if(q)goTo(q.clone().multiply(piv.quaternion),null,true);e.preventDefault()},sig);
 // view buttons + hint
 const host=stage.parentElement||$doc.body,css=$doc.createElement('style');
 css.textContent=`.vw{position:absolute;right:max(10px,env(safe-area-inset-right));top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:2px;padding:4px;border-radius:22px;background:rgba(20,22,26,.72);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.1);z-index:5}
.vw button.vb{height:38px;min-width:54px;padding:0 10px;border:0;border-radius:999px;background:transparent;color:rgba(255,255,255,.72);font:600 13px/1 system-ui,-apple-system,Segoe UI,sans-serif;cursor:pointer;display:grid;place-items:center}
.vw button.vb:hover{background:rgba(255,255,255,.08);color:#fff}.vw button.vb:active{background:#ff4f00;color:#fff}.vw button.vb svg{width:19px;height:19px;stroke:currentColor;fill:none;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.vw i{height:1px;margin:2px 8px;background:rgba(255,255,255,.14)}
.vhint{position:absolute;left:50%;width:max-content;bottom:calc(max(16px,env(safe-area-inset-bottom)) + 112px);transform:translateX(-50%);max-width:min(560px,calc(100cqw - 150px));padding:9px 14px;border-radius:999px;background:rgba(20,22,26,.72);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.1);color:rgba(255,255,255,.8);font:500 12.5px/1.35 system-ui,-apple-system,Segoe UI,sans-serif;text-align:center;pointer-events:none;transition:opacity .5s;z-index:5}
@media(max-height:430px){.vw button.vb{height:32px;min-width:48px;font-size:12px}}
@media(max-width:520px){.vhint{max-width:calc(100cqw - 24px)}}`;
 const vw=$doc.createElement('div');vw.className='vw';vw.setAttribute('role','group');vw.setAttribute('aria-label','Vues');
 vw.innerHTML=`<button class="vb" data-v="home" title="Recentrer (double-tap)" aria-label="Recentrer"><svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/><circle cx="12" cy="12" r="2"/></svg></button><i></i><button class="vb" data-v="f">Face</button><button class="vb" data-v="b">Dos</button><button class="vb" data-v="t">Haut</button><button class="vb" data-v="u">Bas</button><button class="vb" data-v="s">Côté</button>`;
 vw.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>view(b.dataset.v),sig));
 const coarse=matchMedia('(pointer:coarse)').matches;
 hint=$doc.createElement('div');hint.className='vhint';hint.textContent=coarse?'Glisse pour tourner dans tous les sens · 2 doigts : zoom, pivoter, déplacer · double-tap : recentrer':'Glisser : tourner librement · molette : zoom · clic droit ou Maj : déplacer · Alt : pivoter · double-clic : recentrer';
 host.append(css,hint);setTimeout(()=>{if(hint){hint.style.opacity='0'}},7000);
 const place=()=>{cam.position.copy(DIR).multiplyScalar(dist);cam.lookAt(0,0,0);piv.position.copy(pan)};
 return{piv,get auto(){return auto},setAuto,reset,view,
  fit(sw,sh,keep,a){const tv=Math.tan(T.MathUtils.degToRad(cam.fov/2)),d=Math.max((sw*.62)/(tv*a),(sh*1.25)/tv);
   R=Math.hypot(sw,sh)/2;floor.position.y=-R*1.02-4;
   const s=R*1.35,tx=2*s/key.shadow.mapSize.x;Object.assign(key.shadow.camera,{left:-s,right:s,top:s,bottom:-s,near:s*.15,far:s*3.6});key.shadow.camera.updateProjectionMatrix();key.position.set(s*.55,s*1.1,s*1.1);key.shadow.bias=-.0002;key.shadow.normalBias=tx*2.2;key.shadow.radius=3;
   if(!inited){inited=true;d0=dist=d;piv.quaternion.copy(HOME);pan.set(0,0,0)}else if(keep===true){const k=d/d0;d0=d;dist=clampD(dist*k)}else{d0=d;goTo(HOME,d)}place()},
  update(dt){if(tw){tw.t=Math.min(1,tw.t+dt/.55);const e=ez(tw.t);piv.quaternion.copy(tw.q0).slerp(tw.q1,e);dist=tw.d0+(tw.d1-tw.d0)*e;if(!tw.keep)pan.copy(tw.p0).multiplyScalar(1-e);if(tw.t>=1)tw=null}
   else if(!ptrs.size){const sp=vel.length();if(sp>.03){tmp.copy(vel).normalize();piv.quaternion.premultiply(qq.setFromAxisAngle(tmp,sp*dt)).normalize();vel.multiplyScalar(Math.exp(-dt*3))}
    else if(auto)piv.quaternion.premultiply(qq.setFromAxisAngle(UP,dt*.4)).normalize()}place()},
  dispose(){ac.abort();css.remove();vw.remove();hint&&hint.remove()}}}
const VC=viewCtl(on=>{const b=$doc.getElementById('bRot');b&&b.setAttribute('aria-pressed',on)});
function ramGroup(){const outer=new T.Group();
 const a=sodimm({k:-3.5,mask:'#0b4a2e',trace:'rgba(90,190,125,.45)',edge:0x123a26,mark:'D4 8Gb',part:'x16 3200',pmic:false,name:'DDR4 SO-DIMM 16GB',cap:'PC4-3200  1.2 V  260-pin',cap2:'1Rx16  CL22',silk:'DDR4 SODIMM'});
 const b=sodimm({k:-6.9,mask:'#0e1a2a',trace:'rgba(90,140,200,.4)',edge:0x0a1420,mark:'D5 16Gb',part:'x16 5600',pmic:true,name:'DDR5 SO-DIMM 16GB',cap:'PC5-5600  1.1 V  262-pin',cap2:'1Rx16  CL46',silk:'DDR5 SODIMM'});
 a.position.set(0,4,-.5);b.position.set(0,-34,-.5);outer.add(a,b);outer.userData={acc:new T.Group(),size:[72,72]};return outer}
function wifiPart(){const outer=new T.Group(),w=wifi();w.position.set(0,-31,-.4);outer.add(w);outer.userData={acc:new T.Group(),size:[50,66]};return outer}
const F={mbD:atxMB,mb:laptopMB,cpu,cpuL:laptopCPU,cool:cooler,coolL:laptopCooler,d4:()=>d4,d5:()=>d5,sod:ramGroup,gpu,gpuL:gpuSoldered,cmos:cmosCell,cmosL:cmosLaptop,cabD:cablesD,cabL:cablesL,lcd:lcdPanel,tp:touchpadP,cam:webcamMod,ssd,sata:ssdSata,
 hdd,hdd25:()=>{const h=hdd();const gg=h.children[0];gg.scale.set(.68,.69,.42);gg.position.z=-26.1*.42/2;h.userData.size=[100,70];return h},
 psu,psuL:charger,fan:caseFan,fanL:blowerPart,nic,nicL:laptopNIC,wifiD:wifiPCIe,wifi:wifiPart,snd:soundCard,sndL:laptopAudio,bat:battery,dvdD:dvdDesk,dvd};
const V={mb:[['Bureau','mbD'],['Laptop','mb']],cpu:[['Bureau','cpu'],['Laptop','cpuL']],cool:[['Bureau','cool'],['Laptop','coolL']],ram:[['Bureau DDR4','d4'],['Bureau DDR5','d5'],['Laptop','sod']],
 gpu:[['Bureau','gpu'],['Laptop (soudé)','gpuL']],cmos:[['Bureau','cmos'],['Laptop','cmosL']],cab:[['Bureau','cabD'],['Laptop','cabL']],hdd:[['Bureau 3.5"','hdd'],['Laptop 2.5"','hdd25']],psu:[['Bureau','psu'],['Laptop','psuL']],fan:[['Bureau','fan'],['Laptop','fanL']],
 nic:[['Bureau','nic'],['Laptop','nicL']],wifi:[['Bureau','wifiD'],['Laptop','wifi']],snd:[['Bureau','snd'],['Laptop','sndL']],dvd:[['Bureau','dvdD'],['Laptop','dvd']]};
const sel={},cache={};
const get=k=>{if(!cache[k]){const m=F[k]();m.visible=false;VC.piv.add(m);cache[k]=m}return cache[k]};
let cur=null,anim=1,accOn=false;
function fit(keep){const w=stage.clientWidth,h=stage.clientHeight,a=w/h;cam.aspect=a;cam.updateProjectionMatrix();if(!cur)return;
 let [sw,sh]=cur.userData.size;const turn=a<.85&&sw>sh*1.3;cur.rotation.z=turn?PI/2:0;if(turn)[sw,sh]=[sh,sw];VC.fit(sw,sh,keep,a)}
function display(k){const m=get(k);if(m===cur)return;if(cur)cur.visible=false;cur=m;m.visible=true;setAcc();anim=0;fit('new')}
function show(tab){const v=V[tab],sub=$doc.getElementById('sub');
 $doc.querySelectorAll('.seg button').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.k===tab);if(b.dataset.k===tab)b.scrollIntoView({inline:'nearest',block:'nearest'})});
 if(v){const k=sel[tab]||v[0][1];sub.hidden=false;sub.innerHTML=v.map(([l,kk])=>`<button data-r="${kk}" aria-pressed="${kk===k}">${l}</button>`).join('');
  sub.querySelectorAll('button').forEach(b=>b.onclick=()=>{sel[tab]=b.dataset.r;show(tab)});display(k)}else{sub.hidden=true;display(tab)}}
const press=(id,on)=>$doc.getElementById(id).setAttribute('aria-pressed',on);
$doc.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>show(b.dataset.k));
function setAcc(){cur.userData.acc.visible=cur.userData.inv?!accOn:accOn}
$doc.getElementById('bHs').onclick=()=>{accOn=!accOn;press('bHs',accOn);setAcc()};
$doc.getElementById('bRot').onclick=()=>{VC.setAuto(!VC.auto)};
if(matchMedia('(prefers-reduced-motion:reduce)').matches){VC.setAuto(false)}
/* ---------- cours : fiches + quiz ---------- */
const FI_D={
 mb:{t:'Carte mère',r:'La carte principale qui relie toutes les pièces entre elles et leur distribue le courant et les données.',o:'Vissée au fond du boîtier (ou de la coque du laptop) ; tout le reste se branche dessus.',c:['Support du processeur, slots de RAM, ports PCIe et M.2','Puce centrale (chipset), BIOS/UEFI, prises SATA','Ports arrière : USB, réseau, vidéo, audio'],d:'Bureau : format standard (ATX), pièces amovibles. Laptop : forme sur mesure, processeur et souvent RAM soudés.'},
 cpu:{t:'Processeur (CPU)',r:'Le « cerveau » : il exécute les instructions des programmes et fait les calculs.',o:'Dans le support (socket) de la carte mère, sous le ventirad.',c:['Fréquence en GHz (ex. 4,6 GHz)','Nombre de cœurs et de threads (ex. 8C/16T)','Mémoire cache intégrée, consommation en watts (TDP)'],d:'Bureau : posé dans un socket, remplaçable. Laptop : soudé sur la carte mère (BGA).'},
 cool:{t:'Ventirad (refroidissement)',r:'Évacue la chaleur du processeur pour éviter la surchauffe et le ralentissement.',o:'Fixé au-dessus du processeur avec de la pâte thermique entre les deux ; branché sur la prise CPU_FAN.',c:['Radiateur en aluminium ou cuivre','Ventilateur réglé par la carte mère (PWM)','Caloducs (tubes de cuivre) sur les modèles puissants'],d:'Bureau : ventirad tour ou d’origine. Laptop : caloducs plats + petit ventilateur soufflant.'},
 ram:{t:'Mémoire vive (RAM)',r:'Stocke temporairement les programmes et les données en cours d’utilisation. Elle s’efface à l’extinction.',o:'Dans les slots DIMM de la carte mère (SO-DIMM sur laptop).',c:['Capacité en Go (8, 16, 32 Go…)','Type : DDR4, DDR5 (non compatibles entre eux)','Fréquence en MT/s (ex. 3200, 5600)'],d:'Bureau : barrettes longues (DIMM). Laptop : barrettes courtes (SO-DIMM) ou soudées.'},
 gpu:{t:'Carte graphique (GPU)',r:'Calcule les images affichées à l’écran : interface, vidéos, jeux, 3D.',o:'Dans le port PCIe x16 de la carte mère ; l’écran se branche sur ses sorties.',c:['Mémoire vidéo dédiée (VRAM, ex. 8 Go GDDR6)','Sorties HDMI et DisplayPort','Alimentation supplémentaire par câble PCIe'],d:'Bureau : carte amovible. Laptop : puce soudée sur la carte mère. Sans carte : graphique intégré au processeur.'},
 ssd:{t:'SSD M.2 (NVMe)',r:'Stockage permanent très rapide : système, programmes, fichiers. Les données restent après l’extinction.',o:'Dans le slot M.2 de la carte mère, tenu par une vis.',c:['Capacité en Go/To','Vitesse jusqu’à plusieurs milliers de Mo/s','Mémoire flash, aucune pièce mobile'],d:'Identique sur bureau et laptop (format 2280 le plus courant).'},
 sata:{t:'SSD SATA 2,5"',r:'Stockage permanent rapide, plus lent qu’un SSD NVMe mais bien plus rapide qu’un disque dur.',o:'Câble SATA données vers la carte mère + câble d’alimentation SATA.',c:['Interface SATA 6 Gb/s (≈ 550 Mo/s)','Format 2,5 pouces','Mémoire flash, silencieux'],d:'Bureau : dans une baie, deux câbles. Laptop : branché directement sur un connecteur.'},
 hdd:{t:'Disque dur (HDD)',r:'Stockage permanent de grande capacité, à plateaux magnétiques qui tournent.',o:'Câble SATA données + alimentation SATA ; vissé dans une baie.',c:['Grande capacité (1 à 20 To)','Vitesse de rotation : 5400 ou 7200 tr/min','Plus lent et fragile qu’un SSD (pièces mobiles)'],d:'Bureau : 3,5 pouces. Laptop : 2,5 pouces, plus fin.'},
 psu:{t:'Alimentation',r:'Transforme le courant du secteur (220 V alternatif) en basses tensions continues (12 V, 5 V, 3,3 V) pour les pièces.',o:'Bureau : dans le boîtier, câbles vers la carte mère (24 broches), le CPU (8 broches), le GPU et les disques.',c:['Puissance en watts (ex. 650 W)','Rendement (certification 80 Plus)','Modulaire ou non (câbles détachables)'],d:'Laptop : bloc d’alimentation externe (chargeur) + batterie interne.'},
 fan:{t:'Ventilateur',r:'Fait circuler l’air pour sortir la chaleur du boîtier.',o:'Vissé sur le boîtier, branché sur une prise SYS_FAN de la carte mère.',c:['Taille : 120 ou 140 mm (bureau)','Vitesse en tr/min, réglée par la carte mère','Sens de l’air : entrée à l’avant, sortie à l’arrière'],d:'Laptop : ventilateur soufflant (blower) qui pousse l’air à travers des ailettes.'},
 nic:{t:'Réseau (Ethernet)',r:'Connecte l’ordinateur à un réseau filaire (box, switch) par câble RJ45.',o:'Puce réseau sur la carte mère + prise RJ45 ; ou carte réseau dans un port PCIe.',c:['Vitesse : 1 Gb/s, 2,5 Gb/s…','Prise RJ45','Adresse MAC unique'],d:'Laptop : puce intégrée à la carte mère ; beaucoup de laptops fins n’ont plus de prise RJ45.'},
 wifi:{t:'Carte Wi‑Fi',r:'Connecte l’ordinateur aux réseaux sans fil et souvent au Bluetooth.',o:'Laptop : slot M.2 de la carte mère + 2 câbles d’antenne. Bureau : carte PCIe ou module M.2.',c:['Norme Wi‑Fi 5, 6 ou 7','Bluetooth intégré','Antennes externes ou dans l’écran'],d:'Même rôle sur les deux ; sur laptop, les antennes passent dans l’écran.'},
 snd:{t:'Son',r:'Transforme les données numériques en son (haut-parleurs, casque) et le son du micro en données.',o:'Puce son (codec) sur la carte mère + prises jack ; ou carte son PCIe.',c:['Prises jack 3,5 mm (sortie, micro)','Codec audio intégré','Haut-parleurs internes sur laptop'],d:'Laptop : puce intégrée + petits haut-parleurs reliés par des fils.'},
 bat:{t:'Batterie (laptop)',r:'Stocke l’énergie pour utiliser le laptop sans être branché.',o:'Dans la coque du laptop, branchée sur la carte mère par un connecteur.',c:['Capacité en Wh (ex. 50 Wh)','Technologie lithium-ion','À débrancher en premier avant toute intervention'],d:'Seulement sur laptop ; un PC de bureau n’a pas de batterie (sauf la pile CMOS).'},
 cmos:{t:'Pile CMOS',r:'Garde les réglages du BIOS/UEFI et l’heure quand l’ordinateur est éteint et débranché.',o:'Bureau : dans un support rond sur la carte mère. Laptop : emballée, reliée par deux fils.',c:['Pile bouton CR2032, 3 V','Dure plusieurs années','Pile vide : heure fausse, réglages perdus'],d:'Présente sur les deux ; sur laptop elle est souvent gainée avec un petit connecteur.'},
 dvd:{t:'Lecteur DVD',r:'Lit et grave des disques optiques (CD, DVD).',o:'Bureau : baie 5,25" à l’avant + câbles SATA données et alimentation.',c:['Lit CD et DVD','Grave sur disques vierges','De plus en plus rare'],d:'Laptop : lecteur slim (fin), sur les anciens modèles seulement.'},
 cab:{t:'Câbles internes',r:'Transportent le courant et les données entre les pièces.',o:'Alimentation → carte mère, CPU, GPU, disques ; carte mère → disques (SATA).',c:['24 broches : alimentation de la carte mère','8 broches : alimentation du processeur','SATA : données (plat) et alimentation'],d:'Laptop : nappes plates (FPC) avec connecteurs à loquet.'},
 lcd:{t:'Dalle d’écran (laptop)',r:'Affiche l’image : c’est l’écran intégré du laptop.',o:'Dans le capot, reliée à la carte mère par une nappe eDP.',c:['Taille en pouces (ex. 14")','Résolution (ex. 1920×1080)','Technologie IPS ou OLED'],d:'Seulement sur laptop ; sur PC de bureau, l’écran est un périphérique séparé.'},
 tp:{t:'Touchpad',r:'Remplace la souris : déplacer le curseur, cliquer, faire défiler.',o:'Sous le repose-poignets, relié à la carte mère par une nappe.',c:['Surface tactile en verre ou plastique','Gestes à plusieurs doigts','Contrôleur relié en I²C'],d:'Seulement sur laptop.'},
 cam:{t:'Webcam (laptop)',r:'Capture la vidéo pour les appels et visioconférences.',o:'En haut de l’écran, reliée à la carte mère par une petite nappe.',c:['Résolution 720p ou 1080p','Micro et voyant intégrés','Module très fin'],d:'Intégrée au laptop ; sur PC de bureau, c’est une webcam USB externe.'}};
const FI_S={
 mb:{t:'Carte mère',r:'La grande carte sur laquelle on branche toutes les autres pièces. Elle les relie entre elles.',a:'C’est comme une ville : les pièces sont les maisons, et les pistes de la carte sont les routes.',o:'Vissée au fond du boîtier (ou dans la coque du laptop).',c:['On y met le processeur, la RAM, les disques et les cartes','Elle donne le courant et fait passer les données','Elle a les prises arrière : USB, écran, réseau, son'],d:'Bureau : grande carte, on peut changer les pièces. Laptop : petite carte, beaucoup de pièces sont soudées.'},
 cpu:{t:'Processeur (CPU)',r:'La pièce qui fait tous les calculs et exécute les programmes.',a:'C’est le cerveau de l’ordinateur.',o:'Posé sur la carte mère, sous le ventirad.',c:['Sa vitesse se mesure en GHz','Il a plusieurs cœurs : il fait plusieurs choses en même temps','Il chauffe, il faut le refroidir'],d:'Bureau : on peut l’enlever et le changer. Laptop : il est soudé sur la carte mère.'},
 cool:{t:'Ventirad',r:'Refroidit le processeur pour qu’il ne chauffe pas trop.',a:'C’est comme un éventail avec un radiateur.',o:'Fixé sur le processeur, avec un peu de pâte thermique entre les deux.',c:['Un radiateur en métal prend la chaleur','Un ventilateur la souffle dehors','Sans lui, le PC ralentit ou s’éteint'],d:'Bureau : gros ventirad. Laptop : tubes de cuivre plats et petit ventilateur.'},
 ram:{t:'Mémoire vive (RAM)',r:'Garde les programmes ouverts pendant qu’on les utilise. Elle s’efface quand on éteint.',a:'C’est comme une table de travail : plus elle est grande, plus on peut ouvrir de choses en même temps.',o:'Dans les slots de RAM de la carte mère.',c:['Sa taille se mesure en Go (8, 16, 32 Go)','Types : DDR4 et DDR5 (on ne peut pas les mélanger)','Plus de RAM = plus de programmes ouverts sans ralentir'],d:'Bureau : barrettes longues. Laptop : barrettes courtes, ou soudées.'},
 gpu:{t:'Carte graphique (GPU)',r:'Fabrique les images qu’on voit à l’écran.',a:'C’est le dessinateur de l’ordinateur.',o:'Dans le long port PCIe de la carte mère. L’écran se branche dessus.',c:['Elle a sa propre mémoire (VRAM)','Très utile pour les jeux, la vidéo et la 3D','Sorties HDMI et DisplayPort'],d:'Bureau : carte qu’on peut enlever. Laptop : puce soudée sur la carte mère.'},
 ssd:{t:'SSD M.2',r:'Garde les fichiers et le système même quand l’ordinateur est éteint. Il est très rapide.',a:'C’est comme une armoire où l’on range ses affaires, mais où on les retrouve tout de suite.',o:'Dans le petit slot M.2 de la carte mère, tenu par une vis.',c:['Taille en Go ou To','Beaucoup plus rapide qu’un disque dur','Aucune pièce qui bouge, donc silencieux'],d:'Le même sur bureau et laptop.'},
 sata:{t:'SSD SATA',r:'Garde les fichiers quand l’ordinateur est éteint. Plus lent qu’un SSD M.2, plus rapide qu’un disque dur.',a:'C’est une armoire rapide, de la taille d’un petit livre.',o:'Relié à la carte mère par un câble SATA, et à l’alimentation par un autre câble.',c:['Format 2,5 pouces','Branché avec deux câbles','Silencieux, aucune pièce qui bouge'],d:'Bureau : deux câbles. Laptop : se branche directement.'},
 hdd:{t:'Disque dur (HDD)',r:'Garde beaucoup de fichiers quand l’ordinateur est éteint, grâce à des disques qui tournent.',a:'C’est comme un tourne-disque qui enregistre les fichiers.',o:'Vissé dans une baie, relié par un câble SATA et un câble d’alimentation.',c:['Très grande capacité (plusieurs To)','Moins cher, mais plus lent qu’un SSD','Fragile : il ne faut pas le cogner'],d:'Bureau : 3,5 pouces. Laptop : 2,5 pouces, plus petit.'},
 psu:{t:'Alimentation',r:'Prend le courant de la prise murale et le transforme pour toutes les pièces.',a:'C’est comme le cœur qui envoie l’énergie partout.',o:'Bureau : dans le boîtier, avec des câbles vers toutes les pièces.',c:['Sa puissance se mesure en watts (W)','Transforme le 220 V en petites tensions (12 V, 5 V…)','Une alimentation trop faible fait planter le PC'],d:'Laptop : c’est le chargeur (bloc externe) avec la batterie.'},
 fan:{t:'Ventilateur',r:'Fait entrer l’air frais et sortir l’air chaud du boîtier.',a:'C’est comme le ventilateur d’une chambre.',o:'Vissé sur le boîtier, branché sur la carte mère.',c:['L’air entre devant et sort derrière','Sa vitesse change selon la chaleur','Garde toutes les pièces au frais'],d:'Laptop : un petit ventilateur qui souffle l’air sur le côté.'},
 nic:{t:'Réseau (Ethernet)',r:'Permet de connecter l’ordinateur à Internet ou à un réseau avec un câble.',a:'C’est la porte d’entrée d’Internet par câble.',o:'Puce sur la carte mère avec la prise RJ45 (ou carte dans un port PCIe).',c:['Utilise un câble réseau RJ45','Plus stable que le Wi‑Fi','Vitesse en Gb/s'],d:'Laptop : puce soudée. Beaucoup de laptops fins n’ont plus de prise RJ45.'},
 wifi:{t:'Carte Wi‑Fi',r:'Permet de se connecter à Internet sans câble.',a:'C’est une petite radio qui parle avec la box.',o:'Dans un slot de la carte mère, avec deux petits fils d’antenne.',c:['Connexion sans fil','Fait souvent aussi le Bluetooth','Les antennes captent le signal'],d:'Laptop : les antennes sont cachées dans l’écran.'},
 snd:{t:'Son',r:'Permet d’entendre le son et d’enregistrer avec un micro.',a:'C’est la voix et les oreilles de l’ordinateur.',o:'Puce son sur la carte mère, avec les prises jack.',c:['Prises pour casque et micro','Envoie le son aux haut-parleurs','Peut aussi être une carte à part'],d:'Laptop : puce soudée et deux petits haut-parleurs à l’intérieur.'},
 bat:{t:'Batterie',r:'Garde de l’énergie pour utiliser le laptop sans le brancher.',a:'C’est comme le réservoir d’essence d’une voiture.',o:'Dans le laptop, branchée sur la carte mère.',c:['Sa capacité se mesure en Wh','Elle se recharge avec le chargeur','On la débranche en premier avant de démonter'],d:'Seulement sur laptop.'},
 cmos:{t:'Pile CMOS',r:'Petite pile qui garde l’heure et les réglages quand l’ordinateur est éteint.',a:'C’est comme la pile d’une montre.',o:'Sur la carte mère.',c:['Pile ronde CR2032 de 3 V','Elle dure plusieurs années','Si elle est vide : l’heure est fausse au démarrage'],d:'Bureau : posée dans un support rond. Laptop : emballée, avec deux petits fils.'},
 dvd:{t:'Lecteur DVD',r:'Lit et enregistre des CD et des DVD.',a:'C’est comme un lecteur de musique pour disques.',o:'Bureau : à l’avant du boîtier, avec deux câbles SATA.',c:['Lit les CD et les DVD','Peut graver des disques','De moins en moins utilisé'],d:'Laptop : lecteur très fin, surtout sur les anciens modèles.'},
 cab:{t:'Câbles internes',r:'Transportent le courant et les données entre les pièces.',a:'Ce sont les tuyaux et les fils électriques de la maison.',o:'Entre l’alimentation, la carte mère et les disques.',c:['Câble 24 broches : courant pour la carte mère','Câble 8 broches : courant pour le processeur','Câble SATA : données des disques'],d:'Laptop : nappes plates et très fines.'},
 lcd:{t:'Dalle d’écran',r:'L’écran du laptop, qui affiche l’image.',a:'C’est la fenêtre de l’ordinateur.',o:'Dans le couvercle du laptop, reliée à la carte mère par une nappe.',c:['Taille en pouces (ex. 14")','Résolution : nombre de points (ex. 1920×1080)','Plus il y a de points, plus l’image est nette'],d:'Seulement sur laptop. Sur un PC de bureau, l’écran est séparé.'},
 tp:{t:'Touchpad',r:'La surface tactile qui remplace la souris sur un laptop.',a:'C’est une souris qu’on touche avec le doigt.',o:'Sous le repose-mains, relié à la carte mère par une nappe.',c:['On glisse le doigt pour bouger le curseur','On tape pour cliquer','Gestes à deux doigts pour défiler'],d:'Seulement sur laptop.'},
 cam:{t:'Webcam',r:'Petite caméra pour les appels vidéo.',a:'C’est l’œil de l’ordinateur.',o:'En haut de l’écran, reliée à la carte mère.',c:['Filme en 720p ou 1080p','Souvent avec un micro','Un voyant s’allume quand elle filme'],d:'Laptop : intégrée. PC de bureau : webcam USB à brancher.'}};
let easy=false;const FX=()=>easy?FI_S:FI_D;
const tabOf=k=>{for(const [t,v] of Object.entries(V))if(v.some(x=>x[1]===k))return t;return k};
const curTab=()=>{const b=$doc.querySelector('.seg button[aria-pressed=true]');return b?b.dataset.k:'mb'};
const sheet=$doc.getElementById('sheet');
let shLv=null;
function openFiche(tab,lv){shLv=lv==null?easy:lv;const f=(shLv?FI_S:FI_D)[tab];if(!f)return;const v=V[tab],vk=sel[tab]||(v&&v[0][1]),vl=v?v.find(x=>x[1]===vk)[0]:'';
 sheet.innerHTML=`<div class="sh-in"><div class="sh-h"><div><div class="sh-k">${vl?vl:'Fiche'}</div><h2>${f.t}</h2></div><div class="sh-btns"><button class="sh-lv">${shLv?'Version détaillée':'Version simple'}</button><button class="sh-x" aria-label="Fermer">✕</button></div></div>
 <p class="sh-r">${f.r}</p>${f.a?`<p class="sh-a">💡 ${f.a}</p>`:''}<div class="sh-b"><b>Où se trouve-t-elle ?</b> ${f.o}</div><ul>${f.c.map(x=>`<li>${x}</li>`).join('')}</ul><div class="sh-b"><b>Bureau / laptop</b> ${f.d}</div></div>`;
 sheet.hidden=false;requestAnimationFrame(()=>sheet.classList.add('on'));sheet.querySelector('.sh-x').onclick=closeFiche;sheet.querySelector('.sh-lv').onclick=()=>openFiche(tab,!shLv)}
function closeFiche(){sheet.classList.remove('on');setTimeout(()=>{sheet.hidden=true},250)}
$doc.getElementById('bInfo').onclick=()=>sheet.hidden?openFiche(curTab()):closeFiche();
/* quiz */
const qz=$doc.getElementById('quiz'),TABS=Object.keys(FI_D);
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
let Q=[],qi=0,score=0;
function makeQuiz(){const FI=FX();const order=shuf(TABS).slice(0,10);Q=order.map((t,i)=>{const v=V[t],vk=v?v[Math.random()*v.length|0][1]:t,kind=i%3;
 const others=shuf(TABS.filter(x=>x!==t)).slice(0,3);
 if(kind===0)return{t,vk,q:'Quelle est cette pièce ?',a:FI[t].t,opts:shuf([t,...others]).map(x=>FI[x].t),ex:FI[t].r};
 if(kind===1)return{t,vk,q:'À quoi sert cette pièce ?',a:FI[t].r,opts:shuf([t,...others]).map(x=>FI[x].r),ex:FI[t].t+'.'};
 return{t,vk,q:`Où se branche ou se place : ${FI[t].t} ?`,a:FI[t].o,opts:shuf([t,...others]).map(x=>FI[x].o),ex:FI[t].d}});qi=0;score=0;askQ()}
function showPiece(t,vk){if(V[t])sel[t]=vk;show(t)}
function askQ(){const x=Q[qi];showPiece(x.t,x.vk);
 qz.innerHTML=`<div class="qz-top"><span>Question ${qi+1}/${Q.length}</span><span>Score ${score}</span></div><div class="qz-bar"><i style="width:${qi/Q.length*100}%"></i></div><h3>${x.q}</h3><div class="qz-opts">${x.opts.map((o,i)=>`<button data-i="${i}">${o}</button>`).join('')}</div><div class="qz-fb" hidden></div>`;
 qz.querySelectorAll('.qz-opts button').forEach(b=>b.onclick=()=>{const ok=x.opts[+b.dataset.i]===x.a;if(ok)score++;
  qz.querySelectorAll('.qz-opts button').forEach(bb=>{bb.disabled=true;if(x.opts[+bb.dataset.i]===x.a)bb.classList.add('ok')});if(!ok)b.classList.add('ko');
  const fb=qz.querySelector('.qz-fb');fb.hidden=false;fb.innerHTML=`<p><b>${ok?'Bonne réponse !':'Pas tout à fait.'}</b> ${ok?x.ex:'Réponse : '+x.a}</p><button class="qz-next">${qi+1<Q.length?'Suivant':'Voir le score'}</button>`;
  fb.querySelector('.qz-next').onclick=()=>{qi++;qi<Q.length?askQ():endQ()}})}
function endQ(){const pct=Math.round(score/Q.length*100);qz.innerHTML=`<div class="qz-end"><div class="qz-big">${score}/${Q.length}</div><p>${pct>=80?'Excellent, tu maîtrises les pièces.':pct>=50?'Pas mal ! Revois les fiches pour progresser.':'Revois les fiches puis réessaie.'}</p><div class="qz-row"><button class="qz-next" id="qAgain">Recommencer</button><button class="qz-alt" id="qFiches">Voir les fiches</button></div></div>`;
 $doc.getElementById('qAgain').onclick=makeQuiz;$doc.getElementById('qFiches').onclick=()=>setMode('f')}
function setMode(m){$doc.querySelectorAll('.mode button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===m));const q=m==='q';
 $doc.querySelector('.bar').style.display=q?'none':'';$doc.getElementById('sub').classList.toggle('qhide',q);qz.hidden=!q;closeFiche();if(q)makeQuiz();else show(curTab())}
$doc.querySelectorAll('.mode button').forEach(b=>b.onclick=()=>setMode(b.dataset.m));
const bE=$doc.getElementById('bEasy');if(bE)bE.onclick=()=>{easy=!easy;bE.setAttribute('aria-pressed',easy);if(!sheet.hidden)openFiche(curTab(),easy);if(!qz.hidden)makeQuiz()};
let first=true;(ro=new ResizeObserver(()=>{r.setSize(stage.clientWidth,stage.clientHeight,false);if(first){show('mb');fit(false);first=false}else fit(true)})).observe(stage);
const ease=x=>1-Math.pow(1-x,3);let t0=performance.now();
r.setAnimationLoop(now=>{const dt=Math.min(.05,(now-t0)/1000);t0=now;
 if(cur){if(anim<1){anim=Math.min(1,anim+dt*1.6);const e=ease(anim);cur.position.y=(1-e)*-18;cur.rotation.y=(1-e)*-.9;cur.scale.setScalar(.9+.1*e)}
  if(cur.userData.tick)cur.userData.tick(dt)}
 VC.update(dt);r.render(sc,cam)});

return () => { VC.dispose(); ro && ro.disconnect(); r.setAnimationLoop(null); r.dispose(); r.domElement.remove(); };
}
