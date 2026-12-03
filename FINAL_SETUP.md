# Qué falta configurar antes de instalar

Sigue [el paso a paso exacto para Windows, Android e iPhone](RELEASE_WINDOWS.md).

1. Prepara `.env` para **el Firebase existente** siguiendo [FIREBASE_SETUP.md](FIREBASE_SETUP.md). No envíes cuentas de servicio ni archivos de firma por chat.
2. Antes de actualizar las reglas de producción, prueba con dos cuentas de prueba. Valida registro, verificación, salir desde Vinculación, volver con Atrás, modo avión y reconexión, crear/cancelar invitación, unirse y desvincular con datos privados conservados.
3. Si vas a distribuir, configura la firma desde tu cuenta, el proyecto EAS y sus variables. Sigue [BUILD_GUIDE.md](BUILD_GUIDE.md). Los avisos remotos y widgets se prueban en dispositivos físicos con una compilación nativa.
4. Revisa la lista real de verificaciones y pendientes en [TEST_REPORT.md](TEST_REPORT.md).
