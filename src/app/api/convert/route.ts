import busboy from "busboy";
import { promises as fs } from "fs";
import { type IncomingMessage } from "http";
import { NextResponse } from "next/server";
import os from "os";
import path from "path";
import { Readable } from "stream";
import { env } from "~/env";
import {
  cleanupTempFile,
  convertFile,
} from "~/server/lib/ffmpeg-service";

/**
 * Maximum file size in bytes
 */
const MAX_FILE_SIZE = (env.MAX_FILE_SIZE_MB ?? 100) * 1024 * 1024;

/**
 * Parse multipart form data from request
 */
async function parseFormData(request: Request): Promise<{
  file: { path: string; filename: string; mimetype: string };
  presetId?: string;
  customCommand?: string;
}> {
  return new Promise((resolve, reject) => {
    const tempDir = os.tmpdir();
    let filePath: string | undefined;
    let filename: string | undefined;
    let mimetype: string | undefined;
    let presetId: string | undefined;
    let customCommand: string | undefined;

    // Convert Web ReadableStream to Node.js Readable
    const readable = Readable.fromWeb(request.body as any);

    // Create busboy instance
    const bb = busboy({
      headers: {
        "content-type": request.headers.get("content-type") ?? "",
      },
      limits: {
        fileSize: MAX_FILE_SIZE,
        files: 1,
      },
    });

    // Handle file uploads
    bb.on("file", (fieldname, file, info) => {
      filename = info.filename;
      mimetype = info.mimeType;

      // Generate unique temp file path
      const tempFileName = `upload_${Date.now()}_${filename}`;
      filePath = path.join(tempDir, tempFileName);

      // Write file to disk
      const writeStream = require("fs").createWriteStream(filePath);
      file.pipe(writeStream);

      file.on("limit", () => {
        reject(
          new Error(
            `File size exceeds maximum of ${env.MAX_FILE_SIZE_MB}MB`,
          ),
        );
      });
    });

    // Handle form fields
    bb.on("field", (fieldname, value) => {
      if (fieldname === "presetId") {
        presetId = value;
      } else if (fieldname === "customCommand") {
        customCommand = value;
      }
    });

    // Handle completion
    bb.on("close", () => {
      if (!filePath || !filename || !mimetype) {
        reject(new Error("No file uploaded"));
        return;
      }

      resolve({
        file: { path: filePath, filename, mimetype },
        presetId,
        customCommand,
      });
    });

    // Handle errors
    bb.on("error", (error) => {
      reject(error);
    });

    // Pipe request to busboy
    readable.pipe(bb as any);
  });
}

/**
 * POST /api/convert
 * Upload and convert a file using ffmpeg
 */
export async function POST(request: Request) {
  let uploadedFilePath: string | undefined;
  let convertedFilePath: string | undefined;

  try {
    // Parse form data
    const { file, presetId, customCommand } = await parseFormData(request);
    uploadedFilePath = file.path;

    // Validate that either preset or custom command is provided
    if (!presetId && !customCommand) {
      return NextResponse.json(
        { error: "Either presetId or customCommand must be provided" },
        { status: 400 },
      );
    }

    // Parse custom command if provided
    let customCommandArray: string[] | undefined;
    if (customCommand) {
      try {
        customCommandArray = JSON.parse(customCommand);
      } catch {
        return NextResponse.json(
          { error: "Invalid custom command format" },
          { status: 400 },
        );
      }
    }

    // Convert the file
    const result = await convertFile(file.path, {
      presetId,
      customCommand: customCommandArray,
    });

    convertedFilePath = result.outputPath;

    // Generate download filename
    const originalName = path.parse(file.filename).name;
    const downloadFilename = `${originalName}_converted.${result.outputFormat}`;

    // Stream the file instead of loading into memory
    const readStream = require("fs").createReadStream(convertedFilePath);
    const nodeStream = readStream as NodeJS.ReadableStream;

    // Convert Node.js stream to Web ReadableStream
    const webStream = new ReadableStream({
      start(controller) {
        nodeStream.on("data", (chunk: Buffer) => {
          controller.enqueue(new Uint8Array(chunk));
        });
        nodeStream.on("end", () => {
          controller.close();
          // Cleanup temp files after streaming
          if (uploadedFilePath) {
            void cleanupTempFile(uploadedFilePath);
          }
          if (convertedFilePath) {
            void cleanupTempFile(convertedFilePath);
          }
        });
        nodeStream.on("error", (err: Error) => {
          controller.error(err);
          // Cleanup on error
          if (uploadedFilePath) {
            void cleanupTempFile(uploadedFilePath).catch(() => {});
          }
          if (convertedFilePath) {
            void cleanupTempFile(convertedFilePath).catch(() => {});
          }
        });
      },
      cancel() {
        if ("destroy" in nodeStream && typeof nodeStream.destroy === "function") {
          nodeStream.destroy();
        }
      },
    });

    // Return streamed file as download
    return new NextResponse(webStream, {
      status: 200,
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${downloadFilename}"`,
        "Content-Length": result.fileSize.toString(),
      },
    });
  } catch (error) {
    // Cleanup temp files on error
    if (uploadedFilePath) {
      await cleanupTempFile(uploadedFilePath).catch(() => {});
    }
    if (convertedFilePath) {
      await cleanupTempFile(convertedFilePath).catch(() => {});
    }

    console.error("Conversion error:", error);

    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Conversion failed",
      },
      { status: 500 },
    );
  }
}

/**
 * Configure Next.js to not parse the body
 */
export const config = {
  api: {
    bodyParser: false,
  },
};
