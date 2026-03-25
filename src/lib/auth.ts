import { getServerSession } from "next-auth/next"
import { authOptions } from "./auth-options"

export async function requireAuth() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return { ok: false as const, error: "UNAUTHORIZED" as const, session: null, role: null as string | null }
  }
  const role = (session.user as { role?: string }).role ?? "OPERATOR"
  return { ok: true as const, error: null, session, role }
}
