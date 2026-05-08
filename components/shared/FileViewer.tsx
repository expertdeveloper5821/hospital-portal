"use client";

import { useState } from "react";
import { X, Download, FileText, ZoomIn, ZoomOut } from "lucide-react";

interface FileViewerProps {
  url: string;
  name?: string;
  trigger: React.ReactNode;
}

function getFileType(url: string): "image" | "pdf" | "other" {
  const ext = url.split("?")[0].split(".").pop()?.toLowerCase() ?? "";
  if (["jpg", "jpeg", "png", "gif", "webp", "svg", "bmp"].includes(ext)) return "image";
  if (ext === "pdf") return "pdf";
  return "other";
}

export default function FileViewer({ url, name, trigger }: FileViewerProps) {
  const [open, setOpen]   = useState(false);
  const [zoom, setZoom]   = useState(1);
  const fileType          = getFileType(url);
  const displayName       = name ?? url.split("/").pop() ?? "File";

  return (
    <>
      <span onClick={() => setOpen(true)} className="cursor-pointer">{trigger}</span>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="relative w-full max-w-4xl max-h-[90vh] bg-white rounded-2xl overflow-hidden flex flex-col shadow-2xl">
            {/* Header */}
            <div className="flex items-center gap-3 px-5 py-3 border-b border-gray-100 shrink-0">
              <FileText className="w-4 h-4 text-gray-500" />
              <p className="text-sm font-semibold text-gray-900 flex-1 truncate">{displayName}</p>
              <div className="flex items-center gap-1">
                {fileType === "image" && (
                  <>
                    <button
                      onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}
                      className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg"
                    >
                      <ZoomOut className="w-4 h-4" />
                    </button>
                    <span className="text-xs text-gray-500 w-10 text-center">{Math.round(zoom * 100)}%</span>
                    <button
                      onClick={() => setZoom((z) => Math.min(3, z + 0.25))}
                      className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg"
                    >
                      <ZoomIn className="w-4 h-4" />
                    </button>
                  </>
                )}
                <a
                  href={url}
                  download={displayName}
                  target="_blank"
                  rel="noreferrer"
                  className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg"
                >
                  <Download className="w-4 h-4" />
                </a>
                <button
                  onClick={() => { setOpen(false); setZoom(1); }}
                  className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-auto bg-gray-50 flex items-start justify-center p-4">
              {fileType === "image" && (
                <img
                  src={url}
                  alt={displayName}
                  style={{ transform: `scale(${zoom})`, transformOrigin: "top center", transition: "transform 0.2s" }}
                  className="max-w-full rounded-lg shadow"
                />
              )}
              {fileType === "pdf" && (
                <iframe
                  src={url}
                  title={displayName}
                  className="w-full h-full min-h-[600px] rounded-lg border-0"
                />
              )}
              {fileType === "other" && (
                <div className="text-center py-16 space-y-3">
                  <FileText className="w-12 h-12 text-gray-300 mx-auto" />
                  <p className="text-sm text-gray-500">Preview not available for this file type.</p>
                  <a
                    href={url}
                    download={displayName}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block text-sm text-blue-600 font-semibold hover:underline"
                  >
                    Download file
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
