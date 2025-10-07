export type OutputFormat = "image/webp" | "image/png" | "image/jpeg";

export type ImageStatus = "pending" | "processing" | "completed" | "error";

export interface ImageFile {
  file: File;
  originalName: string;
  originalSize: number;
  previewUrl: string;
}

export interface ConvertedImage extends ImageFile {
  convertedSize: number;
  convertedUrl: string;
  status: ImageStatus;
  error?: string;
}

export interface ImageToWebPConverterProps {
  quality?: number;
  maxWidth?: number;
  maxHeight?: number;
  defaultOutputFormat?: OutputFormat;
}

export interface ConversionOptions {
  format: OutputFormat;
  quality: number;
  maxWidth?: number;
  maxHeight?: number;
}
