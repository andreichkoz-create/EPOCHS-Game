// Render-only landscape. Never consume the simulation's random stream.
import * as T from 'https://esm.sh/three@0.180.0';
const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
const rand=i=>{const n=Math.sin(i*12.9898+4.41)*43758.5453;return n-Math.floor(n)};
export const center=z=>-4+1.35*Math.sin(z*.09)+.53*Math.cos(z*.21);
export const width=z=>4.65+.45*Math.cos(z*.19);
export const bank=(x,z)=>Math.abs(x-center(z))-width(z);
export function height(x,z){
 const h=Math.sin(x*.065)*1.5+Math.cos(z*.075)*2+Math.sin((x+z)*.035)*2+Math.max(0,(Math.abs(x)-43)*.15);
 const d=bank(x,z);
 return .7+.65*Math.tanh(d*.86)+smooth(d/12)*(h+1.8+.28*Math.sin(.53*x)*Math.cos(.42*z));
}
function geometry(vertices,colors){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.computeVertexNormals();return g;
}
function pine(layers,sides){
 const v=[],c=[];
 for(let i=0;i<layers;i++){
  const y=-2.65+i*4.85/layers,r=2.15-i*1.52/layers;
  const point=k=>{const a=k*Math.PI*2/sides+i*.7,s=r*(k%2?.78:1);
   return [s*Math.cos(a),y+rand(k%sides+i*24)*.46,s*Math.sin(a)]};
  for(let j=0;j<sides;j++){
   const tone=.57+i*.38/layers+rand(j+i*31)*.23;
   v.push(...point(j+1),...point(j),0,y+2.9-i*.22,0);
   c.push(tone,tone,tone,tone,tone,tone,1.28,1.25,1.04);
  }
 }
 return geometry(v,c);
}
export function landscape({scene,ground,river,riverBank,crowns,trunks,grass,ambient,sun,renderer,cloudLayer,streamRipples}){
 const tint=new T.Color(),obj=new T.Object3D();
 const pos=ground.geometry.attributes.position,colors=[];
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i),d=bank(x,z);
  const a=Math.sin(x*.18+Math.cos(.39*z))+Math.cos(z*.23+x*.07)+Math.sin(z*.7+x*.41)*.38;
  tint.set('#92ba82').lerp(new T.Color('#ffed94'),clamp(.45+a*.26+rand(i)*.27));
  tint.lerp(new T.Color('#ffca8c'),smooth((2.3-d+rand(i)*.7)/2));
  tint.multiplyScalar(.83+.32*rand(i));colors.push(...tint.toArray());
 }
 ground.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 ground.material.vertexColors=true;ground.material.flatShading=true;
 river.position.y=.7;crowns.castShadow=trunks.castShadow=true;
 riverBank.visible=false;streamRipples.visible=false;cloudLayer.position.y=35;
 river.geometry.dispose();
 const water=new T.PlaneGeometry(1,170,16,220),wp=water.attributes.position,blues=[];
 for(let i=0;i<wp.count;i++){
  const z=-wp.getY(i),f=wp.getX(i)*2;
  wp.setX(i,center(z)+4+f*(width(z)+.15));
  tint.set('#15889b').lerp(new T.Color('#85e3c2'),Math.abs(f)**2).multiplyScalar(.82+rand(i)*.32);
  blues.push(...tint.toArray());
 }
 water.setAttribute('color',new T.Float32BufferAttribute(blues,3));river.geometry=water;
 river.material=new T.MeshStandardMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,opacity:.93});
 river.receiveShadow=true;
 const glints=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:0xe1ffff,transparent:true,opacity:.68,depthWrite:false,side:T.DoubleSide}),330);
 glints.frustumCulled=false;scene.add(glints);
 crowns.geometry.dispose();crowns.geometry=pine(5,14);crowns.material.vertexColors=true;
 crowns.material.side=T.DoubleSide;crowns.receiveShadow=true;trunks.receiveShadow=true;
 for(let i=0;i<crowns.count;i++)crowns.setColorAt(i,tint.set(['#9ad6c9','#f4e299','#a6c8b3','#e5ffbd','#bfe0df'][i%5]).multiplyScalar(.55+rand(i)*.68));
 // Continuous ridges surrounding the original map, with snow on tall peaks.
 const hills=new T.PlaneGeometry(440,440,176,176);hills.rotateX(-Math.PI/2);
 const hp=hills.attributes.position,stone=[];
 function mountain(x,z){
  const edge=Math.max(Math.abs(x),Math.abs(z))-85;
  const ridge=Math.sin(.082*x+.04*z)*.4+Math.cos(.122*z-.06*x)*.3+Math.sin(.19*x+.12*z)*.13;
  return height(x,z)+smooth(edge/55)*(31+ridge*33+rand(x*32+z)*4)+smooth(edge/12)*5;
 }
 for(let i=0;i<hp.count;i++){
  const x=hp.getX(i),z=hp.getZ(i),h=mountain(x,z);
  hp.setY(i,h);
  tint.set('#537e5c').lerp(new T.Color('#667381'),smooth((h-8)/18)).lerp(new T.Color('#f5faff'),smooth((h+rand(i)*9-34)/7));
  stone.push(...tint.multiplyScalar(.75+rand(i)*.35).toArray());
 }
 hills.setAttribute('color',new T.Float32BufferAttribute(stone,3));
 const idx=hills.index.array,faces=[];
 for(let i=0;i<idx.length;i+=3){
  if([idx[i],idx[i+1],idx[i+2]].some(k=>Math.max(Math.abs(hp.getX(k)),Math.abs(hp.getZ(k)))>85))faces.push(...idx.slice(i,i+3));
 }
 hills.setIndex(faces);hills.computeVertexNormals();
 scene.add(new T.Mesh(hills,new T.MeshLambertMaterial({vertexColors:true,flatShading:true})));
 const distant=new T.InstancedMesh(pine(2,6),new T.MeshLambertMaterial({vertexColors:true,color:'#285554'}),2500);
 for(let i=0;i<distant.count;i++){
  const a=rand(i)*6.283,r=(84+rand(i+3100)*34)/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)));
  const x=Math.round(r*Math.cos(a)/2.5)*2.5,z=Math.round(r*Math.sin(a)/2.5)*2.5;
  obj.position.set(x,mountain(x,z)+.48,z);obj.scale.setScalar(.75+rand(i+6000)*.75);obj.updateMatrix();distant.setMatrixAt(i,obj.matrix);
 }
 scene.add(distant);
 const blades=[],tones=[];
 for(let i=0;i<8;i++){
  const a=i*2.4,x=.36*Math.cos(a),z=.36*Math.sin(a),s=.08;
  blades.push(x-s,-.32,z-s,x+s,-.32,z+s,x*1.6,.15+.46*rand(i),z*1.6+.1);
  tones.push(.46,.51,.44,.46,.51,.44,1.3,1.18,.89);
 }
 grass.geometry.dispose();grass.geometry=geometry(blades,tones);grass.material.vertexColors=true;grass.receiveShadow=true;
 const meadow=new T.InstancedMesh(grass.geometry,grass.material,innerWidth<700?7600:14500);
 for(let i=0;i<meadow.count;i++){
  const x=156*rand(i+60)-78,z=156*rand(i+18000)-78,d=bank(x,z);
  const s=d<.25?0:(.44+rand(i)*.78)*(d<1.4?1.9:1);
  obj.position.set(x,height(x,z)+s*.27,z);obj.rotation.y=rand(i)*6;obj.scale.setScalar(s);obj.updateMatrix();
  meadow.setMatrixAt(i,obj.matrix);meadow.setColorAt(i,tint.set(i%4?'#fffbd9':'#b0d297'));
 }
 meadow.receiveShadow=true;scene.add(meadow);
 const gravel=new T.InstancedMesh(new T.DodecahedronGeometry(1),new T.MeshStandardMaterial({flatShading:true}),950);
 for(let i=0;i<gravel.count;i++){
  const z=rand(i+80)*168-84,x=center(z)+(i%2?1:-1)*(width(z)+rand(i+950)*2-.6);
  const s=.07+rand(i)**4*.64;
  obj.position.set(x,height(x,z),z);obj.scale.set(s,.68*s,s*.87);obj.rotation.y=i;obj.updateMatrix();gravel.setMatrixAt(i,obj.matrix);
  gravel.setColorAt(i,tint.set(['#c1af95','#77776c','#8d948b'][i%3]));
 }
 gravel.castShadow=gravel.receiveShadow=true;scene.add(gravel);
 const uniforms={day:{value:1},lightDir:{value:new T.Vector3()},haze:{value:scene.fog.color}};
 const dome=new T.Mesh(new T.SphereGeometry(440,36,22),new T.ShaderMaterial({
  uniforms,side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 dir;
  void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 dir;uniform float day;uniform vec3 lightDir,haze;
  void main(){
   vec3 v=normalize(dir);
   vec3 sky=mix(haze,mix(vec3(.002,.006,.035),vec3(.07,.38,.76),day),smoothstep(.0,.45,v.y));
   float s=max(0.,dot(v,lightDir));
   sky+=vec3(1.,.72,.38)*(pow(s,12.)*.55+pow(s,280.)*1.6+smoothstep(.9993,.9995,s)*5.)*day;
   gl_FragColor=vec4(sky,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`
 }));
 dome.renderOrder=-5;scene.add(dome);
 sun.shadow.normalBias=.09;sun.shadow.bias=-.00015;sun.color.set('#ffdda1');
 ambient.color.set('#c7e4ff');ambient.groundColor.set('#ae885f');
 renderer.toneMappingExposure=1.04;
 scene.fog.density=.0057;
 return (t,camera,day,observer)=>{
  dome.position.copy(camera.position);
  if(observer)sun.position.set(-68,54,-38);
  uniforms.lightDir.value.copy(sun.position).normalize();uniforms.day.value=day;
  scene.fog.color.set('#192941').lerp(tint.set('#ffe9c9'),day);
  sun.intensity=.11+day*3.18;ambient.intensity=.55+day*1.25;
  river.material.color.set('#ffffff');river.material.opacity=.91;
  for(let i=0;i<glints.count;i++){
   const z=(rand(i)*168+t*.84)%168-84,x=center(z)+(rand(i+400)-.5)*width(z)*1.94;
   obj.position.set(x,.724,z);obj.rotation.set(-Math.PI/2,0,.16*Math.sin(z*.09));
   obj.scale.set(.07+rand(i+800)*.66,.025+rand(i)*.05,1);obj.updateMatrix();glints.setMatrixAt(i,obj.matrix);
  }
  glints.material.opacity=(.32+.22*Math.sin(t*1.8))*day;glints.instanceMatrix.needsUpdate=true;
 };
}
