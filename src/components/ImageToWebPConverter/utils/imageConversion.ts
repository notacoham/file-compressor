import type { ConvertedImage, ConversionOptions } from "../types";

const calculateDimensions = (
  originalWidth: number,
  originalHeight: number,
  maxWidth?: number,
  maxHeight?: number
): { width: number; height: number } => {
  let width = originalWidth;
  let height = originalHeight;

  if (maxWidth && width > maxWidth) {
    height = (height * maxWidth) / width;
    width = maxWidth;
  }
  if (maxHeight && height > maxHeight) {
    width = (width * maxHeight) / height;
    height = maxHeight;
  }

  return { width, height };
};

export const convertImage = async (
  imageData: ConvertedImage,
  options: ConversionOptions
): Promise<Partial<ConvertedImage>> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = imageData.previewUrl;

    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const { width, height } = calculateDimensions(
          img.width,
          img.height,
          options.maxWidth,
          options.maxHeight
        );

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve({
            status: "error",
            error: "Could not get canvas context",
          });
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (blob) {
              const convertedUrl = URL.createObjectURL(blob);
              resolve({
                convertedSize: blob.size,
                convertedUrl,
                status: "completed",
              });
            } else {
              resolve({
                status: "error",
                error: "Failed to convert image",
              });
            }
          },
          options.format,
          options.quality
        );
      } catch (error) {
        resolve({
          status: "error",
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    };

    img.onerror = () => {
      resolve({
        status: "error",
        error: "Failed to load image",
      });
    };
  });
};
