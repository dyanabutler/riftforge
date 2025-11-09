"use client";

import { useState } from "react";
import { ConversionConfig } from "~/app/_components/conversion-config";
import { ConversionExecutor } from "~/app/_components/conversion-executor";
import { FileUpload } from "~/app/_components/file-upload";

export default function Home() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [conversionConfig, setConversionConfig] = useState<{
    presetId?: string;
    customCommand?: string[];
  }>({});

  const handleReset = () => {
    setSelectedFile(null);
    setConversionConfig({});
  };

  return (
    <main className="min-h-screen bg-white">
      {/* Header */}
      <div className="border-b border-gray-300 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-8">
          <h1 className="text-4xl font-bold text-gray-900">RiftForge</h1>
          <p className="mt-2 text-gray-600">
            File conversion powered by FFmpeg
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="grid gap-8 md:grid-cols-3">
          {/* Step 1: Upload */}
          <div>
            <div className="mb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-gray-900 bg-gray-900 text-sm font-bold text-white">
                  1
                </div>
                <h2 className="text-xl font-bold text-gray-900">
                  Select File
                </h2>
              </div>
            </div>
            <FileUpload
              onFileSelect={setSelectedFile}
              selectedFile={selectedFile}
            />
          </div>

          {/* Step 2: Configure */}
          <div>
            <div className="mb-4">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-sm font-bold ${
                    selectedFile
                      ? "border-gray-900 bg-gray-900 text-white"
                      : "border-gray-300 bg-gray-100 text-gray-400"
                  }`}
                >
                  2
                </div>
                <h2 className="text-xl font-bold text-gray-900">
                  Configure
                </h2>
              </div>
            </div>
            <ConversionConfig
              selectedFile={selectedFile}
              onConfigChange={setConversionConfig}
            />
          </div>

          {/* Step 3: Convert */}
          <div>
            <div className="mb-4">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-sm font-bold ${
                    selectedFile &&
                    (conversionConfig.presetId ||
                      conversionConfig.customCommand)
                      ? "border-gray-900 bg-gray-900 text-white"
                      : "border-gray-300 bg-gray-100 text-gray-400"
                  }`}
                >
                  3
                </div>
                <h2 className="text-xl font-bold text-gray-900">
                  Convert
                </h2>
              </div>
            </div>
            <ConversionExecutor
              selectedFile={selectedFile}
              config={conversionConfig}
              onReset={handleReset}
            />
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-gray-300 bg-gray-50 mt-16">
        <div className="mx-auto max-w-6xl px-4 py-8">
          <div className="grid gap-8 md:grid-cols-3">
            <div>
              <h3 className="font-bold text-gray-900 mb-2">Supported Formats</h3>
              <div className="text-sm text-gray-600 space-y-1">
                <div>Video: MP4, MKV, AVI, MOV, WebM</div>
                <div>Audio: MP3, WAV, FLAC, AAC, OGG</div>
                <div>Image: JPG, PNG, WebP, GIF</div>
              </div>
            </div>
            <div>
              <h3 className="font-bold text-gray-900 mb-2">Features</h3>
              <div className="text-sm text-gray-600 space-y-1">
                <div>✓ Preset conversions</div>
                <div>✓ Custom FFmpeg commands</div>
                <div>✓ Local processing</div>
              </div>
            </div>
            <div>
              <h3 className="font-bold text-gray-900 mb-2">About</h3>
              <div className="text-sm text-gray-600">
                RiftForge uses FFmpeg to convert media files locally on your
                machine. No files are uploaded to external servers.
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
