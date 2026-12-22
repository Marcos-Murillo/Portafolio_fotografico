import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { requestIsAdmin } from "@/lib/jj-admin-auth";

const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function POST(request: Request) {
  if (!(await requestIsAdmin(request))) {
    return Response.json({ error: "The desk is locked." }, { status: 401 });
  }
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return Response.json({ error: "Choose a photograph to hang." }, { status: 400 });
  }
  const ext = TYPES[file.type];
  if (!ext) {
    return Response.json({ error: "Use a JPG, PNG, or WebP photograph." }, { status: 400 });
  }
  if (file.size > 8 * 1024 * 1024) {
    return Response.json({ error: "That photograph is larger than 8 MB." }, { status: 400 });
  }
  const id = randomUUID();
  const filename = `${id}.${ext}`;
  const folder = path.join(process.cwd(), "public", "uploads");
  await mkdir(folder, { recursive: true });
  await writeFile(path.join(folder, filename), Buffer.from(await file.arrayBuffer()));
  const src = `/uploads/${filename}`;
  return Response.json({ id, src, full: src });
}
