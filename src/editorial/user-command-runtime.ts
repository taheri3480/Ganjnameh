import {
  mayProceedWithoutClarification,
  requiredApprovalGate,
  type CommandRisk,
  type UserCommandKind,
  type UserCommandPlan,
  type UserCommandRequest,
} from "./user-command-agent";

export type SafeCommandOperation =
  | "prepare_ui_patch"
  | "prepare_article_draft"
  | "prepare_event_draft";

export interface CommandRuntimeResult {
  requestId: string;
  status: "planned" | "needs_clarification" | "blocked";
  operation?: SafeCommandOperation;
  plan?: UserCommandPlan;
  reason?: string;
}

const operationByKind: Partial<Record<UserCommandKind, SafeCommandOperation>> = {
  ui_update: "prepare_ui_patch",
  article_create: "prepare_article_draft",
  article_edit: "prepare_article_draft",
  event_create: "prepare_event_draft",
  event_edit: "prepare_event_draft",
};

/**
 * Deterministic, allow-listed first-stage runtime.
 * It produces a reviewable plan only; no repository writes, model calls,
 * publishing, merges, or arbitrary code execution are performed here.
 */
export function prepareUserCommand(
  request: UserCommandRequest,
  risk: CommandRisk,
): CommandRuntimeResult {
  const operation = operationByKind[request.kind];

  if (!request.id.trim() || !request.instruction.trim()) {
    return {
      requestId: request.id,
      status: "needs_clarification",
      reason: "شناسه و متن دستور باید مشخص باشند.",
    };
  }

  if (!operation) {
    return {
      requestId: request.id,
      status: "blocked",
      reason: "این نوع فرمان هنوز در محدوده مجاز runtime نیست.",
    };
  }

  if (!mayProceedWithoutClarification(request.instruction, request.acceptanceCriteria, risk)) {
    return {
      requestId: request.id,
      status: "needs_clarification",
      reason: "معیار پذیرش روشن نیست یا فرمان در سطح ریسک بالا قرار دارد.",
    };
  }

  const approvalGate = requiredApprovalGate(request.kind, risk);
  const plan: UserCommandPlan = {
    requestId: request.id,
    summary: request.instruction.trim(),
    steps: [
      "بررسی فایل‌ها و محدوده مرتبط با فرمان",
      "تهیه تغییر محدود در شاخه کاری مستقل",
      "اجرای build و آزمون‌های موجود",
      "ارائه diff/PR برای بازبینی انسانی",
    ],
    risk,
    approvalGate,
    affectedPaths: request.targetPaths?.filter((path) => path.startsWith("src/")) ?? [],
    testPlan: ["TypeScript build", "GitHub Actions CI"],
  };

  return { requestId: request.id, status: "planned", operation, plan };
}
