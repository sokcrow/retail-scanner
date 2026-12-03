# Retail Scanner

Aplicación móvil para escaneo de códigos de barras, gestión de etiquetado, consulta de precios y administración de promociones, con almacenamiento local y funcionamiento offline.

## Versión 0.1.0
Adaptación del código completo compartido en el chat. Mantiene las diez pantallas, CODE128, el marco de escaneo, batches, reetiquetado, clasificación naranja/amarillo, precios MXN y cinco tipos de ofertas. Se reorganizaron componentes y estilos y se endurecieron las validaciones y el manejo de errores de almacenamiento. No es una copia byte a byte. Pendiente probar cámara, lector externo, datos y compilación en Android.

## Generar el primer APK
Requisitos: Node.js compatible con Expo SDK 56, Git y una cuenta Expo. Desde una terminal:

```sh
git clone https://github.com/sokcrow/retail-scanner.git
cd retail-scanner
npm install
npx expo install --fix
npx expo-doctor
npx eas-cli@latest login
npx eas-cli@latest update:configure
npx eas-cli@latest build --platform android --profile preview
```

Si EAS solicita crear/vincular el proyecto o generar credenciales Android, acepta con tu propia cuenta. Guarda los cambios de app.json y package-lock.json en el repositorio. Instala el APK desde el enlace de la compilación. No requiere Expo Go. Las funciones locales no requieren Internet.

## Publicar actualizaciones
Una vez vinculado EAS Update y compilado el primer APK:
```sh
npx eas-cli@latest update --channel preview --environment preview --message "Descripción del cambio"
```
Para cambios nativos, aumenta expo.version en app.json y genera otro APK con la misma clave de firma y el mismo identificador com.sokcrow.retailscanner. Instala encima de la versión anterior. GitHub por sí solo no publica actualizaciones OTA.

## Datos y privacidad
Se mantienen las claves scanner_pending_v50, scanner_database_v50 y scanner_batch_v50 y los campos originales. Expo Go y el APK independiente tienen almacenamientos separados. Antes de migrar datos, se necesita un respaldo/exportación desde la versión antigua; no borres Expo Go todavía. No subas bases de datos de trabajo, respaldos ni credenciales al repositorio. Actualmente el repositorio es público.
