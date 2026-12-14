// @ts-nocheck
/* Visualiseur 3D des périphériques (three.js 0.128). Appelé par components/PeripheralsViewer.tsx. */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export function startPeripherals(stage) {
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


/* ---------- peripherals ---------- */
const PV3=T.Vector3,PQ=T.Quaternion;
const ptube=(pts,r0,col,seg)=>{const m=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new PV3(...p)),false,'centripetal'),Math.max(seg||64,120),r0,18),std({color:col,roughness:.42,metalness:.02}));m.castShadow=true;return m};
const dk=std({color:0x18191c,roughness:.45,metalness:.25}),dk2=std({color:0x0d0e10,roughness:.6}),org=std({color:0xff4f00,emissive:0xff4f00,emissiveIntensity:.7,roughness:.4});
const PROWS=[{y:88,h:9,u:Array(15).fill(1),k:['Échap','F1','F2','F3','F4','F5','F6','F7','F8','F9','F10','F11','F12','Suppr','Impr']},
 {y:71,u:[...Array(13).fill(1),2],k:['²','&|1','é|2','"|3',"'|4",'(|5','-|6','è|7','_|8','ç|9','à|0',')|°','=|+','⌫']},
 {y:53.5,u:[1.5,...Array(12).fill(1),1.5],k:['⇥','A','Z','E','R','T','Y','U','I','O','P','^','$','↵']},
 {y:36,u:[1.75,...Array(11).fill(1),2.25],k:['⇪','Q','S','D','F','G','H','J','K','L','M','ù','Entrée']},
 {y:18.5,u:[2.25,...Array(10).fill(1),2.75],k:['⇧','W','X','C','V','B','N','?|,','.|;','/|:','§|!','⇧']},
 {y:1,u:[1,1,1,1.25,5.5,1.25,1,1,1,1],k:['Ctrl','Fn','◇','Alt','','Alt Gr','Ctrl','◀','▼','▶']}];
const PNUM=[['Verr',0,0,1,1],['/',1,0,1,1],['*',2,0,1,1],['-',3,0,1,1],['7',0,1,1,1],['8',1,1,1,1],['9',2,1,1,1],['+',3,1,1,2],['4',0,2,1,1],['5',1,2,1,1],['6',2,2,1,1],
 ['1',0,3,1,1],['2',1,3,1,1],['3',2,3,1,1],['Entr',3,3,1,2],['0',0,4,2,1],['.',2,4,1,1]];
function keyboardFull(){const outer=new T.Group(),g=new T.Group();outer.add(g);g.position.set(-39,-43,0);const U=17.5;
 const keys=[];PROWS.forEach(r=>{let wx=-131.25;r.u.forEach((u,i)=>{keys.push({cx:wx+u*U/2,y:r.y,w:u*U-2.6,h:r.h||15.5,t:r.k[i]});wx+=u*U})});
 PNUM.forEach(([t,c,rw,wc,hr])=>{const x0=148+c*U,ytop=71+7.75-rw*U;keys.push({cx:x0+wc*U/2,y:ytop-hr*U/2,w:wc*U-2.6,h:hr*U-2.6,t})});
 const keyM=std({color:0x060607,roughness:.72,metalness:0,envMapIntensity:.06});
 const km=new T.InstancedMesh(new T.BoxGeometry(1,1,1),keyM,keys.length),m=new T.Matrix4(),q=new PQ(),s3=new PV3(),p=new PV3();
 keys.forEach((k,i)=>{m.compose(p.set(k.cx,k.y,.75),q,s3.set(k.w,k.h,1.3));km.setMatrixAt(i,m)});km.castShadow=true;g.add(km);
 const S=8,X0=-142,Y0=97,W=372,H=106;
 const leg=new T.Mesh(new T.PlaneGeometry(W,H),new T.MeshBasicMaterial({transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,map:cv(W*S,H*S,(c,w,h)=>{const X=x=>(x-X0)*S,Y=y=>(Y0-y)*S;
  keys.forEach(k=>{const x0=X(k.cx-k.w/2),y0=Y(k.y+k.h/2),kw=k.w*S,kh=k.h*S;const gr=c.createLinearGradient(0,y0,0,y0+kh);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=gr;c.fillRect(x0+4,y0+4,kw-8,kh-8);
   c.fillStyle='#ffffff';const t=k.t;if(!t)return;if(t.includes('|')){const [a,b]=t.split('|');c.font='600 30px system-ui,sans-serif';c.textAlign='left';c.fillText(a,x0+14,y0+38);c.fillText(b,x0+14,y0+kh-16)}
   else{const bg=t.length===1;c.font=(bg?'600 46px':'600 26px')+' system-ui,sans-serif';c.textAlign=bg?'center':'left';c.fillText(t,bg?x0+kw/2:x0+14,bg?y0+kh/2+16:y0+kh/2+10)}});c.textAlign='left'})}));
 leg.position.set(X0+W/2,Y0-H/2,1.62);g.add(leg);
 const base=new T.Mesh(new T.ExtrudeGeometry(rrect(386,128,9,37,44),{depth:14,bevelEnabled:true,bevelSize:2,bevelThickness:2,bevelSegments:4}),std({color:0x020203,roughness:.8,metalness:0,envMapIntensity:.05}));base.position.z=-16;base.castShadow=true;g.add(base);
 const well=new T.Mesh(new T.ShapeGeometry(rrect(374,110,4,37,44)),std({color:0x030304,roughness:.95,metalness:0,envMapIntensity:0}));well.position.z=.35;g.add(well);
 [0,1,2].forEach(i=>box(g,3,1.6,.6,std({color:0x2bd86a,emissive:0x2bd86a,emissiveIntensity:i<2?.9:0}),166+i*12,88,.4));
 box(g,180,1,.6,std({color:0x050506,roughness:.8}),-40,100.5,-6);g.add(ptube([[0,105,-8],[0,130,-8],[20,170,-10],[60,190,-12]],2.6,0x101114,40));
 outer.traverse(o=>{if(o.isMesh){o.receiveShadow=false}});
 outer.userData={acc:null,size:[400,150]};return outer}
function sculptMouse(o){o=o||{};const g=new T.Group(),L=58,W=31,q=2.6;
 const sup=(t,p)=>Math.pow(Math.max(0,1-Math.pow(Math.abs(t),p)),1/p);
 const wOf=t=>W*sup(t,2.3)*(1-.1*t),hOf=t=>30*(.55+.45*Math.exp(-Math.pow((t+.3)/.75,2)))*Math.pow(sup(t,2.6),.55);
 const S=(t,ph)=>{const c=Math.cos(ph),s=Math.sin(ph);return [wOf(t)*Math.sign(c)*Math.pow(Math.abs(c),2/q),t*L,hOf(t)*Math.pow(Math.abs(s),2/q)]};
 const grid=(p0,p1,mat)=>{const NT=96,NP=Math.max(6,Math.round((p1-p0)/PI*56)),pos=[],idx=[];
  for(let i=0;i<=NT;i++){const t=-1+2*i/NT;for(let j=0;j<=NP;j++)pos.push(...S(t,p0+(p1-p0)*j/NP))}
  for(let i=0;i<NT;i++)for(let j=0;j<NP;j++){const a=i*(NP+1)+j,b=a+NP+1;idx.push(a,b,a+1,b,b+1,a+1)}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
  const m=new T.Mesh(geo,mat);m.castShadow=true;g.add(m);return m};
 const topM=std({color:o.top||0x141518,roughness:.5,metalness:.08}),bandM=std({color:o.band||0x50545b,roughness:.6,metalness:.15});
 const ph0=.34;grid(ph0,PI-ph0,topM);grid(0,ph0,bandM);grid(PI-ph0,PI,bandM);
 const V=(a)=>new T.Vector3(...a),gm=std({color:0x030304,roughness:.9});
 const line=(pts,r0,m)=>{const tb=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(V),false,'centripetal'),90,r0,6),m);g.add(tb);return tb};
 const lift=(p,d)=>[p[0],p[1],p[2]+d];
 const gp=[];for(let t=.16;t<=.97;t+=.03)gp.push(lift(S(t,PI/2),.08));line(gp,.45,gm);
 const sp=[];for(let ph=ph0+.12;ph<=PI-ph0-.12+1e-6;ph+=.06)sp.push(lift(S(.16,ph),.08));line(sp,.42,gm);
 [ph0,PI-ph0].forEach(ph=>{const sm=[];for(let t=-.96;t<=.96;t+=.03)sm.push(S(t,ph));line(sm,.3,gm)});
 const tw=.55,wp=S(tw,PI/2),sl=Math.atan2(S(tw+.02,PI/2)[2]-S(tw-.02,PI/2)[2],.04*L);
 const rec=new T.Mesh(new T.CircleGeometry(1,40),gm);rec.scale.set(5.2,10,1);rec.position.set(wp[0],wp[1],wp[2]+.06);rec.rotation.x=-sl;g.add(rec);
 const wh=new T.Mesh(new T.CylinderGeometry(5,5,6,36),std({color:0x2c2e34,roughness:.9}));wh.rotation.set(-sl,0,PI/2);wh.position.set(0,wp[1],wp[2]-2);g.add(wh);
 for(let i=0;i<18;i++){const a=i/18*2*PI,rb=box(g,6.2,.5,.55,std({color:0x44474e,roughness:.9}),0,wp[1]+Math.sin(a)*5.05,wp[2]-2+Math.cos(a)*5.05);rb.rotation.x=-a}
 const bs=new T.Shape();for(let i=0;i<=80;i++){const t=-1+2*i/80;i?bs.lineTo(wOf(t)*.97,t*L*.99):bs.moveTo(wOf(t)*.97,t*L*.99)}for(let i=80;i>=0;i--){const t=-1+2*i/80;bs.lineTo(-wOf(t)*.97,t*L*.99)}
 const base=new T.Mesh(new T.ExtrudeGeometry(bs,{depth:.8,bevelEnabled:false}),std({color:0x070708,roughness:.9}));base.position.z=-.8;g.add(base);
 if(o.cable){const cm=std({color:o.cableCol||0x2a2c31,roughness:.6});const sr=new T.Mesh(new T.CylinderGeometry(2.4,2.9,8,16),cm);sr.position.set(0,L+2,3);g.add(sr);
  if(o.cable!=='stub')g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[0,L+5,3],[0,L+14,1.8],[4,L+32,1.8],[18,L+60,1.8],[46,L+82,1.8],[84,L+94,1.8]].map(V),false,'centripetal'),90,1.8,8),cm))}
 return g}
function mouseWired(){const outer=new T.Group(),ms=sculptMouse({cable:true});ms.position.set(-14,-20,0);outer.add(ms);outer.userData={acc:null,size:[160,190]};return outer}
function mouseP(){const outer=new T.Group(),ms=sculptMouse({color:0x24262b,accent:0x3b82f6});ms.position.x=-14;outer.add(ms);
 const rc=new T.Group();rc.position.set(52,-40,-2);outer.add(rc);box(rc,14,18,6,std({color:0x121316,roughness:.5}),0,0,0);
 const pl=new T.Group();pl.position.set(0,13,0);rc.add(pl);[[0,0,2.15,12,10,.3],[0,0,-2.15,12,10,.3],[5.85,0,0,.3,10,4.6],[-5.85,0,0,.3,10,4.6]].forEach(([x,y,z,a,b2,c])=>box(pl,a,b2,c,nickel,x,y,z));
 box(rc,8,1,.4,std({color:0x3b82f6,emissive:0x3b82f6,emissiveIntensity:.9}),0,-5,3.2);
 outer.userData={acc:null,size:[150,150]};return outer}
function usbKey(){const outer=new T.Group();
 const s=rrect(18,48,5,0,-4);const hh=new T.Path();hh.absarc(0,-22,2.6,0,2*PI,true);s.holes.push(hh);
 const al=std({map:brushed('#8c9198'),metalness:.88,roughness:.32});
 const b=new T.Mesh(new T.ExtrudeGeometry(s,{depth:7,bevelEnabled:true,bevelSize:1,bevelThickness:1,bevelSegments:4,curveSegments:24}),al);b.position.z=-3.5;b.castShadow=true;outer.add(b);
 box(outer,14,1,.4,org,0,10,4.6);
 const lab=plane(13,20,cv(260,400,(c,w,h)=>{c.fillStyle='rgba(20,22,26,.85)';c.font='800 80px system-ui,sans-serif';c.textAlign='center';c.fillText('64',w/2,190);c.font='700 46px system-ui,sans-serif';c.fillText('GB',w/2,250);c.font='600 30px system-ui,sans-serif';c.fillText('USB 3.2',w/2,320)}),1);lab.position.set(0,-6,4.55);outer.add(lab);
 box(outer,2,1,.4,std({color:0x3b82f6,emissive:0x3b82f6,emissiveIntensity:1}),5.5,-21,4.6);
 const pl=new T.Group();pl.position.set(0,26,0);outer.add(pl);
 [[0,0,2.15,12,12,.3],[0,0,-2.15,12,12,.3],[5.85,0,0,.3,12,4.6],[-5.85,0,0,.3,12,4.6]].forEach(([x,y,z,a,b2,c])=>box(pl,a,b2,c,nickel,x,y,z));
 box(pl,11.4,11,1.9,std({color:0x1f5fd6,roughness:.5}),0,.3,-1.1);[-3.6,-1.2,1.2,3.6].forEach(x=>box(pl,1.4,4,.06,gold,x,3,-.12));
 [-2.6,2.6].forEach(x=>box(pl,2,2,.32,hole,x,-1,2.2));
 const cap=new T.Group();const cp=new T.Mesh(new T.ExtrudeGeometry(rrect(19,17,4),{depth:8,bevelEnabled:true,bevelSize:1,bevelThickness:1,bevelSegments:3}),al);cp.position.set(0,27,-4);cap.add(cp);cap.visible=false;outer.add(cap);
 outer.userData={acc:cap,size:[50,90]};return outer}
function printerP(){const outer=new T.Group(),W=420,H=190,D=330;
 const wh=std({color:0xe2e4e7,roughness:.45,metalness:.05}),gr=std({color:0x2b2d32,roughness:.5,metalness:.2});
 const body=new T.Mesh(new T.ExtrudeGeometry(rrect(W,H,14),{depth:D-12,bevelEnabled:true,bevelSize:6,bevelThickness:6,bevelSegments:5}),wh);body.position.set(0,-10,-D/2+6);body.castShadow=body.receiveShadow=true;outer.add(body);
 box(outer,W-10,4,D-30,gr,0,H/2-10.5,0);
 const lidC=new T.Group();lidC.position.set(0,H/2-8,-D/2+20);outer.add(lidC);
 const lidM=new T.Mesh(new T.ExtrudeGeometry(rrect(W-16,D-40,10,0,0),{depth:16,bevelEnabled:true,bevelSize:2,bevelThickness:2,bevelSegments:3}),gr);lidM.rotation.x=-PI/2;lidM.position.set(0,0,(D-40)/2);lidM.castShadow=true;lidC.add(lidM);
 const lidO=lidC.clone();lidO.rotation.x=-1.6;lidO.visible=false;outer.add(lidO);
 const cav=new T.Group();cav.visible=false;outer.add(cav);box(cav,W-40,2,D-80,dk2,0,H/2-12,10);
 box(cav,W-60,4,6,nickel,0,H/2-8,-10);[[-30,0x111214],[30,0x111214]].forEach(([x],i)=>{box(cav,40,34,46,std({color:i?0x2b2d32:0x0d0e10,roughness:.4}),x,H/2+6,-10);
  if(i){[0x00a8e8,0xe0007a,0xffd400].forEach((c,j)=>box(cav,8,20,.5,std({color:c,roughness:.4}),x-12+j*12,H/2+6,13.3))}else box(cav,26,20,.5,std({color:0x222222}),x,H/2+6,13.3)});
 const pnl=new T.Group();pnl.position.set(-W/2+90,H/2-30,D/2+4);pnl.rotation.x=-.5;outer.add(pnl);
 box(pnl,150,46,8,gr,0,0,0);const lcd=plane(66,34,cv(330,170,(c,w,h)=>{const g2=c.createLinearGradient(0,0,0,h);g2.addColorStop(0,'#16324a');g2.addColorStop(1,'#0b1a28');c.fillStyle=g2;c.fillRect(0,0,w,h);c.fillStyle='#fff';c.font='700 34px system-ui,sans-serif';c.fillText('Prêt',22,62);c.font='500 22px system-ui,sans-serif';c.fillStyle='#9fd3ff';c.fillText('Wi‑Fi  ·  Encre 78 %',22,104);c.fillStyle='#ff6a26';c.fillRect(22,124,180,8)}),1);lcd.position.set(-30,0,4.05);pnl.add(lcd);
 [[25,10,0x2bd86a],[45,10,0xd8222a],[25,-10,0xbfc3c9],[45,-10,0xbfc3c9]].forEach(([x,y,c])=>{const bt=cyl(pnl,5,1.6,std({color:c,emissive:c===0x2bd86a?c:0x000000,emissiveIntensity:.7,roughness:.4}),x,y,4,20);void bt});
 box(outer,300,14,2,dk2,40,-22,D/2+5.2);
 const tray=new T.Group();outer.add(tray);box(tray,300,2.4,150,gr,40,-40,D/2+75);
 const pap=plane(210,140,cv(420,280,(c,w,h)=>{c.fillStyle='#fbfbf8';c.fillRect(0,0,w,h);c.fillStyle='#111';c.font='700 26px system-ui,sans-serif';c.fillText('Page de test',30,46);c.fillStyle='rgba(0,0,0,.35)';for(let i=0;i<9;i++)c.fillRect(30,70+i*20,i%3===2?220:340,6);
  [['#00a8e8',30],['#e0007a',110],['#ffd400',190],['#111',270]].forEach(([col,x])=>{c.fillStyle=col;c.fillRect(x,250-6,70,22)})}));pap.rotation.x=-PI/2;pap.position.set(40,-38.6,D/2+85);tray.add(pap);
 const back=new T.Group();back.position.set(40,H/2-10,-D/2+4);back.rotation.x=-.35;outer.add(back);box(back,250,150,3,gr,0,70,-2);const stk=box(back,212,130,6,std({color:0xfbfbf8,roughness:.8}),0,72,2);void stk;
 box(outer,8,8,1,std({color:0x2bd86a,emissive:0x2bd86a,emissiveIntensity:.8}),W/2-30,H/2-28,D/2+5.6);
 outer.userData={acc:null,setAcc:on=>{lidC.visible=!on;lidO.visible=on;cav.visible=on},size:[440,330]};return outer}
function scannerP(){const outer=new T.Group(),W=300,L=430,Hz=40;
 const wh=std({color:0x2b2d32,roughness:.45,metalness:.25});
 const b=new T.Mesh(new T.ExtrudeGeometry(rrect(W,L,12),{depth:Hz-6,bevelEnabled:true,bevelSize:3,bevelThickness:3,bevelSegments:4}),wh);b.position.z=-Hz/2+3;b.castShadow=true;outer.add(b);
 const gl=new T.Mesh(new T.PlaneGeometry(232,330),std({color:0x0b1520,roughness:.05,metalness:.6}));gl.position.set(0,-20,Hz/2+.2);outer.add(gl);
 const doc=plane(205,290,cv(410,580,(c,w,h)=>{c.fillStyle='#fbfbf8';c.fillRect(0,0,w,h);c.fillStyle='#111';c.font='800 34px system-ui,sans-serif';c.fillText('Facture n° 2645',28,60);c.fillStyle='rgba(0,0,0,.35)';for(let i=0;i<18;i++)c.fillRect(28,100+i*24,i%4===3?200:340,7);c.fillStyle='#ff4f00';c.fillRect(28,540,120,10)}));doc.position.set(0,-20,Hz/2+.4);outer.add(doc);
 const lid=new T.Group();lid.position.set(0,L/2-4,Hz/2+1);outer.add(lid);
 const lm=new T.Mesh(new T.ExtrudeGeometry(rrect(W-4,L-8,10,0,-(L-8)/2),{depth:9,bevelEnabled:true,bevelSize:2,bevelThickness:2,bevelSegments:3}),std({map:brushed('#3a3d44'),metalness:.6,roughness:.4}));lm.castShadow=true;lid.add(lm);
 box(lid,180,1,.4,org,0,-L+60,11.4);
 [[-90,0x2bd86a],[-70,0xbfc3c9],[-50,0xbfc3c9]].forEach(([x,c])=>{const k=cyl(outer,4,1.6,std({color:c,emissive:c===0x2bd86a?c:0,emissiveIntensity:.7}),x,-L/2+16,Hz/2,18);void k});
 usbC(outer,W/2+3.3,L/2-60,0,1);
 outer.userData={acc:null,setAcc:on=>{lid.rotation.x=on?-1.25:0},size:[320,450]};return outer}
function monitorP(){const outer=new T.Group(),g=new T.Group();outer.add(g);g.position.set(0,-250,0);const bm=std({color:0x18191c,roughness:.5,metalness:.4});
 const base=new T.Mesh(new T.ExtrudeGeometry(rrect(240,150,40),{depth:8,bevelEnabled:true,bevelSize:2,bevelThickness:2,bevelSegments:3}),bm);base.rotation.x=-PI/2;base.position.set(0,2,30);base.castShadow=true;g.add(base);
 box(g,44,300,22,bm,0,160,-20).rotation.x=-.08;
 const sh=new T.Mesh(new T.ExtrudeGeometry(rrect(624,372,12),{depth:22,bevelEnabled:true,bevelSize:2,bevelThickness:2,bevelSegments:3}),bm);sh.position.set(0,330,-30);sh.castShadow=true;g.add(sh);
 box(g,624,26,6,std({color:0x0e0f11,roughness:.4}),0,157,-6);
 const scr=cv(1024,576,(c,w,h)=>{const gg=c.createLinearGradient(0,0,0,h);gg.addColorStop(0,'#0b1020');gg.addColorStop(1,'#1a0f14');c.fillStyle=gg;c.fillRect(0,0,w,h);
  for(let i=0;i<5;i++){c.strokeStyle=`rgba(255,${90+i*25},${40+i*10},${.5-i*.08})`;c.lineWidth=60-i*9;c.beginPath();c.moveTo(-50,h*.7-i*30);c.bezierCurveTo(w*.3,h*.4-i*40,w*.6,h*.92-i*20,w+50,h*.5-i*35);c.stroke()}
  c.fillStyle='rgba(16,18,24,.85)';c.fillRect(0,h-44,w,44);['#ff4f00','#f2b84b','#3b82f6','#2bd86a','#9ca3af'].forEach((col,i)=>{c.fillStyle=col;c.fillRect(14+i*44,h-36,28,28)})});
 const d=new T.Mesh(new T.PlaneGeometry(604,340),new T.MeshBasicMaterial({map:scr,toneMapped:false}));d.position.set(0,336,-5.5);g.add(d);
 box(g,4,1.6,1,std({color:0x222222,emissive:0xffffff,emissiveIntensity:1}),290,152,-3);
 outer.userData={acc:null,size:[640,520]};return outer}
function webcamP(){const outer=new T.Group();
 const b=new T.Mesh(new T.ExtrudeGeometry(rrect(96,30,15),{depth:24,bevelEnabled:true,bevelSize:2,bevelThickness:2,bevelSegments:4}),dk);b.position.set(0,12,-12);b.castShadow=true;outer.add(b);
 const ring=cyl(outer,11,1.4,nickel,0,12,14,40);void ring;cyl(outer,9,1.6,std({color:0x050608,roughness:.05,metalness:.6}),0,12,14.2,40);cyl(outer,4,1.7,std({color:0x1a2a4a,roughness:.02,metalness:.8}),0,12,14.3,32);
 box(outer,2,2,.4,std({color:0x2bd86a,emissive:0x2bd86a,emissiveIntensity:1}),20,12,14.2);
 for(let i=0;i<5;i++){cyl(outer,.6,.2,hole,-38+i*3,12,14.1,8);cyl(outer,.6,.2,hole,26+i*3,12,14.1,8)}
 box(outer,30,4,3,org,0,26.6,8);
 const clip=new T.Group();outer.add(clip);box(clip,40,8,20,dk,0,-8,-6);box(clip,40,4,60,dk,0,-12,-34);box(clip,40,30,4,dk,0,-26,-62);cyl(clip,4,40,nickel,0,-4,-26,16).rotation.set(0,0,PI/2);
 outer.userData={acc:null,size:[120,110]};return outer}
function headsetP(){const outer=new T.Group(),bm=std({color:0x1a1b1f,roughness:.4,metalness:.3});
 const arc=PI*1.08,band=new T.Mesh(new T.TorusGeometry(92,6,16,80,arc),bm);band.rotation.z=(PI-arc)/2;band.position.y=10;band.castShadow=true;outer.add(band);
 const pad=new T.Mesh(new T.TorusGeometry(85,5,12,60,PI*.6),std({color:0x2a2c31,roughness:.9}));pad.rotation.z=PI*.2;pad.position.y=10;outer.add(pad);
 const or=new T.Mesh(new T.TorusGeometry(92,1.2,8,80,arc*.5),org);or.rotation.z=PI*.25;or.position.set(0,10,6.6);outer.add(or);
 [-1,1].forEach(s=>{const cup=new T.Group();cup.position.set(s*96,-50,0);outer.add(cup);
  const c=new T.Mesh(new T.CylinderGeometry(40,42,26,48),bm);c.rotation.z=PI/2;c.castShadow=true;cup.add(c);
  const cu=new T.Mesh(new T.TorusGeometry(32,10,16,48),std({color:0x222327,roughness:.95}));cu.rotation.y=PI/2;cu.position.x=-s*16;cup.add(cu);
  const plt=cyl(cup,30,1,std({map:brushed('#3a3d44'),metalness:.8,roughness:.3}),0,0,0,40);plt.rotation.set(0,0,PI/2);plt.position.x=s*13.5;
  const ring2=new T.Mesh(new T.TorusGeometry(30,1.2,8,48),org);ring2.rotation.y=PI/2;ring2.position.x=s*14.2;cup.add(ring2);
  box(outer,6,40,10,bm,s*96,-14,0)});
 outer.add(ptube([[-100,-62,10],[-92,-92,30],[-70,-110,48],[-40,-116,56]],2.2,0x1a1b1f,40));const mic=new T.Mesh(new T.SphereGeometry(8,20,14),std({color:0x101114,roughness:.95}));mic.position.set(-36,-116,57);outer.add(mic);
 outer.add(ptube([[-96,-90,-10],[-96,-140,-10],[-80,-180,-6]],2,0x101114,30));
 outer.userData={acc:null,size:[260,260]};return outer}
function speakersP(){const outer=new T.Group(),wd=std({color:0x1c1d21,roughness:.55,metalness:.2});
 [-1,1].forEach(s=>{const g=new T.Group();g.position.x=s*105;outer.add(g);
  const b=new T.Mesh(new T.ExtrudeGeometry(rrect(110,190,10),{depth:118,bevelEnabled:true,bevelSize:3,bevelThickness:3,bevelSegments:4}),wd);b.position.z=-60;b.castShadow=true;g.add(b);
  const cone=new T.Mesh(new T.CylinderGeometry(38,14,14,48,1,true),std({color:0x101113,roughness:.8,side:T.DoubleSide}));cone.rotation.x=PI/2;cone.position.set(0,-30,56);g.add(cone);
  const sur=new T.Mesh(new T.TorusGeometry(39,3,10,48),std({color:0x0b0b0c,roughness:.9}));sur.position.set(0,-30,62);g.add(sur);
  const dc=new T.Mesh(new T.SphereGeometry(12,24,12,0,2*PI,0,PI/2),std({color:0x2a2c31,roughness:.4,metalness:.4}));dc.rotation.x=PI/2;dc.position.set(0,-30,50);g.add(dc);
  const tw=new T.Mesh(new T.SphereGeometry(11,24,12,0,2*PI,0,PI/2),std({color:0x9aa0a8,metalness:.8,roughness:.25}));tw.rotation.x=PI/2;tw.position.set(0,52,61);g.add(tw);
  const tr=new T.Mesh(new T.TorusGeometry(15,2,8,40),nickel);tr.position.set(0,52,61);g.add(tr);
  box(g,60,8,2,dk2,0,-82,61.2);box(g,40,1,.4,org,0,-90,61.3);
  if(s>0){const kn=cyl(g,9,8,std({map:brushed('#8c9198'),metalness:.9,roughness:.3}),36,-80,61,32);void kn;box(g,1,6,.4,org,36,-76,69.2)}});
 outer.add(ptube([[-55,-80,-30],[-20,-100,-40],[20,-100,-40],[55,-80,-30]],2,0x101114,30));
 outer.userData={acc:null,size:[340,220]};return outer}
function extHdd(){const outer=new T.Group();
 const b=new T.Mesh(new T.ExtrudeGeometry(rrect(82,118,10),{depth:14,bevelEnabled:true,bevelSize:2,bevelThickness:2,bevelSegments:5}),std({map:brushed('#2b2e34'),metalness:.75,roughness:.35}));b.position.z=-7;b.castShadow=true;outer.add(b);
 box(outer,60,1.2,.4,std({color:0xffffff,emissive:0xffffff,emissiveIntensity:.8}),0,-50,9.2);
 const lb=plane(60,24,cv(300,120,(c,w,h)=>{c.fillStyle='rgba(255,255,255,.75)';c.font='800 54px system-ui,sans-serif';c.fillText('2 TB',10,60);c.font='500 24px system-ui,sans-serif';c.fillText('USB‑C · 1050 Mo/s',12,100)}),1);lb.position.set(0,20,9.1);outer.add(lb);
 usbC(outer,43.3,30,0,1);outer.add(ptube([[52,30,0],[78,30,0],[96,10,-4],[100,-30,-6]],2,0x101114,30));
 outer.userData={acc:null,size:[150,140]};return outer}
function usbHub(){const outer=new T.Group();
 const al=std({map:brushed('#9a9fa6'),metalness:.88,roughness:.3});
 const b=new T.Mesh(new T.ExtrudeGeometry(rrect(150,26,8),{depth:30,bevelEnabled:true,bevelSize:2,bevelThickness:2,bevelSegments:4}),al);b.position.z=-15;b.castShadow=true;outer.add(b);
 const face=new T.Mesh(new T.ShapeGeometry(rrect(146,24,7)),std({color:0x101114,roughness:.6}));face.position.z=17.05;outer.add(face);
 const sg=new T.Group();sg.position.z=17.1;sg.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0,0,1),new T.Vector3(1,0,0),new T.Vector3(0,1,0)));outer.add(sg);
 const led=c=>std({color:c,emissive:c,emissiveIntensity:1});
 [-56,-36,-16,4].forEach(x=>{usbA(sg,0,x,-1.5,1);box(outer,3,1,.4,led(0x3b82f6),x,8.6,17.4)});
 [24,38].forEach(x=>{usbC(sg,0,x,-1.5,1);box(outer,2,1,.4,led(0x2bd86a),x,8.6,17.4)});
 const slot=(x,y,w,h)=>{box(outer,w,h,.6,std({color:0x000000,roughness:.9}),x,y,17.3);box(outer,w+2,h+2,.2,std({color:0x2a2c31,roughness:.5}),x,y,17.15)};slot(56,4,14,2.2);slot(56,-6,9,1.6);
 const tl=plane(70,10,cv(560,80,(c)=>{c.fillStyle='rgba(20,22,26,.7)';c.font='700 46px system-ui,sans-serif';c.fillText('USB 3.2 HUB · 7‑en‑1',10,58)}),1);tl.rotation.x=-PI/2;tl.position.set(-30,15.1,0);outer.add(tl);
 box(outer,120,.6,1,std({color:0xff4f00,emissive:0xff4f00,emissiveIntensity:.8}),0,14.2,16);
 outer.add(ptube([[-77,0,-6],[-100,0,-10],[-130,-20,-14],[-150,-60,-16]],2.4,0x101114,40));
 const pl=new T.Group();pl.position.set(-156,-74,-16);pl.rotation.z=-.5;outer.add(pl);box(pl,11,22,6.5,al,0,0,0);const ms=new T.Mesh(new T.ExtrudeGeometry(rrect(2.5,8.3,1.2),{depth:6.6,bevelEnabled:false}),nickel);ms.rotation.x=PI/2;ms.position.set(0,-11,0);pl.add(ms);
 outer.userData={acc:null,size:[240,140]};return outer}
function gamepadP(){const outer=new T.Group(),s=new T.Shape();
 s.moveTo(-30,30);s.quadraticCurveTo(0,36,30,30);s.bezierCurveTo(60,30,75,10,78,-20);s.bezierCurveTo(82,-50,62,-62,52,-52);s.bezierCurveTo(42,-40,30,-24,0,-24);s.bezierCurveTo(-30,-24,-42,-40,-52,-52);s.bezierCurveTo(-62,-62,-82,-50,-78,-20);s.bezierCurveTo(-75,10,-60,30,-30,30);
 const b=new T.Mesh(new T.ExtrudeGeometry(s,{depth:16,bevelEnabled:true,bevelSize:6,bevelThickness:7,bevelSegments:6,curveSegments:32}),std({color:0x1b1d22,roughness:.35,metalness:.25}));b.position.z=-8;b.castShadow=true;outer.add(b);
 const stick=(x,y)=>{cyl(outer,11,2,dk2,x,y,14,32);const st=cyl(outer,8.5,6,std({color:0x2a2c31,roughness:.8}),x,y,15,32);void st;const t=new T.Mesh(new T.TorusGeometry(7,1.4,8,28),std({color:0x3a3d44,roughness:.7}));t.position.set(x,y,21.2);outer.add(t)};
 stick(-42,8);stick(22,-10);
 box(outer,7,22,4,dk,-20,-10,16);box(outer,22,7,4,dk,-20,-10,16);
 [[44,16,'Y'],[56,4,'B'],[32,4,'X'],[44,-8,'A']].forEach(([x,y,l],i)=>{const m=cyl(outer,5.2,3.4,std({color:i===3?0xff4f00:0x2f3238,roughness:.35,metalness:.2}),x,y,14,24);void m;
  const tl=plane(7,7,cv(64,64,(c)=>{c.fillStyle='rgba(255,255,255,.85)';c.font='800 44px system-ui,sans-serif';c.textAlign='center';c.fillText(l,32,48)}),1);tl.position.set(x,y,17.45);outer.add(tl)});
 [-9,9].forEach(x=>box(outer,7,3,2,dk,x,8,15.2));const hb=new T.Mesh(new T.TorusGeometry(5,1.1,8,28),org);hb.position.set(0,-6,15.6);outer.add(hb);cyl(outer,4,1.6,dk2,0,-6,14.4,24);
 [-1,1].forEach(sx=>{const bu=new T.Mesh(new T.ExtrudeGeometry(rrect(36,6,3),{depth:14,bevelEnabled:true,bevelSize:1,bevelThickness:1}),dk);bu.position.set(sx*46,33,-7);bu.rotation.z=-sx*.15;outer.add(bu)});
 box(outer,26,1,.6,org,0,24,15);
 outer.userData={acc:null,size:[200,150]};return outer}
function micP(){const outer=new T.Group(),bm=std({color:0x1a1b1f,roughness:.4,metalness:.4});
 const body=new T.Mesh(new T.CylinderGeometry(26,24,80,48),bm);body.position.y=10;body.castShadow=true;outer.add(body);
 const gr=new T.Mesh(new T.CylinderGeometry(26.4,26.4,56,48,1,true),new T.MeshStandardMaterial({map:hexTex(256,256,'#2a2c31'),roughness:.6,metalness:.5}));gr.position.y=78;outer.add(gr);
 const top=new T.Mesh(new T.SphereGeometry(26.4,32,16,0,2*PI,0,PI/2),new T.MeshStandardMaterial({map:hexTex(256,256,'#2a2c31'),roughness:.6,metalness:.5}));top.position.y=106;outer.add(top);
 const rg=new T.Mesh(new T.TorusGeometry(26.6,1.6,8,48),org);rg.rotation.x=PI/2;rg.position.y=50;outer.add(rg);
 const mu=cyl(outer,6,3,std({color:0xff4f00,emissive:0xff4f00,emissiveIntensity:.6}),0,30,25,24);void mu;
 [-1,1].forEach(s=>{box(outer,6,70,10,bm,s*32,-10,0);const kn=cyl(outer,6,6,nickel,0,0,0,20);kn.rotation.set(0,0,PI/2);kn.position.set(s*35,20,0)});
 box(outer,70,6,10,bm,0,-45,0);const bs=new T.Mesh(new T.CylinderGeometry(55,58,10,48),bm);bs.position.y=-55;bs.castShadow=true;outer.add(bs);
 outer.userData={acc:null,size:[150,280]};return outer}
/* ---------- more peripherals ---------- */
const backG=(parent,z)=>{const sg=new T.Group();sg.position.z=z;sg.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0,0,-1),new T.Vector3(-1,0,0),new T.Vector3(0,1,0)));parent.add(sg);return sg};
const ledM=c=>std({color:c,emissive:c,emissiveIntensity:1});
function flatBody(w,d,h,r,mat,bev){const m=new T.Mesh(new T.ExtrudeGeometry(rrect(w,d,r),{depth:h,bevelEnabled:true,bevelSize:bev||2,bevelThickness:bev||2,bevelSegments:4}),mat);m.rotation.x=-PI/2;m.castShadow=m.receiveShadow=true;return m}
function routerP(){const outer=new T.Group(),g=new T.Group();outer.add(g);g.position.y=-80;
 const bm=std({color:0x15161a,roughness:.42,metalness:.2});
 const b=flatBody(230,150,30,16,bm,3);b.position.y=3;g.add(b);
 const vt=new T.Mesh(new T.PlaneGeometry(190,110),std({map:hexTex(760,440,'#202228'),roughness:.6}));vt.rotation.x=-PI/2;vt.position.set(0,36.1,-6);g.add(vt);
 const lb=new T.Mesh(new T.PlaneGeometry(60,14),new T.MeshBasicMaterial({transparent:true,map:cv(480,112,(c)=>{c.fillStyle='rgba(255,255,255,.75)';c.font='800 64px system-ui,sans-serif';c.fillText('nova',10,80);c.fillStyle='#ff6a26';c.fillRect(190,60,16,16)})}));lb.rotation.x=-PI/2;lb.position.set(-70,36.2,58);g.add(lb);
 const ic=['⏻','◉','2.4','5G','▣','▣','▣','▣'];ic.forEach((s,i)=>{const x=-77+i*22;box(g,6,1.4,.6,ledM(i===1?0x3b82f6:0x2bd86a),x,24,78.4)});
 const fl=new T.Mesh(new T.PlaneGeometry(190,8),new T.MeshBasicMaterial({transparent:true,map:cv(1520,64,(c)=>{c.fillStyle='rgba(255,255,255,.55)';c.font='600 34px system-ui,sans-serif';c.textAlign='center';['POWER','INTERNET','2.4 GHz','5 GHz','LAN 1','LAN 2','LAN 3','LAN 4'].forEach((s,i)=>c.fillText(s,(i+.5)*190,44))})}));fl.position.set(0,14,78.5);g.add(fl);
 const sg=backG(g,-78);
 [-70,-48,-26,-4].forEach(x=>rj45(sg,0,-x,16,1));
 rj45(sg,0,-28,16,1);
 const wan=new T.Mesh(new T.PlaneGeometry(16,3),ledM(0x3b82f6));wan.rotation.y=PI;wan.position.set(28,26,-78.2);g.add(wan);
 usbA(sg,0,-52,16,1);
 cyl(g,4,3,bm,78,18,-81,24);cyl(g,1.2,1,std({color:0x050506}),78,18,-81.5,12);
 [-90,-30,30,90].forEach((x,i)=>{const a=new T.Group();a.position.set(x,30,-70);a.rotation.z=(i-1.5)*.08;g.add(a);
  cyl(a,6,8,bm,0,0,-4,24).rotation.x=0;
  const rod=new T.Mesh(new T.CylinderGeometry(5,6.4,150,24),bm);rod.position.y=80;rod.castShadow=true;a.add(rod);
  const tp=new T.Mesh(new T.SphereGeometry(5,24,12,0,2*PI,0,PI/2),bm);tp.position.y=155;a.add(tp)});
 [[-95,-55],[95,-55],[-95,55],[95,55]].forEach(([x,z])=>{const f=cyl(g,7,3,std({color:0x0a0a0b,roughness:.9}),x,0,z,20);f.rotation.x=0;f.position.y=1.5});
 outer.userData={acc:null,size:[260,220]};return outer}
function upsP(){const outer=new T.Group(),g=new T.Group();outer.add(g);g.position.y=-105;
 const bm=std({color:0x17181c,roughness:.5,metalness:.15});
 const b=new T.Mesh(new T.BoxGeometry(100,210,300),bm);b.position.y=105;b.castShadow=b.receiveShadow=true;g.add(b);
 const fr=new T.Mesh(new T.ExtrudeGeometry(rrect(100,210,6),{depth:8,bevelEnabled:true,bevelSize:1.5,bevelThickness:1.5,bevelSegments:3}),std({color:0x222429,roughness:.4,metalness:.2}));fr.position.set(0,105,150);fr.castShadow=true;g.add(fr);
 const sc=cv(400,240,(c,w,h)=>{c.fillStyle='#0b1f2c';c.fillRect(0,0,w,h);c.fillStyle='#7fe3ff';c.font='700 64px monospace';c.fillText('230V',24,80);c.font='600 40px monospace';c.fillText('BAT 100%',24,150);
  c.strokeStyle='#7fe3ff';c.lineWidth=5;c.strokeRect(24,180,220,40);c.fillRect(30,186,208,28);c.fillRect(244,192,10,16);c.font='600 34px monospace';c.fillText('LOAD 32%',268,214)});
 const lcd=new T.Mesh(new T.PlaneGeometry(64,38),new T.MeshStandardMaterial({map:sc,emissiveMap:sc,emissive:0xffffff,emissiveIntensity:.8,roughness:.2}));lcd.position.set(0,168,159.6);g.add(lcd);
 const pb=cyl(g,10,3,std({color:0x2a2c31,roughness:.4,metalness:.3}),0,125,159.5,40);void pb;
 const ring=new T.Mesh(new T.TorusGeometry(11.2,1,10,48),ledM(0x2bd86a));ring.position.set(0,125,159.6);g.add(ring);
 box(g,8,4,2,std({color:0x2a2c31}),-24,125,159.8);box(g,8,4,2,std({color:0x2a2c31}),24,125,159.8);
 const vt=new T.Mesh(new T.PlaneGeometry(80,80),std({map:hexTex(320,320,'#2a2c31'),roughness:.6}));vt.position.set(0,56,159.6);g.add(vt);
 const lb=new T.Mesh(new T.PlaneGeometry(60,12),new T.MeshBasicMaterial({transparent:true,map:cv(500,100,(c)=>{c.fillStyle='rgba(255,255,255,.8)';c.font='800 52px system-ui,sans-serif';c.fillText('nova UPS 1200',8,70)})}));lb.position.set(0,195,159.6);g.add(lb);
 const sock=cv(200,200,(c,w,h)=>{c.fillStyle='#0c0d0f';c.fillRect(0,0,w,h);c.fillStyle='#1d1f24';c.beginPath();c.arc(100,100,86,0,7);c.fill();c.fillStyle='#050506';[[66,100],[134,100]].forEach(([x,y])=>{c.beginPath();c.arc(x,y,12,0,7);c.fill()});c.fillStyle='#9aa0a8';c.fillRect(88,8,24,16);c.fillRect(88,176,24,16)});
 for(let i=0;i<4;i++){const p=new T.Mesh(new T.PlaneGeometry(40,40),std({map:sock,roughness:.6}));p.rotation.y=PI;p.position.set(i%2?22:-22,i<2?150:100,-150.2);g.add(p)}
 const sg=backG(g,-150);usbA(sg,0,0,50,1);
 outer.userData={acc:null,size:[130,230]};return outer}
function projectorP(){const outer=new T.Group(),g=new T.Group();outer.add(g);g.position.y=-48;
 const wm=std({color:0xe6e7ea,roughness:.45,metalness:.05});
 const b=flatBody(300,220,86,26,wm,4);b.position.y=6;g.add(b);
 const lz=-80,ly=50,fz=114;
 const bez=new T.Mesh(new T.CylinderGeometry(36,36,4,64),std({color:0x1a1b1f,roughness:.4}));bez.rotation.x=PI/2;bez.position.set(lz,ly,fz+1);g.add(bez);
 const bar=new T.Mesh(new T.CylinderGeometry(28,30,16,64),std({color:0x111214,roughness:.35,metalness:.3}));bar.rotation.x=PI/2;bar.position.set(lz,ly,fz+10);bar.castShadow=true;g.add(bar);
 for(let i=0;i<3;i++){const tr=new T.Mesh(new T.TorusGeometry(29+i*.2,1,8,64),std({color:0x2a2c31,roughness:.5}));tr.position.set(lz,ly,fz+5+i*4);g.add(tr)}
 const gl=new T.Mesh(new T.CircleGeometry(23,64),std({color:0x0d1a33,metalness:.95,roughness:.04}));gl.position.set(lz,ly,fz+18.1);g.add(gl);
 const gl2=new T.Mesh(new T.CircleGeometry(9,48),std({color:0x3a4f8a,metalness:.9,roughness:.08}));gl2.position.set(lz,ly,fz+18.2);g.add(gl2);
 const vt=new T.Mesh(new T.PlaneGeometry(140,50),std({map:hexTex(560,200,'#cfd1d5'),roughness:.6}));vt.position.set(60,50,fz+.4);g.add(vt);
 const tp=new T.Mesh(new T.PlaneGeometry(110,34),new T.MeshBasicMaterial({transparent:true,map:cv(880,272,(c)=>{c.fillStyle='rgba(20,22,26,.75)';c.font='800 70px system-ui,sans-serif';c.fillText('nova',10,90);c.font='600 34px system-ui,sans-serif';c.fillText('4000 lm · 1080p · HDMI',10,160);
  c.strokeStyle='rgba(20,22,26,.6)';c.lineWidth=5;[[600,90],[700,90],[800,90]].forEach(([x,y])=>{c.beginPath();c.arc(x,y,30,0,7);c.stroke()});c.fillStyle='#ff6a26';c.beginPath();c.arc(600,90,14,0,7);c.fill()})}));tp.rotation.x=-PI/2;tp.position.set(60,96.3,30);g.add(tp);
 const rg=new T.Mesh(new T.PlaneGeometry(50,8),std({color:0x2a2c31,roughness:.5}));rg.rotation.x=-PI/2;rg.position.set(lz,96.3,60);g.add(rg);
 const sg=backG(g,-114);hdmi(sg,0,60,40,1);hdmi(sg,0,30,40,1);usbA(sg,0,0,40,1);
 const ps=new T.Mesh(new T.PlaneGeometry(24,18),std({color:0x0b0b0c,roughness:.7}));ps.rotation.y=PI;ps.position.set(-100,40,-114.2);g.add(ps);
 [[-120,-80],[120,-80],[0,80]].forEach(([x,z])=>{const f=cyl(g,8,6,std({color:0x0a0a0b,roughness:.9}),x,0,z,20);f.rotation.x=0;f.position.y=3});
 outer.userData={acc:null,size:[310,150]};return outer}
function tabletP(){const outer=new T.Group(),g=new T.Group();outer.add(g);g.position.x=-24;
 const bm=std({color:0x131417,roughness:.55,metalness:.1});
 const b=new T.Mesh(new T.ExtrudeGeometry(rrect(280,180,14),{depth:7,bevelEnabled:true,bevelSize:2,bevelThickness:2,bevelSegments:4}),bm);b.position.z=-7;b.castShadow=b.receiveShadow=true;g.add(b);
 const at=cv(1000,640,(c,w,h)=>{c.fillStyle='#1b1c20';c.fillRect(0,0,w,h);c.fillStyle='rgba(255,255,255,.04)';for(let y=0;y<h;y+=8)for(let x=(y/8)%2*4;x<w;x+=8)c.fillRect(x,y,2,2);
  c.strokeStyle='rgba(255,255,255,.45)';c.lineWidth=5;const L=40;[[0,0,1,1],[w,0,-1,1],[0,h,1,-1],[w,h,-1,-1]].forEach(([x,y,sx,sy])=>{c.beginPath();c.moveTo(x+sx*6,y+sy*(6+L));c.lineTo(x+sx*6,y+sy*6);c.lineTo(x+sx*(6+L),y+sy*6);c.stroke()})});
 const a=new T.Mesh(new T.PlaneGeometry(200,128),std({map:at,roughness:.75}));a.position.set(20,0,2.05);g.add(a);
 for(let i=0;i<6;i++){const k=new T.Mesh(new T.ExtrudeGeometry(rrect(16,12,3),{depth:1.2,bevelEnabled:true,bevelSize:.5,bevelThickness:.5,bevelSegments:2}),std({color:0x232529,roughness:.4}));k.position.set(-112,50-i*20,1.4);k.castShadow=true;g.add(k)}
 box(g,4,1.2,.5,ledM(0x3b82f6),-112,74,2.2);
 const lb=new T.Mesh(new T.PlaneGeometry(40,8),new T.MeshBasicMaterial({transparent:true,map:cv(320,64,(c)=>{c.fillStyle='rgba(255,255,255,.5)';c.font='800 44px system-ui,sans-serif';c.fillText('nova',4,48)})}));lb.position.set(20,78,2.06);g.add(lb);
 // stylus
 const pen=new T.Group();pen.position.set(162,0,6);pen.rotation.z=.06;outer.add(pen);
 const pb=new T.Mesh(new T.CylinderGeometry(5.6,5,130,40),std({color:0x1a1b1f,roughness:.4,metalness:.2}));pb.castShadow=true;pen.add(pb);
 const grp=new T.Mesh(new T.CylinderGeometry(5.9,5.9,34,40),std({color:0x2a2c31,roughness:.85}));grp.position.y=-38;pen.add(grp);
 const tip=new T.Mesh(new T.CylinderGeometry(5,1,16,32),std({color:0x1a1b1f,roughness:.4}));tip.position.y=-73;pen.add(tip);
 const nib=new T.Mesh(new T.SphereGeometry(1.1,12,8),std({color:0xd9dce0,roughness:.5}));nib.position.y=-81;pen.add(nib);
 box(pen,2.4,7,1.4,std({color:0x3a3d44,roughness:.4}),0,-22,5.6);box(pen,2.4,7,1.4,std({color:0x3a3d44,roughness:.4}),0,-12,5.6);
 const cap=new T.Mesh(new T.SphereGeometry(5.6,24,12,0,2*PI,0,PI/2),std({color:0x1a1b1f,roughness:.4}));cap.position.y=65;pen.add(cap);
 usbC(g,141.6,60,0,1);g.add(ptube([[146,60,0],[156,72,-3],[160,96,-6],[162,104,-8]],2,0x101114,30));
 outer.userData={acc:null,size:[380,200]};return outer}
function cardReaderP(){const outer=new T.Group(),g=new T.Group();outer.add(g);g.position.x=-10;
 const bm=std({map:brushed('#3a3d44'),metalness:.7,roughness:.35});
 const b=new T.Mesh(new T.ExtrudeGeometry(rrect(64,32,6),{depth:9,bevelEnabled:true,bevelSize:1.5,bevelThickness:1.5,bevelSegments:4}),bm);b.position.z=-4.5;b.castShadow=b.receiveShadow=true;g.add(b);
 const pl=new T.Group();pl.position.set(-32,0,0);g.add(pl);
 const sh=new T.Mesh(new T.BoxGeometry(14,12.2,4.6),nickel);sh.position.set(-7,0,0);sh.castShadow=true;pl.add(sh);
 [-3,3].forEach(y=>box(pl,2.6,2.6,.2,std({color:0x050506}),-9,y,2.35));
 box(pl,12,10.6,1.6,std({color:0xf0f0ee,roughness:.6}),-7,0,-1.2);
 box(g,1,26,2.6,std({color:0x050506}),32.9,0,2);box(g,1,13,1.4,std({color:0x050506}),32.9,0,-2);
 box(g,1.6,4,.4,ledM(0x2bd86a),20,-12,6.2);
 const lb=new T.Mesh(new T.PlaneGeometry(36,10),new T.MeshBasicMaterial({transparent:true,map:cv(360,100,(c)=>{c.fillStyle='rgba(255,255,255,.75)';c.font='700 38px system-ui,sans-serif';c.fillText('SD · microSD',6,46);c.font='500 26px system-ui,sans-serif';c.fillText('USB 3.2',6,84)})}));lb.position.set(-2,4,6.05);g.add(lb);
 // SD card half inserted
 const sd=new T.Shape();sd.moveTo(-16,-12);sd.lineTo(16,-12);sd.lineTo(16,8);sd.lineTo(12,12);sd.lineTo(-16,12);sd.lineTo(-16,-12);
 const card=new T.Mesh(new T.ExtrudeGeometry(sd,{depth:2.1,bevelEnabled:false}),[std({map:cv(320,240,(c,w,h)=>{c.fillStyle='#1d3f8f';c.fillRect(0,0,w,h);c.fillStyle='#fff';c.font='800 64px system-ui,sans-serif';c.fillText('128',20,110);c.font='700 36px system-ui,sans-serif';c.fillText('GB  SDXC',20,160);c.fillStyle='#ff6a26';c.fillRect(0,190,w,50)}),roughness:.5}),std({color:0x16264f,roughness:.6})]);
 card.material[0].map.repeat.set(1/32,1/24);card.material[0].map.offset.set(.5,.5);
 card.position.set(46,0,.95);card.castShadow=true;g.add(card);
 // microSD beside
 const ms=new T.Shape();ms.moveTo(-5.5,-7.5);ms.lineTo(5.5,-7.5);ms.lineTo(5.5,4);ms.lineTo(3.5,5);ms.lineTo(3.5,7.5);ms.lineTo(-5.5,7.5);ms.lineTo(-5.5,-7.5);
 const mc=new T.Mesh(new T.ExtrudeGeometry(ms,{depth:1,bevelEnabled:false}),std({color:0x111214,roughness:.5}));mc.position.set(10,-34,-1);mc.castShadow=true;g.add(mc);
 const ml=plane(10,8,cv(200,160,(c,w,h)=>{c.fillStyle='#111214';c.fillRect(0,0,w,h);c.fillStyle='#fff';c.font='800 60px system-ui,sans-serif';c.fillText('64',20,80);c.font='600 30px system-ui,sans-serif';c.fillText('microSD',20,130)}));ml.position.set(9.5,-35,.02);g.add(ml);
 outer.userData={acc:null,size:[150,90]};return outer}

/* ---------- cables + more peripherals ---------- */
function hdmiPlug(){const p=new T.Group(),rub=std({color:0x15161a,roughness:.55});
 const b=new T.Mesh(new T.ExtrudeGeometry(rrect(30,21,5),{depth:10,bevelEnabled:true,bevelSize:1.2,bevelThickness:1.2,bevelSegments:3}),rub);b.position.set(-15,0,-5);b.castShadow=true;p.add(b);
 const tr=new T.Shape();tr.moveTo(-7,-2.25);tr.lineTo(7,-2.25);tr.lineTo(7,.6);tr.lineTo(5.6,2.25);tr.lineTo(-5.6,2.25);tr.lineTo(-7,.6);tr.lineTo(-7,-2.25);
 const ti=new T.Shape();ti.moveTo(-6.4,-1.7);ti.lineTo(6.4,-1.7);ti.lineTo(6.4,.4);ti.lineTo(5.2,1.7);ti.lineTo(-5.2,1.7);ti.lineTo(-6.4,.4);ti.lineTo(-6.4,-1.7);tr.holes.push(ti);
 const XB=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0,1,0),new T.Vector3(0,0,1),new T.Vector3(1,0,0)));
 const sh=new T.Mesh(new T.ExtrudeGeometry(tr,{depth:11,bevelEnabled:false}),nickel);sh.quaternion.copy(XB);sh.castShadow=true;p.add(sh);
 const t2=new T.Mesh(new T.BoxGeometry(10.5,10,1.2),std({color:0x0c0d0f,roughness:.7}));t2.position.set(5.6,0,0);p.add(t2);
 for(let i=0;i<10;i++)box(p,6,.5,.08,gold,7,-4.3+i*.95,.65);
 const sr=new T.Mesh(new T.CylinderGeometry(4.6,5.6,12,24),rub);sr.rotation.z=PI/2;sr.position.x=-35;p.add(sr);
 const lb=new T.Mesh(new T.PlaneGeometry(16,6),new T.MeshBasicMaterial({transparent:true,map:cv(320,120,(c)=>{c.fillStyle='rgba(255,255,255,.7)';c.font='800 64px system-ui,sans-serif';c.fillText('HDMI',10,86)})}));lb.position.set(-16,0,6.25);p.add(lb);
 return p}
function vgaPlug(){const p=new T.Group(),blue=std({color:0x1d4fb8,roughness:.45});
 const b=new T.Mesh(new T.ExtrudeGeometry(rrect(26,40,4),{depth:14,bevelEnabled:true,bevelSize:1.2,bevelThickness:1.2,bevelSegments:3}),blue);b.position.set(-14,0,-7);b.castShadow=true;p.add(b);
 box(p,1.2,48,18,nickel,0,0,0);
 const ds=new T.Shape();ds.moveTo(-15.5,4);ds.lineTo(15.5,4);ds.lineTo(13.5,-4);ds.lineTo(-13.5,-4);ds.lineTo(-15.5,4);
 const dsh=new T.Mesh(new T.ExtrudeGeometry(ds,{depth:6,bevelEnabled:false}),nickel);dsh.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0,1,0),new T.Vector3(0,0,1),new T.Vector3(1,0,0)));dsh.position.x=.6;p.add(dsh);
 const face=new T.Mesh(new T.PlaneGeometry(7.4,28),std({color:0x0c0d0f,roughness:.7}));face.rotation.y=PI/2;face.position.x=6.7;p.add(face);
 const pin=new T.MeshStandardMaterial({color:0xd9b25a,metalness:1,roughness:.3});
 [[5,2.6,0],[5,0,1.4],[5,-2.6,0]].forEach(([n,z,o])=>{for(let i=0;i<n;i++){const m=new T.Mesh(new T.CylinderGeometry(.45,.45,1.4,8),pin);m.rotation.z=PI/2;m.position.set(7.2,-(n-1)*2.75/2+i*2.75-o/2*(z>0?0:1)*0,z);p.add(m)}});
 [-1,1].forEach(s=>{const sc=new T.Group();sc.position.set(-8,s*21,0);p.add(sc);
  const hd=new T.Mesh(new T.CylinderGeometry(4,4,10,20),blue);hd.rotation.z=PI/2;sc.add(hd);
  for(let i=0;i<10;i++){const r=box(sc,10,.8,.8,blue,0,Math.cos(i/10*2*PI)*4,Math.sin(i/10*2*PI)*4);void r}
  const th=new T.Mesh(new T.CylinderGeometry(1.4,1.4,10,12),nickel);th.rotation.z=PI/2;th.position.x=9;sc.add(th)});
 const sr=new T.Mesh(new T.CylinderGeometry(5,6.4,12,24),blue);sr.rotation.z=PI/2;sr.position.x=-32;p.add(sr);
 return p}
function cableP(kind){const outer=new T.Group(),mk=kind==='vga'?vgaPlug:hdmiPlug,r0=kind==='vga'?3.6:3;
 const a=mk(),b=mk();a.position.set(-80,-40,0);a.rotation.z=-PI/2;b.position.set(80,-40,0);b.rotation.z=-PI/2;outer.add(a,b);
 const off=kind==='vga'?38:35;
 const path=[[-80,-40+off,0],[-82,10,2],[-60,70,6],[0,92,8],[60,70,6],[82,10,2],[80,-40+off,0]];
 outer.add(ptube(path,r0,0x121316,120));
 if(kind==='vga'){[-1,1].forEach(s=>{const fe=new T.Mesh(new T.CylinderGeometry(7.5,7.5,24,24),std({color:0x16171a,roughness:.5}));fe.position.set(s*81,22,1);outer.add(fe)})}
 outer.userData={acc:null,size:[220,190]};return outer}
const hdmiCableP=()=>cableP('hdmi'),vgaCableP=()=>cableP('vga');
function printer3dP(){const outer=new T.Group(),g=new T.Group();outer.add(g);g.position.y=-250;
 const blk=std({color:0x16171a,roughness:.5,metalness:.2}),alu=std({map:brushed('#2a2c31'),metalness:.75,roughness:.4}),org=std({color:0xff6a26,roughness:.45});
 box(g,330,50,270,blk,0,25,0);
 const lcd=cv(400,240,(c,w,h)=>{c.fillStyle='#0a1622';c.fillRect(0,0,w,h);c.fillStyle='#7fe3ff';c.font='700 40px monospace';c.fillText('nova P1',20,54);c.font='600 30px monospace';c.fillText('Buse  215/215°C',20,110);c.fillText('Plateau 60/60°C',20,156);c.fillStyle='#ff6a26';c.fillRect(20,190,250,22);c.strokeStyle='#7fe3ff';c.lineWidth=3;c.strokeRect(20,190,360,22);c.fillStyle='#7fe3ff';c.fillText('68%',290,212)});
 const sc=new T.Mesh(new T.PlaneGeometry(80,48),new T.MeshStandardMaterial({map:lcd,emissiveMap:lcd,emissive:0xffffff,emissiveIntensity:.8,roughness:.2}));sc.position.set(-90,26,135.2);g.add(sc);
 cyl(g,9,6,alu,-20,26,135,32);
 // heated bed + print
 box(g,240,10,240,std({map:brushed('#9aa0a6'),metalness:.8,roughness:.35}),0,66,0);
 const pt=new T.Mesh(new T.PlaneGeometry(230,230),std({map:cv(512,512,(c,w,h)=>{c.fillStyle='#1b1c20';c.fillRect(0,0,w,h);c.fillStyle='rgba(255,255,255,.05)';for(let i=0;i<4000;i++)c.fillRect(Math.random()*w,Math.random()*h,2,2);c.strokeStyle='rgba(255,106,38,.5)';c.lineWidth=2;for(let i=0;i<5;i++){c.beginPath();c.moveTo(0,i*128);c.lineTo(w,i*128);c.moveTo(i*128,0);c.lineTo(i*128,h);c.stroke()}}),roughness:.6,metalness:.3}));pt.rotation.x=-PI/2;pt.position.set(0,71.1,0);g.add(pt);
 const vp=[];for(let i=0;i<=20;i++){const t=i/20;vp.push(new T.Vector2(18+10*Math.sin(t*PI*1.2)+t*6,t*70))}
 const vase=new T.Mesh(new T.LatheGeometry(vp,48),std({color:0xff6a26,roughness:.6,side:T.DoubleSide}));vase.position.set(10,71,10);vase.castShadow=true;g.add(vase);
 // frame
 [-170,170].forEach(x=>box(g,24,400,24,alu,x,250,-20));box(g,364,24,24,alu,0,438,-20);
 // gantry
 const gy=150;[-8,8].forEach(dy=>{const r=new T.Mesh(new T.CylinderGeometry(4,4,340,16),std({color:0xd9dce0,metalness:1,roughness:.2}));r.rotation.z=PI/2;r.position.set(0,gy+dy,-4);g.add(r)});
 [-170,170].forEach(x=>box(g,40,50,40,blk,x,gy,-8));
 const hd=new T.Group();hd.position.set(10,gy,8);g.add(hd);
 box(hd,52,64,44,blk,0,6,0);box(hd,30,30,2,org,0,14,22.2);
 const fp=new T.Mesh(new T.CircleGeometry(12,32),std({map:hexTex(128,128,'#2a2c31'),roughness:.6}));fp.position.set(0,-10,22.2);hd.add(fp);
 const nz=new T.Mesh(new T.CylinderGeometry(1.2,5,12,20),std({color:0xd8a24a,metalness:1,roughness:.3}));nz.position.set(10,-34,8);hd.add(nz);
 box(hd,18,10,14,std({map:brushed('#b9bdc3'),metalness:.9,roughness:.3}),10,-24,8);
 // spool + filament
 const sp=new T.Group();sp.position.set(0,490,-20);g.add(sp);
 const fl=new T.Mesh(new T.CylinderGeometry(88,88,56,64),std({color:0xff6a26,roughness:.55}));fl.rotation.z=PI/2;sp.add(fl);
 [-31,31].forEach(x=>{const d=new T.Mesh(new T.CylinderGeometry(100,100,4,64),std({color:0x1b1c20,roughness:.4,transparent:true,opacity:.85}));d.rotation.z=PI/2;d.position.x=x;sp.add(d)});
 const hb=new T.Mesh(new T.CylinderGeometry(26,26,70,32),blk);hb.rotation.z=PI/2;sp.add(hb);
 box(g,24,60,24,alu,0,458,-20);
 outer.add(ptube([[0,150,-20],[30,60,10],[20,-20,20],[20,-56,16]],1.1,0xff6a26,40));
 outer.userData={acc:null,size:[380,600]};return outer}
function barcodeP(){const outer=new T.Group(),g=new T.Group();outer.add(g);g.position.set(-6,10,0);
 const s=new T.Shape();s.moveTo(-50,30);s.quadraticCurveTo(-40,46,-20,48);s.lineTo(48,52);s.quadraticCurveTo(62,52,62,40);s.lineTo(62,18);s.quadraticCurveTo(62,10,52,10);s.lineTo(14,8);s.quadraticCurveTo(4,6,2,-6);s.lineTo(-6,-78);s.quadraticCurveTo(-8,-88,-20,-88);s.lineTo(-30,-88);s.quadraticCurveTo(-42,-88,-40,-74);s.lineTo(-36,-10);s.quadraticCurveTo(-40,10,-50,16);s.quadraticCurveTo(-56,22,-50,30);
 const body=new T.Mesh(new T.ExtrudeGeometry(s,{depth:36,bevelEnabled:true,bevelSize:5,bevelThickness:5,bevelSegments:6,curveSegments:16}),std({color:0x1b1c20,roughness:.5,metalness:.1}));body.position.z=-18;body.castShadow=body.receiveShadow=true;g.add(body);
 const gr=new T.Mesh(new T.ExtrudeGeometry(P2([[-3,-10],[-6,-70],[-14,-76],[-34,-76],[-33,-12]]),{depth:46,bevelEnabled:true,bevelSize:1,bevelThickness:1,bevelSegments:2}),std({color:0x2a2c31,roughness:.9}));gr.position.z=-23;g.add(gr);
 const win=new T.Mesh(new T.PlaneGeometry(38,32),std({color:0x5a0d10,emissive:0xff2020,emissiveIntensity:.35,metalness:.6,roughness:.1}));win.rotation.y=PI/2;win.position.set(67.1,30,0);g.add(win);
 const tg=new T.Mesh(new T.ExtrudeGeometry(P2([[0,0],[14,2],[12,-10],[2,-16],[-2,-12]]),{depth:16,bevelEnabled:true,bevelSize:1.5,bevelThickness:1.5,bevelSegments:3}),std({color:0xff6a26,roughness:.4}));tg.position.set(6,4,-8);g.add(tg);
 box(g,8,3,1,std({color:0x2bd86a,emissive:0x2bd86a,emissiveIntensity:1}),-12,48.5,0).rotation.z=.06;
 const lb=new T.Mesh(new T.PlaneGeometry(40,10),new T.MeshBasicMaterial({transparent:true,map:cv(400,100,(c)=>{c.fillStyle='rgba(255,255,255,.7)';c.font='800 56px system-ui,sans-serif';c.fillText('nova',10,74);c.font='600 30px system-ui,sans-serif';c.fillText('SCAN',190,72)})}));lb.position.set(10,30,23.05);g.add(lb);
 const beam=new T.Mesh(new T.PlaneGeometry(70,1.2),new T.MeshBasicMaterial({color:0xff2a2a,transparent:true,opacity:.75,toneMapped:false}));beam.rotation.y=PI/2;beam.position.set(68,30,0);g.add(beam);
 g.add(ptube([[-24,-92,0],[-24,-110,0],[-10,-130,6],[30,-140,4]],3,0x101114,40));
 outer.userData={acc:null,size:[160,240]};return outer}
function fingerprintP(){const outer=new T.Group(),g=new T.Group();outer.add(g);g.position.y=14;
 const b=new T.Mesh(new T.ExtrudeGeometry(rrect(62,84,22),{depth:14,bevelEnabled:true,bevelSize:4,bevelThickness:4,bevelSegments:8}),std({color:0x1b1c20,roughness:.45,metalness:.15}));b.position.z=-10;b.castShadow=b.receiveShadow=true;g.add(b);
 const fp=cv(300,380,(c,w,h)=>{c.fillStyle='#101318';c.fillRect(0,0,w,h);c.strokeStyle='rgba(120,170,220,.45)';c.lineWidth=3;for(let i=0;i<22;i++){c.beginPath();c.ellipse(w/2+Math.sin(i)*3,h*.55,10+i*7,14+i*8.5,0,PI*1.05,PI*2.15);c.stroke()}});
 const sn=new T.Mesh(new T.ExtrudeGeometry(rrect(26,34,8),{depth:.6,bevelEnabled:false}),std({map:fp,roughness:.1,metalness:.5}));sn.material.map.repeat.set(1/26,1/34);sn.material.map.offset.set(.5,.5);sn.position.set(0,6,7.6);g.add(sn);
 const rs=rrect(31,39,10);rs.holes.push(rrect(27,35,8));
 const rm=new T.Mesh(new T.ExtrudeGeometry(rs,{depth:.8,bevelEnabled:false}),std({color:0x3b82f6,emissive:0x3b82f6,emissiveIntensity:1}));rm.position.set(0,6,7.5);g.add(rm);
 const lb=new T.Mesh(new T.PlaneGeometry(40,8),new T.MeshBasicMaterial({transparent:true,map:cv(400,80,(c)=>{c.fillStyle='rgba(255,255,255,.6)';c.textAlign='center';c.font='700 40px system-ui,sans-serif';c.fillText('nova ID',200,56)})}));lb.position.set(0,-30,8.05);g.add(lb);
 g.add(ptube([[0,-46,0],[0,-62,-1],[20,-80,-3],[50,-86,-4]],2,0x101114,30));
 outer.userData={acc:null,size:[130,170]};return outer}
function extSsdP(){const outer=new T.Group(),g=new T.Group();outer.add(g);g.position.x=-16;
 const bump=new T.Mesh(new T.ExtrudeGeometry(rrect(62,100,12),{depth:10,bevelEnabled:true,bevelSize:2,bevelThickness:2,bevelSegments:5}),std({color:0xff6a26,roughness:.8}));bump.position.z=-5;bump.castShadow=bump.receiveShadow=true;g.add(bump);
 const pl=new T.Mesh(new T.ExtrudeGeometry(rrect(54,90,9),{depth:1,bevelEnabled:true,bevelSize:.6,bevelThickness:.6,bevelSegments:3}),std({map:brushed('#2f3238'),metalness:.8,roughness:.32}));pl.position.z=6.2;g.add(pl);
 const lb=new T.Mesh(new T.PlaneGeometry(44,26),new T.MeshBasicMaterial({transparent:true,map:cv(440,260,(c)=>{c.fillStyle='rgba(255,255,255,.8)';c.font='800 76px system-ui,sans-serif';c.fillText('1 TB',10,90);c.font='600 34px system-ui,sans-serif';c.fillText('SSD NVMe portable',12,150);c.fillStyle='#ff6a26';c.fillText('USB‑C · 2000 Mo/s',12,210)})}));lb.position.set(0,18,7.9);g.add(lb);
 box(g,5,1.2,.4,std({color:0xffffff,emissive:0xffffff,emissiveIntensity:.9}),0,-38,7.9);
 const sg=new T.Group();sg.position.set(0,-52,0);sg.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0,-1,0),new T.Vector3(1,0,0),new T.Vector3(0,0,1)));g.add(sg);usbC(sg,0,0,0,1);
 g.add(ptube([[0,-56,0],[0,-80,0],[30,-96,-2],[70,-90,-4],[90,-60,-4]],2,0x101114,40));
 outer.userData={acc:null,size:[150,160]};return outer}

/* ---------- "Autres" : câbles ---------- */
const XQ=()=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0,1,0),new T.Vector3(0,0,1),new T.Vector3(1,0,0)));
const rubM=c=>std({color:c||0x15161a,roughness:.55});
function plugBody(p,len,w,h,mat,r){const b=new T.Mesh(new T.ExtrudeGeometry(rrect(len,w,r||Math.min(w,h)/2.5),{depth:h,bevelEnabled:true,bevelSize:1,bevelThickness:1,bevelSegments:3}),mat);b.position.set(-len/2,0,-h/2);b.castShadow=true;p.add(b);return b}
function relief(p,x,r1,r2,len,mat){const s=new T.Mesh(new T.CylinderGeometry(r1,r2,len,20),mat);s.rotation.z=PI/2;s.position.x=x;p.add(s)}
function dpPlug(){const p=new T.Group(),rm=rubM();plugBody(p,30,19,9,rm,4);
 const sh=new T.Shape();sh.moveTo(-8,-2.4);sh.lineTo(6.6,-2.4);sh.lineTo(8,-1);sh.lineTo(8,2.4);sh.lineTo(-8,2.4);sh.lineTo(-8,-2.4);const ih=new T.Path();ih.moveTo(-7.3,-1.8);ih.lineTo(6.2,-1.8);ih.lineTo(7.3,-.7);ih.lineTo(7.3,1.8);ih.lineTo(-7.3,1.8);ih.lineTo(-7.3,-1.8);sh.holes.push(ih);
 const m=new T.Mesh(new T.ExtrudeGeometry(sh,{depth:10,bevelEnabled:false}),nickel);m.quaternion.copy(XQ());p.add(m);box(p,9.5,11,1.1,std({color:0x0c0d0f}),5,0,0);for(let i=0;i<10;i++)box(p,6,.45,.08,gold,6,-4.5+i*1,.6);
 box(p,10,6,1.5,std({color:0x2a2c31,roughness:.4}),-12,0,5.2);relief(p,-34,4.4,5.4,12,rm);return p}
function sataPlug(){const p=new T.Group(),rm=rubM(0x111214);const b=new T.Mesh(new T.BoxGeometry(14,10,6.5),rm);b.position.x=-7;b.castShadow=true;p.add(b);
 box(p,6,9,3.4,rm,3,0,-.6);box(p,4,8,.4,std({color:0x050506}),6.2,0,.6);box(p,8,1.2,.5,nickel,-6,0,3.5);return p}
function sataPowerPlug(){const p=new T.Group(),rm=rubM(0x111214);const b=new T.Mesh(new T.BoxGeometry(14,22,6),rm);b.position.x=-7;b.castShadow=true;p.add(b);box(p,5,21,3,rm,2.5,0,-.6);box(p,4,19,.4,std({color:0x050506}),5.2,0,.6);return p}
function idePlug(){const p=new T.Group(),bm=rubM(0x111214);box(p,9,52,9,bm,0,0,0);
 const holes=new T.InstancedMesh(new T.BoxGeometry(.2,1.2,1.2),std({color:0x030304}),40),M=new T.Matrix4();for(let i=0;i<20;i++)for(let j=0;j<2;j++){M.makeTranslation(4.6,-24.1+i*2.54,-1.3+j*2.6);holes.setMatrixAt(i*2+j,M)}p.add(holes);
 box(p,3,6,4,bm,4,0,-5.5);box(p,4,50,2,std({color:0x222326}),-5.4,0,3.6);return p}
function usbAPlug(){const p=new T.Group(),rm=rubM();plugBody(p,28,16,8,rm,3);const sh=new T.Mesh(new T.BoxGeometry(12,12,4.5),nickel);sh.position.x=6;sh.castShadow=true;p.add(sh);
 box(p,11,10.6,1.8,std({color:0xf2f2f0,roughness:.6}),6.4,0,-.9);[-3,3].forEach(y=>box(p,2.6,2.6,.1,std({color:0x050506}),9,y,2.27));relief(p,-31,3.2,4.2,10,rm);return p}
function usbCPlug(){const p=new T.Group(),rm=rubM();plugBody(p,22,12,6.5,rm,3);const s=rrect(8.4,2.6,1.3);s.holes.push(rrect(7.4,1.6,.8));const m=new T.Mesh(new T.ExtrudeGeometry(s,{depth:7,bevelEnabled:false}),nickel);m.quaternion.copy(XQ());p.add(m);box(p,6.5,6,.6,std({color:0x0c0d0f}),3.5,0,0);relief(p,-25,3,3.8,9,rm);return p}
function rj45Plug(){const p=new T.Group();
 /* Connecteur 8P8C (RJ45) réaliste : corps transparent, 8 lames dorées à l'avant, 8 fils couleur T568B visibles,
    loquet sous le corps, gaine et manchon « anti-accroche » bleus. Les pièces transparentes sont dessinées en dernier. */
 const clear=std({color:0xeaf3fb,roughness:.06,metalness:0,transparent:true,opacity:.32,depthWrite:false,envMapIntensity:1.4});
 const clearSolid=std({color:0xdfeaf3,roughness:.1,metalness:0,transparent:true,opacity:.5,depthWrite:false});
 const blue=std({color:0x1f6fe0,roughness:.5});
 // corps : 21,5 × 11,7 × 8 mm, avant légèrement chanfreiné
 const sh=new T.Shape();sh.moveTo(-11,-4);sh.lineTo(10.75,-4);sh.lineTo(10.75,2.6);sh.lineTo(9.6,4);sh.lineTo(-11,4);sh.lineTo(-11,-4);
 const body=new T.Mesh(new T.ExtrudeGeometry(sh,{depth:11.7,bevelEnabled:true,bevelSize:.35,bevelThickness:.35,bevelSegments:2}),clear);
 body.rotation.x=PI/2;body.position.y=5.85;body.renderOrder=3;p.add(body);
 // 8 lames dorées à l'avant (dessus), pas de 1,02 mm
 for(let i=0;i<8;i++){const y=-3.57+i*1.02;box(p,3.2,.32,2.2,gold,8.6,y,2.6)}
 // 8 fils T568B : blanc/orange, orange, blanc/vert, bleu, blanc/bleu, vert, blanc/marron, marron
 const wc=[0xf5f2ea,0xf28a1e,0xf5f2ea,0x1f5fd6,0xf5f2ea,0x2fa84f,0xf5f2ea,0x7a4a26],stripe=[0xf28a1e,null,0x2fa84f,null,0x1f5fd6,null,0x7a4a26,null];
 wc.forEach((c,i)=>{const y=-3.57+i*1.02;const w=new T.Mesh(new T.CylinderGeometry(.44,.44,15,10),std({color:c,roughness:.45}));w.rotation.z=PI/2;w.position.set(.2,y,1.2);p.add(w);
  if(stripe[i]){for(let k=0;k<5;k++){const b=new T.Mesh(new T.CylinderGeometry(.46,.46,.9,10),std({color:stripe[i],roughness:.45}));b.rotation.z=PI/2;b.position.set(-5.5+k*2.8,y,1.2);p.add(b)}}});
 // gaine du câble qui entre dans le corps + barre de sertissage
 const jk=new T.Mesh(new T.CylinderGeometry(2.9,2.9,7,24),blue);jk.rotation.z=PI/2;jk.position.set(-7.6,0,-.6);p.add(jk);
 box(p,2.2,9.6,1.4,clearSolid,-4.2,0,3.2).renderOrder=3;
 // loquet : languette inclinée sous le corps
 const latch=new T.Mesh(new T.BoxGeometry(14,5.2,1),clearSolid);latch.position.set(.5,0,-5);latch.rotation.y=-.16;latch.renderOrder=3;p.add(latch);
 // manchon (boot) et capot qui protège le loquet
 const boot=new T.Mesh(new T.CylinderGeometry(3.6,6.2,15,28),blue);boot.rotation.z=PI/2;boot.position.x=-18.5;boot.castShadow=true;p.add(boot);
 const hood=new T.Mesh(new T.ExtrudeGeometry(rrect(9,6.4,2.2),{depth:1.6,bevelEnabled:true,bevelSize:.5,bevelThickness:.5,bevelSegments:2}),blue);hood.position.set(-10,0,-6.6);p.add(hood);
 for(let k=0;k<4;k++){const r=new T.Mesh(new T.TorusGeometry(4.4-k*.45,.32,8,28),blue);r.rotation.y=PI/2;r.position.x=-21-k*2.6;p.add(r)}
 return p}
function c13Plug(){const p=new T.Group(),rm=rubM(0x111214);plugBody(p,30,24,16,rm,5);box(p,.3,4,1.6,std({color:0x030304}),15.2,-6,1.2);box(p,.3,4,1.6,std({color:0x030304}),15.2,6,1.2);box(p,.3,1.6,4,std({color:0x030304}),15.2,0,-3.6);relief(p,-34,4,5.6,14,rm);return p}
function schukoPlug(){const p=new T.Group(),rm=rubM(0x111214);const wb=new T.Mesh(new T.CylinderGeometry(10,14,22,28),rm);wb.rotation.z=PI/2;wb.castShadow=true;p.add(wb);
 const fc=new T.Mesh(new T.CylinderGeometry(18,18,4,40),rm);fc.rotation.z=PI/2;fc.position.x=12;p.add(fc);[-4.8,4.8].forEach(y=>{const pn=new T.Mesh(new T.CylinderGeometry(2,2,19,16),nickel);pn.rotation.z=PI/2;pn.position.set(23,y,0);pn.castShadow=true;p.add(pn)});relief(p,-14,4,6,10,rm);return p}
function cableKit(mkA,mkB,offA,offB,r0,col,flat){const outer=new T.Group(),a=mkA(),b=mkB();a.position.set(-80,-40,0);a.rotation.z=-PI/2;b.position.set(80,-40,0);b.rotation.z=-PI/2;outer.add(a,b);
 const t=ptube([[-80,-40+offA,0],[-82,10,2],[-60,70,4],[0,92,5],[60,70,4],[82,10,2],[80,-40+offB,0]],r0,col,140);if(flat){t.scale.z=.35}outer.add(t);outer.userData={acc:null,size:[220,190]};return outer}
const dpCableP=()=>cableKit(dpPlug,dpPlug,40,40,3,0x121316);
const sataCableP=()=>cableKit(sataPlug,sataPlug,14,14,2.6,0xd8222a,true);
const usbCableP=()=>cableKit(usbAPlug,usbCPlug,36,30,2.2,0x121316);
const ethCableP=()=>cableKit(rj45Plug,rj45Plug,26,26,2.6,0x1f6fe0);
const powerCableP=()=>cableKit(schukoPlug,c13Plug,19,41,3.6,0x111214);
function sataPowerCableP(){const o=cableKit(sataPowerPlug,sataPowerPlug,14,14,1,0x111214);o.children.pop();
 const cols=[0xf2c230,0x111214,0xd8222a,0x111214,0xf28a1e];cols.forEach((c,i)=>{const y=-8+i*4;o.add(ptube([[-80-y,-26,0],[-84-y*.6,10,2],[-60-y*.4,70+y*.2,4],[0,92+y*.5,5],[60+y*.4,70+y*.2,4],[84+y*.6,10,2],[80+y,-26,0]],1.1,c,140))});return o}
function ideCableP(){const outer=new T.Group(),W=50,L=230;
 const geo=new T.PlaneGeometry(L,W,100,1),pos=geo.attributes.position;for(let i=0;i<pos.count;i++){const x=pos.getX(i),u=(x+L/2)/L;pos.setZ(i,22*Math.sin(u*PI*2)*Math.sin(u*PI));}geo.computeVertexNormals();
 const tx=cv(1024,256,(c,w,h)=>{c.fillStyle='#b9bcc1';c.fillRect(0,0,w,h);for(let i=0;i<40;i++){c.fillStyle=i%2?'rgba(0,0,0,.10)':'rgba(255,255,255,.18)';c.fillRect(0,i*h/40,w,h/80)}c.fillStyle='#d8222a';c.fillRect(0,0,w,h/40);c.fillStyle='rgba(20,22,26,.55)';c.font='600 30px monospace';c.fillText('UL 2651  AWG28  80C 300V',300,150)});
 const rib=new T.Mesh(geo,std({map:tx,roughness:.6,side:T.DoubleSide}));rib.castShadow=true;outer.add(rib);
 [-L/2-4,40,L/2+4].forEach((x,i)=>{const p=idePlug();p.rotation.z=0;p.position.set(x,0,22*Math.sin(((x+L/2)/L)*PI*2)*Math.sin(((x+L/2)/L)*PI)+(i===1?4.5:0));if(i===0)p.rotation.z=PI;outer.add(p)});
 outer.userData={acc:null,size:[260,90]};return outer}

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
const F={kb:keyboardFull,mouse:mouseWired,mouseW:mouseP,usb:usbKey,printer:printerP,scanner:scannerP,monitor:monitorP,webcam:webcamP,headset:headsetP,speakers:speakersP,hdd:extHdd,hub:usbHub,pad:gamepadP,mic:micP,router:routerP,ups:upsP,proj:projectorP,tablet:tabletP,reader:cardReaderP,hdmiC:hdmiCableP,vgaC:vgaCableP,p3d:printer3dP,bar:barcodeP,finger:fingerprintP,essd:extSsdP,dpC:dpCableP,sataC:sataCableP,spC:sataPowerCableP,ideC:ideCableP,usbC2:usbCableP,ethC:ethCableP,pwrC:powerCableP};
const ACCL={usb:'Bouchon',printer:'Ouvrir le capot',scanner:'Ouvrir le couvercle'};
const cache={};
const get=k=>{if(!cache[k]){const m=F[k]();m.visible=false;VC.piv.add(m);cache[k]=m}return cache[k]};
let cur=null,anim=1,accOn=false;
function fit(keep){const w=stage.clientWidth,h=stage.clientHeight,a=w/h;cam.aspect=a;cam.updateProjectionMatrix();if(!cur)return;
 let [sw,sh]=cur.userData.size;const turn=a<.85&&sw>sh*1.3;cur.rotation.z=turn?PI/2:0;if(turn)[sw,sh]=[sh,sw];VC.fit(sw,sh,keep,a)}
const press=(id,on)=>$doc.getElementById(id).setAttribute('aria-pressed',on);
function setAcc(){const u=cur.userData,b=$doc.getElementById('bHs'),has=!!(u.acc||u.setAcc);b.style.display=has?'':'none';b.title=ACCL[curK]||'';b.setAttribute('aria-label',ACCL[curK]||'Accessoire');
 if(u.setAcc)u.setAcc(accOn);else if(u.acc)u.acc.visible=accOn}
let curK='kb';
function show(k){curK=k;$doc.querySelectorAll('.seg button').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.k===k);if(b.dataset.k===k)b.scrollIntoView({inline:'nearest',block:'nearest'})});
 const m=get(k);if(m===cur)return;if(cur)cur.visible=false;cur=m;m.visible=true;setAcc();anim=0;fit('new')}
$doc.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>show(b.dataset.k));
/* groups: Périphériques / Autres */
(()=>{const gb=[...$doc.querySelectorAll('.grp button')];if(!gb.length)return;const setG=gp=>{gb.forEach(b=>b.setAttribute('aria-pressed',b.dataset.g===gp));let first=null;$doc.querySelectorAll('.seg button').forEach(b=>{const on=(b.dataset.g||'p')===gp;if(b.style)b.style.display=on?'':'none';if(on&&!first)first=b});const cur=$doc.querySelector('.seg button[aria-pressed=true]');if(!cur||(cur.dataset.g||'p')!==gp)first&&show(first.dataset.k)};gb.forEach(b=>b.onclick=()=>setG(b.dataset.g));setG('p')})();

$doc.getElementById('bHs').onclick=()=>{accOn=!accOn;press('bHs',accOn);setAcc()};
$doc.getElementById('bRot').onclick=()=>{VC.setAuto(!VC.auto)};
if(matchMedia('(prefers-reduced-motion:reduce)').matches){VC.setAuto(false)}
let first=true;(ro=new ResizeObserver(()=>{r.setSize(stage.clientWidth,stage.clientHeight,false);if(first){show('kb');fit(false);first=false}else fit(true)})).observe(stage);
const ease=x=>1-Math.pow(1-x,3);let t0=performance.now();
r.setAnimationLoop(now=>{const dt=Math.min(.05,(now-t0)/1000);t0=now;
 if(cur&&anim<1){anim=Math.min(1,anim+dt*1.6);const e=ease(anim);cur.position.y=(1-e)*-18;cur.rotation.y=(1-e)*-.9;cur.scale.setScalar(.9+.1*e)}
 VC.update(dt);r.render(sc,cam)});

return () => { VC.dispose(); ro && ro.disconnect(); r.setAnimationLoop(null); r.dispose(); r.domElement.remove(); };
}
