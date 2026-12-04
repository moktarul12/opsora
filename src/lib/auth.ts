import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import type { Plan } from "@prisma/client";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
      organizationId: string;
      plan: Plan;
      onboardingDone: boolean;
    };
  }
  interface User {
    organizationId: string;
    plan: Plan;
    onboardingDone: boolean;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = String(credentials?.email || "").toLowerCase().trim();
        const password = String(credentials?.password || "");
        if (!email || !password) return null;

        const user = await prisma.user.findUnique({
          where: { email },
          include: { organization: true },
        });
        if (!user) return null;

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          organizationId: user.organizationId,
          plan: user.organization.plan,
          onboardingDone: user.organization.onboardingDone,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      const t = token as typeof token & {
        id?: string;
        organizationId?: string;
        plan?: Plan;
        onboardingDone?: boolean;
      };
      if (user) {
        t.id = user.id;
        t.organizationId = user.organizationId;
        t.plan = user.plan;
        t.onboardingDone = user.onboardingDone;
      }
      if (trigger === "update" && session) {
        if (session.onboardingDone !== undefined) {
          t.onboardingDone = session.onboardingDone;
        }
        if (session.plan) t.plan = session.plan;
      }
      // Avoid Prisma in the JWT path — middleware runs on Edge and cannot use it.
      return t;
    },
    async session({ session, token }) {
      const t = token as typeof token & {
        id?: string;
        organizationId?: string;
        plan?: Plan;
        onboardingDone?: boolean;
      };
      if (session.user) {
        session.user.id = t.id as string;
        session.user.organizationId = t.organizationId as string;
        session.user.plan = t.plan || "FREE";
        session.user.onboardingDone = Boolean(t.onboardingDone);
      }
      return session;
    },
  },
});
