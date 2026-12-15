# Producción y partidos

**Producción** (`/grid`) es la grilla de partidos que transmite Basket.tv con el equipo de cada uno. La usan Productor y Admin. Los partidos vienen de la planilla de producción ("Grilla Producción"), que el Portal sincroniza solo, periódicamente.

## Ver la jornada o el mes

1. Entrá a **Producción** en el menú lateral.
2. Elegí **Hoy** (un día) o **Mes** (empieza en Mes).
3. Cambiá de día o de mes con las flechas "Fecha anterior" / "Fecha siguiente".
4. Elegí cómo verlo: **Tarjetas** o **Grilla** (tabla). Queda elegido para la próxima vez. En el celular se ve siempre en tarjetas.
5. Para buscar, escribí en "Buscar partido, ID, liga o responsable...".

En Mes, los días que ya pasaron se esconden: **Ver días anteriores (N)** los muestra. El botón de orden cambia entre más reciente y más antigua primero.

Si no hay nada: "No hay partidos cargados para esta vista". Probá otra fecha o la otra vista.

En cada tarjeta, el color del nombre de cada persona indica su respuesta en Mi jornada: verde aceptó, ámbar sin respuesta, rojo no asiste. Una hora 00:00 se muestra como "Pend. Confirmación".

## Abrir y editar un partido

- **Abrir detalle** (en la tarjeta) lleva a `/match/:id`, el detalle completo.
- **Editar partido** (ícono de lápiz) abre la ventana "Editar partido": identificación (ID Plataforma, liga, equipos, fecha, hora, sede), contexto operativo (Produ, tipo de relato, transporte, observación) y personal (responsable de cancha, realizador, operador de gráfica, operador de control, soporte técnico, relator, cámaras y comentaristas). Guardá con **Guardar cambios**.
- **Ver contactos** (en la tarjeta expandida) muestra correo, WhatsApp y teléfono de cada persona asignada.

Al asignar, cada rol ofrece solo a las personas que tienen esa función en su ficha de Personal. Si alguien no aparece, agregale la función en Personal.

La ventana marca en "Revisa antes de guardar" los datos que faltan, pero deja guardar igual.

En la vista **Grilla**, activá **Habilitar edición** para cambiar celdas directamente: tocá una celda, elegí o escribí el valor; las listas guardan al elegir y los textos al salir de la celda (Esc cancela). **Columnas** muestra u oculta columnas.

Ojo: si el partido vino de la planilla, la próxima sincronización puede volver a ponerle lo que dice la planilla. Para que un cambio quede, corregilo en la planilla.

Mensajes:

- "Partido actualizado."
- "El ID "X" ya existe en la base de datos. Probá con otro."
- "No se puede asignar: la persona seleccionada no tiene la función «F» para «Rol»."
- "Hora inválida."

Para borrar: **Borrar partido** en la ventana de edición (pide confirmación) o **Eliminar** en el detalle (no pide confirmación).

## Asignar personas en el detalle del partido

1. En el detalle, tocá **Editar asignaciones** (o bajá hasta "Equipo Técnico Principal").
2. Abrí el rol (los vacíos dicen "Pendiente asignar").
3. Elegí la **Persona**, agregá **Notas** si hace falta y marcá **Confirmado** si ya está confirmada.
4. Tocá **Guardar**. Aparece "Asignación actualizada.".

"Asistencia confirmada N/M" muestra cuántos aceptaron desde Mi jornada. Si dos partidos de una persona se pisan, avisa "Hay conflictos de horario detectados para este partido." y marca en rojo las filas.

Los datos del partido (estado Pendiente / Confirmado / Realizado, sede, duración, observaciones) se cambian en **Datos operativos y observaciones** con **Guardar cambios**.

## Avisar a las personas asignadas

Hay tres formas:

- **Automática**: a cada persona asignada le llega un WhatsApp y un correo ("Convocatoria · Local vs Visitante") con el link a Mi jornada. Sale a las 11:00 del día del partido si empieza a las 12:00 o más tarde, o a las 22:00 del día anterior si empieza antes de las 12:00 (hora de Argentina). Se manda una sola vez por partido, solo a partidos Pendientes o Confirmados.
- **Enviar a todos** (detalle del partido): manda ya WhatsApp y correo a todos los asignados. Muestra cuántos tienen WhatsApp y correo; tocá **Confirmar envío (N)**. Resultado: "Notificación enviada — WhatsApp a/b, correo c/d, N convocados.". Se puede usar aunque el aviso automático ya haya salido.
- **Notificar** (detalle del partido, `/match/:id/notificar`): arma el mensaje y lo abre en **tu** correo o **tu** WhatsApp (**Correo a todos**, **WhatsApp a todos**, **Copiar texto**). El Portal no manda nada solo.

Al asignar a alguien nuevo desde la ventana de edición, el Portal te lleva al detalle y ofrece mandarle WhatsApp a los nuevos asignados ("Confirmar envío (N)").

Quien no tiene teléfono o correo válido en su ficha no recibe avisos: completalo en Personal. Si un aviso falló, un Admin lo ve en **Registros**.

## Grupo de WhatsApp del partido

En el detalle, sección **Grupo** ("WhatsApp operativo"): **Copiar grupo** copia un texto con el partido y cada rol con nombre y teléfono, y **Abrir WhatsApp** abre el chat con cada persona. El grupo de WhatsApp se crea a mano.

## Sincronizar con la planilla ahora

1. Tocá el ícono **Sincronizar grilla** (arriba, en computadora; muestra hace cuánto fue la última).
2. Se abre la **Vista previa**: cuántos partidos se crean, actualizan, quedan igual o se eliminan, qué personas se crean o reactivan, avisos y errores de la planilla. Todavía no cambió nada.
3. Tocá **Sincronizar**. Al terminar dice "Sincronización lista — …".

Notas:

- Trabaja con los partidos desde hoy y hasta 30 días adelante. Los partidos pasados no se tocan.
- Solo borra partidos que vinieron de la planilla; los cargados a mano no.
- Si una fila tiene un ID repetido, no se sincroniza: "El ID "X" está repetido en la planilla (…)". Corregilo en la planilla.
- Un aviso como ""Nombre" está asignado como Rol (…) pero no tiene la función "f" cargada en el portal." no frena nada: agregale la función en Personal.
- "Ya hay una sincronización en curso. Probá de nuevo en unos segundos."

## Exportar y estadísticas

- **Descargar Excel y PDF**: baja la vista actual (día o mes) en Excel y PDF a la vez ("Control de producción").
- **Estadísticas de producción** (ícono arriba): elegí **Desde** y **Hasta** y mirá las pestañas **Personas**, **Equipos**, **Producción** y **Funciones**, con filtros a la izquierda. **Exportar** baja en Excel o PDF el Resumen, la Ficha por persona y la Planilla por partido; tocá **Descargar**. En Personas, **Ver partidos asignados** muestra el detalle de una persona.
