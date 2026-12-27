// El archipiélago: un faro con la estrella de STAR y una isla por dominio, en el orden de DOMINIOS.
function crearMundo(canvas, { alElegirIsla, alElegirModulo }) {
  const T = window.THREE, nada = () => {};
  let render;
  try { render = new T.WebGLRenderer({ canvas, antialias: true }); }
  catch { return { activo: false, avance: nada, irAlMapa: nada, irAIsla: nada, reaccion: nada, calma: nada, pausa: nada }; }
  render.setPixelRatio(Math.min(devicePixelRatio, 2));
  render.toneMapping = T.ACESFilmicToneMapping;
  render.shadowMap.enabled = true;
  render.shadowMap.type = T.PCFSoftShadowMap;
  render.shadowMap.autoUpdate = false; // el decorado no se mueve

  const { PI, sin, cos, min, max } = Math, RADIO = 25;
  const escena = new T.Scene(), camara = new T.PerspectiveCamera(42, 1, .1, 600), reloj = new T.Clock();
  const sol = new T.Vector3(-.72, .3, -.62).normalize();
  escena.fog = new T.Fog(0x8f8fae, 70, 190);
  escena.add(new T.HemisphereLight(0xb9cdf5, 0x59506a, 1.9));
  const luz = new T.DirectionalLight(0xffc38f, 3.4);
  luz.position.copy(sol).multiplyScalar(80).setY(48);
  luz.castShadow = true;
  luz.shadow.mapSize.set(2048, 2048);
  Object.assign(luz.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 10, far: 180 });
  luz.shadow.normalBias = .06;
  escena.add(luz);

  const relleno = new T.DirectionalLight(0xfff1e2, .9); // acompaña a la cámara para que las caras no queden a oscuras
  escena.add(relleno);

  // ---------- Cielo y agua: comparten la función cielo() para que el horizonte coincida ----------
  const uniformes = { t: { value: 0 }, sol: { value: sol } };
  const CIELO = `uniform vec3 sol; uniform float t; varying vec3 p;
    vec3 cielo(vec3 d){ float h=max(d.y,0.); float s=pow(max(dot(normalize(vec3(d.x,0.,d.z)),normalize(vec3(sol.x,0.,sol.z))),0.),1.6);
      vec3 bajo=mix(vec3(.24,.36,.60),vec3(1.,.42,.16),s), medio=mix(vec3(.10,.19,.42),vec3(.42,.25,.42),s);
      return mix(mix(bajo,medio,smoothstep(0.,.22,h)),vec3(.018,.045,.14),smoothstep(.12,.75,h)); }`;
  const FIN = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
  const VERTICE = 'varying vec3 p; void main(){ vec4 w=modelMatrix*vec4(position,1.); p=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }';
  escena.add(new T.Mesh(new T.SphereGeometry(400, 32, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: uniformes, vertexShader: VERTICE,
    fragmentShader: CIELO + 'void main(){ gl_FragColor=vec4(cielo(normalize(p)),1.);' + FIN })));
  const agua = new T.Mesh(new T.CircleGeometry(390, 64), new T.ShaderMaterial({ uniforms: uniformes, vertexShader: VERTICE,
    fragmentShader: CIELO + `void main(){ vec3 v=normalize(p-cameraPosition); float l=length(p-cameraPosition), f=1./(1.+l*.02);
      vec2 q=p.xz; vec2 o=vec2(sin(q.x*.9+t*.7+sin(q.y*.6))+.6*sin(q.x*2.1-q.y*1.3+t),cos(q.y*1.1-t*.6+sin(q.x*.7))+.6*cos(q.y*2.3+q.x*1.7-t*.9));
      vec3 n=normalize(vec3(o.x*.05*f,1.,o.y*.05*f)); vec3 r=reflect(v,n); r.y=abs(r.y);
      float fr=.12+.88*pow(1.-max(dot(-v,n),0.),3.);
      vec3 c=mix(vec3(.022,.095,.19),cielo(r),fr); c+=vec3(1.,.5,.22)*pow(max(dot(r,sol),0.),140.)*.9;
      gl_FragColor=vec4(c,1.);` + FIN }));
  agua.rotation.x = -PI / 2;
  escena.add(agua);
  const puntos = [];
  for (let i = 0; i < 420; i++) { const a = i * 2.39996, y = .16 + .82 * ((i * .618) % 1), r = Math.sqrt(1 - y * y); puntos.push(cos(a) * r * 380, y * 380, sin(a) * r * 380); }
  escena.add(new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(puntos, 3)), new T.PointsMaterial({ color: 0xdfe8ff, size: 1.7, sizeAttenuation: false, transparent: true, opacity: .7, fog: false })));

  // ---------- Piezas ----------
  const materiales = {};
  const mat = c => materiales[c] ||= new T.MeshStandardMaterial({ color: c, roughness: .82, flatShading: false });
  const luzMat = c => new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .9, roughness: .5 });
  let grupo;
  const pon = (g, m, x, y, z) => { const o = new T.Mesh(g, typeof m === 'object' ? m : mat(m)); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; grupo.add(o); return o; };
  const caja = (c, x, y, z, a, h, f, giro = 0) => { const o = pon(new T.BoxGeometry(a, h, f), c, x, y + h / 2, z); o.rotation.y = giro; return o; };
  const tubo = (c, x, y, z, r1, r2, h, n = 24) => pon(new T.CylinderGeometry(r1, r2, h, n), c, x, y + h / 2, z);
  const bola = (c, x, y, z, r, sy = 1) => { const o = pon(new T.SphereGeometry(r, 20, 14), c, x, y, z); o.scale.y = sy; return o; };
  const arbol = (x, z, s = 1, c = 0x4f8f5b) => { tubo(0x7a5138, x, .2, z, .1 * s, .15 * s, 1.1 * s, 8); for (const [a, b, d, r] of [[0, 1.7, 0, .75], [.4, 1.35, .2, .5], [-.4, 1.45, -.15, .52]]) bola(c, x + a * s, .2 + b * s, z + d * s, r * s, .9); };
  const banco = (x, z, giro = 0) => { const g = grupo; grupo = new T.Group(); grupo.position.set(x, .2, z); grupo.rotation.y = giro; g.add(grupo); caja(0xb9784a, 0, .42, 0, 1.7, .1, .5); caja(0xb9784a, 0, .62, -.24, 1.7, .38, .08); for (const k of [-.65, .65]) caja(0x39405c, k, 0, 0, .1, .42, .42); grupo = g; };
  const estrella = (R, r, hueco) => {
    const punta = (a, b) => Array.from({ length: 10 }, (_, i) => { const k = i % 2 ? b : a, an = PI / 2 + i * PI / 5; return new T.Vector2(cos(an) * k, sin(an) * k); });
    const f = new T.Shape(punta(R, r));
    if (hueco) f.holes.push(new T.Path(punta(R * hueco, r * hueco)));
    return new T.ExtrudeGeometry(f, { depth: R * .2, bevelEnabled: true, bevelSize: R * .07, bevelThickness: R * .07, bevelSegments: 3 }).center();
  };
  const lienzo = document.createElement('canvas'); lienzo.width = lienzo.height = 64;
  const ctx = lienzo.getContext('2d'), degradado = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  degradado.addColorStop(0, '#fff'); degradado.addColorStop(.3, '#ffffff66'); degradado.addColorStop(1, '#fff0');
  ctx.fillStyle = degradado; ctx.fillRect(0, 0, 64, 64);
  const halo = new T.CanvasTexture(lienzo);
  const brillo = (c, x, y, z, s) => { const o = new T.Sprite(new T.SpriteMaterial({ map: halo, color: c, blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); o.position.set(x, y, z); o.scale.setScalar(s); grupo.add(o); return o; };

  // ---------- Decorados: el fondo de la isla; el frente (z > 0) queda libre para los personajes ----------
  const DECORADOS = [
    () => { // Sociales: un café
      caja(0xf3e2c7, -1.2, .2, -2.6, 4.4, 2.5, 1.8); caja(0x31588f, -1.2, 2.7, -2.5, 4.8, .22, 2.3); caja(luzMat(0xffd28a), -2.2, 1.1, -1.68, 1.5, 1, .06); caja(0x7a4a32, .2, .2, -1.68, .85, 1.75, .08);
      for (let i = 0; i < 6; i++) caja(i % 2 ? 0xffffff : 0x3b82f6, -3.2 + i * .8, 2.2, -1.3, .8, .08, 1).rotation.x = .4;
      for (const [x, z] of [[2.7, -1.2], [-3.1, .4]]) { tubo(0xf7f2ea, x, .95, z, .62, .62, .08); tubo(0x39405c, x, .2, z, .06, .06, .8); tubo(0xf97316, x, 2.35, z, .04, 1.25, .5, 8); tubo(0x39405c, x, 1, z, .035, .035, 1.4, 8); for (const k of [-1, 1]) { tubo(0x7a5138, x + k * .95, .2, z, .26, .22, .45); } bola(0xffffff, x + .15, 1.08, z, .1); }
    },
    () => { // No verbal: un pequeño teatro
      caja(0x7d5a46, 0, .2, -2.3, 6, .35, 2.6); for (const k of [-1, 1]) { tubo(0xe9dcc6, k * 2.9, .2, -2.6, .16, .2, 3.6); for (let i = 0; i < 5; i++) tubo(0x7c3aed, k * (1.35 + i * .32), .55, -3.1, .18, .2, 2.9, 10); }
      caja(0xe9dcc6, 0, 3.7, -2.7, 6.4, .4, .7); caja(0x5b34a8, 0, 3.15, -2.75, 5.6, .6, .3);
      for (const k of [-1, 1]) { const m = bola(k < 0 ? 0xffc861 : 0x8fb8ff, k * .75, 4.75, -2.6, .55); m.scale.z = .35; for (const j of [-1, 1]) bola(0x1b2447, k * .75 + j * .2, 4.85, -2.38, .07); const b = pon(new T.TorusGeometry(.2, .045, 8, 20, PI), 0x1b2447, k * .75, k < 0 ? 4.66 : 4.48, -2.38); b.rotation.z = k < 0 ? PI : 0; }
      banco(-3.6, .4, .7); banco(3.6, .4, -.7);
    },
    () => { // Ejecutivas: tablero de tareas y reloj
      caja(0x7a5138, -1.2, .2, -2.5, 4.3, 3, .16); caja(0xf8f4ea, -1.2, .38, -2.4, 4, 2.65, .06);
      const c = [0xf97316, 0x3b82f6, 0x10b981, 0xffc861]; [4, 3, 2].forEach((n, col) => { caja(0x31588f, -2.5 + col * 1.3, 2.65, -2.36, 1.1, .2, .05); for (let i = 0; i < n; i++) caja(c[(i + col) % 4], -2.5 + col * 1.3, 2.05 - i * .52, -2.36, .95, .4, .05); });
      caja(0xe9dcc6, 2.6, .2, -2.2, 1.25, 4, 1.25); pon(new T.ConeGeometry(1.15, 1.1, 4), 0x0f7a59, 2.6, 4.75, -2.2).rotation.y = PI / 4;
      tubo(luzMat(0xfff1cf), 2.6, 3.4, -1.55, .46, .46, .08).rotation.x = PI / 2; const h = caja(0x1b2447, 2.6, 3.4, -1.48, .05, .32, .03); h.position.y = 3.58; const m = caja(0x1b2447, 2.72, 3.4, -1.48, .28, .05, .03); m.position.y = 3.44;
      caja(0xb9784a, -3.4, 1, .1, 1.5, .1, .9, .5); caja(0x39405c, -3.4, .2, .1, .9, .8, .5, .5); caja(0xf97316, -3.4, 1.1, .1, .5, .12, .4, .2); arbol(3.9, -.1, .7);
    },
    () => { // Emocional: jardín con estanque
      tubo(0xcdbfa8, .3, .2, -1.7, 1.85, 1.95, .16, 36); const e = tubo(0x5aa9d6, .3, .3, -1.7, 1.6, 1.6, .08, 36); e.material = new T.MeshStandardMaterial({ color: 0x5aa9d6, roughness: .15, metalness: .2 });
      for (const [x, z] of [[-.4, -2.2], [.9, -1.3], [.7, -2.3]]) { tubo(0x3f8a56, x, .38, z, .26, .26, .03, 14); bola(0xffb3cf, x, .47, z, .1); }
      arbol(-3.1, -2.1, 1.35, 0xe79ab4); arbol(3.3, -2, 1.2); arbol(-1.2, -3.8, .9); banco(-3.2, .3, .6);
      for (let i = 0; i < 16; i++) bola([0xf59e0b, 0xffffff, 0xff8fa3][i % 3], cos(i * 1.7) * (3.6 + i % 3 * .35), .38, -1.4 + sin(i * 1.7) * 2.2, .11);
    },
    () => { // Vida independiente: casa con huerto y parada
      caja(0xf6e9d6, -1.3, .2, -2.4, 3.4, 2.1, 2.4); const t = pon(new T.CylinderGeometry(1.75, 1.75, 3.8, 3), 0xc2473d, -1.3, 2.95, -2.4); t.rotation.set(0, 0, PI / 2); t.scale.set(.75, 1, 1);
      caja(0x31588f, -1.3, .2, -1.18, .75, 1.45, .06); for (const k of [-1, 1]) caja(luzMat(0xffd28a), -1.3 + k * 1.05, 1, -1.18, .6, .65, .05); caja(0x9a5a45, -.2, 3, -3, .4, 1.1, .4);
      for (let i = 0; i < 3; i++) { caja(0x6b4a35, 1.9 + i * .75, .2, -2.6, .5, .18, 1.9); for (let j = 0; j < 4; j++) bola([0x5fa04e, 0x5fa04e, 0xf97316][i], 1.9 + i * .75, .48, -3.3 + j * .46, .16); }
      tubo(0x39405c, 3.4, .2, .1, .05, .05, 2.3, 8); tubo(0x3b82f6, 3.4, 2.35, .19, .36, .36, .07).rotation.x = PI / 2; banco(-3.5, .3, .7);
    },
    () => { // Académico y laboral: edificio y escritorio
      caja(0xdfe8ee, .4, .2, -2.9, 4.2, 4.3, 1.9); for (let f = 0; f < 3; f++) for (let c = 0; c < 4; c++) caja((f * 4 + c) % 5 === 2 ? 0x31507a : luzMat(0xffd9a0), -1.1 + c, 1.75 + f * .95, -1.93, .62, .58, .05); caja(0x0f6f86, .4, .2, -1.92, 1.2, 1.25, .06); caja(0x0f6f86, .4, 4.5, -2.9, 4.5, .18, 2.2);
      caja(0xb9784a, -3.2, .98, -.5, 1.9, .1, .95, .5); for (const k of [-.75, .75]) caja(0x39405c, -3.2 + k * cos(.5), .2, -.5 - k * sin(.5), .1, .8, .7, .5); caja(0x1b2447, -3.25, 1.12, -.6, .85, .55, .05, .5); caja(luzMat(0x9fd6ff), -3.235, 1.15, -.57, .76, .46, .03, .5);
      [0xf97316, 0x10b981, 0x3b82f6, 0xffc861].forEach((c, i) => caja(c, 3.4, .2 + i * .17, -.6, .95 - i * .06, .16, .68, i * .15)); arbol(3.7, -2.4, .9);
    },
    () => { // Sensorial: refugio de calma
      const g = new T.SphereGeometry(2.4, 32, 16, PI * .82, PI * 1.36, 0, PI / 2); const m = new T.MeshStandardMaterial({ color: 0xf3cfe0, side: T.DoubleSide, roughness: .9 }); pon(g, m, 0, .2, -1.9);
      tubo(0xb98fc9, 0, .2, -1.9, 2.1, 2.1, .06, 36); [[-.8, -2.2, 0x8fb8ff], [.7, -2.5, 0xffc861], [.1, -1.5, 0xec4899]].forEach(([x, z, c]) => bola(c, x, .45, z, .5, .5));
      for (const [x, z] of [[-3.2, -.6], [3.2, -.6], [-3, -2.6], [3, -2.6]]) { tubo(0x7a5138, x, .2, z, .05, .06, 1.1, 8); bola(luzMat(0xffd9a0), x, 1.5, z, .27); brillo(0xffb066, x, 1.5, z, 1.7); }
      arbol(-4, -1.6, .8, 0x9a86c9); arbol(4, -1.7, .8, 0x9a86c9);
    },
    () => { // Pensamiento crítico: cruce de caminos y telescopio
      for (const a of [-.9, 0, .9]) { const o = caja(0xe3d3b4, sin(a) * -2, .19, -1 - cos(a) * 1.7, .9, .04, 3.2); o.rotation.y = a; }
      tubo(0x7a5138, 0, .2, -1.2, .1, .13, 3.5, 10); [[2.9, .3, 0x6366f1], [2.35, -.35, 0xf97316], [1.8, .15, 0x10b981]].forEach(([y, a, c], i) => { const k = i % 2 ? -1 : 1; caja(c, k * .75, y, -1.2, 1.7, .4, .1, a); const p = pon(new T.ConeGeometry(.28, .4, 3), c, k * (.75 + 1 * cos(a)), y + .2, -1.2 - k * sin(a)); p.rotation.set(0, a, -k * PI / 2); p.scale.z = .2; });
      for (const a of [0, 2.1, 4.2]) { const p = tubo(0x39405c, 3 + cos(a) * .3, .2, -1.7 + sin(a) * .3, .035, .045, 1.5, 8); p.rotation.set(-sin(a) * .35, 0, cos(a) * .35); } const tl = tubo(0xf3e2c7, 3, 1.45, -1.7, .2, .28, 1.7, 20); tl.rotation.set(-.5, 0, -.75);
      arbol(-3.4, -2.3, 1.2); arbol(-2.1, -3.7, .85); bola(0x8b8fa3, 2, .4, -3.4, .6, .7); bola(0x9da1b3, 2.8, .35, -3.6, .4, .7);
    },
  ];
  // Dos personas en los dominios de relación; una sola en los que se practican a solas.
  const CON_PAREJA = [1, 1, 0, 0, 0, 1, 0, 1];
  const GENTE = [[0xf97316, 0x3a2418, 0xe0a37e], [0x1e73be, 0x1d1a20, 0x9a6244], [0x10b981, 0x6b3f22, 0xf0c3a0], [0xffc861, 0x241a17, 0x7a4a35], [0x8b5cf6, 0x8a5a2e, 0xd9966e]];
  function persona([ropa, pelo, piel], x, z, giro) {
    const fuera = grupo, o = new T.Group(); o.position.set(x, .2, z); o.rotation.y = giro; fuera.add(o); grupo = o;
    for (const k of [-1, 1]) { tubo(0x2c3558, k * .17, .05, 0, .12, .11, .72, 12); caja(0xf7f2ea, k * .17, 0, .05, .2, .12, .34); }
    pon(new T.CapsuleGeometry(.32, .48, 6, 18), ropa, 0, 1.12, 0).scale.z = .78;
    const brazos = [-1, 1].map(k => { const b = new T.Group(); b.position.set(k * .36, 1.42, 0); o.add(b); grupo = b; pon(new T.CapsuleGeometry(.09, .46, 4, 10), ropa, 0, -.27, 0); bola(piel, 0, -.6, 0, .1); return b; });
    const cabeza = new T.Group(); cabeza.position.set(0, 1.72, 0); o.add(cabeza); grupo = cabeza;
    bola(piel, 0, .27, 0, .34); const p = pon(new T.SphereGeometry(.37, 22, 14, 0, PI * 2, 0, PI * .52), pelo, 0, .31, -.03); p.rotation.x = -.38;
    for (const k of [-1, 1]) bola(0x1b2447, k * .12, .28, .315, .036);
    const boca = pon(new T.TorusGeometry(.075, .016, 6, 14, PI), 0x7d3a34, 0, .17, .318); boca.rotation.z = PI;
    grupo = fuera;
    return { o, brazos, cabeza, giro };
  }

  // ---------- Islas ----------
  const FAROL = estrella(.34, .16);
  const islas = DOMINIOS.map((d, i) => {
    const a = i * PI / 4 + PI / 8, g = new T.Group();
    g.position.set(sin(a) * RADIO, 0, cos(a) * RADIO); g.rotation.y = a; g.userData.isla = i; escena.add(g); grupo = g;
    tubo(0xe8d2a6, 0, -.9, 0, 5.6, 6.4, 1, 40); tubo([0x7fae62, 0x86ad72, 0x74a869, 0x84b565, 0x7fae62, 0x79a874, 0x8dab83, 0x7da768][i], 0, .02, 0, 5.05, 5.3, .18, 40);
    for (let k = 0; k < 7; k++) { const b = k * .9 + i; bola(0x7d8094, cos(b) * 5.8, 0, sin(b) * 5.8, .32 + (k % 3) * .14, .7); }
    DECORADOS[i]();
    const faroles = d.modulos.map((m, k) => {
      const n = d.modulos.length, x = (k - (n - 1) / 2) * (7.2 / (n - 1)), z = 4.1 - Math.abs(x) * .42;
      const f = new T.Group(); f.position.set(x, .2, z); f.userData.modulo = k; g.add(f); grupo = f;
      tubo(0x39405c, 0, 0, 0, .04, .055, .75, 8);
      const e = pon(FAROL, new T.MeshStandardMaterial({ color: d.color, emissive: d.color, roughness: .4 }), 0, 1.05, 0);
      const toque = pon(new T.SphereGeometry(.75, 8, 6), new T.MeshBasicMaterial({ visible: false }), 0, .8, 0); toque.castShadow = false;
      const h = brillo(d.color, 0, 1.05, 0, 1);
      grupo = g; return { e, h };
    });
    const dos = CON_PAREJA[i], gente = [persona(GENTE[i % 5], dos ? -.85 : 0, 1.5, dos ? .75 : 0)];
    if (dos) gente.push(persona(GENTE[(i + 2) % 5], .85, 1.5, -.75));
    const premio = pon(estrella(.36, .17), luzMat(0xffc861), 0, 3, 1.5); premio.castShadow = false; premio.visible = false;
    // Camino de diez boyas hasta el faro: cada una es un 10 % de la isla.
    const boyas = Array.from({ length: 10 }, (_, k) => { const o = bola(new T.MeshStandardMaterial({ color: 0x5d6a8c, emissive: 0xff9a2e, emissiveIntensity: 0 }), 0, .1, -(6.9 + k * 1.28), .2); o.castShadow = false; return o; });
    return { g, a, faroles, gente, premio, boyas };
  });

  // ---------- Faro ----------
  grupo = new T.Group(); escena.add(grupo);
  tubo(0x7d8094, 0, -.8, 0, 3.6, 4.6, 1.3, 14); tubo(0xe8d2a6, 0, .4, 0, 3, 3.4, .3, 24);
  for (let k = 0; k < 5; k++) tubo(k % 2 ? 0x1e73be : 0xfaf5ec, 0, .7 + k * 1.5, 0, 1.45 - (k + 1) * .13, 1.45 - k * .13, 1.5, 32);
  tubo(0x0b1f4d, 0, 8.2, 0, 1.25, 1.25, .2, 32); caja(0x7a4a32, 0, .7, 1.36, .7, 1.4, .15);
  const GRANDE = estrella(2.5, 1.2, .68), azul = new T.Color(0x1e73be), naranja = new T.Color(0xf97316), tono = new T.Color(), pos = GRANDE.attributes.position, colores = [];
  for (let k = 0; k < pos.count; k++) { tono.copy(azul).lerp(naranja, min(1, max(0, pos.getX(k) / 4.4 + .5))); colores.push(tono.r, tono.g, tono.b); }
  GRANDE.setAttribute('color', new T.Float32BufferAttribute(colores, 3));
  const faro = pon(GRANDE, new T.MeshBasicMaterial({ vertexColors: true, fog: false }), 0, 11.2, 0), haloFaro = brillo(0xffb066, 0, 11.2, 0, 12);
  render.shadowMap.needsUpdate = true;

  // ---------- Cámara: siempre {giro, altura, distancia, objetivo}, así los viajes rodean el faro ----------
  const cam = { giro: PI / 8, alto: .5, dist: 62, x: 0, y: 1, z: 0 }; let viaje, isla = -1, etiquetas = [], animo = 'espera', desde = 0, quieto = false, parado = false;
  const estrecho = () => innerWidth <= 860;
  function encuadrar() {
    render.setSize(innerWidth, innerHeight, false);
    camara.aspect = innerWidth / innerHeight;
    const w = innerWidth, h = innerHeight; // deja libre la zona del panel
    if (estrecho()) camara.setViewOffset(w, h, 0, h * (isla < 0 ? .13 : .29), w, h);
    else camara.setViewOffset(w, h, isla < 0 ? 0 : 230, 0, w, h);
  }
  function destino() {
    const libre = estrecho() ? 1 : (innerWidth - (isla < 0 ? 0 : 460)) / innerHeight;
    if (isla < 0) return { giro: cam.giro, alto: .5, dist: estrecho() ? 62 * max(1, 1.22 / camara.aspect) : 74 * max(1, 1.45 / camara.aspect), x: 0, y: estrecho() ? 0 : 2.5, z: 0 };
    const { a, g } = islas[isla];
    return { giro: a, alto: .2, dist: estrecho() ? max(16, 9.2 / camara.aspect) * 1.12 : 12.5 * max(1, 1.15 / libre), x: g.position.x + sin(a) * .4, y: 1.95, z: g.position.z + cos(a) * .4 };
  }
  function viajar() {
    encuadrar();
    const b = destino(), a = { ...cam };
    escena.fog.near = max(70, b.dist + 10); escena.fog.far = escena.fog.near + 120;
    b.giro = a.giro + Math.atan2(sin(b.giro - a.giro), cos(b.giro - a.giro));
    if (quieto) { Object.assign(cam, b); viaje = null; } else viaje = { a, b, t: 0 };
  }
  addEventListener('resize', () => { encuadrar(); const d = destino(); escena.fog.near = max(70, d.dist + 10); escena.fog.far = escena.fog.near + 120; cam.dist = d.dist; viaje = null; if (isla >= 0) Object.assign(cam, d); });

  // ---------- Ratón y dedos ----------
  const dedos = new Map(), rayo = new T.Raycaster(); let movido = 0, separacion = 0;
  canvas.addEventListener('pointerdown', e => { if (!dedos.size) movido = 0; dedos.set(e.pointerId, e); separacion = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    const antes = dedos.get(e.pointerId); if (!antes) return;
    dedos.set(e.pointerId, e); movido += Math.hypot(e.clientX - antes.clientX, e.clientY - antes.clientY);
    if (viaje) return;
    if (dedos.size === 2) { const [p, q] = [...dedos.values()], s = Math.hypot(p.clientX - q.clientX, p.clientY - q.clientY); if (separacion) acercar(separacion / s); separacion = s; return; }
    cam.giro -= (e.clientX - antes.clientX) * .005;
    cam.alto = min(1.2, max(.08, cam.alto + (e.clientY - antes.clientY) * .004));
    if (isla >= 0) { const c = islas[isla].a; cam.giro = min(c + 1.1, max(c - 1.1, cam.giro)); }
  });
  const acercar = f => { if (viaje) return; const d = destino().dist; cam.dist = min(d * 1.35, max(d * .55, cam.dist * f)); };
  canvas.addEventListener('wheel', e => { e.preventDefault(); acercar(1 + max(-.2, min(.2, e.deltaY * .0012))); }, { passive: false });
  canvas.addEventListener('pointercancel', e => dedos.delete(e.pointerId));
  canvas.addEventListener('pointerup', e => {
    dedos.delete(e.pointerId); if (movido > 8 || viaje || dedos.size) return;
    rayo.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camara);
    let i, k; for (let o = rayo.intersectObjects(islas.map(s => s.g))[0]?.object; o; o = o.parent) { k ??= o.userData.modulo; i ??= o.userData.isla; }
    if (i === undefined || document.body.dataset.vista === 'practica') return;
    if (isla < 0) alElegirIsla(i); else if (i === isla && k !== undefined) alElegirModulo(i, k);
  });

  // ---------- Animación ----------
  const v = new T.Vector3(), hacia = (o, e, valor, f) => { o[e] += (valor - o[e]) * f; };
  function gestos(s, t, dt, activa) {
    const f = quieto ? 1 : min(1, dt * 5), pasado = t - desde, bien = activa && animo === 'bien', duda = activa && animo === 'duda';
    s.gente.forEach((p, n) => {
      const r = quieto ? 0 : sin(t * 1.6 + n * 2 + s.a);
      p.o.scale.y = 1 + r * .008;
      hacia(p.cabeza.rotation, 'z', duda ? (n ? -.24 : .24) : 0, f);
      hacia(p.cabeza.rotation, 'x', bien && !quieto && pasado < 1.6 ? sin(pasado * 8) * .16 : 0, f * 1.6);
      hacia(p.brazos[1].rotation, 'x', duda && !n ? -2.35 : 0, f); // mano a la barbilla
      hacia(p.brazos[1].rotation, 'z', bien ? (n ? 1.1 : 2.5) : duda && !n ? -.5 : .12 + r * .02, f);
      hacia(p.brazos[0].rotation, 'z', bien && n ? -1.1 : -.12 - r * .02, f);
      hacia(p.o.rotation, 'y', p.giro * (bien ? .75 : 1), f);
    });
    s.premio.visible = bien;
    if (bien) { const k = quieto ? 1 : min(1, pasado / .9), e = 1 - (1 - k) ** 3; s.premio.position.y = 2.3 + e * .95; s.premio.scale.setScalar(max(.001, e)); s.premio.rotation.y = quieto ? 0 : (1 - e) * 5; }
  }
  function cuadro() {
    requestAnimationFrame(cuadro);
    if (parado) return;
    const dt = min(.05, reloj.getDelta()), t = reloj.elapsedTime;
    if (!quieto) { uniformes.t.value += dt; faro.rotation.y = sin(t * .25) * .5 + cam.giro; } else faro.rotation.y = cam.giro;
    if (viaje) { viaje.t = min(1, viaje.t + dt / 1.7); const k = viaje.t, e = k * k * k * (k * (k * 6 - 15) + 10); for (const c in viaje.b) cam[c] = viaje.a[c] + (viaje.b[c] - viaje.a[c]) * e; if (k === 1) viaje = null; }
    camara.position.set(cam.x + sin(cam.giro) * cos(cam.alto) * cam.dist, cam.y + sin(cam.alto) * cam.dist, cam.z + cos(cam.giro) * cos(cam.alto) * cam.dist);
    camara.lookAt(cam.x, cam.y, cam.z);
    relleno.position.copy(camara.position).sub(v.set(cam.x, cam.y, cam.z)); // la luz apunta al origen: solo cuenta la dirección
    islas.forEach((s, i) => gestos(s, t, dt, i === isla));
    render.render(escena, camara);
    if (isla < 0 && !estrecho()) etiquetas.forEach((b, i) => {
      v.copy(islas[i].g.position).setY(-1.2).addScaledVector(islas[i].g.position, .1).project(camara);
      b.style.transform = `translate(${(v.x + 1) / 2 * innerWidth}px, ${(1 - v.y) / 2 * innerHeight}px) translate(-50%, 0)`;
    });
  }
  encuadrar(); Object.assign(cam, destino()); cuadro();

  return {
    activo: true,
    avance(i, parte, modulos) {
      islas[i].boyas.forEach((b, k) => { b.material.emissiveIntensity = parte * 10 > 9 - k ? 1.6 * min(1, parte * 10 - 9 + k) : 0; });
      islas[i].faroles.forEach(({ e, h }, k) => { const p = modulos[k]; e.material.emissiveIntensity = p ? .5 + p * 1.3 : .12; h.scale.setScalar(1.2 + p * 1.6); h.material.opacity = p ? .3 + p * .5 : 0; });
      islas[i].parte = parte;
      haloFaro.material.opacity = .22 + .6 * islas.reduce((n, s) => n + (s.parte || 0), 0) / 8;
    },
    irAlMapa(botones) { etiquetas = botones; isla = -1; viajar(); },
    irAIsla(i, k) { animo = 'espera'; if (isla !== i) { isla = i; viajar(); } islas[i].faroles.forEach(({ e }, n) => e.scale.setScalar(n === k ? 1.35 : 1)); },
    reaccion(a) { animo = a; desde = reloj.elapsedTime; },
    pausa(p) { parado = p; },
    calma(c) { quieto = c; if (c && viaje) { Object.assign(cam, viaje.b); viaje = null; } },
    ver: () => ({ isla, animo, viajando: !!viaje, llamadas: render.info.render.calls }),
  };
}
