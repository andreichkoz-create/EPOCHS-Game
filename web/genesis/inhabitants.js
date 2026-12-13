// Local +Z is forward for all species. Bake each rigid segment to a single draw.
import * as T from 'https://esm.sh/three@0.180.0';
const {sin,cos,PI}=Math, sides=[-1,1], shared=new T.MeshStandardMaterial({vertexColors:true,roughness:.89});
const sphere=new T.SphereGeometry(1,10,7), up=new T.Vector3(0,1,0);
function joint(parent,x=0,y=0,z=0){
 const node=new T.Group();node.position.set(x,y,z);parent?.add(node);return node;
}
function piece(node,geometry,color,pos,scale,rotation){
 const m=new T.Object3D();m.position.set(...pos);m.scale.set(...scale);
 if(rotation?.isQuaternion)m.quaternion.copy(rotation);else if(rotation)m.rotation.set(...rotation);
 m.updateMatrix();
 const buf=node.batch??={v:[],n:[],c:[],i:[]},start=buf.v.length/3;
 const {position,normal}=geometry.attributes,p=new T.Vector3(),rgb=new T.Color(color);
 const matrix=new T.Matrix3().getNormalMatrix(m.matrix);
 for(let i=0;i<position.count;i++){
  p.fromBufferAttribute(position,i).applyMatrix4(m.matrix);buf.v.push(p.x,p.y,p.z);
  p.fromBufferAttribute(normal,i).applyNormalMatrix(matrix);buf.n.push(p.x,p.y,p.z);
  const shade=.91+.09*p.y;buf.c.push(rgb.r*shade,rgb.g*shade,rgb.b*shade);
 }
 for(const i of geometry.index.array)buf.i.push(start+i);
}
function oval(node,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
 piece(node,sphere,color,[x,y,z],[w,h,d],[rx,ry,rz]);
}
function taper(node,color,a,b,r1,r2){
 const v=new T.Vector3(...b).sub(new T.Vector3(...a));
 const q=new T.Quaternion().setFromUnitVectors(up,v.clone().normalize());
 piece(node,new T.CylinderGeometry(r2,r1,v.length(),8),color,a.map((n,i)=>(n+b[i])/2),[1,1,1],q);
}
// Each profile ring specifies elevation, half width, depth and forward offset.
function form(node,color,rings,fringe=0){
 const g=new T.BufferGeometry(),v=[],indices=[],N=20;
 for(let j=0;j<rings.length;j++){
  const [y,w,d,z=0]=rings[j];
  for(let i=0;i<N;i++){
   const a=i*2*PI/N;
   v.push(w*sin(a),y+(j===0?fringe*(sin(a)+.38*(i%2)):0),z+d*cos(a));
   const k=j*N+i,l=j*N+(i+1)%N;
   if(j)indices.push(k-N,l-N,k,k,l-N,l);
  }
 }
 for(let i=1,b=v.length/3-N;i<N-1;i++)indices.push(0,i+1,i,b,b+i,b+i+1);
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(indices);g.computeVertexNormals();
 piece(node,g,color,[0,0,0],[1,1,1]);
}
function finish(root,id){
 root.traverse(node=>{
  if(!node.batch)return;
  const {v,n,c,i}=node.batch,g=new T.BufferGeometry();
  for(const [key,data] of [['position',v],['normal',n],['color',c]])g.setAttribute(key,new T.Float32BufferAttribute(data,3));
  g.setIndex(i);const mesh=new T.Mesh(g,shared);mesh.castShadow=mesh.receiveShadow=true;
  mesh.userData.id=id;node.add(mesh);delete node.batch;
 });
 return root;
}
export function disposeRig(root){root.traverse(m=>m.geometry?.dispose())}
export const appearance=p=>[p.id,p.sex,p.age<12?'child':p.age<18?'youth':p.age>=57?'elder':'adult'].join('/');
const hide=0x65402c,boot=0x432c24,flax=0xdfbd83,ink=0x241a19;
export function human(p){
 const id=p.id,young=p.age<18,child=p.age<12,female=p.sex==='ж',elder=p.age>=57;
 const skin=[0xb86e47,0xd78e60,0x985039,0xe3a072,0xbb7950][id%5];
 const hair=elder?0xb1aaa0:[0x36211c,0x211c1b,0x532c20,0x322420,0x6a3922][id%5];
 const dye=[0x287a77,0xa54827,0xd18d35,0x476879,0x893936,0x757045,0x2a6464][id%7];
 const root=joint(),hips=joint(root,0,1.02),body=joint(hips),head=joint(body,0,.79,.016);
 const shoulder=child?.236:female?.252:.295;
 const rig=root.rig={hips,body,head,arms:[],legs:[],elder,child,female,look:appearance(p),phase:id,asleep:0};
 root.userData.id=id;
 form(body,dye,[[-.14,.274,.18],[.05,.235,.159],[.23,.215,.143],[.46,shoulder,.18],[.57,shoulder*.88,.142],[.64,.105,.11]],.045);
 form(hips,hide,[[-.28,.319,.221],[-.07,.26,.18],[.04,.24,.163]],.037);
 form(body,boot,[[.012,.261,.183],[.1,.247,.172]]);
 oval(body,flax,0,.057,.18,.051,.038,.015);
 oval(body,hide,.228,.003,.114,.085,.106,.064);
 taper(body,skin,[0,.56,0],[0,.8,0],.105,.096);
 // Overlapping pelt, hem, cross-body strap and carved beads.
 taper(body,hide,[-shoulder*.73,.57,.104],[.156,.09,.15],.048,.033);
 for(let k=0;k<12;k++){
  const a=k*PI/6;
  oval(body,k%3===0?0xa5744b:0x865938,shoulder*.89*sin(a),.544+.045*sin(a),.14*cos(a),.095,.084+(k%3)*.016,.082,0,0,-sin(a)*.4);
 }
 for(let k=-3;k<=3;k++)oval(body,k===0?0x66c6bb:flax,k*.037,.397+.011*k*k,.201,.019,k===0?.04:.018,.019);
 head.scale.setScalar(child?1.27:1);
 head.scale.x*=.93+.035*(id%5);
 head.scale.y*=.95+.034*(id%4);
 form(head,skin,[[-.154,.065,.076,.065],[-.115,female?.118:.144,.135,.034],[-.015,.169,.162,.024],[.098,.177,.169,.012],[.173,.14,.136],[.212,.062,.07]]);
 oval(head,hair,0,.125,-.038,.191,.153,.188);
 oval(head,hair,-.056,.169,.109,.147,.068,.087,.08,.2,.29);
 oval(head,hair,.106,.154,.103,.08,.065,.065,0,0,-.55);
 const eyes=rig.eyes=joint(head,0,.021,.177);
 for(const s of sides){
  oval(head,skin,s*.169,-.005,0,.036,.055,.028);
  oval(head,hair,s*.157,.064,.05,.031,.086,.061);
  oval(eyes,0xffe6c6,s*.072,0,0,.035,.017,.009,0,s*.34);
  oval(eyes,ink,s*.071,0,.007,.015,.017,.008);
  oval(eyes,0xffffff,s*.067,.006,.015,.004,.004,.003);
  oval(head,hair,s*.074,.061,.17,.052,.01,.012,0,s*.36,s*(id%3-1)*.12);
  if(female)oval(head,flax,s*.183,-.063,.017,.012,.026,.014);
 }
 oval(head,skin,0,-.018,.183,.025+.003*(id%4),.045,.032);
 oval(head,0x783c31,0,-.082,.182,.047,.009,.009);
 if(female||id%4===0){
  oval(head,hair,0,.038,-.131,.181,.22,.115);
  if(id%3!==0){
   oval(head,hair,0,.24,-.125,.132,.122,.128);
   oval(head,dye,0,.188,-.122,.132,.027,.125);
  }else for(let j=0;j<5;j++)oval(head,j===4?dye:hair,.03*sin(j*3),-.1-j*.076,-.19,.079-j*.008,.074,.065);
 }else if(!young&&(id%3!==0||elder)){
  oval(head,hair,0,-.133,.096,.141,elder?.126:.081,.101);
  for(const s of sides){
   oval(head,hair,s*.128,-.073,.081,.043,.097,.057,0,0,s*-.32);
   oval(head,hair,s*.04,-.063,.185,.054,.017,.018,0,0,-s*.2);
  }
 }
 for(const s of sides){
  const arm=joint(body,s*shoulder,.508),elbow=joint(arm,0,-.308),hand=joint(elbow,0,-.288);
  rig.arms.push({arm,elbow,hand,s});
  oval(arm,skin,0,-.08,0,.089,.148,.093);
  taper(arm,skin,[0,-.12,0],[0,-.31,0],.082,.061);
  oval(elbow,skin,0,-.059,0,.069,.119,.071);
  taper(elbow,skin,[0,-.07,0],[0,-.286,0],.069,.043);
  taper(elbow,hide,[0,-.18,0],[0,-.26,0],.063,.054);
  oval(hand,skin,0,-.04,0,.05,.083,.059);
  oval(hand,skin,-s*.038,-.024,.039,.025,.048,.024);
  const leg=joint(hips,s*.133),knee=joint(leg,0,-.46),foot=joint(knee,0,-.458);
  rig.legs.push({leg,knee,foot,s});
  taper(leg,hide,[0,0,0],[0,-.44,0],.13,.089);
  oval(knee,hide,0,0,0,.091,.103,.093);
  taper(knee,boot,[0,-.065,0],[0,-.46,0],.1,.066);
  for(let k=0;k<3;k++)oval(knee,k===0?flax:hide,0,-.11-k*.115,0,.106-.007*k,.023,.106-.007*k);
  oval(foot,boot,0,-.033,.061,.093,.076,.167);
 }
 rig.bundle=joint(rig.arms[1].hand);
 for(const x of [-.045,.045])taper(rig.bundle,0x93643f,[x,0,-.32],[x,0,.37],.042,.05);
 rig.rock=joint(rig.arms[0].hand);oval(rig.rock,0x747b79,0,-.09,.02,.094,.082,.07);
 return finish(root,id);
}
const mix=(a,b,k)=>a+(b-a)*k;
export function poseHuman(root,p,t,dt,moving){
 const r=root.rig,a=p.action||'',sleep=a==='спит',reach=!moving&&/ягоды|материал|камень|рыбу|растение|древесину|соединяет/.test(a);
 const talk=!moving&&a==='общается',eat=!moving&&(/пьёт|ест|еда/.test(a)||t<r.eating);
 const k=1-Math.exp(-dt*12),beat=t*3+p.id;
 r.asleep=mix(r.asleep,+sleep,k*.65);
 r.phase+=dt*(moving?8:1);
 const stride=moving?sin(r.phase):0,work=reach?.46+.16*sin(beat):0;
 r.hips.position.y=mix(1.02+.049*Math.abs(stride)-work*.24,.237,r.asleep);
 r.hips.rotation.set(-1.54*r.asleep,.092*stride,0);
 r.body.rotation.set((r.elder?.13:.028)+work+.018*sin(beat),-.19*stride+(talk?.13*sin(beat):0),.02*stride);
 r.body.scale.z=1+.025*sin(beat);
 r.head.rotation.set(work*.52+(talk?.08*sin(beat*1.5):-.045),sin(t*1.3+p.id)*(moving?.08:.29),.04*cos(beat));
 r.eyes.scale.y=sleep||sin(t*1.83+p.id)>.997?.04:1;
 r.bundle.visible=/несёт материалы|древесину/.test(a);r.rock.visible=reach&&/камень/.test(a);
 for(const {arm,elbow,hand,s} of r.arms){
  const gesture=talk&&s>0,feeding=eat&&s<0;
  arm.rotation.x=mix(arm.rotation.x,feeding?-.92:gesture?-.54+.31*sin(beat):reach?-.88+s*.35*cos(beat):sleep?-.75:s*stride*.48,k);
  arm.rotation.z=s*(gesture?.36:feeding?-.26:.116+.024*sin(beat));
  elbow.rotation.x=mix(elbow.rotation.x,feeding?-1.98:gesture?-.85:reach?-.68:sleep?-1.45:-.19-.13*Math.abs(stride),k);
  hand.rotation.x=-.06+.1*sin(beat);
 }
 for(const {leg,knee,foot,s} of r.legs){
  const lift=moving?Math.max(0,s*cos(r.phase)):0;
  leg.rotation.x=mix(leg.rotation.x,-s*stride*.54-work*.82-lift*.27-r.asleep*.6,k);
  knee.rotation.x=mix(knee.rotation.x,work*1.6+lift*.83+r.asleep*.85,k);
  foot.rotation.x=-.65*(leg.rotation.x+knee.rotation.x);
 }
}

export function animal(a){
 const deer=a.species==='олень',root=joint(),body=joint(root),y=deer?1.19:.76;
 const coat=deer?[0xac6032,0xbc7544,0x965631][a.id%3]:[0x583f35,0x493731,0x6a4836][a.id%3];
 const cream=deer?0xf7dfb3:0x91694c,soot=deer?0x683d29:0x322725;
 const neck=joint(body,0,y+.04,deer?.48:.45),head=joint(neck,0,deer?.73:.09,deer?.41:.39);
 const tail=joint(body,0,y+.12,deer?-.78:-.68);
 const r=root.rig={body,neck,head,tail,ears:[],legs:[],deer,phase:a.id,graze:0};
 oval(body,coat,0,y,0,deer?.347:.428,deer?.395:.487,deer?.899:.816);
 oval(body,coat,0,y+.037,.38,deer?.331:.434,deer?.426:.528,.51);
 oval(body,cream,0,y-(deer?.242:.34),.006,.26,.166,.63);
 oval(body,cream,0,y+.02,-.717,.238,.265,.211);
 if(deer){
  taper(neck,coat,[0,0,0],[0,.735,.42],.277,.145);
  oval(neck,cream,0,.4,.386,.134,.374,.106,.53);
  oval(tail,cream,0,-.116,-.085,.102,.2,.08,.54);
  oval(tail,coat,0,-.097,-.129,.085,.169,.054,.54);
  for(const s of sides)for(let i=0;i<7;i++){
   const z=-.57+.135*i,b=.16+.063*sin(i*4);
   oval(body,0xecc087,s*.345*Math.sqrt(1-(z/.899)**2-(b/.395)**2),y+b,z,.009,.022,.031);
  }
  r.antlers=joint(head,0,.112,-.013);
  for(const s of sides){
   const points=[[s*.09,0,0],[s*.21,.19,-.1],[s*.39,.36,-.185],[s*.46,.55,-.25],[s*.405,.77,-.28]];
   for(let i=0;i<4;i++){
    taper(r.antlers,0xb79066,points[i],points[i+1],.044-.009*i,.035-.009*i);
    if(i)taper(r.antlers,0xe3c69d,points[i],[s*(.12+i*.1),points[i][1]+.235,points[i][2]+.16],.029,.004);
   }
  }
 }else{
  oval(neck,coat,0,0,.09,.38,.45,.43);
  for(let i=0;i<17;i++){
   const z=-.55+i*.079,b=y+.24+.24*sin((z+.55)*1.74);
   taper(body,soot,[0,b-.09,z],[0,b+.1+.033*sin(i),z-.095],.095,.008);
  }
  taper(tail,soot,[0,0,0],[0,-.31,-.142],.031,.021);
  oval(tail,soot,0,-.34,-.15,.049,.087,.042);
 }
 const w=deer?.196:.297;
 oval(head,coat,0,0,0,w,deer?.224:.315,deer?.249:.34);
 const length=deer?.389:.494;
 taper(head,coat,[0,-.04,.063],[0,-.126,length],w*.86,w*.48);
 oval(head,deer?ink:0xb67c6c,0,-.119,length,w*.53,.087,.067);
 oval(head,cream,0,-.184,length*.66,w*.52,.056,.136);
 for(const s of sides){
  const ear=joint(head,s*w*.68,deer?.105:.174,-.061);r.ears.push({ear,s});
  oval(ear,coat,0,.112,0,.077,deer?.184:.146,.051);
  oval(ear,0xc58273,0,.136,.038,.045,.112,.021);
  oval(head,soot,s*w*.805,.028,.115,.049,.055,.048);
  oval(head,ink,s*w*.884,.033,.135,.037,.039,.037);
  oval(head,0xfff8d7,s*w*.961,.048,.161,.011,.011,.011);
  if(!deer){
   oval(head,ink,s*.067,-.12,length+.059,.026,.034,.014);
   taper(head,0xf4deb0,[s*.116,-.191,.301],[s*.222,-.035,.373],.044,.006);
  }
  for(const front of [true,false]){
   const hip=joint(body,s*(deer?.2:.264),y,front?.481:-.495);
   const h=(y-.1)/2,bend=front?-.065:.086;
   const knee=joint(hip,0,-h,bend),ankle=joint(knee,0,-h,-bend);
   r.legs.push({hip,knee,ankle,s,front});
   oval(hip,coat,0,-.055,0,deer?.156:.176,deer?.334:.28,front?.18:.243);
   taper(hip,coat,[0,-.1,0],[0,-h,bend],deer?.122:.138,.064);
   oval(knee,soot,0,0,0,.073,.082,.074);
   taper(knee,soot,[0,0,0],[0,-h,-bend],.056,.042);
   oval(ankle,ink,0,-.034,.025,.073,.072,.113);
  }
 }
 return finish(root);
}
export function poseAnimal(root,a,t,dt,moving,fast){
 const r=root.rig,age=a.age??30;
 root.scale.setScalar(.53+.47*Math.min(1,age/30));
 if(r.antlers)r.antlers.visible=age>=27&&a.id%3!==1;
 r.phase+=dt*(fast?11.2:5.4);
 const u=r.phase,step=moving?sin(u):0;
 r.graze=mix(r.graze,!fast&&sin(t*.72+a.id)>.72?1:0,1-Math.exp(-dt*3));
 r.body.position.y=Math.abs(step)*(fast?.123:.036);
 r.body.rotation.x=fast?.087*cos(u):0;
 r.neck.rotation.x=(r.deer?2.36:1.04)*r.graze+(fast?.24:.042*sin(u));
 r.head.rotation.set(.08+.06*cos(t*3)-r.graze*.77,.16*sin(t*1.6+a.id),.037*sin(u));
 r.tail.rotation.y=.62*sin(t*4+a.id);
 for(const {ear,s} of r.ears)ear.rotation.z=-s*(.86+.22*sin(t*2+s+a.id)**14);
 for(const {hip,knee,ankle,s,front} of r.legs){
  const phase=u+(front?0:PI)+(s===1?(fast?.77:PI):0);
  const lift=moving?Math.max(0,cos(phase)):0;
  hip.rotation.x=moving?-sin(phase)*(fast?.63:.36)-lift*.24:0;
  knee.rotation.x=lift*(fast?.78:.49);
  ankle.rotation.x=-.7*(hip.rotation.x+knee.rotation.x);
 }
}
export function fishModel(){
 const root=joint(),tail=joint(root,0,0,-.261);root.rig={tail};
 oval(root,0x316573,0,0,0,.108,.146,.414);
 oval(root,0xc1dbce,0,-.063,.025,.1,.091,.341);
 oval(root,0xc07d58,0,.139,-.047,.017,.068,.121,-.5);
 for(const s of sides){
  oval(root,ink,s*.073,.027,.275,.024,.024,.024);
  oval(root,0xc58553,s*.116,-.035,.034,.098,.014,.042,0,s*.65);
  oval(tail,0xe09555,0,s*.055,-.171,.035,.075,.161,s*.54);
 }
 return finish(root);
}
