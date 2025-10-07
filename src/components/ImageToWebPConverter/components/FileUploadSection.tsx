import type { ChangeEvent } from "react";

interface FileUploadSectionProps {
  fileInputRef: React.RefObject<HTMLInputElement>;
  folderInputRef: React.RefObject<HTMLInputElement>;
  onFileSelect: (e: ChangeEvent<HTMLInputElement>) => void;
  disabled: boolean;
  quality: number;
  maxWidth?: number;
  maxHeight?: number;
}

export const FileUploadSection = ({
  fileInputRef,
  folderInputRef,
  onFileSelect,
  disabled,
  quality,
  maxWidth,
  maxHeight,
}: FileUploadSectionProps) => {
  return (
    <>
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
            onChange={onFileSelect}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 file:cursor-pointer"
            disabled={disabled}
            aria-label="Select image files"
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
            onChange={onFileSelect}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-green-50 file:text-green-700 hover:file:bg-green-100 file:cursor-pointer"
            disabled={disabled}
            aria-label="Select folder containing images"
          />
        </div>
      </div>

      {/* Settings Info */}
      <div className="flex items-center justify-between text-sm text-gray-600 pt-2 border-t">
        <span>Quality: {Math.round(quality * 100)}%</span>
        {maxWidth && <span>Max Width: {maxWidth}px</span>}
        {maxHeight && <span>Max Height: {maxHeight}px</span>}
      </div>
    </>
  );
};
