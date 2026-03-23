import { RedactionStudio } from "@/components/redaction-studio";
import { WorkflowBoard } from "@/components/workflow-board";

export function StaffDashboard() {
  return (
    <div className="stack">
      <WorkflowBoard />
      <RedactionStudio />
    </div>
  );
}
