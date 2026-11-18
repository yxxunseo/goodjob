import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { ALLOWED_EXTENSIONS, type AllowedExtension } from "@/lib/files";

export interface FileStorage {
  save(bytes: Buffer, ext: AllowedExtension): Promise<string>;
  read(storageKey: string): Promise<Buffer>;
  remove(storageKey: string): Promise<void>;
}

const KEY_PATTERN = new RegExp(
  `^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.(${ALLOWED_EXTENSIONS.join("|")})$`,
);

export function assertValidStorageKey(key: string) {
  if (!KEY_PATTERN.test(key)) throw new Error(`invalid storage key: ${key}`);
}

class LocalFileStorage implements FileStorage {
  constructor(private readonly root: string) {}

  private resolve(storageKey: string) {
    assertValidStorageKey(storageKey);
    return path.join(this.root, storageKey);
  }

  async save(bytes: Buffer, ext: AllowedExtension) {
    await fs.mkdir(this.root, { recursive: true });
    const key = `${randomUUID()}.${ext}`;
    await fs.writeFile(this.resolve(key), bytes, { flag: "wx" });
    return key;
  }

  async read(storageKey: string) {
    return fs.readFile(this.resolve(storageKey));
  }

  async remove(storageKey: string) {
    try {
      await fs.unlink(this.resolve(storageKey));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }
}

let cached: FileStorage | null = null;

export function getFileStorage(): FileStorage {
  if (cached) return cached;
  const driver = process.env.FILE_STORAGE_DRIVER ?? "local";
  if (driver !== "local") {
    throw new Error(`FILE_STORAGE_DRIVER=${driver} is not implemented yet (2차 구현 예정)`);
  }
  const root = path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.FILE_UPLOAD_DIR ?? "./private_uploads");
  cached = new LocalFileStorage(root);
  return cached;
}
