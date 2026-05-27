# Cut Dashboard

Moderne fitness webapp voor een agressief cut voedingsschema (1800 kcal).
Gebouwd met **Vite + React + TypeScript + Tailwind CSS** en gekoppeld aan
de **OpenAI API** voor automatische macro-herkenning van losse
voedingsmiddelen.

## Features

- Overzichtskaarten met live progress bars voor kcal, eiwit, koolhydraten en vet
- Maaltijdkaarten met checkboxen (ontbijt / lunch / pre-workout / avondeten)
- AI invoerveld: typ bv. `AH Volle kwark 500 g` en de AI vult automatisch de
  macro's in. Preview is bewerkbaar voordat je het toepast.
- Alle data wordt lokaal opgeslagen in `localStorage` (vinkjes, extra items,
  API key, model).
- Regels voor spierbehoud + duidelijke waarschuwing dat dit een agressieve cut
  is.
- Responsive design (mobiel en desktop).

## Aan de slag

```bash
npm install
npm run dev
```

Open vervolgens [http://localhost:5173](http://localhost:5173).

## AI configureren

1. Maak een API key aan op [platform.openai.com/api-keys](https://platform.openai.com/api-keys).
2. Open de webapp, klap **AI instellingen** open en plak je key.
3. Kies een model (standaard `gpt-4o-mini`; `gpt-5-mini` of `gpt-4o` werken ook).
4. Klik **Opslaan**. De key wordt alleen lokaal opgeslagen in jouw browser.

> ⚠️ Een client-side API key is zichtbaar voor iedereen die de site bezoekt.
> Gebruik deze app alleen lokaal of achter een eigen proxy. Niet publiek deployen
> met je echte key.

## Scripts

| Script | Doel |
|---|---|
| `npm run dev` | Vite dev server met HMR |
| `npm run build` | TypeScript check + productiebuild naar `dist/` |
| `npm run preview` | Productiebuild lokaal previewen |
| `npm run lint` | ESLint |

## Voedingsdoelen

| Macro | Doel |
|---|---|
| Calorieën | 1800 kcal |
| Eiwit | 220–235 g |
| Koolhydraten | 120–130 g |
| Vet | 40–45 g |

Bij krachtverlies > 10% verhogen naar **1900–2000 kcal**.
