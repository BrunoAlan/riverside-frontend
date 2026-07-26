# Contrato: Ship details tab (round-trip)

Contrato wire entre frontend y agente backend para la tab **Ship details** del
itinerario y los dos documentos de experiencias a bordo (culinary, spa & fitness).

Spec de diseño: [`docs/superpowers/specs/2026-07-26-ship-details-tab-design.md`](../superpowers/specs/2026-07-26-ship-details-tab-design.md).

> **El payload nunca lleva contenido.** Las fotos, los textos y la lista de
> amenities viven moqueados en el front (`lib/ship/mozart.ts`). Los comandos sólo
> llevan identificadores: `tab` y `experience_id`.

> **Orden de despliegue: front primero.** `show_itinerary_tab` valida `tab` contra
> un enum de Zod. Si el backend manda `'ship_details'` antes de que el front esté
> deployado, el comando entero se descarta en `transport.ts` sin renderizar nada.

## 1. Intents que el backend recibe

**Topic LiveKit:** `frontend-intent`

### `view_ship_details`

El usuario entró a la tab Ship details, o cerró un documento y volvió a la tab.

- **entities:** `{ itinerary_name?: string }`
- **vuelve:** nada obligatorio.

### `explore_ship_experience`

El usuario abrió un documento.

- **entities:** `{ experience_id: 'culinary' | 'spa_fitness' }`
- **vuelve:** nada obligatorio.

> El front abre y cierra el documento **localmente**, sin esperar respuesta: es la
> excepción que contempla `conventions/frontend-intents.md` para transiciones sobre
> datos que ya están en la vista. El intent es contexto para el agente.

## 2. Comandos que el backend emite

> **Ambos comandos se ignoran si la vista actual no es `itinerary`** (se
> registra el `correlationId` y nada más).

### `show_itinerary_tab`

```json
{
  "type": "show_itinerary_tab",
  "correlationId": "abc-123",
  "payload": { "tab": "ship_details" }
}
```

`tab` ∈ `overview | excursions | ship_details`. Salir de `ship_details` cierra el
documento abierto; salir de `overview` colapsa el detalle de ciudad.

### `show_ship_experience`

```json
{
  "type": "show_ship_experience",
  "correlationId": "abc-124",
  "payload": { "experience_id": "culinary" }
}
```

`experience_id` ∈ `culinary | spa_fitness | null`. `null` cierra el documento.

> **No cambia de tab por su cuenta.** Si el usuario está en Overview y el agente
> quiere abrir un documento, tiene que mandar `show_itinerary_tab` con
> `ship_details` en el mismo batch. Es el mismo comportamiento que
> `show_cabin_detail`.

## 3. Tabla resumen

| Dirección | Nombre                    | Payload / entities                            |
| --------- | ------------------------- | --------------------------------------------- |
| FE → BE   | `view_ship_details`       | `{ itinerary_name? }`                         |
| FE → BE   | `explore_ship_experience` | `{ experience_id }`                           |
| BE → FE   | `show_itinerary_tab`      | `{ tab: 'ship_details' }`                     |
| BE → FE   | `show_ship_experience`    | `{ experience_id: 'culinary' \| null }`       |
