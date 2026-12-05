import type { AcceptRule } from "@/lib/validation";
import type { Field, ToolCategory, ToolMeta } from "@/lib/tools/types";

const MB = 1024 * 1024;

const IMAGE_ALL: AcceptRule = {
  mimes: ["image/png", "image/jpeg", "image/webp", "image/avif", "image/gif", "image/bmp"],
  exts: ["png", "jpg", "jpeg", "webp", "avif", "gif", "bmp"],
};
const IMAGE_COMPRESSIBLE: AcceptRule = {
  mimes: ["image/png", "image/jpeg", "image/webp"],
  exts: ["png", "jpg", "jpeg", "webp"],
};
const PDF: AcceptRule = { mimes: ["application/pdf"], exts: ["pdf"] };
const TEXT: AcceptRule = {
  mimes: ["text/plain", "text/markdown"],
  exts: ["txt", "md", "markdown"],
};

const qualityField = (showWhen?: Field["showWhen"]): Field => ({
  type: "range",
  key: "quality",
  label: "Quality",
  min: 1,
  max: 100,
  step: 1,
  unit: "%",
  help: "Higher quality means a larger file.",
  showWhen,
});

const backgroundField: Field = {
  type: "select",
  key: "background",
  label: "Transparent areas become",
  options: [
    { value: "#ffffff", label: "White" },
    { value: "#000000", label: "Black" },
    { value: "#808080", label: "Gray" },
  ],
  help: "JPG can’t store transparency.",
  showWhen: { key: "format", equals: "jpeg" },
};

const imageFaq = (extra: { q: string; a: string }[] = []) => [
  {
    q: "Are my images uploaded anywhere?",
    a: "No. Everything happens inside your browser on your device. Your files are never sent to a server.",
  },
  ...extra,
];

const base = {
  concurrency: 1,
  mode: "each" as const,
  minFiles: 1,
};

export const TOOLS: ToolMeta[] = [
  {
    ...base,
    slug: "image-converter",
    runner: "convert-image",
    name: "Image Converter",
    tagline: "Convert between PNG, JPG, WebP and AVIF.",
    description:
      "Convert images between PNG, JPG, WebP and AVIF in your browser. Batch convert many files at once, free and private.",
    category: "image",
    icon: "refresh",
    accept: IMAGE_ALL,
    maxFileBytes: 100 * MB,
    concurrency: 2,
    fields: [
      {
        type: "select",
        key: "format",
        label: "Convert to",
        options: [
          { value: "png", label: "PNG — lossless" },
          { value: "jpeg", label: "JPG — small photos" },
          { value: "webp", label: "WebP — small, modern" },
          { value: "avif", label: "AVIF — smallest" },
        ],
      },
      qualityField({ key: "format", equals: ["jpeg", "webp", "avif"] }),
      backgroundField,
    ],
    defaults: { format: "webp", quality: 85, background: "#ffffff" },
    howTo: [
      "Add images by dropping them, picking files, or pasting from your clipboard.",
      "Choose the output format and quality.",
      "Press Convert, then download each file or everything as a ZIP.",
    ],
    limitations: [
      "Animated GIFs are converted using their first frame only.",
      "Metadata such as EXIF/GPS is not copied to the output (this is good for privacy).",
      "HEIC/HEIF, RAW and SVG inputs are not supported.",
      "AVIF encoding can be slow on phones for large images.",
    ],
    faq: imageFaq([
      {
        q: "Which format should I pick?",
        a: "Use JPG for photos that must open everywhere, WebP or AVIF for the smallest web-ready files, and PNG when you need lossless quality or transparency.",
      },
    ]),
    keywords: ["image converter", "png to jpg", "webp converter", "avif converter", "convert images"],
  },
  {
    ...base,
    slug: "png-to-jpg",
    runner: "convert-image",
    name: "PNG to JPG",
    tagline: "Turn PNG images into smaller JPG files.",
    description: "Convert PNG to JPG online without uploading. Free, private, batch-friendly.",
    category: "image",
    icon: "refresh",
    accept: { mimes: ["image/png"], exts: ["png"] },
    maxFileBytes: 100 * MB,
    concurrency: 2,
    fields: [qualityField(), { ...backgroundField, showWhen: undefined }],
    defaults: { format: "jpeg", quality: 90, background: "#ffffff" },
    howTo: [
      "Add one or more PNG files.",
      "Pick a quality and what colour should replace transparency.",
      "Convert and download.",
    ],
    limitations: ["JPG has no transparency; transparent areas are filled with the colour you choose."],
    faq: imageFaq(),
    keywords: ["png to jpg", "png to jpeg", "convert png"],
  },
  {
    ...base,
    slug: "jpg-to-png",
    runner: "convert-image",
    name: "JPG to PNG",
    tagline: "Convert JPG photos to lossless PNG.",
    description: "Convert JPG to PNG in your browser. Free, private and works offline.",
    category: "image",
    icon: "refresh",
    accept: { mimes: ["image/jpeg"], exts: ["jpg", "jpeg"] },
    maxFileBytes: 100 * MB,
    concurrency: 2,
    fields: [],
    defaults: { format: "png", quality: 100, background: "#ffffff" },
    howTo: ["Add JPG files.", "Press Convert.", "Download your PNGs."],
    limitations: [
      "Converting to PNG doesn’t restore detail lost in the JPG, and PNG files are usually larger.",
    ],
    faq: imageFaq(),
    keywords: ["jpg to png", "jpeg to png", "convert jpg"],
  },
  {
    ...base,
    slug: "image-to-webp",
    runner: "convert-image",
    name: "Image to WebP",
    tagline: "Create compact WebP images for the web.",
    description: "Convert PNG, JPG and other images to WebP locally in your browser.",
    category: "image",
    icon: "refresh",
    accept: IMAGE_ALL,
    maxFileBytes: 100 * MB,
    concurrency: 2,
    fields: [qualityField()],
    defaults: { format: "webp", quality: 85, background: "#ffffff" },
    howTo: ["Add images.", "Choose quality.", "Convert and download."],
    limitations: ["Animated images are converted using their first frame."],
    faq: imageFaq(),
    keywords: ["webp converter", "png to webp", "jpg to webp"],
  },
  {
    ...base,
    slug: "image-to-avif",
    runner: "convert-image",
    name: "Image to AVIF",
    tagline: "Create AVIF images — the smallest files for photos.",
    description: "Convert images to AVIF in your browser. No upload, no account.",
    category: "image",
    icon: "refresh",
    accept: IMAGE_ALL,
    maxFileBytes: 50 * MB,
    fields: [qualityField()],
    defaults: { format: "avif", quality: 60, background: "#ffffff" },
    howTo: ["Add images.", "Choose quality.", "Convert and download."],
    limitations: [
      "Browsers without native AVIF encoding use a built-in WebAssembly encoder, which is slower.",
      "Very old software may not open AVIF files.",
    ],
    faq: imageFaq(),
    keywords: ["avif converter", "png to avif", "jpg to avif"],
  },
  {
    ...base,
    slug: "image-compressor",
    runner: "compress-image",
    name: "Image Compressor",
    tagline: "Shrink JPG, PNG and WebP files.",
    description:
      "Compress images in your browser and see exactly how much space you saved. Free, private, batch-ready.",
    category: "image",
    icon: "minimize",
    accept: IMAGE_COMPRESSIBLE,
    maxFileBytes: 100 * MB,
    concurrency: 2,
    fields: [
      qualityField(),
      {
        type: "select",
        key: "maxDimension",
        label: "Maximum size",
        options: [
          { value: "0", label: "Keep original size" },
          { value: "3840", label: "4K — 3840 px" },
          { value: "2560", label: "2560 px" },
          { value: "1920", label: "Full HD — 1920 px" },
          { value: "1280", label: "1280 px" },
          { value: "800", label: "800 px" },
        ],
        help: "Limits the longest side. Smaller dimensions save the most space.",
      },
      {
        type: "select",
        key: "format",
        label: "Output format",
        options: [
          { value: "keep", label: "Keep original format" },
          { value: "webp", label: "WebP" },
          { value: "jpeg", label: "JPG" },
        ],
        help: "Converting PNG to WebP or JPG usually saves the most.",
      },
    ],
    defaults: { quality: 75, maxDimension: "0", format: "keep" },
    howTo: [
      "Add JPG, PNG or WebP images.",
      "Adjust quality and the maximum size.",
      "Compress and compare the before and after sizes.",
    ],
    limitations: [
      "If an image can’t get smaller, the original is kept rather than making it bigger.",
      "PNG is lossless, so quality barely changes its size; convert to WebP or reduce dimensions for bigger savings.",
      "Metadata (EXIF, GPS) is removed.",
    ],
    faq: imageFaq([
      {
        q: "Is compression lossy?",
        a: "Yes for JPG and WebP at less than 100% quality. Keep the original if you need an exact copy.",
      },
    ]),
    keywords: ["image compressor", "compress jpg", "compress png", "reduce image size"],
  },
  {
    ...base,
    slug: "image-resizer",
    runner: "resize-image",
    name: "Image Resizer",
    tagline: "Resize images by percentage or exact dimensions.",
    description: "Resize images in your browser by percentage, fit-within or exact pixels. Private and free.",
    category: "image",
    icon: "scaling",
    accept: IMAGE_ALL,
    maxFileBytes: 100 * MB,
    concurrency: 2,
    fields: [
      {
        type: "select",
        key: "mode",
        label: "Resize by",
        options: [
          { value: "percent", label: "Percentage" },
          { value: "fit", label: "Fit within (keep proportions)" },
          { value: "exact", label: "Exact size" },
        ],
      },
      {
        type: "range",
        key: "percent",
        label: "Scale",
        min: 5,
        max: 200,
        step: 5,
        unit: "%",
        showWhen: { key: "mode", equals: "percent" },
      },
      {
        type: "number",
        key: "width",
        label: "Width (px)",
        min: 1,
        max: 20000,
        placeholder: "Auto",
        showWhen: { key: "mode", equals: ["fit", "exact"] },
      },
      {
        type: "number",
        key: "height",
        label: "Height (px)",
        min: 1,
        max: 20000,
        placeholder: "Auto",
        showWhen: { key: "mode", equals: ["fit", "exact"] },
      },
      { type: "switch", key: "allowUpscale", label: "Allow enlarging", help: "Off keeps images from growing past their original size." },
      {
        type: "select",
        key: "format",
        label: "Output format",
        options: [
          { value: "keep", label: "Same as original" },
          { value: "png", label: "PNG" },
          { value: "jpeg", label: "JPG" },
          { value: "webp", label: "WebP" },
          { value: "avif", label: "AVIF" },
        ],
      },
      qualityField({ key: "format", equals: ["keep", "jpeg", "webp", "avif"] }),
      backgroundField,
    ],
    defaults: {
      mode: "percent",
      percent: 50,
      width: "",
      height: "",
      allowUpscale: false,
      format: "keep",
      quality: 90,
      background: "#ffffff",
    },
    howTo: [
      "Add images.",
      "Choose how to resize and enter the size.",
      "Resize and download the results.",
    ],
    limitations: ["Resizing re-encodes the image, which removes metadata."],
    faq: imageFaq(),
    keywords: ["image resizer", "resize image", "change image dimensions"],
  },
  {
    ...base,
    slug: "image-to-pdf",
    runner: "images-to-pdf",
    name: "Image to PDF",
    tagline: "Combine images into a single PDF.",
    description: "Turn JPG, PNG, WebP and other images into one PDF, locally in your browser.",
    category: "pdf",
    icon: "file-image",
    accept: IMAGE_ALL,
    maxFileBytes: 100 * MB,
    mode: "combine",
    ordered: true,
    fields: [
      {
        type: "select",
        key: "pageSize",
        label: "Page size",
        options: [
          { value: "fit", label: "Same as image" },
          { value: "a4", label: "A4" },
          { value: "letter", label: "US Letter" },
        ],
      },
      {
        type: "select",
        key: "margin",
        label: "Margin",
        options: [
          { value: "none", label: "None" },
          { value: "small", label: "Small" },
          { value: "large", label: "Large" },
        ],
      },
    ],
    defaults: { pageSize: "a4", margin: "small" },
    howTo: [
      "Add images and arrange them in the order you want.",
      "Pick a page size and margin.",
      "Create the PDF and download it.",
    ],
    limitations: ["Each image becomes one page. Text in images is not made searchable (no OCR)."],
    faq: imageFaq(),
    keywords: ["image to pdf", "jpg to pdf", "png to pdf", "photos to pdf"],
  },
  {
    ...base,
    slug: "pdf-merge",
    runner: "merge-pdf",
    name: "Merge PDF",
    tagline: "Combine several PDFs into one.",
    description: "Merge PDF files in your browser. No upload, no watermark, no limits on pages.",
    category: "pdf",
    icon: "merge",
    accept: PDF,
    maxFileBytes: 200 * MB,
    mode: "combine",
    minFiles: 2,
    ordered: true,
    fields: [],
    defaults: {},
    howTo: [
      "Add two or more PDFs.",
      "Reorder them with the arrows.",
      "Merge and download the combined PDF.",
    ],
    limitations: [
      "Password-protected PDFs can’t be merged; remove the password first.",
      "Interactive form fields and bookmarks may not be preserved.",
    ],
    faq: [
      {
        q: "Are my PDFs uploaded?",
        a: "No. PDFs are merged on your device using pdf-lib. They never leave your browser.",
      },
    ],
    keywords: ["merge pdf", "combine pdf", "join pdf"],
  },
  {
    ...base,
    slug: "pdf-split",
    runner: "split-pdf",
    name: "Split PDF",
    tagline: "Split a PDF into pages or extract page ranges.",
    description: "Split a PDF into single pages, custom ranges, or extract selected pages. Local and private.",
    category: "pdf",
    icon: "split",
    accept: PDF,
    maxFileBytes: 200 * MB,
    fields: [
      {
        type: "select",
        key: "mode",
        label: "Split mode",
        options: [
          { value: "every", label: "Every page as its own PDF" },
          { value: "ranges", label: "One PDF per range" },
          { value: "extract", label: "Extract pages into one PDF" },
        ],
      },
      {
        type: "text",
        key: "ranges",
        label: "Pages",
        placeholder: "e.g. 1-3, 5, 8-end",
        help: "Comma-separated pages or ranges.",
        showWhen: { key: "mode", equals: ["ranges", "extract"] },
      },
    ],
    defaults: { mode: "every", ranges: "" },
    howTo: ["Add a PDF.", "Choose how to split it.", "Split and download the files or a ZIP."],
    limitations: ["Password-protected PDFs can’t be split; remove the password first."],
    faq: [
      {
        q: "Are my PDFs uploaded?",
        a: "No. Splitting happens on your device using pdf-lib.",
      },
    ],
    keywords: ["split pdf", "extract pdf pages", "separate pdf"],
  },
  {
    ...base,
    slug: "pdf-to-image",
    runner: "pdf-to-images",
    name: "PDF to Image",
    tagline: "Render PDF pages as PNG, JPG or WebP.",
    description: "Convert PDF pages to images in your browser with PDF.js. Choose resolution and pages.",
    category: "pdf",
    icon: "images",
    accept: PDF,
    maxFileBytes: 200 * MB,
    fields: [
      {
        type: "select",
        key: "format",
        label: "Image format",
        options: [
          { value: "png", label: "PNG" },
          { value: "jpeg", label: "JPG" },
          { value: "webp", label: "WebP" },
        ],
      },
      {
        type: "select",
        key: "dpi",
        label: "Resolution",
        options: [
          { value: "72", label: "72 dpi — screen" },
          { value: "150", label: "150 dpi — good" },
          { value: "200", label: "200 dpi — sharp" },
          { value: "300", label: "300 dpi — print" },
        ],
      },
      qualityField({ key: "format", equals: ["jpeg", "webp"] }),
      {
        type: "text",
        key: "pages",
        label: "Pages",
        placeholder: "all, or e.g. 1-3, 5",
        help: "Leave as “all” to convert every page.",
      },
    ],
    defaults: { format: "png", dpi: "150", quality: 90, pages: "all" },
    howTo: ["Add a PDF.", "Choose format, resolution and pages.", "Convert and download."],
    limitations: [
      "Large pages at high resolution use a lot of memory; the resolution is lowered automatically when needed.",
      "Password-protected PDFs are not supported.",
    ],
    faq: [
      {
        q: "Are my PDFs uploaded?",
        a: "No. Pages are rendered on your device using PDF.js.",
      },
    ],
    keywords: ["pdf to image", "pdf to png", "pdf to jpg"],
  },
  {
    ...base,
    slug: "text-to-pdf",
    runner: "text-to-pdf",
    name: "Text to PDF",
    tagline: "Turn .txt and .md files into simple PDFs.",
    description: "Create a PDF from plain text files in your browser. Markdown is treated as plain text.",
    category: "document",
    icon: "type",
    accept: TEXT,
    maxFileBytes: 5 * MB,
    concurrency: 2,
    fields: [
      {
        type: "select",
        key: "pageSize",
        label: "Page size",
        options: [
          { value: "a4", label: "A4" },
          { value: "letter", label: "US Letter" },
        ],
      },
      {
        type: "range",
        key: "fontSize",
        label: "Font size",
        min: 8,
        max: 18,
        step: 1,
        unit: " pt",
      },
    ],
    defaults: { pageSize: "a4", fontSize: 11 },
    howTo: ["Add .txt or .md files.", "Choose page size and font size.", "Convert and download."],
    limitations: [
      "Uses a built-in Latin font: characters outside Western European alphabets are replaced with “?”.",
      "Markdown is not rendered; it is converted as plain text.",
      "Word (.docx), Pages and similar formats are not supported.",
    ],
    faq: [
      {
        q: "Can it convert Word documents?",
        a: "No. DOCX/DOC conversion can’t be done reliably in the browser, so Convertly doesn’t offer it rather than pretending to.",
      },
    ],
    keywords: ["text to pdf", "txt to pdf", "markdown to pdf"],
  },
  {
    ...base,
    slug: "pdf-to-text",
    runner: "pdf-to-text",
    name: "PDF to Text",
    tagline: "Extract the selectable text from a PDF.",
    description: "Extract text from PDFs in your browser. Works for PDFs with a text layer; no OCR.",
    category: "document",
    icon: "file-text",
    accept: PDF,
    maxFileBytes: 200 * MB,
    concurrency: 2,
    fields: [],
    defaults: {},
    howTo: ["Add PDFs.", "Press Extract.", "Download the .txt files."],
    limitations: [
      "Scanned PDFs contain pictures of text, not text. OCR is not supported.",
      "Layout (columns, tables) is not preserved exactly.",
    ],
    faq: [
      {
        q: "Why is the output empty?",
        a: "The PDF is probably a scan. Convertly can only extract text that is already stored in the file.",
      },
    ],
    keywords: ["pdf to text", "extract text from pdf", "pdf to txt"],
  },
];

export const CATEGORY_LABELS: Record<ToolCategory, string> = {
  image: "Images",
  pdf: "PDF",
  document: "Documents",
};

export const TOOL_SLUGS = TOOLS.map((t) => t.slug);

export function getTool(slug: string): ToolMeta | undefined {
  return TOOLS.find((t) => t.slug === slug);
}

export function toolsByCategory(): { category: ToolCategory; label: string; tools: ToolMeta[] }[] {
  return (Object.keys(CATEGORY_LABELS) as ToolCategory[]).map((category) => ({
    category,
    label: CATEGORY_LABELS[category],
    tools: TOOLS.filter((t) => t.category === category),
  }));
}

/** Things Convertly deliberately does not do. Shown on the tools page. */
export const UNSUPPORTED = [
  "Word, Excel and PowerPoint conversion (DOCX, XLSX, PPTX)",
  "HEIC/HEIF, RAW and SVG image conversion",
  "OCR (making scanned documents searchable)",
  "Video and audio conversion",
  "PDF password removal or editing PDF text",
];
