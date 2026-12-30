/* GFX2D: advanced scenery for 2D canvas games, from one hidden WebGL2 canvas. Plain script, no imports: window.GFX2D.
   The game keeps drawing itself with its 2D context. This kit gives it pictures to paint with ctx.drawImage:
   - live layers, drawn small (1/3 of the canvas) about 30 times a second: 'bg' (opaque), 'over' (see-through) and 'add' (light);
   - baked pictures (mountains, city, sky), made once at full size and handed over as ordinary canvases;
   - sprites lit again with a normal map worked out from their own shape (lit()), and trees grown by rules (tree()).
   When WebGL2 is missing, a shader fails or the phone is slow, ok/level say so and the game draws what it drew before.
   How to add it to a game: see README.md beside this file. */
(function () {
  'use strict';
  var TAU = Math.PI * 2;
  function rng(seed) { var s = seed % 2147483647; if (s <= 0) s += 2147483646; return function () { return (s = s * 16807 % 2147483647) / 2147483647; }; }
  function rgb(h) { if (typeof h !== 'string') return h; if (h.length === 4) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3]; return [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255]; }

  /* ---------- sea waves from a wave spectrum (JONSWAP + Fourier transform), from zero-gravity-racing/gfx/ocean.js ---------- */
  function WaveSpectrum(o) {
    o = o || {}; var n = this.n = o.n || 64, size = o.size || 190, wind = o.wind || 13, dir = o.dir || [0.8, 0.6], fetch = o.fetch || 120000, G = 9.81; this.chop = o.chop || 1.1; this.t = -1;
    var rnd = rng(1234), gauss = function () { return Math.sqrt(-2 * Math.log(1 - rnd() * 0.999999)) * Math.cos(TAU * rnd()); }, N = n * n, x, z, i;
    this.h0 = new Float32Array(N * 4); this.w = new Float32Array(N); this.kx = new Float32Array(N); this.kz = new Float32Array(N); this.ik = new Float32Array(N);
    var wp = 22 * Math.pow((G * G) / (wind * fetch), 1 / 3), alpha = 0.076 * Math.pow((wind * wind) / (fetch * G), 0.22), dk = TAU / size, dl = Math.hypot(dir[0], dir[1]);
    var amp = function (kx, kz) {
      var k = Math.hypot(kx, kz); if (k < 1e-6) return 0;
      var w = Math.sqrt(G * k), s = w <= wp ? 0.07 : 0.09, r = Math.exp(-Math.pow(w - wp, 2) / (2 * s * s * wp * wp));
      var S = ((alpha * G * G) / Math.pow(w, 5)) * Math.exp(-1.25 * Math.pow(wp / w, 4)) * Math.pow(3.3, r); // JONSWAP
      var c = (kx * dir[0] + kz * dir[1]) / (k * dl), spread = (2 / Math.PI) * c * c * (c < 0 ? 0.08 : 1);
      return Math.sqrt(S * spread * ((0.5 * G) / w / k) * dk * dk);
    };
    for (z = 0; z < n; z++) for (x = 0; x < n; x++) {
      i = z * n + x; var kx = (x < n / 2 ? x : x - n) * dk, kz = (z < n / 2 ? z : z - n) * dk, k = Math.hypot(kx, kz);
      this.kx[i] = kx; this.kz[i] = kz; this.ik[i] = k ? 1 / k : 0; this.w[i] = Math.sqrt(G * k);
      var a = amp(kx, kz) / Math.SQRT2; this.h0[i * 4] = gauss() * a; this.h0[i * 4 + 1] = gauss() * a;
    }
    for (z = 0; z < n; z++) for (x = 0; x < n; x++) { i = z * n + x; var j = ((n - z) % n) * n + ((n - x) % n); this.h0[i * 4 + 2] = this.h0[j * 4]; this.h0[i * 4 + 3] = -this.h0[j * 4 + 1]; }
    this.a = new Float32Array(N * 2); this.c = new Float32Array(N * 2); this.data = new Uint8Array(N * 4); this.foam = new Float32Array(N);
    this.rev = new Uint16Array(n); var bits = Math.log2(n);
    for (i = 0; i < n; i++) { var r = 0; for (var b = 0; b < bits; b++) if (i & (1 << b)) r |= 1 << (bits - 1 - b); this.rev[i] = r; }
    this.cos = new Float32Array(n / 2); this.sin = new Float32Array(n / 2);
    for (i = 0; i < n / 2; i++) { this.cos[i] = Math.cos((TAU * i) / n); this.sin[i] = Math.sin((TAU * i) / n); }
  }
  WaveSpectrum.prototype.line = function (buf, start, step) {
    var n = this.n, rev = this.rev, i, j, p, q, t;
    for (i = 0; i < n; i++) { j = rev[i]; if (j > i) { p = (start + i * step) * 2; q = (start + j * step) * 2; t = buf[p]; buf[p] = buf[q]; buf[q] = t; t = buf[p + 1]; buf[p + 1] = buf[q + 1]; buf[q + 1] = t; } }
    for (var len = 2; len <= n; len <<= 1) {
      var half = len >> 1, inc = n / len;
      for (i = 0; i < n; i += len) for (j = 0, t = 0; j < half; j++, t += inc) {
        p = (start + (i + j) * step) * 2; q = (start + (i + j + half) * step) * 2; var c = this.cos[t], s = this.sin[t];
        var re = buf[q] * c - buf[q + 1] * s, im = buf[q] * s + buf[q + 1] * c;
        buf[q] = buf[p] - re; buf[q + 1] = buf[p + 1] - im; buf[p] += re; buf[p + 1] += im;
      }
    }
  };
  WaveSpectrum.prototype.fft = function (buf) { var n = this.n, i; for (i = 0; i < n; i++) this.line(buf, i * n, 1); for (i = 0; i < n; i++) this.line(buf, i, n); };
  /* fills data with slope x, slope z, height and foam, one byte each; returns false when nothing changed */
  WaveSpectrum.prototype.update = function (t) {
    if (Math.abs(t - this.t) < 1 / 24) return false;
    var dt = this.t < 0 ? 0.1 : Math.min(0.2, Math.abs(t - this.t)); this.t = t;
    var n = this.n, h0 = this.h0, w = this.w, kx = this.kx, kz = this.kz, ik = this.ik, a = this.a, c = this.c, N = n * n, i;
    for (i = 0; i < N; i++) {
      var co = Math.cos(w[i] * t), si = Math.sin(w[i] * t), o = i * 4;
      var re = h0[o] * co - h0[o + 1] * si + h0[o + 2] * co + h0[o + 3] * si, im = h0[o] * si + h0[o + 1] * co - h0[o + 2] * si + h0[o + 3] * co;
      var X = kx[i], Z = kz[i], q = ik[i], sq = q ? (X * X + Z * Z) * q : 0;
      a[i * 2] = -im * X - re * Z; a[i * 2 + 1] = re * X - im * Z; c[i * 2] = re - im * sq; c[i * 2 + 1] = im + re * sq;
    }
    this.fft(a); this.fft(c);
    var out = this.data, foam = this.foam, fade = Math.exp(-dt * 0.9);
    for (i = 0; i < N; i++) {
      var j = c[i * 2 + 1] * this.chop, f = (j - 0.34) * 2.6; foam[i] = Math.max(foam[i] * fade, f < 0 ? 0 : f > 1 ? 1 : f);
      var sx = a[i * 2] * 0.5 + 0.5, sz = a[i * 2 + 1] * 0.5 + 0.5, h = c[i * 2] * 0.1 + 0.5;
      out[i * 4] = sx < 0 ? 0 : sx > 1 ? 255 : sx * 255; out[i * 4 + 1] = sz < 0 ? 0 : sz > 1 ? 255 : sz * 255; out[i * 4 + 2] = h < 0 ? 0 : h > 1 ? 255 : h * 255; out[i * 4 + 3] = foam[i] * 255;
    }
    return true;
  };

  /* ---------- noise pictures ---------- */
  /* 256 x 256 random bytes; green is red moved by (37, 239), so one lookup gives two slices of a 3D noise */
  function noise2D() { var n = 256, d = new Uint8Array(n * n * 4), r = rng(77), x, y; for (y = 0; y < n; y++) for (x = 0; x < n; x++) { var i = (y * n + x) * 4; d[i] = r() * 256; d[i + 2] = r() * 256; d[i + 3] = r() * 256; } for (y = 0; y < n; y++) for (x = 0; x < n; x++) d[(y * n + x) * 4 + 1] = d[(((y + 239) % n) * n + ((x + 37) % n)) * 4]; return d; }
  /* tiling 3D cloud noise, one byte a cell: puffy cells (Worley) shaped by smooth noise (as zero-gravity-racing/gfx/noise.js) */
  function noise3D(n) {
    var data = new Uint8Array(n * n * n), rnd = rng(812), lat = function (c) { var a = new Float32Array(c * c * c); for (var i = 0; i < a.length; i++) a[i] = rnd(); return a; }, pts = function (c) { var p = new Float32Array(c * c * c * 3); for (var i = 0; i < p.length; i++) p[i] = rnd(); return p; };
    var value = function (l, c, x, y, z) { var fx = x / n * c, fy = y / n * c, fz = z / n * c, xi = Math.floor(fx), yi = Math.floor(fy), zi = Math.floor(fz), u = fx - xi, v = fy - yi, w = fz - zi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
      var at = function (a, b, d) { return l[((a % c) * c + (b % c)) * c + (d % c)]; };
      var x0 = at(xi, yi, zi) * (1 - w) + at(xi, yi, zi + 1) * w, x1 = at(xi, yi + 1, zi) * (1 - w) + at(xi, yi + 1, zi + 1) * w, y0 = at(xi + 1, yi, zi) * (1 - w) + at(xi + 1, yi, zi + 1) * w, y1 = at(xi + 1, yi + 1, zi) * (1 - w) + at(xi + 1, yi + 1, zi + 1) * w;
      return (x0 * (1 - v) + x1 * v) * (1 - u) + (y0 * (1 - v) + y1 * v) * u; };
    var worley = function (p, c, x, y, z) { var fx = x / n * c, fy = y / n * c, fz = z / n * c, xi = Math.floor(fx), yi = Math.floor(fy), zi = Math.floor(fz), best = 9;
      for (var a = -1; a < 2; a++) for (var b = -1; b < 2; b++) for (var d = -1; d < 2; d++) { var o = ((((xi + a + c) % c) * c + ((yi + b + c) % c)) * c + ((zi + d + c) % c)) * 3, dx = xi + a + p[o] - fx, dy = yi + b + p[o + 1] - fy, dz = zi + d + p[o + 2] - fz, q = dx * dx + dy * dy + dz * dz; if (q < best) best = q; }
      return 1 - Math.min(1, Math.sqrt(best)); };
    var l4 = lat(4), l8 = lat(8), w4 = pts(4), w8 = pts(8), i = 0;
    for (var z = 0; z < n; z++) for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) { var s = value(l4, 4, x, y, z) * 0.62 + value(l8, 8, x, y, z) * 0.38, w = worley(w4, 4, x, y, z) * 0.65 + worley(w8, 8, x, y, z) * 0.35, v = (s * 0.55 + w * 0.75 - 0.22) * 1.25; data[i++] = v < 0 ? 0 : v > 1 ? 255 : v * 255; }
    return data;
  }

  /* ---------- layers: each is a GLSL function and its parameters (name: default). A colour is '#rrggbb' or [r,g,b]. ----------
     In a layer, q is the place on screen: x from 0 to the aspect ratio (width / height), y from 0 at the top to 1 at the bottom.
     Places given by the game are x and y from 0 to 1 of the screen; sizes are in screen heights. */
  var L = {};
  /* sky: four colours from the top to the horizon, stars, a sun or moon with its glow */
  L.sky = { p: { c0: '#0e1446', c1: '#2f2f86', c2: '#8151a6', c3: '#ec9090', hor: 1, stars: 0, sun: [0.7, 0.2], sunr: 0.05, sunc: '#fff6d8', glow: 0.5, moon: 0, glowc: '#ffe0b0' }, g: [
    'vec4 sky(vec2 q,int b){float y=clamp(q.y/sky_hor,0.,1.);vec3 c=mix(sky_c0,sky_c1,smoothstep(0.,.42,y));c=mix(c,sky_c2,smoothstep(.42,.8,y));c=mix(c,sky_c3,smoothstep(.8,1.,y));',
    ' if(sky_stars>0.){vec2 g=q*70.,id=floor(g);vec4 r=rnd(id);vec2 d=fract(g)-.2-.6*r.xy;float tw=.65+.35*sin(T*(1.+3.*r.z)+r.w*40.);c+=step(1.-sky_stars*.45,r.w)*smoothstep(.07+.07*r.z,0.,length(d))*tw*(1.-y*y)*(.5+r.z);}',
    ' vec2 s=sky_sun*vec2(ASP,1.);float d=length(q-s),r=sky_sunr;c+=sky_glowc*sky_glow*(exp(-d/(r*2.2))*.9+exp(-d/(r*9.))*.35);',
    ' float k=smoothstep(r,r*.9,d);if(k>0.){vec3 m=sky_sunc;if(sky_moon>.5){vec2 u=(q-s)/r;m*=.82+.18*vn(u*2.6+7.)-.16*smoothstep(.35,.2,length(u-vec2(-.3,-.2)))-.1*smoothstep(.22,.1,length(u-vec2(.3,.35)));m*=1.-.25*smoothstep(-.2,1.,u.x*.8+u.y*.4);}c=mix(c,m,k);}',
    ' return vec4(c,1.);}'] };
  /* clouds: a slab of 3D noise seen in perspective and ray-marched, with a second march towards the sun for the shading.
     y0..y1 is the slab's height (the eye is at 0; a slab below 0 is a sea of clouds), hor is the horizon on screen. */
  L.clouds = { vol: 1, p: { y0: 0.6, y1: 1.6, scale: 0.35, cover: 0.5, dens: 2.2, steps: 22, hor: 0.7, fov: 1, far: 14, speed: 0.02, par: 0.3, lit: '#ffffff', alpha: 1, shade: '#8a94c0', hazek: 0.12, haze: '#c8d8f0', sunk: 0.4, sun: [0.4, 0.7, 0.5] }, g: [
    'float cl_d(vec3 p,int b,float fine){float h=(p.y-clouds_y0)/(clouds_y1-clouds_y0);float pr=smoothstep(0.,.22,h)*smoothstep(1.,.4,h);vec3 w=p*clouds_scale+vec3(T*clouds_speed+uCam.z*T*.004,0.,T*clouds_speed*.35);float n=n3(w);if(fine>.5)n=n*.72+n3(w*3.1+.37)*.28;return clamp((n-(1.-clouds_cover*pr))*3.,0.,1.);}',
    'vec4 clouds(vec2 q,int b){vec3 rd=normalize(vec3((q.x-ASP*.5)*clouds_fov,(clouds_hor-q.y)*clouds_fov,1.));if(abs(rd.y)<1e-4)return vec4(0.);float t0=clouds_y0/rd.y,t1=clouds_y1/rd.y;if(t0>t1){float s=t0;t0=t1;t1=s;}',
    ' t0=max(t0,0.);t1=min(t1,clouds_far);if(t1<=t0)return vec4(0.);int n=max(4,int(clouds_steps*QUAL));float st=(t1-t0)/float(n),t=t0+st*DITH,tr=1.;vec3 sum=vec3(0.),sd=normalize(clouds_sun);float mu=dot(rd,sd),ph=.75+.9*pow(max(mu*.5+.5,0.),8.);',
    ' for(int i=0;i<n;i++){vec3 p=rd*t;p.x+=uCam.x*clouds_par;float d=cl_d(p,b,1.);if(d>.004){float s=exp(-cl_d(p+sd*clouds_sunk,b,0.)*2.6-d*.5);vec3 c=mix(clouds_shade,clouds_lit*ph,s);c=mix(c,clouds_haze,1.-exp(-t*clouds_hazek));float a=1.-exp(-d*clouds_dens*st);sum+=tr*a*c;tr*=1.-a;if(tr<.03)break;}t+=st;}',
    ' return vec4(sum,1.-tr)*clouds_alpha*smoothstep(clouds_far,clouds_far*.6,t0);}'] };
  /* cloudtop: clouds seen from straight above (a map view), marched through a few slices, with the shadow they drop on the ground */
  L.cloudtop = { vol: 1, p: { scale: 1.2, cover: 0.45, dens: 3, speed: 0.01, par: 1.2, thick: 0.5, steps: 5, shadow: 0.35, lit: '#e8eeff', alpha: 0.85, shade: '#6a78a8', light: [-0.5, -0.6], drift: [0.02, 0.01] }, g: [
    'float ct_d(vec2 w,float h,int b){float pr=smoothstep(0.,.3,h)*smoothstep(1.,.5,h);vec3 s=vec3(w*cloudtop_scale,h*cloudtop_thick+T*cloudtop_speed);float n=n3(s)*.72+n3(s*3.1+.37)*.28;return clamp((n-(1.-cloudtop_cover*pr))*3.,0.,1.);}',
    'vec4 cloudtop(vec2 q,int b){vec2 w=q+uCam.xy*cloudtop_par+cloudtop_drift*T;int n=max(3,int(cloudtop_steps*QUAL));float tr=1.;vec3 sum=vec3(0.);',
    ' for(int i=0;i<n;i++){float h=1.-(float(i)+DITH)/float(n);float d=ct_d(w,h,b);if(d>.004){float s=exp(-ct_d(w+cloudtop_light*.06/cloudtop_scale,h+.2,b)*2.2-d*.4);float a=1.-exp(-d*cloudtop_dens/float(n));sum+=tr*a*mix(cloudtop_shade,cloudtop_lit,s);tr*=1.-a;}}',
    ' float sh=ct_d(q+uCam.xy+cloudtop_drift*T-cloudtop_light*.12,.5,b)*cloudtop_shadow;vec4 c=vec4(sum,1.-tr);return (c+(1.-c.a)*vec4(0.,0.,0.,sh))*cloudtop_alpha;}'] };
  /* fog: a band of mist marched from front to back through 3D noise. y is its middle and h its half height;
     light is where the light comes from on screen, flow is how it drifts (the wind is added). */
  L.fog = { vol: 1, p: { y: 1, h: 0.3, soft: 0.25, scale: 1.6, sy: 1.5, depth: 0.5, thr: 0.5, steps: 7, dens: 5, par: 0.4, wind: 0.02, glow: 0.25, lit: '#ffffff', alpha: 1, shade: '#8090b8', shadow: 2.4, light: [0.7, 0.1], flow: [0.012, 0], glowc: '#fff0d0' }, g: [
    'float fg_d(vec3 p,float pr,int b){float n=n3(p)*.74+n3(p*3.3+.31)*.26;return clamp((n-(1.-pr*(1.-fog_thr)*1.9))*2.6,0.,1.);}',
    'vec4 fog(vec2 q,int b){float pr=smoothstep(fog_y-fog_h-fog_soft,fog_y-fog_h+fog_soft,q.y)*(1.-smoothstep(fog_y+fog_h-fog_soft,fog_y+fog_h+fog_soft,q.y));if(pr<=.001)return vec4(0.);',
    ' int n=max(3,int(fog_steps*QUAL));float tr=1.;vec3 sum=vec3(0.);vec2 Lp=fog_light*vec2(ASP,1.),ld=normalize(Lp-q+1e-4),fl=(fog_flow+uCam.zw*fog_wind)*T;float gl=exp(-length(Lp-q)*2.2)*fog_glow;',
    ' for(int i=0;i<n;i++){float z=(float(i)+DITH)/float(n);vec3 p=vec3((q.x+uCam.x*fog_par*(.5+z))*fog_scale,q.y*fog_scale*fog_sy,z*fog_depth*fog_scale)-vec3(fl*fog_scale*(.6+.8*z),-T*.004);float d=fg_d(p,pr,b);',
    '  if(d>.004){float s=exp(-fg_d(p+vec3(ld*.16,0.),pr,b)*fog_shadow);float a=1.-exp(-d*fog_dens/float(n));sum+=tr*a*(mix(fog_shade,fog_lit,s)+fog_glowc*gl);tr*=1.-a;if(tr<.03)break;}}',
    ' return vec4(sum,1.-tr)*fog_alpha;}'] };
  /* steam: columns of vapour that rise from the places in env.emit ([x, y, strength, size]), widen, bend in the wind and break up */
  L.steam = { vol: 1, p: { len: 0.45, w0: 0.05, spread: 0.5, rise: 0.25, scale: 2.2, dens: 3, wob: 0.3, wind: 0.5, lside: 0.5, lit: '#f4f6ff', alpha: 1, shade: '#7a86a8', foota: 0, foot: '#ff8030', dir: [0, -1] }, g: [
    'vec4 steam(vec2 q,int b){vec3 sum=vec3(0.);float tr=1.;vec2 up=normalize(steam_dir),sd=vec2(-up.y,up.x);',
    ' for(int e=0;e<uEn;e++){vec4 E=uE[e];vec2 d=q-E.xy;float Ln=steam_len*E.w,h=dot(d,up);if(h<0.||h>Ln)continue;float k=h/Ln;',
    '  float bend=(vn(vec2(k*2.6-T*steam_rise*1.1,E.x*7.))-.5)*k*steam_wob*Ln+dot(uCam.zw,sd)*k*k*steam_wind*Ln,s=dot(d,sd)-bend,w=E.w*(steam_w0+k*steam_spread*steam_len),r=s/w;if(abs(r)>1.5)continue;',
    '  float env=(1.-smoothstep(.15,1.3,abs(r)))*smoothstep(0.,.05,k)*(1.-k*k);vec3 p=vec3(s/E.w*steam_scale+E.x*5.,h/E.w*steam_scale-T*steam_rise*steam_scale/max(E.w,.05)*.4,E.y*3.+T*.03);',
    '  float n=n3(p*.35)*.7+n3(p*1.1+.3)*.3,de=clamp((n-(1.-env*.95)*.74)*3.,0.,1.)*E.z;float a=1.-exp(-de*steam_dens);sum+=tr*a*mix(mix(steam_shade,steam_lit,clamp(.55-r*steam_lside+(n-.5)*1.1,0.,1.)),steam_foot,steam_foota*exp(-k*7.));tr*=1.-a;}',
    ' return vec4(sum,1.-tr)*steam_alpha;}'] };
  /* mountains: one ridge of fractal land with its lit and shaded sides, snow above the snow line, forest lower down,
     conifers grown tier by tier along the ridge, grass on the edge, and the haze of the distance. Stack several, far to near. */
  L.mountains = { p: { base: 0.75, amp: 0.3, freq: 1.2, seed: 1, sharp: 0.6, rough: 1, par: 0.2, off: 0, snowl: 0.55, hazea: 0.3, trees: 0, treeh: 0.05, grass: 0, wood: 0.5, rock: '#5a5470', spec: 0.3, snow: '#f2f6ff', tsnow: 0, haze: '#8ea0d0', floor: 0.4, sun: [0.5, 0.6, 0.6], sunc: '#ffe8c8', amb: '#3a4a80', tree: '#16402e' }, g: [
    'float mt_r(float x,int b,int oc){float a=.5,s=0.,f=1.;for(int i=0;i<oc;i++){float n=vn(vec2(x*f+mountains_seed*13.7,mountains_seed*7.3+float(i)*31.));s+=a*mix(n,1.-abs(n*2.-1.),mountains_sharp);a*=.5;f*=2.07;}return s;}',
    'float mt_g(vec2 p,int b){float a=.5,s=0.;for(int i=0;i<4;i++){float n=vn(p);s+=a*(1.-abs(n*2.-1.));p=p*2.1+vec2(13.,7.);a*=.5;}return s;}',
    'vec4 mountains(vec2 q,int b){float x=(q.x+uCam.x*mountains_par+mountains_off)*mountains_freq;float H=smoothstep(.18,.92,mt_r(x,b,7)),top=mountains_base-mountains_amp*H,px=PX*1.5;',
    ' float gr=mountains_grass*(.35+.65*vn(vec2(q.x*520.,3.)))*(.6+.4*vn(vec2(q.x*90.,9.)));vec4 o=vec4(0.);float a=smoothstep(top-gr-px,top-gr+px,q.y);',
    ' if(a>0.){float e=.006,Hx=(mt_r(x+e,b,3)-mt_r(x-e,b,3))/(2.*e)*1.5,v=(q.y-top)/mountains_amp;vec2 gp=vec2(x*3.+(vn(vec2(x*1.3,v*2.+mountains_seed))-.5)*1.2,v*2.4+mountains_seed*3.);float g0=mt_g(gp,b),gx=(mt_g(gp+vec2(.03,0.),b)-g0)/.03,gy=(mt_g(gp+vec2(0.,.03),b)-g0)/.03,w=exp(-v*7.);',
    '  vec3 n=normalize(vec3(-(Hx*w*.9+gx*.35*mountains_rough),.75,.7+gy*.35*mountains_rough)),sd=normalize(mountains_sun);float dif=max(dot(n,sd),0.),alt=1.-(q.y-(mountains_base-mountains_amp))/mountains_amp;',
    '  vec3 al=mountains_rock*(.75+.5*g0)*(.92+.08*sin(v*46.+g0*9.));float wd=mountains_wood*smoothstep(mountains_snowl-.12,mountains_snowl-.32,alt+(g0-.5)*.3)*smoothstep(.9,.4,abs(gx)*.5);al=mix(al,mountains_tree*(.7+.6*vn(gp*38.)),wd);',
    '  float sn=smoothstep(mountains_snowl-.07,mountains_snowl+.07,alt+(g0-.5)*.34-abs(gx)*.05);al=mix(al,mountains_snow,sn);float sp=pow(max(dot(n,normalize(sd+vec3(0.,0.,1.))),0.),40.)*mountains_spec*sn;',
    '  vec3 c=al*(mountains_sunc*dif*1.25+mountains_amb*(.55+.45*n.y))+mountains_sunc*sp;if(gr>0.)c=mix(c,mountains_tree*1.5*(.6+.5*dif),smoothstep(top+gr*1.5,top-gr,q.y)*.85);',
    '  c=mix(c,mountains_haze,clamp(mountains_hazea*(.55+.45*smoothstep(top,mountains_base+mountains_amp*mountains_floor,q.y)),0.,1.));o=vec4(c,1.)*a;}',
    ' if(mountains_trees>0.){float cw=mountains_treeh*.55,ci=floor(q.x/cw+uCam.x*mountains_par/cw);for(float k=-1.;k<=1.;k++){vec4 r=rnd(vec2(ci+k,mountains_seed*5.+3.));if(r.x>mountains_trees)continue;',
    '   float x0=(ci+k+.2+.6*r.y)*cw-uCam.x*mountains_par,th=mountains_treeh*(.55+.6*r.z),yb=mountains_base-mountains_amp*smoothstep(.18,.92,mt_r((x0+uCam.x*mountains_par+mountains_off)*mountains_freq,b,7))+th*.06;vec2 d=q-vec2(x0,yb);float y=-d.y/th;if(y<0.||y>1.)continue;',
    '   float ta=step(abs(d.x),th*.025)*step(y,.2),yy=.1,hh=.36,ww=.24*th,snw=0.;for(int j=0;j<5;j++){float ty=(y-yy)/hh;if(ty>0.&&ty<1.){float wj=ww*(1.-ty);float e=smoothstep(wj,wj-px,abs(d.x));if(e>ta){ta=e;snw=smoothstep(.45,.8,ty)*step(d.x*sign(mountains_sun.x)*-1.,wj*.6);}}yy+=hh*.52;hh*=.82;ww*=.8;}',
    '   if(ta>0.){vec3 tc=mountains_tree*(.75+.5*r.w)*(1.+.5*clamp(d.x/ww*sign(mountains_sun.x),-1.,1.))*(mountains_sunc*.7+mountains_amb*.6);tc=mix(tc,mountains_snow*(mountains_sunc*.8+mountains_amb*.5),snw*mountains_tsnow);tc=mix(tc,mountains_haze,mountains_hazea*.6);o=mix(o,vec4(tc,1.),ta);}}}',
    ' return o;}'] };
  /* city: a skyline that never repeats. Towers with set-backs, pitched roofs or masts, windows that go on and off,
     snow on the roofs, haze. base is the street on screen; set base past the bottom and move it for a view that climbs. */
  L.city = { p: { base: 0.9, h: 0.4, w: 0.09, seed: 1, par: 0.3, off: 0, lit: 0.4, tw: 0.15, win: 0.012, pitch: 0.2, hazea: 0.2, snowa: 0, mast: 0.2, side: 0.25, wall: '#141a3a', rows: 2, wc1: '#ffd27a', wc2: '#9fd0ff', haze: '#3a4a8a', snow: '#e8f0ff' }, g: [
    'vec4 city(vec2 q,int b){vec4 o=vec4(0.);float px=PX*1.2;int rows=int(city_rows);for(int k=0;k<rows;k++){float fk=float(k),w=city_w*(k==0?1.:.74),xs=q.x+uCam.x*city_par*(1.+.25*fk)+city_off+fk*w*.37,i=floor(xs/w);',
    '  vec4 r=rnd(vec2(i,city_seed+fk*17.)),r2=rnd(vec2(i+91.,city_seed*3.+fk*5.));float hf=w*(.27+.2*r.x),lx=xs-(i+.5)*w,env=.4+.6*vn(vec2(i*.17+city_seed*3.,fk*5.+3.)),bh=city_h*(.22+.78*r.y*r.y)*env*(k==0?1.:.72),ly=city_base-q.y;',
    '  float hw=hf;if(ly>bh*(.55+.3*r.z)&&r.w>.45)hw*=.62;float roof=bh+(r2.x<city_pitch?(hw-abs(lx))*1.1:0.);float a=smoothstep(hw,hw-px,abs(lx))*smoothstep(roof,roof-px,ly);',
    '  if(r2.y<city_mast&&r2.x>=city_pitch){float mh=bh+city_h*.12*(.5+r2.z);a=max(a,smoothstep(px*1.2,0.,abs(lx))*step(ly,mh)*step(bh,ly));float bl=step(.5,fract(T*.7+r2.w));o.rgb+=(1.-o.a)*vec3(1.,.15,.1)*bl*smoothstep(px*3.5,0.,length(vec2(lx,ly-mh)));}',
    '  if(a>0.){vec3 c=city_wall*(.8+.5*r2.z)*(1.+city_side*clamp(lx/hw,-1.,1.))*(.65+.35*clamp(ly/max(bh,.01),0.,1.));vec2 wc=vec2(lx+hw,ly)/vec2(city_win,city_win*1.45),wi=floor(wc),wf=fract(wc);',
    '   float inw=step(.24,wf.x)*step(wf.x,.78)*step(.3,wf.y)*step(wf.y,.8)*step(1.,wi.x)*step(wi.x,floor(2.*hw/city_win)-2.)*step(ly,bh-city_win*.8)*step(city_win*.6,ly);',
    '   if(inw>0.){vec4 wr=rnd(wi+vec2(i*7.+fk*13.,city_seed*11.));float on=step(wr.x,city_lit*(.5+r2.w));float ph=floor(T*city_tw*(.3+wr.y)+wr.z*9.);on*=step(.15,fract(sin(ph*12.9898+wr.w*78.233)*43758.5453));c=mix(c*1.25,mix(city_wc1,city_wc2,step(.82,wr.w))*(.75+.5*wr.z),on);}',
    '   if(city_snowa>0.)c=mix(c,city_snow,city_snowa*smoothstep(roof-city_win*.5-px,roof-city_win*.5,ly));c=mix(c,city_haze,clamp(city_hazea*(k==0?1.3:1.)*(1.-.3*clamp(ly/city_h,0.,1.)),0.,1.));o=mix(o,vec4(c,1.),a);}}',
    ' return o;}'] };
  /* water: everything drawn before this layer is mirrored below the line hor and bent by waves from the wave spectrum.
     One reflected ray a pixel: the eye ray bounces on the wave and looks the mirror picture up; the sun or moon glitters on it. */
  L.water = { wave: 1, prev: 1, p: { hor: 0.7, cam: 0.08, scale: 0.6, chop: 1, dist: 0.25, refl: 0.9, shine: 240, glit: 1.5, par: 0.3, speed: 0.03, squash: 1, foam: 0.4, deep: '#0a1c3c', haze: '#6a80b8', hazea: 0.5, sun: [0.7, 0.2], sunc: '#fff2d0' }, g: [
    'vec4 water(vec2 q,int b){float d=q.y-water_hor;if(d<=0.)return vec4(0.);float z=water_cam/(d+.004);vec2 wp=vec2((q.x-ASP*.5)*z+uCam.x*water_par,z)*water_scale;',
    ' vec4 w1=texture(uWave,wp+T*water_speed),w2=texture(uWave,wp*.31+vec2(.3,.7)-T*water_speed*.5);vec2 sl=((w1.xy-.5)+(w2.xy-.5)*.7)*2.*water_chop/(1.+z*.35);vec3 n=normalize(vec3(-sl.x,1.,-sl.y));',
    ' vec3 v=normalize(vec3((q.x-ASP*.5)*z,-water_cam*6.,z)),r=reflect(v,n);vec2 m=vec2(q.x+n.x*water_dist*(.04+d*2.),water_hor-d*water_squash+n.z*water_dist*d*1.5);m.y=min(m.y,water_hor-PX);',
    ' vec3 rf=texture(uPrev,vec2(m.x/ASP,1.-m.y)).rgb;float F=.04+.96*pow(1.-max(dot(-v,n),0.),5.);vec3 c=mix(water_deep,rf,clamp(F*4.,0.,1.)*water_refl);',
    ' vec3 s=normalize(vec3(water_sun.x*ASP-ASP*.5,(water_hor-water_sun.y),.45));c+=water_sunc*pow(max(dot(r,s),0.),water_shine)*water_glit;c+=max(w1.a,w2.a)*water_foam*(1.-exp(-d*30.))*.6;',
    ' c=mix(c,water_haze,water_hazea*exp(-d*14.));return vec4(c,1.)*smoothstep(0.,PX*2.,d);}'] };
  /* lava: a lake seen at a low angle, its skin moved by the wave spectrum: dark crust plates drift on light, cracks glow.
     side 1: a cut through the lava instead (a side view where it fills the bottom of the screen); deep darkens it downwards. */
  L.lava = { wave: 1, p: { y: 0.9, cam: 0.12, scale: 0.5, speed: 0.012, par: 0.3, crust: 0.55, heat: 1, edge: 0.012, alpha: 1, side: 0, deep: 0, hot: '#ffe680', mid: '#ff6a10', cold: '#3a0a06' }, g: [
    'vec4 lava(vec2 q,int b){float top=lava_y+(texture(uWave,vec2((q.x+uCam.x*lava_par)*.35,T*.02)).b-.5)*lava_edge*2.;float d=q.y-top;if(d<=0.)return vec4(0.);vec2 wp;',
    ' if(lava_side>.5)wp=vec2(q.x+uCam.x*lava_par,d*1.3-T*lava_speed*1.5)*lava_scale*2.5;else{float z=lava_cam/(d+.02);wp=vec2((q.x-ASP*.5)*z+uCam.x*lava_par,z)*lava_scale;}',
    ' vec4 w1=texture(uWave,wp+T*lava_speed),w2=texture(uWave,wp*.37+vec2(.5,.2)-T*lava_speed*.6);float pl=vn(wp*5.+vec2(T*lava_speed*9.,0.))*.6+vn(wp*13.-vec2(0.,T*lava_speed*6.))*.4;',
    ' float h=(w1.b-.5)*1.6+(w2.b-.5)+pl;float cr=smoothstep(lava_crust-.1,lava_crust+.08,h);float crack=smoothstep(.09,0.,abs(h-lava_crust+.02));float t=clamp((1.-cr)*.5+crack*.5+exp(-d*90.)*.45-d*lava_deep,0.,1.)*lava_heat;',
    ' vec3 c=mix(lava_cold,lava_mid,smoothstep(0.,.55,t));c=mix(c,lava_hot,smoothstep(.5,1.,t));c*=.8+.4*exp(-d*5.);return vec4(c,1.)*smoothstep(0.,PX*2.,d)*lava_alpha;}'] };
  /* puffs: single clouds at the places in env.puffs ([x, y, strength, radius]), seen from above or from the side: each is a ball of 3D noise,
     marched through in slices, lit from one side, with the shadow it drops. For clouds that are things in the game and must stay where the game puts them. */
  L.puffs = { vol: 1, p: { scale: 0.9, dens: 3.2, speed: 0.03, steps: 7, shadow: 0.35, lit: '#f0f4ff', alpha: 0.9, shade: '#7a88b8', light: [-0.5, -0.6] }, g: [
    'float pf_d(vec2 u,float z,float R,vec2 sd,int b){float e=1.-dot(u,u)-z*z;if(e<=0.)return 0.;vec3 p=vec3(u*puffs_scale+sd,z*puffs_scale+T*puffs_speed);float n=n3(p*.55)*.68+n3(p*1.8+.3)*.32;return clamp((n-(1.-e*.9)*.72)*3.,0.,1.)*smoothstep(0.,.1,e);}',
    'vec4 puffs(vec2 q,int b){vec3 sum=vec3(0.);float tr=1.,sh=0.;int n=max(3,int(puffs_steps*QUAL));for(int i=0;i<uBn;i++){vec4 B=uB[i];vec2 u=(q-B.xy)/B.w,us=u+puffs_light*.35,sd=vec2(float(i)*3.7,float(i)*1.3);',
    '  sh=max(sh,(1.-smoothstep(.45,1.,length(us)))*puffs_shadow*B.z);if(dot(u,u)>=1.)continue;for(int j=0;j<n;j++){float z=1.-2.*(float(j)+DITH)/float(n),d=pf_d(u,z,B.w,sd,b)*B.z;',
    '   if(d>.004){float s=exp(-pf_d(u+puffs_light*.25,z+.25,B.w,sd,b)*2.4-d*.3),a=1.-exp(-d*puffs_dens*2./float(n));sum+=tr*a*mix(puffs_shade,puffs_lit,s);tr*=1.-a;}}}',
    ' vec4 c=vec4(sum,1.-tr);return (c+(1.-c.a)*vec4(0.,0.,0.,sh))*puffs_alpha;}'] };
  /* snowfield: fractal ground seen from above (snow drifts, sand, grass), lit from one side, with glints. Bake it once; with a whole number for scale and a square picture it tiles without a seam. */
  L.snowfield = { p: { scale: 1, relief: 1, spark: 0.5, col: '#22346a', lit: '#8ea6dc', shade: '#111a40', light: [-0.5, -0.6] }, g: [
    'float sf_h(vec2 p){return vn(p*4.)*.55+vn(p*8.+5.)*.28+vn(p*16.+9.)*.12+vn(p*32.+3.)*.05;}',
    'vec4 snowfield(vec2 q,int b){vec2 p=vec2(q.x/ASP,q.y)*snowfield_scale;vec2 lv=normalize(snowfield_light)*.035;float d=.5+(sf_h(p+lv)-sf_h(p-lv))*3.*snowfield_relief+(sf_h(p*4.+lv*2.)-sf_h(p*4.-lv*2.))*.8*snowfield_relief;',
    ' vec3 c=mix(snowfield_shade,snowfield_col,smoothstep(0.,.5,d));c=mix(c,snowfield_lit,smoothstep(.5,1.,d));c+=snowfield_lit*step(1.-snowfield_spark*.012,rnd(floor(q/PX)).r)*.8;return vec4(c,1.);}'] };
  /* glow: light that hangs in the air in a band (the heat over lava, a town's glow on the horizon), breathing a little */
  L.glow = { add: 1, p: { y: 1, h: 0.3, str: 0.6, flick: 0.3, col: '#ff6a18', scale: 2 }, g: [
    'vec4 glow(vec2 q,int b){float d=abs(q.y-glow_y)/glow_h;float n=1.-glow_flick+glow_flick*2.*vn(vec2(q.x*glow_scale+T*.3,T*.6));return vec4(glow_col*glow_str*exp(-d*d*2.2)*n,0.);}'] };
  /* rays: shafts of light from the sun or moon. Beams fan out from the light and drift slowly (cloud, cscale: how many, thr: how wide the gaps);
     hole: nothing nearer the light than this (for a light hidden behind something);
     each pixel also walks towards the light and counts how much of the way is open: the things in env.occ ([x, y, half width, half height])
     and the dark parts of the scene's pic block it, so islands and clouds throw shadows through the beams. Screen space, no real 3D. */
  L.rays = { add: 1, p: { pos: [0.7, 0.2], steps: 14, len: 0.9, decay: 0.95, fall: 1.2, str: 0.5, cloud: 0.8, cscale: 5, thr: 0.5, pic: 0, col: '#fff0c8', drift: 0.03, floor: 0.15, hole: 0 }, g: [
    'vec4 rays(vec2 q,int b){vec2 Lp=rays_pos*vec2(ASP,1.),d=Lp-q;float dist=length(d),be=1.,acc=1.;',
    ' if(rays_cloud>0.){float a=atan(d.x,-d.y)*rays_cscale;be=mix(1.,smoothstep(rays_thr-.25,rays_thr+.25,vn(vec2(a+T*rays_drift,1.7))*.6+vn(vec2(a*2.3-T*rays_drift*1.6,9.2))*.4),rays_cloud);}',
    ' if(uOn>0||rays_pic>0.){int n=max(5,int(rays_steps*QUAL));vec2 st=d/float(n)*rays_len,p=q+st*DITH;float w=1.,tot=0.;acc=0.;for(int i=0;i<n;i++){float tr=1.;for(int o=0;o<uOn;o++){vec4 O=uO[o];vec2 e=(p-O.xy)/O.zw;tr*=smoothstep(.75,1.2,dot(e,e));}',
    '   if(rays_pic>0.){vec3 pc=texture(uPic,vec2(p.x/ASP,p.y)).rgb;tr*=mix(1.,smoothstep(.2,.7,dot(pc,vec3(.3,.5,.2))),rays_pic);}acc+=tr*w;tot+=w;w*=rays_decay;p+=st;}acc/=tot;}',
    ' acc=max(acc-rays_floor,0.)/(1.-rays_floor);return vec4(rays_col*rays_str*be*acc*exp(-dist*rays_fall)*smoothstep(rays_hole*.4,rays_hole+1e-4,dist),0.);}'] };
  /* flare: the anamorphic lens. Every bright thing in env.flares ([x, y, strength, size, colour]) gets a long level streak, a core and two ghosts. */
  L.flare = { add: 1, p: { len: 1.6, thin: 0.035, streak: 0.7, core: 0.6, ghost: 0.25, blue: 0.55 }, g: [
    'vec4 flare(vec2 q,int b){vec3 c=vec3(0.);vec2 ctr=vec2(ASP*.5,.5);for(int i=0;i<uFn;i++){vec4 F=uF[i];vec3 col=uFc[i].rgb;vec2 d=q-F.xy;float s=F.w,th=s*flare_thin;',
    '  float st=exp(-abs(d.x)/(s*flare_len))*exp(-d.y*d.y/(th*th))+.4*exp(-abs(d.x)/(s*flare_len*.3))*exp(-d.y*d.y/(th*th*9.));vec3 tint=mix(col,vec3(.4,.62,1.),flare_blue);',
    '  c+=F.z*(tint*st*flare_streak+col*exp(-dot(d,d)/(s*s*.03))*flare_core);vec2 g1=ctr-(F.xy-ctr)*.5,g2=ctr-(F.xy-ctr)*1.25;',
    '  c+=F.z*flare_ghost*(vec3(.5,1.,.7)*smoothstep(s*.2,s*.16,length(q-g1))*.3+vec3(.7,.6,1.)*smoothstep(.03,0.,abs(length(q-g2)-s*.34))*.22)*col;}return vec4(c,0.);}'] };

  /* parameters are packed into 12 x vec4 for each layer; the shader reads them by name through #define lines made here */
  Object.keys(L).forEach(function (type) {
    var t = L[type], idx = 0, def = []; t.slots = [];
    Object.keys(t.p).forEach(function (name) {
      var v = t.p[name], n = typeof v === 'number' ? 1 : typeof v === 'string' ? 3 : v.length;
      if ((idx % 4) + n > 4) idx += 4 - (idx % 4);
      t.slots.push([name, idx, n]); def.push('#define ' + type + '_' + name + ' uL[b+' + (idx >> 2) + '].' + 'xyzw'.substr(idx % 4, n)); idx += n;
    });
    if (idx > 48) throw new Error('GFX2D: too many parameters in ' + type);
    t.src = def.join('\n') + '\n' + t.g.join('\n') + '\n';
  });

  var VS = '#version 300 es\nin vec2 p;out vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  var HEAD = ['#version 300 es', 'precision highp float;precision highp sampler3D;', 'in vec2 uv;out vec4 o;',
    'uniform sampler2D uNoise,uWave,uPrev,uPic;uniform sampler3D uVol;uniform vec4 uT,uCam,uL[96],uE[8],uB[8],uO[12],uF[6],uFc[6];uniform int uEn,uBn,uOn,uFn;',
    '#define T uT.x', '#define ASP uT.y', '#define QUAL uT.z', '#define PX uT.w',
    'float DITH;',
    'float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}',
    'vec4 rnd(vec2 c){return texelFetch(uNoise,ivec2(mod(c,256.)),0);}',
    'float vn(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return textureLod(uNoise,(i+f+.5)/256.,0.).b;}',
    'float n3(vec3 p){return textureLod(uVol,p,0.).r;}', ''].join('\n');

  /* particle kinds: fall is the speed downwards (screen heights a second), wind and curl how much the wind and the swirls carry them,
     life in seconds (0: they live for ever and wrap round the screen), band [y, height] is where new ones appear, shape 0 soft dot, 1 streak, 2 leaf, 3 sparkle */
  var KINDS = {
    snow: { n: 500, fall: 0.11, wind: 0.6, curl: 0.06, cscale: 3, drag: 3, life: 0, size: 0.011, vary: 0.6, shape: 0, stretch: 0, col: '#ffffff', col2: '#dceaff', alpha: 0.9, par: 0.5, twinkle: 0 },
    rain: { n: 400, fall: 1.5, wind: 1, curl: 0, cscale: 3, drag: 8, life: 0, size: 0.03, vary: 0.4, shape: 1, stretch: 0.02, col: '#cfe0ff', col2: '#ffffff', alpha: 0.45, par: 0.5, twinkle: 0 },
    embers: { n: 260, fall: -0.16, wind: 0.5, curl: 0.12, cscale: 4, drag: 2.5, life: 4, size: 0.008, vary: 0.7, shape: 0, stretch: 0, col: '#ffb040', col2: '#ff5a14', alpha: 1, par: 0.3, twinkle: 0.5, band: [1, 0.08] },
    leaves: { n: 60, fall: 0.07, wind: 1.1, curl: 0.16, cscale: 2.5, drag: 2, life: 0, size: 0.016, vary: 0.5, shape: 2, stretch: 0, col: '#7ac04a', col2: '#e0a030', alpha: 0.95, par: 0.6, twinkle: 0 },
    dust: { n: 120, fall: -0.004, wind: 0.15, curl: 0.035, cscale: 2, drag: 1.5, life: 7, size: 0.009, vary: 0.8, shape: 0, stretch: 0, col: '#fff4cc', col2: '#ffffff', alpha: 0.55, par: 0.4, twinkle: 0.3 },
    sparks: { n: 150, fall: -0.02, wind: 0.2, curl: 0.05, cscale: 3, drag: 2, life: 3, size: 0.012, vary: 0.8, shape: 3, stretch: 0, col: '#ffffff', col2: '#bfe0ff', alpha: 0.9, par: 0.4, twinkle: 0.8 }
  };
  var P_UP = ['#version 300 es', 'precision highp float;precision highp sampler3D;', 'in vec4 aP;in vec4 aV;out vec4 vP;out vec4 vV;uniform sampler2D uNoise;uniform sampler3D uVol;uniform vec4 uT,uK0,uK1,uW;',
    'void main(){vec4 p=aP,v=aV;float dt=uT.y;vec3 c=vec3(p.xy*vec2(uT.z,1.)*uK0.w*.25+p.z,uT.x*.03+p.w*.1);float e=.03,n0=textureLod(uVol,c,0.).r;',
    ' vec2 cu=vec2(textureLod(uVol,c+vec3(0.,e,0.),0.).r-n0,n0-textureLod(uVol,c+vec3(e,0.,0.),0.).r)/e;vec2 tg=uW.xy*uK0.y*(.5+.5*p.z)+vec2(0.,uK0.x*(.6+.4*fract(p.w*7.13))*(.5+.5*p.z))+cu*uK0.z;',
    ' v.xy+=(tg-v.xy)*min(1.,uK0.w>0.?uK1.x*dt:1.);p.xy+=v.xy*dt*vec2(1./uT.z,1.);bool dead=false;if(uK1.y>0.){v.z+=dt/uK1.y*(.7+.6*fract(p.w*3.7));dead=v.z>1.;}',
    ' if(uK1.z<.5){p.xy=fract(p.xy);if(dead){vec4 r=texelFetch(uNoise,ivec2(mod(vec2(p.w*251.+uT.x*61.,p.w*113.+uT.x*37.),256.)),0);p.xy=r.xy;v.z=0.;}}',
    ' else if(dead||p.y<-.2||p.y>1.3){vec4 r=texelFetch(uNoise,ivec2(mod(vec2(p.w*251.+uT.x*61.,p.w*113.+uT.x*37.),256.)),0);p.x=r.x*1.2-.1;p.y=uW.z+(r.y-.5)*uW.w;v.xy=vec2(0.);v.z=0.;}else p.x=fract(p.x*.5+.25)*2.-.5;',
    ' vP=p;vV=v;}'].join('\n');
  var P_VS = ['#version 300 es', 'precision highp float;', 'in vec4 aP;in vec4 aV;out vec4 vC;out vec3 vD;uniform vec4 uT,uC,uK1,uK2,uA,uB;',
    'void main(){vec2 s=aP.xy;if(uK1.z<.5)s=fract(s-uC.xy*aP.z*uC.z);float fade=uK1.y>0.?sin(3.14159*clamp(aV.z,0.,1.)):1.,sd=fract(aP.w*13.3);',
    ' float sz=uK2.x*(1.+uK2.y*(sd-.5)*2.)*(.35+.9*aP.z*aP.z),sp=length(aV.xy),ln=sz*(1.+uK2.w*sp*60.);gl_Position=vec4(s.x*2.-1.,1.-s.y*2.,0.,1.);gl_PointSize=max(ln*uT.y,1.5);',
    ' float tw=1.-uB.w+uB.w*(.5+.5*sin(uT.x*(6.+8.*sd)+aP.w*50.));vC=vec4(mix(uA.rgb,uB.rgb,fract(aP.w*5.1)),uA.a*fade*tw*min(1.,ln*uT.y/1.5));vD=vec3(sp>1e-4?aV.xy/sp:vec2(0.,1.),sz/ln);if(uK2.z>1.5&&uK2.z<2.5)vD=vec3(cos(uT.x*(1.5+3.*sd)+aP.w*9.),sin(uT.x*(1.5+3.*sd)+aP.w*9.),abs(cos(uT.x*(2.+2.*sd)+aP.w*4.)));}'].join('\n');
  var P_FS = ['#version 300 es', 'precision highp float;', 'in vec4 vC;in vec3 vD;out vec4 o;uniform vec4 uK2;',
    'void main(){vec2 c=gl_PointCoord-.5;float a;if(uK2.z<.5){a=smoothstep(.5,0.,length(c));a*=a*1.6;}',
    ' else if(uK2.z<1.5){float al=dot(c,vD.xy),pe=dot(c,vec2(-vD.y,vD.x))/max(vD.z,.02);a=smoothstep(.5,.2,abs(al))*exp(-pe*pe*18.);}',
    ' else if(uK2.z<2.5){vec2 r=vec2(dot(c,vD.xy),dot(c,vec2(-vD.y,vD.x)));r.y/=max(.3,vD.z)*.5;a=smoothstep(.5,.38,length(r));}',
    ' else{a=max(exp(-abs(c.x)*26.)*smoothstep(.5,0.,abs(c.y)),exp(-abs(c.y)*26.)*smoothstep(.5,0.,abs(c.x)))+smoothstep(.25,0.,length(c))*.6;}',
    ' a=min(a,1.)*vC.a;o=vec4(vC.rgb*a,a);}'].join('\n');
  /* lit(): a sprite lit again. Its height is worked out from its own outline (a soft pillow) and from light and dark in the paint;
     the slope of that height is the normal. Then a sun, the light of the sky and the ground, a highlight and a rim, as on a PBR material. */
  var LIT_FS = ['#version 300 es', 'precision highp float;', 'in vec2 uv;out vec4 o;uniform sampler2D uPic,uHt;uniform vec4 uA,uB,uC,uD,uS,uG,uX;',
    'float hgt(vec2 p){if(uX.w>.5){vec4 c=texture(uPic,p);return texture(uHt,p).r*uA.y*uA.x+(c.a>0.?dot(c.rgb/c.a,vec3(.3,.5,.2)):0.)*uA.z;}float s=0.,w=0.;for(int i=0;i<12;i++){float a=float(i)*2.39996,r=sqrt((float(i)+.5)/12.)*uA.x;vec4 t=texture(uPic,p+vec2(cos(a),sin(a))*r*uX.xy);s+=t.a;w+=1.;}s/=w;vec4 c=texture(uPic,p);float l=c.a>0.?dot(c.rgb/c.a,vec3(.3,.5,.2)):0.;return smoothstep(0.,1.,s)*uA.y+l*uA.z;}',
    'void main(){vec2 p=vec2(uv.x,1.-uv.y);vec4 t=texture(uPic,p);if(t.a<.004){o=vec4(0.);return;}vec3 al=t.rgb/t.a;vec2 e=uX.xy*uA.w;float hx=hgt(p+vec2(e.x,0.))-hgt(p-vec2(e.x,0.)),hy=hgt(p+vec2(0.,e.y))-hgt(p-vec2(0.,e.y));',
    ' vec3 n=normalize(vec3(-hx,-hy,uX.z)),l=normalize(uB.xyz),v=vec3(0.,0.,1.),h=normalize(l+v);float dif=max(dot(n,l),0.),rough=uC.x,metal=uC.y,sh=2./(rough*rough+.02),sp=pow(max(dot(n,h),0.),sh)*(sh+2.)/8.*.12;',
    ' vec3 f0=mix(vec3(.04),al,metal),env=mix(uG.rgb,uS.rgb,n.y*-.5+.5),fr=f0+(1.-f0)*pow(1.-max(n.z,0.),5.);vec3 c=al*(1.-metal)*(uD.rgb*dif*uB.w+env*uC.z)+uD.rgb*sp*f0*uB.w*4.+env*fr*uC.w*(1.-rough*.6);',
    ' float em=smoothstep(uD.a,1.,max(al.r,max(al.g,al.b)));c=mix(c,al,em*uG.a);o=vec4(c*t.a,t.a);}'].join('\n');

  function create(opts) {
    opts = opts || {};
    var fx = { ok: false, level: 0, cap: 2, reason: '', W: 0, H: 0, rows: [] }, cv = document.createElement('canvas'), gl = null, pic = document.createElement('canvas'), pctx = pic.getContext('2d');
    var progs = {}, nProg = 0, texNoise, texVol = null, texWave = null, texPic = null, picSrc = null, spec = null, fbo = null, fboTex = null, quad, parts = {}, litProg = null, pUp = null, pDraw = null;
    var forced = opts.quality && opts.quality !== 'auto' ? opts.quality : null, q; try { q = /[?&]gfx2d=(\w+)/.exec(location.search); if (q) forced = q[1]; } catch (e) {}
    var rm = opts.reducedMotion != null ? !!opts.reducedMotion : !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var fresh = 3, stage = '', cw = 0, chh = 0, lastR = -1e9, lastT = 0, dirty = true, key = '', M = { iv: [], pos: 0, ri: 0, acc: 0, n: 0, good: 0, fails: [0, 0, 0], last: 0, ms: 0, downs: 0, ups: 0, slow: 0, w0: 0, wn: 0 };
    var uL = new Float32Array(384), uE = new Float32Array(32), uB = new Float32Array(32), uO = new Float32Array(48), uF = new Float32Array(24), uFc = new Float32Array(24);
    fx.canvas = cv; fx.rm = rm;
    function fail(why) { if (fx.ok || !fx.reason) fx.reason = why; fx.ok = false; fx.level = 0; }
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { var m = gl.getShaderInfoLog(s); gl.deleteShader(s); throw new Error(m + '\n' + src.split('\n').slice(0, 3).join('|')); } return s; }
    function program(vs, fs, tf) { var p = gl.createProgram(), a = sh(gl.VERTEX_SHADER, vs), b = sh(gl.FRAGMENT_SHADER, fs); gl.attachShader(p, a); gl.attachShader(p, b); gl.bindAttribLocation(p, 0, tf === undefined ? 'p' : 'aP'); gl.bindAttribLocation(p, 1, 'aV'); if (tf) gl.transformFeedbackVaryings(p, tf, gl.INTERLEAVED_ATTRIBS); gl.linkProgram(p); gl.deleteShader(a); gl.deleteShader(b);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { var m = gl.getProgramInfoLog(p); gl.deleteProgram(p); throw new Error(m); } var u = {}; return { p: p, u: function (n) { return n in u ? u[n] : (u[n] = gl.getUniformLocation(p, n)); } }; }
    function tex2D(w, h, data, wrap, mip) { var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D); return t; }
    function init() {
      gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
      if (!gl) return fail('no WebGL2');
      /* a graphics chip imitated by the processor (test machines, a few old devices) can only lose here: stay off, the game draws what it always drew */
      if (!forced) { var di = gl.getExtension('WEBGL_debug_renderer_info'), rn = di ? String(gl.getParameter(di.UNMASKED_RENDERER_WEBGL)) : ''; if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(rn)) { fail('software renderer'); var lc = gl.getExtension('WEBGL_lose_context'); if (lc) lc.loseContext(); gl = null; return; } }
      try {
        quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); texNoise = tex2D(256, 256, noise2D(), gl.REPEAT, false);
        progs = {}; nProg = 0; texVol = texWave = texPic = fbo = fboTex = litProg = pUp = pDraw = null; picSrc = null; parts = {}; key = ''; dirty = true;
        fx.ok = true; fx.reason = '';
      } catch (e) { fail('setup: ' + e.message); }
    }
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); fail('context lost'); });
    cv.addEventListener('webglcontextrestored', function () { init(); if (fx.ok) setLevel(Math.min(fx.cap, 1)); });
    function volTex() { if (texVol) return; var n = 32; texVol = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, texVol); gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, n, n, n, 0, gl.RED, gl.UNSIGNED_BYTE, noise3D(n)); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.REPEAT); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.REPEAT); }
    function waveTex(t, o) { if (!spec) { spec = new WaveSpectrum(o); texWave = tex2D(64, 64, null, gl.REPEAT, true); } if (spec.update(t)) { gl.bindTexture(gl.TEXTURE_2D, texWave); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 64, 64, gl.RGBA, gl.UNSIGNED_BYTE, spec.data); gl.generateMipmap(gl.TEXTURE_2D); } }
    function setPic(src, k) { k = k || src; if (k === picSrc) return; picSrc = k; if (!texPic) texPic = tex2D(1, 1, new Uint8Array(4), gl.CLAMP_TO_EDGE, false); if (!src) return; var w = 256, h = Math.max(1, Math.round(256 * (src.height || src.naturalHeight || 1) / (src.width || src.naturalWidth || 1))), c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(src, 0, 0, w, h); gl.bindTexture(gl.TEXTURE_2D, texPic); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); c.width = c.height = 0; }

    /* one shader for a run of layers. mode: 0 see-through ('over'), 1 solid ('bg'), 2 light ('add'); prev: start from the picture so far */
    function layersProg(list, mode, prev) {
      var k = mode + (prev ? 'p' : '') + ':' + list.map(function (l) { return l.type; }).join(','), pr = progs[k]; if (pr) { pr.used = ++nProg; return pr; }
      var used = {}, src = HEAD, body = 'void main(){DITH=ign(gl_FragCoord.xy);vec2 q=vec2(uv.x*ASP,1.-uv.y);vec4 c=' + (prev ? 'texture(uPrev,uv)' : 'vec4(0.)') + ',l;int b;\n';
      list.forEach(function (l, i) { var t = L[l.type]; if (!t) throw new Error('GFX2D: no layer ' + l.type); if (!used[l.type]) { used[l.type] = 1; src += t.src; } body += 'b=' + i * 12 + ';l=' + l.type + '(q,b);' + (mode === 2 || t.add ? 'c.rgb+=l.rgb;' : 'c=l+c*(1.-l.a);') + '\n'; });
      body += (mode === 0 ? '' : 'c.a=1.;') + 'c.rgb+=(DITH-.5)/255.*c.a;o=c;}';
      var keys = Object.keys(progs); if (keys.length > 10) { keys.sort(function (a, b) { return progs[a].used - progs[b].used; }); gl.deleteProgram(progs[keys[0]].p); delete progs[keys[0]]; }
      pr = progs[k] = program(VS, src + body); pr.used = ++nProg; fresh = 3; return pr;
    }
    function pack(list) { for (var i = 0; i < list.length; i++) { var l = list[i], t = L[l.type], s = t.slots; for (var j = 0; j < s.length; j++) { var v = l[s[j][0]]; if (v == null) v = t.p[s[j][0]]; var o = i * 48 + s[j][1]; if (s[j][2] === 1) uL[o] = +v; else { if (typeof v === 'string') v = l['_' + s[j][0]] && l['_' + s[j][0]][0] === v ? l['_' + s[j][0]][1] : (l['_' + s[j][0]] = [v, rgb(v)])[1]; for (var m = 0; m < s[j][2]; m++) uL[o + m] = v[m]; } } } }
    function common(pr, t, w, h, env, qual) {
      gl.useProgram(pr.p); var asp = w / h, cam = env.cam || [0, 0], wd = env.wind || [0, 0];
      gl.uniform4f(pr.u('uT'), t, asp, qual, 1 / h); gl.uniform4f(pr.u('uCam'), cam[0], cam[1], wd[0], wd[1]);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texNoise); gl.uniform1i(pr.u('uNoise'), 0);
      if (texWave) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texWave); gl.uniform1i(pr.u('uWave'), 1); }
      if (texVol) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_3D, texVol); gl.uniform1i(pr.u('uVol'), 2); }
      if (texPic) { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, texPic); gl.uniform1i(pr.u('uPic'), 3); }
      var i, a, n;
      a = env.emit || []; n = Math.min(8, a.length); for (i = 0; i < n; i++) { uE[i * 4] = a[i][0] * asp; uE[i * 4 + 1] = a[i][1]; uE[i * 4 + 2] = a[i][2] == null ? 1 : a[i][2]; uE[i * 4 + 3] = a[i][3] || 0.1; } gl.uniform1i(pr.u('uEn'), n); if (n) gl.uniform4fv(pr.u('uE'), uE);
      a = env.puffs || []; n = Math.min(8, a.length); for (i = 0; i < n; i++) { uB[i * 4] = a[i][0] * asp; uB[i * 4 + 1] = a[i][1]; uB[i * 4 + 2] = a[i][2] == null ? 1 : a[i][2]; uB[i * 4 + 3] = a[i][3] || 0.1; } gl.uniform1i(pr.u('uBn'), n); if (n) gl.uniform4fv(pr.u('uB'), uB);
      a = env.occ || []; n = Math.min(12, a.length); for (i = 0; i < n; i++) { uO[i * 4] = a[i][0] * asp; uO[i * 4 + 1] = a[i][1]; uO[i * 4 + 2] = a[i][2]; uO[i * 4 + 3] = a[i][3]; } gl.uniform1i(pr.u('uOn'), n); if (n) gl.uniform4fv(pr.u('uO'), uO);
      a = env.flares || []; n = Math.min(6, a.length); for (i = 0; i < n; i++) { uF[i * 4] = a[i][0] * asp; uF[i * 4 + 1] = a[i][1]; uF[i * 4 + 2] = a[i][2]; uF[i * 4 + 3] = a[i][3] || 0.2; var c = rgb(a[i][4] || '#ffffff'); uFc[i * 4] = c[0]; uFc[i * 4 + 1] = c[1]; uFc[i * 4 + 2] = c[2]; } gl.uniform1i(pr.u('uFn'), n); if (n) { gl.uniform4fv(pr.u('uF'), uF); gl.uniform4fv(pr.u('uFc'), uFc); }
    }
    function quadDraw() { gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.disableVertexAttribArray(1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    function needs(list, t, env) { for (var i = 0; i < list.length; i++) { var ty = L[list[i].type]; if (!ty) throw new Error('GFX2D: no layer ' + list[i].type); if (ty.vol) volTex(); if (ty.wave) waveTex(t, env.waves); } }
    /* draws a list of layers into the rectangle x, y, w, h of the canvas (or of the frame buffer that is bound) */
    /* band: [y0, y1] (0..1 from the top) draws only that part of the picture (scene.clip), for a backdrop that shows only in part of the screen */
    function drawLayers(list, mode, t, x, y, w, h, env, qual, band) {
      if (list.length > 8) list = list.slice(0, 8); needs(list, t, env);
      var cut = -1, i; for (i = 0; i < list.length; i++) if (L[list[i].type].prev) { cut = i; break; }
      gl.disable(gl.BLEND); var sc = band ? [Math.max(0, Math.floor((1 - band[1]) * h)), Math.min(h, Math.ceil((band[1] - band[0]) * h) + 1)] : null;
      if (cut > 0) { /* water: first what lies above it, into a picture of its own; then that picture with the water mirroring it */
        if (!fbo || fbo.w !== w || fbo.h !== h) { if (fboTex) gl.deleteTexture(fboTex); if (fbo) gl.deleteFramebuffer(fbo.f); fboTex = tex2D(w, h, null, gl.CLAMP_TO_EDGE, false); fbo = { f: gl.createFramebuffer(), w: w, h: h }; gl.bindFramebuffer(gl.FRAMEBUFFER, fbo.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fboTex, 0); }
        var A = list.slice(0, cut), B = list.slice(cut), pa = layersProg(A, mode, false);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo.f); gl.viewport(0, 0, w, h); common(pa, t, w, h, env, qual); pack(A); gl.uniform4fv(pa.u('uL'), uL.subarray(0, A.length * 48)); if (sc) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, sc[0], w, sc[1]); } quadDraw(); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        var pb = layersProg(B, mode, true); gl.viewport(x, y, w, h); common(pb, t, w, h, env, qual); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, fboTex); gl.uniform1i(pb.u('uPrev'), 4); pack(B); gl.uniform4fv(pb.u('uL'), uL.subarray(0, B.length * 48)); if (sc) { gl.enable(gl.SCISSOR_TEST); gl.scissor(x, y + sc[0], w, sc[1]); } quadDraw();
      } else { var pr = layersProg(list, mode, false); gl.viewport(x, y, w, h); common(pr, t, w, h, env, qual); pack(list); gl.uniform4fv(pr.u('uL'), uL.subarray(0, list.length * 48)); if (sc) { gl.enable(gl.SCISSOR_TEST); gl.scissor(x, y + sc[0], w, sc[1]); } quadDraw(); }
      if (sc) gl.disable(gl.SCISSOR_TEST);
    }
    /* particles: their places and speeds live in two buffers on the graphics chip; each step one is worked out from the other (transform feedback) */
    function partSys(id, K) {
      var s = parts[id]; if (s && s.n === K.n) return s; if (s) freePart(s);
      var d = new Float32Array(K.n * 8), r = rng(991 + K.n), i; for (i = 0; i < K.n; i++) { d[i * 8] = r() * 1.2 - 0.1; d[i * 8 + 1] = r(); d[i * 8 + 2] = 0.25 + 0.75 * r(); d[i * 8 + 3] = r(); d[i * 8 + 6] = r(); }
      fresh = 3; s = parts[id] = { n: K.n, buf: [gl.createBuffer(), gl.createBuffer()], vao: [gl.createVertexArray(), gl.createVertexArray()], cur: 0 };
      for (i = 0; i < 2; i++) { gl.bindVertexArray(s.vao[i]); gl.bindBuffer(gl.ARRAY_BUFFER, s.buf[i]); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_COPY); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16); }
      gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); return s;
    }
    function freePart(s) { gl.deleteBuffer(s.buf[0]); gl.deleteBuffer(s.buf[1]); gl.deleteVertexArray(s.vao[0]); gl.deleteVertexArray(s.vao[1]); }
    function drawParts(P, id, t, dt, x, y, w, h, env, mode, qual) {
      var K = {}, base = KINDS[P.kind] || KINDS.snow, k; for (k in base) K[k] = P[k] != null ? P[k] : base[k]; K.n = Math.max(1, Math.min(4000, K.n | 0)); volTex();
      if (!pUp) { pUp = program(P_UP, '#version 300 es\nprecision lowp float;out vec4 o;void main(){o=vec4(0.);}', ['vP', 'vV']); pDraw = program(P_VS, P_FS, null); }
      var s = partSys(id, K), wd = env.wind || [0, 0], cam = env.cam || [0, 0], band = K.band || P.band, c1 = rgb(K.col), c2 = rgb(K.col2);
      if (dt > 0) { gl.useProgram(pUp.p); gl.uniform4f(pUp.u('uT'), t, Math.min(dt, 0.1), w / h, 0); gl.uniform4f(pUp.u('uK0'), K.fall, K.wind, K.curl, K.cscale); gl.uniform4f(pUp.u('uK1'), K.drag, K.life, band ? 1 : 0, 0); gl.uniform4f(pUp.u('uW'), wd[0], wd[1], band ? band[0] : 0, band ? band[1] : 0);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texNoise); gl.uniform1i(pUp.u('uNoise'), 0); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_3D, texVol); gl.uniform1i(pUp.u('uVol'), 2);
        gl.bindVertexArray(s.vao[s.cur]); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, s.buf[1 - s.cur]); gl.enable(gl.RASTERIZER_DISCARD); gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, s.n); gl.endTransformFeedback(); gl.disable(gl.RASTERIZER_DISCARD); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null); s.cur = 1 - s.cur; }
      gl.useProgram(pDraw.p); gl.viewport(x, y, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(x, y, w, h); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, mode === 2 ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform4f(pDraw.u('uT'), t, h, w / h, 0); gl.uniform4f(pDraw.u('uC'), cam[0] / (w / h), cam[1], K.par, 0); gl.uniform4f(pDraw.u('uK1'), 0, K.life, band ? 1 : 0, 0); gl.uniform4f(pDraw.u('uK2'), K.size, K.vary, K.shape, K.stretch);
      gl.uniform4f(pDraw.u('uA'), c1[0], c1[1], c1[2], K.alpha); gl.uniform4f(pDraw.u('uB'), c2[0], c2[1], c2[2], K.twinkle);
      gl.bindVertexArray(s.vao[s.cur]); gl.drawArrays(gl.POINTS, 0, Math.max(1, Math.round(s.n * (qual < 1 ? 0.6 : 1) * (P.amount == null ? 1 : P.amount)))); gl.bindVertexArray(null); gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST);
    }

    /* ---------- quality: 2 full (1/3 size, 30 updates a second), 1 medium (1/4 size, 15 a second, fewer steps), 0 low (nothing drawn here) ---------- */
    var SCALE = [0, opts.scaleMedium || 0.25, opts.scale || 1 / 3], HZ = [0, opts.hzMedium || 15, opts.hz || 30];
    function size() { var sc = SCALE[fx.level] || SCALE[1], w = Math.max(16, Math.round(cw * sc)), h = Math.max(16, Math.round(chh * sc)), mx = opts.maxPixels || 220000, k = Math.sqrt(mx / (w * h)); if (k < 1) { w = Math.round(w * k); h = Math.round(h * k); } fx.W = w; fx.H = h; dirty = true; }
    function setLevel(l) { l = Math.max(0, Math.min(fx.cap, l)); if (!fx.ok) l = 0; if (l === fx.level) return; fx.level = l; size(); if (opts.store) try { localStorage.setItem(opts.store, String(l)); } catch (e) {} if (opts.onLevel) opts.onLevel(l); }
    /* the size of the game's canvas in its own pixels */
    fx.resize = function (w, h) { if (w === cw && h === chh) return; cw = w; chh = h; size(); };
    /* the game's own quality setting can hold the kit down: 2, 1 or 0 */
    fx.setCap = function (c) { fx.cap = c; if (fx.level > c) setLevel(c); else if (forced && fx.ok) setLevel(Math.min(c, forced === 'low' ? 0 : forced === 'medium' ? 1 : 2)); };
    /* call once a frame while the game is playing: watches the time between frames and moves the level down before the game stutters, and back up when there is room.
       The screen's own rhythm is the fastest tenth of recent frames; much slower than that for 60 frames steps down, as fast as it four times in a row steps up,
       never back into a level that failed twice. The kit's own drawing time counts too. A second with far too few frames steps down at once. */
    fx.measure = function (now) {
      var ms = now - M.last; M.last = now; if (!fx.ok || forced || !(ms > 0) || document.hidden) return;
      /* frames counted over each second of real time: far fewer than the screen can show (under 45 % twice running, or under 20 % once) steps down at once,
         without waiting for the long check. Under 12 a second is hopeless (a device without a real graphics chip): switch off and remember it. */
      if (ms > 5000 || !M.w0) { M.w0 = now; M.wn = 0; if (ms > 5000) return; }
      M.wn++;
      if (now - M.w0 >= 1000) { var fps = M.wn * 1000 / (now - M.w0), need = 1000 / (M.ri || 16.7); M.w0 = now; M.wn = 0;
        if (fx.level > 0 && fps < need * 0.45) { if (++M.slow >= 2 || fps < need * 0.2) { var bad = fps < 12; M.slow = 0; M.acc = 0; M.n = 0; M.good = 0; M.downs++; M.fails[fx.level]++; if (bad) M.fails[1] = M.fails[2] = 2; setLevel(bad ? 0 : fx.level - 1); if (bad && opts.store) try { localStorage.setItem(opts.store, 'off'); } catch (e) {} return; } }
        else M.slow = 0; }
      if (ms > 250) return;
      if (M.iv.length < 90) M.iv.push(ms); else M.iv[M.pos] = ms; M.pos = (M.pos + 1) % 90; M.acc += ms; if (++M.n < 60) return;
      var a = M.iv.slice().sort(function (x, y) { return x - y; }), p = Math.max(6.9, Math.min(40, a[Math.floor(a.length * 0.1)] || 16.7)), iv = M.acc / M.n; M.ri = M.ri > 0 ? Math.min(p, M.ri * 1.05) : p; M.acc = 0; M.n = 0;
      if (fx.level > 0 && (iv > M.ri * 1.4 || M.ms > 9)) { M.good = 0; M.fails[fx.level]++; M.downs++; setLevel(fx.level - 1); }
      else if (iv < M.ri * 1.12 && (fx.level === 0 || M.ms < 5)) { if (++M.good >= 4 && fx.level < fx.cap && M.fails[fx.level + 1] < 2) { M.good = 0; M.ups++; setLevel(fx.level + 1); } }
      else M.good = 0;
    };
    fx.stats = function () { return { ok: fx.ok, level: fx.level, cap: fx.cap, w: fx.W, h: fx.H, ms: +M.ms.toFixed(2), display: +M.ri.toFixed(1), downs: M.downs, ups: M.ups, reason: fx.reason, programs: Object.keys(progs).length }; };

    /* ---------- live layers ----------
       scene: { clip: { bg: [y0, y1] } (optional: draw only that band of a picture, 0..1 from the top; paint the same band with draw), bg: [layers] (solid), back and over: [layers] (see-through, for behind and in front of the game's own things), add: [layers] (light), particles: [{ target: 'over', kind: 'snow', ... }], pic: a picture of the backdrop for rays (picKey: change it when the picture changes) }
       env: { t: seconds, cam: [x, y], wind: [x, y], emit: [[x, y, strength, size]] (steam), puffs: [[x, y, strength, radius]], occ: [[x, y, rx, ry]], flares: [[x, y, strength, size, colour]] }
       Returns true when the pictures were drawn again (false: not due yet, or the kit is off; the last pictures stay). */
    fx.update = function (now, scene, env) {
      if (!fx.ok || fx.level < 1 || !cw) return false;
      var hz = HZ[fx.level], rows = [], k, i; for (k of ['bg', 'back', 'over', 'add']) if (scene[k] && scene[k].length || (scene.particles || []).some(function (p) { return (p.target || 'over') === k; })) rows.push(k);
      var sk = rows.join() + fx.W + 'x' + fx.H; if (sk !== key) { key = sk; fx.rows = rows; cv.width = fx.W; cv.height = Math.max(1, rows.length * (fx.H + 2) - 2); dirty = true; fresh = 3; }
      if (!dirty && now - lastR < 1000 / hz - 2) return false;
      var t0 = performance.now(), t = env.t == null ? now / 1000 : env.t, dt = lastT ? Math.max(0, Math.min(0.1, t - lastT)) : 0, qual = fx.level > 1 ? 1 : 0.6; lastT = t; lastR = now; dirty = false;
      try {
        if (scene.pic !== undefined) setPic(scene.pic, scene.picKey);
        gl.clearColor(0, 0, 0, 0); gl.disable(gl.SCISSOR_TEST); gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT); for (k in parts) parts[k].seen = 0;
        for (i = 0; i < rows.length; i++) { var y = i * (fx.H + 2), list = scene[rows[i]] || [], mode = rows[i] === 'bg' ? 1 : rows[i] === 'add' ? 2 : 0;
          stage = rows[i]; if (list.length) drawLayers(list, mode, t, 0, y, fx.W, fx.H, env, qual, scene.clip && scene.clip[rows[i]]); else if (mode === 2) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, y, fx.W, fx.H); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.clearColor(0, 0, 0, 0); gl.disable(gl.SCISSOR_TEST); }
          (scene.particles || []).forEach(function (P, j) { if ((P.target || 'over') === rows[i] && !rm) { stage = rows[i] + ' particles ' + j; drawParts(P, 'p' + j, t, dt, 0, y, fx.W, fx.H, env, mode, qual); parts['p' + j].seen = 1; } }); }
        for (k in parts) if (!parts[k].seen && !rm) { freePart(parts[k]); delete parts[k]; }
        if (fresh || forced) { var e = gl.getError(); if (e && e !== gl.CONTEXT_LOST_WEBGL) throw new Error('GL error ' + e + ' after ' + stage); }
      } catch (err) { fail('draw: ' + err.message); if (opts.debug || forced) console.warn('GFX2D ' + fx.reason); return false; }
      /* one copy of the finished pictures for the game to paint from, so painting three of them every frame never goes back to the graphics chip's own canvas */
      if (pic.width !== cv.width || pic.height !== cv.height) { pic.width = cv.width; pic.height = cv.height; } pctx.globalCompositeOperation = 'copy'; pctx.drawImage(cv, 0, 0);
      if (!fresh) { var ms = performance.now() - t0; M.ms = M.ms ? M.ms * 0.9 + ms * 0.1 : ms; } else fresh--; return true;
    };
    /* paints one of the live pictures ('bg', 'back', 'over' or 'add') onto the game's canvas, stretched over x, y, w, h.
       y0 and y1 (0..1) paint only that band of it, for a layer that fills only part of the screen (mist along the bottom). */
    fx.draw = function (ctx, target, x, y, w, h, y0, y1) {
      var r = fx.rows.indexOf(target); if (!fx.ok || fx.level < 1 || r < 0 || dirty) return false;
      var sy = (fx.rows.length - 1 - r) * (fx.H + 2), op = ctx.globalCompositeOperation, a = Math.floor((y0 || 0) * fx.H), b = Math.ceil((y1 == null ? 1 : y1) * fx.H); if (target === 'add') ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(pic, 0, sy + a, fx.W, b - a, x, y + h * a / fx.H, w, h * (b - a) / fx.H); ctx.globalCompositeOperation = op; return true;
    };
    /* ---------- baked pictures: layers drawn once at any size and handed over as an ordinary canvas (null when the kit is off) ---------- */
    fx.bake = function (layers, w, h, env, o) {
      if (!fx.ok) return null; o = o || {}; env = env || {};
      try { var W = cv.width, H = cv.height; cv.width = w; cv.height = h; gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (env.pic !== undefined) setPic(env.pic);
        drawLayers(layers, o.solid ? 1 : 0, env.t || 0, 0, 0, w, h, env, o.quality || 1.5);
        var e = gl.getError(); if (e) throw new Error('GL error ' + e);
        var out = o.into || document.createElement('canvas'); out.width = w; out.height = h; out.getContext('2d').drawImage(cv, 0, 0); cv.width = W; cv.height = H; dirty = true; key = ''; return out;
      } catch (err) { fail('bake: ' + err.message); if (opts.debug || forced) console.warn('GFX2D ' + fx.reason); return null; }
    };
    /* ---------- a sprite lit again (PBR-like). src: a canvas or image with a clear background. Returns a new canvas, or null.
       o: light [x, y, z] (x right, y down, z towards the eye), power, sun colour, sky and ground colours, rough 0..1, metal 0..1,
       ambient, rim (how much the sky mirrors on grazing edges), pillow (how round the outline makes it, in pixels: radius), bump (relief from light and dark paint),
       flat (bigger: flatter), keep (paint brighter than this stays as painted: lamps, eyes, fire),
       height: a grey picture of the same size (white is high) when the game knows the real shape, as for a roof; pillow is then how many pixels high white stands ---------- */
    fx.lit = function (src, o) {
      if (!fx.ok) return null; o = o || {};
      try { if (!litProg) litProg = program(VS, LIT_FS); var w = src.width, h = src.height, W = cv.width, H = cv.height, t = gl.createTexture(); cv.width = w; cv.height = h;
        gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        var p = litProg, l = o.light || [-0.5, -0.6, 0.6], sun = rgb(o.sun || '#fff4e0'), sky = rgb(o.sky || '#9ab4ff'), gnd = rgb(o.ground || '#40304a'), rad = o.pillow == null ? Math.max(3, Math.min(w, h) * 0.12) : o.pillow;
        gl.useProgram(p.p); gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u('uPic'), 3);
        gl.uniform4f(p.u('uA'), rad, o.round == null ? 1 : o.round, o.bump == null ? 0.25 : o.bump, Math.max(1, rad * 0.35)); gl.uniform4f(p.u('uB'), l[0], l[1], l[2], o.power == null ? 1 : o.power);
        gl.uniform4f(p.u('uC'), o.rough == null ? 0.6 : o.rough, o.metal || 0, o.ambient == null ? 0.7 : o.ambient, o.rim == null ? 0.5 : o.rim); gl.uniform4f(p.u('uD'), sun[0], sun[1], sun[2], o.keep == null ? 0.92 : o.keep);
        gl.uniform4f(p.u('uS'), sky[0], sky[1], sky[2], 0); gl.uniform4f(p.u('uG'), gnd[0], gnd[1], gnd[2], o.keep == null ? 0 : 1); gl.uniform4f(p.u('uX'), 1 / w, 1 / h, o.flat == null ? 0.35 : o.flat, o.height ? 1 : 0); var t2 = null;
        if (o.height) { t2 = gl.createTexture(); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, t2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, o.height); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.uniform1i(p.u('uHt'), 4); } else gl.uniform1i(p.u('uHt'), 3);
        quadDraw(); if (t2) gl.deleteTexture(t2); var out = document.createElement('canvas'); out.width = w; out.height = h; out.getContext('2d').drawImage(cv, 0, 0); gl.deleteTexture(t); cv.width = W; cv.height = H; dirty = true; key = ''; return out;
      } catch (err) { fail('lit: ' + err.message); if (opts.debug || forced) console.warn('GFX2D ' + fx.reason); return null; }
    };
    /* gives back the memory of a baked or lit picture */
    fx.free = function (c) { if (c && c.getContext) c.width = c.height = 0; };
    fx.dispose = function () { if (!gl) return; var k; for (k in progs) gl.deleteProgram(progs[k].p); for (k in parts) freePart(parts[k]); [texNoise, texVol, texWave, texPic, fboTex].forEach(function (t) { if (t) gl.deleteTexture(t); }); if (fbo) gl.deleteFramebuffer(fbo.f); [litProg, pUp, pDraw].forEach(function (p) { if (p) gl.deleteProgram(p.p); }); gl.deleteBuffer(quad); progs = {}; parts = {}; spec = null; fx.ok = false; fx.level = 0; cv.width = cv.height = 1; pic.width = pic.height = 1; var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); gl = null; };

    init();
    if (fx.ok) { var st = null; if (opts.store) try { st = localStorage.getItem(opts.store); } catch (e) {} if (st === 'off' && !forced) M.fails[1] = M.fails[2] = 2; fx.level = -1; setLevel(forced ? (forced === 'low' ? 0 : forced === 'medium' ? 1 : 2) : st === 'off' || st === '0' ? 0 : st === '2' ? 2 : 1); if (st === 'off' && opts.store) try { localStorage.setItem(opts.store, 'off'); } catch (e) {} }
    return fx;
  }

  /* ---------- a tree grown by rules, drawn into a small canvas (no WebGL needed) ----------
     kind 'conifer': tiers, each a smaller copy of the one below; 'broad': every branch splits in two, shorter and thinner, and ends in leaves.
     o: size (pixels), seed, trunk, leaf, leaf2 colours, snow (0..1), depth (how many times a branch splits). Returns a canvas with the trunk's foot at the bottom centre. */
  function tree(o) {
    o = o || {}; var S = o.size || 96, r = rng((o.seed || 1) * 7919 + 13), c = document.createElement('canvas'), g; c.width = S; c.height = S; g = c.getContext('2d'); g.lineCap = 'round';
    var trunk = o.trunk || '#5a3a22', leaf = o.leaf || '#2f7a3a', leaf2 = o.leaf2 || '#5aa84a', snow = o.snow || 0;
    if (o.kind === 'broad') {
      var leaves = [], grow = function (x, y, a, len, w, d) { var x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; g.strokeStyle = trunk; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
        if (d <= 0 || len < S * 0.03) { leaves.push([x2, y2]); return; } var n = r() < 0.25 ? 3 : 2; for (var i = 0; i < n; i++) grow(x2, y2, a + (i - (n - 1) / 2) * (0.5 + r() * 0.35) + (r() - 0.5) * 0.25, len * (0.66 + r() * 0.14), w * 0.68, d - 1); if (d < 3) leaves.push([x2, y2]); };
      grow(S / 2, S * 0.98, -Math.PI / 2 + (r() - 0.5) * 0.12, S * 0.25, S * 0.06, o.depth || 6);
      leaves.sort(function (a, b) { return b[1] - a[1]; }); leaves.forEach(function (l) { var q = S * (0.035 + r() * 0.03); g.fillStyle = r() < 0.5 ? leaf : leaf2; g.globalAlpha = 0.9; g.beginPath(); g.arc(l[0] + (r() - 0.5) * q, l[1] + (r() - 0.5) * q, q, 0, TAU); g.fill(); if (snow && r() < snow) { g.fillStyle = '#f4f8ff'; g.beginPath(); g.arc(l[0], l[1] - q * 0.5, q * 0.6, 0, TAU); g.fill(); } }); g.globalAlpha = 1;
    } else {
      g.fillStyle = trunk; g.fillRect(S * 0.47, S * 0.8, S * 0.06, S * 0.19);
      var y = S * 0.88, h = S * 0.3, w = S * 0.4; for (var i = 0; i < 7 && h > S * 0.03; i++) { var jx = (r() - 0.5) * S * 0.02; g.fillStyle = i % 2 ? leaf2 : leaf; g.beginPath(); g.moveTo(S / 2 + jx, y - h); g.lineTo(S / 2 + w + jx, y); g.quadraticCurveTo(S / 2 + jx, y + h * 0.12, S / 2 - w + jx, y); g.closePath(); g.fill();
        if (snow) { g.fillStyle = 'rgba(244,248,255,' + snow + ')'; g.beginPath(); g.moveTo(S / 2 + jx, y - h); g.lineTo(S / 2 + w * 0.55 + jx, y - h * 0.42); g.quadraticCurveTo(S / 2 + jx, y - h * 0.3, S / 2 - w * 0.55 + jx, y - h * 0.42); g.closePath(); g.fill(); }
        y -= h * 0.52; h *= 0.84; w *= 0.8; }
    }
    return c;
  }

  window.GFX2D = { create: create, tree: tree, layers: L, kinds: KINDS, WaveSpectrum: WaveSpectrum, rgb: rgb };
})();
