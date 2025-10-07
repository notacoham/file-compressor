import { useState, useCallback } from "react";
import type { ConvertedImage, ConversionOptions } from "../types";
import { convertImage } from "../utils/imageConversion";

export const useImageConverter = () => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [hasConverted, setHasConverted] = useState(false);

  const convertImages = useCallback(
    async (
      images: ConvertedImage[],
      setImages: React.Dispatch<React.SetStateAction<ConvertedImage[]>>,
      options: ConversionOptions
    ) => {
      setIsProcessing(true);
      setHasConverted(true);

      const pendingImages = images.filter((img) => img.status === "pending");

      // Set all to processing
      setImages((prev) =>
        prev.map((img) =>
          img.status === "pending"
            ? { ...img, status: "processing" as const }
            : img
        )
      );

      // Convert each image sequentially
      for (const img of pendingImages) {
        const result = await convertImage(img, options);

        setImages((prev) =>
          prev.map((item) =>
            item.originalName === img.originalName &&
            item.status === "processing"
              ? { ...item, ...result }
              : item
          )
        );
      }

      setIsProcessing(false);
    },
    []
  );

  const resetConversionState = useCallback(() => {
    setHasConverted(false);
  }, []);

  return {
    isProcessing,
    hasConverted,
    convertImages,
    resetConversionState,
  };
};
