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

const allowedKinds = new Set<string>(Object.keys(operationByKind));
const allowedRisks = new Set<string>(["low", "medium", "high"]);

// Require an ISO-8601 timestamp with an explicit timezone and real calendar
// components; Date.parse alone normalizes some impossible dates (for example,
// February 30) instead of rejecting them.
const ISO_TIMESTAMP = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|([+-])(\d{2}):(\d{2}))$/;

export function isValidSubmittedAt(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = ISO_TIMESTAMP.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);
  const offsetHour = match[10] === undefined ? 0 : Number(match[10]);
  const offsetMinute = match[11] === undefined ? 0 : Number(match[11]);
  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

  return year >= 1
    && month >= 1 && month <= 12
    && day >= 1 && day <= (daysInMonth[month - 1] ?? 0)
    && hour <= 23 && minute <= 59 && second <= 59
    && offsetHour <= 23 && offsetMinute <= 59
    && Number.isFinite(Date.parse(value));
}

/** Reject absolute paths, traversal, alternate separators and paths outside src/. */
export function isAllowedCommandTargetPath(path: unknown): path is string {
  if (typeof path !== "string" || !path.startsWith("src/") || path.includes("\\") || path.includes("\0")) {
    return false;
  }
  const segments = path.split("/");
  return segments.length > 1
    && segments.every((segment) => segment.length > 0 && segment !== "." && segment !== "..");
}

/**
 * Deterministic, allow-listed first-stage runtime.
 * It produces a reviewable plan only; no repository writes, model calls,
 * publishing, merges, or arbitrary code execution are performed here.
 */
export function prepareUserCommand(
  request: UserCommandRequest,
  risk: CommandRisk,
): CommandRuntimeResult {
  const candidate = request as unknown as Record<string, unknown> | null;
  const requestId = typeof candidate?.id === "string" ? candidate.id : "";

  if (!candidate || typeof candidate !== "object") {
    return { requestId: "", status: "blocked", reason: "ساختار فرمان معتبر نیست." };
  }

  if (!requestId.trim() || typeof candidate.instruction !== "string" || !candidate.instruction.trim()) {
    return {
      requestId,
      status: "needs_clarification",
      reason: "شناسه و متن دستور باید مشخص باشند.",
    };
  }

  if (typeof candidate.kind !== "string" || !allowedKinds.has(candidate.kind)) {
    return {
      requestId,
      status: "blocked",
      reason: "این نوع فرمان در فهرست عملیات مجاز نیست.",
    };
  }

  if (!allowedRisks.has(risk)) {
    return { requestId, status: "blocked", reason: "سطح ریسک فرمان معتبر نیست." };
  }

  if (typeof candidate.submittedBy !== "string" || !candidate.submittedBy.trim()
    || !isValidSubmittedAt(candidate.submittedAt)) {
    return { requestId, status: "blocked", reason: "اطلاعات ثبت‌کننده یا زمان ثبت معتبر نیست." };
  }

  if (!Array.isArray(candidate.acceptanceCriteria)
    || !candidate.acceptanceCriteria.every((item) => typeof item === "string")) {
    return { requestId, status: "needs_clarification", reason: "معیارهای پذیرش باید به‌صورت فهرست متنی ارائه شوند." };
  }

  if (candidate.targetPaths !== undefined
    && (!Array.isArray(candidate.targetPaths) || !candidate.targetPaths.every(isAllowedCommandTargetPath))) {
    return { requestId, status: "blocked", reason: "یک یا چند مسیر هدف خارج از محدوده مجاز است." };
  }

  const kind = candidate.kind as UserCommandKind;
  const operation = operationByKind[kind];
  if (!operation) {
    return { requestId, status: "blocked", reason: "برای این نوع فرمان عملیات مجازی تعریف نشده است." };
  }

  const instruction = candidate.instruction as string;
  const acceptanceCriteria = candidate.acceptanceCriteria as string[];
  if (!mayProceedWithoutClarification(instruction, acceptanceCriteria, risk)) {
    return {
      requestId,
      status: "needs_clarification",
      reason: "معیار پذیرش روشن نیست یا فرمان در سطح ریسک بالا قرار دارد.",
    };
  }

  const approvalGate = requiredApprovalGate(kind, risk);
  const plan: UserCommandPlan = {
    requestId,
    summary: instruction.trim(),
    steps: [
      "بررسی فایل‌ها و محدوده مرتبط با فرمان",
      "تهیه تغییر محدود در شاخه کاری مستقل",
      "اجرای build و آزمون‌های موجود",
      "ارائه diff/PR برای بازبینی انسانی",
    ],
    risk,
    approvalGate,
    affectedPaths: (candidate.targetPaths as string[] | undefined) ?? [],
    testPlan: ["TypeScript build", "GitHub Actions CI"],
  };

  return { requestId, status: "planned", operation, plan };
}
