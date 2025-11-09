import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "~/server/api/trpc";
import {
  allPresets,
  getPresetsGrouped,
  getPresetById,
} from "~/server/lib/ffmpeg-presets";
import { validateCommand } from "~/server/lib/ffmpeg-service";

export const conversionRouter = createTRPCRouter({
  /**
   * Get all available conversion presets
   */
  getPresets: publicProcedure.query(() => {
    return allPresets;
  }),

  /**
   * Get presets grouped by category
   */
  getPresetsGrouped: publicProcedure.query(() => {
    return getPresetsGrouped();
  }),

  /**
   * Get a specific preset by ID
   */
  getPreset: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(({ input }) => {
      const preset = getPresetById(input.id);
      if (!preset) {
        throw new Error(`Preset not found: ${input.id}`);
      }
      return preset;
    }),

  /**
   * Validate a custom ffmpeg command
   */
  validateCommand: publicProcedure
    .input(
      z.object({
        command: z.array(z.string()),
      }),
    )
    .mutation(({ input }) => {
      return validateCommand(input.command);
    }),

  /**
   * Generate preview of ffmpeg command for a preset
   */
  getPresetCommand: publicProcedure
    .input(
      z.object({
        presetId: z.string(),
        inputFileName: z.string(),
      }),
    )
    .query(({ input }) => {
      const preset = getPresetById(input.presetId);
      if (!preset) {
        throw new Error(`Preset not found: ${input.presetId}`);
      }

      // Generate command with placeholder paths
      const command = preset.buildCommand(
        input.inputFileName,
        `output.${preset.outputFormat}`,
      );

      return {
        command: command.join(" "),
        commandArray: command,
        outputFormat: preset.outputFormat,
      };
    }),
});
