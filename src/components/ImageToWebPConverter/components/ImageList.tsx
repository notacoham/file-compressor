import type { ConvertedImage, OutputFormat } from "../types";
import { ImageListItem } from "./ImageListItem";

interface ImageListProps {
  images: ConvertedImage[];
  outputFormat: OutputFormat;
  hasConverted: boolean;
  onDownload: (image: ConvertedImage) => void;
}

export const ImageList = ({
  images,
  outputFormat,
  hasConverted,
  onDownload,
}: ImageListProps) => {
  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden">
      <div className="p-4 bg-gray-50 border-b">
        <h2 className="text-lg font-semibold text-gray-900">
          {hasConverted ? "Converted Images" : "Images to Convert"} (
          {images.length})
        </h2>
      </div>
      <div className="divide-y max-h-96 overflow-y-auto">
        {images.map((image, index) => (
          <ImageListItem
            key={`${image.originalName}-${index}`}
            image={image}
            outputFormat={outputFormat}
            onDownload={onDownload}
          />
        ))}
      </div>
    </div>
  );
};
