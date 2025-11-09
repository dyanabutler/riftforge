"use client";

import { useCallback, useState } from "react";

interface FileUploadProps {
  onFileSelect: (file: File) => void;
  selectedFile: File | null;
}

export function FileUpload({ onFileSelect, selectedFile }: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);

      const files = e.dataTransfer.files;
      if (files.length > 0) {
        const file = files[0];
        if (file) {
          onFileSelect(file);
        }
      }
    },
    [onFileSelect],
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (files && files.length > 0) {
        const file = files[0];
        if (file) {
          onFileSelect(file);
        }
      }
    },
    [onFileSelect],
  );

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
  };

  return (
    <div className="flex flex-col gap-4">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`
          border-2 border-dashed rounded-lg p-8 text-center transition-colors
          ${
            isDragging
              ? "border-gray-900 bg-gray-100"
              : "border-gray-300 bg-white hover:border-gray-400"
          }
        `}
      >
        <div className="flex flex-col items-center gap-4">
          {selectedFile ? (
            <div className="flex flex-col items-center gap-2">
              <div className="text-4xl">📄</div>
              <div className="font-medium text-gray-900">
                {selectedFile.name}
              </div>
              <div className="text-sm text-gray-500">
                {formatFileSize(selectedFile.size)}
              </div>
              <button
                onClick={() => onFileSelect(null!)}
                className="mt-2 text-sm text-gray-600 underline hover:text-gray-900"
              >
                Choose different file
              </button>
            </div>
          ) : (
            <>
              <div className="text-6xl">📁</div>
              <div className="text-lg font-medium text-gray-900">
                Drop your file here
              </div>
              <div className="text-sm text-gray-500">
                or click to browse
              </div>
              <input
                type="file"
                onChange={handleFileInput}
                className="hidden"
                id="file-input"
              />
              <label
                htmlFor="file-input"
                className="cursor-pointer rounded-lg border-2 border-gray-900 bg-white px-4 py-2 font-medium text-gray-900 transition-colors hover:bg-gray-900 hover:text-white"
              >
                Select File
              </label>
            </>
          )}
        </div>
      </div>

      {selectedFile && (
        <div className="rounded-lg border border-gray-300 bg-gray-50 p-4">
          <div className="text-sm font-medium text-gray-700">
            File Information
          </div>
          <div className="mt-2 space-y-1 text-sm text-gray-600">
            <div>
              <span className="font-medium">Type:</span> {selectedFile.type || "unknown"}
            </div>
            <div>
              <span className="font-medium">Size:</span>{" "}
              {formatFileSize(selectedFile.size)}
            </div>
            <div>
              <span className="font-medium">Last Modified:</span>{" "}
              {new Date(selectedFile.lastModified).toLocaleDateString()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
