import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

function sanitizeFileName(fileName: string) {
  return fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
}

export function getUploadDir() {
  const uploadDir = process.env.UPLOAD_DIR ?? "./storage/uploads";

  if (path.isAbsolute(uploadDir)) {
    return uploadDir;
  }

  return path.resolve(process.cwd(), uploadDir);
}

export async function saveUploadedFile(file: File) {
  const uploadDir = getUploadDir();
  await mkdir(uploadDir, { recursive: true });

  const safeName = sanitizeFileName(file.name || "attachment.bin");
  const fileName = `${Date.now()}-${randomUUID()}-${safeName}`;
  const storagePath = path.join(uploadDir, fileName);
  const bytes = Buffer.from(await file.arrayBuffer());

  await writeFile(storagePath, bytes);

  return {
    originalName: file.name || fileName,
    fileName,
    mimeType: file.type || "application/octet-stream",
    sizeBytes: file.size,
    storagePath
  };
}

export async function readUploadedFile(storagePath: string) {
  return readFile(storagePath);
}

export async function deleteUploadedFile(storagePath: string) {
  await rm(storagePath, { force: true });
}
