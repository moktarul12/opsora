"use server";

import { prisma } from "@/lib/db";
import { requireOrg } from "@/lib/session";
import { seedOrganizationDemo } from "@/lib/seed-org";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function completeOnboardingAction(formData: FormData) {
  const { org } = await requireOrg();

  const legalName = String(formData.get("legalName") || org.name).trim();
  const phone = String(formData.get("phone") || "").trim();
  const email = String(formData.get("email") || "").trim();
  const city = String(formData.get("city") || "Bengaluru").trim();
  const description = String(formData.get("description") || "").trim();
  const loadDemo = formData.get("loadDemo") === "on" || formData.get("loadDemo") === "true";
  const areas = String(formData.get("serviceAreas") || "Whitefield, HSR Layout, Koramangala")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  await prisma.businessProfile.upsert({
    where: { organizationId: org.id },
    create: {
      organizationId: org.id,
      legalName,
      phone,
      email,
      city,
      description,
      industry: "cctv_security",
      serviceAreas: JSON.stringify(areas),
    },
    update: {
      legalName,
      phone,
      email,
      city,
      description,
      serviceAreas: JSON.stringify(areas),
    },
  });

  await prisma.organization.update({
    where: { id: org.id },
    data: { name: legalName, onboardingDone: true },
  });

  if (loadDemo) {
    await seedOrganizationDemo(org.id, legalName || "SecureVision CCTV Solutions");
  } else {
    const serviceCount = await prisma.service.count({ where: { organizationId: org.id } });
    if (serviceCount === 0) {
      await prisma.service.createMany({
        data: [
          { organizationId: org.id, name: "CCTV Installation", priceFrom: 15000, category: "installation" },
          { organizationId: org.id, name: "AMC & Maintenance", priceFrom: 4999, category: "service" },
          { organizationId: org.id, name: "Site Inspection", priceFrom: 0, category: "service" },
        ],
      });
    }
  }

  revalidatePath("/");
  redirect("/dashboard");
}
