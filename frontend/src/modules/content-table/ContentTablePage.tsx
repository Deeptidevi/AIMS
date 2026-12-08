import { ModuleFoundationView } from "../../components/ModuleFoundationView";

export default function ContentTablePage() {
  return (
    <ModuleFoundationView
      moduleKey="MODULE 3"
      moduleName="Communication Content Table"
      summary="Versioned communication template library supporting drafts, approval workflows, deactivation, channel/stage filtering, and preserved template history."
      plannedFeatures={[
        "Total Templates, Approved, Draft, and Inactive summary cards",
        "Search, Channel, CRM Stage, Communication Type, Sector & Sub-sector filters",
        "Non-destructive template version history & approval workflow",
        "Template preview and Communication Settings",
      ]}
    />
  );
}
