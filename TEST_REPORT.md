# Pruebas de COUPLES

## Ejecutadas

| Verificación | Resultado |
| --- | --- |
| `npm ci` con Node 24 | Instalación reproducible |
| TypeScript, ESLint y sintaxis de Firestore | Aprobados |
| Unitarias | 17/17 |
| Emuladores Firebase Auth y Firestore | 29/29, proyecto local `demo-nido` |
| Expo Doctor | 20/20 |
| npm audit | 0 vulnerabilidades reportadas en la fecha de la revisión |
| Exportación Metro Android e iOS | Aprobada, con configuración ficticia |
| Configuración Expo introspect y prebuild Android/iOS | Generados; no se compilaron binarios firmados |
| Perfiles EAS | Campos de desarrollo, APK interno y AAB revisados localmente; no se ejecutaron builds EAS |

Auth local cubre registro, verificación, inicio/cierre y recuperación de contraseña. Las pruebas del cierre cubren doble toque, revocación sin respuesta y fallos recuperables. Firestore comprueba lotes, colisión, tercera persona, acceso no autorizado, espacio privado, y cierre del vínculo. Una exportación de Metro no prueba un flujo real.

## Pendientes de validar en dispositivo

- Salir desde Vinculación, Ajustes y verificación; volver con Atrás; repetir con poca señal y reiniciar la app.
- Usar dos cuentas reales de prueba, incluida cancelación de invitación, sincronización y desvinculación.
- Permisos, avisos remotos, widgets y comportamiento en primer/segundo plano.
- APK/AAB e instalación Android; firma y prueba en iPhone. El repositorio no contiene la configuración Firebase del usuario ni credenciales de firma.

Firebase de producción y la rama principal no se modificaron.
