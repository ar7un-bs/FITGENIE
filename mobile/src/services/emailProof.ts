// Never open pasted URLs. Only submit a matching proof to the configured project.
export type EmailPurpose = "signup" | "login" | "recovery";

export function emailProof(
  input: string,
  address: string,
  purpose: EmailPurpose,
  origin: string,
) {
  const value = input.trim();
  if (!value) throw Error("Enter the code from your email.");
  const type =
    purpose === "recovery" ? ("recovery" as const) : ("email" as const);
  // Preserve leading zeroes and allow the separators used in pasted codes.
  const token = value.replace(/[\s-]/g, "");
  if (/^\d{4,12}$/.test(token)) return { email: address, token, type };
  if (!/^https?:/i.test(value))
    throw Error(
      "Enter the full numeric code or paste the original email link.",
    );
  const error = Error(
    "Use the original FitGenie link for this step, copied before opening it.",
  );
  let link: URL;
  try {
    link = new URL(value);
    if (!origin || link.origin !== new URL(origin).origin) throw error;
  } catch {
    throw error;
  }
  const hash =
    link.searchParams.get("token") || link.searchParams.get("token_hash");
  const kind = link.searchParams.get("type");
  const expected = purpose === "login" ? "magiclink" : purpose;
  if (
    link.protocol !== "https:" ||
    link.pathname !== "/auth/v1/verify" ||
    link.username ||
    link.password ||
    !hash ||
    !(kind === expected || (purpose !== "recovery" && kind === "email"))
  )
    throw error;
  return { token_hash: hash, type: kind };
}
