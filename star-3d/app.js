// Flujo de la práctica, común a las versiones 3D y 2D. El 3D (mundo.js) solo acompaña y se carga cuando alguien lo elige.
const $ = s => document.querySelector(s), panel = $('#panel'), nav = $('#islas');
const RONDA = 10, CLAVE = 'star-3d';
const esc = t => t.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
// shortcut: el avance guarda posiciones de cada lista de STAR; si se reordenan o borran situaciones, pasar a identificadores.
let datos = { hechas: {}, calma: matchMedia('(prefers-reduced-motion: reduce)').matches };
try { const g = JSON.parse(localStorage.getItem(CLAVE)); if (g?.hechas) datos = g; } catch {}
const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch {} };
const hechas = m => (datos.hechas[m.id] || []).length;
const total = d => d.modulos.reduce((n, m) => n + m.casos.length, 0);
const llevas = d => d.modulos.reduce((n, m) => n + hechas(m), 0);
const barra = (n, t) => `<div class="avance"><i style="width:${100 * n / t}%"></i></div>`;
const mezclar = a => { for (let i = a.length; i > 1;) { const j = Math.random() * i-- | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

const nada = () => {};
let mundo = { activo: false, avance: nada, irAlMapa: nada, irAIsla: nada, reaccion: nada, calma: nada, pausa: nada };
const cargar = src => new Promise((ok, mal) => document.head.append(Object.assign(document.createElement('script'), { src, onload: ok, onerror: mal })));
async function elegirModo(modo) {
  let aviso = '';
  if (modo === '3d' && !mundo.activo) {
    document.body.classList.add('cargando');
    try {
      if (!window.crearMundo) { await cargar('three.min.js'); await cargar('mundo.js'); }
      mundo = crearMundo($('#mundo'), { alElegirIsla: verIsla, alElegirModulo: empezar });
    } catch {}
    document.body.classList.remove('cargando');
    if (mundo.activo) { ponerCalma(); avance(); }
    else { modo = '2d'; aviso = 'Este dispositivo no puede mostrar el 3D. Tienes todo en la versión 2D.'; }
  }
  document.body.dataset.modo = modo;
  mundo.pausa(modo === '2d');
  document.querySelectorAll('.modos button').forEach(b => b.setAttribute('aria-pressed', b.dataset.modo === modo));
  if (!aviso) { datos.modo = modo; guardar(); }
  const vista = document.body.dataset.vista;
  if (!vista || vista === 'mapa') verMapa(undefined, aviso); else mundo.irAIsla(actual.i, actual.k);
}

function pintar(vista, html) {
  document.body.dataset.vista = vista;
  panel.innerHTML = html;
  panel.scrollTop = 0;
}
function avance() {
  DOMINIOS.forEach((d, i) => mundo.avance(i, llevas(d) / total(d), d.modulos.map(m => hechas(m) / m.casos.length)));
}
function verMapa(desde, aviso = '') {
  const n = DOMINIOS.reduce((s, d) => s + llevas(d), 0), t = DOMINIOS.reduce((s, d) => s + total(d), 0);
  pintar('mapa', `<h2>Elige una isla</h2>${aviso && `<p>${aviso}</p>`}<p>Cada isla es un área de STAR.<span class="solo3d"> Al practicar se encienden sus faroles y el camino hasta el faro.</span></p>
    <p class="nota">${n ? `Llevas ${n} de ${t} situaciones.` : '<span class="solo3d">Arrastra para girar el mapa.</span>'}</p>`);
  nav.innerHTML = DOMINIOS.map((d, i) => `<button type="button" data-i="${i}" style="--c:${d.color}"><img src="islas/${i}.jpg" alt="" loading="lazy">${esc(d.nombre)}<small>${llevas(d)} de ${total(d)}</small></button>`).join('');
  mundo.irAlMapa([...nav.children]);
  if (desde !== undefined) nav.children[desde].focus({ preventScroll: true });
}
function verIsla(i) {
  const d = DOMINIOS[i];
  panel.style.setProperty('--acento', d.color);
  pintar('isla', `<button type="button" class="volver" data-ir="mapa">← Volver al mapa</button><img class="portada" src="islas/${i}.jpg" alt="" loading="lazy"><h2>${esc(d.nombre)}</h2><p class="nota">Elige un tema. Cada ronda tiene ${RONDA} situaciones.</p>
    <ul class="modulos">${d.modulos.map((m, k) => `<li><button type="button" data-m="${k}"><b>${esc(m.nombre)}</b><span>${esc(m.desc)}</span><span>${hechas(m)} de ${m.casos.length}</span>${barra(hechas(m), m.casos.length)}</button></li>`).join('')}</ul>`);
  actual = { i };
  mundo.irAIsla(i);
  panel.focus({ preventScroll: true });
}

let actual = {};
function empezar(i, k) {
  const m = DOMINIOS[i].modulos[k], ya = new Set(datos.hechas[m.id]);
  const todas = mezclar(m.casos.map((_, n) => n));
  const cola = [...todas.filter(n => !ya.has(n)), ...todas.filter(n => ya.has(n))].slice(0, RONDA);
  panel.style.setProperty('--acento', DOMINIOS[i].color);
  actual = { i, k, m, cola, resueltas: 0, primeras: 0, falladas: new Set() };
  mundo.irAIsla(i, k);
  preguntar();
}
function preguntar() {
  const { m, cola, resueltas, falladas } = actual, c = m.casos[cola[0]];
  actual.opciones = mezclar([true, false]);
  pintar('practica', `<button type="button" class="volver" data-ir="isla">← Salir de la ronda</button><p class="nota" style="margin:0">${esc(m.nombre)} · ${resueltas + 1} de ${RONDA}${falladas.has(cola[0]) ? ' · otra vez' : ''}</p>${barra(resueltas, RONDA)}
    <p class="situacion">${esc(c.q)}</p>${actual.opciones.map((ok, n) => `<button type="button" class="opcion" data-o="${n}">${esc(ok ? c.si : c.no)}</button>`).join('')}<div id="respuesta"></div>`);
  mundo.reaccion('espera');
  panel.focus({ preventScroll: true });
}
function responder(n) {
  const { m, cola, opciones, falladas } = actual, id = cola.shift(), c = m.casos[id], ok = opciones[n];
  panel.querySelectorAll('.opcion').forEach((b, j) => {
    b.disabled = true;
    b.classList.toggle('si', opciones[j]);
    b.classList.toggle('elegida', j === n);
    if (opciones[j]) b.insertAdjacentHTML('afterbegin', `<em>${ok ? 'Tu elección: suele ayudar' : 'Esta suele ayudar más'}</em>`);
    else if (j === n) b.insertAdjacentHTML('afterbegin', '<em>Tu elección</em>');
  });
  let texto;
  if (ok) {
    if (!falladas.has(id)) actual.primeras++;
    actual.resueltas++;
    const lista = datos.hechas[m.id] ||= [];
    if (!lista.includes(id)) lista.push(id);
    guardar();
    avance();
    texto = c.bien || 'Bien pensado.';
  } else {
    falladas.add(id);
    cola.push(id); // vuelve al final de la ronda
    texto = c.otra || 'Compara las dos con calma. Esta situación volverá al final de la ronda.';
  }
  mundo.reaccion(ok ? 'bien' : 'duda');
  $('#respuesta').innerHTML = `<p>${esc(texto)}</p><button type="button" class="principal" data-ir="seguir">${cola.length ? 'Siguiente situación' : 'Terminar la ronda'}</button>`;
  const b = $('#respuesta .principal');
  b.focus({ preventScroll: true });
  b.scrollIntoView({ block: 'nearest' });
}
function terminar() {
  const { i, k, m, primeras } = actual;
  pintar('practica', `<h2>Ronda terminada</h2><p>Resolviste ${RONDA} situaciones, ${primeras} en el primer intento.</p><p>En «${esc(m.nombre)}» llevas ${hechas(m)} de ${m.casos.length}.</p>${barra(hechas(m), m.casos.length)}
    <p>¿Cuál de estas situaciones se parece más a tu vida? Puedes comentarla con alguien de confianza.</p>
    <button type="button" class="principal" data-ir="otra">Otra ronda</button><button type="button" class="volver" data-ir="isla">Elegir otro tema</button> <button type="button" class="volver" data-ir="mapa">Ver el mapa</button>`);
  mundo.reaccion('bien');
  panel.focus({ preventScroll: true });
}

const ir = { mapa: () => verMapa(actual.i), isla: () => verIsla(actual.i), otra: () => empezar(actual.i, actual.k), seguir: () => actual.cola.length ? preguntar() : terminar() };
panel.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  if (b.dataset.ir) ir[b.dataset.ir]();
  else if (b.dataset.m) empezar(actual.i, +b.dataset.m);
  else if (b.dataset.o) responder(+b.dataset.o);
});
nav.addEventListener('click', e => { const b = e.target.closest('button'); if (b) verIsla(+b.dataset.i); });
document.addEventListener('click', e => { const b = e.target.closest('button[data-modo]'); if (b && b.dataset.modo !== document.body.dataset.modo) elegirModo(b.dataset.modo); });
addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (document.body.dataset.vista === 'practica') ir.isla(); else if (document.body.dataset.vista === 'isla') ir.mapa();
});
const ponerCalma = () => { $('#calma').setAttribute('aria-pressed', datos.calma); mundo.calma(datos.calma); };
$('#calma').addEventListener('click', () => { datos.calma = !datos.calma; guardar(); ponerCalma(); });

ponerCalma();
// La versión llega desde app-star.html (?version=3d o 2d); si no, la última usada.
const pedida = new URLSearchParams(location.search).get('version');
elegirModo(['3d', '2d'].includes(pedida) ? pedida : datos.modo || '2d');
