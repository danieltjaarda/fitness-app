import { useEffect, useMemo, useState } from "react";
import { meals, profile, rules, targets, type Macro } from "./data";
import { parseFood, type ParsedFood } from "./ai";

const STORAGE_CHECKED = "cut-dashboard:checked-meals:v1";
const STORAGE_CUSTOM = "cut-dashboard:custom-items:v1";
const STORAGE_APIKEY = "cut-dashboard:openai-key:v1";
const STORAGE_MODEL = "cut-dashboard:openai-model:v1";

const DEFAULT_MODEL = "gpt-4o-mini";

type CustomItem = {
  id: string;
  name: string;
  amount: string;
  macros: Macro;
  addedAt: number;
};

function classNames(...c: (string | false | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function ProgressBar({
  value,
  max,
  color,
}: {
  value: number;
  max: number;
  color: string;
}) {
  const pct = Math.min(100, Math.round((value / max) * 100));
  const over = value > max;
  return (
    <div className="w-full h-2 rounded-full bg-white/5 overflow-hidden">
      <div
        className={classNames(
          "h-full rounded-full transition-all duration-500 ease-out",
          over && "ring-1 ring-red-400/40",
        )}
        style={{
          width: `${pct}%`,
          background: over
            ? "linear-gradient(90deg,#f87171,#ef4444)"
            : color,
        }}
      />
    </div>
  );
}

function StatCard({
  label,
  value,
  target,
  unit,
  accent,
  icon,
}: {
  label: string;
  value: number;
  target: number;
  unit: string;
  accent: string;
  icon: string;
}) {
  const pct = Math.min(100, Math.round((value / target) * 100));
  return (
    <div className="rounded-2xl bg-ink-800/70 backdrop-blur border border-white/5 p-4 sm:p-5 shadow-card">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-ink-300 text-sm font-medium">
          <span
            className="w-7 h-7 rounded-lg flex items-center justify-center text-base"
            style={{ background: `${accent}22`, color: accent }}
          >
            {icon}
          </span>
          {label}
        </div>
        <span className="text-xs text-ink-400 font-semibold">{pct}%</span>
      </div>
      <div className="mt-3 flex items-baseline gap-1.5">
        <span className="text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
          {Math.round(value)}
        </span>
        <span className="text-ink-400 text-sm">
          / {target} {unit}
        </span>
      </div>
      <div className="mt-3">
        <ProgressBar value={value} max={target} color={accent} />
      </div>
    </div>
  );
}

function MacroPill({
  label,
  value,
  suffix,
}: {
  label: string;
  value: number;
  suffix?: string;
}) {
  return (
    <div className="rounded-xl bg-white/5 py-2">
      <div className="text-xs text-ink-400 font-medium">{label}</div>
      <div className="text-sm font-semibold text-white tabular-nums">
        {value}
        {suffix ?? ""}
      </div>
    </div>
  );
}

function MealCard({
  meal,
  checked,
  onToggle,
}: {
  meal: (typeof meals)[number];
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <label
      className={classNames(
        "block rounded-2xl border p-4 sm:p-5 transition-all cursor-pointer select-none shadow-card",
        checked
          ? "bg-emerald-500/5 border-emerald-400/30"
          : "bg-ink-800/70 backdrop-blur border-white/5 hover:border-white/10",
      )}
    >
      <div className="flex items-start gap-3 sm:gap-4">
        <input
          type="checkbox"
          className="meal-check mt-1"
          checked={checked}
          onChange={onToggle}
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xl">{meal.icon}</span>
              <h3
                className={classNames(
                  "font-semibold text-base sm:text-lg",
                  checked ? "text-ink-300 line-through" : "text-white",
                )}
              >
                {meal.name}
              </h3>
            </div>
            <span className="text-xs font-medium text-ink-400 bg-white/5 rounded-full px-2 py-0.5">
              {meal.time}
            </span>
          </div>

          <ul className="mt-3 space-y-1">
            {meal.items.map((it) => (
              <li
                key={it}
                className="text-sm text-ink-200 flex items-center gap-2"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-accent/70 shrink-0" />
                {it}
              </li>
            ))}
          </ul>

          <div className="mt-4 grid grid-cols-4 gap-2 text-center">
            <MacroPill label="kcal" value={meal.macros.kcal} />
            <MacroPill label="E" value={meal.macros.protein} suffix="g" />
            <MacroPill label="K" value={meal.macros.carbs} suffix="g" />
            <MacroPill label="V" value={meal.macros.fat} suffix="g" />
          </div>
        </div>
      </div>
    </label>
  );
}

function sumMacros(picked: Macro[]): Macro {
  return picked.reduce<Macro>(
    (acc, m) => ({
      kcal: acc.kcal + m.kcal,
      protein: acc.protein + m.protein,
      carbs: acc.carbs + m.carbs,
      fat: acc.fat + m.fat,
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );
}

function SettingsPanel({
  apiKey,
  model,
  onSave,
}: {
  apiKey: string;
  model: string;
  onSave: (key: string, model: string) => void;
}) {
  const [open, setOpen] = useState(!apiKey);
  const [localKey, setLocalKey] = useState(apiKey);
  const [localModel, setLocalModel] = useState(model);
  const [show, setShow] = useState(false);

  useEffect(() => {
    setLocalKey(apiKey);
    setLocalModel(model);
  }, [apiKey, model]);

  return (
    <div className="rounded-2xl border border-white/5 bg-ink-800/60 backdrop-blur shadow-card">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-2 px-4 sm:px-5 py-3 text-left"
      >
        <div className="flex items-center gap-2">
          <span className="text-base">⚙️</span>
          <span className="font-semibold text-sm">AI instellingen</span>
          {apiKey ? (
            <span className="text-[10px] uppercase tracking-wider bg-emerald-500/15 text-emerald-300 rounded-full px-2 py-0.5 font-bold">
              Verbonden
            </span>
          ) : (
            <span className="text-[10px] uppercase tracking-wider bg-amber-500/15 text-amber-200 rounded-full px-2 py-0.5 font-bold">
              Geen key
            </span>
          )}
        </div>
        <span className="text-ink-400 text-sm">{open ? "▲" : "▼"}</span>
      </button>

      {open && (
        <div className="px-4 sm:px-5 pb-4 sm:pb-5 space-y-3 border-t border-white/5 pt-4">
          <div>
            <label className="text-xs font-semibold text-ink-300 uppercase tracking-wider">
              OpenAI API key
            </label>
            <div className="mt-1 flex gap-2">
              <input
                type={show ? "text" : "password"}
                value={localKey}
                onChange={(e) => setLocalKey(e.target.value)}
                placeholder="sk-..."
                className="flex-1 bg-ink-900/80 border border-white/10 rounded-xl px-3 py-2 text-sm font-mono focus:outline-none focus:border-accent/60"
              />
              <button
                onClick={() => setShow((s) => !s)}
                className="text-xs font-semibold text-ink-300 bg-white/5 hover:bg-white/10 rounded-xl px-3"
                type="button"
              >
                {show ? "Verberg" : "Toon"}
              </button>
            </div>
            <p className="text-[11px] text-ink-400 mt-1.5 leading-relaxed">
              Opgeslagen in jouw browser (localStorage). Verstuurd direct naar
              OpenAI. Niet veilig om publiek te hosten — alleen lokaal gebruiken.
            </p>
          </div>

          <div>
            <label className="text-xs font-semibold text-ink-300 uppercase tracking-wider">
              Model
            </label>
            <input
              type="text"
              value={localModel}
              onChange={(e) => setLocalModel(e.target.value)}
              placeholder={DEFAULT_MODEL}
              className="mt-1 w-full bg-ink-900/80 border border-white/10 rounded-xl px-3 py-2 text-sm font-mono focus:outline-none focus:border-accent/60"
            />
            <p className="text-[11px] text-ink-400 mt-1.5">
              Bv <code>gpt-4o-mini</code>, <code>gpt-5-mini</code> of{" "}
              <code>gpt-4o</code>.
            </p>
          </div>

          <div className="flex gap-2 justify-end pt-1">
            <button
              onClick={() => {
                setLocalKey("");
                setLocalModel(DEFAULT_MODEL);
                onSave("", DEFAULT_MODEL);
              }}
              className="text-xs font-semibold text-ink-300 hover:text-white px-3 py-2 rounded-xl"
              type="button"
            >
              Wissen
            </button>
            <button
              onClick={() => {
                onSave(localKey.trim(), (localModel || DEFAULT_MODEL).trim());
                setOpen(false);
              }}
              className="text-xs font-bold bg-accent text-ink-950 hover:bg-accent-600 rounded-xl px-4 py-2"
              type="button"
            >
              Opslaan
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function AddFoodPanel({
  apiKey,
  model,
  onApply,
}: {
  apiKey: string;
  model: string;
  onApply: (item: Omit<CustomItem, "id" | "addedAt">) => void;
}) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<ParsedFood | null>(null);

  const askAI = async () => {
    if (!apiKey) {
      setError("Stel eerst je OpenAI API key in (instellingen hierboven).");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const result = await parseFood(query, apiKey, model || DEFAULT_MODEL);
      setPreview(result);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Onbekende fout.");
      setPreview(null);
    } finally {
      setLoading(false);
    }
  };

  const apply = () => {
    if (!preview) return;
    onApply({
      name: preview.name,
      amount: preview.amount,
      macros: {
        kcal: preview.kcal,
        protein: preview.protein,
        carbs: preview.carbs,
        fat: preview.fat,
      },
    });
    setPreview(null);
    setQuery("");
  };

  const updatePreview = (k: keyof ParsedFood, v: string) => {
    if (!preview) return;
    if (k === "name" || k === "amount") {
      setPreview({ ...preview, [k]: v });
    } else {
      setPreview({ ...preview, [k]: Math.max(0, Number(v) || 0) });
    }
  };

  return (
    <div className="rounded-2xl border border-white/5 bg-ink-800/70 backdrop-blur shadow-card p-4 sm:p-5">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-base">✨</span>
        <h3 className="font-semibold">Extra item toevoegen met AI</h3>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !loading && query.trim()) askAI();
          }}
          placeholder='Bv "AH Volle kwark 500 g" of "1 stroopwafel"'
          className="flex-1 bg-ink-900/80 border border-white/10 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-accent/60"
          disabled={loading}
        />
        <button
          onClick={askAI}
          disabled={loading || !query.trim()}
          className="bg-accent text-ink-950 font-bold text-sm rounded-xl px-4 py-2.5 hover:bg-accent-600 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          type="button"
        >
          {loading ? (
            <>
              <span className="w-3 h-3 border-2 border-ink-950/40 border-t-ink-950 rounded-full animate-spin" />
              Bezig…
            </>
          ) : (
            <>Vraag AI</>
          )}
        </button>
      </div>

      {error && (
        <div className="mt-3 text-sm text-red-300 bg-red-500/10 border border-red-400/20 rounded-xl px-3 py-2">
          {error}
        </div>
      )}

      {preview && (
        <div className="mt-4 rounded-xl border border-accent/30 bg-accent/5 p-4 space-y-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-accent">
            Voorstel van AI
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="text-[11px] text-ink-300 font-semibold">
                Naam
              </label>
              <input
                value={preview.name}
                onChange={(e) => updatePreview("name", e.target.value)}
                className="mt-0.5 w-full bg-ink-900/70 border border-white/10 rounded-lg px-2.5 py-1.5 text-sm focus:outline-none focus:border-accent/60"
              />
            </div>
            <div>
              <label className="text-[11px] text-ink-300 font-semibold">
                Hoeveelheid
              </label>
              <input
                value={preview.amount}
                onChange={(e) => updatePreview("amount", e.target.value)}
                className="mt-0.5 w-full bg-ink-900/70 border border-white/10 rounded-lg px-2.5 py-1.5 text-sm focus:outline-none focus:border-accent/60"
              />
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {(
              [
                { k: "kcal", l: "kcal" },
                { k: "protein", l: "Eiwit (g)" },
                { k: "carbs", l: "Koolh. (g)" },
                { k: "fat", l: "Vet (g)" },
              ] as const
            ).map(({ k, l }) => (
              <div key={k}>
                <label className="text-[11px] text-ink-300 font-semibold">
                  {l}
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  value={preview[k] as number}
                  onChange={(e) => updatePreview(k, e.target.value)}
                  className="mt-0.5 w-full bg-ink-900/70 border border-white/10 rounded-lg px-2.5 py-1.5 text-sm font-semibold tabular-nums focus:outline-none focus:border-accent/60"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              onClick={() => setPreview(null)}
              className="text-xs font-semibold text-ink-300 hover:text-white px-3 py-2 rounded-xl"
              type="button"
            >
              Annuleren
            </button>
            <button
              onClick={apply}
              className="text-xs font-bold bg-accent text-ink-950 hover:bg-accent-600 rounded-xl px-4 py-2"
              type="button"
            >
              Toepassen
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function CustomItemsList({
  items,
  onRemove,
}: {
  items: CustomItem[];
  onRemove: (id: string) => void;
}) {
  if (items.length === 0) return null;
  return (
    <div className="space-y-2">
      {items.map((it) => (
        <div
          key={it.id}
          className="flex items-center gap-3 rounded-xl bg-ink-800/70 border border-white/5 px-3 py-2.5 sm:px-4"
        >
          <div className="text-lg shrink-0">🍴</div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold text-white truncate">
              {it.name}
            </div>
            <div className="text-[11px] text-ink-400 truncate">
              {it.amount} · {it.macros.kcal} kcal · E {it.macros.protein}g · K{" "}
              {it.macros.carbs}g · V {it.macros.fat}g
            </div>
          </div>
          <button
            onClick={() => onRemove(it.id)}
            className="text-ink-400 hover:text-red-300 text-lg leading-none px-2"
            aria-label="Verwijder"
            type="button"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}

export default function App() {
  const [checkedIds, setCheckedIds] = useState<Set<string>>(
    () => new Set(loadJSON<string[]>(STORAGE_CHECKED, [])),
  );
  const [customItems, setCustomItems] = useState<CustomItem[]>(() =>
    loadJSON<CustomItem[]>(STORAGE_CUSTOM, []),
  );
  const [apiKey, setApiKey] = useState<string>(
    () => loadJSON<string>(STORAGE_APIKEY, ""),
  );
  const [model, setModel] = useState<string>(
    () => loadJSON<string>(STORAGE_MODEL, DEFAULT_MODEL),
  );

  useEffect(() => {
    localStorage.setItem(STORAGE_CHECKED, JSON.stringify([...checkedIds]));
  }, [checkedIds]);

  useEffect(() => {
    localStorage.setItem(STORAGE_CUSTOM, JSON.stringify(customItems));
  }, [customItems]);

  useEffect(() => {
    localStorage.setItem(STORAGE_APIKEY, JSON.stringify(apiKey));
  }, [apiKey]);

  useEffect(() => {
    localStorage.setItem(STORAGE_MODEL, JSON.stringify(model));
  }, [model]);

  const eatenFromMeals = useMemo(
    () =>
      sumMacros(
        meals.filter((m) => checkedIds.has(m.id)).map((m) => m.macros),
      ),
    [checkedIds],
  );

  const eatenFromCustom = useMemo(
    () => sumMacros(customItems.map((c) => c.macros)),
    [customItems],
  );

  const eaten: Macro = useMemo(
    () => ({
      kcal: eatenFromMeals.kcal + eatenFromCustom.kcal,
      protein: eatenFromMeals.protein + eatenFromCustom.protein,
      carbs: eatenFromMeals.carbs + eatenFromCustom.carbs,
      fat: eatenFromMeals.fat + eatenFromCustom.fat,
    }),
    [eatenFromMeals, eatenFromCustom],
  );

  const totalPlanned = useMemo(
    () => sumMacros(meals.map((m) => m.macros)),
    [],
  );

  const toggle = (id: string) =>
    setCheckedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const resetDay = () => {
    if (!confirm("Reset alle vinkjes en extra items van vandaag?")) return;
    setCheckedIds(new Set());
    setCustomItems([]);
  };

  const addCustomItem = (item: Omit<CustomItem, "id" | "addedAt">) =>
    setCustomItems((prev) => [
      ...prev,
      { ...item, id: uid(), addedAt: Date.now() },
    ]);

  const removeCustomItem = (id: string) =>
    setCustomItems((prev) => prev.filter((c) => c.id !== id));

  const saveSettings = (key: string, m: string) => {
    setApiKey(key);
    setModel(m || DEFAULT_MODEL);
  };

  const completed = checkedIds.size;
  const totalMeals = meals.length;

  return (
    <div className="min-h-screen text-white">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
        {/* Header */}
        <header className="flex items-start sm:items-center justify-between gap-4 flex-col sm:flex-row">
          <div>
            <div className="text-xs uppercase tracking-widest text-accent font-bold">
              Agressieve cut
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
              Voedingsschema · {targets.kcal} kcal
            </h1>
            <p className="text-ink-300 text-sm mt-1">
              {profile.sex} · {profile.age} jr · {profile.height} cm ·{" "}
              {profile.weight} kg · {profile.training}
            </p>
          </div>
          <button
            onClick={resetDay}
            className="text-xs sm:text-sm font-semibold text-ink-200 bg-white/5 hover:bg-white/10 transition rounded-full px-4 py-2 border border-white/5"
          >
            Reset dag
          </button>
        </header>

        {/* Warning */}
        <div className="rounded-2xl border border-amber-400/30 bg-amber-400/5 p-4 sm:p-5 flex gap-3">
          <div className="text-2xl leading-none">⚠️</div>
          <div className="text-sm">
            <div className="font-semibold text-amber-200">
              Dit is een agressieve cut
            </div>
            <p className="text-amber-100/80 mt-1">
              ~1800 kcal bij {profile.weight} kg is een groot tekort. Monitor
              krachtverlies, slaap en herstel. Bij krachtverlies &gt; 10%
              <span className="font-semibold"> verhoog naar 1900–2000 kcal</span>
              .
            </p>
          </div>
        </div>

        {/* AI Settings */}
        <SettingsPanel apiKey={apiKey} model={model} onSave={saveSettings} />

        {/* Overview cards */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-ink-300 uppercase tracking-wider">
              Vandaag
            </h2>
            <div className="text-xs text-ink-400">
              {completed}/{totalMeals} maaltijden
              {customItems.length > 0 && (
                <> · {customItems.length} extra</>
              )}
            </div>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatCard
              label="Calorieën"
              value={eaten.kcal}
              target={targets.kcal}
              unit="kcal"
              accent="#22d3a5"
              icon="🔥"
            />
            <StatCard
              label="Eiwit"
              value={eaten.protein}
              target={targets.protein}
              unit="g"
              accent="#60a5fa"
              icon="🥩"
            />
            <StatCard
              label="Koolhydraten"
              value={eaten.carbs}
              target={targets.carbs}
              unit="g"
              accent="#f59e0b"
              icon="🍚"
            />
            <StatCard
              label="Vet"
              value={eaten.fat}
              target={targets.fat}
              unit="g"
              accent="#a78bfa"
              icon="🥑"
            />
          </div>
        </section>

        {/* Meals */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-ink-300 uppercase tracking-wider">
              Maaltijden
            </h2>
            <div className="text-xs text-ink-400 tabular-nums">
              Plan totaal: {totalPlanned.kcal} kcal · E {totalPlanned.protein}g
              · K {totalPlanned.carbs}g · V {totalPlanned.fat}g
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-3 sm:gap-4">
            {meals.map((m) => (
              <MealCard
                key={m.id}
                meal={m}
                checked={checkedIds.has(m.id)}
                onToggle={() => toggle(m.id)}
              />
            ))}
          </div>
        </section>

        {/* Add extra */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-ink-300 uppercase tracking-wider">
              Extra gegeten
            </h2>
            {customItems.length > 0 && (
              <div className="text-xs text-ink-400 tabular-nums">
                +{eatenFromCustom.kcal} kcal · E {eatenFromCustom.protein}g · K{" "}
                {eatenFromCustom.carbs}g · V {eatenFromCustom.fat}g
              </div>
            )}
          </div>

          <div className="space-y-3">
            <AddFoodPanel
              apiKey={apiKey}
              model={model}
              onApply={addCustomItem}
            />
            <CustomItemsList
              items={customItems}
              onRemove={removeCustomItem}
            />
          </div>
        </section>

        {/* Rules */}
        <section>
          <h2 className="text-sm font-semibold text-ink-300 uppercase tracking-wider mb-3">
            Regels voor spierbehoud
          </h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {rules.map((r) => (
              <div
                key={r.title}
                className="rounded-2xl bg-ink-800/70 backdrop-blur border border-white/5 p-4 flex gap-3 shadow-card"
              >
                <div className="text-2xl leading-none">{r.icon}</div>
                <div>
                  <div className="font-semibold text-white text-sm">
                    {r.title}
                  </div>
                  <div className="text-ink-300 text-xs mt-0.5 leading-relaxed">
                    {r.desc}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <footer className="text-center text-xs text-ink-500 pt-4 pb-2">
          Doelen: {targets.kcal} kcal · {targets.protein}g E · {targets.carbs}g
          K · {targets.fat}g V — opgebouwd voor spierbehoud tijdens cut.
        </footer>
      </div>
    </div>
  );
}
