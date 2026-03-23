import type { Department } from "@/lib/types";

const routeMap: Record<string, Department> = {
  police: "Police",
  incident: "Police",
  body: "Police",
  invoice: "Finance",
  contract: "Finance",
  payment: "Finance",
  zoning: "Planning",
  permit: "Planning",
  road: "Public Works",
  sewer: "Public Works",
  council: "Clerk",
  minute: "Clerk"
};

export function suggestDepartment(description: string): Department {
  const tokens = description.toLowerCase().split(/\W+/);

  for (const token of tokens) {
    const department = routeMap[token];
    if (department) {
      return department;
    }
  }

  return "Clerk";
}

export function nextApprovalStep(department: Department) {
  return {
    department,
    nextStatus: "department_review",
    finalReviewRole: "Solicitor"
  } as const;
}

export function defaultReviewerForDepartment(department: Department) {
  switch (department) {
    case "Police":
      return "Police Records Officer";
    case "Planning":
      return "Planning Director";
    case "Finance":
      return "Finance Records Clerk";
    case "Public Works":
      return "Public Works Coordinator";
    case "Solicitor":
      return "Solicitor Quinn";
    default:
      return "Clerk of Records";
  }
}
