import { SUPPORTED_INPUT_FORMATS } from "../constants/formats";

export const isValidImageFile = (file: File): boolean => {
  return SUPPORTED_INPUT_FORMATS.includes(
    file.type as (typeof SUPPORTED_INPUT_FORMATS)[number]
  );
};

export const filterValidImageFiles = (files: FileList): File[] => {
  return Array.from(files).filter(isValidImageFile);
};

export const downloadFile = (url: string, filename: string): void => {
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
};
