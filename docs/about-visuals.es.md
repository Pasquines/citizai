# Imágenes de la página Sobre Citizai

Los diagramas, los íconos de principios y la comparación pertenecen a la página pública
y bilingüe `/about`. Los gráficos son esquemas con etiquetas, no mapas geográficos.
Las alertas aparecen como planificadas, no como disponibles hoy.

## De dónde salen las capturas

Las imágenes en inglés y español de `client/public/images/about/` se capturaron
de la app de desarrollo en funcionamiento, en modo claro, el 28 de noviembre de 2026:

- **Feed:** historias públicas reales de RSS mostradas por el componente real del feed,
  con su búsqueda normal en el navegador. No se cambió el texto, los datos ni el orden de ningún
  artículo. La atribución del editor y de la fuente sigue visible.
- **Medidas:** el diálogo real de búsqueda de medidas, antes de buscar. No se muestran medidas,
  números, autores ni estados inventados.
- **Calendario:** el componente real del calendario con eventos de demostración ficticios y claramente
  etiquetados, cargados solo en ese navegador. Esos eventos no se guardaron en la
  base de datos y no son reuniones programadas de verdad.

Todas las capturas usan la identidad de prueba de desarrollo de Clerk, dedicada y protegida.
Se excluyen los encabezados de la cuenta, los nombres de cuenta, los correos, los calendarios personales y los datos
privados de usuarios. Los extractos de noticias públicas, sin cambios, pueden mencionar a figuras públicas. El estado de
autenticación nunca se guarda. El navegador de captura bloquea las escrituras de la aplicación,
así que no corren peticiones de IA pagadas ni importaciones de RSS.
Los pies de foto y el texto alternativo identifican el calendario de demostración.

El script `e2e/capture-about.ts`, solo para desarrollo, reproduce las capturas. Requiere
las protecciones existentes del acceso de prueba con sesión iniciada, una app de desarrollo en funcionamiento,
el ejecutable de Chromium incluido e ImageMagick. No debe apuntar a producción:

```sh
NODE_ENV=development node --import tsx e2e/capture-about.ts
```

Las capturas originales se quedan en `generated-artifacts/about-captures/`, que está ignorado.
Solo se publican variantes WebP de 720 px y 1440 px, optimizadas y sin metadatos. Las imágenes
que quedan más abajo en la página declaran sus dimensiones, usan fuentes adaptables y cargan cuando hacen falta.
Los extractos de noticias públicas siguen atribuidos a sus editores originales; la
licencia MIT del código del repositorio no les cambia la licencia.

## Crédito del socio

El socio de diseño es **Opsin**. Comentarios en el código marcan dónde irá su enlace
en Sobre Citizai, Colaboraciones y el README. No adivines ni añadas un destino
hasta que el socio lo dé.
