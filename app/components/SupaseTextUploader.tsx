/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import React, { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardContent, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";

export default function SupaseTextUploader({
  bucket = "public-files",
  folder = "uploads",
}: {
  bucket?: string;
  folder?: string;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [extractedText, setExtractedText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const allowed = [
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document", // .docx
  ];

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    const f = e.target.files?.[0] ?? null;
    if (!f) {
      setFile(null);
      return;
    }
    if (!allowed.includes(f.type)) {
      setError("Only PDF and DOCX files are allowed.");
      setFile(null);
      return;
    }

    const maxMB = 50;
    if (f.size > maxMB * 1024 * 1024) {
      setError(`File too large. Max ${maxMB} MB.`);
      setFile(null);
      return;
    }
    setFile(f);
  }

  async function handleUploadAndExtract() {
    setError(null);
    setExtractedText(null);
    if (!file) return setError("Select a file first.");
    setUploading(true);
    setProgress(10);

    try {
      const timestamp = Date.now();
      const filename = `${folder}/${timestamp}_${file.name}`;

      const { error: uploadError, data: uploadData } = await supabase.storage
        .from("public-files")
        .upload(filename, file, { cacheControl: "3600", upsert: false });

      if (uploadError) throw uploadError;
      setProgress(50);

      const resp = await fetch("/api/extract-text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bucket, path: filename }),
      });

      const json = await resp.json();
      if (!resp.ok) {
        throw new Error(json?.error || "Extraction failed");
      }
      setProgress(100);
      setExtractedText(json.text);
    } catch (err: unknown) {
      console.error(err);
      setError("Upload/extract failed");
    } finally {
      setUploading(false);
      setTimeout(() => setProgress(null), 700);
    }
  }

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle>Upload PDF / DOCX & extract text</CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        <div>
          <Label>Choose file (PDF or DOCX)</Label>
          <Input
            type="file"
            accept=".pdf,.docx,.doc,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword"
            onChange={handleFileChange}
          />
        </div>
        {file && (
          <div className="text-sm">
            Selected: {file.name} - {Math.round(file.size / 1024)} KB
          </div>
        )}
        {progress != null && <Progress value={progress} />}
        {error && <div className="text-sm text-red-500">{error}</div>}

        <div className="flex gap-2">
          <Button
            onClick={handleUploadAndExtract}
            disabled={!file || uploading}
          >
            {uploading ? "Uploading & extracting..." : "Upload & Extract Text"}
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setFile(null);
              setExtractedText(null);
              setError(null);
            }}
          >
            Reset
          </Button>
        </div>

        {extractedText && (
          <>
            <div className="text-sm font-medium">Extracted Text:</div>
            <Textarea
              value={extractedText}
              readOnly
              className="h-64 whitespace-pre-wrap"
            />
          </>
        )}
      </CardContent>
    </Card>
  );
}
