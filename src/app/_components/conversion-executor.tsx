"use client";

import { useState } from "react";

interface ConversionExecutorProps {
  selectedFile: File | null;
  config: {
    presetId?: string;
    customCommand?: string[];
  };
  onReset: () => void;
}

type ConversionState = "idle" | "converting" | "success" | "error";

export function ConversionExecutor({
  selectedFile,
  config,
  onReset,
}: ConversionExecutorProps) {
  const [state, setState] = useState<ConversionState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [downloadFilename, setDownloadFilename] = useState<string | null>(
    null,
  );

  const canConvert =
    selectedFile && (config.presetId || config.customCommand);

  const handleConvert = async () => {
    if (!selectedFile || !canConvert) return;

    setState("converting");
    setError(null);
    setDownloadUrl(null);

    try {
      // Create form data
      const formData = new FormData();
      formData.append("file", selectedFile);

      if (config.presetId) {
        formData.append("presetId", config.presetId);
      }

      if (config.customCommand) {
        formData.append("customCommand", JSON.stringify(config.customCommand));
      }

      // Send conversion request
      const response = await fetch("/api/convert", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errorData = (await response.json()) as { error?: string };
        throw new Error(errorData.error ?? "Conversion failed");
      }

      // Get converted file as blob
      const blob = await response.blob();

      // Create download URL
      const url = URL.createObjectURL(blob);
      setDownloadUrl(url);

      // Extract filename from Content-Disposition header
      const contentDisposition = response.headers.get("Content-Disposition");
      const filenameMatch =
        contentDisposition?.match(/filename="(.+)"/) ??
        contentDisposition?.match(/filename=(.+)/);
      const filename =
        filenameMatch?.[1] ?? `converted_${Date.now()}`;
      setDownloadFilename(filename);

      setState("success");

      // Automatically trigger download
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      console.error("Conversion error:", err);
      setError(err instanceof Error ? err.message : "Conversion failed");
      setState("error");
    }
  };

  const handleDownload = () => {
    if (!downloadUrl || !downloadFilename) return;

    // Create temporary link and trigger download
    const a = document.createElement("a");
    a.href = downloadUrl;
    a.download = downloadFilename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleConvertAnother = () => {
    // Cleanup download URL
    if (downloadUrl) {
      URL.revokeObjectURL(downloadUrl);
    }

    setState("idle");
    setError(null);
    setDownloadUrl(null);
    setDownloadFilename(null);
    onReset();
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Convert Button */}
      {state === "idle" && (
        <button
          onClick={handleConvert}
          disabled={!canConvert}
          className={`
            rounded-lg border-2 px-6 py-3 font-medium transition-colors
            ${
              canConvert
                ? "border-gray-900 bg-gray-900 text-white hover:bg-gray-700 hover:border-gray-700"
                : "border-gray-300 bg-gray-100 text-gray-400 cursor-not-allowed"
            }
          `}
        >
          Convert File
        </button>
      )}

      {/* Converting State */}
      {state === "converting" && (
        <div className="rounded-lg border border-gray-300 bg-gray-50 p-8">
          <div className="flex flex-col items-center gap-4">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-gray-300 border-t-gray-900"></div>
            <div className="text-lg font-medium text-gray-900">
              Converting...
            </div>
            <div className="text-sm text-gray-600">
              This may take a moment depending on file size
            </div>
          </div>
        </div>
      )}

      {/* Success State */}
      {state === "success" && (
        <div className="rounded-lg border border-gray-900 bg-white p-6">
          <div className="flex flex-col items-center gap-4">
            <div className="text-6xl">✅</div>
            <div className="text-lg font-medium text-gray-900">
              Conversion Complete!
            </div>
            <div className="text-sm text-gray-600">
              Your file is ready to download
            </div>

            <div className="mt-4 flex gap-3">
              <button
                onClick={handleDownload}
                className="rounded-lg border-2 border-gray-900 bg-gray-900 px-6 py-2 font-medium text-white hover:bg-gray-700 hover:border-gray-700 transition-colors"
              >
                Download File
              </button>
              <button
                onClick={handleConvertAnother}
                className="rounded-lg border-2 border-gray-300 bg-white px-6 py-2 font-medium text-gray-900 hover:bg-gray-100 transition-colors"
              >
                Convert Another
              </button>
            </div>

            {downloadFilename && (
              <div className="mt-4 text-xs text-gray-500">
                {downloadFilename}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Error State */}
      {state === "error" && (
        <div className="rounded-lg border border-red-600 bg-red-50 p-6">
          <div className="flex flex-col items-center gap-4">
            <div className="text-6xl">❌</div>
            <div className="text-lg font-medium text-red-900">
              Conversion Failed
            </div>
            {error && (
              <div className="max-w-md rounded bg-white p-3 text-sm text-red-800 border border-red-200">
                {error}
              </div>
            )}

            <button
              onClick={() => setState("idle")}
              className="mt-4 rounded-lg border-2 border-gray-900 bg-white px-6 py-2 font-medium text-gray-900 hover:bg-gray-100 transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      )}

      {/* Helper Text */}
      {state === "idle" && !canConvert && (
        <div className="rounded-lg border border-gray-300 bg-gray-50 p-4 text-center text-sm text-gray-500">
          {!selectedFile
            ? "Select a file to begin"
            : "Choose a conversion preset or enter a custom command"}
        </div>
      )}
    </div>
  );
}
