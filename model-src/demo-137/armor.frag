uniform sampler2D uT; uniform vec3 uC; uniform float uR; uniform float uL; uniform float uM; varying vec3 vN; varying vec3 vV; varying vec3 vWN; varying vec4 vA; varying vec3 vB;
void main(){ vec3 n=normalize(vN),v=normalize(vV),w=normalize(vWN);
 float ex=(vB.z>1.05&&vB.z<1.2)?9.0:3.0; float f=pow(max(w.z,0.0),ex)+(ex>5.0?1e-6:0.0015)*step(0.0,w.z), b=pow(max(-w.z,0.0),ex)+(ex>5.0?1e-6:0.0015)*step(w.z,0.0), s=pow(abs(w.x),ex)*min(vB.z,1.0); if(vB.z>1.2){ f=0.0; b=0.0; s=1.0; }   // пластины юбки — только боковой рисунок

 float k=f+b+s; vec3 t=(texture2D(uT,vA.xy).rgb*f+texture2D(uT,vec2(vA.zw)).rgb*s+texture2D(uT,vB.xy).rgb*b)/k; t=mix(vec3(0.115,0.108,0.125),t,ex>5.0?1.0:smoothstep(0.004,0.07,k));
 float p=clamp((min(t.r,t.b)-t.g)*3.2-0.16,0.0,1.0);
 vec3 L1=normalize(vec3(0.12,0.8,0.62)); float l=max(dot(n,L1),0.0), sp=pow(max(dot(reflect(-L1,n),v),0.0),24.0);
 float y=dot(t,vec3(0.3,0.5,0.2)); vec3 g=mix(vec3(y),t,0.55); vec3 m=g*uM*(0.34+0.42*l)*(0.55+0.9*y)+uC*sp*0.10*(0.3+y*2.0);
 vec3 c=mix(m,t*(0.55+0.75*uL)+uC*0.25*uL,p);
 c+=uC*pow(1.0-max(dot(n,v),0.0),3.2)*uR*0.34;
 gl_FragColor=vec4(c,1.0);}
