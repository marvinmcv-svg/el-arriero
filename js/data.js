/* El Arriero · contenido del sitio, del asistente (ArrierIA) y del seed de la base de datos.
 * UMD: en el navegador define window.ARRIERO; en Node, module.exports.
 * Cada dato lleva su fuente. Lo que no es público NO está acá: ver README → "Falta confirmar".
 *   [CARTA]  https://elarrierobo.com/carta/        (actualizada 2026-10-07)
 *   [HOME]   https://elarrierobo.com/               (horarios, reservas)
 *   [HIST]   https://elarrierobo.com/historia/
 *   [RES]    https://elarrierobo.com/reservas/
 *   [IG]     https://www.instagram.com/elarriero.bo/ (bio)
 *   [PED]    https://elarrierobo.com/pedidos/       (carta delivery/para llevar, WhatsApp de pedidos)
 *   [UBI]    https://elarrierobo.com/ubicacion/     (dirección y coordenadas)
 *   [CON]    https://elarrierobo.com/contacto/      (teléfonos)
 *   [EVE]    https://elarrierobo.com/eventos/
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
      callCenter: "59178159300",                         // [HOME] [RES] (+591) 7815 9300: reservas (WhatsApp)
      ordersWhatsapp: "59177010006",                     // [PED] [CON] (+591) 7701 0006: pedidos "para despacho o retiro"
      landline: "+59133331694",                          // [CON] 3-331 694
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
      // [PED] "Haz clic para realizar tu pedido a través de WhatsApp para despacho o retiro." → delivery y para llevar.
      // El costo de envío no es público: se cotiza por WhatsApp.
      services: { reserva: true, pickup: true, delivery: true },
      // Medios de pago que el cliente puede indicar como preferencia (se confirma por WhatsApp).
      // Falta confirmar con el dueño (README → "Falta confirmar"): si alguno no aplica, sacalo; [] oculta la pregunta.
      payments: ["Efectivo", "QR", "Tarjeta"],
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
        { id: "fajitas", name: "Fajitas de carne o pollo", price: 94, desc: "Tortilla, pico de gallo, guacamole & frejol", deliveryOnly: true }, // [PED]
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

    // Fotos solo donde el caption del post nombra el plato.
    featured: [
      { ref: "asado-tira", tag: "Todos los días", img: "assets/ig/asado-de-tira", desc: "Nuestro asado de tira: el sabor de una tradición que se sirve todos los días.", src: "https://www.instagram.com/p/DfSzjpYs_ty/" },
      { ref: "provolone", tag: "Para empezar", img: "assets/ig/provoleta-tomate", desc: "Hay sabores que hablan por sí solos: provoleta al tomate.", src: "https://www.instagram.com/p/Db9L-LWEf0E/" },
      { ref: "salmon-parrilla", tag: "El otro lado de la parrilla", img: "assets/ig/salmon", desc: "Salmón en su punto justo.", src: "https://www.instagram.com/p/DdXTy8uFA3p/" },
      { ref: "empanada-criolla", tag: "Para abrir el apetito", img: "assets/ig/empanadas", desc: "Empanaditas de carne cortada a cuchillo, para dar paso a una buena comida.", src: "https://www.instagram.com/p/De1_V2tsDjX/" },
    ],
    // Foto por plato. Solo fotos de @elarriero.bo donde el caption nombra el plato o el plato es inequívoco:
    //   DZhugPhES05 ("Milanesa Napolitana, Rúcula, Strogonoff o Buffalo": las 4 recortadas), DZvNj2-xYUx (medio pollo al limón),
    //   DZc5eLbkYjl / DdXTy8uFA3p (salmón), Db9L-LWEf0E (provoleta al tomate), De1_V2tsDjX (empanadas), DfSzjpYs_ty (asado de tira),
    //   DfS1Y7jppcu (torta helada), DZK5w2_ETyD + Dec2BNFlO0g (vegetales salteados).
    photos: {
      "asado-tira": "assets/menu/asado-tira", "provolone": "assets/menu/provoleta", "salmon-parrilla": "assets/menu/salmon",
      "empanada-criolla": "assets/menu/empanada", "torta-helada": "assets/menu/torta-helada",
      "mila-napo-ternera": "assets/menu/mila-napolitana", "mila-napo-pollo": "assets/menu/mila-napolitana",
      "mila-rucula-ternera": "assets/menu/mila-rucula", "mila-rucula-pollo": "assets/menu/mila-rucula",
      "mila-stroganoff-ternera": "assets/menu/mila-stroganoff", "mila-stroganoff-pollo": "assets/menu/mila-stroganoff",
      "mila-buffalo-ternera": "assets/menu/mila-buffalo", "mila-buffalo-pollo": "assets/menu/mila-buffalo",
      "medio-pollo-limon": "assets/menu/pollo-limon", "vegetales-salteados": "assets/menu/vegetales",
    },
    // Carta de pedidos [PED]: lo que no figura ahí se sirve solo en el salón; dos precios cambian para llevar/delivery.
    takeaway: {
      dineInOnly: ["tuetano", "mollejas", "filet-coliflor", "bife-chorizo", "ojo-bife", "colita-cuadril", "entrana-limon", "baby-picana",
        "asado-tira", "matambre-roquefort", "matambre-napo", "trucha-diabla", "mousse-maracuya", "mini-viena", "helado-vainilla"],
      prices: { "mila-pollo": 108, "mila-ternera": 118 },
    },
    gallery: [
      { img: "assets/ig/salon-jardin", alt: "El salón con jardín interior", tall: true },
      { img: "assets/ig/terraza", alt: "La terraza de noche" },
      { img: "assets/ig/mesa-reservada", alt: "Mesa reservada con servilleta bordada AR" },
      { img: "assets/ig/servicio", alt: "Servicio de pan en la mesa", tall: true },
      { img: "assets/ig/cocina", alt: "La cocina en plena parrilla" },
      { img: "assets/ig/compartir", alt: "Platos al centro para compartir" },
      { img: "assets/ig/mesa-lista", alt: "Preparando la mesa", tall: true },
      { img: "assets/ig/equipo", alt: "Parte del equipo de El Arriero" },
      { img: "assets/ig/asado-vino", alt: "Asado de tira y una copa de tinto", tall: true },
      { img: "assets/ig/trago-terraza", alt: "Un trago en la terraza" },
      { img: "assets/ig/corte-servido", alt: "El punto justo, al primer corte", tall: true },
      { img: "assets/ig/milanesas-4", alt: "Milanesas napolitana, rúcula, strogonoff y buffalo" },
    ],
    bar: {
      title: "Bodega & barra",
      lede: "Toda buena carne debe ser acompañada con un buen vino. Tenemos una amplia bodega de vinos nacionales e internacionales y una barra de coctelería que destaca nuestros productos nacionales.", // [HIST]
      quote: "Una buena carne siempre acompañada de un buen vino.", // IG DeMvUkjDgA3
      sour: "Los clásicos también llevan nuestro sello: un buen singani sour, preparado y servido al estilo de El Arriero.", // IG DfS0I53BQ9b
      items: [
        { img: "assets/ig/singani-sour", title: "Singani sour", text: "El clásico boliviano, con el sello de la casa.", src: "https://www.instagram.com/p/DfS0I53BQ9b/" },
        { img: "assets/ig/bloody-mary", title: "Bloody Mary", text: "Intenso, equilibrado y perfecto para acompañar un buen momento.", src: "https://www.instagram.com/p/Daf-btuxdlU/" },
        { img: "assets/ig/coctel-barra", title: "Coctelería de barra", text: "Un buen cóctel, el ambiente indicado y el tiempo para disfrutar sin apuro.", src: "https://www.instagram.com/p/DaoNxyrFMsF/" },
        { img: "assets/ig/refrescantes", title: "Refrescantes", text: "Ligeras y hechas para acompañar la mesa.", src: "https://www.instagram.com/p/DZ7lTyiFBzp/" },
        { img: "assets/ig/tragos-mesa", title: "Para brindar", text: "Brindar, compartir y disfrutar sin mirar el reloj.", src: "https://www.instagram.com/p/DcPNiDjFP8U/" },
      ],
    },
    vacada: {
      title: "Vacada III", names: ["Akira", "Yara", "Nara"],  // IG DdKbzfvFBmu
      text: "Cada una tiene su propia historia. Una colección donde el arte, la tradición y la creatividad toman una nueva forma. Pedí el catálogo y conocelas a todas.",
      img: "assets/ig/vacada-iii", url: "https://www.instagram.com/p/DdKbzfvFBmu/",
    },

    // Una sola sede pública. Dirección NO publicada → falta confirmar.
    branches: [
      { id: "santa-cruz", name: "El Arriero · Santa Cruz", short: "Santa Cruz",
        whatsapp: "59177010006",            // pedidos [PED]
        reservations: "59178159300",        // reservas [RES]
        // [HOME] Lunes a viernes 11:30–23:00 · Sábado 11:30–22:00 · Domingo 11:30–21:00
        hours: { 0: ["11:30", "21:00"], 1: ["11:30", "23:00"], 2: ["11:30", "23:00"], 3: ["11:30", "23:00"],
                 4: ["11:30", "23:00"], 5: ["11:30", "23:00"], 6: ["11:30", "22:00"] },
        address: "Equipetrol, Av. San Martín esquina 4 Este, Santa Cruz de la Sierra", // [UBI]
        geo: { lat: -17.7677821, lng: -63.193576 },                                     // [UBI] enlace de Waze
        maps: "https://g.page/ElArrieroBolivia?share",                                  // [HOME]
        waze: "https://ul.waze.com/ul?ll=-17.76778210%2C-63.19357600&navigate=yes",
        plus: null },
    ],

    // IG DgNle2yDnzL (2026-11-26): "1er lugar en Mejor Restaurante de Carnes y Parrillas y Mejor Servicio, además de ser
    // reconocido por su Mejor Ambiente y como el 2do Mejor Restaurante de Bolivia."
    summum: {
      year: 2026,
      items: [
        { rank: "1º", title: "Mejor Restaurante de Carnes y Parrillas" },
        { rank: "1º", title: "Mejor Servicio" },
        { rank: "★", title: "Mejor Ambiente" },
        { rank: "2º", title: "Mejor Restaurante de Bolivia" },
      ],
      img: "assets/ig/summum-trofeos.webp", url: "https://www.instagram.com/p/DgNle2yDnzL/",
    },
    awards: [
      { year: 2026, name: "SUMMUM Bolivia · 1er lugar Carnes y Parrillas y Mejor Servicio", img: null, url: "https://www.instagram.com/p/DgNle2yDnzL/" },
      { year: 2026, name: "Homenaje Camaral · Cámara de Diputados de Bolivia", img: "assets/ig/homenaje-camaral.webp", url: "https://www.instagram.com/p/DdpMI6tBR4g/" }, // IG DdpMI6tBR4g
      { year: 2021, name: "Travellers' Choice · TripAdvisor", img: "assets/brand/travellers-choice-2021.png" },  // [HOME]
      { year: 2017, name: "Certificado de Excelencia · TripAdvisor", img: "assets/brand/tripadvisor-2017.png" },   // [HIST] [HOME]
    ],

    facts: [
      "El Arriero es una parrilla de Santa Cruz de la Sierra, Bolivia. Nació en 1989 en La Paz y luego se trasladó a Santa Cruz.",
      "Cada corte pasa por una rigurosa selección y un proceso de maduración.",
      "Dirección: Equipetrol, Av. San Martín esquina 4 Este, Santa Cruz de la Sierra (hay enlace a Google Maps y Waze).",
      "Horario: lunes a viernes 11:30 a 23:00; sábado 11:30 a 22:00; domingo 11:30 a 21:00.",
      "Reservas por WhatsApp o teléfono al +591 7815 9300, o por correo a reservas@elarrierobo.com.",
      "Pedidos para delivery o para retirar: WhatsApp +591 7701 0006. El costo de envío se cotiza por WhatsApp. Teléfono fijo: 3-331 694.",
      "La carta para llevar/delivery no incluye: tuétano, mollejas, filet de coliflor, bife de chorizo y ojo de bife (los Brangus sí), colita de cuadril, entraña, baby picaña, asado de tira, matambre al roquefort y a la napolitana, trucha a la diabla, mousse de maracuyá, mini viena y helado de vainilla: esos se disfrutan en el salón.",
      "Para llevar/delivery la milanesa de pollo cuesta Bs 108 y la de ternera Bs 118; las fajitas de carne o pollo (Bs 94) son solo para llevar/delivery.",
      "Eventos: atienden distintos tipos de eventos en sus diferentes ambientes; los menús para eventos se consultan con el equipo de reservas (+591 7815 9300, reservas@elarrierobo.com).",
      "En la barra hay singani sour, Bloody Mary, cócteles clásicos y tragos refrescantes; no hay carta de bebidas con precios publicada: se consulta en el salón o por WhatsApp.",
      "Para grupos de más de 12 personas hay que coordinar con el equipo de reservas (+591 7815 9300).",
      "Tienen una amplia bodega de vinos nacionales e internacionales y una barra de coctelería que destaca productos nacionales, como el singani sour.",
      "Desde 2018 TripAdvisor los distingue como la mejor parrilla de Santa Cruz de la Sierra; también tienen el Certificado de Excelencia y el Travellers' Choice 2021.",
      "En los premios SUMMUM Bolivia 2026, El Arriero ganó el 1er lugar como Mejor Restaurante de Carnes y Parrillas y Mejor Servicio, fue reconocido por su Mejor Ambiente y quedó 2do Mejor Restaurante de Bolivia.",
      "En 2026 recibieron un Homenaje Camaral de la Cámara de Diputados de Bolivia por su trayectoria y su aporte a la gastronomía y la cultura del país.",
      "Vacada III es la colección de arte de vacas de El Arriero (Akira, Yara y Nara); el catálogo se pide en el restaurante.",
      "Tienen terraza y un salón con jardín interior.",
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
        { year: "1989", text: "Abrimos en La Paz, como un sueño familiar." },
        { year: "2018", text: "TripAdvisor: mejor parrilla de Santa Cruz." },
        { year: "2026", text: "Homenaje Camaral de la Cámara de Diputados." },
        { year: "2026", text: "SUMMUM: Nº1 en Carnes y Parrillas y en Servicio." },
      ],
      quote: "El Arriero nunca fue solamente una parrilla. Es una historia de familia, de trabajo y de amor por lo nuestro.", // IG DdpMI6tBR4g
      img: "assets/ig/salon-jardin.webp",
    },

    jobs: null,
    reels: [
      { src: "assets/video/corte-a-punto", caption: "Distintos sabores y el cuidado en cada detalle.", url: "https://www.instagram.com/p/DcCVgVHBvx4/" },
      { src: "assets/video/vino", caption: "Una buena carne siempre acompañada de un buen vino.", url: "https://www.instagram.com/p/DeMvUkjDgA3/" },
      { src: "assets/video/mesa-servida", caption: "Cada visita empieza mucho antes del primer bocado.", url: "https://www.instagram.com/p/DbDyYdMhh4g/" },
      { src: "assets/video/plato-estrella", caption: "Hay platos que no duran mucho en la mesa.", url: "https://www.instagram.com/p/Df44r3VBJuu/" },
    ],
    feed: [
      { img: "assets/ig/summum-trofeos", url: "https://www.instagram.com/p/DgNle2yDnzL/", alt: "Premios SUMMUM Bolivia 2026" },
      { img: "assets/ig/cortes-madurados", url: "https://www.instagram.com/p/DfSxoWiOfqF/", alt: "Cortes seleccionados y madurados" },
      { img: "assets/ig/singani-sour", url: "https://www.instagram.com/p/DfS0I53BQ9b/", alt: "Singani sour al estilo El Arriero" },
      { img: "assets/ig/asado-punto", url: "https://www.instagram.com/p/DbTPMZhlDki/", alt: "El punto justo de una buena carne" },
      { img: "assets/ig/parrilla-mesa", url: "https://www.instagram.com/p/DeSN2NlpHdW/", alt: "El carácter de la parrilla" },
      { img: "assets/ig/tragos-mesa", url: "https://www.instagram.com/p/DcPNiDjFP8U/", alt: "Brindar y compartir sin mirar el reloj" },
      { img: "assets/ig/entradas", url: "https://www.instagram.com/p/DbLgz9ZlGI3/", alt: "Entradas para compartir" },
      { img: "assets/ig/postre-final", url: "https://www.instagram.com/p/Dc4QtzbB_hV/", alt: "Un final que siempre vale la pena" },
    ],
  };

  const KIND = { entradas: "main", ensaladas: "main", parrilla: "main", milanesas: "main", otras: "main", pescados: "main", postres: "dessert" };

  ARRIERO.catalog = function () {
    const out = {};
    for (const cat of ARRIERO.menu) {
      for (const it of cat.items) {
        out[it.id] = { id: it.id, name: it.name, price: it.price, kind: KIND[cat.id] || "main", cat: cat.id,
          size: null, desc: it.desc || "", veg: !!it.veg, hot: !!it.hot, occasional: !!it.occasional, deliveryOnly: !!it.deliveryOnly };
      }
    }
    for (const grp of ARRIERO.addons) {
      for (const it of grp.items) {
        out[it.id] = { id: it.id, name: it.name, price: it.price, kind: "side", cat: grp.id, size: null,
          desc: it.desc || "", veg: true, hot: false, occasional: false };
      }
    }
    for (const d of ARRIERO.drinks) out[d.id] = { id: d.id, name: d.name, price: d.price, kind: "drink", cat: "bebidas", size: null, desc: "", veg: true, hot: false, occasional: false };
    // precio de pedido (para llevar/delivery) y platos solo de salón
    const tk = ARRIERO.takeaway || { dineInOnly: [], prices: {} };
    for (const id of Object.keys(out)) {
      out[id].dineInOnly = tk.dineInOnly.includes(id);
      out[id].orderPrice = tk.prices[id] != null ? tk.prices[id] : out[id].price;
      out[id].photo = (ARRIERO.photos || {})[id] || null;
    }
    return out;
  };

  return ARRIERO;
});
