#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
// in: nv nt (int32), pos float32, idx int32 ; out: int32 max visible front pixels per tri
int main(int c,char**v){FILE*f=fopen(v[1],"rb");int h[2];fread(h,4,2,f);int nv=h[0],nt=h[1];float*P=malloc(nv*12);int*I=malloc(nt*12);fread(P,4,nv*3,f);fread(I,4,nt*3,f);fclose(f);
 int S=1000;float sc=S/2.0f;float*Z=malloc(S*S*4);int*T=malloc(S*S*4);int*best=calloc(nt,4),*cnt=calloc(nt,4);float*Q=malloc(nv*12);char*fr=malloc(nt);
 for(int e=0;e<8;e++)for(int a=0;a<36;a++){float el=(-60+e*20)*M_PI/180,az=(a*10+(e&1)*5)*M_PI/180;
  float d[3]={sinf(az)*cosf(el),sinf(el),cosf(az)*cosf(el)},r[3]={cosf(az),0,-sinf(az)},u[3]={-sinf(az)*sinf(el),cosf(el),-cosf(az)*sinf(el)};
  for(int i=0;i<nv;i++){float x=P[i*3],y=P[i*3+1]-0.9f,z=P[i*3+2];Q[i*3]=(x*r[0]+y*r[1]+z*r[2])*sc+S/2;Q[i*3+1]=(x*u[0]+y*u[1]+z*u[2])*sc+S/2;Q[i*3+2]=x*d[0]+y*d[1]+z*d[2];}
  for(int i=0;i<S*S;i++){Z[i]=-1e9;T[i]=-1;}
  for(int t=0;t<nt;t++){float*A=Q+3*I[t*3],*B=Q+3*I[t*3+1],*C=Q+3*I[t*3+2];float D=(B[0]-A[0])*(C[1]-A[1])-(C[0]-A[0])*(B[1]-A[1]);fr[t]=D>0;if(fabsf(D)<1e-6)continue;
   int x0=fmaxf(0,floorf(fminf(A[0],fminf(B[0],C[0])))),x1=fminf(S-1,ceilf(fmaxf(A[0],fmaxf(B[0],C[0])))),y0=fmaxf(0,floorf(fminf(A[1],fminf(B[1],C[1])))),y1=fminf(S-1,ceilf(fmaxf(A[1],fmaxf(B[1],C[1]))));
   for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){float w1=((x-A[0])*(C[1]-A[1])-(C[0]-A[0])*(y-A[1]))/D,w2=((B[0]-A[0])*(y-A[1])-(x-A[0])*(B[1]-A[1]))/D;if(w1<0||w2<0||w1+w2>1)continue;float z=A[2]+w1*(B[2]-A[2])+w2*(C[2]-A[2]);int p=y*S+x;if(z>Z[p]){Z[p]=z;T[p]=t;}}}
  memset(cnt,0,nt*4);for(int i=0;i<S*S;i++)if(T[i]>=0&&fr[T[i]])cnt[T[i]]++;
  for(int t=0;t<nt;t++)best[t]+=cnt[t]>0;}
 f=fopen(v[2],"wb");fwrite(best,4,nt,f);fclose(f);return 0;}
