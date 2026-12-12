# Veyra

Taller de escritura para tablets Android. Manuscrito, personajes, cronología, relaciones y planificación, con guardado local y exportación.

[Descargar Veyra para Android](https://github.com/ginovalentinotomassipalios-dot/veyra/releases/latest/download/Veyra.apk). No requiere una cuenta. Android 8.0 o posterior.

La instalación nueva empieza sin novelas. Los manuscritos y las copias que se importen permanecen en el dispositivo. El repositorio no incluye obras, respaldos ni credenciales de firma.

## Código

El editor web no requiere dependencias. Ejecutá node build.cjs y abrí Veyra.html. Para generar el HTML adaptado a tablet, ejecutá node Tablet/prepare.cjs. La envoltura de Android está en Tablet/src y usa el WebView sin permiso de Internet. Para empaquetarla se necesitan JDK 17 y las herramientas del SDK de Android.
