import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const MAX_FILE_BYTES = 8 * 1024 * 1024;

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is not configured in environment variables." },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "Please upload an image of the doctor note or summary." }, { status: 400 });
    }
    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ error: "Only image files (JPG/PNG/WEBP) are supported." }, { status: 400 });
    }
    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json({ error: "File must be smaller than 8 MB." }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const base64Data = Buffer.from(bytes).toString("base64");

    const prompt = `You are a careful medical-summary reader for a food tracking app (NutriTrack).
Read this doctor note / discharge summary / diet chart image and extract ONLY explicit dietary reminders mentioned by the doctor.
Do NOT diagnose, do NOT suggest changing or stopping any medication.
Return STRICT JSON with this exact shape:
{
  "detectedCondition": "none" | "diabetes" | "bp" | "cholesterol" | "thyroid" | "medication",
  "waterLimitLiters": number | null,
  "restrictions": string[],
  "summaryMl": "Short Malayalam reminder for the user to confirm with their doctor"
}`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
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

    if (!res.ok) {
      const errText = await res.text();
      console.error("Gemini Vision error:", errText);
      return NextResponse.json({ error: "AI could not read this image." }, { status: 502 });
    }

    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    const parsed = JSON.parse(rawText);

    return NextResponse.json({
      ok: true,
      result: parsed,
    });
  } catch (err) {
    console.error("POST /api/parse-medical-summary error:", err);
    return NextResponse.json({ error: "Failed to analyze medical summary." }, { status: 500 });
  }
}
