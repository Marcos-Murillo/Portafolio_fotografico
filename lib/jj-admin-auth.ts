const LOOKUP_URL = "https://identitytoolkit.googleapis.com/v1/accounts:lookup";

export async function requestIsAdmin(request: Request) {
  const header = request.headers.get("authorization") ?? "";
  const idToken = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyBt7HYwbivN_us5A9sSoeocHYAK7KS9bow";
  if (!idToken || !apiKey) return false;

  const response = await fetch(`${LOOKUP_URL}?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  if (!response.ok) return false;

  const data = (await response.json()) as {
    users?: Array<{ email?: string; localId?: string }>;
  };
  const user = data.users?.[0];
  if (!user?.localId) return false;

  const allowed = (process.env.JJ_ADMIN_EMAIL || "juan.quintero@correounivalle.edu.co").trim().toLowerCase();
  return user.email?.trim().toLowerCase() === allowed;
}
