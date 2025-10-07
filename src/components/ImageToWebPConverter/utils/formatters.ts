export const formatBytes = (bytes: number): string => {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
};

export const calculateSavings = (
  original: number,
  converted: number
): string => {
  if (original === 0) return "0";
  const savings = ((original - converted) / original) * 100;
  return savings > 0 ? savings.toFixed(1) : "0";
};

export const replaceFileExtension = (
  filename: string,
  newExtension: string
): string => {
  return filename.replace(/\.[^.]+$/, newExtension);
};
