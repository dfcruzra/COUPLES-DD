# Auditoría de COUPLES

| Hallazgo | Cambio |
| --- | --- |
| «Salir» consultaba Firestore y podía quedarse esperando datos | Auth cierra con revocación remota acotada y limpieza local independiente |
| Dos decisiones simultáneas de navegación para el índice | Un único control en el layout raíz con rutas protegidas |
| Crear o aceptar código podía dejar la membresía escrita sin perfil | Lote indivisible verificado por reglas con `getAfter` |
| Invitación obligatoria y pantalla de espera bloqueante | Espacio personal separado y gestión del código desde Vinculación |
| Desvinculación podía eliminar el documento padre antes de que la otra persona limpiara | Confirmación de limpieza por integrante y cierre previo de nuevas escrituras |
| Texto de chat en payload remoto y dependencias transitivas desactualizadas | Avisos genéricos y versiones compatibles verificadas con Expo y npm audit |

La causa del bloqueo de salida por red se confirmó en código. La reproducción del bucle original en un iPhone y la confirmación de navegación nativa en dispositivo quedan pendientes. Consulta [TEST_REPORT.md](TEST_REPORT.md).
