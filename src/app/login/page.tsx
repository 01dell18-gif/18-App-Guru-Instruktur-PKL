import { getGlobalSchoolBranding } from "@/lib/branding-server";
import { LoginFormClient } from "@/components/LoginFormClient";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const branding = await getGlobalSchoolBranding();
  return <LoginFormClient logoUrl={branding.logoUrl} />;
}
