export async function compressImageFile(
  file: File,
  maxWidth = 1200,
  quality = 0.78
): Promise<Blob> {
  if (!file.type.startsWith("image/") || typeof window === "undefined") {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const width = Math.round(img.width * scale);
      const height = Math.round(img.height * scale);

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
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
  folder = "general"
): Promise<string> {
  const compressed = await compressImageFile(file);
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
