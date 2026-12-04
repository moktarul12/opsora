import { prisma } from "@/lib/db";
import { verifyUnsubscribe } from "@/lib/email/transport";
import { UnsubscribeButton } from "@/components/flyers/unsubscribe-button";

export const dynamic = "force-dynamic";

export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams;
  const v = t ? verifyUnsubscribe(t) : null;
  const org = v ? await prisma.organization.findUnique({ where: { id: v.orgId }, select: { name: true } }) : null;

  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-100 px-4 text-neutral-900">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl">
        {v && org ? (
          <>
            <h1 className="font-display text-2xl">Unsubscribe</h1>
            <p className="mt-3 text-sm leading-relaxed text-neutral-600">
              Stop receiving emails from <strong>{org.name}</strong> at <strong>{v.email}</strong>?
            </p>
            <div className="mt-6">
              <UnsubscribeButton token={t!} business={org.name} />
            </div>
          </>
        ) : (
          <>
            <h1 className="font-display text-2xl">This link is not valid</h1>
            <p className="mt-3 text-sm text-neutral-600">It may have been copied incompletely. Reply to the email and ask to be removed instead.</p>
          </>
        )}
      </div>
    </main>
  );
}
