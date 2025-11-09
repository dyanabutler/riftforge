/**
 * FFmpeg service for file conversions
 * Handles ffmpeg execution, progress tracking, and temp file management
 */

import ffmpeg from "fluent-ffmpeg";
import { promises as fs } from "fs";
import os from "os";
import path from "path";
import { env } from "~/env";
import { getPresetById, type FFmpegPreset } from "./ffmpeg-presets";

/**
 * Configure ffmpeg binary path
 * Defaults to homebrew installation on macOS
 */
const FFMPEG_PATH = env.FFMPEG_PATH ?? "/opt/homebrew/bin/ffmpeg";
const FFPROBE_PATH = env.FFPROBE_PATH ?? "/opt/homebrew/bin/ffprobe";

ffmpeg.setFfmpegPath(FFMPEG_PATH);
ffmpeg.setFfprobePath(FFPROBE_PATH);

/**
 * Conversion progress callback
 */
export interface ConversionProgress {
  percent: number;
  currentTime?: string;
  targetTime?: string;
}

/**
 * Conversion result
 */
export interface ConversionResult {
  outputPath: string;
  outputFormat: string;
  fileSize: number;
}

/**
 * Conversion options
 */
export interface ConversionOptions {
  presetId?: string;
  customCommand?: string[];
  onProgress?: (progress: ConversionProgress) => void;
}

/**
 * Convert a file using ffmpeg
 *
 * @param inputPath - path to input file
 * @param options - conversion options (preset ID or custom command)
 * @returns conversion result with output file path
 */
export async function convertFile(
  inputPath: string,
  options: ConversionOptions,
): Promise<ConversionResult> {
  const { presetId, customCommand, onProgress } = options;

  // Get preset if ID provided
  let preset: FFmpegPreset | undefined;
  let outputFormat: string;
  let ffmpegArgs: string[];

  if (presetId) {
    preset = getPresetById(presetId);
    if (!preset) {
      throw new Error(`Preset not found: ${presetId}`);
    }
    outputFormat = preset.outputFormat;
  } else if (customCommand) {
    // Parse custom command to extract output format
    // Look for output file in command args (should be last arg)
    const lastArg = customCommand[customCommand.length - 1];
    if (!lastArg) {
      throw new Error("Invalid custom command: no output file specified");
    }
    outputFormat = path.extname(lastArg).slice(1) || "mp4";
  } else {
    throw new Error("Either presetId or customCommand must be provided");
  }

  // Generate output path in temp directory
  const tempDir = os.tmpdir();
  const outputFileName = `riftforge_${Date.now()}.${outputFormat}`;
  const outputPath = path.join(tempDir, outputFileName);

  // Build ffmpeg command
  if (preset) {
    ffmpegArgs = preset.buildCommand(inputPath, outputPath);
  } else if (customCommand) {
    // Replace placeholder output path in custom command
    ffmpegArgs = customCommand.map((arg) =>
      arg === "OUTPUT" ? outputPath : arg,
    );
  } else {
    throw new Error("No conversion command available");
  }

  // Execute ffmpeg conversion
  await new Promise<void>((resolve, reject) => {
    const command = ffmpeg();

    // Add input file
    command.input(inputPath);

    // Add all output options from preset/command
    // Skip the input flag (-i) and input path since we already added it
    let skipNext = false;
    for (let i = 0; i < ffmpegArgs.length; i++) {
      const arg = ffmpegArgs[i];

      if (skipNext) {
        skipNext = false;
        continue;
      }

      if (arg === "-i") {
        skipNext = true;
        continue;
      }

      // If this is the output path, set it as output
      if (i === ffmpegArgs.length - 1 && arg && !arg.startsWith("-")) {
        command.output(arg);
      } else if (arg) {
        // Add as output option
        command.outputOptions(arg);
      }
    }

    // Track progress
    command.on("progress", (progress) => {
      if (onProgress) {
        onProgress({
          percent: progress.percent ?? 0,
          currentTime: progress.timemark,
          targetTime: progress.targetSize?.toString(),
        });
      }
    });

    // Handle completion
    command.on("end", () => {
      resolve();
    });

    // Handle errors
    command.on("error", (err) => {
      reject(
        new Error(`FFmpeg conversion failed: ${err.message}`),
      );
    });

    // Run the command
    command.run();
  });

  // Get output file size
  const stats = await fs.stat(outputPath);

  return {
    outputPath,
    outputFormat,
    fileSize: stats.size,
  };
}

/**
 * Validate ffmpeg command for security
 * Prevents potentially dangerous operations
 *
 * @param command - ffmpeg command arguments
 * @returns true if command is safe
 */
export function validateCommand(command: string[]): {
  valid: boolean;
  error?: string;
} {
  // Check for dangerous patterns
  const dangerousPatterns = [
    /[;&|`$()]/g, // Shell injection characters
    /rm\s+-rf/gi, // Dangerous rm command
    /\.\.\//g, // Directory traversal
    />/g, // Output redirection
    /</g, // Input redirection
  ];

  for (const arg of command) {
    for (const pattern of dangerousPatterns) {
      if (pattern.test(arg ?? "")) {
        return {
          valid: false,
          error: `Potentially dangerous pattern detected: ${pattern.source}`,
        };
      }
    }
  }

  // Ensure -i flag exists (input file required)
  if (!command.includes("-i")) {
    return {
      valid: false,
      error: "Command must include -i flag for input file",
    };
  }

  return { valid: true };
}

/**
 * Clean up temporary file
 *
 * @param filePath - path to file to delete
 */
export async function cleanupTempFile(filePath: string): Promise<void> {
  try {
    await fs.unlink(filePath);
  } catch (error) {
    console.error("Failed to cleanup temp file:", filePath, error);
  }
}

/**
 * Get file metadata using ffprobe
 *
 * @param filePath - path to file
 * @returns file metadata
 */
export async function getFileMetadata(filePath: string): Promise<{
  duration?: number;
  format?: string;
  width?: number;
  height?: number;
  audioCodec?: string;
  videoCodec?: string;
}> {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(filePath, (err, metadata) => {
      if (err) {
        reject(err);
        return;
      }

      const videoStream = metadata.streams.find(
        (s) => s.codec_type === "video",
      );
      const audioStream = metadata.streams.find(
        (s) => s.codec_type === "audio",
      );

      resolve({
        duration: metadata.format.duration,
        format: metadata.format.format_name,
        width: videoStream?.width,
        height: videoStream?.height,
        videoCodec: videoStream?.codec_name,
        audioCodec: audioStream?.codec_name,
      });
    });
  });
}
