# Solicitudes y Personal

Para Productor y Admin: aprobar a quien pide entrar al Portal y mantener las fichas de **Personal** (`/people`), que son las que se asignan en la grilla y reciben los avisos.

## Aprobar o rechazar una solicitud

1. Tocá la campana **Solicitudes** en el encabezado. Dice cuántas hay pendientes.
2. Abrí una solicitud. Se ve lo que declaró la persona (función, ciudad, mensaje) y el **Destino**: "Vincular a X (ficha existente)", "Crear ficha nueva — hay nombres parecidos" o "Crear ficha nueva".
3. Corregí si hace falta **Nombre completo**, **Teléfono** y **Función**.
4. Elegí el **Nivel de acceso**. Un Productor solo puede dar Externo ("Externo (solo un admin puede dar un nivel mayor)"); un Admin puede dar Externo, Productor o Admin.
5. Si aparece "Nombres parecidos ya cargados", elegí **Fusionar con X** (si es la misma persona) o **No fusionar**.
6. Tocá **Aprobar** o **Rechazar**.

Al aprobar, la persona recibe un correo con el link para entrar. Si el correo falla, el aviso lo dice ("No pudimos enviarle el correo de aviso."): avisale vos. Al rechazar no se le avisa.

### Si la persona ya tiene otra cuenta

Aparece "Esta persona ya tiene otra cuenta … Si aprobás como siempre, va a tener dos logins y dos fichas." Elegí:

- **Con la que ya tiene** → **Rechazar y avisarle**: le llega un correo para que entre con su otra cuenta.
- **Con esta nueva** → **Aprobar y pasar la ficha**: la ficha pasa a la cuenta nueva y la vieja se borra.
- **Son personas distintas** → **Aprobar como persona distinta**.

Las solicitudes a otras apps (Incidencias, Analytics…) las aprueba un admin de esa app desde su propia campana, o un super admin desde https://basket-app.com.

## Buscar y filtrar personal

1. Entrá a **Personal**.
2. Escribí en "Buscar nombre, rol, responsable o ciudad...".
3. Filtrá por **Rol**, **Acceso** (con acceso, por nivel, "Acceso revocado", "Solo ficha"), **Ciudad** o **Club**. **Limpiar filtros** los saca.
4. **Descargar lista de personal** baja la lista en CSV.

## Crear o editar una ficha

1. **Crear personal** (nueva) o abrí una persona de la lista (editar).
2. Completá **Nombre completo**, **Teléfono** y **Correo electrónico**. El teléfono y el correo son por donde le llegan los avisos de los partidos; el correo es también con el que entra al Portal y con el que ve su Mi jornada.
3. En **Funciones** marcá qué hace: solo se le puede asignar en la grilla en esos roles.
4. Dejá marcado **Activo para asignación** si está trabajando.
5. En **Club**, elegí la liga y agregá los equipos de los que es responsable de cancha ("Agregar equipo…").
6. Guardá. Aparece "Registro de personal creado." o "Registro de personal actualizado.".

Crear una ficha no le da acceso al Portal: la persona entra con su correo, pide acceso y se aprueba su solicitud.

## Cambiar o quitar el acceso de una persona

En la ficha, sección **Acceso a la plataforma** (hace falta que tenga correo: "Primero debes guardar un correo electrónico para poder gestionar acceso."):

- Cambiar el nivel (solo Admin): elegí el **Nivel de acceso** y tocá **Actualizar nivel**. "No podés cambiar tu propio nivel de acceso."
- Quitarlo: **Deshabilitar acceso** y confirmá. Aparece "Acceso a la plataforma revocado.". Un Productor solo puede quitar el acceso a Externos ("Solo un admin puede revocar o cambiar este acceso.").

## Fichas duplicadas (solo Admin)

1. En la ficha, en **Fusionar con otra ficha**, elegí la otra ("Nombres parecidos" o "Todas").
2. Tocá **Fusionar fichas** y confirmá. La otra ficha se archiva y sus partidos, notificaciones, equipos y funciones pasan a esta. No se puede deshacer desde la app.

No se pueden fusionar dos fichas que tienen cuenta del Portal cada una. Las sugerencias de duplicados están en **Registros → Solicitudes** (`/notifications/solicitudes`), donde también se marca "No es la misma persona".

**Eliminar usuario** (solo Admin) borra la ficha y, si tiene correo, también su acceso. Pide confirmación.
