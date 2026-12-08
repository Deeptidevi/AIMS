import { lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AuthProvider } from "./contexts/AuthContext";
import { AppLayout } from "./layouts/AppLayout";
import { LoginPage } from "./pages/LoginPage";

const DashboardPage = lazy(() => import("./modules/dashboard/DashboardPage"));
const MasterDataPage = lazy(() => import("./modules/master-data/MasterDataPage"));
const ContentTablePage = lazy(() => import("./modules/content-table/ContentTablePage"));
const TargetsPage = lazy(() => import("./modules/targets/TargetsPage"));
const LeadD1Page = lazy(() => import("./modules/lead-d1/LeadD1Page"));
const C1ConnectPage = lazy(() => import("./modules/c1-connect/C1ConnectPage"));
const C2ClarityPage = lazy(() => import("./modules/c2-clarity/C2ClarityPage"));
const C3CollaborationPage = lazy(
  () => import("./modules/c3-collaboration/C3CollaborationPage"),
);
const C4CustomerPage = lazy(() => import("./modules/c4-customer/C4CustomerPage"));
const CallerProfilePage = lazy(() => import("./modules/caller-profile/CallerProfilePage"));
const HrCompanySettingsPage = lazy(() => import("./modules/hr/settings/HrCompanySettingsPage"));
const HrIdCardSettingsPage = lazy(() => import("./modules/hr/settings/HrIdCardSettingsPage"));
const HrOfferTemplateSettingsPage = lazy(
  () => import("./modules/hr/settings/HrOfferTemplateSettingsPage"),
);
const HrOnboardingSettingsPage = lazy(
  () => import("./modules/hr/settings/HrOnboardingSettingsPage"),
);
const HrEmailSettingsPage = lazy(() => import("./modules/hr/settings/HrEmailSettingsPage"));
const HrPermissionsSettingsPage = lazy(
  () => import("./modules/hr/settings/HrPermissionsSettingsPage"),
);
import { HrModuleStatusPage } from "./modules/hr/components/HrModuleStatusPage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});

function PageLoadingFallback() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-aim-teal border-t-transparent" />
    </div>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<PageLoadingFallback />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route
            path="/"
            element={
              <ProtectedRoute requiredPermission={{ resource: "dashboard", action: "read" }}>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/master-data"
            element={
              <ProtectedRoute requiredPermission={{ resource: "master_data", action: "read" }}>
                <MasterDataPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/content-table"
            element={
              <ProtectedRoute requiredPermission={{ resource: "content", action: "read" }}>
                <ContentTablePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/targets"
            element={
              <ProtectedRoute requiredPermission={{ resource: "targets", action: "read" }}>
                <TargetsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/lead-d1"
            element={
              <ProtectedRoute requiredPermission={{ resource: "pipeline_d1", action: "write" }}>
                <LeadD1Page />
              </ProtectedRoute>
            }
          />
          <Route
            path="/c1-connect"
            element={
              <ProtectedRoute requiredPermission={{ resource: "pipeline_c1", action: "write" }}>
                <C1ConnectPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/c2-clarity"
            element={
              <ProtectedRoute requiredPermission={{ resource: "pipeline_c2", action: "write" }}>
                <C2ClarityPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/c3-collaboration"
            element={
              <ProtectedRoute requiredPermission={{ resource: "pipeline_c3", action: "write" }}>
                <C3CollaborationPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/c4-customer"
            element={
              <ProtectedRoute requiredPermission={{ resource: "pipeline_c4", action: "write" }}>
                <C4CustomerPage />
              </ProtectedRoute>
            }
          />
          <Route path="/caller-profile" element={<CallerProfilePage />} />

          {/* HR Overview */}
          <Route
            path="/hr/overview"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:dashboard", action: "read" }}>
                <HrModuleStatusPage
                  group="1. HR Overview"
                  title="HR Dashboard"
                  status="NOT_IMPLEMENTED"
                  description="HR overview metrics and operational summary."
                  requiredCapabilities={[
                    "Real-time PostgreSQL aggregations for open requisitions, active candidates, and employees",
                    "Zero hardcoded metrics or dummy records",
                  ]}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/analytics"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:dashboard", action: "read" }}>
                <HrModuleStatusPage
                  group="1. HR Overview"
                  title="Recruitment Analytics"
                  status="NOT_IMPLEMENTED"
                  description="Recruitment funnel conversion and hiring metrics."
                  requiredCapabilities={[
                    "Stage-by-stage conversion metrics calculated from PostgreSQL",
                    "Date and department filtering",
                  ]}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/pending-activities"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:dashboard", action: "read" }}>
                <HrModuleStatusPage
                  group="1. HR Overview"
                  title="Pending Activities"
                  status="NOT_IMPLEMENTED"
                  description="Pending HR approvals, verifications, and follow-ups."
                  requiredCapabilities={[
                    "Pending offer approvals, document verifications, and scheduled interviews",
                  ]}
                />
              </ProtectedRoute>
            }
          />

          {/* Recruitment Management */}
          <Route
            path="/hr/recruitment/job-requirements"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:jobs", action: "read" }}>
                <HrModuleStatusPage
                  group="2. Recruitment Management"
                  title="Job Requirements"
                  status="NOT_IMPLEMENTED"
                  description="Open requisitions and headcount approvals."
                  requiredCapabilities={["Create, edit, and approve job requisitions in PostgreSQL"]}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/recruitment/job-descriptions"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:jobs", action: "read" }}>
                <HrModuleStatusPage
                  group="2. Recruitment Management"
                  title="Job Descriptions"
                  status="NOT_IMPLEMENTED"
                  description="Role descriptions and JD versioning."
                  requiredCapabilities={["JD creation, versioning, and linkage to job requirements"]}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/recruitment/candidates"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:candidates", action: "read" }}>
                <HrModuleStatusPage
                  group="2. Recruitment Management"
                  title="Candidate Database"
                  status="NOT_IMPLEMENTED"
                  description="Candidate profiles, resumes, and bulk imports."
                  requiredCapabilities={["Candidate CRUD, duplicate detection, and resume storage"]}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/recruitment/pipeline"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:candidates", action: "read" }}>
                <HrModuleStatusPage
                  group="2. Recruitment Management"
                  title="Recruitment Pipeline"
                  status="NOT_IMPLEMENTED"
                  description="Stage-by-stage candidate progression."
                  requiredCapabilities={["Validated stage transitions with audit logging"]}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/recruitment/communication"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:candidates", action: "read" }}>
                <HrModuleStatusPage
                  group="2. Recruitment Management"
                  title="Candidate Communication"
                  status="NOT_IMPLEMENTED"
                  description="Email outreach and candidate communication logs."
                  requiredCapabilities={["Gmail OAuth email sending and communication history"]}
                />
              </ProtectedRoute>
            }
          />

          {/* Assessment & Interviews */}
          <Route
            path="/hr/assessments/ppt-rounds"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:interviews", action: "read" }}>
                <HrModuleStatusPage
                  group="3. Assessment & Interviews"
                  title="PPT Rounds"
                  status="NOT_IMPLEMENTED"
                  description="PPT round scheduling and rubric evaluation."
                  requiredCapabilities={["Schedule PPT rounds and score against configured rubric"]}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/assessments/interviews"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:interviews", action: "read" }}>
                <HrModuleStatusPage
                  group="3. Assessment & Interviews"
                  title="Interview Scheduling"
                  status="NOT_IMPLEMENTED"
                  description="Panel scheduling and interview calendar."
                  requiredCapabilities={["Schedule interviews with panel assignment"]}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/assessments/feedback"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:interviews", action: "read" }}>
                <HrModuleStatusPage
                  group="3. Assessment & Interviews"
                  title="Interview Feedback"
                  status="NOT_IMPLEMENTED"
                  description="Structured interviewer scorecards and notes."
                  requiredCapabilities={["Submit and review interview scorecards"]}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/assessments/selection"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:interviews", action: "read" }}>
                <HrModuleStatusPage
                  group="3. Assessment & Interviews"
                  title="Selection Decisions"
                  status="NOT_IMPLEMENTED"
                  description="Final selection approvals and hold/reject decisions."
                  requiredCapabilities={["Record final selection decisions with audit trail"]}
                />
              </ProtectedRoute>
            }
          />

          {/* Offers & Documentation */}
          <Route
            path="/hr/offers/letters"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:offers", action: "read" }}>
                <HrModuleStatusPage
                  group="4. Offers & Documentation"
                  title="Offer Letters"
                  status="NOT_IMPLEMENTED"
                  description="Generate and issue candidate offer letters."
                  requiredCapabilities={["Generate offer PDFs from approved templates"]}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/offers/approvals"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:offers", action: "read" }}>
                <HrModuleStatusPage
                  group="4. Offers & Documentation"
                  title="Offer Approvals"
                  status="NOT_IMPLEMENTED"
                  description="Review and approve pending offer letters."
                  requiredCapabilities={["Role-gated offer approval workflow"]}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/offers/documents"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:documents", action: "read" }}>
                <HrModuleStatusPage
                  group="4. Offers & Documentation"
                  title="Candidate Documents"
                  status="NOT_IMPLEMENTED"
                  description="Pre-joining KYC and educational document uploads."
                  requiredCapabilities={["Secure private storage upload and download"]}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/offers/verification"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:documents", action: "read" }}>
                <HrModuleStatusPage
                  group="4. Offers & Documentation"
                  title="Document Verification"
                  status="NOT_IMPLEMENTED"
                  description="Verify or reject submitted candidate documents."
                  requiredCapabilities={["Document verification status and audit logging"]}
                />
              </ProtectedRoute>
            }
          />

          {/* Employee Onboarding */}
          <Route
            path="/hr/onboarding/joining"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:onboarding", action: "read" }}>
                <HrModuleStatusPage
                  group="5. Employee Onboarding"
                  title="Joining Management"
                  status="NOT_IMPLEMENTED"
                  description="Track joining dates and pre-boarding readiness."
                  requiredCapabilities={["Joining status tracking and readiness checks"]}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/onboarding/handover"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:onboarding", action: "read" }}>
                <HrModuleStatusPage
                  group="5. Employee Onboarding"
                  title="Handover Checklist"
                  status="NOT_IMPLEMENTED"
                  description="IT, payroll, and compliance handover tasks."
                  requiredCapabilities={["Checklist execution based on configured onboarding template"]}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/onboarding/activation"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:onboarding", action: "read" }}>
                <HrModuleStatusPage
                  group="5. Employee Onboarding"
                  title="Employee Activation"
                  status="NOT_IMPLEMENTED"
                  description="Convert joined candidates into active employees."
                  requiredCapabilities={["Transactional employee record creation and ID assignment"]}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/onboarding/training"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:onboarding", action: "read" }}>
                <HrModuleStatusPage
                  group="5. Employee Onboarding"
                  title="Training Management"
                  status="NOT_IMPLEMENTED"
                  description="Assign and track mandatory onboarding training."
                  requiredCapabilities={["Training assignment and completion tracking"]}
                />
              </ProtectedRoute>
            }
          />

          {/* Employee Management */}
          <Route
            path="/hr/employees/directory"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:employees", action: "read" }}>
                <HrModuleStatusPage
                  group="6. Employee Management"
                  title="Employee Directory"
                  status="NOT_IMPLEMENTED"
                  description="Searchable directory of active employees."
                  requiredCapabilities={["Paginated, searchable directory backed by PostgreSQL"]}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/employees/profiles"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:employees", action: "read" }}>
                <HrModuleStatusPage
                  group="6. Employee Management"
                  title="Employee Profiles"
                  status="NOT_IMPLEMENTED"
                  description="Detailed employee records and employment history."
                  requiredCapabilities={["View and update authorized employee profile fields"]}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/employees/documents"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:employees", action: "read" }}>
                <HrModuleStatusPage
                  group="6. Employee Management"
                  title="Employee Documents"
                  status="NOT_IMPLEMENTED"
                  description="Employee document vault and compliance files."
                  requiredCapabilities={["Private document storage and access audit logging"]}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/employees/attendance"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:employees", action: "read" }}>
                <HrModuleStatusPage
                  group="6. Employee Management"
                  title="Attendance"
                  status="NOT_IMPLEMENTED"
                  description="Employee attendance logs and check-in/out records."
                  requiredCapabilities={["Check-in/out records with server-side validation"]}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/employees/geofencing"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:employees", action: "read" }}>
                <HrModuleStatusPage
                  group="6. Employee Management"
                  title="Geofencing"
                  status="NOT_IMPLEMENTED"
                  description="Authorized work zones and GPS verification."
                  requiredCapabilities={["Configurable geofence zones and location validation"]}
                />
              </ProtectedRoute>
            }
          />

          {/* Employee Identity */}
          <Route
            path="/hr/identity/designer"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:idcards", action: "manage" }}>
                <HrModuleStatusPage
                  group="7. Employee Identity"
                  title="ID Card Designer"
                  status="PARTIALLY_IMPLEMENTED"
                  description="Front and back ID card layout and branding preview."
                  requiredCapabilities={[
                    "Front-side and back-side live preview using company branding and logo",
                    "Pending Step 5 end-to-end ID card implementation",
                  ]}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/identity/generate"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:idcards", action: "manage" }}>
                <HrModuleStatusPage
                  group="7. Employee Identity"
                  title="Generate ID Cards"
                  status="NOT_IMPLEMENTED"
                  description="Generate, download, and print employee ID cards."
                  requiredCapabilities={["Server-side PDF/PNG generation with QR token"]}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/identity/issued"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:idcards", action: "manage" }}>
                <HrModuleStatusPage
                  group="7. Employee Identity"
                  title="Issued ID Cards"
                  status="NOT_IMPLEMENTED"
                  description="Manage issued, regenerated, and revoked ID cards."
                  requiredCapabilities={["List issued cards, regenerate, and revoke transactionally"]}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/identity/verify"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:idcards", action: "manage" }}>
                <HrModuleStatusPage
                  group="7. Employee Identity"
                  title="QR Verification"
                  status="NOT_IMPLEMENTED"
                  description="Verify employee ID card authenticity via QR token."
                  requiredCapabilities={["Public QR verification endpoint exposing non-sensitive info"]}
                />
              </ProtectedRoute>
            }
          />

          {/* HR Administration (6 Dedicated Settings Routes) */}
          <Route
            path="/hr/settings"
            element={<Navigate to="/hr/settings/company" replace />}
          />
          <Route
            path="/hr/settings/company"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:settings", action: "manage" }}>
                <HrCompanySettingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/settings/id-card"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:settings", action: "manage" }}>
                <HrIdCardSettingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/settings/offer-templates"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:settings", action: "manage" }}>
                <HrOfferTemplateSettingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/settings/onboarding"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:settings", action: "manage" }}>
                <HrOnboardingSettingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/settings/email"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:settings", action: "manage" }}>
                <HrEmailSettingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/settings/permissions"
            element={
              <ProtectedRoute requiredPermission={{ resource: "hr:settings", action: "manage" }}>
                <HrPermissionsSettingsPage />
              </ProtectedRoute>
            }
          />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
