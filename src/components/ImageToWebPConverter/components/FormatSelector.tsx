import type { OutputFormat } from "../types";
import { OUTPUT_FORMAT_OPTIONS } from "../constants/formats";

interface FormatSelectorProps {
  outputFormat: OutputFormat;
  onFormatChange: (format: OutputFormat) => void;
  disabled: boolean;
  hasImages: boolean;
}

export const FormatSelector = ({
  outputFormat,
  onFormatChange,
  disabled,
  hasImages,
}: FormatSelectorProps) => {
  return (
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
        onChange={(e) => onFormatChange(e.target.value as OutputFormat)}
        className="block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
        disabled={disabled}
        aria-label="Select output format"
      >
        {OUTPUT_FORMAT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {hasImages && (
        <p className="mt-1 text-xs text-gray-500">
          Clear all images to change output format
        </p>
      )}
    </div>
  );
};
