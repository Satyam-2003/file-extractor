// app/api/extract-text/route.ts
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getDocumentProxy, extractText } from "unpdf";
import mammoth from "mammoth";

type Success = { ok: true; text: string };
type Failure = { ok: false; error: string };

/**
 * POST /api/extract-text
 * Body: { bucket?: string, path: string }
 */
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const { bucket = "public-files", path } = body || {};

    if (!path || typeof path !== "string") {
      return NextResponse.json({ ok: false, error: "Missing file path" } as Failure, {
        status: 400,
      });
    }

    // Create a short-lived signed URL (server-side)
    const expiresIn = 60; // seconds
    const { data: signed, error: signErr } = await supabaseAdmin.storage
      .from(bucket)
      .createSignedUrl(path, expiresIn);

    if (signErr || !signed?.signedUrl) {
      console.error("createSignedUrl error:", signErr);
      return NextResponse.json({ ok: false, error: "Failed to create signed URL" } as Failure, {
        status: 500,
      });
    }

    // Download file bytes from the signed URL
    const fetchRes = await fetch(signed.signedUrl);
    if (!fetchRes.ok) {
      console.error("fetch signed url failed", await fetchRes.text().catch(() => "(no body)"));
      return NextResponse.json({ ok: false, error: "Failed to download file" } as Failure, {
        status: 500,
      });
    }

    const arrayBuffer = await fetchRes.arrayBuffer();
    const lower = path.toLowerCase();

    if (lower.endsWith(".pdf")) {
      // unpdf expects a Uint8Array or ArrayBuffer
      const uint8 = new Uint8Array(arrayBuffer);

      // Create proxy document and extract text
      const pdfProxy = await getDocumentProxy(uint8);
      const { text } = await extractText(pdfProxy, { mergePages: true });

      return NextResponse.json({ ok: true, text } as Success, { status: 200 });
    } else if (lower.endsWith(".docx")) {
      // mammoth accepts a Buffer-like object. Convert ArrayBuffer -> Buffer
      const buffer = Buffer.from(arrayBuffer);
      const { value: text } = await mammoth.extractRawText({ buffer });
      return NextResponse.json({ ok: true, text } as Success, { status: 200 });
    } else if (lower.endsWith(".doc")) {
      return NextResponse.json(
        { ok: false, error: ".doc files not supported. Convert to .docx or PDF." } as Failure,
        { status: 400 }
      );
    } else {
      return NextResponse.json({ ok: false, error: "Unsupported file type" } as Failure, {
        status: 400,
      });
    }
  } catch (err) {
    console.error("extract-text route error:", err);
    return NextResponse.json({ ok: false, error: "Server error" } as Failure, { status: 500 });
  }
}
