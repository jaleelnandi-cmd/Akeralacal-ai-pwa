import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface EstimateRequest {
  text?: string;
  source?: "home" | "hotel";
}

interface EstimateResponse {
  name: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  source: "home" | "hotel";
  usedAi: boolean;
}

function fallbackEstimate(text: string, source: "home" | "hotel"): EstimateResponse {
  const isHotel = source === "hotel";
  const baseCal = 180;
  const calories = isHotel ? Math.round(baseCal * 1.2) : baseCal;
  return {
    name: text,
    calories,
    proteinG: Math.round((calories * 0.15) / 4),
    carbsG: Math.round((calories * 0.55) / 4),
    fatG: Math.round(((calories * 0.30) / 9) * (isHotel ? 1.2 : 1)),
    source,
    usedAi: false,
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as EstimateRequest;
    const text = (body.text || "").trim().slice(0, 120);
    const source: "home" | "hotel" = body.source === "hotel" ? "hotel" : "home";

    if (!text) {
      return NextResponse.json({ error: "Food text is required" }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(fallbackEstimate(text, source));
    }

    const prompt = `Estimate the nutrition for this food item eaten in Kerala, India: "${text}".
Cooking style/source: ${source === "hotel" ? "Hotel / Restaurant (assume extra oil/ghee/richer gravy)" : "Home-cooked (moderate oil)"}.
Reply ONLY with valid JSON (no markdown, no explanation) in this exact format:
{"calories": 250, "proteinG": 8, "carbsG": 32, "fatG": 10}`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2 },
        }),
      }
    );

    if (!res.ok) {
      return NextResponse.json(fallbackEstimate(text, source));
    }

    const data = await res.json();
    const rawText: string = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json(fallbackEstimate(text, source));
    }

    const parsed = JSON.parse(jsonMatch[0]) as {
      calories?: number;
      proteinG?: number;
      carbsG?: number;
      fatG?: number;
    };

    const calories = Math.max(10, Math.round(Number(parsed.calories) || 180));
    const proteinG = Math.max(0, Math.round(Number(parsed.proteinG) || (calories * 0.15) / 4));
    const carbsG = Math.max(0, Math.round(Number(parsed.carbsG) || (calories * 0.55) / 4));
    const fatG = Math.max(0, Math.round(Number(parsed.fatG) || (calories * 0.30) / 9));

    return NextResponse.json({
      name: text,
      calories,
      proteinG,
      carbsG,
      fatG,
      source,
      usedAi: true,
    });
  } catch {
    return NextResponse.json({ error: "Failed to estimate food nutrition" }, { status: 500 });
  }
}
