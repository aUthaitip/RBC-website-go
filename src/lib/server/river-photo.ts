import sharp from "sharp";

export async function readRiverPhoto(
  file: FormDataEntryValue | null,
): Promise<Buffer | string | null> {
  if (!(file instanceof File) || !file.size) return null;
  if (file.size > 5 * 1024 * 1024) return "Choose a photo up to 5 MB.";
  try {
    const source = sharp(Buffer.from(await file.arrayBuffer()), {
      limitInputPixels: 40000000,
    });
    const { format } = await source.metadata();
    if (!format || !["jpeg", "png", "webp"].includes(format))
      return "Choose a valid JPG, PNG or WebP photo.";
    return await source
      .rotate()
      .resize({ width: 1200, withoutEnlargement: true })
      .webp({ quality: 83 })
      .toBuffer();
  } catch {
    return "Choose a valid JPG, PNG or WebP photo.";
  }
}
