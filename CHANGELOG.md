# Historial

## 0.1.9 ALFA — Gafete Digital
- Ya puedes guardar y borrar tu gafete digital.

## 0.1.8 ALFA — Gafete Digital de demostración
- Nuevo módulo con aviso de privacidad y uso responsable, casilla de aceptación expresa y cancelación.
- Un único gafete ficticio, sin datos personales ni códigos utilizables en cajas o control de acceso.
- Almacenamiento local protegido del consentimiento y registro de prueba, autenticación del dispositivo y bloqueo de capturas dentro del módulo.
- Permite eliminar el registro y consentimiento; oculta la demostración al salir al fondo.
- Uso operativo deshabilitado hasta autorización empresarial. Sin cambios al escáner, pendientes ni actualizador. Pendiente prueba física.

## 0.1.7 ALFA — Aviso automático de actualización
- Ventana emergente al detectar una versión nueva, con número de versión y mejoras en español.
- Actualizar ahora descarga desde la aplicación; Más tarde permite seguir trabajando sin bloquear el escáner.
- Comprueba al abrir Inicio, volver al primer plano y cada cinco minutos mientras Inicio está visible.
- Evita repetir el mismo aviso durante 30 minutos de la sesión; vuelve a avisar al iniciar una nueva sesión o detectar otra versión.
- Sin cambios en el escáner, almacenamiento local ni funciones temporalmente desactivadas. Pendiente prueba en Android.

## 0.1.6 ALFA — Escaneo y pendientes solamente
- Inicio simplificado: Escanear códigos y Pendientes.
- Visualización del código numérico y CODE128 para el lector de la computadora.
- Precios, promociones, nombres y catálogo local desactivados temporalmente, sin borrar la base existente.
- Al marcar Listo y siguiente, se retira el código de pendientes sin escribir al catálogo desactivado.
- Se mantiene el escaneo manual, filtros, marco y actualizador. Pendiente validar en dispositivo.

## 0.1.5 ALFA — Marco visible y actualizaciones claras
- Cámara contenida en un recuadro blanco fijo, que cambia a verde al pulsar Escanear.
- Controles y mensajes fuera de la vista de cámara para evitar que desaparezcan detrás de la imagen.
- Solo se acepta un código numérico completo dentro de la ventana de cámara; se mantiene la lectura manual y el rechazo de QR.
- Pantalla de actualizaciones sin número de build visible y con notas de cambios en español, sin enlaces largos.
- Sin cambios en los datos guardados. Pendiente confirmar visualización y lectura en el teléfono.

## 0.1.4 ALFA — Escaneo manual y filtro de productos
- Solo registra una lectura por pulsación; ventana de 2.8 segundos y dos lecturas coincidentes.
- Solo formatos lineales con dígitos ASCII; excluye QR, códigos 2D, texto y enlaces. Conserva ceros iniciales y valida dígitos de control EAN/UPC-A/ITF-14.
- Exige geometría válida dentro del marco y muestra el motivo si no se confirma. Aplica a pendientes y consulta de precio.
- No modifica datos existentes. Incluye pruebas unitarias de reglas; pendiente prueba física de enfoque y geometría.

## 0.1.3 ALFA — Diagnóstico y recuperación de cámara
- Permiso de cámara explícito, refresco de permisos al volver a la app y acceso a Ajustes si está bloqueado.
- Vista previa con tamaño explícito, formatos de códigos configurados, confirmación de inicio y captura de errores nativos.
- Reintento de cámara y reinicio al volver al primer plano; aviso si no inicia en 12 segundos.
- Corrección experimental pendiente de confirmar en el dispositivo afectado. Sin cambios al almacenamiento local.

## 0.1.2 — Actualizador integrado
- Consulta de la última release pública de GitHub desde Inicio, automática y manual.
- Comparación del build nativo, descarga del APK con progreso y verificación de tamaño.
- Instalación mediante el instalador de Android y permiso explícito del usuario; no se instala silenciosamente.
- Conserva el paquete, la firma y las claves de almacenamiento. Pendiente prueba en dispositivo.

## 0.1.1 — Icono de Retail Scanner
- Nuevo icono de inicio de Android basado en la imagen aprobada, con versión adaptativa.
- Sin cambios de lógica, almacenamiento local ni firma.

## 0.1.0 — Android independiente
- Adaptación de las pantallas, datos, CODE128 y flujo de batches originales.
- Compilación y publicación mediante GitHub Actions y Gradle, sin EAS ni Expo Go.
- Firma privada mediante secretos de GitHub.
- Pendiente primera compilación, configuración de firma y pruebas en dispositivo.
