import { revalidatePath } from "next/cache";
import { parseCatalog, readCatalog } from "@/lib/catalog-store";
import { requestIsAdmin } from "@/lib/jj-admin-auth";

export async function GET(request: Request) {
  if (!(await requestIsAdmin(request))) {
    return Response.json({ error: "The desk is locked." }, { status: 401 });
  }
  const catalog = await readCatalog();
  return Response.json(catalog);
}

export async function PUT(request: Request) {
  if (!(await requestIsAdmin(request))) {
    return Response.json({ error: "The desk is locked." }, { status: 401 });
  }
  const parsed = parseCatalog(await request.json().catch(() => null));
  if (!parsed) {
    return Response.json({ error: "The catalog could not be saved." }, { status: 400 });
  }
  revalidatePath("/");
  revalidatePath("/jj-admin");
  const catalog = await readCatalog();
  return Response.json(catalog.rooms.length ? catalog : parsed);
}
