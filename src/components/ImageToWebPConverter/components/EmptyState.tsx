import { SUPPORTED_FORMATS_DISPLAY } from "../constants/formats";

export const EmptyState = () => {
  return (
    <div className="bg-gray-50 rounded-lg border-2 border-dashed border-gray-300 p-12 text-center">
      <svg
        className="mx-auto h-12 w-12 text-gray-400"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        aria-hidden="true"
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
        Supports: {SUPPORTED_FORMATS_DISPLAY}
      </p>
    </div>
  );
};
