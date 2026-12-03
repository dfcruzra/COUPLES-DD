# Arquitectura de COUPLES

- **Entrada:** el layout raíz decide exclusivamente con `Stack.Protected` según restauración, invitado, correo sin verificar o sesión verificada. `(app)/(tabs)/index` representa «/»; no hay un segundo índice que haga redirecciones. No se monta el espacio de trabajo sin un perfil.
- **Auth:** Firebase usa AsyncStorage en React Native. El perfil se escucha tras la verificación, se recupera si el registro quedó incompleto y ofrece reintento si no responde. Una actualización de membresía pendiente no cambia de espacio antes del reconocimiento del servidor.
- **Modo personal:** `PersonalProvider` apunta a `personal/{uid}`, sin requerir pareja. Usa los mismos módulos que admiten datos individuales. El estado de la invitación vive en Vinculación y no impide usar el resto de la app.
- **Modo compartido:** `CoupleProvider` apunta a `couples/{id}`. El Inicio alterna entre ambos espacios cuando el vínculo está activo. Al cambiar el ámbito se vuelven a montar las pantallas y sus suscripciones. No se copian datos personales a una pareja.
- **Salida:** se concede un plazo corto a la baja del token de notificaciones, sin consultar el perfil remoto. Se cierra Auth y se limpian recordatorios, última respuesta y widget por separado.
- **Datos:** para crear o unir una pareja se guarda la membresía y el enlace del perfil en un lote. Si el lote falla, no se aplica ninguna mitad.
