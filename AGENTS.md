# Las 3B — guía para agentes de IA

Este archivo lo leen Claude Code, opencode, Codex, Cursor y cualquier agente compatible con `AGENTS.md`. Es la única fuente de instrucciones para agentes: `CLAUDE.md` solo lo importa.

Directorio de servicios y oficios en Bogotá: el comprador busca por servicio y localidad y contacta al proveedor directo por WhatsApp. Gratis, sin comisiones. Las 3B es un **portal de contacto**, no intermediario de pagos ni garante del servicio.

Dueño: Sebastián Zapateiro. Responde en español, conciso. Analiza y muestra hallazgos antes de cambios grandes; confirma alcance antes de entregas largas.

## Cómo trabajar en este repo

1. **Lee en este orden** antes de tocar código:
   - Este archivo (reglas y estado).
   - [`docs/06-plan.md`](docs/06-plan.md): backlog con cada tarea, sus archivos, mockup, reglas y criterios de aceptación. **La siguiente tarea es la primera sin marcar.**
   - [`docs/02-casos-de-uso.md`](docs/02-casos-de-uso.md) si la tarea toca reglas de negocio.
   - El mockup de la pantalla en [`docs/mockups/`](docs/mockups/README.md).
2. **Antes de escribir**, revisa el código vecino y copia su estilo (nombres en español, comentario de cabecera con módulo y RF/CU, funciones pequeñas).
3. **Al terminar** una tarea:
   - `pnpm typecheck`, `pnpm test` (vitest, solo lógica pura en `apps/web/src/**/*.test.ts`) y `pnpm build` sin errores (no hay lint todavía).
   - Prueba la pantalla con `pnpm dev` cuando aplique.
   - Marca la tarea en `docs/06-plan.md` y actualiza la sección **Estado** de este archivo.
   - Si cambió la arquitectura (servicios, tablas, flujos de seguridad), actualiza el diagrama en `docs/07-diagramas.md` y corre `pnpm docs:diagramas`.
   - Commit pequeño en español (ver Convenciones). No hagas push ni merge a `main` sin que el dueño lo pida.
4. **Si algo no está decidido** (marcado como *Propuesta* en los docs o ausente), constrúyelo como parámetro en la tabla `configuracion` o pregunta; no inventes reglas de negocio.

Fuente de verdad del negocio: Drive del proyecto (enlace en `docs/README.md`). El Drive todavía dice "BBB Bogotá" / `bbbbogota.com`: el nombre vigente es **LasTresB** (antes «Las 3B» en algunos textos) y el dominio **lastresb.com.co**.

## Stack

- Monorepo **pnpm 10 + Turborepo**, Node 22 (`.nvmrc`). Rama de trabajo: `develop`; producción: `main`.
- `apps/web`: **Next.js 16** (App Router, TypeScript, Tailwind 4, alias `@/*` → `src/*`). Público + `/admin` + `/api/v1` + `/api/auth`.
- `packages/db`: **Drizzle ORM** sobre **Postgres 17 en el VPS** (antes Supabase), `casing: "snake_case"`, driver **node-postgres (`pg`)**, no postgres.js: con el pooler de Supabase, postgres.js entrevera consultas («invalid frontend message type») y se cuelgan. SQL a mano con `consultar<T>(sql`…`)` de `@las3b/db` (devuelve filas con fechas como `Date`; `db.execute` las devuelve como texto). Migraciones en `packages/db/drizzle/`.
- Auth: **Better Auth** (correo + clave, Google, 2FA TOTP para backoffice). Config: `apps/web/src/lib/auth.ts`, cliente en `lib/auth-client.ts`.
- `packages/shared`: marca, localidades, categorías, `slugSchema`, `enlaceWhatsApp`, `PARAMETROS`, días hábiles. Lo usarán web y Expo (sin dependencias de Node).
- Storage: **Supabase Storage**, buckets `privado` (documentos, sin políticas: solo el servidor con service role) y `publico` (fotos). Probados el 29 oct 2026.
- Cifrado: `packages/db/src/cifrado.ts` (AES-256-GCM + huella HMAC, clave `DOCUMENTOS_CLAVE`). Solo servidor.
- `apps/mobile`: reservado para Expo (fase 2). **No crear todavía.**

## Mapa del código

```
apps/web/src/
  proxy.ts                 Sesión + consentimiento en zonas privadas (Next 16 «proxy», runtime Node.js)
  app/
    page.tsx               Home
    ingreso/               Ingreso y registro únicos (cliente o proveedor); /ingresar y /registro redirigen aquí (301)
    (cuenta)/              /recuperar, /nueva-clave (también invitaciones), /consentimiento
    consentimiento/        Aceptación obligatoria para quien no tiene consentimiento vigente (Google, invitados)
    cuenta/                Mi cuenta, actividad, privacidad
    buscar/                P2 resultados
    [slug]/                P7 portafolio, calificar (P5), OG por proveedor
    servicios/, categorias/, localidades/, guias/   Páginas SEO por oficio y localidad
    proveedores/registro/  P3 crea el borrador y redirige a /panel (page.tsx, no route handler: la Server Action de Google no seguía el 307; enlaces con prefetch={false})
    panel/                 Panel del proveedor: alta (todo el perfil en una página con autoguardado, solo en borrador), tareas del alta en el Resumen, perfil (+ datos del negocio en borrador), servicios, reseñas, verificación (+ identidad en borrador); confirmar (acepta términos y envía a revisión)
    reclamos/, reportar/   Formularios públicos (CU-10/11, reportes)
    terminos/, terminos-proveedores/, privacidad/, cookies/, resenas/, retiro-de-contenido/   Legales
    admin/ingresar/        Ingreso del equipo: clave + 2FA (QR la primera vez)
    admin/(panel)/         B1–B8: tablero, aprobaciones, proveedores/[id], proveedores/nuevo, moderacion,
                           usuarios (crear, roles, suspender), catalogo, cumplimiento, auditoria
    api/auth/[...all]      Better Auth
    admin/documentos/[id]  Abre un documento privado: auditoría + redirección a URL firmada
    api/v1/                health, yo, yo/alta (autoguardado del alta), yo/documentos (+ /subida), admin/proveedores/[id]/documentos (+ /subida), contactos (+ /ir: registra clic y redirige a wa.me), consentimientos, politicas
  lib/                     Lógica de negocio (regla 7): alta-proveedor (borrador y tareas del alta), alta-autoguardado y alta-campos (alta de una página), indexacion, ficha-seo y sitemap-construir (qué se indexa), analitica-eventos, demo-listado (muestra, solo desarrollo), documentos (requisitos, subida, apertura), almacenamiento (Storage REST), invitaciones (enlace de clave, estado, WhatsApp), busqueda, portafolio(-completo), resenas, panel, admin,
                           moderacion, cumplimiento, auditoria(-consulta), parametros, verificacion (guardia backoffice),
                           consentimientos, correo (Resend o consola), seo, seo-servicios, publicacion, guias, faqs
  components/              UI pública; components/admin/ para el backoffice
packages/db/src/
  schema/                  auth, catalogo, proveedores, contacto, cumplimiento
  cifrado.ts               cifrar, descifrar, huella, protegerDocumento
  seed.ts                  Localidades, insignias, taxonomía y sinónimos
  admin-crear.ts           pnpm admin:crear <correo>
  cifrar-documentos.ts     pnpm db:cifrar-documentos [--aplicar]
packages/shared/src/       marca, localidades, categorias, slug, whatsapp, parametros, habiles, politicas, motivos
docs/                      Visión, requerimientos, casos de uso, arquitectura, legal, marca, plan, mockups
```

## Comandos

```bash
pnpm dev                    # web en http://localhost:3000
pnpm typecheck
pnpm test                   # vitest (lógica pura: códigos, mensajes de WhatsApp, ubicación)
pnpm build                  # usa --force si cambiaste variables de entorno (Turborepo cachea el build)
pnpm db:generate            # nueva migración tras cambiar packages/db/src/schema/*
pnpm db:migrate             # aplica migraciones a DATABASE_URL
pnpm db:seed                # localidades, insignias, taxonomía (idempotente)
pnpm db:studio
pnpm usuarios [rol|texto]   # lista las cuentas (solo lectura)
pnpm admin:crear <correo>   # rol admin a una cuenta existente (primer admin)
pnpm db:cifrar-documentos   # cuenta documentos en texto plano; --aplicar los cifra
pnpm docs:diagramas         # SVG de docs/diagramas/ desde docs/07-diagramas.md (usa el Chrome instalado)
```

## Entorno (problemas ya resueltos)

- Variables en **`.env` (raíz)** y **`apps/web/.env.local`**, mismo contenido. Plantilla: `.env.example` (solo nombres, **nunca valores reales**). Nunca leas ni copies valores reales de `.env` o `vercel.txt` a otros archivos, commits o mensajes. Next solo lee `apps/web/.env.local`; los scripts de `packages/db` leen el `.env` de la raíz.
- Variables nuevas: declararlas también en `globalEnv` de `turbo.json`.
- **La base es la de producción en el VPS** y no tiene puerto público. En local, `DATABASE_URL` va por túnel SSH: `postgresql://lastresb:…@127.0.0.1:5433/lastresb`. Abre el túnel con `ssh -fN lastresb-db` antes de `pnpm dev` o `pnpm db:*` (sin túnel: `ECONNREFUSED 127.0.0.1:5433`). **Todo lo que hagas en local escribe en producción**; `db:migrate` y `db:seed` también. Ver `infra/vps/README.md`.
- Claves con símbolos deben ir codificadas en la URL.
- `drizzle-kit migrate` no muestra errores de conexión; los avisos `NOTICE ... already exists, skipping` son normales.
- `next/font/google` necesita internet en el build.
- **No corras `pnpm build` con `pnpm dev` abierto:** comparten `apps/web/.next` y el servidor de desarrollo queda dañado (botones y acciones que «no hacen nada»). Si pasó: detén `pnpm dev`, borra `apps/web/.next` y vuelve a arrancarlo.
- Sin `RESEND_API_KEY`: los enlaces de verificación, recuperación e invitación salen en la consola de `pnpm dev`.
- **Next 16:** el archivo es `src/proxy.ts` (no `middleware.ts`). `middleware.ts` corre en Edge, donde el driver de Postgres no conecta («Failed to get session»).
- Sin `BETTER_AUTH_SECRET` Better Auth usa una clave pública por defecto: el build lo avisa con «default secret».
- En el VPS la web y la base están en el mismo servidor (latencia ~0). Better Auth usa `cookieCache` (5 min): cambios al usuario hechos con SQL directo no se ven en `getSession` hasta que vence; para datos que el usuario edita usa `auth.api.updateUser`.
- En el contenedor Next corre con `HOSTNAME=0.0.0.0`: en route handlers `request.url` sale como `https://0.0.0.0:3000/…`. Para redirigir usa `redirigir()` / `origenPublico()` de `lib/redireccion.ts`, nunca `new URL(ruta, request.url)`.
- Postgres del VPS admite 60 conexiones; la app usa un pool de 3 (`DB_POOL_MAX`) y el build 1.

## Estado

**Hecho (hasta 29 oct 2026)**
- Esquema completo (~40 tablas). Migraciones `0000`–`0010` aplicadas en Supabase (1 nov 2026). `0003_auditoria_solo_insercion` (disparador) y `0010_extensiones_busqueda`: `unaccent` y `pg_trgm` en el esquema `extensions`, `f_unaccent()` inmutable, índices trigram sobre `f_unaccent(lower(...))` que usa `lib/busqueda.ts`, y sin UPDATE/DELETE/TRUNCATE sobre `auditoria` para ningún rol. Portable a un Postgres propio.
- Semillas: 20 localidades, insignias, taxonomía por oficios con sinónimos, festivos de Colombia.
- Público: home, `/buscar`, `/[slug]` con diseño completo y OG, contacto `/api/v1/contactos/ir`, reseñas (`/[slug]/calificar`), SEO por oficio y localidad, guías, legales, `/reclamos`, `/reportar`.
- Cuenta: registro, ingreso, recuperación, Google, consentimiento obligatorio, Mi cuenta. Correo con Resend (o consola).
- Proveedor: alta dentro del panel (2 nov 2026): al elegir «proveedor» se crea el borrador y entra a `/panel`, que lista las tareas pendientes hasta enviar a revisión (`lib/alta-proveedor.ts`). Documento cifrado con AES-256-GCM + huella. Carga de documentos al bucket `privado` (URL firmada + validación de tipo real) en el alta y en el panel; el equipo los abre por `/admin/documentos/[id]` con auditoría.
- Backoffice B1–B8 con rol + 2FA (QR al configurar; `/ingreso` también pide el código; códigos de respaldo utilizables; sesión del equipo de 8 h por `sesion_backoffice_h`; «confiar en este equipo» 8 h; 2FA obligatorio para admin y configurable para verificador y moderador en `/admin/usuarios`), creación de usuarios con invitación por correo, cambio de clave de una cuenta por un admin (`lib/claves.ts`: cierra sesiones, anula invitaciones y avisa por correo), auditoría de solo inserción, parámetros en `configuracion`.
- **Despliegue continuo (2 nov 2026):** push a `main` → GitHub Actions → `/opt/lastresb/desplegar.sh` en el VPS (con vuelta atrás si no responde). Migraciones a mano antes del merge: antes de pasar `develop` a `main`, comprobar que producción tiene las migraciones nuevas (p. ej. contar `drizzle.__drizzle_migrations`); el código que lee una columna nueva rompe el sitio si la migración falta. Ver `infra/vps/README.md` § Despliegue continuo.
- **Producción en VPS Hostinger desde el 1 nov 2026:** `https://www.lastresb.com.co` (Docker: Postgres 17 + web standalone; nginx + certbot en el host; respaldo diario). La base ya **no** es Supabase; Storage sí sigue en Supabase. Ver `infra/vps/README.md`. Vercel queda fuera.
- **Eliminar cuenta (3 nov 2026, CU-27):** admin en `/admin/usuarios`, confirma con el correo (`lib/eliminar-cuenta.ts`). Sin historial se borra con sus archivos; con historial se bloquea (`eliminado_en`, `conservar_hasta` por `conservacion_eliminados_anios`), perfil oculto y reseñas anónimas. `auth.ts` no crea sesión para cuentas eliminadas ni suspendidas.
- **Registro solo de proveedores (5 nov 2026):** `/ingreso` es ingreso y registro de proveedores (nombre, correo, WhatsApp, clave y 1 a 3 oficios); crea el perfil y lleva a crear servicios. El cliente solo se registra al calificar (`destino` `/…/calificar`) y deja nombre y WhatsApp al contactar. Franja «Completa tu perfil» en el panel hasta que no falte ningún paso. Botón flotante de ayuda para proveedores (`components/ayuda/`, `solicitudes_ayuda_inscripcion`, `/admin/solicitudes-ayuda`; migración `0018` aplicada el 5 nov 2026), conteo de clics (`ClicsAnalitica`, `NEXT_PUBLIC_GTM_ID`) y `/proveedores` (reemplaza `/buscar` y `/categorias`).
- **Servicios, dirección y alta asistida (6 nov 2026):** el servicio se elige por oficio con un menú (`serviciosSugeridos`) más «Otro»; la dirección de página se genera con el nombre (`/nombre/oficio` es la URL pública); en el alta asistida las localidades van en 3 columnas con «Todo Bogotá» (`components/admin/OfreceYDonde.tsx`); `/proveedores` tiene vista por servicios (entrada) y por proveedores. Detalle y pendientes en `docs/06-plan.md` (ítem 6, «Seguimiento de cambios»).
- **Edición por el admin, WhatsApp y presentación (6 nov 2026):** el administrador edita todos los datos de un proveedor en cualquier estado (`editarTodoComoAdmin`; el proveedor solo recibe un aviso de qué cambió); todo WhatsApp se guarda como `+57XXXXXXXXXX` y se escribe sin el 57 (`CampoWhatsapp`); la presentación admite 1000 caracteres. Migración `0019` aplicada el 6 nov 2026.
- **Redes sociales y fotos de trabajos (6 nov 2026):** el proveedor agrega Instagram, Facebook, TikTok, YouTube y sitio web (`packages/shared/src/redes.ts`, columna `redes_sociales`) y se ven en su página; las fotos de trabajos se suben en `/panel/fotos` y el equipo también puede subirlas desde la ficha. Migración `0020` aplicada el 6 nov 2026 (en producción hay 22 migraciones registradas, hasta `0020`); desplegado en `main` (`c040fbf`).
- **SEO (6 nov 2026):** `lib/seo.ts` (`meta`, JSON-LD), sitemap, robots y `llms.txt` al día con `/proveedores`; `lib/seo-oficios.test.ts` exige a cada oficio título ≤ 60, descripción 120–155, ≥ 3 búsquedas relacionadas y slugs únicos. Al crear o renombrar un oficio, corre `pnpm test`. Detalle y pendientes (Search Console, `SITIO_INDEXABLE`) en `docs/06-plan.md`.
- **Alta asistida, dirección y formulario (6 nov 2026):** si el equipo escribe la dirección a mano, el servidor la normaliza con `sugerirSlug` («Jorge Plomería» → `jorge-plomeria`) en vez de rechazarla; la lista «Invitaciones» de `/admin/proveedores/nuevo` va fuera del formulario principal (los formularios anidados no son válidos). Un error de validación todavía borra lo escrito (redirige con `?error=`).
- UI: cursor de mano global en elementos pulsables (`globals.css`).
- **Correo entrante (6 nov 2026):** Cloudflare Email Routing. `contactolastresb@lastresb.com.co` → Worker `snowy-moon-1aaf` que reenvía a los dos socios (MX y SPF en el dominio raíz). DMARC `p=none` con informes a esa dirección. Resend no cambia: usa solo `send.` y `resend._domainkey`; no tocar esos registros.
- **Correos del sistema (26 nov 2026):** `/admin/correos` (solo admin): catálogo con vista previa y a quién le llega cada correo (`lib/correos-catalogo.ts`, sale de `lib/plantillas.ts`; al crear una plantilla se agrega allí) e historial de envíos (`correos_enviados`, lo anota `enviarCorreo`: para quién, asunto y resultado, nunca el cuerpo). Migración `0021` aplicada (comprobado el 6 dic 2026). Los avisos de actividad de proveedores salen por un cron que llama a `/api/cron/avisos` cada minuto (`CRON_SECRET` y `ADMIN_NOTIFY_EMAIL` en `web.env`; ver `infra/vps/README.md`).
- **Recordatorio para completar la página (8 dic 2026):** `/admin/correos?vista=recordatorios` (solo admin): lista publicados y borradores con correo real a los que les falta algo (`lib/recordatorios-reglas.ts`), vista previa por proveedor con tarjeta de su página y envío a los marcados (`lib/recordatorios.ts`, auditado). Nunca sale solo; parámetros `recordatorio_perfil_dias` (7) y `recordatorio_perfil_max` (25). Sin migraciones. Enviar desde producción, no desde `pnpm dev` (los enlaces saldrían a localhost).
- **Analítica (6 nov 2026):** Google Tag Manager `GTM-P3DSRWVH` (`NEXT_PUBLIC_GTM_ID` en `build.env` y `web.env` del VPS) con modo de consentimiento de Google: desde el 8 dic 2026 la analítica viene aceptada (cookies `_ga`) y solo al rechazarla GA4 queda sin cookies (decisión del dueño; falta revisión legal, política de datos 2.4). El contenedor (etiqueta de Google `G-LJPS2R11K6` + clics) está en `infra/gtm/contenedor-lastresb.json`. Clics con nombre fijo por `data-evento` (`menu_proveedores`, `home_buscar`, `menu_ingreso_proveedores`); con Tag Manager no se llama a `gtag()` (duplicaba eventos).
- **Eventos clave de GA4 (9 nov 2026):** `contacto_proveedor` y `registro_proveedor` en `lib/analitica-eventos.ts`; el contenedor de `infra/gtm/` ya los reenvía. Contenedor publicado en Tag Manager y comprobado el 8 dic 2026 (incluye WhatsApp, Llamar, chat de registro y los clics `panel_*` y `perfil_red_*`). Falta en GA4, a mano: marcarlos como eventos clave y crear las dimensiones `origen`, `pagina`, `metodo` y `paso`.
- **SEO por oferta real (10 nov 2026):** regla única en `lib/indexacion.ts`: la ficha se indexa solo si el proveedor está aprobado y completo; localidades y oficios según `min_proveedores_localidad` y `min_proveedores_seo`. Una sola URL canónica por proveedor (`lib/ficha-seo.ts`, `rutaPrincipalProveedor`). Sitemap dinámico (`lib/sitemap-construir.ts`) con imágenes; `robots.txt` invita a los rastreadores de IA. Pie con enlaces SEO (`PieSeo`). Comprobado en producción el 11 nov: `/sitemap.xml` responde 200, XML válido, 50 URL sin duplicados (2 fichas de proveedor, 9 localidades, 7 oficios, 20 guías), y el Home sale `index, follow`.
- **Cómo funciona (10 nov 2026):** rediseño del Home y `/como-funciona` (`lib/como-funciona.content.ts`, `ComoFuncionaHome`, `ComoFuncionaPagina`) con fotos en `public/como-funciona/`.
- **Alta en una sola página (11 nov 2026):** en borrador todo el perfil se llena en `/panel/alta` y cada campo se guarda solo (`AutoGuardadoAlta` → `POST /api/v1/yo/alta` → `lib/alta-autoguardado.ts`; solo viaja lo que se tocó, `lib/alta-campos.ts`). `/panel/perfil`, `/servicios`, `/fotos` y `/verificacion` redirigen ahí mientras sea borrador. Silueta genérica por oficio (`lib/foto-generica.ts`, `public/perfiles/`). Probada en pantalla el 6 dic 2026.
- **Tarjetas y listado de `/proveedores` (11 nov 2026):** tarjetas de servicio sin foto (oficio, servicio, precio, quién lo ofrece), listado de a 12 con «Ver más» (`LOTE_LISTADO`, filtro `mostrar` en `lib/busqueda.ts`) y tarjetas de muestra solo en desarrollo (`/proveedores?demo=1`, `lib/demo-listado.ts`). Desplegado en `main` (`4edde7c`); sin migraciones nuevas (siguen hasta `0020`).
- **Ajustes de SEO técnico (28 nov 2026):** categorías con filtros en `noindex, follow` y canonical limpio; `/categorias/*` y oficios solo entran al sitemap con fichas indexables; sin parámetro en `configuracion`, base desde 1 ficha y sub-rutas desde 2 (con 1 dan `noindex`, con 404); sección visible de problemas frecuentes con textos propios (`problemasDetallados`) y su `OfferCatalog` en el JSON-LD; los oficios sin textos propios caen a píldoras de `problemas`. Sin cambios de rutas ni de esquema; pendiente de desplegar.
- **Jerga de búsqueda y SEO (28 nov 2026):** `SINONIMOS_POR_OFICIO` (`packages/shared/src/categorias.ts`) alimenta `relacionadas`, `claves`, el `OfferCatalog` y el diccionario de `BuscadorInicio.tsx`; «breakers» pasa a «interruptores y tacos» en textos visibles y guías (`breaker` queda solo como sinónimo oculto). Los oficios de obra y acabados usan la jerga del maestro, con la frase «maestros de obra y construcción en Bogotá» en la descripción de construcción. `pnpm typecheck`, 146 pruebas y build pasan; sin rutas ni esquema nuevos.
- **Landings de especialidad y Home (28 nov 2026):** `/servicios/[sub]` es ahora una página de conversión igual para los 73 oficios: hero de dos columnas, trabajos concretos con fallback natural, especialistas reales con WhatsApp y Llamar (`tel:+57`), tres pasos, FAQ y los cuatro JSON-LD. El Home rota todos los oficios por popularidad real (conteos de la base) + demanda de Bogotá + alfabeto, con pausa accesible y enlace directo a cada landing; los oficios de `/categorias/[slug]` y las sugerencias también enlazan ahí. `pnpm typecheck`, 153 pruebas y build pasan; sin rutas ni esquema nuevos. Falta probar en pantalla con base conectada.
- **Unificación visual y cierres de auditoría (28 nov 2026):** el Home pone «Explora por categoría» como sección principal (carrusel con foto ordenado por oferta real), deja un solo «Ver todos los proveedores →» y quita el «· 0» de los oficios; las tarjetas abren su categoría y sus oficios abren la landing. `/categorias/[slug]` estrena cabecera visual con resumen y anclas de subgrupos; `/servicios/[sub]` capitaliza los títulos y usa microcopia accionable de respaldo. Avatar circular único en `getAvatarInfo`, botón «Llamar» en tarjetas y ficha con teléfonos leídos solo en servidor, código muerto y formulario oculto eliminados, y sugerencias sin oferta 0 (salvo demo/búsqueda explícita), agrupadas por categoría y con teclado coherente. `pnpm typecheck` y 154 pruebas pasan; sin rutas ni esquema nuevos, pendiente de desplegar y probar en pantalla.
- **Buscador en una línea, Mensajería y promoción de proveedores (29 nov 2026):** el Home deja el buscador en una fila (`¿Qué necesitas?` + localidad + Buscar), sin modos de ubicación ni campos extra; el menú de categorías lista todos los oficios y Mensajería aparece en el tile de Acarreos con su aclaración de solo documentos, encomiendas y paquetes. Bajo «Explora por categoría» va una franja baja de proveedores (verde con acento mostaza, «Inscribirme gratis →» a `/ingreso`) y se quitó la tira duplicada «Oficios en Bogotá». `/proveedores` intercala una tarjeta promocional cada 9 fichas (`PromoProveedores`, `lib/promocion-listado.ts`). Los cuatro detalles de auditoría (avatar único, «Llamar», código muerto y capitalización) quedaron verificados. `pnpm typecheck` y 160 pruebas pasan; sin rutas ni esquema nuevos, pendiente de desplegar y probar en escritorio.
- **Fotos ampliables y «Llamar» (30 nov 2026):** en la ficha, las fotos de trabajos abren un visor (`GaleriaTrabajos`: clic, flechas, teclado y deslizar; «+N» si hay más de 4). `telefonoParaLlamar` devuelve `tel:+57…` (antes salía sin `tel:` y «Llamar» abría una ruta rota). Probado en pantalla con `pnpm dev`.
- **Alta asistida sin perder lo escrito (30 nov 2026):** `/admin/proveedores/nuevo` envía con `FormularioAltaAsistida` (sin recargar ni `<form action>`, que en React 19 vacía los campos); `crearProveedorAsistido` devuelve `{ error }` en vez de redirigir con `?error=`. `pnpm typecheck`, 160 pruebas y build pasan; falta probarlo en pantalla.
- **Vista previa de la ficha (30 nov 2026):** al compartir `/nombre/oficio` sale una imagen propia (`lib/og-proveedor.tsx`: foto o logo, nombre, oficios, localidades, calificación y fotos de trabajos; WebP pasado a JPEG con `sharp`) en vez de la general: `meta()` acepta `imagen` y `metadatosFicha` la usa. Si la presentación es solo un enlace o muy corta, la descripción se genera (`descripcionFicha`). Probado en `pnpm dev` con base real.
- **Panel: compartir la página (1 dic 2026):** el Resumen del proveedor publicado trae «Comparte tu página» (`components/panel/CompartirPagina.tsx`): copiar enlace, WhatsApp con mensaje listo, Facebook, menú del celular e ideas; clics con `data-evento` `panel_*`. La cabecera ya no espera la sesión para mostrar «Ingreso proveedores» ni la ayuda por chat.
- **Cartagena (1 dic 2026):** columna `ciudad` en `localidades` y 14 zonas por barrios (`ZONAS_CARTAGENA`, slugs `cartagena-…`), insertadas por la migración `0022` (aplicada). El proveedor y el equipo eligen zonas agrupadas por ciudad («Toda Bogotá» ya no marca Cartagena); `/proveedores` filtra por zona o ciudad (`bogota`, `cartagena`); la ficha, su imagen y su SEO dicen la ciudad (`zonaYCiudad`, `ciudadPrincipal`). Home, `/localidades`, `/servicios/…/[localidad]` y sitemap siguen solo con Bogotá.
- **Oficio principal elegible (1 dic 2026):** columna `principal` en `proveedor_categorias` (migración `0023`, aplicada; un principal por proveedor; los existentes quedaron con el oficio de su URL). Manda en la URL principal, canonical, sitemap, título, descripción y vista previa (`lib/oficio-principal.ts`, `oficioPrincipal`/`ordenarOficios` en `packages/shared/src/slug.ts`). El proveedor lo cambia en «Perfil y negocio», el equipo en la ficha del admin (auditado); al registrarse queda el primer oficio escogido.
- **Vista visual unificada del proveedor en admin (2 dic 2026):** `/admin/proveedores/[id]` muestra el perfil real con la misma estructura y estilos que `VistaInternaPerfil` (`components/admin/VistaUnificadaProveedor.tsx` + `Cajon`): foto/avatar, nombre, oficios, Sobre mí, servicios y tarifas, dónde trabaja, fotos de trabajos, redes, cómo trabaja/segmento e identidad; bloques vacíos «Sin completar — Clic para editar»; edición por sección con guardado inmediato reutilizando `guardarSeccionAdmin` (nueva, solo admin, zod + `exigirBackoffice`, auditoría `perfil_editado_por_equipo`, `protegerDocumento`, slugs con historial, `reemplazarOficios`), `editarTodoComoAdmin`, `editarPerfilComoEquipo`, `guardarServicioComoEquipo`, `quitarServicioComoEquipo`, `quitarFotoComoEquipo`, `cambiarOficioPrincipalEquipo`, `guardarSeguimiento`, `OfreceYDonde`, `SelectorLocalidades`, `CamposServicio`, `CargaFotoPerfil`, `CargaFotos`, `CargaDocumentosEquipo`. Barra admin (`components/admin/BarraAdminProveedor.tsx`, solo `/admin`): estado + correo verificado, documentos identidad/RUT (adjunto `/admin/documentos/[id]`, número cifrado, fecha nacimiento, fecha límite RUT, matrícula, `documento_leido` auditado vía `revelarDocumentoAdmin` solo admin), notas internas + historial, «Aprobar y publicar» (`aprobarProveedor`) y «Rechazar» con cajón de motivo (`rechazarProveedor`), enlace pública. Foto de perfil por admin: `CargaFotoPerfilAdmin` + `/api/v1/admin/proveedores/[id]/foto-perfil(+/subida)` (rol admin, `confirmarFotoPerfil`/`quitarFotoPerfil`, auditoría, bucket `publico`, sin datos privados). `/admin/aprobaciones` y nueva lista `/admin/proveedores` (`listarProveedoresAdmin`) abren directo esta vista. Sin cambios de esquema ni de reglas de seguridad; `pnpm typecheck`, `pnpm test` (172) y `pnpm build` pasan.
- **Listado, buscador y Fisioterapia (3–4 dic 2026):** `/proveedores` entra por la vista de proveedores, con panel lateral (cajón en móvil), sugerencias al escribir y orden «Más recientes»; oficio Fisioterapia a domicilio. En `main` desde el 4 dic.
- **Prueba del alta de una página (6 dic 2026):** recorrido completo en una base desechable con Storage simulado (registro, autoguardado, identidad, oficios, servicios, localidades, fotos, documento y envío a revisión). Corregido en `develop`: tildes dañadas en `/panel/alta`, aviso «en borrador» estando en revisión e `id` repetidos en los formularios de servicios. Enviado a `main` el mismo día.
- **Home móvil compacto (30 dic 2026):** placeholder corto sin recorte en 375 px; carrusel de categorías compacto (2 columnas visibles, 128 px de alto, sin conteo «N oficios», «Ver todo» ni «Pausar movimiento» en móvil, oficios completos sin «...» y desplazamiento manual) y sin fotos de obra deteriorada ni blanco y negro (`lib/mosaico.ts`, `Piezas.tsx`); «Servicios disponibles» va justo después de categorías con chip de tarifa o «A convenir» en todas las tarjetas; se consolidó el llamado a proveedores en la tarjeta oscura única (párrafo de 3 líneas y `lastresb.com.co/tu-nombre` como ejemplo sin apariencia de botón); «Cómo funciona» con círculos de 56 px, descripciones de 1 línea, miniaturas con tono común (paso 5 ya no sale en blanco y negro) y enlace final sobrio. En la ficha del proveedor, «Verificaciones» muestra solo confirmaciones (sin «sin cargar»). Un solo `<h1>`, sin scroll horizontal ni CLS en 375–393 px; `pnpm typecheck`, 201 pruebas y `pnpm build` pasan.
- **Listado de `/proveedores` por calidad y carga progresiva (30 dic 2026):** la vista por servicios en relevancia muestra **una tarjeta por proveedor** (la mejor rankeada por `lib/listado-calidad.ts`: insignia verificada vigente, foto real, calificación, reseñas, tarifa numérica, coincidencia contextual y completitud; el volumen de servicios ya no domina), con «Ver N servicios más» hacia su ficha. Lote inicial de **9** y botón «Ver más resultados» que anexa por Server Action (`app/proveedores/acciones.ts` → `lib/listado-fichas.tsx` + `components/ListadoResultados.tsx`) **sin recarga**; `?mostrar=N` sigue funcionando como respaldo sin JS. Contrato serializable en `lib/listado-filtros.ts`; los banners van cada 9 tarjetas con posición global por lote (`intercalarPromocion(..., desde)`); la demo (`?demo=1`) pasa a 24 proveedores/90 servicios y replica ranking y agrupación. La rejilla se remonta con `key={params}` al cambiar filtros/orden/vista. `pnpm typecheck` (3 paquetes), **217 pruebas** y `pnpm build` pasan; probado en demo a 390 px y escritorio. Sin migraciones; falta validar con la base real (túnel SSH caído en la sesión) y desplegar. Detalle en `docs/06-plan.md` (30 dic 2026).

**Deuda abierta (ver plan):**
- **Fisioterapia y Mensajería no están en la base de producción** (comprobado el 6 dic): falta `pnpm db:seed`. Ojo: también reescribe nombres y términos del catálogo y borra o desactiva categorías que no estén en el código.
- SEO: enviar `sitemap.xml` a Search Console y Bing.
- VPS (2 nov 2026): Resend y Google OAuth configurados en local y en el servidor. Quizá faltan `GOOGLE_MAPS_API_KEY`, `NEXT_PUBLIC_GA_ID`, `GOOGLE_SITE_VERIFICATION`; respaldos fuera del VPS; quitar el dominio en Vercel; permisos del usuario `desarrollo`. Ver `infra/vps/README.md` § Pendiente.
- Autorización Ley 1918: el alta la firma con casilla, pero el backoffice la marca como «Falta» si no hay archivo; unificar criterio.
- Fotos del portafolio al bucket `publico` (aún no hay carga).
- OTP real por WhatsApp (hoy en consola).
- Servicios «Otro servicio» (escritos a mano): se guardan en `servicios_proveedor` con `visible = true` y salen publicados sin revisión; solo se ven en `/admin/actividad` («servicios y precios», sin decir cuál) y en la ficha. Por decidir: revisión previa (ocultos hasta aprobar) o posterior (cola en `/admin/moderacion`).
- `GET /api/v1/proveedores`; límites de clics repetidos en contacto; `POST /api/v1/contactos` antiguo por unificar.
- Seguridad: una `DATABASE_URL` de Supabase quedó en el historial de git (commit `5a12a79`); ya no es producción, pero rotar esa clave o apagar la base de Supabase.

**Siguiente:** ver [`docs/06-plan.md`](docs/06-plan.md).

**Diseño de referencia:** `docs/mockups/` (índice y rutas en `docs/mockups/README.md`). Implementa cada pantalla siguiendo su mockup: layout, copia, colores y tamaños. Faltan login y alta de proveedor en escritorio (usar los móviles como base). Logos vectoriales en `~/Descargas/logos-Las3B_banco-de-imagenes/svg` (fuera del repo).

## Reglas que no se rompen

1. **Datos privados nunca en público:** documento, dirección de notificaciones, RUT, fecha de nacimiento y archivos de `documentos` no salen en el portafolio ni en la API pública.
2. **Archivos privados** solo por URL firmada de 5 min desde el servidor; cada apertura se registra en `auditoria`.
3. **`auditoria` es solo inserción.** Nunca UPDATE ni DELETE.
4. **Una reseña por contacto** y solo con un clic de contacto previo.
5. **Consentimientos** con casilla no premarcada; guardar versión de política, fecha e IP.
6. **Solo proveedores `aprobado` o `en_revision`** aparecen en búsqueda; `pausado` muestra "no disponible"; `suspendido` y `rechazado` dan 404.
7. Lógica de negocio en funciones de servidor reutilizables (`apps/web/src/lib/*`); `/api/v1` y Server Actions solo las llaman (la app móvil no puede usar Server Actions).
8. Plazos, límites y días configurables viven en la tabla `configuracion`, no en constantes.
9. Copia en español de Colombia, tono de vecino, botones con verbo concreto ("Escribir por WhatsApp").
10. No commitear `.env*`, `vercel.txt` ni secretos.

## Convenciones

- Nombres de dominio en español (`proveedores`, `resenas`, `obtenerPortafolio`); TypeScript estricto.
- Cada archivo de `lib/` abre con un comentario: módulo (P1–P8, B1–B8), RF/CU que cubre y para quién es.
- Colores y tipografía: tokens de `apps/web/src/app/globals.css` (ver `docs/05-marca.md`). Verde `#0F6B5C` solo para contacto/éxito; botones neutros (Buscar, Continuar) en tinta `#1B2623`; Bricolage Grotesque para títulos, Inter para texto.
- Slugs: validar con `slugSchema` de `@las3b/shared`. Validación de entradas con `zod`.
- Tras cambiar el esquema: `pnpm db:generate` y revisar el SQL antes de `pnpm db:migrate`. SQL manual (extensiones, permisos) va como migración propia en `packages/db/drizzle/`.
- Commits en español, pequeños y descriptivos (ej. "Búsqueda por servicio y localidad con sinónimos").
