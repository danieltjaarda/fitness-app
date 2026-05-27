export type ParsedFood = {
  name: string;
  amount: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
};

const SYSTEM_PROMPT = `Je bent een Nederlandse voedingsexpert.
Voor het opgegeven voedingsmiddel bepaal je de macro's:
- kcal (calorieen, integer)
- protein (eiwit in gram)
- carbs (koolhydraten in gram)
- fat (vet in gram)

Regels:
- Als de gebruiker een hoeveelheid noemt (bv "200 g", "1 stuks", "een blikje"), gebruik die exact.
- Als er geen hoeveelheid is, kies een realistische standaard portie en vermeld die duidelijk in "amount".
- Voor Nederlandse supermarkt producten (AH, Albert Heijn, Jumbo, Lidl, Plus, Aldi, etc.) gebruik de officiele verpakkings­waarden.
- Wees nauwkeurig, geen ruwe schattingen. Liever 0 dan onzin.
- Antwoord uitsluitend in JSON volgens het schema. Geen uitleg, geen markdown.`;

export async function parseFood(
  query: string,
  apiKey: string,
  model: string,
): Promise<ParsedFood> {
  const trimmed = query.trim();
  if (!trimmed) throw new Error("Voer een product of maaltijd in.");
  if (!apiKey) throw new Error("Geen API key ingesteld.");

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: trimmed },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "food_macros",
          strict: true,
          schema: {
            type: "object",
            additionalProperties: false,
            properties: {
              name: {
                type: "string",
                description: "Naam van het voedingsmiddel zoals herkend.",
              },
              amount: {
                type: "string",
                description:
                  "Hoeveelheid waarop de macro's gebaseerd zijn, bv '200 g' of '1 stuks'.",
              },
              kcal: { type: "number" },
              protein: { type: "number" },
              carbs: { type: "number" },
              fat: { type: "number" },
            },
            required: ["name", "amount", "kcal", "protein", "carbs", "fat"],
          },
        },
      },
    }),
  });

  if (!res.ok) {
    let detail = "";
    try {
      const j = await res.json();
      detail = j?.error?.message ?? JSON.stringify(j);
    } catch {
      detail = await res.text();
    }
    throw new Error(`API fout (${res.status}): ${detail}`);
  }

  const data = await res.json();
  const content: string | undefined = data?.choices?.[0]?.message?.content;
  if (!content) throw new Error("Leeg antwoord van AI.");

  let parsed: ParsedFood;
  try {
    parsed = JSON.parse(content) as ParsedFood;
  } catch {
    throw new Error("Kon JSON van AI niet lezen.");
  }

  return {
    name: String(parsed.name ?? trimmed),
    amount: String(parsed.amount ?? ""),
    kcal: Math.max(0, Math.round(Number(parsed.kcal) || 0)),
    protein: Math.max(0, Math.round(Number(parsed.protein) || 0)),
    carbs: Math.max(0, Math.round(Number(parsed.carbs) || 0)),
    fat: Math.max(0, Math.round(Number(parsed.fat) || 0)),
  };
}
