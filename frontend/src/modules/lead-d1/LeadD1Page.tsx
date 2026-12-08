import { ModuleFoundationView } from "../../components/ModuleFoundationView";

export default function LeadD1Page() {
  return (
    <ModuleFoundationView
      moduleKey="MODULE 5"
      moduleName="Lead / D1"
      summary="Initial calling workspace built directly on unified master records, tracking call logs, responses, temperature, follow-ups, and C1 qualification."
      plannedFeatures={[
        "Calls Completed, Answered, Not Answered, Follow-ups, Moved to C1 & Conversion cards",
        "Date, Search, Assigned Caller, Call Status, Temperature & Response filters",
        "Call activity logging, follow-up scheduling & meeting requests",
        "Transactional stage movement to C1 Connect without duplicating records",
      ]}
    />
  );
}
