"use client";

import Link from "next/link";

const CHART_SECTIONS = [
  {
    title: "1. Breakfast (പ്രഭാതഭക്ഷണം)",
    items: [
      { name: "Puttu (പുട്ട്)", unit: "1 piece", kcal: 180 },
      { name: "Appam / Palappam (അപ്പം)", unit: "1 piece", kcal: 110 },
      { name: "Idiyappam (ഇടിയപ്പം)", unit: "1 piece", kcal: 80 },
      { name: "Pathiri (പത്തിരി)", unit: "1 piece", kcal: 90 },
      { name: "Plain Dosa (സാദാ ദോശ)", unit: "1 piece", kcal: 120 },
      { name: "Masala Dosa (മസാല ദോശ)", unit: "1 piece", kcal: 260 },
      { name: "Idli (ഇഡ്ഡലി)", unit: "1 piece", kcal: 50 },
      { name: "Upma (ഉപ്പുമാവ്)", unit: "1 cup", kcal: 210 },
      { name: "Poori (പൂരി)", unit: "1 piece", kcal: 130 },
    ],
  },
  {
    title: "2. Lunch (ഉച്ചഭക്ഷണം)",
    items: [
      { name: "Boiled Matta Rice (മട്ടാ റൈസ്)", unit: "1 cup", kcal: 205 },
      { name: "Kerala Vegetable Oonu (വെജിറ്റബിൾ ഊണ്)", unit: "1 plate", kcal: 420 },
      { name: "Fish Curry Meals (മീൻകറി ഊണ്)", unit: "1 plate", kcal: 480 },
      { name: "Chicken Biryani (ചിക്കൻ ബിരിയാണി)", unit: "1 plate", kcal: 520 },
      { name: "Beef Biryani (ബീഫ് ബിരിയാണി)", unit: "1 plate", kcal: 590 },
      { name: "Mutton Biryani (മട്ടൺ ബിരിയാണി)", unit: "1 plate", kcal: 620 },
      { name: "Vegetable Biryani (വെജ് ബിരിയാണി)", unit: "1 plate", kcal: 390 },
      { name: "Ghee Rice (നെയ്‌ച്ചോറ്)", unit: "1 cup", kcal: 310 },
      { name: "Mandi / Alfaham Mandi (കുഴിമന്തി)", unit: "1 plate", kcal: 600 },
    ],
  },
  {
    title: "3. Dinner (രാത്രിഭക്ഷണം)",
    items: [
      { name: "Chapati (ചപ്പാത്തി)", unit: "1 piece", kcal: 100 },
      { name: "Malabar Porotta (പൊറോട്ട)", unit: "1 piece", kcal: 280 },
      { name: "Kanji (കഞ്ഞി)", unit: "1 bowl", kcal: 190 },
      { name: "Oats / Wheat Upma (ഓട്സ് ഉപ്പുമാവ്)", unit: "1 cup", kcal: 180 },
      { name: "Kuboos (കുബ്ബൂസ്)", unit: "1 piece", kcal: 160 },
      { name: "Boiled Tapioca (കപ്പ പുഴുങ്ങിയത്)", unit: "1 cup", kcal: 220 },
    ],
  },
  {
    title: "4. Side Dishes & Add-ons (സൈഡ് ഡിഷുകൾ)",
    items: [
      { name: "Fish Fry (മീൻ വറുത്തത്)", unit: "1 piece", kcal: 160 },
      { name: "Fish Curry (മീൻ കറി)", unit: "1 cup", kcal: 140 },
      { name: "Chicken Curry (ചിക്കൻ കറി)", unit: "1 cup", kcal: 220 },
      { name: "Beef Fry (ബീഫ് ഫ്രൈ)", unit: "1 cup", kcal: 310 },
      { name: "Kadala Curry (കടലക്കറി)", unit: "1 cup", kcal: 190 },
      { name: "Boiled Egg (പുഴുങ്ങിയ മുട്ട)", unit: "1 egg", kcal: 75 },
      { name: "Sambar / Coconut Chutney", unit: "1 small cup", kcal: 80 },
    ],
  },
  {
    title: "5. Snacks, Tea & Bakery (ലഘുഭക്ഷണം & ബേക്കറി)",
    items: [
      { name: "Milk Tea / Chaya (പാൽച്ചായ)", unit: "1 cup", kcal: 80 },
      { name: "Black Tea / Sulaimani (കട്ടൻ ചായ)", unit: "1 cup", kcal: 20 },
      { name: "Milk Coffee (കാപ്പി)", unit: "1 cup", kcal: 90 },
      { name: "Pazham Pori (പഴംപൊരി)", unit: "1 piece", kcal: 160 },
      { name: "Uzhunnu / Parippu Vada (വട)", unit: "1 piece", kcal: 140 },
      { name: "Egg Puffs (എഗ്ഗ് പഫ്സ്)", unit: "1 piece", kcal: 260 },
      { name: "Chicken Puffs (ചിക്കൻ പഫ്സ്)", unit: "1 piece", kcal: 290 },
      { name: "Samosa (സമൂസ)", unit: "1 piece", kcal: 180 },
      { name: "Cutlet (കട്ട്‌ലറ്റ്)", unit: "1 piece", kcal: 150 },
      { name: "Cake / Pastry (കേക്ക്)", unit: "1 slice (60g)", kcal: 250 },
    ],
  },
  {
    title: "6. Fast Food / New Gen Foods (ജങ്ക് / ഫാസ്റ്റ് ഫുഡ്)",
    items: [
      { name: "Chicken / Veg Burger (ബർഗർ)", unit: "1 piece", kcal: 320 },
      { name: "Pizza Slice (പിസ്സ)", unit: "1 medium slice", kcal: 270 },
      { name: "Shawarma Roll (ഷവർമ)", unit: "1 roll", kcal: 350 },
      { name: "French Fries (ഫ്രഞ്ച് ഫ്രൈസ്)", unit: "100 g (1 small pack)", kcal: 310 },
      { name: "Broasted Chicken (ബ്രോസ്റ്റഡ്)", unit: "1 piece", kcal: 280 },
      { name: "Alfaham / Grilled Chicken", unit: "1 quarter piece", kcal: 290 },
      { name: "Momos (മോമോസ് - Steamed)", unit: "6 pieces", kcal: 210 },
      { name: "Chicken Nuggets (നഗറ്റ്സ്)", unit: "4 pieces", kcal: 220 },
    ],
  },
  {
    title: "7. Soft Drinks & Cool Drinks (100 ml കണക്ക്)",
    items: [
      { name: "Coca-Cola / Pepsi / Soft Drink", unit: "100 ml", kcal: 42 },
      { name: "Coca-Cola / Pepsi (1 Can / Glass)", unit: "250 ml", kcal: 105 },
      { name: "Coca-Cola / Pepsi (1 Bottle)", unit: "500 ml", kcal: 210 },
      { name: "Sprite / 7UP / Clear Soda", unit: "100 ml", kcal: 40 },
      { name: "Fanta / Mirinda (Orange Drink)", unit: "100 ml", kcal: 45 },
      { name: "Packaged Fruit Juice (Tetra Pack)", unit: "100 ml", kcal: 54 },
      { name: "Fresh Lime Juice (ലൈം ജ്യൂസ്)", unit: "1 glass (250 ml)", kcal: 90 },
      { name: "Cold Coffee / Milkshake", unit: "1 glass (250 ml)", kcal: 220 },
      { name: "Energy Drink (Red Bull style)", unit: "250 ml can", kcal: 112 },
    ],
  },
  {
    title: "8. Biscuits, Chips & Chocolates (ബിസ്ക്കറ്റ് & ചിപ്സ്)",
    items: [
      { name: "Marie / Glucose Biscuit", unit: "2 biscuits", kcal: 60 },
      { name: "Cream Biscuit (Oreo / Bourbon style)", unit: "2 biscuits", kcal: 110 },
      { name: "Butter Cookies", unit: "2 pieces", kcal: 120 },
      { name: "Potato Chips / Lays style", unit: "1 small pack (30g)", kcal: 160 },
      { name: "Mixture / Murukku (മിക്സ്ചർ)", unit: "1 handful (30g)", kcal: 155 },
      { name: "Milk Chocolate (Dairy Milk style)", unit: "1 small bar (25g)", kcal: 135 },
    ],
  },
];

export default function FoodChartPage() {
  return (
    <div className="min-h-screen bg-[#f7efe4] p-3 text-[#2a1b17] print:bg-white print:p-0">
      <div className="mx-auto max-w-2xl space-y-4 rounded-2xl border border-[#e2ceb5] bg-white p-4 shadow-sm print:border-0 print:shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e2ceb5] pb-3">
          <div>
            <h1 className="text-lg font-black text-[#1e3a8a]">Kerala Food Calorie Chart</h1>
            <p className="text-xs text-[#6e5a52]">
              കേരള ഭക്ഷണങ്ങളും ഫാസ്റ്റ് ഫുഡ് / സോഫ്റ്റ് ഡ്രിങ്ക്സ് / ബിസ്ക്കറ്റ് കലോറി വിവരങ്ങളും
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

        <div className="space-y-4">
          {CHART_SECTIONS.map((sec) => (
            <section key={sec.title} className="space-y-1.5">
              <h2 className="rounded-lg border-l-4 border-[#661c27] bg-[#f7efe4] px-2.5 py-1 text-xs font-black text-[#661c27]">
                {sec.title}
              </h2>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#e2ceb5] bg-[#1e3a8a] text-white">
                    <th className="px-2.5 py-1.5">Food Item</th>
                    <th className="px-2.5 py-1.5">Serving / Measure</th>
                    <th className="px-2.5 py-1.5 text-right">kcal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f2e6d6]">
                  {sec.items.map((item) => (
                    <tr key={item.name}>
                      <td className="px-2.5 py-1.5 font-semibold">{item.name}</td>
                      <td className="px-2.5 py-1.5 text-[#6e5a52]">{item.unit}</td>
                      <td className="px-2.5 py-1.5 text-right font-black text-[#661c27]">
                        {item.kcal}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ))}
        </div>

        <p className="rounded-lg border-l-4 border-[#1e3a8a] bg-blue-50 px-3 py-2 text-[11px] text-[#1e3a8a]">
          ശ്രദ്ധിക്കുക: ബ്രാൻഡുകളും പാചകത്തിന് ഉപയോഗിക്കുന്ന എണ്ണ, നെയ്യ്, തേങ്ങ, പഞ്ചസാര എന്നിവയുടെ
          അളവും അനുസരിച്ച് കലോറിയിൽ 15–20% വരെ വ്യത്യാസം വരാം.
        </p>
      </div>
    </div>
  );
}