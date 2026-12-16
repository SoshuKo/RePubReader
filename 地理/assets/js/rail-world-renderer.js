// A common orthographic camera and a depth buffer for the whole network.
const RailWorldRenderer=(()=>{
 const cutawayDrop=21;
 const palette=new Map(),fallback=[.55,.59,.55];
 function color(value){
  if(Array.isArray(value))return value;
  if(!value||value==="none")return fallback;
  if(!palette.has(value)){
   const raw=value.replace(/^#/,""),expanded=raw.length===3?raw.split("").map(c=>c+c).join(""):raw;
   palette.set(value,/^[0-9a-f]{6}$/i.test(expanded)?[0,2,4].map(i=>parseInt(expanded.slice(i,i+2),16)/255):fallback);
  }
  return palette.get(value);
 }
 const tint=(c,f)=>color(c).map(v=>Math.min(1,v*f));
 const add=(p,z)=>[p[0],p[1],p[2]+z];
 const mix=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t);
 const farWall=([a,b],view)=>view.depth(a.position)<=view.depth(b.position)?a:b;
 function rectangle(a,b,w,h=w){
  const n=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/n,ny=(b[0]-a[0])/n;
  return [[a[0]+nx*w,a[1]+ny*w,a[2]],[b[0]+nx*h,b[1]+ny*h,b[2]],
   [b[0]-nx*h,b[1]-ny*h,b[2]],[a[0]-nx*w,a[1]-ny*w,a[2]]];
 }
 function mesh(){
  const data=[];
  function poly(ps,c){
   const rgb=color(c);
   for(let i=2;i<ps.length;i++)for(const p of [ps[0],ps[i-1],ps[i]])data.push(...p,...rgb);
  }
  function box(p,h,c,roof=c){
   const q=p.map(a=>add(a,h));poly(q,roof);
   for(let i=0;i<4;i++){const j=(i+1)%4;poly([p[i],p[j],q[j],q[i]],tint(c,[.82,.93,.98,.88][i]))}
  }
  function beam(a,b,w,c){
   if(Math.hypot(a[0]-b[0],a[1]-b[1])<.01){
    const x=a[0],y=a[1],z=Math.min(a[2],b[2]);
    box([[x-w,y-w,z],[x+w,y-w,z],[x+w,y+w,z],[x-w,y+w,z]],Math.abs(a[2]-b[2]),c);
   }else box(rectangle(add(a,-w/2),add(b,-w/2),w/2),w,c);
  }
  return {data,poly,box,beam};
 }
 function projection(mode,blend=1,yaw=0){
  const overhead=mode==="overhead",cut=mode==="cutaway",o=(overhead?.12:cut?.04:.57)*blend,
   f=(overhead?.03:cut?.07:.15)*blend,d=1-(overhead?.03:cut?.49:.34)*blend,
   h=Math.max(.025,(overhead?.48:cut?1.2:1)*blend);
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const rotate=([x,y,z])=>[x*c-y*s,x*s+y*c,z];
  const u=rotate([1,o,0]),v=rotate([-f,d,-h]),n=rotate([-o,1,(f*o+d)/h]);
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  return {
   screen(p){return [dot(u,p),dot(v,p)]},
   depth(p){return dot(n,p)},
   shift(x,y){const det=d+f*o;return rotate([(d*x-o*y)/det,(f*x+y)/det,0]).slice(0,2)},
   u,v,n
  };
 }
 function create(canvas){
  const gl=canvas.getContext("webgl",{alpha:false,antialias:true,depth:true,stencil:true,preserveDrawingBuffer:false});
  if(!gl)return canvasRenderer(canvas);
  const program=gl.createProgram();
  function shader(type,source){
   const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
   gl.attachShader(program,s);
  }
  shader(gl.VERTEX_SHADER,`
   attribute vec3 position;
   attribute vec3 color;
   uniform vec3 center, right, down, toward;
   uniform vec2 span;
   uniform float verticalOffset;
   varying mediump vec3 rgb;
   varying mediump vec2 mapCoord;
   void main(){
    vec3 p=position-center+vec3(0.0,0.0,verticalOffset);
    gl_Position=vec4(dot(right,p)*2.0/span.x,-dot(down,p)*2.0/span.y,-dot(toward,p)/(span.x*4.0+650.0),1.0);
    rgb=color;
    mapCoord=position.xy/vec2(1213800.0,854250.0);
   }`);
  shader(gl.FRAGMENT_SHADER,`
   precision mediump float;
   varying mediump vec3 rgb;
   varying mediump vec2 mapCoord;
   uniform bool terrain;
   uniform sampler2D sourceMap;
   void main(){
    vec3 c=rgb;
    if(terrain)c=mix(c,texture2D(sourceMap,mapCoord).rgb,.42);
    gl_FragColor=vec4(c,1.0);
   }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const pos=gl.getAttribLocation(program,"position"),rgb=gl.getAttribLocation(program,"color"),
   uniforms=Object.fromEntries(["center","span","right","down","toward","terrain","sourceMap","verticalOffset"].map(k=>[k,gl.getUniformLocation(program,k)]));
  gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(rgb);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
  const dynamic=gl.createBuffer(),background=gl.createBuffer(),texture=gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([181,191,166,255]));
  for(const edge of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,edge,gl.CLAMP_TO_EDGE);
  for(const filter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,filter,gl.LINEAR);
  gl.uniform1i(uniforms.sourceMap,0);
  const source=new Image();
  source.onload=()=>{
   gl.bindTexture(gl.TEXTURE_2D,texture);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
  };
  source.src="assets/maps/地形図.PNG";
  function vertices(buffer,count){
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   gl.vertexAttribPointer(pos,3,gl.FLOAT,false,24,0);
   gl.vertexAttribPointer(rgb,3,gl.FLOAT,false,24,12);
   gl.drawArrays(gl.TRIANGLES,0,count);
  }
  function draw(part){
   if(!part?.data.length)return;
   if(!part.buffer){
    part.buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,part.buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(part.data),gl.STATIC_DRAW);
    part.count=part.data.length/6;
   }
   vertices(part.buffer,part.count);
  }
  function present({center,width,height,view,tiles,stock,metroStock,cutaway}){
   gl.viewport(0,0,canvas.width,canvas.height);
   gl.clearColor(.71,.75,.65,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT|gl.STENCIL_BUFFER_BIT);
   gl.uniform3fv(uniforms.center,center);gl.uniform2f(uniforms.span,width,height);
   gl.uniform3fv(uniforms.right,view.u);gl.uniform3fv(uniforms.down,view.v);gl.uniform3fv(uniforms.toward,view.n);
   gl.uniform1f(uniforms.verticalOffset,0);
   if(cutaway){
    gl.enable(gl.STENCIL_TEST);gl.stencilFunc(gl.ALWAYS,1,255);gl.stencilOp(gl.KEEP,gl.KEEP,gl.REPLACE);
    gl.colorMask(false,false,false,false);gl.depthMask(false);gl.disable(gl.DEPTH_TEST);
    gl.uniform1f(uniforms.verticalOffset,-cutawayDrop);
    for(const tile of tiles)draw(tile.aperture);
    gl.uniform1f(uniforms.verticalOffset,0);
    gl.enable(gl.DEPTH_TEST);gl.colorMask(true,true,true,true);gl.depthMask(true);
    gl.stencilFunc(gl.EQUAL,0,255);gl.stencilOp(gl.KEEP,gl.KEEP,gl.KEEP);
   }
   const z=center[2]-(cutaway?36:23),base=mesh();
   base.poly([[0,0,z],[1213800,0,z],[1213800,854250,z],[0,854250,z]],"#b5bfa6");
   gl.bindBuffer(gl.ARRAY_BUFFER,background);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(base.data),gl.DYNAMIC_DRAW);
   gl.uniform1i(uniforms.terrain,1);vertices(background,6);gl.uniform1i(uniforms.terrain,0);
   for(const tile of tiles)draw(tile.ground);
   gl.disable(gl.STENCIL_TEST);
   for(const tile of tiles)draw(tile.geometry);
   function drawStock(part){
    if(!part?.data.length)return;
    gl.bindBuffer(gl.ARRAY_BUFFER,dynamic);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(part.data),gl.DYNAMIC_DRAW);
    vertices(dynamic,part.data.length/6);
   }
   drawStock(stock);
   if(cutaway){
    gl.uniform1f(uniforms.verticalOffset,-cutawayDrop);
    for(const tile of tiles){
     draw(tile.below);
     for(const wall of tile.walls||[])draw(farWall(wall,view));
    }
    drawStock(metroStock);
   }
  }
  function dispose(tile){
   for(const part of [...Object.values(tile),...(tile.walls||[]).flat()])
    if(part?.buffer){gl.deleteBuffer(part.buffer);part.buffer=null}
  }
  return {present,dispose,mode:"depth-buffer"};
 }
 function canvasRenderer(canvas){
  const ctx=canvas.getContext("2d", {alpha:false});
  function present({center,width,height,view,tiles,stock,metroStock,cutaway}){
   const w=canvas.width,h=canvas.height;
   ctx.fillStyle="#b5bfa6";ctx.fillRect(0,0,w,h);
   const origin=view.screen(center),faces=[];
   function addMesh(part,verticalOffset=0){
    if(!part)return;
    const a=part.data;
    for(let i=0;i<a.length;i+=18){
     const p=[a.slice(i,i+3),a.slice(i+6,i+9),a.slice(i+12,i+15)].map(p=>add(p,verticalOffset)),screen=p.map(view.screen);
     if(screen.every(q=>Math.abs(q[0]-origin[0])>width/2+80||Math.abs(q[1]-origin[1])>height/2+80))continue;
     faces.push({screen,z:p.reduce((n,q)=>n+view.depth(q),0),c:a.slice(i+3,i+6)});
    }
   }
   for(const t of tiles){
    if(!cutaway||!t.aperture.data.length)addMesh(t.ground);
    addMesh(t.geometry);
    if(cutaway){addMesh(t.below,-cutawayDrop);for(const wall of t.walls||[])addMesh(farWall(wall,view),-cutawayDrop)}
   }
   addMesh(stock);
   if(cutaway)addMesh(metroStock,-cutawayDrop);
   faces.sort((a,b)=>a.z-b.z);
   for(const face of faces){
    ctx.beginPath();
    face.screen.forEach((p,i)=>ctx[i?"lineTo":"moveTo"](w/2+(p[0]-origin[0])*w/width,h/2+(p[1]-origin[1])*h/height));
    ctx.fillStyle="rgb("+face.c.map(v=>Math.round(v*255)).join(",")+")";ctx.fill();
   }
  }
  return {present,dispose(){},mode:"sorted-surfaces"};
 }
 return {mesh,color,rectangle,add,mix,projection,create,cutawayDrop};
})();
if(typeof module!=="undefined")module.exports=RailWorldRenderer;
