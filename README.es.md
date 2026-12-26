# <img src="src/icons/icon-128.png" width="40" height="40" align="top" alt=""> Split Search

[English](README.md) | [简体中文](README.zh-CN.md) | [繁體中文](README.zh-TW.md) | **Español**

Compara los resultados de dos buscadores en la vista dividida de Chrome o busca texto e imágenes mientras lees.

**[Instalar](https://chromewebstore.google.com/detail/Split%20Search/ebefmgpipceocigodihbbbhdiagmjdak "Chrome Web Store")** (Chrome&nbsp;155+)

<p>
  <a href="assets/readme/es/hero.png">
    <picture>
      <source media="(max-width: 640px)" srcset="assets/readme/es/hero-mobile.png">
      <img src="assets/readme/es/hero.png" alt="Resultados de «rust ownership» en DuckDuckGo a la izquierda y Bing a la derecha">
    </picture>
  </a>
</p>

## Pruébalo ahora

**Compara resultados.** Busca [rust ownership en DuckDuckGo](https://duckduckgo.com/?q=rust+ownership). Pulsa **Split Search** en la barra de herramientas y elige **Bing**. Para cambiar el buscador de la derecha sin volver a escribir, usa el mismo icono o un acceso directo de teclado.

**Busca mientras lees.** Selecciona **Graydon Hoare** en el [artículo sobre Rust](https://en.wikipedia.org/wiki/Rust_(programming_language)), haz clic derecho y elige «Buscar … con Bing en vista dividida». El artículo sigue a la izquierda. Para buscar por imagen, haz clic derecho en una imagen con URL propia.

<p>
  <a href="assets/readme/es/reading.png">
    <picture>
      <source media="(max-width: 640px)" srcset="assets/readme/es/reading-mobile.png">
      <img src="assets/readme/es/reading.png" alt="Graydon Hoare seleccionado en Wikipedia a la izquierda y los resultados de Bing a la derecha">
    </picture>
  </a>
</p>

## Busca desde la barra de direcciones

Asigna un **atajo** a cada combinación para conservar tu buscador predeterminado. Si **usas una combinación como predeterminada**, la vista se divide al buscar directamente o al arrastrar texto a la barra de pestañas. La barra de direcciones deja de mostrar sugerencias de búsqueda.

Puedes añadir tus propios buscadores. En la combinación predeterminada de la extensión, el buscador de la derecha puede cambiar automáticamente según las palabras clave o el sistema de escritura.

<details>
<summary>Configurar una combinación y su atajo</summary>

1. En los ajustes de Split Search, abre «Combinaciones» y elige los dos buscadores. Si se te pide, concede acceso al de la izquierda.
2. En «Añadir a Chrome», copia la URL de la combinación y pulsa «Abrir los ajustes de búsqueda de Chrome».
3. Junto a «Búsquedas en el sitio» («Búsqueda en sitios»), pulsa «Añadir» («Agregar»). Escribe un nombre y un atajo como `gb`, pega la URL en el campo con %s y confirma.
4. Escribe `gb` en la barra de direcciones, pulsa Tab y escribe tu consulta. Para usar esa combinación de forma predeterminada, abre su menú ⋮ y pulsa «Elegir como predeterminado» («Configurar como predeterminado»).

La URL solo abre el buscador de la izquierda en modo incógnito, en dispositivos sin la extensión o si aún no le has dado permiso de acceso.

</details>

## Privacidad

Solo los buscadores que eliges reciben tus consultas, el texto seleccionado y las URL de las imágenes. Split Search no usa servidores propios ni incluye publicidad o sistemas de seguimiento. [Política de privacidad](https://pine2d.github.io/split-search/privacy) (en inglés)

<details>
<summary>¿Qué datos lee y guarda Split Search?</summary>

La extensión lee la URL de la combinación al buscar y la de la pestaña activa al pulsar el icono. Las procesa en tu dispositivo sin guardarlas. Solo lee el texto seleccionado o la URL de la imagen si usas su menú contextual. Las consultas se borran de la memoria del navegador al cerrarlo.

</details>

---

<details>
<summary>Ventanas estrechas y cierre de pestañas</summary>

Si la ventana mide **menos de 960 px** de ancho, los resultados se abren en pestañas contiguas de forma predeterminada. El segundo buscador se abre en segundo plano. Al buscar con el botón derecho, Chrome cambia a la pestaña de resultados.

En «Combinaciones» puedes activar «Cerrar ambas pestañas al cerrar una». Esta opción, desactivada de forma predeterminada, solo afecta a las vistas divididas de búsqueda que abre Split Search en la sesión actual, incluso si sigues un enlace. Las búsquedas con clic derecho y las pestañas contiguas se cierran por separado.

Con esta opción activa, si cierras una pestaña justo después de separar la vista dividida, **la otra también podría cerrarse**.

</details>

<details>
<summary>Instalar o actualizar manualmente desde un archivo ZIP</summary>

1. Descarga `split-search-<versión>.zip` de [Releases](https://github.com/pine2D/split-search/releases/latest) y descomprímelo.
2. Abre `chrome://extensions`, activa «Modo Desarrollador» («Modo de desarrollador»), pulsa «Cargar descomprimida» («Cargar extensión sin empaquetar») y elige la carpeta descomprimida.

Para actualizar, descomprime la nueva versión en **la misma carpeta** y pulsa «Volver a cargar» en la tarjeta de la extensión. Si cambias de carpeta, Chrome la tratará como otra extensión con ajustes independientes.

</details>
