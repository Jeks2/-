import { z } from "zod";
import { NextResponse } from "next/server";
import { requireAllowedUser } from "@/lib/auth";
import { getProvider } from "@/lib/providers";
import { createAdminClient } from "@/lib/supabase/admin";

const Body = z.object({
  projectId: z.string().min(1), nodeId: z.string().min(1),
  kind: z.enum(["textInput", "scriptWriter", "storyboard", "styleGuide", "imagePrompt", "imageGeneration", "imageToVideo", "output", "costEstimate", "note"]),
  label: z.string().min(1).max(120), provider: z.string().optional(), model: z.string().optional(), input: z.string().max(120000),
  estimatedCost: z.number().nonnegative().max(100), confirmed: z.boolean().default(false),
});

export async function POST(request: Request) {
  const auth = await requireAllowedUser();
  if (!auth.allowed) return NextResponse.json({ error: auth.reason }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "请求参数无效", details: parsed.error.flatten() }, { status: 400 });
  const body = parsed.data;
  const model = body.model ?? process.env.DEFAULT_TEXT_MODEL ?? "gpt-5.6-luna";
  const provider = getProvider(body.provider, body.kind);
  const estimatedCost = Math.max(body.estimatedCost, provider.estimate({ kind: body.kind, model, input: body.input }));
  const maxRun = Number(process.env.MAX_COST_PER_RUN_USD ?? 2);
  const maxDay = Number(process.env.MAX_COST_PER_DAY_USD ?? 10);
  const admin = createAdminClient();

  if ((body.kind === "imageToVideo" || estimatedCost > maxRun) && !body.confirmed) return NextResponse.json({ error: "需要确认高成本调用", estimatedCost, requiresConfirmation: true }, { status: 409 });

  if (admin && auth.userId !== "demo-user") {
    const start = new Date(); start.setHours(0, 0, 0, 0);
    const { data } = await admin.from("model_calls").select("actual_cost,estimated_cost,runs!inner(user_id)").gte("created_at", start.toISOString()).eq("runs.user_id", auth.userId);
    const today = (data ?? []).reduce((sum, row) => sum + Number(row.actual_cost ?? row.estimated_cost ?? 0), 0);
    if (today + estimatedCost > maxDay) return NextResponse.json({ error: `今日预算上限 $${maxDay.toFixed(2)} 已达到`, todayCost: today }, { status: 429 });
  }

  let runId: string | null = null;
  if (admin && auth.userId !== "demo-user") {
    const { data } = await admin.from("runs").insert({ project_id: body.projectId, user_id: auth.userId, status: "running", input_json: { nodeId: body.nodeId, input: body.input }, total_estimated_cost: estimatedCost }).select("id").single();
    runId = data?.id ?? null;
  }

  try {
    const result = await provider.execute({ kind: body.kind, model, input: body.input });
    if (admin && runId) {
      await Promise.all([
        admin.from("model_calls").insert({ run_id: runId, provider: provider.id, model, input_json: { input: body.input }, output_json: { output: result.output, meta: result.raw }, estimated_cost: estimatedCost, actual_cost: result.actualCost, status: "completed" }),
        admin.from("runs").update({ status: "completed", output_json: { output: result.output }, total_actual_cost: result.actualCost, completed_at: new Date().toISOString() }).eq("id", runId),
      ]);
    }
    return NextResponse.json({ output: result.output, provider: provider.id, model, estimatedCost, actualCost: result.actualCost });
  } catch (error) {
    const message = error instanceof Error ? error.message : "模型调用失败";
    if (admin && runId) await Promise.all([admin.from("model_calls").insert({ run_id: runId, provider: provider.id, model, input_json: { input: body.input }, estimated_cost: estimatedCost, status: "failed", error_message: message }), admin.from("runs").update({ status: "failed", completed_at: new Date().toISOString() }).eq("id", runId)]);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
