"use client";

import React, { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardContent, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { UploadCloud, FileText, Trash2 } from "lucide-react";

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
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ];

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    const f = e.target.files?.[0] ?? null;

    if (!f) return setFile(null);
    if (!allowed.includes(f.type)) {
      setError("Only PDF and DOCX files are allowed.");
      return setFile(null);
    }

    const maxMB = 50;
    if (f.size > maxMB * 1024 * 1024) {
      setError(`File too large. Max ${maxMB} MB.`);
      return setFile(null);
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

      const { error: uploadError } = await supabase.storage
        .from("public-files")
        .upload(filename, file, { cacheControl: "3600", upsert: false });

      if (uploadError) throw uploadError;
      setProgress(55);

      const resp = await fetch("/api/extract-text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bucket, path: filename }),
      });

      const json = await resp.json();
      if (!resp.ok) throw new Error(json?.error || "Extraction failed");

      setProgress(100);
      setExtractedText(json.text);
    } catch (err) {
      console.error(err);
      setError("Upload/extract failed");
    } finally {
      setUploading(false);
      setTimeout(() => setProgress(null), 600);
    }
  }

  return (
    <Card className="w-full max-w-2xl shadow-md border rounded-xl bg-white">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <UploadCloud className="w-5 h-5 text-indigo-500" /> Upload Resume & Extract Text
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4 pt-2">
        {/* File Selector */}
        <div className="space-y-1">
          <Label className="text-sm font-medium">Choose file (PDF or DOCX)</Label>
          <div className="relative">
            <Input
              type="file"
              accept=".pdf,.docx,.doc"
              onChange={handleFileChange}
              className="cursor-pointer"
            />
          </div>
        </div>

        {/* File Preview */}
        {file && (
          <div className="flex items-center gap-2 text-sm bg-gray-100 p-2 rounded-md border">
            <FileText className="w-4 h-4 text-indigo-600" />
            <span className="truncate">{file.name}</span>
            <span className="text-gray-500">— {Math.round(file.size / 1024)} KB</span>
          </div>
        )}

        {/* Progress */}
        {progress != null && (
          <div className="space-y-1">
            <Progress value={progress} />
            <p className="text-xs text-muted-foreground text-center">{progress}%</p>
          </div>
        )}

        {/* Errors */}
        {error && (
          <div className="text-sm text-red-500 bg-red-50 border border-red-200 px-3 py-2 rounded-md">
            {error}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-2 pt-1">
          <Button
            onClick={handleUploadAndExtract}
            disabled={!file || uploading}
            className="flex-1"
          >
            {uploading ? "Uploading & Extracting..." : "Upload & Extract Text"}
          </Button>

          <Button
            variant="ghost"
            onClick={() => {
              setFile(null);
              setExtractedText(null);
              setError(null);
            }}
            className="flex items-center gap-1"
          >
            <Trash2 className="w-4 h-4" /> Reset
          </Button>
        </div>

        {/* Extracted Text */}
        {extractedText && (
          <div className="pt-3 space-y-2">
            <div className="text-sm font-medium flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-500" /> Extracted Text
            </div>
            <Textarea
              value={extractedText}
              readOnly
              className="h-64 whitespace-pre-wrap text-sm bg-gray-50 border rounded-md"
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
