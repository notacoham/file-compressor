import { useState, useRef, useCallback, useEffect } from "react";
import type { ChangeEvent } from "react";
import type { OutputFormat, ImageToWebPConverterProps } from "./types";
import { useFileLoader } from "./hooks/useFileLoader";
import { useImageConverter } from "./hooks/useImageConverter";
import { FormatSelector } from "./components/FormatSelector";
import { FileUploadSection } from "./components/FileUploadSection";
import { ActionButtons } from "./components/ActionButtons";
import { ImageList } from "./components/ImageList";
import { EmptyState } from "./components/EmptyState";
import { downloadFile } from "./utils/fileUtils";
import { replaceFileExtension } from "./utils/formatters";
import { OUTPUT_FORMAT_EXTENSIONS } from "./constants/formats";
import type { ConvertedImage } from "./types";

export const ImageToWebPConverter = ({
  quality = 0.8,
  maxWidth,
  maxHeight,
  defaultOutputFormat = "image/webp",
}: ImageToWebPConverterProps) => {
  const [outputFormat, setOutputFormat] =
    useState<OutputFormat>(defaultOutputFormat);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const { images, setImages, loadFiles, clearImages } = useFileLoader();
  const { isProcessing, hasConverted, convertImages, resetConversionState } =
    useImageConverter();

  // Cleanup URLs on unmount
  useEffect(() => {
    return () => {
      images.forEach((img) => {
        if (img.previewUrl) URL.revokeObjectURL(img.previewUrl);
        if (img.convertedUrl) URL.revokeObjectURL(img.convertedUrl);
      });
    };
  }, [images]);

  const handleFileSelect = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      loadFiles(e.target.files);
      resetConversionState();

      // Reset file inputs
      if (fileInputRef.current) fileInputRef.current.value = "";
      if (folderInputRef.current) folderInputRef.current.value = "";
    },
    [loadFiles, resetConversionState]
  );

  const handleConvertAll = useCallback(() => {
    convertImages(images, setImages, {
      format: outputFormat,
      quality,
      maxWidth,
      maxHeight,
    });
  }, [
    images,
    setImages,
    convertImages,
    outputFormat,
    quality,
    maxWidth,
    maxHeight,
  ]);

  const handleDownloadImage = useCallback(
    (image: ConvertedImage) => {
      const extension = OUTPUT_FORMAT_EXTENSIONS[outputFormat];
      const filename = replaceFileExtension(image.originalName, extension);
      downloadFile(image.convertedUrl, filename);
    },
    [outputFormat]
  );

  const handleDownloadAll = useCallback(() => {
    images
      .filter((img) => img.status === "completed")
      .forEach((img, index) => {
        // Stagger downloads slightly to avoid browser blocking
        setTimeout(() => handleDownloadImage(img), index * 100);
      });
  }, [images, handleDownloadImage]);

  const handleClearAll = useCallback(() => {
    clearImages();
    resetConversionState();
  }, [clearImages, resetConversionState]);

  return (
    <div className="w-full max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <header className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-gray-900">
          Image Format Converter
        </h1>
        <p className="text-gray-600">
          Convert images between WebP, PNG, and JPEG formats
        </p>
      </header>

      {/* Upload Controls */}
      <section
        className="bg-white rounded-lg shadow-md p-6 space-y-4"
        aria-label="Upload and conversion settings"
      >
        <FormatSelector
          outputFormat={outputFormat}
          onFormatChange={setOutputFormat}
          disabled={isProcessing || images.length > 0}
          hasImages={images.length > 0}
        />

        <FileUploadSection
          fileInputRef={fileInputRef as React.RefObject<HTMLInputElement>}
          folderInputRef={folderInputRef as React.RefObject<HTMLInputElement>}
          onFileSelect={handleFileSelect}
          disabled={isProcessing}
          quality={quality}
          maxWidth={maxWidth}
          maxHeight={maxHeight}
        />
      </section>

      {/* Action Buttons */}
      {images.length > 0 && (
        <ActionButtons
          images={images}
          isProcessing={isProcessing}
          hasConverted={hasConverted}
          outputFormat={outputFormat}
          onClearAll={handleClearAll}
          onConvertAll={handleConvertAll}
          onDownloadAll={handleDownloadAll}
        />
      )}

      {/* Results List */}
      {images.length > 0 && (
        <ImageList
          images={images}
          outputFormat={outputFormat}
          hasConverted={hasConverted}
          onDownload={handleDownloadImage}
        />
      )}

      {/* Empty State */}
      {images.length === 0 && !isProcessing && <EmptyState />}
    </div>
  );
};
