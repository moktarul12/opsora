import { requireOnboarded } from "@/lib/session";
import { LLM_PROVIDERS, CHANNELS, AGENTS } from "@/lib/agents";
import {
  saveLlmKeyAction,
  disconnectLlmAction,
  toggleIntegrationAction,
  saveSafetyAction,
  saveAgentPrefAction,
  updateProfileAction,
} from "@/lib/actions/settings-actions";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default async function SettingsPage() {
  const { org } = await requireOnboarded();
  const profile = org.businessProfile;
  const connected = new Set(org.llmCredentials.map((c) => c.provider));
  const integrations = new Map(org.integrations.map((i) => [i.provider, i]));

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm uppercase tracking-[0.2em] text-[var(--steel)]">Settings</p>
        <h1 className="mt-1 font-display text-4xl">Business · AI · channels</h1>
        <p className="mt-2 text-white/60">
          Free plan works with bring-your-own LLM keys. Connect every provider you use.
        </p>
      </div>

      <section className="panel rounded-xl p-6">
        <h2 className="font-display text-2xl">AI providers (BYOK)</h2>
        <p className="mt-2 text-sm text-white/55">
          Keys are encrypted at rest. We only show a hint after saving.
        </p>
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          {LLM_PROVIDERS.map((provider) => {
            const cred = org.llmCredentials.find((c) => c.provider === provider.id);
            return (
              <div key={provider.id} className="rounded-lg border border-white/8 bg-black/20 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-medium">{provider.name}</div>
                    <p className="mt-1 text-xs text-white/50">{provider.description}</p>
                  </div>
                  <Badge tone={cred ? "success" : "default"}>
                    {cred ? `Connected · ${cred.keyHint}` : "Not connected"}
                  </Badge>
                </div>
                <form action={saveLlmKeyAction} className="mt-4 space-y-3">
                  <input type="hidden" name="provider" value={provider.id} />
                  <Input
                    name="apiKey"
                    type="password"
                    placeholder={cred ? "Paste new key to rotate" : "Paste API key"}
                    required
                  />
                  <label className="flex items-center gap-2 text-xs text-white/60">
                    <input type="checkbox" name="makeDefault" /> Make default provider
                  </label>
                  <div className="flex gap-2">
                    <Button type="submit" size="sm">
                      {cred ? "Update key" : "Connect"}
                    </Button>
                  </div>
                </form>
                {cred && (
                  <form action={disconnectLlmAction} className="mt-2">
                    <input type="hidden" name="provider" value={provider.id} />
                    <Button type="submit" size="sm" variant="ghost">
                      Disconnect
                    </Button>
                  </form>
                )}
                <p className="mt-3 text-[11px] text-white/35">
                  Models: {provider.models.join(", ")}
                </p>
              </div>
            );
          })}
        </div>
        {connected.size === 0 && (
          <p className="mt-4 text-sm text-[var(--signal)]">
            No keys yet — Opsora will use rich demo AI until you connect a provider.
          </p>
        )}
      </section>

      <section className="panel rounded-xl p-6">
        <h2 className="font-display text-2xl">Per-agent model preferences</h2>
        <div className="mt-4 space-y-3">
          {AGENTS.filter((a) => !("phase2" in a && a.phase2)).map((agent) => {
            const pref = org.agentPrefs.find((p) => p.agentKey === agent.key);
            return (
              <form
                key={agent.key}
                action={saveAgentPrefAction}
                className="grid gap-2 rounded-md border border-white/8 p-3 md:grid-cols-[1fr_160px_180px_auto] md:items-center"
              >
                <input type="hidden" name="agentKey" value={agent.key} />
                <div>
                  <div className="text-sm font-medium">{agent.name}</div>
                  <div className="text-xs text-white/45">{agent.role}</div>
                </div>
                <select
                  name="provider"
                  defaultValue={pref?.provider || ""}
                  className="rounded-md border border-white/10 bg-[var(--panel)] px-2 py-2 text-sm"
                >
                  <option value="">Default provider</option>
                  {LLM_PROVIDERS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <Input name="model" placeholder="Optional model id" defaultValue={pref?.model || ""} />
                <Button type="submit" size="sm" variant="secondary">
                  Save
                </Button>
              </form>
            );
          })}
        </div>
      </section>

      <section className="panel rounded-xl p-6">
        <h2 className="font-display text-2xl">Channels</h2>
        <p className="mt-2 text-sm text-white/55">
          Facebook & LinkedIn have full studios. Other channels use connection states until OAuth
          app review.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CHANNELS.map((ch) => {
            const row = integrations.get(ch.id);
            const connectedCh = row?.status === "CONNECTED";
            const phase2 = "phase2" in ch && ch.phase2;
            const studioHref =
              ch.id === "facebook" ? "/facebook" : ch.id === "linkedin" ? "/linkedin" : ch.id === "gmail" || ch.id === "outlook" ? "/email" : null;
            return (
              <div key={ch.id} className="rounded-lg border border-white/8 p-4">
                <div className="flex items-center justify-between">
                  <div className="font-medium">{ch.name}</div>
                  <Badge tone={phase2 ? "default" : connectedCh ? "success" : "default"}>
                    {phase2 ? "Phase 2" : connectedCh ? "Connected" : "Off"}
                  </Badge>
                </div>
                {row?.accountLabel && (
                  <p className="mt-1 text-xs text-white/45">{row.accountLabel}</p>
                )}
                {studioHref ? (
                  <a href={studioHref} className="mt-3 inline-block text-sm text-[var(--signal)]">
                    {ch.id === "gmail" || ch.id === "outlook" ? "Connect real email →" : `Open ${ch.name} studio →`}
                  </a>
                ) : (
                  !phase2 && (
                    <form action={toggleIntegrationAction} className="mt-3">
                      <input type="hidden" name="provider" value={ch.id} />
                      <Button type="submit" size="sm" variant="secondary">
                        {connectedCh ? "Disconnect" : "Connect (demo)"}
                      </Button>
                    </form>
                  )
                )}
              </div>
            );
          })}
        </div>
        <a href="/social" className="mt-4 inline-block text-sm text-[var(--signal)]">
          Open Social HQ →
        </a>
      </section>

      <section className="panel rounded-xl p-6">
        <h2 className="font-display text-2xl">Business profile & brand kit</h2>
        <form action={updateProfileAction} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs text-white/55">Legal name</label>
            <Input name="legalName" defaultValue={profile?.legalName || org.name} />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs text-white/55">Tagline</label>
            <Input name="tagline" defaultValue={profile?.tagline || ""} />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs text-white/55">Description</label>
            <Textarea name="description" defaultValue={profile?.description || ""} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-white/55">Phone</label>
            <Input name="phone" defaultValue={profile?.phone || ""} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-white/55">Email</label>
            <Input name="email" defaultValue={profile?.email || ""} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-white/55">Website</label>
            <Input name="website" defaultValue={profile?.website || ""} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-white/55">Opening hours</label>
            <Input name="hours" defaultValue={profile?.hours || ""} placeholder="Mon–Sat 9am–7pm" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs text-white/55">Address (printed on flyers)</label>
            <Input name="address" defaultValue={profile?.address || ""} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-white/55">Brand primary</label>
            <Input name="brandPrimary" defaultValue={profile?.brandPrimary || "#C4A35A"} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-white/55">Brand secondary</label>
            <Input name="brandSecondary" defaultValue={profile?.brandSecondary || "#0B1C24"} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-white/55">Brand accent</label>
            <Input name="brandAccent" defaultValue={profile?.brandAccent || "#5B8FA8"} />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit">Save profile</Button>
          </div>
        </form>
      </section>

      <section className="panel rounded-xl p-6">
        <h2 className="font-display text-2xl">Approvals & safety</h2>
        <form action={saveSafetyAction} className="mt-4 space-y-4">
          <label className="flex items-center gap-3 text-sm">
            <input
              type="checkbox"
              name="requireApproval"
              defaultChecked={org.requireApproval}
            />
            Require owner approval before send / publish
          </label>
          <label className="flex items-center gap-3 text-sm text-red-200">
            <input type="checkbox" name="emergencyStop" defaultChecked={org.emergencyStop} />
            Emergency stop — pause all AI agents
          </label>
          <Button type="submit" variant="secondary">
            Save safety settings
          </Button>
        </form>
      </section>
    </div>
  );
}
