"use client";

import { useEffect, useState } from "react";
import { api } from "~/trpc/react";

interface ConversionConfigProps {
  selectedFile: File | null;
  onConfigChange: (config: {
    presetId?: string;
    customCommand?: string[];
  }) => void;
}

export function ConversionConfig({
  selectedFile,
  onConfigChange,
}: ConversionConfigProps) {
  const [selectedPresetId, setSelectedPresetId] = useState<string>("");
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [customCommandText, setCustomCommandText] = useState("");

  // Fetch presets grouped by category
  const { data: presetsGrouped } = api.conversion.getPresetsGrouped.useQuery();

  // Fetch command preview for selected preset
  const { data: commandPreview } = api.conversion.getPresetCommand.useQuery(
    {
      presetId: selectedPresetId,
      inputFileName: selectedFile?.name ?? "input",
    },
    {
      enabled: !!selectedPresetId && !!selectedFile,
    },
  );

  // Update parent when preset changes
  useEffect(() => {
    if (isCustomMode) {
      // Parse custom command
      const args = customCommandText.trim().split(/\s+/);
      onConfigChange({ customCommand: args });
    } else if (selectedPresetId) {
      onConfigChange({ presetId: selectedPresetId });
    } else {
      onConfigChange({});
    }
  }, [selectedPresetId, isCustomMode, customCommandText, onConfigChange]);

  const handlePresetChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const presetId = e.target.value;
    setSelectedPresetId(presetId);
    setIsCustomMode(false);
  };

  const handleEditCommand = () => {
    if (commandPreview?.command) {
      setCustomCommandText(commandPreview.command);
    }
    setIsCustomMode(true);
  };

  const handleUsePreset = () => {
    setIsCustomMode(false);
    setCustomCommandText("");
  };

  // Get selected preset details
  const selectedPreset = presetsGrouped
    ? [
        ...presetsGrouped.video,
        ...presetsGrouped.audio,
        ...presetsGrouped.image,
      ].find((p) => p.id === selectedPresetId)
    : null;

  return (
    <div className="flex flex-col gap-4">
      {/* Preset Selector */}
      <div>
        <label className="block text-sm font-medium text-gray-900 mb-2">
          Conversion Preset
        </label>
        <select
          value={selectedPresetId}
          onChange={handlePresetChange}
          disabled={!selectedFile}
          className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-gray-900 focus:border-gray-900 focus:outline-none disabled:bg-gray-100 disabled:text-gray-400"
        >
          <option value="">Select a preset...</option>

          {presetsGrouped && (
            <>
              <optgroup label="Video Conversions">
                {presetsGrouped.video.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.name}
                  </option>
                ))}
              </optgroup>

              <optgroup label="Audio Conversions">
                {presetsGrouped.audio.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.name}
                  </option>
                ))}
              </optgroup>

              <optgroup label="Image Conversions">
                {presetsGrouped.image.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.name}
                  </option>
                ))}
              </optgroup>
            </>
          )}
        </select>
      </div>

      {/* Preset Description */}
      {selectedPreset && !isCustomMode && (
        <div className="rounded-lg border border-gray-300 bg-gray-50 p-4">
          <div className="text-sm font-medium text-gray-900">
            {selectedPreset.name}
          </div>
          <div className="mt-1 text-sm text-gray-600">
            {selectedPreset.description}
          </div>
          <div className="mt-2 flex gap-2 text-xs text-gray-500">
            <span className="rounded bg-white px-2 py-1 font-medium border border-gray-200">
              {selectedPreset.category}
            </span>
            <span className="rounded bg-white px-2 py-1 font-medium border border-gray-200">
              → .{selectedPreset.outputFormat}
            </span>
          </div>
        </div>
      )}

      {/* Command Preview */}
      {commandPreview && !isCustomMode && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-medium text-gray-900">
              FFmpeg Command
            </label>
            <button
              onClick={handleEditCommand}
              className="text-xs text-gray-600 underline hover:text-gray-900"
            >
              Edit Command
            </button>
          </div>
          <div className="rounded-lg border border-gray-300 bg-gray-900 p-4">
            <code className="text-xs text-gray-100 break-all">
              ffmpeg {commandPreview.command}
            </code>
          </div>
        </div>
      )}

      {/* Custom Command Editor */}
      {isCustomMode && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-medium text-gray-900">
              Custom FFmpeg Command
            </label>
            <button
              onClick={handleUsePreset}
              className="text-xs text-gray-600 underline hover:text-gray-900"
            >
              Use Preset
            </button>
          </div>
          <textarea
            value={customCommandText}
            onChange={(e) => setCustomCommandText(e.target.value)}
            placeholder="-i input.mp4 -c:v copy -c:a copy output.mp4"
            className="w-full rounded-lg border border-gray-300 bg-white p-4 font-mono text-sm text-gray-900 focus:border-gray-900 focus:outline-none"
            rows={4}
          />
          <div className="mt-2 text-xs text-gray-500">
            Note: Input file and output file paths will be handled automatically.
            Use &quot;OUTPUT&quot; as placeholder for output file.
          </div>
        </div>
      )}

      {!selectedFile && (
        <div className="rounded-lg border border-gray-300 bg-gray-50 p-4 text-center text-sm text-gray-500">
          Select a file to configure conversion options
        </div>
      )}
    </div>
  );
}
