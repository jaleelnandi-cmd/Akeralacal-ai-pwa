"use client";

import Link from "next/link";

interface ChartItem {
  name: string;
  unit: string;
  kcal: number;
  protein: string;
  nutrients: string;
}

const CHART_SECTIONS: { title: string; items: ChartItem[] }[] = [
  {
    title: "1. Breakfast (പ്രഭാതഭക്ഷണം)",
    items: [
      { name: "Puttu (പുട്ട്)", unit: "1 piece", kcal: 180, protein: "4g", nutrients: "Carbs, Fiber, Iron" },
      { name: "Appam / Palappam (അപ്പം)", unit: "1 piece", kcal: 110, protein: "2g", nutrients: "Carbs, Low Fat" },
      { name: "Idiyappam (ഇടിയപ്പം)", unit: "1 piece", kcal: 80, protein: "2g", nutrients: "Easy Carbs, Low Fat" },
      { name: "Pathiri (പത്തിരി)", unit: "1 piece", kcal: 90, protein: "2g", nutrients: "Carbs, Gluten-free" },
      { name: "Plain Dosa (സാദാ ദോശ)", unit: "1 piece", kcal: 120, protein: "3g", nutrients: "Carbs, Vitamin B, Iron" },
      { name: "Masala Dosa (മസാല ദോശ)", unit: "1 piece", kcal: 260, protein: "6g", nutrients: "Carbs, Fat, Potassium" },
      { name: "Idli (ഇഡ്ഡലി)", unit: "1 piece", kcal: 50, protein: "2g", nutrients: "Fermented Carbs, Vit B" },
      { name: "Upma (ഉപ്പുമാവ്)", unit: "1 cup", kcal: 210, protein: "5g", nutrients: "Fiber, Iron, Vitamin B" },
      { name: "Poori (പൂരി)", unit: "1 piece", kcal: 130, protein: "3g", nutrients: "Carbs, High Fat" },
    ],
  },
  {
    title: "2. Lunch (ഉച്ചഭക്ഷണം)",
    items: [
      { name: "Boiled Matta Rice (മട്ടാ റൈസ്)", unit: "1 cup", kcal: 205, protein: "4g", nutrients: "Fiber, Magnesium, Vit B" },
      { name: "Kerala Vegetable Oonu (വെജിറ്റബിൾ ഊണ്)", unit: "1 plate", kcal: 420, protein: "10g", nutrients: "Fiber, Vit A & C, Iron" },
      { name: "Fish Curry Meals (മീൻകറി ഊണ്)", unit: "1 plate", kcal: 480, protein: "20g", nutrients: "Omega-3, Vit D, Calcium" },
      { name: "Chicken Biryani (ചിക്കൻ ബിരിയാണി)", unit: "1 plate", kcal: 520, protein: "24g", nutrients: "Carbs, Fat, Vit B6/B12" },
      { name: "Beef Biryani (ബീഫ് ബിരിയാണി)", unit: "1 plate", kcal: 590, protein: "26g", nutrients: "Iron, Zinc, Vit B12, Fat" },
      { name: "Mutton Biryani (മട്ടൺ ബിരിയാണി)", unit: "1 plate", kcal: 620, protein: "25g", nutrients: "Iron, Vit B12, High Fat" },
      { name: "Vegetable Biryani (വെജ് ബിരിയാണി)", unit: "1 plate", kcal: 390, protein: "8g", nutrients: "Carbs, Fiber, Vit A" },
      { name: "Ghee Rice (നെയ്‌ച്ചോറ്)", unit: "1 cup", kcal: 310, protein: "5g", nutrients: "Carbs, Saturated Fat, Vit A" },
      { name: "Mandi / Alfaham Mandi (കുഴിമന്തി)", unit: "1 plate", kcal: 600, protein: "28g", nutrients: "High Protein, Carbs, Fat" },
    ],
  },
  {
    title: "3. Dinner (രാത്രിഭക്ഷണം)",
    items: [
      { name: "Chapati (ചപ്പാത്തി)", unit: "1 piece", kcal: 100, protein: "3g", nutrients: "Whole Wheat Fiber, Iron" },
      { name: "Malabar Porotta (പൊറോട്ട)", unit: "1 piece", kcal: 280, protein: "5g", nutrients: "Refined Carbs, High Fat" },
      { name: "Kanji (കഞ്ഞി)", unit: "1 bowl", kcal: 190, protein: "4g", nutrients: "Easy Carbs, Hydration" },
      { name: "Oats / Wheat Upma (ഓട്സ് ഉപ്പുമാവ്)", unit: "1 cup", kcal: 180, protein: "6g", nutrients: "High Fiber, Vit B, Iron" },
      { name: "Kuboos (കുബ്ബൂസ്)", unit: "1 piece", kcal: 160, protein: "5g", nutrients: "Carbs, Low Fat" },
      { name: "Boiled Tapioca (കപ്പ പുഴുങ്ങിയത്)", unit: "1 cup", kcal: 220, protein: "2g", nutrients: "High Carbs, Vit C, Potassium" },
    ],
  },
  {
    title: "4. Side Dishes & Add-ons (സൈഡ് ഡിഷുകൾ)",
    items: [
      { name: "Fish Fry (മീൻ വറുത്തത്)", unit: "1 piece", kcal: 160, protein: "16g", nutrients: "Omega-3, Vit D, Fat" },
      { name: "Fish Curry (മീൻ കറി)", unit: "1 cup", kcal: 140, protein: "15g", nutrients: "Omega-3, Vit D, Low Fat" },
      { name: "Chicken Curry (ചിക്കൻ കറി)", unit: "1 cup", kcal: 220, protein: "18g", nutrients: "Protein, Vit B6, Fat" },
      { name: "Beef Fry (ബീഫ് ഫ്രൈ)", unit: "1 cup", kcal: 310, protein: "22g", nutrients: "Iron, Zinc, Vit B12, Fat" },
      { name: "Kadala Curry (കടലക്കറി)", unit: "1 cup", kcal: 190, protein: "9g", nutrients: "High Fiber, Iron, Folate" },
      { name: "Boiled Egg (പുഴുങ്ങിയ മുട്ട)", unit: "1 egg", kcal: 75, protein: "6g", nutrients: "Vit D, Vit B12, Choline" },
      { name: "Sambar / Coconut Chutney", unit: "1 small cup", kcal: 80, protein: "3g", nutrients: "Fiber, Vit A & C, Potassium" },
    ],
  },
  {
    title: "5. Snacks, Tea & Bakery (ലഘുഭക്ഷണം & ബേക്കറി)",
    items: [
      { name: "Milk Tea / Chaya (പാൽച്ചായ)", unit: "1 cup", kcal: 80, protein: "2g", nutrients: "Sugar, Calcium" },
      { name: "Black Tea / Sulaimani (കട്ടൻ ചായ)", unit: "1 cup", kcal: 20, protein: "0g", nutrients: "Antioxidants, Low Cal" },
      { name: "Milk Coffee (കാപ്പി)", unit: "1 cup", kcal: 90, protein: "2g", nutrients: "Sugar, Calcium, Caffeine" },
      { name: "Pazham Pori (പഴംപൊരി)", unit: "1 piece", kcal: 160, protein: "2g", nutrients: "Potassium, Carbs, Oil Fat" },
      { name: "Uzhunnu / Parippu Vada (വട)", unit: "1 piece", kcal: 140, protein: "4g", nutrients: "Protein, Fiber, High Fat" },
      { name: "Egg Puffs (എഗ്ഗ് പഫ്സ്)", unit: "1 piece", kcal: 260, protein: "7g", nutrients: "High Fat, Refined Carbs" },
      { name: "Chicken Puffs (ചിക്കൻ പഫ്സ്)", unit: "1 piece", kcal: 290, protein: "9g", nutrients: "High Fat, Refined Carbs" },
      { name: "Samosa (സമൂസ)", unit: "1 piece", kcal: 180, protein: "3g", nutrients: "Carbs, Oil Fat" },
      { name: "Cutlet (കട്ട്‌ലറ്റ്)", unit: "1 piece", kcal: 150, protein: "5g", nutrients: "Carbs, Oil Fat, Iron" },
      { name: "Cake / Pastry (കേക്ക്)", unit: "1 slice (60g)", kcal: 250, protein: "3g", nutrients: "High Sugar, Fat" },
    ],
  },
  {
    title: "6. Fast Food / New Gen Foods (ജങ്ക് / ഫാസ്റ്റ് ഫുഡ്)",
    items: [
      { name: "Chicken / Veg Burger (ബർഗർ)", unit: "1 piece", kcal: 320, protein: "14g", nutrients: "Carbs, Fat, Sodium" },
      { name: "Pizza Slice (പിസ്സ)", unit: "1 medium slice", kcal: 270, protein: "11g", nutrients: "Calcium, Carbs, High Fat" },
      { name: "Shawarma Roll (ഷവർമ)", unit: "1 roll", kcal: 350, protein: "18g", nutrients: "Protein, Carbs, Oil Fat" },
      { name: "French Fries (ഫ്രഞ്ച് ഫ്രൈസ്)", unit: "100 g (small pack)", kcal: 310, protein: "3g", nutrients: "Carbs, High Fat, Sodium" },
      { name: "Broasted Chicken (ബ്രോസ്റ്റഡ്)", unit: "1 piece", kcal: 280, protein: "18g", nutrients: "Protein, High Fat, Sodium" },
      { name: "Alfaham / Grilled Chicken", unit: "1 quarter piece", kcal: 290, protein: "26g", nutrients: "High Protein, Low Carb, Vit B" },
      { name: "Momos (മോമോസ് - Steamed)", unit: "6 pieces", kcal: 210, protein: "8g", nutrients: "Carbs, Sodium, Moderate Fat" },
      { name: "Chicken Nuggets (നഗറ്റ്സ്)", unit: "4 pieces", kcal: 220, protein: "10g", nutrients: "Fat, Sodium, Carbs" },
    ],
  },
  {
    title: "7. Soft Drinks & Cool Drinks (100 ml കണക്ക്)",
    items: [
      { name: "Coca-Cola / Pepsi / Soft Drink", unit: "100 ml", kcal: 42, protein: "0g", nutrients: "Pure Sugar (10.6g), No Vit" },
      { name: "Coca-Cola / Pepsi (1 Can / Glass)", unit: "250 ml", kcal: 105, protein: "0g", nutrients: "High Sugar (26g), No Vit" },
      { name: "Coca-Cola / Pepsi (1 Bottle)", unit: "500 ml", kcal: 210, protein: "0g", nutrients: "Very High Sugar (53g)" },
      { name: "Sprite / 7UP / Clear Soda", unit: "100 ml", kcal: 40, protein: "0g", nutrients: "Sugar (10g), Zero Protein" },
      { name: "Fanta / Mirinda (Orange Drink)", unit: "100 ml", kcal: 45, protein: "0g", nutrients: "High Sugar (11g), No Fiber" },
      { name: "Packaged Fruit Juice (Tetra Pack)", unit: "100 ml", kcal: 54, protein: "0g", nutrients: "Added Sugar, Low Vit C" },
      { name: "Fresh Lime Juice (ലൈം ജ്യൂസ്)", unit: "1 glass (250 ml)", kcal: 90, protein: "0g", nutrients: "Vitamin C, Sugar, Hydration" },
      { name: "Cold Coffee / Milkshake", unit: "1 glass (250 ml)", kcal: 220, protein: "5g", nutrients: "Calcium, High Sugar, Fat" },
      { name: "Energy Drink (Red Bull style)", unit: "250 ml can", kcal: 112, protein: "0g", nutrients: "Caffeine, Sugar, Vit B" },
    ],
  },
  {
    title: "8. Biscuits, Chips & Chocolates (ബിസ്ക്കറ്റ് & ചിപ്സ്)",
    items: [
      { name: "Marie / Glucose Biscuit", unit: "2 biscuits", kcal: 60, protein: "1g", nutrients: "Refined Carbs, Sugar" },
      { name: "Cream Biscuit (Oreo / Bourbon style)", unit: "2 biscuits", kcal: 110, protein: "1g", nutrients: "High Sugar, Saturated Fat" },
      { name: "Butter Cookies", unit: "2 pieces", kcal: 120, protein: "1g", nutrients: "Sugar, High Fat" },
      { name: "Potato Chips / Lays style", unit: "1 small pack (30g)", kcal: 160, protein: "2g", nutrients: "High Fat, High Sodium" },
      { name: "Mixture / Murukku (മിക്സ്ചർ)", unit: "1 handful (30g)", kcal: 155, protein: "3g", nutrients: "Carbs, Fat, Sodium" },
      { name: "Milk Chocolate (Dairy Milk style)", unit: "1 small bar (25g)", kcal: 135, protein: "2g", nutrients: "Sugar, Fat, Calcium" },
    ],
  },
];

export default function FoodChartPage() {
  return (
    <div className="min-h-screen bg-[#f7efe4] p-3 text-[#2a1b17] print:bg-white print:p-0">
      <div className="mx-auto max-w-4xl space-y-4 rounded-2xl border border-[#e2ceb5] bg-white p-4 shadow-sm print:border-0 print:shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e2ceb5] pb-3">
          <div>
            <h1 className="text-lg font-black text-[#1e3a8a]">
              NutriTrack Food Calorie, Protein &amp; Nutrition Chart
            </h1>
            <p className="text-xs text-[#6e5a52]">
              ഓരോ ഭക്ഷണത്തിലെയും കലോറി, പ്രോട്ടീൻ, പ്രധാന പോഷകങ്ങൾ (Vitamins / Fiber / Fat)
            </p>
          </div>
          <div className="flex items-center gap-1.5 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-lg bg-[#661c27] px-3 py-1.5 text-xs font-bold text-white"
            >
              PDF / Print
            </button>
            <Link
              href="/"
              className="rounded-lg border border-[#e2ceb5] bg-[#fbf5ec] px-3 py-1.5 text-xs font-bold text-[#2a1b17]"
            >
              &larr; Home
            </Link>
          </div>
        </div>

        {/* Daily Reference Guide Box */}
        <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#e2ceb5] bg-[#fbf5ec] p-3 text-[11px] sm:grid-cols-4">
          <div>
            <div className="font-bold text-[#661c27]">Protein (പ്രോട്ടീൻ)</div>
            <div className="font-semibold">~0.8–1 g / kg body weight</div>
            <div className="text-[10px] text-[#6e5a52]">(ഉദാ: 60 kg → 50–60g/ദിവസം)</div>
          </div>
          <div>
            <div className="font-bold text-[#1e3a8a]">Fiber (നാര്)</div>
            <div className="font-semibold">25–30 g / ദിവസം</div>
            <div className="text-[10px] text-[#6e5a52]">(പച്ചക്കറി, പഴങ്ങൾ, മട്ടാ റൈസ്)</div>
          </div>
          <div>
            <div className="font-bold text-[#1e3a8a]">Water (വെള്ളം)</div>
            <div className="font-semibold">8–10 Glasses / ദിവസം</div>
            <div className="text-[10px] text-[#6e5a52]">(~2–2.5 ലിറ്റർ)</div>
          </div>
          <div>
            <div className="font-bold text-rose-700]">Added Sugar (പഞ്ചസാര)</div>
            <div className="font-semibold">Maximum ~25 g / ദിവസം</div>
            <div className="text-[10px] text-[#6e5a52]">(1 കുപ്പി സോഫ്റ്റ് ഡ്രിങ്കിൽ തന്നെ ഇരട്ടി!)</div>
          </div>
        </div>

        <div className="space-y-4">
          {CHART_SECTIONS.map((sec) => (
            <section key={sec.title} className="space-y-1.5">
              <h2 className="rounded-lg border-l-4 border-[#661c27] bg-[#f7efe4] px-2.5 py-1 text-xs font-black text-[#661c27]">
                {sec.title}
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#e2ceb5] bg-[#1e3a8a] text-white">
                      <th className="px-2 py-1.5">Food Item</th>
                      <th className="px-2 py-1.5">Serving</th>
                      <th className="px-2 py-1.5 text-right">kcal</th>
                      <th className="px-2 py-1.5 text-center">Protein</th>
                      <th className="px-2 py-1.5">Key Nutrients (പോഷകങ്ങൾ)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f2e6d6]">
                    {sec.items.map((item) => (
                      <tr key={item.name}>
                        <td className="px-2 py-1.5 font-semibold">{item.name}</td>
                        <td className="px-2 py-1.5 text-[#6e5a52]">{item.unit}</td>
                        <td className="px-2 py-1.5 text-right font-black text-[#661c27]">
                          {item.kcal}
                        </td>
                        <td className="px-2 py-1.5 text-center font-bold text-[#1e3a8a]">
                          {item.protein}
                        </td>
                        <td className="px-2 py-1.5 text-[11px] text-[#2a1b17]">
                          {item.nutrients}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>

        <p className="rounded-lg border-l-4 border-[#1e3a8a] bg-blue-50 px-3 py-2 text-[11px] text-[#1e3a8a]">
          ശ്രദ്ധിക്കുക: ബ്രാൻഡുകളും പാചകത്തിന് ഉപയോഗിക്കുന്ന എണ്ണ, നെയ്യ്, തേങ്ങ, പഞ്ചസാര എന്നിവയുടെ
          അളവും അനുസരിച്ച് കലോറിയിലും പോഷക അളവിലും 15–20% വരെ വ്യത്യാസം വരാം.
        </p>
      </div>
    </div>
  );
}