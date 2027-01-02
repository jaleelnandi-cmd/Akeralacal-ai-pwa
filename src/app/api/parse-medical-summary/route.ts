import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const MAX_FILE_BYTES = 8 * 1024 * 1024;

export async function POST(request: NextRequest) {
  try {
    const apiKey = (process.env.GEMINI_API_KEY || "").trim();
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is missing in server environment." },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "Please upload an image file." }, { status: 400 });
    }
    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ error: "Only image files (JPG/PNG/WEBP) are supported." }, { status: 400 });
    }
    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json({ error: "File must be smaller than 8 MB." }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const base64Data = Buffer.from(bytes).toString("base64");

    // 1. Dynamically fetch available models for THIS API key
    const listRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`
    );
    let candidateModels: string[] = [
      "gemini-2.5-flash",
      "gemini-2.0-flash",
      "gemini-2.5-pro",
      "gemini-flash-latest",
    ];

    if (listRes.ok) {
      const listData = await listRes.json();
      const available = (listData?.models || [])
        .filter(
          (m: any) =>
            Array.isArray(m?.supportedGenerationMethods) &&
            m.supportedGenerationMethods.includes("generateContent") &&
            typeof m?.name === "string" &&
            m.name.includes("gemini")
        )
        .map((m: any) => m.name.replace(/^models\//, ""));

      if (available.length > 0) {
        // Prioritize flash models first
        const flash = available.filter((n: string) => n.includes("flash") && !n.includes("lite"));
        const others = available.filter((n: string) => !flash.includes(n));
        candidateModels = [...flash, ...others].slice(0, 6);
      }
    }

    const prompt = `You are a careful medical-summary reader for a food tracking app (NutriTrack).
Read this doctor note / discharge summary / diet chart image and extract ONLY explicit dietary reminders mentioned by the doctor.
If no specific diet restriction is mentioned, set restrictions to [] and give a brief Malayalam summary saying no diet limit was listed in this page and advise confirming with the doctor.
Return STRICT JSON with this exact shape:
{
  "detectedCondition": "none" | "diabetes" | "bp" | "cholesterol" | "thyroid" | "medication",
  "waterLimitLiters": number | null,
  "restrictions": string[],
  "summaryMl": "Short Malayalam reminder for the user to confirm with their doctor"
}`;

    let lastErrorText = "";
    for (const model of candidateModels) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: prompt },
                  {
                    inlineData: {
                      mimeType: file.type,
                      data: base64Data,
                    },
                  },
                ],
              },
            ],
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.1,
            },
          }),
        }
      );

      if (res.ok) {
        const data = await res.json();
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
        const parsed = JSON.parse(rawText);
        return NextResponse.json({ ok: true, modelUsed: model, result: parsed });
      }

      lastErrorText = `(${model}: ${res.status}) ${await res.text()}`;
      console.error("Gemini Vision error:", lastErrorText);
    }

    return NextResponse.json(
      { error: `AI Error: ${lastErrorText.slice(0, 220)}` },
      { status: 502 }
    );
  } catch (err: any) {
    console.error("POST /api/parse-medical-summary error:", err);
    return NextResponse.json(
      { error: `Server error: ${err?.message || "Failed to analyze"}` },
      { status: 500 }
    );
  }
}
