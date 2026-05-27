export type Macro = {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
};

export type Meal = {
  id: string;
  name: string;
  time: string;
  icon: string;
  items: string[];
  macros: Macro;
};

export const targets: Macro = {
  kcal: 1800,
  protein: 230,
  carbs: 125,
  fat: 42,
};

export const profile = {
  name: "Cut Dashboard",
  sex: "Man",
  age: 24,
  height: 196,
  weight: 102,
  training: "4x krachttraining / week",
  job: "Zittend werk · 10–12k stappen doel",
};

export const meals: Meal[] = [
  {
    id: "breakfast",
    name: "Ontbijt",
    time: "07:30",
    icon: "🥣",
    items: ["500 g magere kwark", "40 g whey", "50 g havermout"],
    macros: { kcal: 540, protein: 75, carbs: 38, fat: 6 },
  },
  {
    id: "lunch",
    name: "Lunch",
    time: "12:30",
    icon: "🍱",
    items: [
      "250 g kipfilet",
      "300 g groenten",
      "100 g gekookte rijst",
      "10 g olijfolie",
    ],
    macros: { kcal: 500, protein: 65, carbs: 30, fat: 14 },
  },
  {
    id: "preworkout",
    name: "Pre-workout",
    time: "16:30",
    icon: "💪",
    items: ["250 g skyr", "30 g whey", "1 banaan"],
    macros: { kcal: 320, protein: 45, carbs: 28, fat: 1 },
  },
  {
    id: "dinner",
    name: "Avondeten",
    time: "19:30",
    icon: "🍽️",
    items: [
      "250 g mager rundergehakt 5%",
      "300 g groenten",
      "200 g aardappelen",
    ],
    macros: { kcal: 440, protein: 52, carbs: 28, fat: 17 },
  },
];

export const rules: { icon: string; title: string; desc: string }[] = [
  {
    icon: "🏋️",
    title: "4x krachttraining per week",
    desc: "Behoud spierprikkel met progressive overload, focus op compound lifts.",
  },
  {
    icon: "🚶",
    title: "10–12k stappen per dag",
    desc: "Verbrandt extra kcal zonder herstel te belasten.",
  },
  {
    icon: "💊",
    title: "Creatine 5 g per dag",
    desc: "Ondersteunt kracht en spiervolume tijdens caloriedeficit.",
  },
  {
    icon: "😴",
    title: "7,5 – 9 uur slaap",
    desc: "Cruciaal voor herstel, hormonen en honger­regulatie.",
  },
  {
    icon: "💧",
    title: "3 – 4 liter water per dag",
    desc: "Houdt verzadiging hoog en prestatie op peil.",
  },
  {
    icon: "⚠️",
    title: "Krachtverlies > 10%?",
    desc: "Verhoog naar 1900–2000 kcal om spiermassa te beschermen.",
  },
];
