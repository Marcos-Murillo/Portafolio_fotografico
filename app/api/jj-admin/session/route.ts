export async function POST() {
  return Response.json({ error: "Sign in with the curator email and password." }, { status: 410 });
}

export async function DELETE() {
  return Response.json({ ok: true });
}
