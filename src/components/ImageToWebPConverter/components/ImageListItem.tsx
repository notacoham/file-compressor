import type { ConvertedImage, OutputFormat } from "../types";
import { formatBytes, calculateSavings } from "../utils/formatters";
import {
  OUTPUT_FORMAT_LABELS,
  OUTPUT_FORMAT_EXTENSIONS,
} from "../constants/formats";

interface ImageListItemProps {
  image: ConvertedImage;
  outputFormat: OutputFormat;
  onDownload: (image: ConvertedImage) => void;
}

export const ImageListItem = ({
  image,
  outputFormat,
  onDownload,
}: ImageListItemProps) => {
  return (
    <div className="p-4 hover:bg-gray-50 transition-colors">
      <div className="flex items-center justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-sm font-medium text-gray-900 truncate">
              {image.originalName}
            </p>
            {image.status === "completed" && (
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                {OUTPUT_FORMAT_EXTENSIONS[outputFormat]}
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
                {calculateSavings(image.originalSize, image.convertedSize)}%
                smaller
              </span>
            </div>
          )}
          {image.status === "processing" && (
            <p className="mt-1 text-xs text-blue-600">
              Converting to {OUTPUT_FORMAT_LABELS[outputFormat]}...
            </p>
          )}
          {image.status === "error" && (
            <p className="mt-1 text-xs text-red-600">Error: {image.error}</p>
          )}
        </div>
        <div className="ml-4 flex items-center gap-2">
          {image.status === "pending" && (
            <span className="text-xs text-gray-500">Awaiting conversion</span>
          )}
          {image.status === "completed" && (
            <>
              {image.convertedUrl && (
                <a
                  href={image.convertedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
                  aria-label={`Preview ${image.originalName}`}
                >
                  Preview
                </a>
              )}
              <button
                onClick={() => onDownload(image)}
                className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                aria-label={`Download ${image.originalName}`}
              >
                Download
              </button>
            </>
          )}
          {image.status === "processing" && (
            <div
              className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"
              role="status"
              aria-label="Converting"
            ></div>
          )}
        </div>
      </div>
    </div>
  );
};
