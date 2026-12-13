import { publicRoute } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { getSetting } from "@/lib/db";
import { disabledFeatures } from "@/lib/features";

/**
 * Session courante pour l'application React : utilisateur (ou null), établissement, fonctionnalités désactivées.
 * Remplace ce que faisaient les layouts serveur de Next.js.
 */
export const GET = publicRoute(async () => {
  const [user, school] = await Promise.all([getCurrentUser(), getSetting<{ name?: string; academic_year?: string }>("school").catch(() => ({} as { name?: string; academic_year?: string }))]);
  const shellSchool = { name: school.name || "Academia", year: school.academic_year || "" };
  if (!user) return { user: null, school: shellSchool, disabled: [] };
  return {
    user: {
      id: user.id,
      full_name: user.full_name,
      first_name: user.first_name,
      last_name: user.last_name,
      email: user.email,
      username: user.username,
      role: user.role,
      avatar_url: user.avatar_url,
      must_change_password: user.must_change_password,
    },
    school: shellSchool,
    disabled: await disabledFeatures(user),
  };
});
