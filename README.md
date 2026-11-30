# El Arriero · sitio, ArrierIA y backoffice

Sitio de **El Arriero**, parrilla de Santa Cruz de la Sierra desde 1989 (“La carne siempre igual de buena”).
Incluye la carta completa, reservas y pedidos para llevar por WhatsApp, el asistente con IA **ArrierIA** (texto y voz),
seguimiento de pedidos en vivo y un backoffice para el equipo.

## Stack

- Sitio estático sin build: `index.html`, `css/styles.css`, `js/*.js` (JavaScript puro).
- Funciones serverless de Vercel en `api/` para ArrierIA (Node ≥ 20).
- Supabase (Postgres + Auth + Realtime) para pedidos, clientes, sucursales, equipo y auditoría.
- Fuentes: Cinzel (títulos, cercana al logotipo) + DM Sans (texto).
- Paleta tomada de los píxeles del logo de la vaca (ver el encabezado de `css/styles.css`).

## Qué hay

| Ruta | Qué es |
|---|---|
| `/` | Inicio: carrusel de destacados, “¿Mesa o para llevar?”, distinciones, reservas, carta, parrilla, embudo de WhatsApp en 4 pasos, horarios en vivo, historia, Instagram |
| `/seguimiento/?t=<token>` | Seguí tu pedido: estado en vivo (se actualiza cada 15 s) |
| `/admin` | Backoffice: tablero de pedidos en vivo, nuevo pedido, clientes, sucursal, agotados, carta, reportes, equipo, auditoría |
| `/api/arrieria` | Endpoint del asistente (NDJSON) |

**Todo el contenido sale de `js/data.js`**: carta, precios, horarios, contacto e historia. El sitio, las herramientas de ArrierIA y el
seed de la base leen el mismo `catalog()` con los mismos ids, así que nunca discrepan. Cada dato tiene un comentario con su fuente.

## ArrierIA

ArrierIA lleva al cliente de “tengo hambre” a una reserva o un pedido confirmado. El modelo **propone**; el código **decide**:
`api/_tools.js` busca en la carta, arma el pedido, valida horarios y teléfonos y calcula todos los totales. El modelo nunca calcula un precio.

- **Reservas**: día, hora (validada contra el horario de ese día), personas, ocasión. Más de 12 personas → equipo de reservas.
- **Para llevar**: pedido + hora de retiro; queda registrado en Supabase con código `EA-XXXXX` y link de seguimiento.
- **Lo de siempre**: recuerda los últimos 3 pedidos del dispositivo (🥩 = “lo de siempre”).
- **Confirmación del lado del servidor**: el pedido solo se envía cuando el cliente dice “sí” al resumen. Si el modelo intenta enviarlo antes, se bloquea.
- **Voz**: dictado y lectura en voz alta (Web Speech API), modo manos libres, tocar el micro interrumpe.
- Sin clave configurada, el chat muestra “Estoy preparándome 🛠️” y el resto del sitio funciona igual.

Eventos que manda el servidor (una línea JSON cada uno): `text`, `cart`, `options`, `readback`, `order`, `track`, `handoff`, `location`, `state`, `error`.

### Variables de entorno (Vercel → Project → Settings → Environment Variables, después redeploy)

| Variable | Para qué |
|---|---|
| `ANTHROPIC_API_KEY` | Clave de Claude (proveedor por defecto) |
| `ARRIERIA_MODEL` / `ARRIERIA_VOICE_MODEL` | Opcionales. Por defecto `claude-sonnet-5-5` (texto) y `claude-haiku-5-5` (voz) |
| `NVIDIA_API_KEY` | Alternativa: NVIDIA NIM |
| `ARRIERIA_NVIDIA_MODEL` | Opcional, modelo NIM con tool calling |
| `ARRIERIA_PROVIDER` | Opcional: fuerza `anthropic` o `nvidia` |

Con `claude-sonnet-5-5`, si el modelo rechaza una consulta, la API reintenta automáticamente con un modelo de respaldo (`fallbacks: "default"`).

### Enseñarle palabras nuevas

Cuando ArrierIA no encuentra algo, los logs de Vercel muestran `{"evt":"arrieria_miss","text":"…"}`.
Agregá la palabra a `SYNONYMS` en `api/_tools.js` (p. ej. `"vacío": ["matambre"]`) y un caso en `tests/tools.test.js`.

## Backend (Supabase)

1. Creá un proyecto en la región más cercana (São Paulo, `sa-east-1`).
2. SQL Editor → ejecutá en orden `supabase/migrations/001_core_schema.sql`, `002_ops_security_rpcs.sql`, `003_rpcs.sql` y luego `supabase/seed.sql`.
3. Primer dueño: Authentication → Users → *Add user* (auto-confirm), y después la consulta que está al final de `supabase/seed.sql`.
4. Copiá la URL del proyecto y la clave **publishable** en `js/config.js`. La clave *service-role* no se usa nunca.
5. Configuración recomendada: Auth → **desactivar** “Allow new users to sign up”; **activar** la protección de contraseñas filtradas;
   correr los *Security* y *Performance Advisors* y resolver cada aviso.

**Seguridad.** RLS en todas las tablas. El público (clave publishable) solo puede *crear* un pedido (`place_order`) y *seguirlo* con su token
(`track_order`, que muestra solo el primer nombre, sin teléfono ni dirección). La base **vuelve a calcular el precio** de cada pedido desde `menu_items`:
nunca confía en un precio que mande el navegador. Estado y precios solo cambian por RPC; el personal solo edita columnas operativas.

**Roles.** Dueño y administrador: todo. Encargado: su sucursal, puede volver atrás, reabrir y cancelar pedidos en preparación. Caja: pedidos,
clientes, nuevo pedido, agotados, reportes. Parrilla/cocina: solo confirmar → preparación → parrilla → listo, y agotados. Repartidor: en camino / entregado.

**Pruebas en vivo**: `node tests/backend.e2e.js <correoDueño> <claveDueño> <correoEncargado> <claveEncargado> <correoCocina> <claveCocina>`
(crea pedidos de prueba y los cancela al final).

### Mantener los precios sincronizados

El sitio muestra `js/data.js`; la base cobra `menu_items`. Al cambiar un precio, cambialo en los dos lados:
editá `js/data.js` y corré `npm run seed` para regenerar `supabase/seed.sql`, y ejecutalo en Supabase (o editalo en `/admin → Carta`
y copiá el cambio a `js/data.js`). Lo mismo para los horarios (`/admin → Sucursal` y `branches[].hours`).

## Embudo de WhatsApp

1. Qué necesitás: reservar mesa / para llevar / delivery / consulta. 2. Detalles. 3. Tus datos (WhatsApp validado). 4. Revisar y enviar.

- **Reservas a toques**: los próximos 7 días como botones (días cerrados desactivados), horarios libres de ese día cada 30 min
  agrupados en almuerzo y cena (hasta una hora antes del cierre; hoy, solo desde dentro de 30 min), personas con − / +.
  Sigue habiendo campos de fecha y hora para elegir otra.
- **Código en cada mensaje**: `R-XXXX` para reservas, `EA-XXXXX` para pedidos registrados en la base y `W-XXXX` si la base no respondió.
  El equipo lo busca en el chat; el cliente lo ve en la pantalla de confirmación.
- **Mensaje con formato de WhatsApp** (`*negrita*` en cada dato) para leerlo de un vistazo. La vista previa del teléfono muestra el mensaje real.
- **Pedidos**: “Lo de siempre” repite el último pedido del dispositivo; si hay un plato sin guarnición sugiere una; cantidades editables en el paso;
  hora de retiro/entrega en botones cada 15 min (“lo antes posible” solo con la sucursal abierta); medio de pago preferido y “¿con cuánto pagás?”
  (van al mensaje y a las notas del pedido). Los medios se configuran en `config.payments` de `js/data.js` (`[]` oculta la pregunta).
- **Confirmación**: qué sigue (y si está cerrado, cuándo respondemos), botón de WhatsApp por si no se abrió, “Agregar al calendario” (.ics)
  para reservas, seguimiento para pedidos, copiar el mensaje y el teléfono por si no tiene WhatsApp.
- El borrador (datos, fecha, hora, personas…) se guarda en la sesión: si recarga la página no pierde lo que cargó.
Para llevar: primero se registra el pedido con `place_order` (idempotente), y el mensaje de WhatsApp sale con el código y el link de seguimiento.
**Si la base no responde, WhatsApp se abre igual**: el restaurante nunca pierde un pedido. Los mensajes van al número de la sucursal elegida
(`branches[].whatsapp`); hoy hay una sola sucursal publicada.

## Correr localmente

```bash
npm install
npm test            # 27 pruebas de las herramientas de ArrierIA
npx playwright test --trace off   # 36 pruebas del sitio (escritorio y móvil)
npx vercel dev      # sitio + /api/arrieria en http://localhost:3000
```

## Dominio y vista previa al compartir

El sitio está publicado en **https://el-arriero-chi.vercel.app** (Vercel, rama de producción `claude/keen-mccarthy-cb8yor`).
`elarrierobo.com` todavía es el sitio WordPress del restaurante. La vista previa de WhatsApp/Facebook (`og:image`) tiene que ser una URL
absoluta **del mismo dominio que se comparte**: si el sitio se muda, cambiá `https://el-arriero-chi.vercel.app` en el `<head>` de `index.html`
(canonical, `og:url`, `og:image`, `twitter:image`) y en el JSON-LD. Los links de seguimiento usan el dominio actual (`siteUrl` vacío en `js/config.js`).
WhatsApp guarda la vista previa en caché: para probar un cambio, compartí el link con algo nuevo al final (p. ej. `/?v=3`).

## Actualizar contenido

- Carta, precios, horarios, historia, distinciones: `js/data.js` (con la fuente en un comentario).
- Banners del inicio: están en `index.html` (los precios deben coincidir con `data.js`).
- Fotos y videos: `assets/ig/`, `assets/hero/` y `assets/video/`, descargados de los posts de @elarriero.bo (cada uno referenciado a su post en `js/data.js`).
  Una foto solo se asocia a un plato cuando el caption del post nombra ese plato (`featured`, `photos`).

## Falta confirmar con el dueño

Estos datos no son públicos, así que **no están en el sitio ni en el asistente**:

- **Dirección exacta** de la sucursal (y Plus Code): `branches[0].address` / `plus` en `js/data.js` y `/admin → Sucursal`.
- **¿Hay pedidos para llevar por WhatsApp?** Está activado como pre-pedido (`config.services.pickup`). Si no, ponelo en `false`.
- **Delivery**: apagado. Si lo tienen: `services.delivery = true`, costo de envío y zonas.
- **Medios de pago** aceptados (el sistema trae efectivo, QR, tarjeta, otro). El embudo hoy ofrece efectivo, QR y tarjeta como preferencia: ajustá `config.payments`.
- **Carta de bebidas y vinos con precios** (la carta web no los publica).
- **Alérgenos** de cada plato. ArrierIA siempre pide consultar a la sucursal.
- **Datos de factura** (NIT / razón social) si los quieren pedir en línea.
- **Fotos de los cortes premium** (Tablita El Arriero, bife de chorizo, ojo de bife, Brangus): no hay un post que los nombre,
  así que hoy aparecen sin foto en la carta. Con una foto por corte se suman a `photos` en `js/data.js`.
- **Año de llegada a Santa Cruz** para la línea de tiempo.
