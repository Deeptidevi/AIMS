import { ModuleFoundationView } from "../../components/ModuleFoundationView";

export default function C1ConnectPage() {
  return (
    <ModuleFoundationView
      moduleKey="MODULE 6"
      moduleName="C1 — Connect"
      summary="Initial connection, decision-maker confirmation, and meeting tracking workspace with preserved D1 history."
      plannedFeatures={[
        "C1 Achieved, C1 Worked, Connected, Meetings, Moved to C2 & Conversion cards",
        "Date range, Search, Caller, Call Status, Temperature, Outcome & Meeting filters",
        "Decision-maker confirmation & meeting tracking",
        "Eligibility-validated transition to C2 Clarity",
      ]}
    />
  );
}
