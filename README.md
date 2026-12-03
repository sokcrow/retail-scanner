# Retail Scanner

**Estado del proyecto: ALFA temprana / experimental.** Retail Scanner todavía está en desarrollo activo. Las versiones `0.x.y` son iteraciones de prueba y no representan una versión estable ni completa. No se anunciará una versión 1.0, final o estable, ni se cambiará la etapa de desarrollo, sin aprobación expresa del propietario. Mantener los tags numéricos compatibles con el actualizador; identificar las versiones como ALFA en la documentación y comunicaciones. Priorizar pruebas reales, preservación de datos locales y respaldos antes de considerar una etapa posterior.

Aplicación Android independiente para etiquetado, códigos de barras, precios MXN y promociones. Los datos se almacenan localmente y las funciones de trabajo no necesitan Internet.

## Compilación sin servicios Expo
Se usa GitHub Actions + Gradle. Las librerías Expo y el comando local prebuild se conservan para generar Android y mantener la cámara; no se requiere cuenta Expo, Expo Go, EAS ni actualizaciones OTA.

### Configuración inicial (una vez)
Genera una clave privada de firma en tu propio equipo con Java JDK 17:

```sh
keytool -genkeypair -v -keystore retail-scanner.jks -storetype PKCS12 -alias retail-scanner -keyalg RSA -keysize 2048 -validity 10000
```

Guarda la clave y la contraseña en un lugar seguro fuera de GitHub. No subas la clave al repositorio ni la compartas en chats. Para convertir el archivo a Base64 en Linux/macOS:

```sh
base64 < retail-scanner.jks | tr -d '\n'
```

En PowerShell:
```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes((Resolve-Path 'retail-scanner.jks')))
```

En Settings > Secrets and variables > Actions crea estos secretos de repositorio:
- ANDROID_KEYSTORE_BASE64: contenido Base64 del archivo.
- ANDROID_KEYSTORE_PASSWORD: contraseña del almacén.
- ANDROID_KEY_ALIAS: retail-scanner.
- ANDROID_KEY_PASSWORD: contraseña de la clave (la misma del almacén para PKCS12).

No compartas el valor Base64: contiene la clave privada. Conserva una copia segura independiente de GitHub.

### Primera instalación y nuevas versiones
1. Abre Actions > Android APK > Run workflow, rama main.
2. Si el flujo termina correctamente, abre Releases y descarga retail-scanner.apk.
3. Android puede solicitar permiso para instalar aplicaciones desde el navegador.
4. Para publicar otra versión, modifica el código y, si corresponde, expo.version en app.json; vuelve a ejecutar el workflow. El código de versión Android aumenta según el número de ejecución. Instala encima de la anterior con la misma firma y paquete com.sokcrow.retailscanner.

El flujo admite publicación manual y automática según los cambios descritos abajo. Las pruebas físicas y la validación del actualizador siguen pendientes; una compilación exitosa no implica estabilidad.

## Datos y privacidad
Se conservan las claves scanner_pending_v50, scanner_database_v50 y scanner_batch_v50 y los campos originales. El APK no hereda automáticamente datos de Expo Go. No desinstales la versión antigua antes de exportar tus datos. No publiques respaldos, datos de productos o credenciales; el repositorio es público. El código fue adaptado del original y no es una copia exacta.

## Iconos y actualizaciones
El diseño fuente está en `assets/icon.webp`; el workflow genera los PNG de Android. Para generar el proyecto nativo fuera de Actions, instala Pillow y ejecuta `python3 scripts/prepare-icons.py` antes de prebuild. Los commits a main que modifiquen app.json e incluyan `[apk]` en el mensaje disparan una compilación de release; el disparo manual sigue disponible.

## Actualizador dentro de la app (0.1.2+)
Desde Inicio, Retail Scanner consulta únicamente la última release pública de este repositorio, compara el código de versión Android y permite descargar el APK a la caché. Android valida la firma de la actualización y solicita confirmación. Si se solicita, permite instalar apps desconocidas desde Retail Scanner. La aplicación conserva su funcionamiento local sin conexión. La versión inicial que incorpora el actualizador debe instalarse manualmente una vez desde Releases. El actualizador requiere verificar su funcionamiento en un Android real.
