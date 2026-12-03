# Firebase de COUPLES

1. Selecciona el proyecto Firebase **que ya usa tu app**. No crees otro para migrar datos ni asumas que el alias de `.firebaserc` es correcto. Habilita Auth por correo/contraseña y Firestore.
2. Copia `.env.example` a `.env`. Usa los cinco valores del SDK web registrados en ese proyecto. Son configuración pública del SDK, no una cuenta de servicio. No subas el archivo.
3. Corre `npm run test:rules` con Node 24, Java 21 y `firebase-tools` para probar contra Auth y Firestore locales, proyecto ficticio `demo-nido`.
4. En una actualización real, respalda los datos según tu proceso y coordina la salida de la nueva app con las reglas. La versión anterior no puede crear o unirse con las reglas nuevas, y la nueva necesita esas reglas para sus lotes y su espacio personal. Verifica en pruebas antes de tocar producción.
5. Solo al aprobarlo, desde un equipo autorizado: `npm run deploy:rules -- --project TU_ID_REAL`. Luego prueba con dos cuentas verificadas y conserva el historial de versiones. No ejecutes el comando contra otro proyecto.

Rutas: perfiles `users/{uid}`; compartidos `couples/{codigo}`; privados `personal/{uid}/{módulo}/{id}`. No hay migración masiva. Si una versión anterior dejó a quien se unía como miembro sin enlace en el perfil, repetir ese código permite recuperar ese enlace si el espacio permanece abierto.

## Reportes y bloqueo de pareja

Los bloqueos viven en `users/{uid}/blocked/{otroUid}` y solo los ve o quita quien bloqueó. Firestore valida las nuevas invitaciones en ambos sentidos. Un reporte se guarda en `safetyReports/{reporterUid}/items/{id}`, solo es legible desde la cuenta autora o administración (la otra persona no tiene acceso). El reporte del vínculo no copia conversaciones; el de un mensaje copia solo el mensaje seleccionado, previa confirmación. No se requiere backend adicional. Define en tus páginas públicas cómo moderas y eliminas estos datos. Para probar, usa mensajes ficticios.
