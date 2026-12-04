import { prisma } from "@/lib/db";
import { decryptSecret } from "@/lib/crypto";
import { demoCompletion } from "@/lib/ai/demo";
import type { AgentKey } from "@/lib/agents";

type RunOptions = {
  organizationId: string;
  agent: AgentKey;
  prompt: string;
  businessName?: string;
};

async function callOpenAI(apiKey: string, model: string, prompt: string) {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: "system",
          content:
            "You are Opsora, an AI business operating system for Indian SMBs, especially CCTV/security companies in Bengaluru. Be concrete, actionable, and concise.",
        },
        { role: "user", content: prompt },
      ],
      temperature: 0.6,
    }),
  });
  if (!res.ok) throw new Error(`OpenAI error ${res.status}`);
  const data = await res.json();
  return {
    text: data.choices?.[0]?.message?.content || "No response",
    tokens: data.usage?.total_tokens || 0,
    costInr: ((data.usage?.total_tokens || 0) / 1000) * 0.15,
    provider: "openai",
    model,
  };
}

async function callAnthropic(apiKey: string, model: string, prompt: string) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      max_tokens: 800,
      messages: [{ role: "user", content: prompt }],
      system:
        "You are Opsora, an AI business OS for Indian SMB CCTV companies. Be concrete and actionable.",
    }),
  });
  if (!res.ok) throw new Error(`Anthropic error ${res.status}`);
  const data = await res.json();
  const text = data.content?.[0]?.text || "No response";
  const tokens = (data.usage?.input_tokens || 0) + (data.usage?.output_tokens || 0);
  return {
    text,
    tokens,
    costInr: (tokens / 1000) * 0.2,
    provider: "anthropic",
    model,
  };
}

async function callOpenRouter(apiKey: string, model: string, prompt: string) {
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: "system",
          content: "You are Opsora, AI business OS for Indian CCTV SMBs. Be actionable.",
        },
        { role: "user", content: prompt },
      ],
    }),
  });
  if (!res.ok) throw new Error(`OpenRouter error ${res.status}`);
  const data = await res.json();
  return {
    text: data.choices?.[0]?.message?.content || "No response",
    tokens: data.usage?.total_tokens || 0,
    costInr: ((data.usage?.total_tokens || 0) / 1000) * 0.12,
    provider: "openrouter",
    model,
  };
}

async function callGemini(apiKey: string, model: string, prompt: string) {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    }
  );
  if (!res.ok) throw new Error(`Gemini error ${res.status}`);
  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "No response";
  return { text, tokens: 120, costInr: 0.05, provider: "google", model };
}

async function callGroq(apiKey: string, model: string, prompt: string) {
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: "You are Opsora for Indian CCTV SMBs." },
        { role: "user", content: prompt },
      ],
    }),
  });
  if (!res.ok) throw new Error(`Groq error ${res.status}`);
  const data = await res.json();
  return {
    text: data.choices?.[0]?.message?.content || "No response",
    tokens: data.usage?.total_tokens || 0,
    costInr: 0.02,
    provider: "groq",
    model,
  };
}

export async function runAgent(options: RunOptions) {
  const org = await prisma.organization.findUnique({
    where: { id: options.organizationId },
    include: {
      llmCredentials: true,
      agentPrefs: true,
      businessProfile: true,
    },
  });

  if (!org) throw new Error("Organization not found");
  if (org.emergencyStop) {
    return {
      text: "Emergency stop is enabled. AI agents are paused until you disable it in Settings.",
      tokens: 0,
      costInr: 0,
      mode: "stopped" as const,
      provider: null,
      model: null,
    };
  }

  const businessName =
    options.businessName ||
    org.businessProfile?.legalName ||
    org.name;

  const pref = org.agentPrefs.find((p) => p.agentKey === options.agent);
  const preferredProvider =
    pref?.provider || org.defaultLlmProvider || org.llmCredentials.find((c) => c.isDefault)?.provider;

  const credential =
    org.llmCredentials.find((c) => c.provider === preferredProvider) ||
    org.llmCredentials[0];

  let result = {
    text: "",
    tokens: 0,
    costInr: 0,
    mode: "demo" as "demo" | "live" | "stopped",
    provider: null as string | null,
    model: null as string | null,
  };

  if (credential) {
    try {
      const apiKey = decryptSecret(credential.encryptedKey);
      const model =
        pref?.model ||
        (credential.provider === "openai"
          ? "gpt-4o-mini"
          : credential.provider === "anthropic"
            ? "claude-haiku-4-5"
            : credential.provider === "google"
              ? "gemini-2.0-flash"
              : credential.provider === "groq"
                ? "llama-3.3-70b-versatile"
                : "openrouter/auto");

      const live =
        credential.provider === "openai"
          ? await callOpenAI(apiKey, model, options.prompt)
          : credential.provider === "anthropic"
            ? await callAnthropic(apiKey, model, options.prompt)
            : credential.provider === "google"
              ? await callGemini(apiKey, model, options.prompt)
              : credential.provider === "groq"
                ? await callGroq(apiKey, model, options.prompt)
                : await callOpenRouter(apiKey, model, options.prompt);

      result = { ...live, mode: "live" };
    } catch (err) {
      const demo = demoCompletion(options.agent, options.prompt, businessName);
      result = {
        ...demo,
        mode: "demo",
        provider: credential.provider,
        model: null,
        text: `${demo.text}\n\n(Live provider failed: ${err instanceof Error ? err.message : "unknown"}. Showing demo draft.)`,
      };
    }
  } else {
    const demo = demoCompletion(options.agent, options.prompt, businessName);
    result = { ...demo, mode: "demo", provider: null, model: null };
  }

  await prisma.agentRun.create({
    data: {
      organizationId: org.id,
      agentKey: options.agent,
      status: "IDLE",
      summary: result.text.slice(0, 240),
      input: options.prompt.slice(0, 500),
      output: result.text,
      tokensUsed: result.tokens,
      costInr: result.costInr,
    },
  });

  if (result.costInr > 0 || result.tokens > 0) {
    await prisma.usageRecord.create({
      data: {
        organizationId: org.id,
        kind: `agent:${options.agent}`,
        units: result.tokens || 1,
        costInr: result.costInr,
        meta: JSON.stringify({ mode: result.mode, provider: result.provider }),
      },
    });
  }

  return result;
}
