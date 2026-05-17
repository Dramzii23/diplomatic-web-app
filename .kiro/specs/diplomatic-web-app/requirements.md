# Documento de Requisitos — DIPLOMATIC Web App

## Introducción

DIPLOMATIC Web App es una aplicación web construida con React, desplegable en Cloudflare Pages, que replica la funcionalidad de la aplicación de escritorio DIPLOMATIC (PyQt5). La aplicación permite a los usuarios gestionar eventos, importar listas de participantes desde archivos Excel, generar certificados/diplomas personalizados con plantillas de imagen, exportar PDFs individuales y por lotes, y crear imágenes para redes sociales (Facebook Story y Facebook Feed) con fotos de perfil y diplomas superpuestos.

## Glosario

- **App**: La aplicación web DIPLOMATIC desplegada en Cloudflare Pages
- **Gestor_de_Eventos**: Módulo responsable de crear, seleccionar, guardar y eliminar eventos
- **Evento**: Unidad organizativa que agrupa participantes, plantilla de certificado, fotos de perfil y archivos generados
- **Importador_Excel**: Módulo que lee archivos .xlsx y carga los nombres de participantes en la tabla editable
- **Tabla_de_Participantes**: Componente de tabla editable que muestra y permite modificar la lista de participantes de un evento
- **Generador_de_Certificados**: Módulo que superpone el nombre del participante sobre la imagen de plantilla del diploma usando Canvas API
- **Exportador_PDF**: Módulo que genera archivos PDF a partir de las imágenes de certificado generadas
- **Generador_Redes_Sociales**: Módulo que crea imágenes para Facebook Story (1080×1920) y Facebook Feed (1200×630)
- **Almacén_de_Datos**: Capa de persistencia que utiliza IndexedDB para almacenar datos de eventos, imágenes y configuraciones
- **Previsualizador**: Componente que muestra una vista previa del certificado o imagen generada antes de la exportación
- **Pantalla_de_Carga**: Pantalla inicial que muestra el logotipo de la aplicación durante 3 segundos al iniciar

## Requisitos

### Requisito 1: Pantalla de Carga

**Historia de Usuario:** Como usuario, quiero ver una pantalla de carga con el logotipo al abrir la aplicación, para tener una experiencia de inicio profesional.

#### Criterios de Aceptación

1. WHEN la App se carga en el navegador, THE Pantalla_de_Carga SHALL mostrar el logotipo de DIPLOMATIC centrado en la pantalla durante 3 segundos
2. WHEN transcurren 3 segundos desde la carga inicial, THE Pantalla_de_Carga SHALL ocultarse y THE App SHALL mostrar la interfaz principal

### Requisito 2: Gestión de Eventos

**Historia de Usuario:** Como usuario, quiero crear, seleccionar, guardar y eliminar eventos, para organizar mis certificados por evento.

#### Criterios de Aceptación

1. THE Gestor_de_Eventos SHALL mostrar un selector desplegable (combo box) con todos los eventos existentes
2. WHEN el usuario hace clic en "Nuevo Evento", THE Gestor_de_Eventos SHALL solicitar un nombre para el evento mediante un diálogo de entrada de texto
3. WHEN el usuario confirma el nombre del nuevo evento, THE Gestor_de_Eventos SHALL crear el evento y seleccionarlo como evento activo en el selector desplegable
4. WHEN el usuario selecciona un evento diferente en el selector desplegable, THE Gestor_de_Eventos SHALL cargar los datos del evento seleccionado en la Tabla_de_Participantes
5. WHEN el usuario hace clic en "Guardar Evento", THE Gestor_de_Eventos SHALL persistir todos los datos del evento activo en el Almacén_de_Datos
6. WHEN el usuario hace clic en "Borrar Evento" y confirma la acción, THE Gestor_de_Eventos SHALL eliminar el evento seleccionado del Almacén_de_Datos y del selector desplegable
7. IF el usuario intenta guardar sin tener un evento seleccionado, THEN THE Gestor_de_Eventos SHALL mostrar un mensaje de error indicando que no hay evento seleccionado

### Requisito 3: Importación de Datos desde Excel

**Historia de Usuario:** Como usuario, quiero importar una lista de participantes desde un archivo Excel (.xlsx), para no tener que escribir los nombres manualmente.

#### Criterios de Aceptación

1. WHEN el usuario hace clic en "Subir Excel", THE Importador_Excel SHALL abrir un selector de archivos que acepte únicamente archivos con extensión .xlsx
2. WHEN el usuario selecciona un archivo .xlsx válido, THE Importador_Excel SHALL leer la primera columna del archivo y cargar los nombres en la Tabla_de_Participantes
3. IF el archivo seleccionado no es un archivo .xlsx válido o está corrupto, THEN THE Importador_Excel SHALL mostrar un mensaje de error descriptivo

### Requisito 4: Tabla de Participantes Editable

**Historia de Usuario:** Como usuario, quiero editar los nombres de los participantes directamente en la tabla, y agregar o eliminar filas, para ajustar la lista según sea necesario.

#### Criterios de Aceptación

1. THE Tabla_de_Participantes SHALL mostrar los nombres de los participantes del evento activo en una tabla de una columna editable
2. WHEN el usuario hace doble clic en una celda de la tabla, THE Tabla_de_Participantes SHALL permitir la edición en línea del nombre del participante
3. WHEN el usuario termina de editar un nombre, THE Tabla_de_Participantes SHALL actualizar el nombre del participante y regenerar la imagen temporal del certificado correspondiente
4. WHEN el usuario hace clic en "Agregar Fila", THE Tabla_de_Participantes SHALL añadir una nueva fila al final de la tabla con texto placeholder "Escribir aqui..."
5. WHEN el usuario selecciona una fila y hace clic en "Eliminar Fila" y confirma la acción, THE Tabla_de_Participantes SHALL eliminar la fila seleccionada y su imagen temporal asociada

### Requisito 5: Carga de Plantilla de Certificado

**Historia de Usuario:** Como usuario, quiero cargar una imagen de plantilla de diploma, para usarla como fondo de los certificados generados.

#### Criterios de Aceptación

1. WHEN el usuario hace clic en "Subir Imagen", THE App SHALL abrir un selector de archivos que acepte archivos de imagen (PNG, JPG, BMP)
2. WHEN el usuario selecciona una imagen válida, THE App SHALL mostrar la imagen seleccionada en el área de vista previa del certificado
3. THE App SHALL utilizar la imagen cargada como plantilla base para la generación de todos los certificados del evento activo

### Requisito 6: Personalización de Fuente del Nombre

**Historia de Usuario:** Como usuario, quiero ajustar el tamaño de la fuente del nombre que aparece en el certificado, para que se vea correctamente en la plantilla.

#### Criterios de Aceptación

1. THE App SHALL proporcionar un control deslizante (slider o dial) para ajustar el tamaño de la fuente del nombre del participante en el certificado
2. WHEN el usuario modifica el valor del control de tamaño de fuente, THE Previsualizador SHALL actualizar la vista previa del certificado en tiempo real reflejando el nuevo tamaño de fuente

### Requisito 7: Generación y Exportación de PDF Individual

**Historia de Usuario:** Como usuario, quiero generar y descargar un PDF del certificado de un participante seleccionado, para poder imprimirlo o enviarlo individualmente.

#### Criterios de Aceptación

1. WHEN el usuario selecciona un participante en la Tabla_de_Participantes y hace clic en "Exportar PDF", THE Exportador_PDF SHALL generar un archivo PDF con la plantilla de certificado y el nombre del participante superpuesto
2. THE Exportador_PDF SHALL generar el PDF con tamaño de página carta (11 × 8.5 pulgadas) en orientación horizontal y resolución de 300 DPI
3. THE Exportador_PDF SHALL posicionar el nombre del participante centrado horizontalmente al 65% de la altura vertical de la página
4. WHEN el PDF se genera exitosamente, THE Exportador_PDF SHALL iniciar la descarga del archivo PDF en el navegador del usuario


### Requisito 8: Exportación de PDFs por Lotes

**Historia de Usuario:** Como usuario, quiero exportar los certificados de todos los participantes de un evento a la vez, para ahorrar tiempo cuando tengo muchos participantes.

#### Criterios de Aceptación

1. WHEN el usuario hace clic en "Exportar Todos los PDFs", THE Exportador_PDF SHALL generar un archivo PDF individual por cada participante en la Tabla_de_Participantes
2. THE Exportador_PDF SHALL empaquetar todos los PDFs generados en un archivo ZIP para su descarga
3. WHILE la exportación por lotes está en progreso, THE App SHALL mostrar un indicador de progreso con el número de certificados procesados sobre el total
4. IF la Tabla_de_Participantes está vacía al intentar la exportación por lotes, THEN THE Exportador_PDF SHALL mostrar un mensaje indicando que no hay participantes para exportar

### Requisito 9: Generación de Imágenes para Redes Sociales — Facebook Story

**Historia de Usuario:** Como usuario, quiero generar una imagen de Facebook Story con el diploma y la foto de perfil del participante, para compartir en redes sociales.

#### Criterios de Aceptación

1. WHEN el usuario selecciona un participante y solicita la generación de imagen para redes sociales, THE Generador_Redes_Sociales SHALL crear una imagen de 1080×1920 píxeles (formato Facebook Story)
2. THE Generador_Redes_Sociales SHALL componer la imagen de Facebook Story con: una imagen de fondo predefinida, la imagen del certificado rotada -14.6 grados posicionada en la zona inferior, la foto de perfil del participante rotada 8.5 grados con sombra posicionada en la zona superior izquierda
3. WHEN la imagen de Facebook Story se genera exitosamente, THE Generador_Redes_Sociales SHALL permitir la descarga de la imagen en formato PNG

### Requisito 10: Generación de Imágenes para Redes Sociales — Facebook Feed

**Historia de Usuario:** Como usuario, quiero generar una imagen de Facebook Feed con el diploma del participante, para compartir en publicaciones de Facebook.

#### Criterios de Aceptación

1. WHEN el usuario selecciona un participante y solicita la generación de imagen para Facebook Feed, THE Generador_Redes_Sociales SHALL crear una imagen de 1200×630 píxeles (formato Facebook Feed)
2. THE Generador_Redes_Sociales SHALL componer la imagen de Facebook Feed con: una imagen de fondo predefinida y la imagen del certificado rotada -15 grados posicionada en la zona derecha
3. WHEN la imagen de Facebook Feed se genera exitosamente, THE Generador_Redes_Sociales SHALL permitir la descarga de la imagen en formato PNG

### Requisito 11: Carga de Foto de Perfil del Participante

**Historia de Usuario:** Como usuario, quiero subir una foto de perfil para cada participante, para usarla en las imágenes de redes sociales.

#### Criterios de Aceptación

1. WHEN el usuario selecciona un participante en la Tabla_de_Participantes y hace clic en "Subir Foto", THE App SHALL abrir un selector de archivos que acepte archivos de imagen (PNG, JPG, BMP)
2. WHEN el usuario selecciona una imagen válida, THE App SHALL asociar la imagen al participante seleccionado y almacenarla en el Almacén_de_Datos vinculada al evento activo
3. IF la imagen seleccionada está en formato PNG, THEN THE App SHALL convertirla a formato JPG antes de almacenarla
4. WHEN el usuario selecciona un participante que tiene foto de perfil asociada, THE App SHALL mostrar la foto de perfil en el área de vista previa de redes sociales

### Requisito 12: Vista Previa del Certificado

**Historia de Usuario:** Como usuario, quiero ver una vista previa del certificado antes de exportarlo, para verificar que el nombre y la plantilla se ven correctamente.

#### Criterios de Aceptación

1. WHEN el usuario selecciona un participante en la Tabla_de_Participantes, THE Previsualizador SHALL mostrar una vista previa del certificado con la plantilla cargada y el nombre del participante superpuesto
2. THE Previsualizador SHALL actualizar la vista previa cada vez que se modifique el nombre del participante, el tamaño de fuente o la plantilla de imagen
3. THE Previsualizador SHALL renderizar la vista previa utilizando Canvas API del navegador

### Requisito 13: Persistencia de Datos

**Historia de Usuario:** Como usuario, quiero que mis datos de eventos se guarden automáticamente, para poder retomar mi trabajo en sesiones futuras.

#### Criterios de Aceptación

1. THE Almacén_de_Datos SHALL utilizar IndexedDB para almacenar los datos de eventos, incluyendo: nombre del evento, lista de participantes con sus nombres, fotos de perfil asociadas (como blobs), imagen de plantilla del certificado y configuración de fuente
2. WHEN el usuario guarda un evento, THE Almacén_de_Datos SHALL serializar los datos del evento a formato JSON y persistirlos en IndexedDB
3. WHEN la App se carga y existen datos guardados previamente, THE Almacén_de_Datos SHALL restaurar la lista de eventos en el selector desplegable
4. IF IndexedDB no está disponible en el navegador, THEN THE Almacén_de_Datos SHALL mostrar un mensaje informando al usuario que la persistencia de datos no está disponible

### Requisito 14: Despliegue en Cloudflare Pages

**Historia de Usuario:** Como desarrollador, quiero que la aplicación sea desplegable como sitio estático en Cloudflare Pages, para tener un hosting rápido y económico.

#### Criterios de Aceptación

1. THE App SHALL ser una aplicación React de una sola página (SPA) que se compile a archivos estáticos (HTML, CSS, JS)
2. THE App SHALL realizar todo el procesamiento de imágenes y PDFs en el lado del cliente (navegador) sin requerir un servidor backend
3. THE App SHALL incluir un archivo de configuración compatible con Cloudflare Pages para el despliegue automático

### Requisito 15: Serialización y Deserialización de Datos de Evento

**Historia de Usuario:** Como usuario, quiero poder exportar e importar los datos de un evento, para compartirlos o hacer respaldos.

#### Criterios de Aceptación

1. WHEN el usuario solicita exportar los datos de un evento, THE Almacén_de_Datos SHALL serializar el evento completo (participantes, configuración, referencias a imágenes) a formato JSON
2. WHEN el usuario importa un archivo JSON de evento, THE Almacén_de_Datos SHALL deserializar los datos y restaurar el evento en la aplicación
3. FOR ALL eventos válidos, serializar y luego deserializar un evento SHALL producir un objeto de evento equivalente al original (propiedad de ida y vuelta)
