// Shared WebGL2 SDF glass renderer — based on morph-set-2-reference.html
// with intensity constants softened for a calmer final feel (uniforms
// uR, uDpr, uM, uS, uB[8], uRad[8], uK, uD[12], uP).

const vs = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`

const fs = `#version 300 es
precision highp float;
uniform vec2 uR;uniform float uDpr,uM,uS;uniform vec4 uB[8];uniform float uRad[8],uK,uBgA;uniform vec3 uD[12],uP;
out vec4 o;
float box(vec2 p,vec4 b,float r){vec2 q=abs(p-b.xy)-b.zw+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float seg(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h);}
float snow(vec2 p,float r){
 float d=1e5;
 for(int k=0;k<3;k++){
  float a=float(k)*1.0472;
  vec2 dir=vec2(cos(a),sin(a));
  d=min(d,seg(p,-dir*r,dir*r));
 }
 for(int k=0;k<6;k++){
  float a=float(k)*1.0472;
  vec2 dir=vec2(cos(a),sin(a));
  vec2 perp=vec2(-dir.y,dir.x);
  vec2 c=dir*r*.55;
  d=min(d,seg(p,c,c+(dir*.5+perp*.3)*r*.5));
  d=min(d,seg(p,c,c+(dir*.5-perp*.3)*r*.5));
  vec2 c2=dir*r*.8;
  d=min(d,seg(p,c2,c2+(dir*.4+perp*.22)*r*.35));
  d=min(d,seg(p,c2,c2+(dir*.4-perp*.22)*r*.35));
 }
 return d-r*.13;
}
float snowD(vec2 p,int i){
 vec2 q=p-uD[i].xy;
 float ra=uS*2.2+float(i)*1.7;
 float c=cos(ra),s=sin(ra);
 return snow(vec2(c*q.x-s*q.y,s*q.x+c*q.y),uD[i].z);
}
float map(vec2 p){
 float k=.01+uM*uK,d=1e5;
 for(int i=0;i<8;i++)d=smin(d,box(p,uB[i],uRad[i]),k);
 for(int i=0;i<12;i++)if(uD[i].z>.5&&length(p-uD[i].xy)<uD[i].z*1.5+.6)d=smin(d,snowD(p,i),k*.6+.01);
 return d;
}
void main(){
 vec2 p=vec2(gl_FragCoord.x/uDpr,uR.y-gl_FragCoord.y/uDpr);
 float d=map(p);
 vec2 g=vec2(map(p+vec2(1,0))-d,map(p+vec2(0,1))-d);g/=max(length(g),1e-4);
 float h=clamp(-d/mix(16.,38.,uM),0.,1.);
 vec3 n=normalize(vec3(g*(1.-h),sqrt(max(h*(2.-h),.02))));
 vec3 r=reflect(vec3(0,0,-1),n);
 float fr=pow(1.-clamp(n.z,0.,1.),1.6);
 float soft=smoothstep(.2,0.,abs(r.y+.55))+.7*smoothstep(.12,0.,abs(r.x-.6));
 vec2 q=p-uP.xy;float spot=uP.z>.5?exp(-dot(q,q)/30000.):0.;
 vec3 col=vec3(mix(.098,.078,p.y/uR.y))+fr*.06+.02*spot;
 col=mix(col,vec3(.045+.38*soft+.13*fr),uM*clamp(fr*1.4+soft*.5,0.,1.));
 float sw=(p.x+p.y*.6-mix(-300.,uR.x+uR.y*.6+300.,uS))/70.;
 col+=.08*uM*exp(-sw*sw);
 vec2 sun=normalize(vec2(-.5,-.85));
 float lit=pow(max(dot(g,sun),0.),3.)+.5*pow(max(dot(-g,sun),0.),3.);
 vec3 spec=.5+.5*cos(6.2831*(vec3(0.,.33,.67)+(p.x+p.y)/700.+uS));
 col+=(1.-smoothstep(0.,1.3,abs(d+1.)))*(.05+.22*lit+.25*spot+uM*.35*spec);
 col=mix(col,vec3(.072,.072,.072),uBgA*.6);
 float snowA=0.;
 for(int i=0;i<12;i++)if(uD[i].z>.5&&length(p-uD[i].xy)<uD[i].z*1.5+.6)snowA=max(snowA,clamp(.5-snowD(p,i),0.,1.));
 col=mix(col,vec3(.93,.95,.98),snowA*clamp(uM*1.3+.2,0.,1.));
 float ring=1.-smoothstep(.2,1.4,abs(mod(d-uS*96.,24.)-12.));
 vec3 bg=vec3(.0706)+step(3.,d)*ring*exp(-max(d,0.)/80.)*uM*.11+exp(-max(d,0.)/30.)*uM*.03;
 float shapeA=clamp(.5-d,0.,1.);
 float maskA=clamp(shapeA+.55*exp(-max(d,0.)/22.),0.,1.);
 o=vec4(mix(bg,col,shapeA),mix(1.,maskA,uBgA));
}`

/**
 * Create the shared renderer on a canvas. Returns null (after calling
 * onError) when WebGL2 or shader compilation is unavailable.
 * draw({ W, H, dpr, M, S, K, B, Rad, D, P }) renders one frame; B/Rad/D/P
 * are the Float32Arrays from the reference tick (32/8/36/3 floats).
 */
export function createMorphRenderer(cv, onError) {
  const gl = cv.getContext('webgl2', { antialias: false, premultipliedAlpha: false })
  if (!gl) {
    onError?.('WebGL2 is not available')
    return null
  }

  const pr = gl.createProgram()
  const shaders = []
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vs],
    [gl.FRAGMENT_SHADER, fs],
  ]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, src)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(shader)
      shaders.forEach((s) => gl.deleteShader(s))
      gl.deleteShader(shader)
      gl.deleteProgram(pr)
      onError?.(log || 'Shader compile failed')
      return null
    }
    gl.attachShader(pr, shader)
    shaders.push(shader)
  }
  gl.linkProgram(pr)
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(pr)
    shaders.forEach((s) => gl.deleteShader(s))
    gl.deleteProgram(pr)
    onError?.(log || 'Program link failed')
    return null
  }
  gl.useProgram(pr)

  const U = (name) => gl.getUniformLocation(pr, name)
  const uniforms = {
    R: U('uR'),
    Dpr: U('uDpr'),
    M: U('uM'),
    S: U('uS'),
    K: U('uK'),
    BgA: U('uBgA'),
    B: U('uB'),
    Rad: U('uRad'),
    D: U('uD'),
    P: U('uP'),
  }

  let W = 0
  let H = 0
  let dpr = 1

  return {
    gl,
    resize(w, h, nextDpr) {
      W = w
      H = h
      dpr = nextDpr
      cv.width = Math.round(W * dpr)
      cv.height = Math.round(H * dpr)
      gl.viewport(0, 0, cv.width, cv.height)
    },
    draw({ M, S, K, BgA = 0, B, Rad, D, P }) {
      gl.uniform2f(uniforms.R, W, H)
      gl.uniform1f(uniforms.Dpr, dpr)
      gl.uniform1f(uniforms.M, M)
      gl.uniform1f(uniforms.S, S)
      gl.uniform1f(uniforms.K, K)
      gl.uniform1f(uniforms.BgA, BgA)
      gl.uniform4fv(uniforms.B, B)
      gl.uniform1fv(uniforms.Rad, Rad)
      gl.uniform3fv(uniforms.D, D)
      gl.uniform3fv(uniforms.P, P)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    dispose() {
      gl.useProgram(null)
      shaders.forEach((s) => gl.deleteShader(s))
      gl.deleteProgram(pr)
    },
  }
}
