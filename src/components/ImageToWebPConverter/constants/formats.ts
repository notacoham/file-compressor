import type { OutputFormat } from "../types";

export const SUPPORTED_INPUT_FORMATS = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/gif",
  "image/bmp",
  "image/webp",
  "image/svg+xml",
  "image/avif",
  "image/tiff",
] as const;

export const OUTPUT_FORMAT_EXTENSIONS: Record<OutputFormat, string> = {
  "image/webp": ".webp",
  "image/png": ".png",
  "image/jpeg": ".jpg",
};

export const OUTPUT_FORMAT_LABELS: Record<OutputFormat, string> = {
  "image/webp": "WebP",
  "image/png": "PNG",
  "image/jpeg": "JPEG",
};

export const OUTPUT_FORMAT_OPTIONS = [
  {
    value: "image/webp" as OutputFormat,
    label: "WebP (.webp) - Modern, best compression",
  },
  {
    value: "image/png" as OutputFormat,
    label: "PNG (.png) - Lossless, transparency support",
  },
  {
    value: "image/jpeg" as OutputFormat,
    label: "JPEG (.jpg) - Compatible, good for photos",
  },
];

export const SUPPORTED_FORMATS_DISPLAY =
  "JPEG, PNG, GIF, BMP, WebP, SVG, AVIF, TIFF";
