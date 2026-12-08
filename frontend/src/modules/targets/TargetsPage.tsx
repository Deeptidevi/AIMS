import { ModuleFoundationView } from "../../components/ModuleFoundationView";

export default function TargetsPage() {
  return (
    <ModuleFoundationView
      moduleKey="MODULE 4"
      moduleName="Targets"
      summary="Daily stage-based target allocation with single-active-target constraints, revision history, and live Target-vs-Actual achievement calculations."
      plannedFeatures={[
        "Overall & Current Phase progress indicators",
        "Lead Calls, C1, C2, C3, and C4 daily targets & Behind Target alerts",
        "Target Analysis filters (Date From, Date To, Caller, Today, Refresh)",
        "Add/Revise Daily Target with full revision audit history",
      ]}
    />
  );
}
