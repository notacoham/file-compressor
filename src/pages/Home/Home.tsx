import { useState } from "react";
import { DocxToPdfConverter, ImageToWebPConverter } from "../../components";

export const Home = () => {
  const [tab, setTab] = useState<"images" | "docs">("images");

  return (
    <div className="min-h-screen bg-gray-100 py-8">
      <div className="max-w-5xl mx-auto px-4">
        <h1 className="text-2xl font-bold mb-4">File Tools</h1>
        <div className="inline-flex rounded-md shadow-sm mb-6" role="group">
          <button
            type="button"
            className={`px-4 py-2 text-sm font-medium border rounded-l-md ${
              tab === "images"
                ? "bg-blue-600 text-white border-blue-600"
                : "bg-white text-gray-900 border-gray-300 hover:bg-gray-50"
            }`}
            onClick={() => setTab("images")}
          >
            Images
          </button>
          <button
            type="button"
            className={`px-4 py-2 text-sm font-medium border rounded-r-md ${
              tab === "docs"
                ? "bg-blue-600 text-white border-blue-600"
                : "bg-white text-gray-900 border-gray-300 hover:bg-gray-50"
            }`}
            onClick={() => setTab("docs")}
          >
            Word → PDF
          </button>
        </div>

        {tab === "images" ? (
          <ImageToWebPConverter quality={0.85} />
        ) : (
          <DocxToPdfConverter />
        )}
      </div>
    </div>
  );
};
