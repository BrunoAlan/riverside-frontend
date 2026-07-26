# Contrato: Ship details tab (round-trip)

Contrato wire entre frontend y agente backend para la tab **Ship details** del
itinerario y los dos documentos de experiencias a bordo (culinary, spa & fitness).

Spec de diseño: [`docs/superpowers/specs/2026-07-26-ship-details-tab-design.md`](../superpowers/specs/2026-07-26-ship-details-tab-design.md).

> **El payload nunca lleva contenido.** Las fotos, los textos y la lista de
> amenities viven moqueados en el front (`lib/ship/mozart.ts`). Los comandos sólo
> llevan identificadores: `tab` y `experience_id`. La sección 4 propone cómo
> pasar ese contenido al wire cuando el backend esté listo; **todavía no está
> implementado** y el front descarta cualquier campo de barco que le manden.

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

## 4. Propuesta: el barco dentro del itinerario (NO implementado)

> Todo lo de esta sección es una propuesta para cuando el backend sea dueño del
> contenido. Hoy el front no lee nada de esto: `ship-details-panel.tsx` importa
> `RIVERSIDE_MOZART` directo. Si mandan estos campos ahora, se ignoran.

El contenido del barco es también lo que el agente necesita para **responder por
voz** ("¿qué restaurantes tiene?", "¿hay gimnasio?"). O sea que el backend va a
tener que conocerlo aunque el front siga con su mock — esta sección define la
forma para que ambos lados hablen del mismo objeto.

### Dónde viaja

Adentro de `ItineraryFull`, o sea con `show_itinerary_options`, **no en un
comando aparte**. Razón: la tab vive dentro de la vista `itinerary`, así que la
data llega antes de que el usuario pueda abrirla. Un `show_ship_details` separado
abre una ventana en la que el usuario entra a la tab y ve un panel vacío. Además
un itinerario distinto puede ser un barco distinto, y así se actualizan juntos.

```json
{
  "type": "show_itinerary_options",
  "correlationId": "abc-125",
  "payload": {
    "itinerary": {
      "id": "danube_legends",
      "name": "Danube Legends",
      "cities": ["… sin cambios …"],
      "ship": {
        "id": "riverside_mozart",
        "name": "Riverside Mozart",
        "gallery": ["https://…/hero.webp", "https://…/2.webp", "https://…/3.webp"],
        "description": "Párrafo visible al entrar a la tab.",
        "description_rest": "Continuación, se revela con «Read more».",
        "amenities": [{ "id": "free_wifi", "label": "Free Wifi", "icon": "wifi" }],
        "experiences": [
          {
            "id": "culinary",
            "label": "Culinary experiences",
            "card_image": "https://…/card.webp",
            "hero_image": "https://…/hero.webp",
            "sections": [
              {
                "id": "waterside_restaurant",
                "kicker": "And always a joy to return to",
                "title": "Waterside Restaurant",
                "text": "Párrafo completo, sin markdown.",
                "images": ["https://…/waterside.webp"]
              }
            ]
          }
        ]
      }
    }
  }
}
```

### Campo por campo

| Campo                      | Qué es                                                                              |
| -------------------------- | ----------------------------------------------------------------------------------- |
| `gallery[]`                | La primera es el hero; el resto son la columna de thumbnails. Mínimo 1.             |
| `description`              | Lo que se ve al entrar.                                                              |
| `description_rest`         | Lo que agrega «Read more». Puede ser `""` y el botón se esconde.                     |
| `amenities[].icon`         | **Clave**, no un SVG ni un nombre de componente. Ver "Decisiones" abajo.             |
| `amenities[]`              | Las primeras 7 se muestran; el resto aparece con «View all amenities».               |
| `experiences[]`            | Cada una es un documento. El orden es el de las píldoras del lector.                 |
| `experiences[].card_image` | Thumbnail en la card de Experiences.                                                 |
| `experiences[].hero_image` | Cabecera del documento abierto.                                                      |
| `sections[].kicker`        | Opcional. Línea chica en mayúsculas sobre el título.                                 |
| `sections[].text`          | Un párrafo, texto plano. Sin markdown ni HTML: el front no los interpreta.           |
| `sections[].images`        | 0 a 3. Con 0 la sección va a ancho completo; con 3, una grande y dos apiladas.       |
| `sections[]`               | El orden es el de render, alternando imagen izquierda/derecha por índice.            |

### Decisiones a cerrar antes de implementarlo

1. **Los iconos no pueden viajar como componentes.** Hoy `ShipAmenity.icon` es un
   componente de phosphor importado en el front. En el wire tiene que ser una
   clave de un catálogo cerrado (`wifi`, `pool`, `accessible`, `theater`,
   `bathroom`, `laundry`, `cuisine`, `sauna`, `fitness`, `spa`, `hair_salon`), y
   el front resuelve clave → icono con un fallback para las que no conozca. Sin
   catálogo acordado, cada amenity nueva queda sin icono.
2. **`experience_id` es un enum cerrado.** En `commands.ts` es
   `z.enum(['culinary', 'spa_fitness'])`. Si van a mandar una tercera
   experiencia, ese enum tiene que pasar a `z.string()` **y deployarse primero**,
   o `show_ship_experience` con el id nuevo se descarta entero por Zod. Mismo
   orden de despliegue que la nota del principio.
3. **Itinerario sin barco.** Hoy siempre hay Mozart. Propuesta: si
   `itinerary.ship` viene ausente, el front esconde la pill «Ship details» — una
   tab que abre a un panel vacío es peor que no tenerla.

### Peso del payload

El contenido del Mozart son ~8 KB de texto más las URLs. Repetirlo en cada
`show_itinerary_options` engorda un payload que hoy es chico, y en
`compare_itinerary` se multiplica por cada opción. Si eso pesa, el punto
intermedio razonable es que el itinerario traiga sólo `ship_id` y el contenido
siga viviendo en el front mientras haya un solo barco.

### De dónde sale este contenido

`docs/riverside-mozart-culinary.json` y `docs/riverside-mozart-spa-fitness.json`
son la fuente scrapeada del sitio de Riverside, y de ahí se transcribió
`lib/ship/mozart.ts`. Son el material de handoff para armar este payload del
lado backend.
