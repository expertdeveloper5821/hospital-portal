"use client";

import { useEffect, useRef, useState } from "react";
import { format, parseISO } from "date-fns";
import {
  File, ImageIcon, Upload, Loader2, AlertCircle, X, Plus,
} from "lucide-react";

interface DocumentItem {
  recordId: string;
  name: string;
  url: string;
  type: string;
  createdAt: string;
}

const MAX_BYTES = 2 * 1024 * 1024; // 2 MB

export default function DocumentsTab({ patientId }: { patientId: string }) {
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [preview, setPreview] = useState<DocumentItem | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch(`/api/doctor/patients/${patientId}/documents`)
      .then((r) => r.json())
      .then(setDocs)
      .catch(() => setError("Could not load documents."))
      .finally(() => setLoading(false));
  }, [patientId]);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!fileRef.current) return;
    fileRef.current.value = "";
    if (!file) return;

    if (file.size > MAX_BYTES) {
      setUploadError("File exceeds 2 MB limit.");
      return;
    }

    setUploadError("");
    setUploading(true);

    const reader = new FileReader();
    reader.onload = async () => {
      const url = reader.result as string;
      const body = { name: file.name, url, type: file.type };

      try {
        const res = await fetch(`/api/doctor/patients/${patientId}/documents`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (!res.ok) throw new Error("Upload failed");
        const doc = await res.json();
        setDocs((prev) => [{ ...doc }, ...prev]);
      } catch {
        setUploadError("Upload failed. Please try again.");
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  }

  function isImage(type: string) {
    return type.startsWith("image/");
  }

  function isPDF(type: string) {
    return type === "application/pdf";
  }

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-gray-400" /></div>;
  if (error) return <div className="flex items-center gap-2 text-red-600 text-sm py-4"><AlertCircle className="w-4 h-4" />{error}</div>;

  return (
    <div>
      {/* Toolbar */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-gray-500">{docs.length} document{docs.length !== 1 ? "s" : ""}</p>
        <div className="flex items-center gap-2">
          {uploadError && <span className="text-xs text-red-600">{uploadError}</span>}
          <label className={`inline-flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-lg cursor-pointer transition-colors ${uploading ? "bg-gray-100 text-gray-400" : "bg-blue-600 text-white hover:bg-blue-700"}`}>
            {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
            {uploading ? "Uploading…" : "Upload"}
            <input
              ref={fileRef}
              type="file"
              accept="image/*,application/pdf"
              className="hidden"
              disabled={uploading}
              onChange={handleUpload}
            />
          </label>
        </div>
      </div>

      {docs.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded-xl">
          <File className="w-8 h-8 mx-auto mb-2 text-gray-300" />
          <p className="text-sm text-gray-400">No documents yet.</p>
          <p className="text-xs text-gray-300 mt-1">Upload X-rays, reports, or other files (max 2 MB).</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {docs.map((doc, i) => (
            <div
              key={i}
              className="bg-white border border-gray-100 rounded-xl overflow-hidden hover:border-blue-200 hover:shadow-sm transition-all cursor-pointer"
              onClick={() => {
                if (isImage(doc.type)) setPreview(doc);
                else window.open(doc.url, "_blank");
              }}
            >
              {/* Thumbnail */}
              <div className="h-28 bg-gray-50 flex items-center justify-center overflow-hidden">
                {isImage(doc.type) ? (
                  <img src={doc.url} alt={doc.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="flex flex-col items-center gap-1">
                    <File className="w-8 h-8 text-gray-300" />
                    <span className="text-xs text-gray-400">{isPDF(doc.type) ? "PDF" : doc.type.split("/")[1]?.toUpperCase()}</span>
                  </div>
                )}
              </div>
              {/* Caption */}
              <div className="px-2 py-2">
                <p className="text-xs font-medium text-gray-800 truncate">{doc.name}</p>
                <p className="text-xs text-gray-400">{format(parseISO(doc.createdAt), "dd MMM yyyy")}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Image preview modal */}
      {preview && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setPreview(null)}
        >
          <div className="relative max-w-3xl w-full" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setPreview(null)}
              className="absolute -top-3 -right-3 w-7 h-7 rounded-full bg-white flex items-center justify-center shadow"
            >
              <X className="w-4 h-4 text-gray-600" />
            </button>
            <img src={preview.url} alt={preview.name} className="w-full max-h-[80vh] object-contain rounded-xl" />
            <p className="text-center text-white text-sm mt-2">{preview.name}</p>
          </div>
        </div>
      )}
    </div>
  );
}
