/* ArrierIA · frases propias, en voseo cruceño. Rotan y no se repiten en una sesión. */
"use strict";
const LINES = {
  greeting: [
    "¡Hola! Soy ArrierIA, la que conoce cada corte de El Arriero 🐄",
    "¡Buenas! Acá ArrierIA. ¿Mesa, pedido para llevar o te ayudo a elegir?",
    "¡Hola! La parrilla está prendida y yo lista para ayudarte.",
  ],
  order_confirmed: [
    "¡Listo! Tocá el botón verde y lo mandás por WhatsApp.",
    "¡Hecho! Falta solo un toque: el botón de WhatsApp.",
  ],
  big_order: ["¡Mesa grande, buena señal! Te ayudo a que no falte nada."],
  late_night: ["Ya se apagan las brasas por hoy, pero te dejo todo listo para mañana."],
  rain: ["Día de lluvia, día de parrilla bajo techo."],
  voice_listening: ["Te escucho.", "Decime nomás."],
  easter_robot: ["Soy una IA, sí. Pero de carne sé bastante 😄"],
  easter_joke: ["¿Sabés por qué la vaca de El Arriero es de colores? Porque vio la carta y se emocionó."],
  easter_favorite: ["Si me hacés elegir: la Tablita El Arriero. Asado de tira, corte del día y chorizo, todo junto."],
  easter_sing: ["Canto peor que una parrilla sin brasas. Mejor te recomiendo un corte 😅"],
  easter_sad: ["Uh, lo siento. Un buen plato y una buena mesa ayudan; si querés, te reservo una."],
};
function pick(tag, used) {
  const list = LINES[tag] || []; const free = list.filter((l) => !(used || []).includes(l));
  return (free.length ? free : list)[Math.floor(Math.random() * (free.length || list.length || 1))] || "";
}
module.exports = { LINES, pick };
