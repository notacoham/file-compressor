import { useState, useRef } from "react";
import type { ChangeEvent } from "react";
import JSZip from "jszip";

interface ImageFile {
  file: File;
  originalName: string;
  originalSize: number;
  previewUrl: string;
}

interface ConvertedImage extends ImageFile {
  convertedSize: number;
  convertedUrl: string;
  status: "pending" | "processing" | "completed" | "error";
  error?: string;
}

type OutputFormat = "image/webp" | "image/png" | "image/jpeg";

interface ImageToWebPConverterProps {
  quality?: number;
  maxWidth?: number;
  maxHeight?: number;
  defaultOutputFormat?: OutputFormat;
}

export const ImageToWebPConverter = ({
  quality = 0.8,
  maxWidth,
  maxHeight,
  defaultOutputFormat = "image/webp",
}: ImageToWebPConverterProps) => {
  const [images, setImages] = useState<ConvertedImage[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [hasConverted, setHasConverted] = useState(false);
  const [outputFormat, setOutputFormat] =
    useState<OutputFormat>(defaultOutputFormat);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const convertImageToWebP = async (
    imageData: ConvertedImage
  ): Promise<Partial<ConvertedImage>> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = imageData.previewUrl;

      img.onload = () => {
        const canvas = document.createElement("canvas");
        let { width, height } = img;

        // Resize if max dimensions are specified
        if (maxWidth && width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }
        if (maxHeight && height > maxHeight) {
          width = (width * maxHeight) / height;
          height = maxHeight;
        }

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
          outputFormat,
          quality
        );
      };

      img.onerror = () => {
        resolve({
          status: "error",
          error: "Failed to load image",
        });
      };
    });
  };

  const loadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const validFiles = Array.from(files).filter((file) =>
      [
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/gif",
        "image/bmp",
        "image/webp",
        "image/svg+xml",
        "image/avif",
        "image/tiff",
      ].includes(file.type)
    );

    if (validFiles.length === 0) {
      alert("No valid image files found!");
      return;
    }

    // Create preview URLs and add to list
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
    setHasConverted(false);

    // Reset file inputs
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (folderInputRef.current) folderInputRef.current.value = "";
  };

  const convertAllImages = async () => {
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

    // Convert each image
    for (const img of pendingImages) {
      const result = await convertImageToWebP(img);

      setImages((prev) =>
        prev.map((item) =>
          item.originalName === img.originalName && item.status === "processing"
            ? { ...item, ...result }
            : item
        )
      );
    }

    setIsProcessing(false);
  };

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    loadFiles(e.target.files);
  };

  const getFileExtension = (format: OutputFormat): string => {
    const extensionMap: Record<OutputFormat, string> = {
      "image/webp": ".webp",
      "image/png": ".png",
      "image/jpeg": ".jpg",
    };
    return extensionMap[format];
  };

  const downloadImage = (image: ConvertedImage) => {
    const a = document.createElement("a");
    a.href = image.convertedUrl;
    const extension = getFileExtension(outputFormat);
    a.download = image.originalName.replace(/\.[^.]+$/, extension);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const downloadAllAsZip = async () => {
    const completedImages = images.filter((img) => img.status === "completed");
    if (completedImages.length === 0) return;

    setIsProcessing(true);

    try {
      const zip = new JSZip();

      // Add each converted image to the ZIP
      for (const image of completedImages) {
        // Fetch the blob from the converted URL
        const response = await fetch(image.convertedUrl);
        const blob = await response.blob();

        // Get the file extension and create new filename
        const extension = getFileExtension(outputFormat);
        const newFilename = image.originalName.replace(/\.[^.]+$/, extension);

        // Add file to ZIP
        zip.file(newFilename, blob);
      }

      // Generate the ZIP file
      const zipBlob = await zip.generateAsync({ type: "blob" });

      // Create download link
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `converted-images-${new Date()
        .toISOString()
        .slice(0, 10)}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error creating ZIP file:", error);
      alert(
        "Error creating ZIP file. Please try downloading individual files."
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadAllIndividual = () => {
    const completedImages = images.filter((img) => img.status === "completed");
    if (completedImages.length === 0) return;

    // Download all files simultaneously (browsers may limit this)
    completedImages.forEach((img) => {
      downloadImage(img);
    });
  };

  const clearAll = () => {
    images.forEach((img) => {
      if (img.previewUrl) URL.revokeObjectURL(img.previewUrl);
      if (img.convertedUrl) URL.revokeObjectURL(img.convertedUrl);
    });
    setImages([]);
    setHasConverted(false);
  };

  const getOutputFormatLabel = (format: OutputFormat): string => {
    const labels: Record<OutputFormat, string> = {
      "image/webp": "WebP",
      "image/png": "PNG",
      "image/jpeg": "JPEG",
    };
    return labels[format];
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
  };

  const calculateSavings = (original: number, converted: number) => {
    const savings = ((original - converted) / original) * 100;
    return savings > 0 ? savings.toFixed(1) : 0;
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-gray-900">
          Image Format Converter
        </h1>
        <p className="text-gray-600">
          Convert images between WebP, PNG, and JPEG formats
        </p>
      </div>

      {/* Upload Controls */}
      <div className="bg-white rounded-lg shadow-md p-6 space-y-4">
        {/* Output Format Selector */}
        <div>
          <label
            htmlFor="output-format"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Convert to Format
          </label>
          <select
            id="output-format"
            value={outputFormat}
            onChange={(e) => setOutputFormat(e.target.value as OutputFormat)}
            className="block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
            disabled={isProcessing || images.length > 0}
          >
            <option value="image/webp">
              WebP (.webp) - Modern, best compression
            </option>
            <option value="image/png">
              PNG (.png) - Lossless, transparency support
            </option>
            <option value="image/jpeg">
              JPEG (.jpg) - Compatible, good for photos
            </option>
          </select>
          {images.length > 0 && (
            <p className="mt-1 text-xs text-gray-500">
              Clear all images to change output format
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Single/Multiple Files */}
          <div>
            <label
              htmlFor="file-input"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Select Image(s)
            </label>
            <input
              ref={fileInputRef}
              id="file-input"
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileSelect}
              className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 file:cursor-pointer"
              disabled={isProcessing}
            />
          </div>

          {/* Folder */}
          <div>
            <label
              htmlFor="folder-input"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Select Folder
            </label>
            <input
              ref={folderInputRef}
              id="folder-input"
              type="file"
              accept="image/*"
              /* @ts-expect-error - webkitdirectory is not in the types but works */
              webkitdirectory=""
              directory=""
              onChange={handleFileSelect}
              className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-green-50 file:text-green-700 hover:file:bg-green-100 file:cursor-pointer"
              disabled={isProcessing}
            />
          </div>
        </div>

        {/* Settings Info */}
        <div className="flex items-center justify-between text-sm text-gray-600 pt-2 border-t">
          <span>Quality: {Math.round(quality * 100)}%</span>
          {maxWidth && <span>Max Width: {maxWidth}px</span>}
          {maxHeight && <span>Max Height: {maxHeight}px</span>}
        </div>
      </div>

      {/* Action Buttons */}
      {images.length > 0 && (
        <div className="flex gap-3 justify-end">
          <button
            onClick={clearAll}
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition-colors font-medium"
            disabled={isProcessing}
          >
            Clear All
          </button>
          {!hasConverted && images.some((img) => img.status === "pending") && (
            <button
              onClick={convertAllImages}
              className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={isProcessing}
            >
              Convert to {getOutputFormatLabel(outputFormat)} (
              {images.filter((img) => img.status === "pending").length})
            </button>
          )}
          {hasConverted && (
            <div className="flex gap-2">
              <button
                onClick={downloadAllAsZip}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={
                  isProcessing ||
                  !images.some((img) => img.status === "completed")
                }
              >
                Download ZIP
              </button>
              <button
                onClick={downloadAllIndividual}
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={
                  isProcessing ||
                  !images.some((img) => img.status === "completed")
                }
              >
                Download All
              </button>
            </div>
          )}
        </div>
      )}

      {/* Results List */}
      {images.length > 0 && (
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="p-4 bg-gray-50 border-b">
            <h2 className="text-lg font-semibold text-gray-900">
              {hasConverted ? "Converted Images" : "Images to Convert"} (
              {images.length})
            </h2>
          </div>
          <div className="divide-y max-h-96 overflow-y-auto">
            {images.map((image, index) => (
              <div
                key={`${image.originalName}-${index}`}
                className="p-4 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {image.originalName}
                      </p>
                      {image.status === "completed" && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                          {getFileExtension(outputFormat)}
                        </span>
                      )}
                      {image.status === "pending" && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">
                          Ready
                        </span>
                      )}
                    </div>
                    {image.status === "pending" && (
                      <div className="mt-1 text-xs text-gray-600">
                        <span>{formatBytes(image.originalSize)}</span>
                      </div>
                    )}
                    {image.status === "completed" && (
                      <div className="mt-1 flex items-center gap-4 text-xs text-gray-600">
                        <span>
                          {formatBytes(image.originalSize)} →{" "}
                          {formatBytes(image.convertedSize)}
                        </span>
                        <span className="text-green-600 font-medium">
                          {calculateSavings(
                            image.originalSize,
                            image.convertedSize
                          )}
                          % smaller
                        </span>
                      </div>
                    )}
                    {image.status === "processing" && (
                      <p className="mt-1 text-xs text-blue-600">
                        Converting to {getOutputFormatLabel(outputFormat)}...
                      </p>
                    )}
                    {image.status === "error" && (
                      <p className="mt-1 text-xs text-red-600">
                        Error: {image.error}
                      </p>
                    )}
                  </div>
                  <div className="ml-4 flex items-center gap-2">
                    {image.status === "pending" && (
                      <span className="text-xs text-gray-500">
                        Awaiting conversion
                      </span>
                    )}
                    {image.status === "completed" && (
                      <>
                        {image.convertedUrl && (
                          <a
                            href={image.convertedUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
                          >
                            Preview
                          </a>
                        )}
                        <button
                          onClick={() => downloadImage(image)}
                          className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                        >
                          Download
                        </button>
                      </>
                    )}
                    {image.status === "processing" && (
                      <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {images.length === 0 && !isProcessing && (
        <div className="bg-gray-50 rounded-lg border-2 border-dashed border-gray-300 p-12 text-center">
          <svg
            className="mx-auto h-12 w-12 text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
          <h3 className="mt-4 text-lg font-medium text-gray-900">
            No images selected
          </h3>
          <p className="mt-2 text-sm text-gray-500">
            Select single/multiple images or a folder to get started
          </p>
          <p className="mt-1 text-xs text-gray-400">
            Supports: JPEG, PNG, GIF, BMP, WebP, SVG, AVIF, TIFF
          </p>
        </div>
      )}
    </div>
  );
};
