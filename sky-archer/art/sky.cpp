// Sky Archer backdrops: a small volumetric cloud and terrain renderer (CPU, no libraries).
//   g++ -O3 -march=native -ffast-math -fopenmp sky.cpp -o /tmp/sky && /tmp/sky <scene> <w> <h> <out.ppm> [quality]
//   scene "puff1..3", "mist": light/ambient/alpha in R/G/B, tinted by the game for every world.
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string>
#include <vector>
#include <algorithm>
#include <omp.h>
using namespace std;
struct V{float x,y,z;V(float a=0,float b=0,float c=0):x(a),y(b),z(c){}};
static V operator+(V a,V b){return{a.x+b.x,a.y+b.y,a.z+b.z};}static V operator-(V a,V b){return{a.x-b.x,a.y-b.y,a.z-b.z};}
static V operator*(V a,float k){return{a.x*k,a.y*k,a.z*k};}static V operator*(V a,V b){return{a.x*b.x,a.y*b.y,a.z*b.z};}
static float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}static V norm(V a){return a*(1/sqrtf(dot(a,a)+1e-20f));}
static float cl(float x,float a=0,float b=1){return x<a?a:x>b?b:x;}static float ss(float a,float b,float x){x=cl((x-a)/(b-a));return x*x*(3-2*x);}
static V mix(V a,V b,float t){return a*(1-t)+b*t;}static float mix(float a,float b,float t){return a+(b-a)*t;}
static V hex(unsigned h){auto f=[](float c){return powf(c/255.f,2.2f);};return{f((h>>16)&255),f((h>>8)&255),f(h&255)};}
static unsigned hs(int x,int y,int z){unsigned h=x*374761393u+y*668265263u+z*2147483647u*3u+z*1274126177u;h=(h^(h>>13))*1274126177u;return h^(h>>16);}
static float rnd(int x,int y,int z){return(hs(x,y,z)&0xffffff)/16777215.f;}
// tiled 3D noise volumes
struct Vol{int n;vector<float>d;float at(int x,int y,int z)const{int m=n-1;return d[((z&m)*n+(y&m))*n+(x&m)];}
 float s(float x,float y,float z)const{x*=n;y*=n;z*=n;int i=floorf(x),j=floorf(y),k=floorf(z);float a=x-i,b=y-j,c=z-k;
  float r0=mix(mix(at(i,j,k),at(i+1,j,k),a),mix(at(i,j+1,k),at(i+1,j+1,k),a),b),r1=mix(mix(at(i,j,k+1),at(i+1,j,k+1),a),mix(at(i,j+1,k+1),at(i+1,j+1,k+1),a),b);return mix(r0,r1,c);}};
static float worley(float x,float y,float z,int p,int sd){int i=floorf(x),j=floorf(y),k=floorf(z);float b=9;for(int c=-1;c<=1;c++)for(int d=-1;d<=1;d++)for(int e=-1;e<=1;e++){int X=i+c,Y=j+d,Z=k+e,u=((X%p)+p)%p,v=((Y%p)+p)%p,w=((Z%p)+p)%p;float fx=X+rnd(u+sd,v,w)-x,fy=Y+rnd(u,v+57+sd,w)-y,fz=Z+rnd(u,v,w+113+sd)-z;b=min(b,fx*fx+fy*fy+fz*fz);}return 1-min(1.f,sqrtf(b));}
static float vnoise(float x,float y,float z,int p,int sd){int i=floorf(x),j=floorf(y),k=floorf(z);float a=x-i,b=y-j,c=z-k;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);auto g=[&](int X,int Y,int Z){X+=i;Y+=j;Z+=k;return rnd(((X%p)+p)%p+sd,((Y%p)+p)%p,((Z%p)+p)%p);};
 return mix(mix(mix(g(0,0,0),g(1,0,0),a),mix(g(0,1,0),g(1,1,0),a),b),mix(mix(g(0,0,1),g(1,0,1),a),mix(g(0,1,1),g(1,1,1),a),b),c);}
static Vol B,D;
static void mkVols(){B.n=128;B.d.resize(128*128*128);D.n=64;D.d.resize(64*64*64);
 #pragma omp parallel for
 for(int z=0;z<128;z++)for(int y=0;y<128;y++)for(int x=0;x<128;x++){float u=x/128.f,v=y/128.f,w=z/128.f,p=0,a=.5,t=0;for(int o=0;o<4;o++){int f=4<<o;p+=a*vnoise(u*f,v*f,w*f,f,o*31);t+=a;a*=.5;}p/=t;
  float wr=worley(u*4,v*4,w*4,4,3)*.6f+worley(u*8,v*8,w*8,8,9)*.27f+worley(u*16,v*16,w*16,16,17)*.13f;B.d[(z*128+y)*128+x]=cl(p*.45f+wr*.75f-.08f);}
 #pragma omp parallel for
 for(int z=0;z<64;z++)for(int y=0;y<64;y++)for(int x=0;x<64;x++){float u=x/64.f,v=y/64.f,w=z/64.f;D.d[(z*64+y)*64+x]=worley(u*4,v*4,w*4,4,41)*.55f+worley(u*8,v*8,w*8,8,47)*.3f+worley(u*16,v*16,w*16,16,53)*.15f;}}
static float n2(float x,float z,int sd){return vnoise(x,0,z,1<<20,sd);}
static float fbm2(float x,float z,int o,int sd){float a=.5,s=0;for(int i=0;i<o;i++){s+=a*n2(x,z,sd+i*7);float X=x*1.6f+z*1.2f;z=-x*1.2f+z*1.6f;x=X;a*=.5;}return s;}
static float ridge(float x,float z,int o,int sd){float a=.5,s=0,pr=1;for(int i=0;i<o;i++){float n=1-fabsf(n2(x,z,sd+i*7)*2-1);n*=n;s+=a*n*pr;pr=cl(n*1.6f);float X=x*1.6f+z*1.2f;z=-x*1.2f+z*1.6f;x=X;a*=.5;}return s;}
struct Scene{V g[4];float hor=.655f;V sun=V(.3,.3,1);float sunR=.03;V sunC=hex(0xfff0d0);float sunI=1;bool disk=true,moon=false;V glow=hex(0xffc080);float glowI=.6;
 V amb=hex(0x90b0ff),ambLo=hex(0x8080c0);float light=1.6,ambI=.9;float cover=.5,sea=.0,top=3.6,dens=1;float stars=0;int terr=0;float fog=.02;V fogC;float expo=1;float aurora=0;float seaLift=0;int seed=0;float fov=1.05,near0=6,near1=13;};
static Scene S;
static float slabLo=-1.5f,slabHi=2.6f;
static float cloudD(V p,bool fine){float h=(p.y-slabLo)/(slabHi-slabLo);if(h<0||h>1)return 0;float sx=S.seed*3.7f;
 float cov=fbm2(p.x*.30f+sx,p.z*.30f+sx,5,S.seed*13+5);cov=cl((cov-.5f)*2.4f+.5f);
 float dist=sqrtf(p.x*p.x+p.z*p.z);
 float seaH=(S.sea-slabLo)/(slabHi-slabLo);float under=1-ss(seaH-.12f,seaH+.02f+.16f*cov,h);
 float cc=cl((cov-(1-S.cover))/S.cover);float topH=seaH+.10f+(1-seaH-.12f)*powf(cc,.8f);
 float tower=cl(cc*2.6f)*(1-ss(topH*.62f,topH,h))*ss(S.near0,S.near1,dist);
 float C=cl(max(under*1.1f,tower));if(C<=.02f)return 0;
 float b=B.s(p.x*.19f+sx,p.y*.23f,p.z*.19f)*.6f+B.s(p.x*.57f,p.y*.61f+sx,p.z*.57f)*.4f;float d=cl((b*1.12f-(1-C))/max(.12f,C));if(d<=0)return 0;
 if(fine){float e=1-(D.s(p.x*.75f,p.y*.75f,p.z*.75f)*.6f+D.s(p.x*2.3f,p.y*2.3f,p.z*2.3f)*.4f);d=cl((d-e*.52f*(1-d*.8f))*1.25f);}
 return d*S.dens*5.5f;}
static float hg(float c,float g){float q=1+g*g-2*g*c;return(1-g*g)/(4*3.14159f*q*sqrtf(q));}
static float terrH(float x,float z){
 if(S.terr==1){float r=ridge(x*.13f+3,z*.13f+7,7,3);float f=ss(5,13,z);return -2.2f+r*7.2f*f*(.55f+.8f*fbm2(x*.05f,z*.05f,2,77));}
 if(S.terr==2){float h=-2.0f+fbm2(x*.25f,z*.25f,5,9)*1.6f*ss(3,9,z);auto cone=[&](float cx,float cz,float H,float R){float dx=x-cx,dz=z-cz,d=sqrtf(dx*dx+dz*dz)+1e-4f,a=atan2f(dz,dx+1e-5f);float q=cl(1-d/R);float k=powf(q+1e-6f,1.75f)*H;float rim=R*.105f;if(d<rim)k-=(rim-d)*2.4f;k+=q*(1-q)*1.7f*(ridge(a*2.2f+cx+40,d*.35f+9,4,21)-.4f)*H*.22f;return k-2.0f;};
  h=max(h,cone(-6.2f,15,6.2f,8.2f));h=max(h,cone(5.6f,19,10.2f,12.5f));h=max(h,cone(17,24,7.5f,9.f));return h;}
 if(S.terr==3){float f=ss(4,16,z);return -1.9f+(fbm2(x*.16f+9,z*.16f,6,31)*2.6f+ridge(x*.07f+3,z*.07f+1,6,12)*5.4f*ss(9,24,z))*f;}
 return -99;}
static bool terrain(V ro,V rd,float&t,V&n){if(!S.terr)return false;t=2;float dt=.05f,lh=0,ly=0;for(int i=0;i<900&&t<60;i++){V p=ro+rd*t;float h=terrH(p.x,p.z);if(p.y<h){t=t-dt+dt*(lh-ly)/(p.y-ly-h+lh+1e-6f);p=ro+rd*t;float e=.004f*t;n=norm(V(terrH(p.x-e,p.z)-terrH(p.x+e,p.z),2*e,terrH(p.x,p.z-e)-terrH(p.x,p.z+e)));return true;}lh=h;ly=p.y;dt=max(.012f,min((p.y-h)*.35f,.03f*t));t+=dt;if(p.y>12)return false;}return false;}
static V skyCol(V rd,V sd){float e=cl(rd.y*1.55f);V c;float st[4]={0,.16f,.46f,1};V k[4]={S.g[3],S.g[2],S.g[1],S.g[0]};c=k[3];for(int i=0;i<3;i++)if(e<=st[i+1]){float q=(e-st[i])/(st[i+1]-st[i]);c=mix(k[i],k[i+1],q*q*(3-2*q));break;}
 float m=cl(dot(rd,sd));c=c+S.glow*(S.glowI*(.22f*powf(m,8)+.5f*powf(m,60)+1.1f*powf(m,500)));return c;}
int main(int ac,char**av){string sc=av[1];int W=atoi(av[2]),H=atoi(av[3]);float Q=ac>5?atof(av[5]):1;mkVols();
 bool puff=sc.rfind("puff",0)==0,mist=sc=="mist";
 auto G=[&](unsigned a,unsigned b,unsigned c,unsigned d){S.g[0]=hex(a);S.g[1]=hex(b);S.g[2]=hex(c);S.g[3]=hex(d);S.fogC=hex(d);};
 auto SUN=[&](float fx,float fy){float u=(fx-.5f)*2*S.fov*W/H*.5f,v=(S.hor-fy)*S.fov;S.sun=norm(V(u,v,1));};
 if(sc=="dawn"){G(0x2b4aa8,0x6f96e6,0xf9b79c,0xffe2b4);SUN(.8,.5);S.sunC=hex(0xffd9a0);S.glow=hex(0xffa860);S.glowI=.34;S.expo=.86;S.light=2.1;S.amb=hex(0x8ea6f0);S.ambLo=hex(0xf0a0a8);S.cover=.52;S.seed=3;}
 else if(sc=="day"){G(0x1452c4,0x3f97f0,0x9bd6fb,0xe6f6ff);SUN(.72,.12);S.sunC=hex(0xfff6e0);S.glow=hex(0xfff0c8);S.glowI=.5;S.light=2.6;S.amb=hex(0x86baff);S.ambLo=hex(0x9cc8f4);S.cover=.56;S.seed=8;}
 else if(sc=="sunset"){G(0x2a1c74,0x8a3c9e,0xf4677c,0xffc26a);SUN(.33,.545);S.sunR=.042;S.sunC=hex(0xffb070);S.glow=hex(0xff8040);S.glowI=1.1;S.light=2.7;S.amb=hex(0x9058c8);S.ambLo=hex(0xc05890);S.cover=.55;S.seed=12;S.stars=.25;}
 else if(sc=="dusk"){G(0x0c1244,0x2c2f8c,0x7f52b0,0xf09a98);SUN(.76,.2);S.moon=true;S.sunR=.035;S.sunC=hex(0xd8dcff);S.glow=hex(0xb0b8ff);S.glowI=.35;S.light=1.5;S.amb=hex(0x5a58c0);S.ambLo=hex(0xb06aa8);S.cover=.52;S.seed=17;S.stars=.8;}
 else if(sc=="night"){G(0x050926,0x0f1a58,0x223c98,0x5470c4);SUN(.7,.18);S.moon=true;S.sunR=.042;S.sunC=hex(0xdfe8ff);S.glow=hex(0x9ab4ff);S.glowI=.4;S.light=1.25;S.amb=hex(0x2c4294);S.ambLo=hex(0x2a3a86);S.cover=.5;S.seed=21;S.stars=1;}
 else if(sc=="storm"){G(0x120a2c,0x3a164c,0x8a2f50,0xea7440);SUN(.52,.57);S.disk=false;S.sunC=hex(0xff9058);S.glow=hex(0xff6a34);S.glowI=.9;S.light=2.5;S.amb=hex(0x4a2a68);S.ambLo=hex(0x6a2a50);S.cover=.74;S.dens=1.35;S.seed=26;S.stars=.1;}
 else if(sc=="magic"){G(0x0a0530,0x2c1484,0x7a30c8,0xd488f0);SUN(.5,.17);S.moon=true;S.sunR=.05;S.sunC=hex(0xf0d0ff);S.glow=hex(0xc070ff);S.glowI=.7;S.light=1.6;S.amb=hex(0x5a30b4);S.ambLo=hex(0xa040c8);S.cover=.56;S.seed=31;S.stars=1;}
 else if(sc=="wall"){G(0x201e54,0x5a4688,0xd47e5c,0xffc684);SUN(.2,.5);S.sunR=.04;S.sunC=hex(0xffc890);S.glow=hex(0xffa058);S.glowI=.9;S.light=2.3;S.amb=hex(0x7a68b0);S.ambLo=hex(0xa07080);S.cover=.5;S.seed=36;S.terr=3;S.sea=-2.2;S.fog=.016;S.near0=16;S.near1=26;S.cover=.42;S.stars=.2;}
 else if(sc=="volcano"){G(0x0a0508,0x260a0e,0x6e180c,0xe85c12);SUN(.6,.56);S.disk=false;S.sunC=hex(0xff7030);S.glow=hex(0xff5a18);S.glowI=.55;S.light=1.9;S.amb=hex(0x3a1a20);S.ambLo=hex(0x9a2c0c);S.cover=.62;S.dens=1.4;S.seed=41;S.terr=2;S.sea=-3;S.near0=16;S.near1=26;S.cover=.4;S.fog=.012;S.fogC=hex(0x5a1a0c);S.expo=.95;}
 else if(sc=="ice"){G(0x040a28,0x0c2a62,0x2470a6,0xa4def0);SUN(.24,.18);S.moon=true;S.sunR=.036;S.sunC=hex(0xe4f4ff);S.glow=hex(0xa8dcff);S.glowI=.4;S.light=1.7;S.amb=hex(0x3a6cae);S.ambLo=hex(0x5a9cc8);S.cover=.30;S.near0=14;S.near1=22;S.seed=46;S.terr=1;S.sea=-1.3;S.stars=1;S.aurora=1;}
 else if(sc=="castle"){G(0x3a4cc4,0x7f92f0,0xf8caa6,0xfff0c4);SUN(.62,.26);S.sunR=.045;S.sunC=hex(0xffe8b0);S.glow=hex(0xffd888);S.glowI=.8;S.light=2.6;S.amb=hex(0x9aa8f0);S.ambLo=hex(0xf0c0a0);S.cover=.62;S.sea=.12;S.seed=52;}
 else if(sc=="portal"){G(0x080530,0x2a1c74,0x5e40b8,0xb094f0);SUN(.5,.6);S.disk=false;S.sunC=hex(0xc8a8ff);S.glow=hex(0x9068ff);S.glowI=.6;S.light=1.4;S.amb=hex(0x5040a8);S.ambLo=hex(0x8060d0);S.cover=.56;S.seed=57;S.stars=1;}
 else if(sc=="gold"){G(0x14606e,0x36a6a4,0xf4d888,0xfff4c4);SUN(.5,.34);S.sunR=.045;S.sunC=hex(0xffe8a8);S.glow=hex(0xffd878);S.glowI=.9;S.light=2.5;S.amb=hex(0x70c0b8);S.ambLo=hex(0xe8c880);S.cover=.58;S.seed=63;}
 else if(puff||mist){S.sea=-99;S.dens=1.5;S.sun=norm(V(.55f,.75f,-.55f));}
 else return 1;
 slabHi=S.top;vector<V> im(W*H);V ro(0,.35f,0),sd=norm(S.sun);
 if(puff||mist){ // isolated soft clouds: density = ellipsoid cluster eroded by noise
  int sdn=puff?sc[4]-'0':7;struct E{float x,y,r,ry;};vector<E>es;srand(sdn*977);auto R=[&]{return rand()/(float)RAND_MAX;};float asp=W/(float)H;
  if(puff){int n=9+sdn*2;for(int i=0;i<n;i++){float t=(i+.5f)/n*2-1;es.push_back({t*asp*.72f,-.32f+R()*.12f+(1-t*t)*.22f*R(),(.20f+.24f*(1-t*t)+.08f*R()),(.2f+.24f*(1-t*t)+.08f*R())});}}
  else for(int i=0;i<16;i++)es.push_back({-asp+(i+R()*.7f)/16*2*asp,-.32f-R()*.3f,.42f+.26f*R(),.42f+.30f*R()});
  auto den=[&](V p){float f=0;for(auto&e:es)for(int k=(mist?-1:0);k<=(mist?1:0);k++){float dx=(p.x-e.x-k*2*asp)/e.r,dy=(p.y-e.y)/(p.y<e.y&&puff?e.ry*.62f:e.ry),dz=p.z/e.r;float d=1-(dx*dx+dy*dy+dz*dz);if(d>0)f=max(f,d);if(d>0)f+=d*.25f;}if(mist)f=max(f,ss(-.35f,-.75f,p.y)*1.2f);f=min(f,1.2f);if(f<=0)return 0.f;
   float px=mist?p.x/(2*asp)*2.f:p.x*.42f;float b=B.s(px+sdn*.37f,p.y*.42f,p.z*.42f),e=D.s(mist?p.x/(2*asp)*6:p.x*1.3f+sdn,p.y*1.3f,p.z*1.3f)*.62f+D.s(mist?p.x/(2*asp)*16:p.x*3.6f,p.y*3.6f,p.z*3.6f)*.38f;float e1=D.s(mist?p.x/(2*asp)*4:p.x*.62f+sdn*.21f,p.y*.62f,p.z*.62f);float d=cl((f*1.15f-1.15f*(1-e1)-.55f*(1-e)-.25f*(1-b)+.42f)*2.6f);return d*5.f;};
  #pragma omp parallel for schedule(dynamic,4)
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){float u=((x+.5f)/W*2-1)*asp,v=1-(y+.5f)/H*2;float T=1,L=0,A=0;int N=90*Q;float ds=1.9f/N;for(int i=0;i<N&&T>.01f;i++){V p(u,v,-.95f+(i+rnd(x,y,1))*ds);float d=den(p);if(d<=0)continue;float od=0;for(int k=1;k<=7;k++)od+=den(p+sd*(.035f*k*k*.55f+.02f))*.035f*k*1.1f;float lt=max(expf(-od*1.15f),.62f*expf(-od*.25f))*(1-.55f*expf(-d*.22f));float am=cl(.45f+.75f*(v+.55f));float a=1-expf(-d*ds*1.6f);L+=T*a*lt;A+=T*a*am;T*=1-a;}
   float al=1-T;if(mist)al=max(al,0.f);im[y*W+x]=al>.002f?V(L/al,A/al,al):V(0,0,0);}
  FILE*f=fopen(av[4],"wb");fprintf(f,"P6\n%d %d\n255\n",W,H);for(auto&c:im){unsigned char b[3]={(unsigned char)(cl(c.x)*255),(unsigned char)(cl(c.y)*255),(unsigned char)(cl(c.z)*255)};fwrite(b,1,3,f);}fclose(f);return 0;}
 float phaseK=1;
 #pragma omp parallel for schedule(dynamic,4)
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){float u=((x+.5f)/W-.5f)*S.fov*W/H,v=(S.hor-(y+.5f)/H)*S.fov;V rd=norm(V(u,v,1));V c=skyCol(rd,sd);
  // stars
  if(S.stars>0&&rd.y>0){float sx=u*170,sy=v*170;int i=floorf(sx),j=floorf(sy);float r=rnd(i,j,5);if(r<.035f*S.stars){float dx=sx-i-.2f-.6f*rnd(i,j,6),dy=sy-j-.2f-.6f*rnd(i,j,7),q=dx*dx+dy*dy,br=rnd(i,j,8);float I=expf(-q*(70-45*br*br))*(.4f+2.2f*br*br*br)*ss(0,.25f,rd.y);c=c+mix(V(.75,.85,1),V(1,.9,.75),rnd(i,j,9))*I;}
   float mw=expf(-powf((u*.55f+v-.62f)*3.4f,2))*fbm2(u*5+9,v*5,5,91);c=c+V(.35,.32,.6)*(mw*.35f*S.stars*ss(.05f,.4f,rd.y));}
  if(S.aurora>0&&rd.y>.02f){V a;for(int k=0;k<3;k++){float cx=u*1.6f+k*.9f,base=.30f+.10f*sinf(cx*2.1f+k*2)+.05f*sinf(cx*5.3f+k);float h=(v-base)/.42f;if(h>-.12f&&h<1){float I=ss(-.12f,0.02f,h)*powf(1-max(0.f,h),2.6f);float st=.45f+.55f*fbm2(cx*16+k*9,h*.8f,4,61+k);a=a+mix(V(.10,1.0,.55),V(.45,.25,1.0),cl(h*1.5f))*(I*st*(.55f-.1f*k));}}c=c+a*.62f;}
  float m=dot(rd,sd);
  if(S.disk){float an=hypotf(u-sd.x/sd.z,v-sd.y/sd.z)/S.fov,k=1-ss(S.sunR*.96f,S.sunR*1.04f,an);if(k>0){if(S.moon){V rx=norm(V(sd.z,0,-sd.x)),up(0,1,0);float mx=(u-sd.x/sd.z)/S.fov/S.sunR,my=(v-sd.y/sd.z)/S.fov/S.sunR;float t=fbm2(mx*2.2f+5,my*2.2f+3,5,71);float mm=mix(1.f,.72f,ss(.42f,.60f,t));mm*=.82f+.18f*sqrtf(max(0.f,1-mx*mx-my*my));float lit=ss(-1.0f,.2f,mx*.7f+my*.35f+.55f);c=mix(c,S.sunC*(1.25f*mm*lit+.08f),k);}else c=mix(c,S.sunC*1.6f+V(.4,.4,.4),k);}}
  // terrain
  float tT=1e9;V nn;if(terrain(ro,rd,tT,nn)){V p=ro+rd*tT;V al;float up=nn.y;
   if(S.terr==1){float sn=ss(.48f,.68f,up+.16f*(fbm2(p.x*2,p.z*2,4,5)-.5f));al=mix(hex(0x34486a),hex(0xf2f8ff),sn);}
   else if(S.terr==2){al=mix(hex(0x1e1416),hex(0x3a2826),fbm2(p.x*2,p.z*2,4,5));}
   else{float gr=ss(.62f,.82f,up);al=mix(hex(0x6a4c48),mix(hex(0x5a7a34),hex(0xa09a48),n2(p.x*1.3f,p.z*1.3f,4)),gr);}
   float sh=1;V q=p+nn*.03f;for(float t=.05f;t<9;t*=1.35f){V r=q+sd*t;float d=r.y-terrH(r.x,r.z);if(d<0){sh=0;break;}sh=min(sh,cl(d/t*9));}
   float di=cl(dot(nn,sd))*sh;V col=al*(S.sunC*(di*S.light*1.15f)+S.amb*(.55f*(.5f+.5f*up)*S.ambI)+S.ambLo*(.22f*(.5f-.5f*nn.y+.3f)));
   if(S.terr==1){V hf=norm(sd-rd);col=col+S.sunC*(powf(cl(dot(nn,hf)),40)*sh*.35f);}
   if(S.terr==2){ // lava rivers and glowing craters
    struct C{float x,z,H,R;}cs[3]={{-6.2f,15,6.2f,8.2f},{5.6f,19,10.2f,12.5f},{17,24,7.5f,9.f}};float lav=0;for(auto&k:cs){float dx=p.x-k.x,dz=p.z-k.z,d=sqrtf(dx*dx+dz*dz),a=atan2f(dz,dx);if(d<k.R*.95f){float w=a*3.2f+1.3f*fbm2(d*.8f+k.x,a*2,4,55)*2.2f;float r=fabsf(w-roundf(w));int id=(int)roundf(w);float on=rnd(id,(int)(k.x*10),3)<.62f?1:0;float wd=.035f+.05f*ss(.1f,.9f,d/k.R);lav+=on*ss(wd,wd*.2f,r)*ss(1.f,.55f,d/k.R*(.8f+.5f*rnd(id,2,4)));if(d<k.R*.12f)lav+=1.2f;}}
    float lo=ss(-1.35f,-1.75f,p.y);lav+=lo*ss(.52f,.60f,fbm2(p.x*.9f,p.z*.9f,4,88))*1.2f;lav=min(lav,1.4f);col=col+(hex(0xff5a10)*2.4f+hex(0xffc050)*(1.6f*lav*lav))*lav*1.1f;}
   float fg=1-expf(-tT*S.fog*(1+1.8f*ss(1.5f,-1.8f,p.y)));V fc=S.terr==2?S.fogC:mix(S.fogC*.92f,skyCol(norm(V(rd.x,.04f,rd.z)),sd),.5f);c=mix(col,fc,cl(fg));}
  // clouds
  float t0,t1;{float lo=slabLo,hi=slabHi;if(fabsf(rd.y)<1e-4f){t0=0;t1=80;}else{float a=(lo-ro.y)/rd.y,b=(hi-ro.y)/rd.y;t0=max(0.f,min(a,b));t1=max(a,b);}t0=max(t0,1.6f);t1=min(min(t1,75.f),tT);}
  if(t1>t0){float T=1;V L;float t=t0+rnd(x,y,3)*.12f;float cw=0,ct=0;float ph=.55f*hg(m,.55f)*12.57f*.35f+.65f*.5f+.35f*hg(m,.86f)*.35f;int it=0;
   while(t<t1&&T>.012f&&it++<420*Q){V p=ro+rd*t;float st=max(.045f,.0125f*t)/Q;float d=cloudD(p,true);if(d>0){float od=0,ls=.09f+.004f*t;float tt=0;for(int k=0;k<6;k++){tt+=ls;od+=cloudD(p+sd*tt,k<3)*ls;ls*=1.75f;}
      float be=max(expf(-od*1.7f),.42f*expf(-od*.36f)),pw=1-.62f*expf(-d*1.3f);float h=cl((p.y-slabLo)/(slabHi-slabLo));V e=S.sunC*(be*pw*ph*S.light*.86f)+mix(S.ambLo,S.amb,cl(.15f+h*1.35f))*(S.ambI*(.20f+.34f*h));
      if(S.terr==2)e=e+hex(0xff5a18)*(.10f*ss(1.2f,-1.f,p.y));
      float a=1-expf(-d*st*2.1f);float fo=1-expf(-t*t*.0011f);V fc=skyCol(norm(V(rd.x,max(.02f,rd.y),rd.z)),sd);e=mix(e,fc,cl(fo));L=L+e*(T*a);T*=1-a;t+=st;}
     else t+=st*1.7f;}
   c=c*T+L;}
  im[y*W+x]=c;}
 // soft light shafts and bloom around the sun, then tone and dither
 {int w=W/4,h=H/4;vector<V>s(w*h),b(w*h);for(int y=0;y<h;y++)for(int x=0;x<w;x++){V a;for(int j=0;j<4;j++)for(int i=0;i<4;i++)a=a+im[(y*4+j)*W+x*4+i];a=a*(1/16.f);if(!(a.x<1e6f&&a.y<1e6f&&a.z<1e6f))a=V();float l=max(a.x,max(a.y,a.z));s[y*w+x]=a*ss(.85f,1.9f,l);}
  float X=(S.sun.x/S.sun.z/(S.fov*W/H)+.5f)*w,Y=(S.hor-S.sun.y/S.sun.z/S.fov)*h;
  #pragma omp parallel for
  for(int y=0;y<h;y++)for(int x=0;x<w;x++){V a;float k=1,sum=0;for(int i=0;i<48;i++){float q=i/48.f*.75f;int px=x+(X-x)*q,py=y+(Y-y)*q;if(px>=0&&py>=0&&px<w&&py<h){a=a+s[py*w+px]*k;}sum+=k;k*=.965f;}b[y*w+x]=a*(1.0f/sum);}
  auto blur=[&](vector<V>&v,int r){vector<V>o(v.size());for(int ps=0;ps<2;ps++){for(int y=0;y<h;y++)for(int x=0;x<w;x++){V a;for(int i=-r;i<=r;i++)a=a+v[y*w+min(w-1,max(0,x+i))];o[y*w+x]=a*(1.f/(2*r+1));}for(int y=0;y<h;y++)for(int x=0;x<w;x++){V a;for(int i=-r;i<=r;i++)a=a+o[min(h-1,max(0,y+i))*w+x];v[y*w+x]=a*(1.f/(2*r+1));}}};blur(s,w/60);blur(b,2);
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){float fx=max(0.f,min(w-1.001f,(x-1.5f)/4)),fy=max(0.f,min(h-1.001f,(y-1.5f)/4));int i=fx,j=fy;i=min(i,w-2);j=min(j,h-2);float a=fx-i,q=fy-j;auto g=[&](vector<V>&v){return mix(mix(v[j*w+i],v[j*w+i+1],a),mix(v[(j+1)*w+i],v[(j+1)*w+i+1],a),q);};im[y*W+x]=im[y*W+x]+g(s)*.22f+g(b)*.42f;}}
 FILE*f=fopen(av[4],"wb");fprintf(f,"P6\n%d %d\n255\n",W,H);for(int i=0;i<W*H;i++){V c=im[i]*S.expo;if(!(c.x>=0&&c.x<1e6f&&c.y>=0&&c.y<1e6f&&c.z>=0&&c.z<1e6f))c=i?im[i-1]*S.expo:V();auto tm=[](float x){x=max(0.f,x);float y=x<.6f?x:.6f+.4f*(1-expf(-(x-.6f)/.4f));return powf(y,1/2.2f);};float d=(rnd(i%W,i/W,77)-.5f)/255;auto q=[&](float v){return(unsigned char)(cl(tm(v)+d)*255+.5f);};unsigned char b[3]={q(c.x),q(c.y),q(c.z)};fwrite(b,1,3,f);}fclose(f);}
