# O Millo Rebelde · Web + Panel

Next.js 15 (App Router + TypeScript). Solo frontend, con datos de prueba locales.

## Arrancar
```
npm install
npm run dev      # http://localhost:3000  ·  panel en /admin
```

## Dónde se cambia cada cosa
| Qué | Archivo |
|---|---|
| Productos (reales y de ejemplo) | `src/data/products.ts` |
| Datos del negocio, horario, antelación | `src/data/business.ts` |
| Datos de prueba del panel | `src/data/demo.ts` |
| Tipos (contrato con el futuro backend) | `src/types/index.ts` |
| Capa de datos web → cambiar por API | `src/services/catalog.ts` |
| Capa de datos panel → cambiar por API | `src/services/adminStore.tsx` |
| Ambientación de la tienda 3D (colores, madera, rótulo) | `src/components/store/sceneTheme.ts` |
| Colores y tipografía de marca | `src/app/globals.css` |

## Notas
- El envío de encargos es una simulación (`submitOrderRequest`).
- La tienda 3D carga three.js solo al entrar; si el dispositivo no tiene 3D muestra la versión 2D (`/tienda?vista=2d` la fuerza).
- El panel guarda en el navegador (localStorage). Los cambios del panel no llegan a la web hasta conectar el backend.
- IVA por defecto: 4 % pan, 10 % resto. Confirmar con la gestoría.
