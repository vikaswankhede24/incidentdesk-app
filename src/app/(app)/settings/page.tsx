import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SettingsPanel } from "@/components/settings-panel";

export default async function SettingsPage() {
  await requireUser();
  const [setting, policies, channels] = await Promise.all([
    prisma.setting.findUnique({ where: { id: "default" } }),
    prisma.escalationPolicy.findMany(),
    prisma.alertChannel.findMany(),
  ]);
  if (!setting) {
    return <p className="text-slate-500">Settings have not been seeded yet.</p>;
  }

  return (
    <div>
      <header className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Team Settings</h1>
        <p className="mt-1 text-sm text-slate-500">
          Configure how your team responds to system incidents.
        </p>
      </header>
      <SettingsPanel
        setting={{
          ...setting,
          zoomDefaultUrl: setting.zoomDefaultUrl,
          slackAuthorizedAt: setting.slackAuthorizedAt.toISOString(),
        }}
        policies={policies}
        channels={channels}
      />
    </div>
  );
}
