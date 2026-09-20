import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";
import pdfParse from "pdf-parse";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_TEXT_LENGTH = 60000;

const tonePrompts: Record<string, string> = {
  executive:
    "Write an executive brief with a short overview, key findings, risks, and recommended next steps.",
  concise:
    "Write a concise plain-language summary with the most important ideas and useful details.",
  study:
    "Write study notes with main concepts, supporting points, definitions, and likely exam-style questions.",
  action:
    "Extract action items, owners or implied stakeholders, deadlines if present, blockers, and decisions."
};

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "Missing GEMINI_API_KEY. Add it to .env.local and restart the dev server." },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const tone = String(formData.get("tone") || "executive");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No PDF file was uploaded." }, { status: 400 });
    }

    if (file.type !== "application/pdf") {
      return NextResponse.json({ error: "Only PDF files are supported." }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: "Please upload a PDF under 10 MB." }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const parsed = await pdfParse(Buffer.from(bytes));
    const text = parsed.text.replace(/\s+/g, " ").trim();

    if (text.length < 80) {
      return NextResponse.json(
        { error: "I could not extract enough readable text from this PDF." },
        { status: 422 }
      );
    }

    const clippedText = text.slice(0, MAX_TEXT_LENGTH);
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const prompt = [
      "You are an expert analyst summarizing a PDF for a busy reader.",
      tonePrompts[tone] || tonePrompts.executive,
      "Use clean Markdown. Keep the summary faithful to the document. Mention uncertainty when the text is incomplete.",
      "",
      `File name: ${file.name}`,
      `Extracted pages: ${parsed.numpages}`,
      "PDF text:",
      clippedText
    ].join("\n");

    const result = await model.generateContent(prompt);
    const summary = result.response.text();

    return NextResponse.json({
      summary,
      fileName: file.name,
      pages: parsed.numpages,
      characters: text.length
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Summarize API failed:", error);
    const isGeminiError =
      message.includes("GoogleGenerativeAI") ||
      message.includes("fetch failed") ||
      message.includes("API key");

    return NextResponse.json(
      {
        error:
          process.env.NODE_ENV === "development"
            ? `Summarize failed: ${message}`
            : isGeminiError
          ? "Gemini could not be reached. Check that your API key is valid and your network can access Google Generative Language API."
          : "Could not summarize this PDF. Please try a different file."
      },
      { status: 500 }
    );
  }
}
