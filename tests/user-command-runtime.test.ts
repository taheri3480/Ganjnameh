import { describe, expect, it } from "vitest";
import { prepareUserCommand, isAllowedCommandTargetPath, isValidSubmittedAt } from "../src/editorial/user-command-runtime";
import type { UserCommandRequest } from "../src/editorial/user-command-agent";

const validRequest: UserCommandRequest = {
  id: "cmd-001",
  instruction: "اصلاح فاصله کارت‌های صفحه اصلی",
  kind: "ui_update",
  submittedBy: "user",
  submittedAt: "2026-12-22T10:00:00.000Z",
  targetPaths: ["src/App.tsx", "src/styles.css"],
  acceptanceCriteria: ["نمایش در موبایل بدون اسکرول افقی"],
};

describe("user-command runtime", () => {
  it("plans a clear low-risk UI change using only allowed source paths", () => {
    const result = prepareUserCommand(validRequest, "low");
    expect(result.status).toBe("planned");
    expect(result.operation).toBe("prepare_ui_patch");
    expect(result.plan?.approvalGate).toBe("none");
    expect(result.plan?.affectedPaths).toEqual(["src/App.tsx", "src/styles.css"]);
  });

  it("keeps article and event work behind human review", () => {
    const result = prepareUserCommand({ ...validRequest, kind: "article_create" }, "low");
    expect(result.status).toBe("planned");
    expect(result.operation).toBe("prepare_article_draft");
    expect(result.plan?.approvalGate).toBe("human_review");
  });

  it("does not proceed with high-risk commands", () => {
    const result = prepareUserCommand(validRequest, "high");
    expect(result.status).toBe("needs_clarification");
    expect(result.plan).toBeUndefined();
  });

  it("blocks unknown and currently unsupported command kinds", () => {
    const unknown = prepareUserCommand({ ...validRequest, kind: "shell_exec" } as unknown as UserCommandRequest, "low");
    const unsupported = prepareUserCommand({ ...validRequest, kind: "feature_change" }, "low");
    expect(unknown.status).toBe("blocked");
    expect(unsupported.status).toBe("blocked");
  });

  it("blocks the whole request if any target path attempts traversal or escapes src", () => {
    for (const path of ["src/../../secrets", "src\\\\App.tsx", "/src/App.tsx", "docs/notes.md", "src/./App.tsx"]) {
      const result = prepareUserCommand({ ...validRequest, targetPaths: ["src/App.tsx", path] }, "low");
      expect(result.status, path).toBe("blocked");
    }
  });

  it("accepts only normalized relative paths within src", () => {
    expect(isAllowedCommandTargetPath("src/editorial/workflow.ts")).toBe(true);
    expect(isAllowedCommandTargetPath("src/../package.json")).toBe(false);
    expect(isAllowedCommandTargetPath("src//App.tsx")).toBe(false);
    expect(isAllowedCommandTargetPath("../src/App.tsx")).toBe(false);
  });

  it("requires valid submitter metadata and a string acceptance-criteria list", () => {
    const missingSubmitter = prepareUserCommand({ ...validRequest, submittedBy: " " }, "low");
    const invalidCriteria = prepareUserCommand({ ...validRequest, acceptanceCriteria: [null] } as unknown as UserCommandRequest, "low");
    expect(missingSubmitter.status).toBe("blocked");
    expect(invalidCriteria.status).toBe("needs_clarification");
  });

  it("blocks malformed runtime input without throwing", () => {
    expect(prepareUserCommand(null as unknown as UserCommandRequest, "low").status).toBe("blocked");
  });

  it("requires an ISO timestamp with timezone, not ambiguous date-only input", () => {
    expect(isValidSubmittedAt("2026-12-22T10:00:00.000Z")).toBe(true);
    expect(isValidSubmittedAt("2026-12-22T10:00:00+03:30")).toBe(true);
    expect(isValidSubmittedAt("2026-12-22")).toBe(false);
    expect(isValidSubmittedAt("December 22, 2026")).toBe(false);
    expect(isValidSubmittedAt("2026-13-22T10:00:00Z")).toBe(false);
    expect(isValidSubmittedAt("2026-02-30T10:00:00Z")).toBe(false);
    expect(isValidSubmittedAt("2025-02-29T10:00:00Z")).toBe(false);
    expect(isValidSubmittedAt("2024-02-29T10:00:00Z")).toBe(true);
    expect(isValidSubmittedAt("2026-12-22T24:00:00Z")).toBe(false);
    expect(isValidSubmittedAt("2026-12-22T10:60:00Z")).toBe(false);
    expect(isValidSubmittedAt("2026-12-22T10:00:00+24:00")).toBe(false);
    expect(prepareUserCommand({ ...validRequest, submittedAt: "2026-12-22" }, "low").status).toBe("blocked");
  });

  it("applies Gregorian leap-year century rules", () => {
    expect(isValidSubmittedAt("1900-02-29T10:00:00Z")).toBe(false);
    expect(isValidSubmittedAt("2000-02-29T10:00:00Z")).toBe(true);
    expect(isValidSubmittedAt("2100-02-29T10:00:00Z")).toBe(false);
    expect(isValidSubmittedAt("2400-02-29T10:00:00Z")).toBe(true);
  });
});
