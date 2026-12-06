# Reglas del backend de Obras

Este archivo aplica al repositorio `architecture-app-backend`. El backend usa NestJS con Express, TypeORM y PostgreSQL. El proyecto de referencia para la organización modular es Lab Manager. Los ejemplos ejecutables de este repositorio son `budget/` y el acceso compartido de `projects/`.

## 1. Alcance y flujo de trabajo

- Antes de editar, presenta un plan breve y espera aprobación. Trabaja un slice por vez y conserva las rutas, códigos HTTP y estructuras de respuesta acordados con los clientes.
- Usa inglés para código, archivos y commits. Los mensajes que recibe el usuario se escriben en español.
- Confirma que existen pruebas del flujo o escríbelas antes de mover su lógica. Guarda un cambio lógico por commit con Conventional Commits. Conserva la identidad Git del usuario.
- Usa npm y Jest en este repositorio. Las convenciones de Lab Manager se adaptan al stack actual. Cualquier cambio de adaptador HTTP, formato de módulos de Node, gestor de paquetes o framework de pruebas requiere su propia decisión.

## 2. Estructura de un módulo

| Pieza | Responsabilidad |
| --- | --- |
| `<feature>.module.ts` | Registra controladores y providers. Exporta solo las dependencias que usan otros módulos. |
| `<feature>.controller.ts` | Define rutas, permisos y mensajes de éxito. Recibe parámetros, DTOs y archivos. Delega la operación. |
| `<feature>.service.ts` | Operaciones de la entidad del módulo. Usa su repositorio y las consultas exportadas que necesite. |
| `services/<responsibility>.service.ts` | Provider de Nest para una responsabilidad interna concreta del módulo, como la lectura incremental de proyectos. |
| `use-cases/<action>.use-case.ts` | Una acción de usuario por clase. Expone `execute()` y coordina las reglas, sus dependencias y, si corresponde, su transacción. |
| `lookups/<entity>.lookup.ts` | Lecturas del dominio requeridas por otros módulos. Puede comprobar existencia o vigencia. Mantiene las escrituras fuera de su API. |
| `dto/` | Validación y transformación de entradas con class-validator y class-transformer. |
| `entities/`, `enums/`, `interfaces/` | Entidades TypeORM, valores de dominio y contratos de entrada o salida. Un contrato o enum nuevo por archivo. |
| `mappers/` | Funciones puras que convierten entidades o filas en contratos de respuesta. |
| `utils/` | Funciones puras. Los adaptadores especializados viven en el módulo que los usa, con un nombre que describe lo que hacen. |

El prefijo de una ruta expresa la relación entre los recursos. Por ejemplo, `BudgetModule` posee `/api/projects/:projectId/budget` porque esa ruta opera sobre presupuestos de una obra. El prefijo global `api` se registra en el arranque.

## 3. Dependencias y acceso

- El controlador delega las operaciones de la entidad al servicio principal y las consultas especializadas a su propio servicio cuando tienen reglas propias. Reserva los casos de uso para acciones de negocio del usuario. Evita servicios que solo reenvían llamadas.
- Un caso de uso puede coordinar piezas internas, servicios y repositorios propios, además de dependencias exportadas. Un servicio CRUD mantiene la lógica de su entidad y los lookups permanecen de solo lectura.
- Inyecta providers como `private readonly` en el constructor. Cada módulo es dueño de los repositorios de sus entidades. Para consultar otra entidad usa el lookup publicado por ese módulo, incluso si la llamada ocurre dentro de una transacción.
- Si una lectura necesita un bloqueo para proteger una escritura compuesta, pasa el `EntityManager` de la transacción al lookup propietario. La escritura y la confirmación quedan a cargo del flujo que abrió la transacción.
- Evita ciclos entre módulos. Extrae un módulo interno si una responsabilidad del mismo dominio se comparte de forma independiente. `ProjectAccessModule` ofrece el acceso a obras y vive en `projects/`. `common/` contiene infraestructura transversal, como validación HTTP y paginación.
- Para rutas con `:projectId`, usa `@ProjectAuth(...roles)` y `@CurrentProject()`. Conserva la validación por usuario y estado de actividad. Define el acceso de residentes cuando exista el flujo correspondiente.

## 4. Contratos HTTP y mensajes

- El interceptor global envuelve las respuestas como `{ data, message, status, metadata? }`. Conserva los contratos consumidos por el móvil. Las respuestas nuevas exponen interfaces de respuesta y mappers si parten de entidades, sin serializar campos internos.
- Centraliza los éxitos comunes y errores genéricos en `MESSAGES.COMMON`. Usa `MESSAGES.RULES` para reglas accionables, como un presupuesto ya existente o columnas requeridas en el Excel. Los detalles internos de los `5xx` se registran en el servidor.
- Conserva los códigos HTTP al refactorizar. Un proyecto ausente, ajeno o inactivo se presenta como `404` en las rutas de detalle y edición. Resuelve errores de permisos sin revelar nombres ni roles requeridos.
- Para listados, usa un DTO de query, un constructor de filtros y la paginación común. En `GET /api/projects`, `page` o `limit` activan la paginación. El móvil usa `GET /api/projects/sync` con su propio DTO. La primera descarga trae proyectos activos y `since` permite recibir cambios, incluidas las desactivaciones.
- Valida archivos en la frontera HTTP. La vista previa de presupuesto valida acceso, comprueba si ya existe un presupuesto y lee el Excel. La confirmación usa el endpoint de creación y guarda el presupuesto en una transacción.

## 5. PostgreSQL y seguridad

- Usa migraciones versionadas para cambios de esquema y conserva los datos existentes. `synchronize: true` se limita al entorno de desarrollo. Revisa la aplicación de cada migración antes de un despliegue.
- Las entidades principales de este dominio se desactivan con `isActive`. Conserva la semántica aprobada de la ruta, incluido el borrado idempotente de proyectos. Los campos de activación se cambian mediante operaciones explícitas.
- Protege escrituras compuestas con una transacción y bloqueos cuando existan carreras sobre el mismo registro. Mantén las transacciones cortas. Los montos usan las utilidades de redondeo y el transformador decimal existentes.
- Trata las fechas de calendario y los instantes como conceptos distintos. Define la zona horaria donde forme parte de la regla de negocio y evita cambios de formato o precisión durante un refactor de otro flujo.
- Las contraseñas se verifican y se derivan con bcrypt asíncrono en código nuevo. Los hashes, tokens internos y detalles de autorización quedan fuera de las respuestas públicas, excepto los tokens que el contrato de autenticación entrega al cliente.

## 6. Verificación y adopción

- Ejecuta `npm run lint`, `npm test -- --runInBand` y `npx tsc --noEmit`. Prueba la integración de Nest cuando cambien rutas, permisos o providers. Usa repositorios de prueba para los contratos HTTP y PostgreSQL real para validar cambios de esquema.
- Refactoriza por slices y retira la ruta de código anterior al cerrar cada cambio. Si detectas un problema fuera del slice, regístralo para tratarlo por separado.
- La separación de Budget es la referencia para los siguientes refactors. La descomposición interna del lector de Excel, las respuestas tipadas de proyectos y el endurecimiento del registro de autenticación se tratan por separado.

Referencias: [Módulos de NestJS](https://docs.nestjs.com/modules), [controladores de NestJS](https://docs.nestjs.com/controllers), [Service Layer de Randy Stafford](https://martinfowler.com/eaaCatalog/serviceLayer.html) y [migraciones de TypeORM](https://typeorm.io/docs/advanced-topics/migrations/).
