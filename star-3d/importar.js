// node importar.js — crea datos.js con los dominios de clasico.html y las situaciones de STAR-*.html, y lo revisa.
// Los textos se corrigen en esos archivos. Aquí solo se cambian anglicismos y regionalismos. `--cambios` muestra los textos modificados.
const fs = require('fs'), path = require('path'), assert = require('assert');
const leer = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const CAMBIOS = [
  [/falta de engagement/g, 'falta de interés'], [/más engaging/g, 'más interesante'], [/engagement y interés/g, 'interés'], [/engagement/g, 'interés'],
  [/conexión y rapport/g, 'conexión'], [/rapport/g, 'confianza'],
  [/feedback (negativo|positivo|constructivo|específico|crítico|vago|externo|honesto|directo|contradictorio|confuso|sincero)/g, 'comentarios $1s'],
  [/feedback (difícil)/g, 'comentarios difíciles'], [/feedback (regular|útil)/g, (_, a) => 'comentarios ' + (a === 'útil' ? 'útiles' : 'regulares')],
  [/\bel feedback/g, 'los comentarios'], [/\bEl feedback/g, 'Los comentarios'], [/\b([Tt]u|[Ss]u) feedback/g, '$1s comentarios'], [/\bdel feedback/g, 'de los comentarios'], [/\bal feedback/g, 'a los comentarios'], [/feedback/g, 'comentarios'],
  [/Emails/g, 'Correos'], [/, networking/g, ', contactos'], [/evento de networking/g, 'evento para conocer profesionales'], [/hacer networking profesional/g, 'hacer contactos profesionales'],
  [/los stakeholders/g, 'las personas implicadas'], [/cliente o stakeholder principal/g, 'cliente principal'], [/múltiples stakeholders/g, 'a varias personas implicadas'], [/stakeholders/g, 'personas implicadas'],
  [/está claramente multitasking/g, 'está haciendo varias cosas a la vez'], [/Estás multitasking/g, 'Estás haciendo varias cosas a la vez'],
  [/\bemail/g, 'correo'], [/\bonline\b/g, 'en línea'], [/\bun break\b/g, 'un descanso'], [/\bbreaks\b/g, 'descansos'],
  [/sin reciprocar/g, 'sin devolver la pregunta'], [/reciprocar/g, 'corresponder'], [/nunca reciproca/g, 'nunca los devuelve'],
  [/tu pitch/g, 'tu presentación'], [/una app móvil/g, 'una aplicación'], [/su móvil/g, 'su teléfono'], [/\bapp\b/g, 'aplicación'],
  [/proceso de onboarding/g, 'proceso de bienvenida'], [/el onboarding/g, 'la bienvenida'], [/lo has hecho ignorando/g, 'se ha hecho, ignorando'], [/team building/g, 'integración de equipo'],
  [/deadlines/g, 'fechas límite'], [/múltiples fechas límite/g, 'varias fechas límite'], [/fechas límite específicos/g, 'fechas límite específicas'], [/desde el deadline/g, 'desde la fecha límite'], [/el deadline/g, 'la fecha límite'], [/un deadline/g, 'una fecha límite'], [/deadline/g, 'fecha límite'],
  [/buffer/g, 'margen'], [/grounding/g, 'anclaje al presente'], [/objetos fidget/g, 'objetos para manipular'], [/hacer small talk/g, 'hablar de trivialidades'], [/input sensorial apropiado/g, 'estímulos sensoriales apropiados'], [/pides input/g, 'pides opiniones'],
  [/mindfulness/g, 'atención plena'], [/hobbies/g, 'pasatiempos'], [/hobby/g, 'pasatiempo'], [/snacks/g, 'refrigerios'], [/burnout/g, 'agotamiento'],
  [/Haces checklist/g, 'Haces una lista'], [/checklist/g, 'lista'], [/post-ejercicio/g, 'para después del ejercicio'], [/troubleshooting/g, 'resolución de problemas'], [/y timing/g, 'y momento'], [/timing/g, 'momento'],
  [/mentoring/g, 'mentoría'], [/brainstorming/g, 'lluvia de ideas'], [/coaching/g, 'acompañamiento'], [/Tu coche/g, 'Tu auto'], [/\bcoche/g, 'auto'], [/te apetece/g, 'te gusta'],
  [/ajenas a vos/g, 'ajenas a ti'], [/sobre vos/g, 'sobre ti'], [/a vos\b/g, 'a ti'], [/Contestás/g, 'Contestas'], [/'vale'/g, "'ok'"], [/¿Te late/g, '¿Te gustaría'], [/\by (h?i(?!e))/g, 'e $1'],
  [/scripts de seguridad/g, 'guiones de seguridad'], [/warning systems/g, 'avisos previos'], [/Practicas anclaje al presente para anclar en el ahora/g, 'Practicas técnicas para volver al presente'], [/anclaje al presente intenso para/g, 'técnicas de anclaje intensas para'],
  // concordancias que dejan los cambios anteriores
  [/comentarios constructivamente, lo aplicas/g, 'comentarios de forma constructiva, los aplicas'], [/por el comentarios/g, 'por los comentarios'], [/comentarios continuo\b/g, 'comentarios continuos'], [/comentarios constante\b/g, 'comentarios constantes'],
  [/los comentarios porque no coincide/g, 'los comentarios porque no coinciden'], [/comentarios que contradice\b/g, 'comentarios que contradicen'], [/los comentarios, buscas la verdad en él y lo aplicas/g, 'los comentarios, buscas la verdad en ellos y los aplicas'],
  [/límite pero no los ajustas/g, 'límite pero no las ajustas'], [/comentarios intermedio\b/g, 'comentarios intermedios'], [/cualquier comentarios/g, 'cualquier comentario'], [/específicos, no general\b/g, 'específicos, no generales'], [/límite intermedios/g, 'límite intermedias'], [/los fechas/g, 'las fechas'], [/mantenerte engaged/g, 'mantener la atención'], [/finanzas, alternativas, razones y momento/g, 'finanzas, alternativas, razones y si es buen momento'], [/finanzas, compatibilidad y momento/g, 'finanzas, compatibilidad y si es buen momento'],
];
const corregir = t => CAMBIOS.reduce((s, [a, b]) => s.replace(a, b), t).trim();
const cambiados = [];
const texto = t => { const n = corregir(t); if (n !== t.trim()) cambiados.push(n); return n; };

const app = leer('clasico.html');
const colores = Object.fromEntries([...app.matchAll(/--(\w+):\s*(#[0-9a-f]{6})/gi)].map(m => [m[1], m[2]]));
const dominios = app.split('<div class="dominio-card"').slice(1).map(b => ({
  nombre: b.match(/dominio-title">([^<]+)/)[1].trim(),
  color: colores[b.match(/--dominio-color: var\(--(\w+)\)/)[1]],
  modulos: b.split('<a class="hab-card"').slice(1).map(m => {
    const id = m.match(/data-habilidad="([^"]+)"/)[1];
    const lista = leer(`STAR-${id}.html`).match(/const SITUACIONES\s*=\s*(\[[\s\S]*?\n\s*\]);/);
    assert(lista, 'Sin situaciones: ' + id);
    return {
      id, nombre: m.match(/hab-name">([^<]+)/)[1].trim(), desc: texto(m.match(/hab-desc">([^<]+)/)[1]),
      casos: new Function('return ' + lista[1])().map(c => ({ q: texto(c.q), si: texto(c.good), no: texto(c.bad), ...(c.fbOk && { bien: texto(c.fbOk), otra: texto(c.fbNo) }) })),
    };
  }),
}));

assert.equal(dominios.length, 8);
const modulos = dominios.flatMap(d => d.modulos);
assert.equal(modulos.length, fs.readdirSync(path.join(__dirname, '..')).filter(f => /^STAR-.*\.html$/.test(f)).length, 'Hay módulos de STAR fuera del 3D');
for (const d of dominios) assert(d.color, 'Sin color: ' + d.nombre);
for (const m of modulos) { assert(m.casos.length >= 10, m.id); for (const c of m.casos) assert(c.q && c.si && c.no && c.si !== c.no, m.id + JSON.stringify(c)); }
if (process.argv.includes('--cambios')) console.log(cambiados.join('\n'));
const raras = JSON.stringify(dominios).match(/\b(breaks?|engag\w+|rapport|feedback|networking|stakeholders?|multitasking|emails?|online|deadlines?|grounding|input|pitch|vos|querés|tenés|podés|hacés|sos)\b/gi);
assert(!raras, 'Revisar: ' + raras);
fs.writeFileSync(path.join(__dirname, 'datos.js'), '// Generado con importar.js: no editar a mano.\nconst DOMINIOS = ' + JSON.stringify(dominios, null, 1) + ';\n');
console.log(`Bien: ${dominios.length} dominios, ${modulos.length} módulos, ${modulos.reduce((n, m) => n + m.casos.length, 0)} situaciones, ${cambiados.length} textos adaptados`);
