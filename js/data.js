/* El Arriero · contenido del sitio, del asistente (ArrierIA) y del seed de la base de datos.
 * UMD: en el navegador define window.ARRIERO; en Node, module.exports.
 * Cada dato lleva su fuente. Lo que no es público NO está acá: ver README → "Falta confirmar".
 *   [CARTA]  https://elarrierobo.com/carta/        (actualizada 2026-10-07)
 *   [HOME]   https://elarrierobo.com/               (horarios, reservas)
 *   [HIST]   https://elarrierobo.com/historia/
 *   [RES]    https://elarrierobo.com/reservas/
 *   [IG]     https://www.instagram.com/elarriero.bo/ (bio)
 */
(function (root, factory) {
  const data = factory();
  if (typeof module === "object" && module.exports) module.exports = data;
  else root.ARRIERO = data;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const ARRIERO = {
    brand: "El Arriero",
    slogan: "La carne siempre igual de buena",            // [HOME] titular · [IG] bio "Siempre igual de buena."
    tagline: "Carne finamente seleccionada & madurada",   // [IG] bio
    since: 1989,                                         // [IG] bio "Est. 1989" · [HOME]
    city: "Santa Cruz de la Sierra",                     // [HOME]
    config: {
      callCenter: "59178159300",                         // [HOME] [RES] (+591) 7815 9300, también WhatsApp
      email: "reservas@elarrierobo.com",                 // [HOME] [RES]
      instagram: "https://www.instagram.com/elarriero.bo/",
      facebook: "https://www.facebook.com/ElArrieroBolivia", // [HOME] meta article:publisher
      website: "https://elarrierobo.com/",
      timezone: "America/La_Paz",
      currency: "Bs",
      locale: "es-BO",
      phonePrefix: "591",
      phoneDigits: 8,
      bigGroup: 12,                                      // [RES] "reservas superiores a las 12 personas" → equipo de reservas
      // Servicios. Delivery NO es público → apagado hasta que el dueño lo confirme.
      // "Para llevar" está encendido como pre-pedido por WhatsApp: CONFIRMAR con el dueño (README).
      services: { reserva: true, pickup: true, delivery: false },
    },

    base: "cortes seleccionados y madurados, a la parrilla", // [HIST] "rigurosa selección de cada corte siguiendo un proceso de maduración"

    // ── Carta ─────────────────────────────────────────────────────────────── [CARTA]
    menu: [
      { id: "entradas", name: "Picadas y entradas", items: [
        { id: "empanada-criolla", name: "Empanada criolla", price: 6, desc: "Carne cortada a cuchillo", hot: true }, // IG De1_V2tsDjX
        { id: "chorizo", name: "Chorizo", price: 22, desc: "" },
        { id: "morcilla", name: "Morcilla", price: 16, desc: "" },
        { id: "matambrito-cerdo", name: "Matambrito de cerdo", price: 62, desc: "Salsa chimichurri" },
        { id: "rinones", name: "Riñones a la parrilla", price: 48, desc: "" },
        { id: "corazon", name: "Corazón a la parrilla", price: 48, desc: "" },
        { id: "mollejas", name: "Mollejas seleccionadas", price: 64, desc: "" },
        { id: "provolone", name: "Queso provolone", price: 62, desc: "Al orégano o al tomate", veg: true },
        { id: "chinchulines", name: "Chinchulines a la parrilla", price: 52, desc: "" },
        { id: "ubre", name: "Ubre a la parrilla", price: 48, desc: "" },
        { id: "tuetano", name: "Tuétano a la parrilla", price: 54, desc: "Salsa chimichurri" },
      ]},
      { id: "ensaladas", name: "Ensaladas y verduras", items: [
        { id: "carpaccio", name: "Carpaccio de ternera", price: 76, desc: "Rúcula, durazno & piñones" },
        { id: "cesar", name: "César", price: 52, desc: "" },
        { id: "cesar-pollo", name: "César con pollo", price: 64, desc: "" },
        { id: "cesar-salmon", name: "César con salmón", price: 82, desc: "" },
        { id: "filet-coliflor", name: "Filet de coliflor", price: 48, desc: "Zucchini, salsa de albahaca", veg: true },
        { id: "ensalada-rucula", name: "Ensalada de rúcula", price: 44, desc: "", veg: true },
        { id: "ensalada-kale", name: "Ensalada de kale", price: 54, desc: "Blue cheese, crutones & reducción de aceto balsámico", veg: true },
        { id: "mix-lechugas", name: "Mix de lechugas", price: 48, desc: "", veg: true },
        { id: "mix-lechugas-pollo", name: "Mix de lechugas con pollo", price: 58, desc: "" },
        { id: "mix-lechugas-salmon", name: "Mix de lechugas con salmón", price: 72, desc: "" },
        { id: "provoleta-rucula", name: "Provoleta con rúcula", price: 66, desc: "Morrones al olio", veg: true },
        { id: "vegetales-parrilla", name: "Vegetales a la parrilla", price: 62, desc: "", veg: true },
        { id: "zapallitos-roquefort", name: "Zapallitos al roquefort", price: 58, desc: "", veg: true },
      ]},
      { id: "parrilla", name: "Carnes a la parrilla", items: [
        { id: "bife-chorizo", name: "Bife de chorizo", price: 228, desc: "" },
        { id: "ojo-bife", name: "Ojo de bife", price: 238, desc: "" },
        { id: "punta-s", name: "Punta de S", price: 192, desc: "" },
        { id: "churrasco-filet", name: "Churrasco de filet", price: 184, desc: "" },
        { id: "medio-lomo", name: "Medio lomo en pieza", price: 298, desc: "" },
        { id: "colita-cuadril", name: "Colita de cuadril", price: 244, desc: "" },
        { id: "entrana-limon", name: "Entraña al limón", price: 172, desc: "Ocasionalmente", occasional: true },
        { id: "baby-picana", name: "Baby picaña", price: 208, desc: "Ocasionalmente", occasional: true },
        { id: "bife-chorizo-brangus", name: "Bife de chorizo Brangus", price: 184, desc: "Carne Brangus boliviana" }, // [HOME] sello Asociación Boliviana de Brangus
        { id: "ojo-bife-brangus", name: "Ojo de bife Brangus", price: 184, desc: "Carne Brangus boliviana" },
        { id: "asado-tira", name: "Asado de tira", price: 238, desc: "El sabor de una tradición que se sirve todos los días", hot: true }, // IG DfSzjpYs_ty
        { id: "baby-beef", name: "Baby beef", price: 292, desc: "" },
        { id: "tablita-arriero", name: "Tablita El Arriero", price: 256, desc: "Asado de tira, corte del día & chorizo", star: true },
      ]},
      { id: "milanesas", name: "Milanesas y matambres", items: [
        { id: "mila-napo-ternera", name: "Milanesa a la napolitana de ternera", price: 138, desc: "Queso, tomate fresco, salsa de la casa & orégano", hot: true }, // IG DfSzBgfMXc6
        { id: "mila-napo-pollo", name: "Milanesa a la napolitana de pollo", price: 132, desc: "Queso, tomate fresco, salsa de la casa & orégano" },
        { id: "mila-rucula-ternera", name: "Milanesa con rúcula de ternera", price: 148, desc: "Queso, rúcula & salsa de la casa" },
        { id: "mila-rucula-pollo", name: "Milanesa con rúcula de pollo", price: 138, desc: "Queso, rúcula & salsa de la casa" },
        { id: "mila-buffalo-ternera", name: "Milanesa con salsa buffalo de ternera", price: 138, desc: "Queso & salsa buffalo (picante)" },
        { id: "mila-buffalo-pollo", name: "Milanesa con salsa buffalo de pollo", price: 128, desc: "Queso & salsa buffalo (picante)" },
        { id: "mila-stroganoff-ternera", name: "Milanesa a la stroganoff de ternera", price: 148, desc: "Queso, salsa de la casa, champiñones & cebolla caramelizada" },
        { id: "mila-stroganoff-pollo", name: "Milanesa a la stroganoff de pollo", price: 138, desc: "Queso, salsa de la casa, champiñones & cebolla caramelizada" },
        { id: "mila-pollo", name: "Milanesa de pollo", price: 102, desc: "" },
        { id: "mila-ternera", name: "Milanesa de ternera", price: 112, desc: "" },
        { id: "matambre-parrilla", name: "Matambre a la parrilla", price: 112, desc: "" },
        { id: "matambre-roquefort", name: "Matambre al roquefort", price: 128, desc: "" },
        { id: "matambre-napo", name: "Matambre a la napolitana", price: 124, desc: "Queso, tomate fresco, salsa de la casa & orégano" },
      ]},
      { id: "otras", name: "Otras carnes", items: [
        { id: "medio-pollo-limon", name: "Medio pollo deshuesado al limón", price: 98, desc: "" },
        { id: "brochetas-pollo", name: "Brochetas de pollo", price: 98, desc: "" },
        { id: "brochetas-lomo", name: "Brochetas de lomo", price: 154, desc: "" },
        { id: "costillas-cerdo", name: "Costillas de cerdo", price: 114, desc: "" },
        { id: "costillas-bbq", name: "Costillas de cerdo con salsa barbacoa", price: 118, desc: "" },
      ]},
      { id: "pescados", name: "Pescados", items: [
        { id: "trucha-salmonada", name: "Trucha salmonada a la parrilla", price: 128, desc: "" },
        { id: "trucha-diabla", name: "Trucha a la diabla", price: 134, desc: "Chorrellana fina & locoto al vapor · ocasionalmente", occasional: true },
        { id: "salmon-parrilla", name: "Filet de salmón a la parrilla", price: 202, desc: "" },
        { id: "paiche-parrilla", name: "Filet de paiche a la parrilla", price: 102, desc: "" },
        { id: "mila-paiche", name: "Milanesa de paiche", price: 102, desc: "" },
      ]},
      { id: "postres", name: "Postres", items: [
        { id: "brownie-helado", name: "Brownie con helado de vainilla", price: 38, desc: "" },
        { id: "torta-helada", name: "Torta helada", price: 36, desc: "Siempre hay lugar para ella", hot: true }, // IG DfS1Y7jppcu
        { id: "flan-ddl", name: "Flan con dulce de leche", price: 36, desc: "" },
        { id: "mousse-maracuya", name: "Mousse de maracuyá", price: 36, desc: "" },
        { id: "pie-limon", name: "Pie de limón", price: 36, desc: "" },
        { id: "pie-manzana", name: "Pie de manzana", price: 40, desc: "" },
        { id: "mini-viena", name: "Mini viena", price: 28, desc: "" },
        { id: "helado-vainilla", name: "Helado de vainilla", price: 24, desc: "" },
      ]},
    ],

    // Guarniciones [CARTA "Para acompañar"]
    addons: [
      { id: "guarniciones", name: "Para acompañar", items: [
        { id: "papa-yuca", name: "Papa & yuca frita", price: 20, desc: "" },
        { id: "arroz-graneado", name: "Arroz graneado", price: 20, desc: "" },
        { id: "ensalada-mixta", name: "Ensalada mixta", price: 20, desc: "Lechuga, tomate & cebolla" },
        { id: "pure-papa", name: "Puré de papa", price: 22, desc: "" },
        { id: "arroz-queso", name: "Arroz con queso", price: 14, desc: "" },
        { id: "papa-provenzal", name: "Papa provenzal", price: 22, desc: "Salteadas en ajo & perejil" },
        { id: "vegetales-salteados", name: "Vegetales salteados", price: 56, desc: "Vegetales de temporada salteados al wok" },
      ]},
    ],

    // La carta web no publica bebidas con precio. El bar existe ([HIST] bodega + coctelería; IG DfS0I53BQ9b singani sour)
    drinks: [],
    weekly: [],     // no hay promos por día publicadas
    combos: [],     // no hay combos publicados
    special: null,  // no hay especial del mes publicado

    // Nuevo concepto del grupo, citado en la bio de IG ("Nuestro nuevo concepto: @caudilla.bo 🐎")
    sister: { name: "Caudilla", handle: "@caudilla.bo", url: "https://www.instagram.com/caudilla.bo/" },

    featured: [
      { ref: "tablita-arriero", tag: "La de la casa", desc: "Asado de tira, el corte del día y chorizo, en una sola tabla." },
      { ref: "asado-tira", tag: "Todos los días", desc: "El sabor de una tradición que se sirve todos los días." },
      { ref: "bife-chorizo-brangus", tag: "Brangus boliviano", desc: "Bife de chorizo de carne Brangus, con sello de la Asociación Boliviana de Brangus." },
    ],

    // Una sola sede pública. Dirección NO publicada → falta confirmar.
    branches: [
      { id: "santa-cruz", name: "El Arriero · Santa Cruz", short: "Santa Cruz",
        whatsapp: "59178159300",
        // [HOME] Lunes a viernes 11:30–23:00 · Sábado 11:30–22:00 · Domingo 11:30–21:00
        hours: { 0: ["11:30", "21:00"], 1: ["11:30", "23:00"], 2: ["11:30", "23:00"], 3: ["11:30", "23:00"],
                 4: ["11:30", "23:00"], 5: ["11:30", "23:00"], 6: ["11:30", "22:00"] },
        address: null, plus: null },
    ],

    awards: [
      { year: 2017, name: "Certificado de Excelencia · TripAdvisor", img: "assets/brand/tripadvisor-2017.png" },   // [HIST] [HOME]
      { year: 2021, name: "Travellers' Choice · TripAdvisor", img: "assets/brand/travellers-choice-2021.png" },  // [HOME]
      { year: 2026, name: "Reconocimiento a la excelencia gastronómica · SUMMUM Bolivia", img: null },          // IG DgNle2yDnzL (2026-11-26)
    ],

    facts: [
      "El Arriero es una parrilla de Santa Cruz de la Sierra, Bolivia. Nació en 1989 en La Paz y luego se trasladó a Santa Cruz.",
      "Cada corte pasa por una rigurosa selección y un proceso de maduración.",
      "Horario: lunes a viernes 11:30 a 23:00; sábado 11:30 a 22:00; domingo 11:30 a 21:00.",
      "Reservas por WhatsApp o teléfono al +591 7815 9300, o por correo a reservas@elarrierobo.com.",
      "Para grupos de más de 12 personas hay que coordinar con el equipo de reservas (+591 7815 9300).",
      "Tienen una amplia bodega de vinos nacionales e internacionales y una barra de coctelería que destaca productos nacionales, como el singani sour.",
      "Desde 2018 TripAdvisor los distingue como la mejor parrilla de Santa Cruz de la Sierra; también tienen el Certificado de Excelencia y el Travellers' Choice 2021.",
      "En noviembre de 2026 recibieron el reconocimiento a la excelencia gastronómica de SUMMUM Bolivia.",
      "Sirven carne Brangus boliviana (bife de chorizo y ojo de bife Brangus).",
      "Entraña al limón, baby picaña y trucha a la diabla salen ocasionalmente: conviene preguntar a la sucursal.",
      "Su nuevo concepto se llama Caudilla (@caudilla.bo en Instagram).",
    ],

    story: {
      eyebrow: "Desde 1989",
      title: "Más de 35 años de buena parrilla",
      paragraphs: [
        "Hace más de 30 años lo que creíamos un sueño comenzó a tomar forma: desde 1989, empezando en La Paz para luego trasladarnos a Santa Cruz de la Sierra. De a poco, pero con muchas ganas de dar a conocer el sabor de un buen corte de carne a la parrilla, con sello boliviano.", // [HOME]
        "Realizamos una rigurosa selección de cada corte siguiendo un proceso de maduración. Queremos que los bolivianos se identifiquen y que los extranjeros se sorprendan. Así mantenemos nuestro sello: en El Arriero, la carne siempre es igual de buena.", // [HIST]
      ],
      timeline: [
        { year: "1989", text: "Abrimos en La Paz." },
        { year: "2018", text: "TripAdvisor: mejor parrilla de Santa Cruz." },
        { year: "2026", text: "Excelencia gastronómica SUMMUM Bolivia." },
      ],
      img: "assets/img/salon.webp",
    },

    jobs: null,
    reels: [],   // pendiente: videos de IG (ver README)
    feed: [
      // Posts recientes de @elarriero.bo (sin imagen local: se muestran como tarjetas tipográficas)
      { url: "https://www.instagram.com/p/DgNle2yDnzL/", alt: "Celebramos el reconocimiento a la excelencia gastronómica de SUMMUM Bolivia." },
      { url: "https://www.instagram.com/p/DfS1Y7jppcu/", alt: "Siempre hay lugar para nuestra torta helada." },
      { url: "https://www.instagram.com/p/DfS0m_kgyQu/", alt: "La mesa está lista. Solo faltás vos." },
      { url: "https://www.instagram.com/p/Df44r3VBJuu/", alt: "Hay platos que no duran mucho en la mesa. Y este es uno de ellos." },
      { url: "https://www.instagram.com/p/DfS0I53BQ9b/", alt: "Los clásicos también llevan nuestro sello: un buen singani sour." },
      { url: "https://www.instagram.com/p/DfSzjpYs_ty/", alt: "Nuestro asado de tira: el sabor de una tradición que se sirve todos los días." },
      { url: "https://www.instagram.com/p/DfSzBgfMXc6/", alt: "Hay gustos que no se negocian, como una buena milanesa." },
      { url: "https://www.instagram.com/p/De1_V2tsDjX/", alt: "Empanaditas de carne, para abrir el apetito." },
    ],
  };

  const KIND = { entradas: "main", ensaladas: "main", parrilla: "main", milanesas: "main", otras: "main", pescados: "main", postres: "dessert" };

  ARRIERO.catalog = function () {
    const out = {};
    for (const cat of ARRIERO.menu) {
      for (const it of cat.items) {
        out[it.id] = { id: it.id, name: it.name, price: it.price, kind: KIND[cat.id] || "main", cat: cat.id,
          size: null, desc: it.desc || "", veg: !!it.veg, hot: !!it.hot, occasional: !!it.occasional };
      }
    }
    for (const grp of ARRIERO.addons) {
      for (const it of grp.items) {
        out[it.id] = { id: it.id, name: it.name, price: it.price, kind: "side", cat: grp.id, size: null,
          desc: it.desc || "", veg: true, hot: false, occasional: false };
      }
    }
    for (const d of ARRIERO.drinks) out[d.id] = { id: d.id, name: d.name, price: d.price, kind: "drink", cat: "bebidas", size: null, desc: "", veg: true, hot: false, occasional: false };
    return out;
  };

  return ARRIERO;
});
