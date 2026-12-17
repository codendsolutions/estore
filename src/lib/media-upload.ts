export type ImageUploadPresetKey = "product" | "before_after" | "banner" | "logo" | "icon";

export interface ImagePresetSpec {
  targetWidth: number;
  targetHeight: number;
  minWidth: number;
  minHeight: number;
  fit: "cover" | "contain";
  label: string;
}

export const IMAGE_UPLOAD_PRESETS: Record<ImageUploadPresetKey, ImagePresetSpec> = {
  product: {
    targetWidth: 800,
    targetHeight: 600,
    minWidth: 300,
    minHeight: 225,
    fit: "cover",
    label: "800 × 600 px (4:3)",
  },
  before_after: {
    targetWidth: 1200,
    targetHeight: 675,
    minWidth: 400,
    minHeight: 225,
    fit: "cover",
    label: "1200 × 675 px (16:9)",
  },
  banner: {
    targetWidth: 1200,
    targetHeight: 900,
    minWidth: 400,
    minHeight: 300,
    fit: "cover",
    label: "1200 × 900 px (4:3)",
  },
  logo: {
    targetWidth: 480,
    targetHeight: 160,
    minWidth: 80,
    minHeight: 32,
    fit: "contain",
    label: "480 × 160 px",
  },
  icon: {
    targetWidth: 128,
    targetHeight: 128,
    minWidth: 32,
    minHeight: 32,
    fit: "contain",
    label: "128 × 128 px (1:1)",
  },
};

export async function compressImageFile(
  file: File,
  maxWidth = 1200,
  quality = 0.82,
  preset?: ImagePresetSpec
): Promise<Blob> {
  if (!file.type.startsWith("image/") || typeof window === "undefined") {
    return file;
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      if (preset && (img.width < preset.minWidth || img.height < preset.minHeight)) {
        reject(
          new Error(
            `Image too small (${img.width}×${img.height}px). Minimum required: ${preset.minWidth}×${preset.minHeight}px (${preset.label}).`
          )
        );
        return;
      }

      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }

      if (preset && preset.fit === "cover") {
        const tw = preset.targetWidth;
        const th = preset.targetHeight;
        canvas.width = tw;
        canvas.height = th;
        const srcRatio = img.width / img.height;
        const dstRatio = tw / th;
        let sx = 0;
        let sy = 0;
        let sw = img.width;
        let sh = img.height;
        if (srcRatio > dstRatio) {
          sw = img.height * dstRatio;
          sx = (img.width - sw) / 2;
        } else {
          sh = img.width / dstRatio;
          sy = (img.height - sh) / 2;
        }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, tw, th);
      } else {
        const capW = preset ? preset.targetWidth : maxWidth;
        const capH = preset ? preset.targetHeight : maxWidth;
        const scale = Math.min(1, capW / img.width, capH / img.height);
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        canvas.width = width;
        canvas.height = height;
        ctx.drawImage(img, 0, 0, width, height);
      }

      canvas.toBlob(
        (blob) => {
          resolve(blob || file);
        },
        "image/webp",
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

export async function compressAndUploadImage(
  file: File,
  folder = "general",
  presetKey?: ImageUploadPresetKey
): Promise<string> {
  const preset = presetKey ? IMAGE_UPLOAD_PRESETS[presetKey] : undefined;
  const compressed = await compressImageFile(file, 1200, 0.82, preset);
  const formData = new FormData();
  const ext = compressed.type === "image/webp" ? "webp" : "jpg";
  formData.append("file", compressed, `${Date.now()}.${ext}`);
  formData.append("folder", folder);

  const res = await fetch("/api/admin/upload", {
    method: "POST",
    body: formData,
  });

  if (res.ok) {
    const json = (await res.json()) as { url?: string };
    if (json.url) return json.url;
  }

  // Fallback to data URL only if storage upload is unavailable (e.g. demo mode)
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Failed to read image"));
    };
    reader.onerror = () => reject(new Error("Failed to read image"));
    reader.readAsDataURL(compressed);
  });
}
