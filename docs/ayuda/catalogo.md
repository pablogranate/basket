El Portal de Basket.tv (https://portal.basket-app.com, "Portal Operativo"; en el selector de apps se llama "Producción") organiza los partidos que transmitimos y quién trabaja en cada uno, y es donde se inicia sesión y se pide acceso para todas las apps de Basket.tv. El selector de apps vive en https://basket-app.com.

## Roles

El rol en el Portal se ve debajo de tu nombre, arriba a la derecha, en mayúsculas: **EXTERNO**, **PRODUCTOR** o **ADMIN**. Se da al aprobar tu solicitud de acceso, o lo cambia un admin desde Personal.

- **Externo** (relatores, comentaristas, camarógrafos, realizadores, responsables de cancha y demás personal de los partidos): solo ve **Mi jornada** (`/mi-jornada`), sus partidos asignados. Si abre cualquier otra página del Portal, vuelve a Mi jornada. Ve la campana de **comunicados**.
- **Productor**: ve y edita Producción, Fixtures, Mi jornada, Equipos y Personal, y el acceso directo a Incidencias. Aprueba solicitudes de acceso al Portal desde la campana de **Solicitudes**, pero solo puede dar el rol Externo. No entra a Configuración, Registros ni Roles (lo devuelve a Mi jornada). No puede eliminar ni fusionar fichas de Personal.
- **Admin**: todo lo anterior, más Registros (`/notifications/logs`), Configuración (`/settings`), Roles (`/roles`), dar cualquier rol (también Productor y Admin), eliminar y fusionar fichas.
- **Super admin**: es Admin en todas las apps de Basket.tv. Además ve, en https://basket-app.com, **Usuarios y accesos** (`/usuarios`) y la campana con las solicitudes de todas las apps.

Sin acceso al Portal, al entrar te lleva al formulario para pedir acceso (`/no-access`).

## Iniciar sesión

Pantalla "Acceso a la plataforma", en `/login`. Es el único login de Basket.tv: Incidencias, Analytics y las demás apps mandan acá. **No hay contraseña.**

- **Ingresar con Google**: solo con las cuentas del dominio de Basket.tv que indica la pantalla.
- Con cualquier otro correo: escribirlo en **Correo electrónico**, tocar **Enviarme un código de acceso**, y escribir el código de 6 dígitos que llega por correo; después **Entrar**. El código vence a los 10 minutos.
- La sesión dura hasta 60 días en ese navegador y vale para todas las apps de Basket.tv.
- Paso a paso y errores: manual "Entrar y pedir acceso" (entrar-y-pedir-acceso.md).

## Cerrar sesión

Ícono **Cerrar sesión** arriba a la derecha (en el celular, tocando tu foto o iniciales → **Cerrar sesión**). La dirección es `/logout`. Cierra la sesión en **todas** las apps de Basket.tv y vuelve al login. No pide confirmación.

## Selector de apps (basket-app.com)

https://basket-app.com, título "Elegí una aplicación". Lista solo las apps a las que tenés acceso: Producción (el Portal), Analytics, Incidencias, Generador, Operaciones, Facturación, Monitor, Cashflow.

- Si tenés una sola app, te lleva directo a ella; si no tenés ninguna, al formulario para pedir acceso al Portal.
- Desde el Portal se vuelve con **Elegir aplicación** (al pie del menú lateral) o **Volver** (flecha arriba, en Mi jornada). Solo aparecen si tenés dos apps o más.
- Para pedir acceso a otra app: entrá a su dirección (por ejemplo https://incidencias.basket-app.com); si no tenés acceso, te lleva al formulario de esa app.

## Pedir acceso (Solicitud de acceso)

Formulario "Pedí acceso a <app>", en `/no-access?app=<app>` (sin `app`, es para el Portal). Llegás solo al entrar a una app sin acceso.

- Campos: **Nombre completo**, **Correo** (el de tu sesión, no se cambia), **Teléfono**, **Función** (solo para el Portal), **País** y **Ciudad**, **Mensaje (opcional)**. Botón **Enviar solicitud**.
- Después la pantalla dice **Solicitud en revisión**. La aprueba un productor o admin (Portal) o un admin de esa app.
- Una sola solicitud pendiente por app.
- Paso a paso: manual "Entrar y pedir acceso".

## Mi jornada

Tus partidos asignados y la confirmación de asistencia. Menú **Mi jornada** → `/mi-jornada`. Todos los roles; para Externo es la única pantalla.

- Tarjetas "Partidos asignados" y "Asistencia sin confirmar".
- "Tus partidos": de hoy en adelante; los anteriores del mes, con **Ver partidos anteriores del mes**.
- **Aceptar partido** confirma tu asistencia (con nota opcional). Responsable de cancha y Soporte técnico cargan además el **Nº de encoder**.
- **Grupo**: contactos de la gente del partido (WhatsApp y correo). **Agenda**: agrega el partido a Google Calendar.
- Solo aparecen partidos si tu ficha de Personal está vinculada a tu correo; si no, dice "Todavía no encontramos tu vínculo en Personal…": avisá a producción.
- Paso a paso: manual "Mi jornada" (mi-jornada.md).

## Producción (la grilla)

Todos los partidos del día o del mes con su equipo de trabajo. Menú **Producción** → `/grid`. Productor y Admin (es su página de inicio).

- **Hoy** / **Mes** (empieza en Mes), flechas para cambiar de fecha, **Tarjetas** / **Grilla** (tabla). En el celular siempre tarjetas.
- Buscar: "Buscar partido, ID, liga o responsable...".
- **Descargar Excel y PDF** baja la jornada o el mes en los dos formatos.
- Ícono **Estadísticas de producción**: asignaciones por persona, equipo, producción y función, con exportación.
- Ícono **Sincronizar grilla**: trae ya los cambios de la planilla "Grilla Producción" (igual se sincroniza sola, periódicamente).
- En cada tarjeta: **Abrir detalle** (va a `/match/:id`), **Editar partido**, **Ver contactos**.
- Los partidos salen de la planilla de producción: un cambio hecho en el Portal sobre un partido de la planilla puede volver a pisarse con lo que dice la planilla en la próxima sincronización. Lo seguro es corregir la planilla.
- Paso a paso: manual "Producción y partidos" (produccion-y-partidos.md).

## Detalle del partido

Un partido completo, en `/match/:id` (`:id` es el partido; se llega con **Abrir detalle** desde Producción). Productor y Admin.

- Datos (estado Pendiente / Confirmado / Realizado, sede, duración, observaciones), asistencia de cada persona, asignaciones por rol, sección **Grupo** ("WhatsApp operativo") e historial ("Actividad Reciente").
- **Enviar a todos**: manda ya WhatsApp y correo a todas las personas asignadas, con confirmación.
- **Notificar** abre `/match/:id/notificar`: arma el mensaje de convocatoria para mandarlo desde tu correo o tu WhatsApp.
- **Eliminar** (en "Datos operativos") borra el partido **sin pedir confirmación**.
- Avisos automáticos: a cada persona asignada le llega WhatsApp y correo a las 11:00 del día del partido (si empieza a las 12:00 o después) o a las 22:00 del día anterior (si empieza antes de las 12:00), hora de Argentina, con el link a Mi jornada.

## Fixtures

Calendario de todas las ligas, cubiertas o no, mes por mes. Menú **Fixtures** → `/fixtures`. Productor y Admin.

- **Todos** / **Cubiertos por BP**; chips de liga (**Todas** o varias); buscar "Equipo, club o ciudad".
- Marca los partidos cuyo horario en la grilla es distinto al oficial ("N con horario distinto en la grilla"), con link **Ver el día en la grilla**.
- Arrastrar el chip de una liga a la carpeta **Terminadas** la oculta para todos; se recupera con **Desarchivar**.
- Se actualiza todos los días a las 06:00.

## Equipos

Directorio de equipos por liga. Menú **Equipos** → `/teams`; el resumen de un equipo en `/teams/:slug`. Productor y Admin.

- Pestañas por liga, buscar "Buscar equipo, liga o estadio...", pestaña **Archivados**.
- **Editar** activa la edición (vuelve con **Listo**): crear y renombrar ligas, registrar o editar equipos (escudo, nombre oficial, siglas, liga, estadio, ciudad, contactos del responsable de cancha y del jefe de prensa), mover, archivar.
- "Nombre oficial y liga son obligatorios."

## Personal

Las fichas de todas las personas que trabajan en los partidos. Menú **Personal** → `/people`. Productor y Admin.

- Buscar "Buscar nombre, rol, responsable o ciudad..."; filtros Rol, Acceso, Ciudad, Club; **Descargar lista de personal** (CSV).
- **Crear personal** y editar una ficha: nombre, teléfono, correo, ciudad, **Funciones** (definen en qué roles de la grilla se puede asignar a la persona), "Activo para asignación", **Club** (de qué equipos es responsable de cancha), notas.
- **Acceso a la plataforma**: ver el nivel; un Admin lo cambia con **Actualizar nivel**; **Deshabilitar acceso** se lo quita.
- Solo Admin: **Fusionar fichas** (duplicados) y **Eliminar usuario**.
- Manual: "Solicitudes y Personal" (solicitudes-y-personal.md).

## Solicitudes de acceso (campana)

Campana **Solicitudes** en el encabezado de cualquier pantalla. Productor y Admin.

- Cada solicitud muestra lo que declaró la persona y a qué ficha se va a vincular. Se puede corregir nombre, teléfono y función, y elegir el nivel (un Productor solo da Externo).
- **Aprobar** le manda a la persona un correo con el link para entrar. **Rechazar** no le avisa.
- Si la persona ya tenía otra cuenta, ofrece opciones para no duplicarla.
- Historial, cuentas por vincular y posibles fichas duplicadas: `/notifications/solicitudes`, solo Admin.
- Paso a paso: manual "Solicitudes y Personal".

## Incidencias (acceso directo)

El ítem **Incidencias** del menú (Productor y Admin) abre Reportes en la app Incidencias, https://incidencias.basket-app.com/reportes. Los reportes de incidencias se cargan en esa app, no en el Portal.

## Registros (solo Admin)

Menú **Registros** → `/notifications/logs`. Pestañas **Notificaciones** (cada WhatsApp o correo enviado, con estado Enviado, Falló, Omitido o Sin contacto, y el error), **Grilla** (cada sincronización con la planilla, `/notifications/syncs`) y **Solicitudes** (`/notifications/solicitudes`).

## Configuración (solo Admin)

Menú **Configuración** → `/settings`. Secciones: Perfil y avatar, Gemini (clave de IA), Preferencias (densidad de la interfaz), **Comunicado general** (el aviso que ven los Externos en la campana y al entrar) y Avisos de solicitudes de acceso (a qué correos llega cada solicitud nueva, por función).

## Roles (solo Admin)

Menú no visible; dirección `/roles`. Administra los roles de la grilla (Relator, Cámara 1, Operador de Control…): crear ("Nuevo rol"), ordenar, activar o eliminar.

## Usuarios y accesos (solo super admin)

En https://basket-app.com, link **Usuarios y accesos** → `/usuarios` (solo existe en basket-app.com). Matriz de cada persona con su rol en cada app ("Sin acceso" lo quita), crear identidades, cerrar sesiones, bloquear y hacer super admin. Los cambios valen desde la próxima vez que la persona use esa app.

## Foto de perfil e instalar la app

- **Foto de perfil**: en computadora, tocá tu avatar arriba a la derecha ("Cambiar foto de perfil"). Se guarda **solo en ese navegador**: no la ven otras personas ni aparece en otros dispositivos. En el celular no se puede cambiar.
- **Instalar en el celular**: aparece el aviso "Agregá Basket.tv a tu inicio". En Android, **Agregar**; en iPhone (Safari), botón Compartir → «Agregar a inicio».
