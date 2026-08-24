import * as THREE from "three";
import "./style.css";

document.querySelector("#app").innerHTML=`
<div id="start" class="panel"><div class="card">
<h1>✨ Особенное поздравление</h1>
<p>Ты Виолетта?</p>
<div class="row"><button class="btn" id="yes">Да ❤️</button><button class="btn secondary" id="no">Нет</button></div>
<p class="hint">Лучше смотреть на весь экран и со звуком.</p>
</div></div>
<div id="form" class="panel hidden"><div class="card">
<h1>🎂 Создадим чудо</h1><p>Введи дату рождения и выбери фотографию.</p>
<input id="date" class="field" type="date">
<input id="photo" class="field" type="file" accept="image/*">
<div class="row"><button class="btn" id="go">Начать полёт ✈️</button></div>
<p class="hint">Фото остаётся на устройстве. Каждый цвет превращается в отдельную частицу.</p>
</div></div>
<div id="status"></div>
<div class="stage"><div id="title" class="title">С ДНЁМ РОЖДЕНИЯ!</div></div>`;

const start=document.querySelector("#start"), form=document.querySelector("#form");
document.querySelector("#yes").onclick=()=>{start.classList.add("hidden");form.classList.remove("hidden")};
document.querySelector("#no").onclick=()=>{document.querySelector("#start .card p").textContent="Хитро 😄 Но сюрприз откроется только для Виолетты."};

const scene=new THREE.Scene();
scene.background=new THREE.Color(0x020617);
scene.fog=new THREE.FogExp2(0x020617,.00055);
const camera=new THREE.PerspectiveCamera(55,innerWidth/innerHeight,.1,5000);
camera.position.set(0,30,820);

const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.setSize(innerWidth,innerHeight);
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.15;
document.querySelector(".stage").appendChild(renderer.domElement);

scene.add(new THREE.AmbientLight(0x9bbcff,1.7));
const sun=new THREE.DirectionalLight(0xffffff,4.5);sun.position.set(250,500,700);scene.add(sun);
const rim=new THREE.PointLight(0x7dd3fc,1000,1800);rim.position.set(-500,150,250);scene.add(rim);

const starsGeo=new THREE.BufferGeometry(), starN=3500, starPos=new Float32Array(starN*3);
for(let i=0;i<starN;i++){starPos[i*3]=(Math.random()-.5)*3200;starPos[i*3+1]=(Math.random()-.5)*1800;starPos[i*3+2]=-Math.random()*2300-150}
starsGeo.setAttribute("position",new THREE.BufferAttribute(starPos,3));
const stars=new THREE.Points(starsGeo,new THREE.PointsMaterial({color:0xffffff,size:2.1,transparent:true,opacity:.0,sizeAttenuation:true}));
scene.add(stars);

let photoPoints, photoColors, plane, comet, bigHeart, heartParticles=[], balloons=[];
const clock=new THREE.Clock();
let started=false, photoReady=false;

function makePhotoParticles(file){
 return new Promise(resolve=>{
  const img=new Image(), url=URL.createObjectURL(file);
  img.onload=()=>{
    const c=document.createElement("canvas"), ctx=c.getContext("2d");
    const W=210,H=Math.max(1,Math.round(W*img.height/img.width)); c.width=W;c.height=Math.min(H,160);
    ctx.drawImage(img,0,0,c.width,c.height);
    const data=ctx.getImageData(0,0,c.width,c.height).data;
    const positions=[], colors=[];
    const stride=2;
    for(let y=0;y<c.height;y+=stride) for(let x=0;x<c.width;x+=stride){
      const i=(y*c.width+x)*4, a=data[i+3]/255;
      if(a>.12){
        positions.push((x-c.width/2)*4.0,(c.height/2-y)*4.0,(Math.random()-.5)*35);
        colors.push(data[i]/255,data[i+1]/255,data[i+2]/255);
      }
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
    geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
    const mat=new THREE.PointsMaterial({size:3.5,vertexColors:true,transparent:true,opacity:0,sizeAttenuation:true});
    photoPoints=new THREE.Points(geo,mat);scene.add(photoPoints);
    photoColors=colors;
    URL.revokeObjectURL(url);photoReady=true;resolve();
  };img.src=url;
 });
}

function textTargets(text){
 const c=document.createElement("canvas"),ctx=c.getContext("2d");c.width=1200;c.height=320;
 ctx.fillStyle="#fff";ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="900 220px Arial";
 ctx.fillText(text,600,160);
 const d=ctx.getImageData(0,0,c.width,c.height).data,out=[];
 for(let y=0;y<c.height;y+=3)for(let x=0;x<c.width;x+=3){
   if(d[(y*c.width+x)*4+3]>120)out.push([(x-600)*1.05,(160-y)*1.05,0]);
 }
 return out;
}
function morph(points,duration=2500){
 const a=photoPoints.geometry.attributes.position, from=a.array.slice(), n=a.count, target=new Float32Array(n*3);
 for(let i=0;i<n;i++){const p=points[i%points.length];target[i*3]=p[0];target[i*3+1]=p[1];target[i*3+2]=p[2]+(Math.random()-.5)*18}
 const start=performance.now();
 function go(now){const q=Math.min(1,(now-start)/duration),e=q*q*(3-2*q);
  for(let i=0;i<n*3;i++)a.array[i]=from[i]+(target[i]-from[i])*e;
  a.needsUpdate=true; if(q<1)requestAnimationFrame(go);
 }
 requestAnimationFrame(go);
}

function mat(color,metal=.2,rough=.5){return new THREE.MeshStandardMaterial({color,metalness:metal,roughness:rough})}
function cylinderBetween(a,b,r,material){
 const v=new THREE.Vector3().subVectors(b,a), g=new THREE.CylinderGeometry(r,r,v.length(),12);
 const m=new THREE.Mesh(g,material);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());return m;
}

function buildCropDuster(){
 const g=new THREE.Group();
 const white=mat(0xf4f7fb,.35,.32), red=mat(0xd62839,.2,.35), dark=mat(0x172033,.75,.2), glass=mat(0x18314f,.55,.12);
 // fuselage
 const fus=new THREE.Mesh(new THREE.CapsuleGeometry(31,210,10,24),white);fus.rotation.z=Math.PI/2;g.add(fus);
 const stripe=new THREE.Mesh(new THREE.CylinderGeometry(31.8,31.8,145,32),red);stripe.rotation.z=Math.PI/2;stripe.position.x=-10;g.add(stripe);
 // nose/cowling
 const cow=new THREE.Mesh(new THREE.CylinderGeometry(39,34,38,32),dark);cow.rotation.z=Math.PI/2;cow.position.x=125;g.add(cow);
 // radial engine front
 const engine=new THREE.Mesh(new THREE.CylinderGeometry(31,31,12,24),dark);engine.rotation.z=Math.PI/2;engine.position.x=145;g.add(engine);
 // cockpit
 const cab=new THREE.Mesh(new THREE.SphereGeometry(28,24,14),glass);cab.scale.set(1.65,.72,.92);cab.position.set(42,31,0);g.add(cab);
 // wings
 const wing1=new THREE.Mesh(new THREE.BoxGeometry(210,10,46),white);wing1.position.set(0,5,0);g.add(wing1);
 const wing2=new THREE.Mesh(new THREE.BoxGeometry(185,8,40),red);wing2.position.set(-5,-25,0);g.add(wing2);
 // wing struts
 for(const z of [-1,1]){g.add(cylinderBetween(new THREE.Vector3(-35,0,z*17),new THREE.Vector3(-15,-25,z*14),4,dark));}
 // tail
 const tail=new THREE.Mesh(new THREE.BoxGeometry(72,8,30),white);tail.position.set(-112,27,0);tail.rotation.z=-.2;g.add(tail);
 const fin=new THREE.Mesh(new THREE.BoxGeometry(10,70,25),red);fin.position.set(-112,30,0);fin.rotation.z=-.25;g.add(fin);
 // landing gear
 const wheelMat=dark;
 for(const z of [-1,1]){g.add(cylinderBetween(new THREE.Vector3(38,-10,z*22),new THREE.Vector3(30,-48,z*27),4,dark));
   const wheel=new THREE.Mesh(new THREE.TorusGeometry(12,5,12,24),wheelMat);wheel.rotation.y=Math.PI/2;wheel.position.set(28,-52,z*27);g.add(wheel);}
 // propeller hub and blades
 const prop=new THREE.Group();prop.position.x=153;
 const hub=new THREE.Mesh(new THREE.SphereGeometry(8,16,12),mat(0xcbd5e1,.7,.2));prop.add(hub);
 for(let i=0;i<4;i++){const blade=new THREE.Mesh(new THREE.BoxGeometry(6,75,4),mat(0x111827,.6,.25));blade.rotation.z=i*Math.PI/2;blade.position.x=4;prop.add(blade)}
 g.add(prop);g.userData.prop=prop;
 // crop sprayer details
 for(let i=-2;i<=2;i++){const nozzle=new THREE.Mesh(new THREE.CylinderGeometry(3,3,16,10),dark);nozzle.rotation.z=Math.PI/2;nozzle.position.set(i*28,-8,0);g.add(nozzle)}
 g.scale.setScalar(1.25);g.position.set(-850,-170,80);g.rotation.z=.09;scene.add(g);return g;
}

function buildSmoke(){
 const g=new THREE.Group();
 const geo=new THREE.BufferGeometry(), p=[];
 for(let i=0;i<230;i++){p.push((Math.random()-.5)*55,-i*2.2+(Math.random()-.5)*15,(Math.random()-.5)*30)}
 geo.setAttribute("position",new THREE.Float32BufferAttribute(p,3));
 g.add(new THREE.Points(geo,new THREE.PointsMaterial({color:0xffffff,size:5,transparent:true,opacity:.5})));
 scene.add(g);return g;
}

function buildComet(){
 const g=new THREE.Group();
 const core=new THREE.Mesh(new THREE.IcosahedronGeometry(75,3),new THREE.MeshStandardMaterial({color:0x7c3aed,emissive:0x301060,emissiveIntensity:1.5,roughness:.7}));
 g.add(core);
 for(let i=0;i<18;i++){const r=8+Math.random()*18, rock=new THREE.Mesh(new THREE.IcosahedronGeometry(r,1),mat(0x475569,.1,.9));rock.position.set((Math.random()-.5)*110,(Math.random()-.5)*110,(Math.random()-.5)*80);g.add(rock)}
 g.position.set(500,120,50);g.visible=false;scene.add(g);return g;
}

function heartShape(){
 const s=new THREE.Shape();s.moveTo(0,28);s.bezierCurveTo(-70,80,-145,30,-125,-35);s.bezierCurveTo(-105,-85,-40,-78,0,-30);s.bezierCurveTo(40,-78,105,-85,125,-35);s.bezierCurveTo(145,30,70,80,0,28);return s;
}
function makeBigHeart(){
 const g=new THREE.Group(),geo=new THREE.ExtrudeGeometry(heartShape(),{depth:20,bevelEnabled:true,bevelSize:7,bevelThickness:7,bevelSegments:5});
 const m=new THREE.MeshStandardMaterial({color:0xff4f81,emissive:0x7f1538,emissiveIntensity:.5,roughness:.25,metalness:.1});
 const h=new THREE.Mesh(geo,m);h.scale.setScalar(1.15);g.add(h);g.position.set(0,20,70);g.visible=false;scene.add(g);return g;
}
function heartBurst(){
 const geo=new THREE.ExtrudeGeometry(heartShape(),{depth:5,bevelEnabled:true,bevelSize:2,bevelThickness:2,bevelSegments:2});
 for(let i=0;i<120;i++){
  const h=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:new THREE.Color().setHSL(.95+Math.random()*.08,.85,.55),emissive:0x5a102d,emissiveIntensity:.3}));
  h.scale.setScalar(.045+Math.random()*.08);h.position.set(bigHeart.position.x,bigHeart.position.y,bigHeart.position.z);
  h.userData.v=new THREE.Vector3((Math.random()-.5)*9,(Math.random()-.2)*10,(Math.random()-.5)*5);scene.add(h);heartParticles.push(h);
 }
}

function collision(k){
 if(!plane)return;
 plane.position.x+=70;plane.position.y-=k*12;plane.rotation.z+=.22;
 if(k===1) comet.visible=true;
 if(k===3){plane.visible=false;document.querySelector("#title").classList.add("show");bigHeart.visible=true;setTimeout(()=>{bigHeart.visible=false;heartBurst()},850);}
}

async function run(){
 if(started)return;
 const file=document.querySelector("#photo").files[0], date=document.querySelector("#date").value;
 if(!file||!date){alert("Выбери дату и фотографию.");return}
 started=true;form.classList.add("hidden");
 await makePhotoParticles(file);
 photoPoints.material.opacity=1;
 document.querySelector("#status").textContent="Фотография оживает в цветных частицах…";
 setTimeout(()=>{morph(textTargets(date.split("-").reverse().join(".")));document.querySelector("#status").textContent="Дата собирается из частиц…"},1800);
 setTimeout(()=>{photoPoints.visible=false;plane=buildCropDuster();buildSmoke();document.querySelector("#status").textContent="Кукурузник готовится к взлёту ✈️"},5000);
 setTimeout(()=>{stars.material.opacity=1;document.querySelector("#status").textContent="Ночное небо открывается…"},7200);
 setTimeout(()=>{comet=buildComet();collision(1)},9500);
 setTimeout(()=>collision(2),11300);
 setTimeout(()=>collision(3),13100);
 setTimeout(()=>document.querySelector("#status").textContent="",14500);
}

document.querySelector("#go").onclick=run;

bigHeart=makeBigHeart();

function animate(){
 requestAnimationFrame(animate);
 const dt=clock.getDelta();
 if(plane&&plane.visible){
   plane.userData.prop.rotation.z+=dt*22;
   plane.position.x+=dt*105;
   plane.position.y+=dt*31;
   plane.rotation.z+=dt*.008;
   camera.position.x+=(plane.position.x*.06-camera.position.x)*dt*.7;
   camera.position.y+=((plane.position.y+30)*.05-camera.position.y)*dt*.7;
 }
 if(comet&&comet.visible)comet.rotation.y+=dt*.15;
 for(const h of heartParticles){h.position.addScaledVector(h.userData.v,dt*10);h.userData.v.y-=dt*1.2;h.rotation.x+=dt*2;h.rotation.z+=dt*2.5}
 stars.rotation.y+=dt*.006;
 renderer.render(scene,camera);
}
animate();

addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
