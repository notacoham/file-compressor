import type { ConvertedImage, OutputFormat } from "../types";
import { OUTPUT_FORMAT_LABELS } from "../constants/formats";

interface ActionButtonsProps {
  images: ConvertedImage[];
  isProcessing: boolean;
  hasConverted: boolean;
  outputFormat: OutputFormat;
  onClearAll: () => void;
  onConvertAll: () => void;
  onDownloadAll: () => void;
}

export const ActionButtons = ({
  images,
  isProcessing,
  hasConverted,
  outputFormat,
  onClearAll,
  onConvertAll,
  onDownloadAll,
}: ActionButtonsProps) => {
  const pendingCount = images.filter((img) => img.status === "pending").length;
  const completedCount = images.filter(
    (img) => img.status === "completed"
  ).length;

  return (
    <div className="flex gap-3 justify-end">
      <button
        onClick={onClearAll}
        className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition-colors font-medium"
        disabled={isProcessing}
        aria-label="Clear all images"
      >
        Clear All
      </button>
      {!hasConverted && pendingCount > 0 && (
        <button
          onClick={onConvertAll}
          className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={isProcessing}
          aria-label={`Convert ${pendingCount} images to ${OUTPUT_FORMAT_LABELS[outputFormat]}`}
        >
          Convert to {OUTPUT_FORMAT_LABELS[outputFormat]} ({pendingCount})
        </button>
      )}
      {hasConverted && (
        <button
          onClick={onDownloadAll}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={isProcessing || completedCount === 0}
          aria-label="Download all converted images"
        >
          Download All
        </button>
      )}
    </div>
  );
};
