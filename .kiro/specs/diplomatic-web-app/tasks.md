# Plan de Implementación: DIPLOMATIC Web App

## Resumen

Implementación incremental de la aplicación DIPLOMATIC Web App usando React 18 + TypeScript + Vite + Tailwind CSS. Se construyen primero los modelos de datos e interfaces, luego los servicios de lógica de negocio, después los componentes de UI, y finalmente se integra todo. Los tests basados en propiedades (fast-check) y tests unitarios se intercalan con la implementación para detectar errores temprano.

## Tareas

- [x] 1. Configuración del proyecto y estructura base
  - [x] 1.1 Inicializar proyecto Vite con React 18 + TypeScript + Tailwind CSS
    - Ejecutar `npm create vite@latest` con template `react-ts`
    - Instalar dependencias: `pdf-lib`, `xlsx`, `jszip`, `idb`, `file-saver`, `@types/file-saver`
    - Instalar dependencias de desarrollo: `vitest`, `fast-check`, `@testing-library/react`, `@testing-library/jest-dom`, `fake-indexeddb`, `jsdom`
    - Configurar `vitest` en `vite.config.ts` con entorno `jsdom`
    - Configurar Tailwind CSS con `postcss` y `tailwind.config.ts`
    - _Requisitos: 14.1, 14.2_

  - [x] 1.2 Definir modelos de datos e interfaces TypeScript
    - Crear `src/models/types.ts` con interfaces: `DiplomaticEvent`, `Participant`, `FontConfig`, `EventExportData`, `ParticipantExportData`
    - Crear `src/services/interfaces.ts` con interfaces de todos los servicios: `ICertificateGeneratorService`, `IPDFExporterService`, `ISocialMediaGeneratorService`, `IExcelImporterService`, `IStorageService`, `IZipPackagerService`
    - _Requisitos: 13.1, 15.1, 15.2_

- [x] 2. Implementar StorageService (persistencia IndexedDB)
  - [x] 2.1 Implementar StorageService con idb
    - Crear `src/services/StorageService.ts`
    - Implementar métodos: `saveEvent`, `loadEvent`, `listEvents`, `deleteEvent`, `exportEventJSON`, `importEventJSON`, `isAvailable`
    - Configurar esquema IndexedDB: base de datos `diplomatic-web-app`, versión 1, object store `events` con keyPath `name`
    - Implementar serialización/deserialización JSON con conversión Base64 para blobs de imágenes
    - Implementar detección de disponibilidad de IndexedDB
    - _Requisitos: 2.5, 13.1, 13.2, 13.3, 13.4, 15.1, 15.2, 15.3_

  - [x] 2.2 Test de propiedad: ida y vuelta de serialización de eventos
    - **Propiedad 1: Ida y vuelta de serialización de eventos**
    - Generar objetos `DiplomaticEvent` arbitrarios con fast-check (nombre, participantes con nombres, fontConfig)
    - Verificar que `exportEventJSON` → `importEventJSON` produce un evento equivalente al original
    - **Valida: Requisitos 15.1, 15.2, 15.3**

  - [x] 2.3 Test de propiedad: ida y vuelta de persistencia de eventos
    - **Propiedad 2: Ida y vuelta de persistencia de eventos**
    - Usar `fake-indexeddb` para simular IndexedDB
    - Verificar que `saveEvent` → `loadEvent` produce un evento equivalente al original
    - **Valida: Requisitos 2.5, 11.2, 13.2, 13.3**

  - [x] 2.4 Test de propiedad: invariante de gestión de lista de eventos
    - **Propiedad 3: Invariante de gestión de lista de eventos**
    - Generar secuencias arbitrarias de operaciones crear/eliminar con nombres únicos
    - Verificar que `listEvents` retorna exactamente los eventos creados y no eliminados
    - **Valida: Requisitos 2.3, 2.6**

  - [x] 2.5 Test de propiedad: carga correcta al cambiar de evento
    - **Propiedad 4: Carga correcta al cambiar de evento**
    - Guardar múltiples eventos con listas de participantes distintas
    - Verificar que `loadEvent` retorna la lista de participantes correcta para cada evento
    - **Valida: Requisito 2.4**

- [x] 3. Implementar ExcelImporterService
  - [x] 3.1 Implementar ExcelImporterService con SheetJS
    - Crear `src/services/ExcelImporterService.ts`
    - Implementar `importParticipants(file: File): Promise<string[]>` usando la librería `xlsx`
    - Leer primera columna del archivo, retornar array de nombres como strings
    - Lanzar error descriptivo si el archivo es inválido o corrupto
    - Retornar array vacío si el archivo no tiene filas
    - _Requisitos: 3.1, 3.2, 3.3_

  - [x] 3.2 Test de propiedad: ida y vuelta de importación Excel
    - **Propiedad 6: Ida y vuelta de importación Excel**
    - Generar arrays arbitrarios de nombres (strings no vacíos) con fast-check
    - Crear archivo .xlsx en memoria con SheetJS, luego parsear con `importParticipants`
    - Verificar que el array resultante es equivalente al original
    - **Valida: Requisito 3.2**

- [x] 4. Checkpoint — Verificar servicios de datos
  - Asegurar que todos los tests pasan, preguntar al usuario si surgen dudas.


- [x] 5. Implementar CertificateGeneratorService
  - [x] 5.1 Implementar CertificateGeneratorService con Canvas API
    - Crear `src/services/CertificateGeneratorService.ts`
    - Implementar `renderCertificate(templateImage: Blob, participantName: string, fontSize: number): HTMLCanvasElement`
    - Crear canvas offscreen de 3300×2550 px (11×8.5 pulgadas a 300 DPI)
    - Dibujar imagen de plantilla escalada al canvas
    - Renderizar nombre del participante centrado horizontalmente al 65% de la altura vertical
    - Fuente negra, familia configurable, tamaño según parámetro
    - _Requisitos: 5.3, 7.1, 7.3, 12.3_

  - [x] 5.2 Test de propiedad: aplicación de tamaño de fuente
    - **Propiedad 11: Aplicación de tamaño de fuente**
    - Generar tamaños de fuente arbitrarios dentro del rango permitido con fast-check
    - Verificar que el contexto del canvas usa el tamaño de fuente especificado al renderizar
    - **Valida: Requisito 6.2**

  - [x] 5.3 Test de propiedad: corrección de generación de PDF (dimensiones canvas)
    - **Propiedad 7: Corrección de generación de PDF — dimensiones del canvas fuente**
    - Generar nombres y tamaños de fuente arbitrarios con fast-check
    - Verificar que el canvas generado tiene dimensiones 3300×2550 px
    - Verificar posicionamiento centrado del nombre al 65% de la altura vertical
    - **Valida: Requisitos 7.1, 7.2, 7.3**

- [x] 6. Implementar PDFExporterService y ZipPackagerService
  - [x] 6.1 Implementar ZipPackagerService con JSZip
    - Crear `src/services/ZipPackagerService.ts`
    - Implementar `createZip(files, onProgress): Promise<Blob>` usando JSZip
    - Soportar callback de progreso
    - _Requisitos: 8.2_

  - [x] 6.2 Implementar PDFExporterService con pdf-lib
    - Crear `src/services/PDFExporterService.ts`
    - Implementar `generatePDF(certificateCanvas): Promise<Uint8Array>` usando pdf-lib
    - Crear página de 11×8.5 pulgadas landscape, incrustar imagen del canvas
    - Implementar `generateBatchPDFs(certificates, onProgress): Promise<Uint8Array>` que genera PDFs individuales y los empaqueta en ZIP usando ZipPackagerService
    - _Requisitos: 7.1, 7.2, 7.4, 8.1, 8.2, 8.3_

  - [x] 6.3 Test de propiedad: completitud de exportación por lotes
    - **Propiedad 8: Completitud de exportación por lotes**
    - Generar listas arbitrarias no vacías de participantes con fast-check
    - Verificar que el ZIP resultante contiene exactamente un PDF por participante, nombrado correctamente
    - **Valida: Requisitos 8.1, 8.2**

- [x] 7. Implementar SocialMediaGeneratorService
  - [x] 7.1 Implementar SocialMediaGeneratorService con Canvas API
    - Crear `src/services/SocialMediaGeneratorService.ts`
    - Implementar `generateFBStory(certificateCanvas, profilePhoto, backgroundImage): HTMLCanvasElement`
      - Canvas de 1080×1920 px
      - Dibujar fondo, certificado rotado -14.6° en zona inferior, sombra y foto de perfil rotada 8.5° en zona superior izquierda (310×310 px)
    - Implementar `generateFBFeed(certificateCanvas, backgroundImage): HTMLCanvasElement`
      - Canvas de 1200×630 px
      - Dibujar fondo, certificado rotado -15° en zona derecha
    - _Requisitos: 9.1, 9.2, 9.3, 10.1, 10.2, 10.3_

  - [x] 7.2 Test de propiedad: dimensiones de imágenes para redes sociales
    - **Propiedad 9: Dimensiones de imágenes para redes sociales**
    - Generar certificados y fotos de perfil arbitrarios con fast-check
    - Verificar que `generateFBStory` produce canvas de 1080×1920 px
    - Verificar que `generateFBFeed` produce canvas de 1200×630 px
    - **Valida: Requisitos 9.1, 10.1**

- [x] 8. Implementar utilidad de conversión PNG a JPG
  - [x] 8.1 Implementar función de conversión PNG a JPG
    - Crear `src/utils/imageUtils.ts`
    - Implementar función `convertPngToJpg(pngBlob: Blob): Promise<Blob>` usando Canvas API
    - Cargar imagen PNG en canvas, exportar como JPEG blob
    - _Requisito: 11.3_

  - [x] 8.2 Test de propiedad: conversión de PNG a JPG
    - **Propiedad 10: Conversión de PNG a JPG**
    - Generar imágenes PNG arbitrarias como blobs con fast-check
    - Verificar que el blob resultante es JPEG y tiene las mismas dimensiones que el PNG original
    - **Valida: Requisito 11.3**

- [x] 9. Checkpoint — Verificar todos los servicios
  - Asegurar que todos los tests pasan, preguntar al usuario si surgen dudas.


- [x] 10. Implementar componentes de UI — Estructura base
  - [x] 10.1 Implementar componente `<SplashScreen />`
    - Crear `src/components/SplashScreen.tsx`
    - Mostrar logotipo centrado durante 3 segundos usando `setTimeout`
    - Transición a la interfaz principal tras el timeout
    - Estilos con Tailwind CSS
    - _Requisitos: 1.1, 1.2_

  - [x] 10.2 Implementar componente `<App />` con estado global
    - Crear/modificar `src/App.tsx`
    - Gestionar estado global: evento activo, lista de eventos, participantes, plantilla, configuración de fuente
    - Mostrar `<SplashScreen />` durante 3 segundos al inicio, luego `<MainLayout />`
    - Cargar lista de eventos desde StorageService al montar
    - _Requisitos: 1.1, 1.2, 13.3_

  - [x] 10.3 Implementar componente `<MainLayout />` con pestañas
    - Crear `src/components/MainLayout.tsx`
    - Layout principal con dos pestañas: "Certificados" y "Redes Sociales"
    - Contener `<EventManager />`, `<ParticipantTable />`, `<CertificatePreview />`, `<SocialMediaPreview />`, `<ExportControls />`
    - Estilos responsivos con Tailwind CSS
    - _Requisitos: 14.1_

  - [x] 10.4 Tests unitarios para SplashScreen y App
    - Verificar que SplashScreen aparece y desaparece después de 3 segundos
    - Verificar que App muestra MainLayout tras el splash
    - Usar `@testing-library/react` y `fake-timers`
    - _Requisitos: 1.1, 1.2_

- [x] 11. Implementar componentes de UI — Gestión de eventos y participantes
  - [x] 11.1 Implementar componente `<EventManager />`
    - Crear `src/components/EventManager.tsx`
    - Selector desplegable de eventos, botones "Nuevo Evento", "Guardar", "Borrar Evento"
    - Diálogo de entrada de texto para nombre de nuevo evento
    - Validación: no permitir nombre vacío, confirmar antes de borrar, mensaje de error si no hay evento seleccionado al guardar
    - Conectar con StorageService para persistencia
    - _Requisitos: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7_

  - [x] 11.2 Implementar componente `<ParticipantTable />`
    - Crear `src/components/ParticipantTable.tsx`
    - Tabla editable de una columna con nombres de participantes
    - Edición inline al hacer doble clic en una celda
    - Botones "Agregar Fila" (con placeholder "Escribir aqui..."), "Eliminar Fila" (con confirmación), "Subir Excel"
    - Conectar con ExcelImporterService para importación
    - _Requisitos: 3.1, 3.2, 3.3, 4.1, 4.2, 4.3, 4.4, 4.5_

  - [x] 11.3 Test de propiedad: mutaciones de lista de participantes
    - **Propiedad 5: Mutaciones de lista de participantes**
    - Generar listas de participantes y operaciones de edición/eliminación arbitrarias con fast-check
    - Verificar que editar cambia solo el nombre en el índice dado, y eliminar reduce la longitud en uno
    - **Valida: Requisitos 4.3, 4.5**

  - [x] 11.4 Tests unitarios para EventManager y ParticipantTable
    - Verificar diálogo de nuevo evento, error al guardar sin evento seleccionado
    - Verificar edición inline, agregar fila con placeholder, renderizado de lista
    - Verificar filtro de extensión .xlsx en selector de archivos
    - _Requisitos: 2.2, 2.7, 4.2, 4.4_

- [x] 12. Implementar componentes de UI — Vistas previas y exportación
  - [x] 12.1 Implementar componente `<CertificatePreview />`
    - Crear `src/components/CertificatePreview.tsx`
    - Renderizar vista previa del certificado usando `<canvas>`
    - Control deslizante para tamaño de fuente
    - Botón "Subir Imagen" para plantilla (filtro PNG, JPG, BMP)
    - Actualizar vista previa en tiempo real al cambiar nombre, fuente o plantilla
    - Conectar con CertificateGeneratorService
    - _Requisitos: 5.1, 5.2, 5.3, 6.1, 6.2, 12.1, 12.2, 12.3_

  - [x] 12.2 Implementar componente `<SocialMediaPreview />`
    - Crear `src/components/SocialMediaPreview.tsx`
    - Mostrar vistas previas de FB Story (1080×1920) y FB Feed (1200×630)
    - Botón "Subir Foto" para foto de perfil del participante (filtro PNG, JPG, BMP)
    - Conversión automática PNG→JPG al subir foto de perfil
    - Conectar con SocialMediaGeneratorService
    - _Requisitos: 9.1, 9.2, 10.1, 10.2, 11.1, 11.2, 11.3, 11.4_

  - [x] 12.3 Implementar componente `<ExportControls />`
    - Crear `src/components/ExportControls.tsx`
    - Botones: "Exportar PDF", "Exportar Todos los PDFs", "Generar FB Story", "Generar FB Feed"
    - Indicador de progreso para exportación por lotes
    - Mensaje cuando no hay participantes para exportar
    - Conectar con PDFExporterService, SocialMediaGeneratorService y file-saver para descargas
    - _Requisitos: 7.1, 7.4, 8.1, 8.2, 8.3, 8.4, 9.3, 10.3_

  - [x] 12.4 Tests unitarios para CertificatePreview, SocialMediaPreview y ExportControls
    - Verificar que canvas se actualiza al cambiar nombre/fuente/plantilla
    - Verificar filtros de extensión correctos para imágenes
    - Verificar indicador de progreso en exportación por lotes
    - Verificar mensaje "No hay participantes para exportar"
    - _Requisitos: 6.2, 8.4, 12.2_

- [x] 13. Checkpoint — Verificar componentes de UI
  - Asegurar que todos los tests pasan, preguntar al usuario si surgen dudas.

- [x] 14. Integración y cableado final
  - [x] 14.1 Integrar todos los componentes en App y MainLayout
    - Conectar flujo completo: EventManager ↔ StorageService ↔ ParticipantTable
    - Conectar CertificatePreview ↔ CertificateGeneratorService
    - Conectar ExportControls ↔ PDFExporterService ↔ ZipPackagerService
    - Conectar SocialMediaPreview ↔ SocialMediaGeneratorService
    - Manejar estado de IndexedDB no disponible con banner informativo
    - Implementar manejo de errores en toda la UI (diálogos de error, mensajes informativos)
    - _Requisitos: 2.4, 7.4, 8.3, 13.4_

  - [x] 14.2 Configurar despliegue para Cloudflare Pages
    - Crear archivo de configuración `wrangler.toml` o configuración equivalente para Cloudflare Pages
    - Verificar que `npm run build` genera archivos estáticos correctos en `dist/`
    - Asegurar que la SPA funciona con rutas client-side
    - _Requisitos: 14.1, 14.2, 14.3_

  - [x] 14.3 Tests de integración
    - Flujo completo: crear evento → importar Excel → generar certificado → exportar PDF
    - Flujo de redes sociales: seleccionar participante → subir foto → generar FB Story y Feed
    - Persistencia: guardar evento → recargar → verificar datos restaurados
    - Usar `fake-indexeddb` y `@testing-library/react`
    - _Requisitos: 2.4, 3.2, 7.1, 9.1, 10.1, 13.2_

- [x] 15. Checkpoint final — Verificar integración completa
  - Asegurar que todos los tests pasan, preguntar al usuario si surgen dudas.

## Notas

- Las tareas marcadas con `*` son opcionales y pueden omitirse para un MVP más rápido
- Cada tarea referencia requisitos específicos para trazabilidad
- Los checkpoints aseguran validación incremental
- Los tests de propiedades validan propiedades universales de corrección con fast-check
- Los tests unitarios validan ejemplos específicos y edge cases
- Todas las imágenes de fondo para redes sociales (FB Story y FB Feed) deben incluirse como assets estáticos en `src/assets/`
