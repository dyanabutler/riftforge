/**
 * FFmpeg conversion presets for RiftForge
 * Organized by media type: video, audio, image
 */

export interface FFmpegPreset {
  id: string;
  name: string;
  description: string;
  category: "video" | "audio" | "image";
  inputFormats: string[];
  outputFormat: string;
  /**
   * FFmpeg command builder function
   * @param inputPath - path to input file
   * @param outputPath - path to output file
   * @returns array of ffmpeg arguments
   */
  buildCommand: (inputPath: string, outputPath: string) => string[];
}

/**
 * Video conversion presets
 */
const videoPresets: FFmpegPreset[] = [
  {
    id: "video-to-mp4",
    name: "Convert to MP4",
    description: "Convert any video to MP4 (H.264 video, AAC audio)",
    category: "video",
    inputFormats: ["mkv", "avi", "mov", "webm", "flv", "wmv"],
    outputFormat: "mp4",
    buildCommand: (input, output) => [
      "-i",
      input,
      "-c:v",
      "libx264",
      "-preset",
      "medium",
      "-crf",
      "23",
      "-c:a",
      "aac",
      "-b:a",
      "128k",
      output,
    ],
  },
  {
    id: "video-to-mp4-lossless",
    name: "Convert to MP4 (Lossless)",
    description: "Convert to MP4 with lossless quality (larger file size)",
    category: "video",
    inputFormats: ["mkv", "avi", "mov", "webm", "flv", "wmv"],
    outputFormat: "mp4",
    buildCommand: (input, output) => [
      "-i",
      input,
      "-c:v",
      "libx264",
      "-preset",
      "veryslow",
      "-qp",
      "0",
      "-c:a",
      "flac",
      output,
    ],
  },
  {
    id: "video-copy-codec",
    name: "Copy Codec (Fast)",
    description: "Change container format without re-encoding (fastest)",
    category: "video",
    inputFormats: ["mkv", "avi", "mov", "webm", "mp4"],
    outputFormat: "mp4",
    buildCommand: (input, output) => [
      "-i",
      input,
      "-c:v",
      "copy",
      "-c:a",
      "copy",
      output,
    ],
  },
  {
    id: "video-compress",
    name: "Compress Video",
    description: "Reduce file size with moderate quality loss",
    category: "video",
    inputFormats: ["mp4", "mkv", "avi", "mov", "webm"],
    outputFormat: "mp4",
    buildCommand: (input, output) => [
      "-i",
      input,
      "-c:v",
      "libx264",
      "-preset",
      "slow",
      "-crf",
      "28",
      "-c:a",
      "aac",
      "-b:a",
      "96k",
      output,
    ],
  },
  {
    id: "video-720p",
    name: "Convert to 720p",
    description: "Scale video to 1280x720 resolution",
    category: "video",
    inputFormats: ["mp4", "mkv", "avi", "mov", "webm"],
    outputFormat: "mp4",
    buildCommand: (input, output) => [
      "-i",
      input,
      "-vf",
      "scale=1280:720",
      "-c:v",
      "libx264",
      "-preset",
      "medium",
      "-crf",
      "23",
      "-c:a",
      "aac",
      "-b:a",
      "128k",
      output,
    ],
  },
  {
    id: "video-1080p",
    name: "Convert to 1080p",
    description: "Scale video to 1920x1080 resolution",
    category: "video",
    inputFormats: ["mp4", "mkv", "avi", "mov", "webm"],
    outputFormat: "mp4",
    buildCommand: (input, output) => [
      "-i",
      input,
      "-vf",
      "scale=1920:1080",
      "-c:v",
      "libx264",
      "-preset",
      "medium",
      "-crf",
      "23",
      "-c:a",
      "aac",
      "-b:a",
      "128k",
      output,
    ],
  },
];

/**
 * Audio conversion presets
 */
const audioPresets: FFmpegPreset[] = [
  {
    id: "extract-audio-mp3",
    name: "Extract Audio as MP3",
    description: "Extract audio track from video as MP3",
    category: "audio",
    inputFormats: ["mp4", "mkv", "avi", "mov", "webm"],
    outputFormat: "mp3",
    buildCommand: (input, output) => [
      "-i",
      input,
      "-vn",
      "-c:a",
      "libmp3lame",
      "-b:a",
      "192k",
      output,
    ],
  },
  {
    id: "audio-to-mp3",
    name: "Convert to MP3",
    description: "Convert audio file to MP3 format",
    category: "audio",
    inputFormats: ["wav", "flac", "aac", "ogg", "m4a", "wma"],
    outputFormat: "mp3",
    buildCommand: (input, output) => [
      "-i",
      input,
      "-c:a",
      "libmp3lame",
      "-b:a",
      "192k",
      output,
    ],
  },
  {
    id: "audio-to-wav",
    name: "Convert to WAV",
    description: "Convert audio to uncompressed WAV",
    category: "audio",
    inputFormats: ["mp3", "flac", "aac", "ogg", "m4a"],
    outputFormat: "wav",
    buildCommand: (input, output) => [
      "-i",
      input,
      "-c:a",
      "pcm_s16le",
      output,
    ],
  },
  {
    id: "audio-to-aac",
    name: "Convert to AAC",
    description: "Convert audio to AAC format",
    category: "audio",
    inputFormats: ["mp3", "wav", "flac", "ogg", "m4a"],
    outputFormat: "aac",
    buildCommand: (input, output) => ["-i", input, "-c:a", "aac", "-b:a", "192k", output],
  },
  {
    id: "audio-high-quality",
    name: "High Quality MP3 (320k)",
    description: "Convert to highest quality MP3",
    category: "audio",
    inputFormats: ["wav", "flac", "aac", "ogg", "m4a"],
    outputFormat: "mp3",
    buildCommand: (input, output) => [
      "-i",
      input,
      "-c:a",
      "libmp3lame",
      "-b:a",
      "320k",
      output,
    ],
  },
];

/**
 * Image conversion presets
 */
const imagePresets: FFmpegPreset[] = [
  {
    id: "image-to-jpg",
    name: "Convert to JPG",
    description: "Convert image to JPEG format",
    category: "image",
    inputFormats: ["png", "webp", "bmp", "tiff", "gif"],
    outputFormat: "jpg",
    buildCommand: (input, output) => ["-i", input, "-q:v", "2", output],
  },
  {
    id: "image-to-png",
    name: "Convert to PNG",
    description: "Convert image to PNG format",
    category: "image",
    inputFormats: ["jpg", "jpeg", "webp", "bmp", "tiff", "gif"],
    outputFormat: "png",
    buildCommand: (input, output) => ["-i", input, output],
  },
  {
    id: "image-to-webp",
    name: "Convert to WebP",
    description: "Convert image to modern WebP format",
    category: "image",
    inputFormats: ["jpg", "jpeg", "png", "bmp", "tiff", "gif"],
    outputFormat: "webp",
    buildCommand: (input, output) => ["-i", input, "-q:v", "80", output],
  },
  {
    id: "video-thumbnail",
    name: "Extract Video Thumbnail",
    description: "Extract first frame from video as JPG",
    category: "image",
    inputFormats: ["mp4", "mkv", "avi", "mov", "webm"],
    outputFormat: "jpg",
    buildCommand: (input, output) => [
      "-i",
      input,
      "-ss",
      "00:00:01",
      "-vframes",
      "1",
      "-q:v",
      "2",
      output,
    ],
  },
];

/**
 * All available presets
 */
export const allPresets: FFmpegPreset[] = [
  ...videoPresets,
  ...audioPresets,
  ...imagePresets,
];

/**
 * Get presets by category
 */
export function getPresetsByCategory(category: "video" | "audio" | "image") {
  return allPresets.filter((preset) => preset.category === category);
}

/**
 * Get preset by ID
 */
export function getPresetById(id: string): FFmpegPreset | undefined {
  return allPresets.find((preset) => preset.id === id);
}

/**
 * Group all presets by category
 */
export function getPresetsGrouped() {
  return {
    video: videoPresets,
    audio: audioPresets,
    image: imagePresets,
  };
}
