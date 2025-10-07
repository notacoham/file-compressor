import { useState, useCallback } from "react";
import type { ConvertedImage } from "../types";
import { filterValidImageFiles } from "../utils/fileUtils";

export const useFileLoader = () => {
  const [images, setImages] = useState<ConvertedImage[]>([]);

  const loadFiles = useCallback((files: FileList | null) => {
    if (!files || files.length === 0) return;

    const validFiles = filterValidImageFiles(files);

    if (validFiles.length === 0) {
      alert("No valid image files found!");
      return;
    }

    const newImages: ConvertedImage[] = validFiles.map((file) => ({
      file,
      originalName: file.name,
      originalSize: file.size,
      previewUrl: URL.createObjectURL(file),
      convertedSize: 0,
      convertedUrl: "",
      status: "pending" as const,
    }));

    setImages((prev) => [...prev, ...newImages]);
  }, []);

  const clearImages = useCallback(() => {
    images.forEach((img) => {
      if (img.previewUrl) URL.revokeObjectURL(img.previewUrl);
      if (img.convertedUrl) URL.revokeObjectURL(img.convertedUrl);
    });
    setImages([]);
  }, [images]);

  return {
    images,
    setImages,
    loadFiles,
    clearImages,
  };
};
