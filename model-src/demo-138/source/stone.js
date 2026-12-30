// каменный пол: однородный камень с редкими трещинами; тень под ногами
const fMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uSw: { value: new THREE.Vector3(0, 0, 0) } },
  vertexShader: 'varying vec3 vP; varying vec3 vV; void main(){ vP=position; vec4 m=modelViewMatrix*vec4(position,1.0); vV=cameraPosition-position; gl_Position=projectionMatrix*m; }',
  fragmentShader: `varying vec3 vP; varying vec3 vV; uniform vec3 uSw;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ float s=0.0,a=0.5; for(int i=0;i<5;i++){ s+=a*ns(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=0.5; } return s; }
float H(vec2 p, out float id){ id=0.5; vec2 w=p+0.10*vec2(fb(p*2.3),fb(p*2.3+7.0)); float big=fb(w*2.1), mid=fb(w*7.5+3.0), fine=fb(p*34.0);
 float c1=abs(fb(w*1.7+11.0)-0.5), c2=abs(fb(w*3.6+23.0)-0.5); float k=smoothstep(0.0,0.010,c1)*mix(1.0,smoothstep(0.0,0.014,c2),smoothstep(0.50,0.62,fb(p*1.5+31.0)));   // редкие трещины
 float pit=smoothstep(0.66,0.74,fb(p*17.0+5.0)); return 0.42*big+0.34*mid+0.20*fine+0.16*k-0.10*pit; }
void main(){ float id,t; vec2 p=vP.xz; float a=H(p,id), e=0.004; vec3 n=normalize(vec3((a-H(p+vec2(e,0),t))*2.6*0.02/e,1.0,(a-H(p+vec2(0,e),t))*2.6*0.02/e));
 vec3 L=normalize(vec3(-0.35,0.75,0.6)), v=normalize(vV); float l=max(dot(n,L),0.0), s=pow(max(dot(reflect(-L,n),v),0.0),18.0);
 vec3 c=mix(vec3(0.045,0.050,0.066),vec3(0.300,0.310,0.350),a)*(0.35+1.0*l)*(0.8+0.4*id)+vec3(0.30,0.32,0.42)*s*0.13*a;
 float sh=1.0; vec2 q; q=(p-vec2(0.17,0.09))/vec2(0.13,0.22); sh*=1.0-0.75*exp(-dot(q,q)); q=(p-vec2(-0.17,0.09))/vec2(0.13,0.22); sh*=1.0-0.75*exp(-dot(q,q)); q=p/vec2(0.5,0.45); sh*=1.0-0.35*exp(-dot(q,q));
 float r=length(p-uSw.xy); c*=sh; c*=1.0-0.6*uSw.z*exp(-r*r*900.0); c+=vec3(0.50,0.20,0.95)*uSw.z*(0.34*exp(-r*r*55.0)+0.07*exp(-r*r*7.0))*(0.35+0.9*a);
 gl_FragColor=vec4(c,1.0-smoothstep(0.75,1.9,length(p*vec2(1.0,0.9)))); }` });
{ const m = new THREE.Mesh(new THREE.PlaneGeometry(5, 5).rotateX(-Math.PI / 2), fMat); scene.add(m); }
