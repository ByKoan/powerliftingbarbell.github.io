// kg, diámetro y grosor (mm), color, color del texto
const P=[[25,450,27,'#c4101f','#fff'],[20,450,23,'#0d4fae','#fff'],[15,400,22,'#efbd00','#111'],[10,325,22,'#0d7a42','#fff'],[5,228,22,'#e9e9e6','#111'],[2.5,190,18,'#151617','#fff'],[1.25,160,14,'#aeb4bb','#111'],[.5,134,9,'#aeb4bb','#111'],[.25,115,7,'#aeb4bb','#111']];
let kg=180,collars=true,micro=false,plates=[];
try{const s=JSON.parse(localStorage.getItem('ipf'));if(s){kg=+s.kg||180;collars=!!s.collars;micro=!!s.micro}}catch(e){}
const $=id=>document.getElementById(id),es=n=>n.toLocaleString('es-ES',{maximumFractionDigits:2}),base=()=>collars?25:20;

let T=window.THREE,R,scene,cam,rig,floor,view='q',th=.6,ph=1.3,zoom=1,tx=0;
const mats={};
function canvasTex(w,h,fn){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'));const t=new T.CanvasTexture(c);t.anisotropy=8;return t}
const std=(color,metalness,roughness,extra={})=>new T.MeshStandardMaterial({color:new T.Color(color).convertSRGBToLinear(),metalness,roughness,...extra});
function init(){
  R=new T.WebGLRenderer({canvas:$('c'),antialias:true,alpha:true});
  R.setPixelRatio(Math.min(devicePixelRatio,2));
  R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
  scene=new T.Scene();cam=new T.PerspectiveCamera(32,1,.1,300);
  // entorno de estudio para los reflejos del metal
  const env=new T.Scene();env.background=new T.Color(0x22252b);
  [[0,20,0,30,1,12,6],[-22,6,10,1,14,20,3],[22,4,-8,1,8,24,2],[0,5,25,30,4,1,1.5]].forEach(([x,y,z,w,h,d,i])=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:new T.Color(i,i,i)}));m.position.set(x,y,z);env.add(m)});
  scene.environment=new T.PMREMGenerator(R).fromScene(env,.04).texture;
  const sun=new T.DirectionalLight(0xffffff,1.4);sun.position.set(5,14,9);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-14,right:14,top:10,bottom:-10});sun.shadow.bias=-.0005;scene.add(sun,new T.AmbientLight(0xffffff,.2));
  // tarima: madera en el centro y goma a los lados
  const wood=canvasTex(512,512,g=>{g.fillStyle='#a9773f';g.fillRect(0,0,512,512);for(let i=0;i<900;i++){g.fillStyle=`rgba(${Math.random()<.5?'60,30,5':'230,180,110'},.12)`;g.fillRect(Math.random()*512,Math.random()*512,1+Math.random()*2,30+Math.random()*120)}g.fillStyle='#0005';for(let x=0;x<512;x+=64)g.fillRect(x,0,2,512)});
  wood.encoding=T.sRGBEncoding;
  floor=new T.Group();
  [[0,12,std('#ffffff',0,.55,{map:wood})],[-10,8,std('#17181b',0,.92)],[10,8,std('#17181b',0,.92)]].forEach(([x,w,m])=>{const f=new T.Mesh(new T.PlaneGeometry(w,14),m);f.rotation.x=-Math.PI/2;f.position.x=x;f.receiveShadow=true;floor.add(f)});
  rig=new T.Group();scene.add(floor,rig);
  const grain=canvasTex(256,256,g=>{for(let y=0;y<256;y+=2)for(let x=0;x<256;x+=2){const v=110+Math.random()*40|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(x,y,2,2)}});
  grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(6,6);
  mats.chrome=std('#cfd3d7',1,.17);mats.dark=std('#34373d',.9,.35);
  const knurl=canvasTex(128,128,g=>{g.fillStyle='#fff';g.fillRect(0,0,128,128);g.strokeStyle='#555';g.lineWidth=3;for(let i=-128;i<256;i+=16){g.beginPath();g.moveTo(i,0);g.lineTo(i+128,128);g.moveTo(i,128);g.lineTo(i+128,0);g.stroke()}});
  mats.knurl=len=>{const t=knurl.clone();t.needsUpdate=true;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(6,len*7);return std('#b9bec4',1,.45,{map:t,bumpMap:t,bumpScale:.012})};
  P.forEach(([w,,,c,tc])=>{
    const face=canvasTex(1024,1024,g=>{g.translate(512,512);g.fillStyle=g.strokeStyle=tc;g.textAlign='center';g.textBaseline='middle';
      g.lineWidth=6;g.globalAlpha=.5;g.beginPath();g.arc(0,0,455,0,7);g.stroke();g.globalAlpha=1;
      for(const a of [0,Math.PI]){g.save();g.rotate(a);g.font='900 150px Archivo,Arial';g.fillText(es(w),0,-320);g.font='700 52px Archivo,Arial';g.fillText('KG',0,-215);g.fillText('CALIBRADO',0,330);g.restore()}});
    face.encoding=T.sRGBEncoding;
    mats[w]={body:new T.MeshPhysicalMaterial({color:new T.Color(c).convertSRGBToLinear(),metalness:.55,roughness:.45,clearcoat:.7,clearcoatRoughness:.22,bumpMap:grain,bumpScale:.004}),face:std('#ffffff',.2,.4,{map:face,transparent:true})};
  });
  bindOrbit();new ResizeObserver(()=>{const c=$('c');R.setSize(c.clientWidth,c.clientHeight,false);cam.aspect=c.clientWidth/c.clientHeight;frame()}).observe($('c'));
  document.fonts&&document.fonts.ready.then(()=>frame());
}
function add(geo,mat,x){const m=new T.Mesh(geo,mat);m.position.x=x;m.castShadow=m.receiveShadow=true;rig.add(m);return m}
function cyl(r,len,x,mat){add(new T.CylinderGeometry(r,r,len,64),mat,x).rotation.z=Math.PI/2}
function build(){
  rig.children.forEach(m=>{m.geometry.dispose();if(m.material.map&&m.material.bumpMap){m.material.map.dispose();m.material.dispose()}});rig.clear();
  cyl(.145,13.14,0,mats.chrome);
  [[0,1.2],[-3.6,4.2],[3.6,4.2]].forEach(([x,l])=>cyl(.147,l,x,mats.knurl(l)));
  [-4.05,4.05].forEach(x=>cyl(.1485,.07,x,mats.chrome));
  let low=.38;
  for(const d of [-1,1]){
    cyl(.38,.3,d*6.72,mats.chrome);cyl(.25,4.13,d*8.935,mats.chrome);cyl(.19,.03,d*11.01,mats.dark);
    let off=6.87;
    plates.forEach(p=>{
      const [w,dia,th_]=p,r=dia/200,t=th_/100,h=t/2,i=h*.55,rim=r*.88,hub=Math.min(r*.4,.6);low=Math.max(low,r);
      const pts=[[.255,-h],[hub,-h],[hub+.04,-i],[rim-.04,-i],[rim,-h],[r-.03,-h],[r,-h+.03],[r,h-.03],[r-.03,h],[rim,h],[rim-.04,i],[hub+.04,i],[hub,h],[.255,h],[.255,-h]].map(a=>new T.Vector2(a[0],a[1]));
      const x=d*(off+h);
      add(new T.LatheGeometry(pts,96),mats[w].body,x).rotation.z=Math.PI/2;
      for(const s of [-1,1]){const f=add(new T.CircleGeometry(rim-.05,96),mats[w].face,x+s*(i+.002));f.rotation.y=s*Math.PI/2;f.castShadow=false;
      }
      cyl(.3,t+.012,x,mats.chrome);
      off+=t+.008;
    });
    if(collars){cyl(.52,.2,d*(off+.11),mats.chrome);cyl(.36,.4,d*(off+.41),mats.dark);cyl(.13,.34,d*(off+.41),mats.chrome);const l=add(new T.BoxGeometry(.14,.75,.14),mats.chrome,d*(off+.41));l.position.y=.55}
  }
  floor.position.y=-low;
}
function setView(v){
  view=v;zoom=1;
  [th,ph,tx]={q:[.62,1.28,0],f:[0,1.52,0],m:[.75,1.3,8.2],d:[1.57,1.5,7]}[v];
  document.querySelectorAll('[data-v]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v));frame();
}
function frame(){
  if(!R)return;
  const k=Math.tan(cam.fov*Math.PI/360),span={q:21,f:23.5,m:7,d:6.5}[view];
  const dist=zoom*Math.max(span/(2*k*cam.aspect),(view==='q'||view==='f'?7:6.5)/(2*k));
  cam.position.set(tx+dist*Math.sin(ph)*Math.sin(th),dist*Math.cos(ph),dist*Math.sin(ph)*Math.cos(th));
  cam.lookAt(tx,.3,0);cam.updateProjectionMatrix();R.render(scene,cam);
}
function bindOrbit(){
  const c=$('c'),pts=new Map();
  c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);pts.set(e.pointerId,e)};
  c.onpointerup=c.onpointercancel=e=>pts.delete(e.pointerId);
  c.onpointermove=e=>{
    const o=pts.get(e.pointerId);if(!o)return;
    if(pts.size===2){const q=[...pts.values()].find(a=>a.pointerId!==e.pointerId),was=Math.hypot(o.clientX-q.clientX,o.clientY-q.clientY),now=Math.hypot(e.clientX-q.clientX,e.clientY-q.clientY);zoom*=was/(now||1)}
    else{th-=(e.clientX-o.clientX)*.007;ph=Math.min(1.54,Math.max(.25,ph-(e.clientY-o.clientY)*.006))}
    zoom=Math.min(2.2,Math.max(.4,zoom));pts.set(e.pointerId,e);frame();
  };
  c.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.min(2.2,Math.max(.4,zoom*(1+e.deltaY*.001)));frame()},{passive:false});
}

function render(){
  const step=micro?.5:2.5;
  kg=Math.min(500,Math.max(base(),Math.round(kg/step)*step));
  let r=Math.round((kg-base())*2);plates=[];
  for(const p of P){if(!micro&&p[0]<1)continue;while(r>=p[0]*4){plates.push(p);r-=p[0]*4}}
  $('tot').textContent=es(kg);
  $('sub').textContent=`${es(kg*2.20462)} lb · ${es((kg-base())/2)} kg de discos por lado`;
  for(const id of ['num','range']){const i=$(id);i.min=base();i.max=500;i.step=step;i.value=kg}
  $('col').setAttribute('aria-pressed',collars);$('micro').setAttribute('aria-pressed',micro);
  const n=new Map();plates.forEach(p=>n.set(p,(n.get(p)||0)+1));
  $('list').textContent=[...n].map(([p,c])=>`${c} × ${es(p[0])} kg`).join('  ·  ')||'Sin discos';
  $('discs').innerHTML=P.filter(p=>micro||p[0]>=1).map(p=>`<button class="disc" style="background:${p[3]};color:${p[4]}" data-add="${p[0]*2}" aria-label="Añadir pareja de ${es(p[0])} kg">${es(p[0])}</button>`).join('');
  if(R){build();frame()}
  try{localStorage.setItem('ipf',JSON.stringify({kg,collars,micro}))}catch(e){}
}
document.addEventListener('click',e=>{
  const a=e.target.closest('[data-add]'),v=e.target.closest('[data-v]');
  if(v)return setView(v.dataset.v);
  if(a)kg+=+a.dataset.add;else if(e.target.id==='col')collars=!collars;else if(e.target.id==='micro')micro=!micro;else return;
  render();
});
$('range').oninput=e=>{kg=+e.target.value;render()};
$('num').onchange=e=>{kg=+e.target.value||base();render()};
try{init()}catch(e){R=null;$('c').replaceWith(Object.assign(document.createElement('p'),{textContent:'No se ha podido iniciar el 3D en este navegador.',style:'position:absolute;bottom:70px;left:20px'}))}
render();setView('q');
