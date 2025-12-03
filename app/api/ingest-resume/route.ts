import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { CohereClient } from "cohere-ai";

// Initialize Cohere Client
const cohere = new CohereClient({
  token: process.env.COHERE_API_KEY!,
});

// Split text into chunks
function chunkText(str: string, size = 800) {
  const chunks: string[] = [];
  for (let i = 0; i < str.length; i += size) {
    chunks.push(str.slice(i, i + size));
  }
  return chunks;
}

// Get embeddings from Cohere
async function getEmbedding(text: string) {
  const response = await cohere.embed({
    texts: [text],
    model: "embed-english-v3.0",
  });

  const emb: any = response.embeddings;

  // Case 1: embeddings is number[][]
  if (Array.isArray(emb) && Array.isArray(emb[0])) {
    return emb[0] as number[];
  }

  // Case 2: embeddings stored inside { float: number[][] }
  if (emb?.float && Array.isArray(emb.float) && Array.isArray(emb.float[0])) {
    return emb.float[0] as number[];
  }

  // Case 3: embeddings stored inside { data: number[][] }
  if (emb?.data && Array.isArray(emb.data) && Array.isArray(emb.data[0])) {
    return emb.data[0] as number[];
  }

  throw new Error("Unknown Cohere embedding format: " + JSON.stringify(emb));
}


export async function POST(req: Request) {
  try {
    const { resume_id, text } = await req.json();

    if (!resume_id || !text) {
      return NextResponse.json(
        { ok: false, error: "resume_id and text required" },
        { status: 400 }
      );
    }

    const chunks = chunkText(text, 800);
    const rows: unknown[] = [];

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      const embedding = await getEmbedding(chunk);

      rows.push({
        resume_id,
        chunk_index: i,
        text: chunk,
        embedding, // vector(1024)
      });
    }

    const { error } = await supabaseAdmin.from("resume_chunks").insert(rows);
    if (error) throw error;

    return NextResponse.json({ ok: true, chunks: rows.length });
  } catch (err) {
    console.error("ingest-resume error:", err);
    return NextResponse.json(
      { ok: false, error: "Ingest-resume-error" },
      { status: 500 }
    );
  }
}
