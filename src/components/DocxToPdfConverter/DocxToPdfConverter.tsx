import { useEffect, useMemo, useRef, useState } from "react";
import JSZip from "jszip";

interface SelectedFile {
  file: File;
  name: string;
  size: number;
  status: "pending" | "processing" | "completed" | "error";
  error?: string;
}

type SpireModule = any;

declare global {
  interface Window {
    Module?: any;
    spiredoc?: SpireModule;
  }
}

export const DocxToPdfConverter = () => {
  const [wasmModule, setWasmModule] = useState<SpireModule | null>(null);
  const [docFiles, setDocFiles] = useState<SelectedFile[]>([]);
  const [fontFiles, setFontFiles] = useState<File[]>([]);
  const [isConverting, setIsConverting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const fontFolderInputRef = useRef<HTMLInputElement>(null);

  // load spire wasm once
  useEffect(() => {
    let script: HTMLScriptElement | null = document.createElement("script");
    script.src = `${import.meta.env.BASE_URL ?? "/"}Spire.Doc.Base.js`;
    const loadWasm = () => {
      try {
        const { Module, spiredoc } = window;
        if (!Module) return;
        Module.onRuntimeInitialized = () => {
          setWasmModule(spiredoc);
        };
      } catch (e) {
        // noop, UI will show disabled state
        console.error(e);
      }
    };
    script.onload = loadWasm;
    document.body.appendChild(script);
    return () => {
      if (script) {
        document.body.removeChild(script);
        script = null;
      }
    };
  }, []);

  const onPickFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).filter((f) => /\.(docx?|DOCX?)$/.test(f.name));
    const mapped: SelectedFile[] = files.map((f) => ({
      file: f,
      name: f.name,
      size: f.size,
      status: "pending",
    }));
    setDocFiles((prev) => dedupeFiles([...prev, ...mapped]));
  };

  const onPickFolder = (e: React.ChangeEvent<HTMLInputElement>) => {
    onPickFiles(e);
  };

  const onPickFontFolder = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).filter((f) => /\.(ttf|otf)$/i.test(f.name));
    setFontFiles(files);
  };

  const docCount = useMemo(() => docFiles.length, [docFiles]);

  const clearFiles = () => setDocFiles([]);

  const convertAll = async () => {
    if (!wasmModule || docFiles.length === 0) return;
    setIsConverting(true);

    try {
      // Load fonts to VFS (optional but recommended)
      // 1) If user provided font folder, load those
      for (const font of fontFiles) {
        const ab = await font.arrayBuffer();
        const fontPath = `/fonts/${font.name}`;
        wasmModule.FS.mkdirTree("/fonts");
        wasmModule.FS.writeFile(fontPath, new Uint8Array(ab));
      }
      // 2) If no fonts provided, try to fetch a fallback font from public/fonts
      const fallbackFontsLoaded: string[] = [];
      if (fontFiles.length === 0) {
        try {
          const candidates = [
            "NotoSans-Regular.ttf",
            "DejaVuSans.ttf",
          ];
          for (const name of candidates) {
            const url = `${import.meta.env.BASE_URL ?? "/"}fonts/${name}`;
            const res = await fetch(url);
            if (res.ok) {
              const buf = await res.arrayBuffer();
              const vfsPath = `/fonts/${name}`;
              wasmModule.FS.mkdirTree("/fonts");
              wasmModule.FS.writeFile(vfsPath, new Uint8Array(buf));
              fallbackFontsLoaded.push(name);
              break; // one font is typically sufficient
            }
          }
        } catch (e) {
          // ignore, user can still add fonts via UI
        }
      }

      // Optional: register private font paths if provided
      let paramList: any | null = null;
      if (fontFiles.length > 0 || fallbackFontsLoaded.length > 0) {
        try {
          paramList = wasmModule.ToPdfParameterList.Create();
          const privatePaths = [
            ...fontFiles.map((f: File) =>
              wasmModule.PrivateFontPath.Create(
                f.name.replace(/\.[^.]+$/, ""),
                `/fonts/${f.name}`
              )
            ),
            ...fallbackFontsLoaded.map((name) =>
              wasmModule.PrivateFontPath.Create(
                name.replace(/\.[^.]+$/, ""),
                `/fonts/${name}`
              )
            ),
          ];
          paramList.PrivateFontPaths = privatePaths;
        } catch (e) {
          console.warn("Could not register private fonts:", e);
        }
      }

      const zip = new JSZip();

      const updated: SelectedFile[] = [];
      for (const item of docFiles) {
        const updatedItem: SelectedFile = { ...item, status: "processing" };
        updated.push(updatedItem);
        setDocFiles((prev) => prev.map((p) => (p.name === item.name ? updatedItem : p)));

        try {
          const inputBuffer = await item.file.arrayBuffer();
          const inputVfsPath = `/${item.name}`;
          wasmModule.FS.writeFile(inputVfsPath, new Uint8Array(inputBuffer));

          const doc = wasmModule.Document.Create();
          doc.LoadFromFile(item.name);

          const outName = item.name.replace(/\.(docx?|DOCX?)$/, "") + ".pdf";
          if (paramList) {
            doc.SaveToFile({ fileName: outName, paramList });
          } else {
            doc.SaveToFile({ fileName: outName, fileFormat: wasmModule.FileFormat.PDF });
          }

          const pdfBytes = wasmModule.FS.readFile(outName);
          zip.file(outName, pdfBytes);
          doc.Dispose();

          const completedItem: SelectedFile = { ...updatedItem, status: "completed" };
          setDocFiles((prev) => prev.map((p) => (p.name === item.name ? completedItem : p)));
        } catch (err: any) {
          console.error(err);
          const errored: SelectedFile = { ...updatedItem, status: "error", error: String(err?.message ?? err) };
          setDocFiles((prev) => prev.map((p) => (p.name === item.name ? errored : p)));
        }
      }

      const content = await zip.generateAsync({ type: "blob" });
      triggerDownload(content, `converted-pdfs-${Date.now()}.zip`);
    } finally {
      setIsConverting(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-gray-900">Word to PDF Converter</h1>
        <p className="text-gray-600">Convert one or many .doc/.docx files to PDF. Optional: add fonts for best fidelity.</p>
      </div>

      {/* Upload Controls */}
      <div className="bg-white rounded-lg shadow-md p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Files */}
          <div>
            <label htmlFor="doc-file-input" className="block text-sm font-medium text-gray-700 mb-2">
              Select .doc/.docx file(s)
            </label>
            <input
              ref={fileInputRef}
              id="doc-file-input"
              type="file"
              accept=".doc,.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword"
              multiple
              onChange={onPickFiles}
              className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 file:cursor-pointer disabled:opacity-50"
              disabled={!wasmModule || isConverting}
            />
          </div>

          {/* Folder */}
          <div>
            <label htmlFor="doc-folder-input" className="block text-sm font-medium text-gray-700 mb-2">
              Select folder of Word docs
            </label>
            <input
              ref={folderInputRef}
              id="doc-folder-input"
              type="file"
              accept=".doc,.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword"
              /* @ts-expect-error - webkitdirectory is not in the types but works */
              webkitdirectory=""
              directory=""
              onChange={onPickFolder}
              className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-green-50 file:text-green-700 hover:file:bg-green-100 file:cursor-pointer disabled:opacity-50"
              disabled={!wasmModule || isConverting}
            />
          </div>
        </div>

        {/* Fonts */}
        <div>
          <label htmlFor="font-folder-input" className="block text-sm font-medium text-gray-700 mb-2">
            Optional: font folder (.ttf/.otf)
          </label>
          <input
            ref={fontFolderInputRef}
            id="font-folder-input"
            type="file"
            accept=".ttf,.otf"
            /* @ts-expect-error - webkitdirectory is not in the types but works */
            webkitdirectory=""
            directory=""
            onChange={onPickFontFolder}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-gray-50 file:text-gray-700 hover:file:bg-gray-100 file:cursor-pointer"
            disabled={isConverting}
          />
          {!wasmModule && (
            <p className="mt-2 text-xs text-amber-700 bg-amber-50 p-2 rounded">
              Spire.Doc WASM is not loaded yet. Ensure Spire.Doc.Base.js and Spire.Doc.Base.wasm exist in your public folder.
            </p>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      {docFiles.length > 0 && (
        <div className="flex gap-3 justify-end">
          <button
            onClick={clearFiles}
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition-colors font-medium disabled:opacity-50"
            disabled={isConverting}
          >
            Clear All
          </button>
          <button
            onClick={convertAll}
            className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={!wasmModule || isConverting || docFiles.length === 0}
          >
            {isConverting ? "Converting..." : `Convert to PDF (${docCount})`}
          </button>
        </div>
      )}

      {/* Results List */}
      {docFiles.length > 0 && (
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="p-4 bg-gray-50 border-b">
            <h2 className="text-lg font-semibold text-gray-900">{isConverting ? "Converting" : "Files to Convert"} ({docFiles.length})</h2>
          </div>
          <div className="divide-y max-h-96 overflow-y-auto">
            {docFiles.map((f, index) => (
              <div key={`${f.name}-${index}`} className="p-4 hover:bg-gray-50 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-gray-900 truncate">{f.name}</p>
                      {f.status === "completed" && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">PDF</span>
                      )}
                      {f.status === "pending" && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">Ready</span>
                      )}
                    </div>
                    {f.status === "pending" && (
                      <div className="mt-1 text-xs text-gray-600">
                        <span>{formatBytes(f.size)}</span>
                      </div>
                    )}
                    {f.status === "processing" && (
                      <p className="mt-1 text-xs text-blue-600">Converting to PDF...</p>
                    )}
                    {f.status === "error" && (
                      <p className="mt-1 text-xs text-red-600">Error: {f.error}</p>
                    )}
                  </div>
                  <div className="ml-4 flex items-center gap-2">
                    {f.status === "pending" && (
                      <span className="text-xs text-gray-500">Awaiting conversion</span>
                    )}
                    {f.status === "processing" && (
                      <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                    )}
                    {f.status === "completed" && (
                      <span className="text-xs text-green-700">Done</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {docFiles.length === 0 && !isConverting && (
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
          <h3 className="mt-4 text-lg font-medium text-gray-900">No Word files selected</h3>
          <p className="mt-2 text-sm text-gray-500">Select single/multiple .doc/.docx files or a folder to get started</p>
          <p className="mt-1 text-xs text-gray-400">Tip: Add fonts for best results (via UI or place .ttf in public/fonts)</p>
        </div>
      )}
    </div>
  );
};

function triggerDownload(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function formatBytes(bytes: number) {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
}

function dedupeFiles(files: SelectedFile[]): SelectedFile[] {
  const map = new Map<string, SelectedFile>();
  for (const f of files) {
    map.set(f.name, f);
  }
  return Array.from(map.values());
}
