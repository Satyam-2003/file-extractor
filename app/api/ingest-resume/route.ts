import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

const OPENAI_KEY = process.env.OPENAI_API_KEY!;

// Split text into chunks
function chunkText(str: string, size = 800) {
  const chunks: string[] = [];

  for (let i = 0; i < str.length; i++) {
    chunks.push(str.slice(i, i + size));
  }
  return chunks;
}

// Get embeddings from OpenAI
async function getEmbedding(text: string) {
  const res = await fetch("https://api.openai.com/v1/embeddings", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${OPENAI_KEY}`,
    },
    body: JSON.stringify({
      model: "text-embedding-3-small",
      input: text,
    }),
  });

  if (!res.ok) throw new Error("Embedding failed: " + (await res.text()));
  const json = await res.json();
  return json.data[0].embedding as number[];
}

export async function POST(req: Request) {
  try {
    const { resume_id, text } = await req.json();

    if (!resume_id || !text)
      return NextResponse.json(
        { ok: false, error: "resume_id and text required" },
        { status: 400 }
      );

    const chunks = chunkText(text, 800);

    const rows = [];
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      const embedding = await getEmbedding(chunk);

      rows.push({
        resume_id,
        chunk_index: i,
        text: chunk,
        embedding,
      });
    }

    const { error } = await supabaseAdmin.from("resume_chunks").insert(rows);
    if (error) throw error;

    return NextResponse.json({ ok: true, chunks: rows.length });
  } catch (error) {
    console.log(error);
    return NextResponse.json(
      { ok: false, error: "Server error" },
      { status: 500 }
    );
  }
}