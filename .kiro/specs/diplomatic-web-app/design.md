# Documento de Diseño — DIPLOMATIC Web App

## Resumen

DIPLOMATIC Web App es una aplicación React SPA (Single Page Application) que replica la funcionalidad de la aplicación de escritorio DIPLOMATIC (PyQt5) como sitio estático desplegable en Cloudflare Pages. Toda la lógica de procesamiento — generación de certificados, composición de imágenes para redes sociales, generación de PDFs y empaquetado ZIP — se ejecuta íntegramente en el navegador del cliente usando Canvas API, pdf-lib, JSZip y SheetJS.

### Decisiones Clave de Diseño

1. **Sin backend**: Todo el procesamiento ocurre en el cliente. IndexedDB almacena datos y blobs de imágenes.
2. **Canvas API nativo**: Se usa el Canvas API del navegador para renderizar certificados y componer imágenes de redes sociales con rotaciones, en lugar de depender de librerías de renderizado pesadas.
3. **pdf-lib sobre jsPDF**: Se elige pdf-lib por su capacidad de incrustar imágenes desde Canvas con control preciso de dimensiones de página y resolución, sin dependencias de DOM.
4. **Arquitectura modular por servicios**: Cada dominio funcional (eventos, certificados, redes sociales, persistencia) se encapsula en un servicio independiente con interfaz clara.

## Arquitectura

### Diagrama de Arquitectura General

```mermaid
graph TB
    subgraph "Navegador del Cliente"
        subgraph "Capa de UI (React)"
            SplashScreen[Pantalla de Carga]
            MainLayout[Layout Principal]
            EventManager[Gestor de Eventos]
            ParticipantTable[Tabla de Participantes]
            CertPreview[Vista Previa Certificado]
            SocialPreview[Vista Previa Redes Sociales]
            ExportControls[Controles de Exportación]
        end

        subgraph "Capa de Servicios"
            EventService[EventService]
            ExcelImporter[ExcelImporterService]
            CertGenerator[CertificateGeneratorService]
            PDFExporter[PDFExporterService]
            SocialMediaGen[SocialMediaGeneratorService]
            ZipPackager[ZipPackagerService]
            StorageService[StorageService]
        end

        subgraph "Capa de Datos"
            IndexedDB[(IndexedDB)]
        end
    end

    subgraph "Hosting"
        CloudflarePages[Cloudflare Pages]
    end

    MainLayout --> EventManager
    MainLayout --> ParticipantTable
    MainLayout --> CertPreview
    MainLayout --> SocialPreview
    MainLayout --> ExportControls

    EventManager --> EventService
    ParticipantTable --> ExcelImporter
    CertPreview --> CertGenerator
    ExportControls --> PDFExporter
    ExportControls --> ZipPackager
    SocialPreview --> SocialMediaGen

    EventService --> StorageService
    StorageService --> IndexedDB
    CertGenerator --> PDFExporter
    PDFExporter --> ZipPackager

    CloudflarePages -.->|sirve archivos estáticos| MainLayout
```

### Flujo de Datos Principal

```mermaid
sequenceDiagram
    participant U as Usuario
    participant UI as React UI
    participant CS as CertificateGeneratorService
    participant PDF as PDFExporterService
    participant SM as SocialMediaGeneratorService
    participant ST as StorageService
    participant IDB as IndexedDB

    U->>UI: Selecciona participante
    UI->>CS: renderCertificate(template, name, fontSize)
    CS-->>UI: HTMLCanvasElement
    UI->>UI: Muestra vista previa

    U->>UI: Clic "Exportar PDF"
    UI->>CS: renderCertificate(template, name, fontSize)
    CS-->>PDF: canvas con certificado
    PDF->>PDF: Genera PDF (pdf-lib)
    PDF-->>U: Descarga archivo .pdf

    U->>UI: Clic "Generar Redes Sociales"
    UI->>SM: generateFBStory(cert, profilePhoto)
    SM->>SM: Compone imagen con rotaciones (Canvas)
    SM-->>U: Descarga imagen .png
```

## Componentes e Interfaces

### Componentes React

#### 1. `<App />`
- Componente raíz. Gestiona el estado global de la aplicación.
- Muestra `<SplashScreen />` durante 3 segundos al inicio, luego `<MainLayout />`.

#### 2. `<SplashScreen />`
- Muestra el logotipo centrado durante 3 segundos.
- Usa `setTimeout` para la transición.

#### 3. `<MainLayout />`
- Layout principal con dos pestañas: "Certificados" y "Redes Sociales".
- Contiene `<EventManager />`, `<ParticipantTable />`, `<CertificatePreview />`, `<SocialMediaPreview />`, y `<ExportControls />`.

#### 4. `<EventManager />`
- Selector desplegable de eventos, botones "Nuevo Evento", "Guardar", "Borrar Evento".
- Props: `events`, `activeEvent`, `onEventChange`, `onNewEvent`, `onSaveEvent`, `onDeleteEvent`.

#### 5. `<ParticipantTable />`
- Tabla editable de una columna con nombres de participantes.
- Edición inline al hacer doble clic.
- Botones "Agregar Fila", "Eliminar Fila", "Subir Excel".
- Props: `participants`, `onParticipantChange`, `onAddRow`, `onDeleteRow`, `onImportExcel`.

#### 6. `<CertificatePreview />`
- Renderiza la vista previa del certificado usando un `<canvas>`.
- Incluye control deslizante para tamaño de fuente y botón "Subir Imagen" para la plantilla.
- Props: `templateImage`, `participantName`, `fontSize`, `onFontSizeChange`, `onTemplateUpload`.

#### 7. `<SocialMediaPreview />`
- Muestra vistas previas de FB Story (1080×1920) y FB Feed (1200×630).
- Incluye botón "Subir Foto" para foto de perfil del participante.
- Props: `certificateCanvas`, `profilePhoto`, `backgroundStory`, `backgroundFeed`.

#### 8. `<ExportControls />`
- Botones: "Exportar PDF", "Exportar Todos los PDFs", "Generar FB Story", "Generar FB Feed".
- Indicador de progreso para exportación por lotes.
- Props: `onExportPDF`, `onExportAllPDFs`, `onGenerateStory`, `onGenerateFeed`, `batchProgress`.

### Servicios (Capa de Lógica)

#### `CertificateGeneratorService`

```typescript
interface CertificateGeneratorService {
  renderCertificate(
    templateImage: Blob,
    participantName: string,
    fontSize: number
  ): HTMLCanvasElement;
}
```

- Crea un canvas offscreen de 3300×2550 px (11×8.5 pulgadas a 300 DPI).
- Dibuja la imagen de plantilla escalada al canvas.
- Renderiza el nombre del participante centrado horizontalmente al 65% de la altura vertical.
- Fuente: negra, familia configurable, tamaño según parámetro.

#### `PDFExporterService`

```typescript
interface PDFExporterService {
  generatePDF(certificateCanvas: HTMLCanvasElement): Promise<Uint8Array>;
  generateBatchPDFs(
    certificates: Array<{ name: string; canvas: HTMLCanvasElement }>,
    onProgress?: (current: number, total: number) => void
  ): Promise<Uint8Array>; // ZIP file bytes
}
```

- Usa `pdf-lib` para crear PDFs con página de 11×8.5 pulgadas landscape.
- `generateBatchPDFs` genera PDFs individuales y los empaqueta en un ZIP usando JSZip.

#### `SocialMediaGeneratorService`

```typescript
interface SocialMediaGeneratorService {
  generateFBStory(
    certificateCanvas: HTMLCanvasElement,
    profilePhoto: Blob | null,
    backgroundImage: HTMLImageElement
  ): HTMLCanvasElement; // 1080×1920

  generateFBFeed(
    certificateCanvas: HTMLCanvasElement,
    backgroundImage: HTMLImageElement
  ): HTMLCanvasElement; // 1200×630
}
```

- **FB Story (1080×1920)**:
  1. Dibuja imagen de fondo.
  2. Dibuja certificado rotado -14.6° en zona inferior (posición ~74,942, escala ~956×750).
  3. Dibuja sombra de foto de perfil rotada 8.5° en zona superior izquierda.
  4. Dibuja foto de perfil rotada 8.5° (310×310 px) en zona superior izquierda.

- **FB Feed (1200×630)**:
  1. Dibuja imagen de fondo.
  2. Dibuja certificado rotado -15° en zona derecha (posición ~484,228, escala ~702×543).

#### `ExcelImporterService`

```typescript
interface ExcelImporterService {
  importParticipants(file: File): Promise<string[]>;
}
```

- Usa SheetJS (`xlsx`) para leer la primera columna del archivo .xlsx.
- Retorna array de nombres como strings.
- Lanza error descriptivo si el archivo es inválido.

#### `StorageService`

```typescript
interface StorageService {
  saveEvent(event: DiplomaticEvent): Promise<void>;
  loadEvent(eventName: string): Promise<DiplomaticEvent | null>;
  listEvents(): Promise<string[]>;
  deleteEvent(eventName: string): Promise<void>;
  exportEventJSON(eventName: string): Promise<string>;
  importEventJSON(json: string): Promise<DiplomaticEvent>;
  isAvailable(): boolean;
}
```

- Usa `idb` (wrapper de IndexedDB por Jake Archibald) para persistencia.
- Almacena blobs de imágenes directamente en IndexedDB.
- Detecta disponibilidad de IndexedDB y muestra mensaje si no está disponible.

#### `ZipPackagerService`

```typescript
interface ZipPackagerService {
  createZip(
    files: Array<{ name: string; data: Uint8Array }>,
    onProgress?: (current: number, total: number) => void
  ): Promise<Blob>;
}
```

- Usa JSZip para empaquetar múltiples archivos en un .zip.
- Soporta callback de progreso.

## Modelos de Datos

### `DiplomaticEvent`

```typescript
interface DiplomaticEvent {
  name: string;                          // Nombre del evento
  participants: Participant[];           // Lista de participantes
  templateImage: Blob | null;            // Imagen de plantilla del certificado
  fontConfig: FontConfig;                // Configuración de fuente
  createdAt: string;                     // ISO 8601 timestamp
  updatedAt: string;                     // ISO 8601 timestamp
}
```

### `Participant`

```typescript
interface Participant {
  id: number;                            // ID secuencial (1-based)
  name: string;                          // Nombre del participante
  profilePhoto: Blob | null;             // Foto de perfil (almacenada como JPG blob)
}
```

### `FontConfig`

```typescript
interface FontConfig {
  size: number;                          // Tamaño de fuente en puntos
  family: string;                        // Familia de fuente (default: 'Arial')
}
```

### `EventExportData` (para serialización JSON)

```typescript
interface EventExportData {
  version: number;                       // Versión del formato (1)
  name: string;                          // Nombre del evento
  participants: ParticipantExportData[]; // Participantes serializados
  templateImage: string | null;          // Base64 de la imagen de plantilla
  fontConfig: FontConfig;                // Configuración de fuente
  createdAt: string;
  updatedAt: string;
}

interface ParticipantExportData {
  id: number;
  name: string;
  profilePhoto: string | null;           // Base64 de la foto de perfil
}
```

### Esquema IndexedDB

```
Base de datos: "diplomatic-web-app"
Versión: 1

Object Store: "events"
  - keyPath: "name"
  - Contiene objetos DiplomaticEvent completos con blobs
```


## Propiedades de Corrección

*Una propiedad es una característica o comportamiento que debe cumplirse en todas las ejecuciones válidas de un sistema — esencialmente, una declaración formal sobre lo que el sistema debe hacer. Las propiedades sirven como puente entre especificaciones legibles por humanos y garantías de corrección verificables por máquinas.*

### Propiedad 1: Ida y vuelta de serialización de eventos

*Para cualquier* objeto `DiplomaticEvent` válido (con nombre, participantes con nombres y fotos de perfil opcionales, imagen de plantilla y configuración de fuente), serializar el evento a JSON y luego deserializarlo SHALL producir un objeto de evento equivalente al original.

**Valida: Requisitos 15.1, 15.2, 15.3**

### Propiedad 2: Ida y vuelta de persistencia de eventos

*Para cualquier* objeto `DiplomaticEvent` válido (incluyendo participantes con fotos de perfil como blobs), guardar el evento en IndexedDB mediante `StorageService.saveEvent()` y luego cargarlo con `StorageService.loadEvent()` SHALL producir un objeto de evento equivalente al original.

**Valida: Requisitos 2.5, 11.2, 13.2, 13.3**

### Propiedad 3: Invariante de gestión de lista de eventos

*Para cualquier* secuencia de operaciones de creación y eliminación de eventos con nombres únicos, la lista de eventos retornada por `StorageService.listEvents()` SHALL contener exactamente los nombres de los eventos que fueron creados y no eliminados.

**Valida: Requisitos 2.3, 2.6**

### Propiedad 4: Carga correcta al cambiar de evento

*Para cualquier* conjunto de eventos guardados, cada uno con una lista distinta de participantes, al cargar un evento por nombre mediante `StorageService.loadEvent()`, la lista de participantes retornada SHALL coincidir exactamente con la lista que fue guardada para ese evento.

**Valida: Requisito 2.4**

### Propiedad 5: Mutaciones de lista de participantes

*Para cualquier* lista de participantes y cualquier operación de edición (cambiar nombre de un participante en un índice válido) o eliminación (eliminar un participante en un índice válido), la lista resultante SHALL reflejar correctamente la mutación: editar cambia solo el nombre del participante en ese índice, y eliminar reduce la longitud de la lista en uno y remueve al participante en ese índice.

**Valida: Requisitos 4.3, 4.5**

### Propiedad 6: Ida y vuelta de importación Excel

*Para cualquier* array de nombres de participantes (strings no vacíos), crear un archivo .xlsx con esos nombres en la primera columna usando SheetJS y luego parsear ese archivo con `ExcelImporterService.importParticipants()` SHALL producir un array equivalente al original.

**Valida: Requisito 3.2**

### Propiedad 7: Corrección de generación de PDF

*Para cualquier* nombre de participante válido y cualquier tamaño de fuente dentro del rango permitido, el PDF generado por `PDFExporterService.generatePDF()` SHALL tener dimensiones de página de 11×8.5 pulgadas en orientación horizontal, y el nombre del participante SHALL estar posicionado centrado horizontalmente al 65% de la altura vertical de la página en el canvas fuente.

**Valida: Requisitos 7.1, 7.2, 7.3**

### Propiedad 8: Completitud de exportación por lotes

*Para cualquier* lista no vacía de participantes, la exportación por lotes SHALL producir un archivo ZIP que contenga exactamente un archivo PDF por cada participante, donde cada archivo PDF está nombrado con el nombre del participante correspondiente.

**Valida: Requisitos 8.1, 8.2**

### Propiedad 9: Dimensiones de imágenes para redes sociales

*Para cualquier* certificado de entrada válido y foto de perfil opcional, `SocialMediaGeneratorService.generateFBStory()` SHALL producir un canvas de exactamente 1080×1920 píxeles, y `SocialMediaGeneratorService.generateFBFeed()` SHALL producir un canvas de exactamente 1200×630 píxeles.

**Valida: Requisitos 9.1, 10.1**

### Propiedad 10: Conversión de PNG a JPG

*Para cualquier* imagen PNG válida proporcionada como blob, el proceso de conversión SHALL producir un blob en formato JPEG que, al ser decodificado, represente una imagen con las mismas dimensiones que la imagen PNG original.

**Valida: Requisito 11.3**

### Propiedad 11: Aplicación de tamaño de fuente

*Para cualquier* tamaño de fuente válido dentro del rango permitido, al renderizar un certificado con `CertificateGeneratorService.renderCertificate()`, el tamaño de fuente utilizado en el contexto del canvas SHALL corresponder al tamaño especificado.

**Valida: Requisito 6.2**

## Manejo de Errores

### Errores de Importación Excel
- Archivo no .xlsx o corrupto: `ExcelImporterService` lanza un error con mensaje descriptivo ("El archivo seleccionado no es un archivo Excel válido"). La UI muestra el mensaje en un diálogo de error.
- Archivo vacío (sin filas): Retorna array vacío, la UI muestra mensaje informativo.

### Errores de Persistencia
- IndexedDB no disponible: `StorageService.isAvailable()` retorna `false`. La UI muestra banner persistente informando que los datos no se guardarán entre sesiones.
- Error de escritura en IndexedDB (cuota excedida): `StorageService.saveEvent()` lanza error. La UI muestra diálogo indicando que no hay espacio suficiente.

### Errores de Generación de PDF
- Sin plantilla de certificado cargada: `CertificateGeneratorService` lanza error. La UI muestra mensaje pidiendo cargar una plantilla primero.
- Sin participantes para exportación por lotes: La UI muestra mensaje "No hay participantes para exportar" antes de iniciar el proceso.

### Errores de Carga de Imágenes
- Archivo de imagen inválido o corrupto: Se captura el error del evento `onerror` de `Image()`. La UI muestra mensaje descriptivo.
- Formato no soportado: El selector de archivos filtra por extensión (PNG, JPG, BMP), pero si el contenido no coincide, se muestra error.

### Errores de Gestión de Eventos
- Guardar sin evento seleccionado: La UI muestra mensaje "No hay evento seleccionado".
- Nombre de evento duplicado: La UI pregunta si desea sobrescribir el evento existente.
- Nombre de evento vacío: La UI no permite confirmar la creación con nombre vacío.

### Errores de Serialización/Deserialización
- JSON de importación inválido: `StorageService.importEventJSON()` lanza error con mensaje descriptivo.
- Versión de formato incompatible: Se verifica el campo `version` del JSON y se rechaza si no es compatible.

## Estrategia de Testing

### Enfoque Dual

La estrategia de testing combina tests unitarios basados en ejemplos con tests basados en propiedades para cobertura completa.

### Tests Basados en Propiedades (Property-Based Tests)

Se utilizará **fast-check** como librería de property-based testing para TypeScript/JavaScript.

Cada propiedad del documento de diseño se implementará como un test basado en propiedades con un mínimo de **100 iteraciones** por test.

Cada test debe incluir un comentario de referencia con el formato:
**Feature: diplomatic-web-app, Property {número}: {texto de la propiedad}**

Propiedades a implementar:
1. Ida y vuelta de serialización de eventos (Propiedad 1)
2. Ida y vuelta de persistencia de eventos (Propiedad 2)
3. Invariante de gestión de lista de eventos (Propiedad 3)
4. Carga correcta al cambiar de evento (Propiedad 4)
5. Mutaciones de lista de participantes (Propiedad 5)
6. Ida y vuelta de importación Excel (Propiedad 6)
7. Corrección de generación de PDF (Propiedad 7)
8. Completitud de exportación por lotes (Propiedad 8)
9. Dimensiones de imágenes para redes sociales (Propiedad 9)
10. Conversión de PNG a JPG (Propiedad 10)
11. Aplicación de tamaño de fuente (Propiedad 11)

### Tests Unitarios (Basados en Ejemplos)

Los tests unitarios cubren casos específicos, edge cases y comportamientos de UI:

- **Pantalla de carga**: Splash screen aparece y desaparece después de 3 segundos.
- **Gestión de eventos**: Diálogo de nuevo evento, error al guardar sin evento seleccionado.
- **Tabla de participantes**: Edición inline, agregar fila con placeholder, renderizado de lista.
- **Carga de archivos**: Filtros de extensión correctos para imágenes y Excel.
- **Vista previa**: Canvas se actualiza al cambiar nombre/fuente/plantilla.
- **Descarga de archivos**: Verificar que se dispara la descarga (mock de URL.createObjectURL).
- **IndexedDB no disponible**: Mensaje de error cuando IndexedDB no está disponible.
- **Archivo Excel inválido**: Mensaje de error descriptivo.
- **Exportación por lotes vacía**: Mensaje cuando no hay participantes.

### Tests de Integración

- Flujo completo: crear evento → importar Excel → generar certificado → exportar PDF.
- Flujo de redes sociales: seleccionar participante → subir foto → generar FB Story y Feed.
- Persistencia: guardar evento → recargar app → verificar datos restaurados.

### Herramientas

| Herramienta | Propósito |
|---|---|
| Vitest | Test runner y framework de testing |
| fast-check | Property-based testing |
| @testing-library/react | Testing de componentes React |
| fake-indexeddb | Mock de IndexedDB para tests |
| jsdom / happy-dom | Entorno DOM para tests |

### Stack Tecnológico

| Tecnología | Propósito |
|---|---|
| React 18+ | Framework de UI |
| TypeScript | Tipado estático |
| Vite | Build tool y dev server |
| pdf-lib | Generación de PDFs client-side |
| SheetJS (xlsx) | Lectura de archivos Excel |
| JSZip | Empaquetado ZIP client-side |
| idb | Wrapper de IndexedDB |
| Canvas API | Renderizado de certificados e imágenes |
| Tailwind CSS | Estilos |
| file-saver | Descarga de archivos generados |
