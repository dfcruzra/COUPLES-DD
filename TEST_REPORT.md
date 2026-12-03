# Pruebas y límites de la preparación nativa

Preparación desde `main` después de fusionar el PR #1. Los resultados con `demo-nido` no usaron ningún proyecto Firebase real.

| Verificación | Resultado |
| --- | --- |
| `npm ci`, TypeScript, ESLint y sintaxis de Firestore | Correctos |
| Unitarias | 21/21, incluido preflight, Auth y sesión |
| Emuladores Firebase Auth y Firestore | 32/32, incluidos cancelación, bloques en ambas direcciones y verificación del reporte |
| Expo Doctor | 20/20 |
| npm audit | 0 vulnerabilidades reportadas durante la revisión |
| Generación nativa Expo Android/iOS e introspect | Correctas. El target y la app iOS comparten App Group; APNs no se añade con push desactivado. |
| Gradle APK/AAB sin cuentas | Intentado con credenciales de prueba y configurado para comprobación en GitHub Actions; consultar la ejecución nativa del PR. |
| iOS completo | El entorno Linux genera el proyecto pero no ejecuta Xcode; se configuró una compilación de simulador en GitHub Actions. |

Las compilaciones demo no se conectan a tus cuentas y no son para Play ni TestFlight. No se ejecutaron builds EAS desde tus cuentas y no se desplegaron reglas de producción.

## Pruebas que faltan antes de distribuir

1. Probar la instalación y el arranque en tus dos teléfonos con una configuración de pruebas real.
2. Completar registro, reinicio de sesión, verificación, cierre offline y vinculación. Al separarte, la otra persona debe poder completar el cierre y tus tareas privadas deben continuar.
3. Probar bloquear, quitar bloqueo, reportar un mensaje ficticio y comprobar que el otro usuario no puede leer el reporte. Revisa el reporte en Firebase Console.
4. Verificar recordatorios; si se habilita push, probar FCM/APNs en builds firmados. Instalar/retirar también el widget.
5. Generar candidatos con los IDs y las firmas definitivos, y completar las políticas/consentimientos de [tiendas](STORE_CHECKLIST.md).
