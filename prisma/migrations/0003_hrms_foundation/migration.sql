-- CreateEnum
CREATE TYPE "HrRequirementStatus" AS ENUM ('DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'OPEN', 'PAUSED', 'CLOSED');

-- CreateEnum
CREATE TYPE "HrEmploymentType" AS ENUM ('FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP', 'CONSULTANT');

-- CreateEnum
CREATE TYPE "HrPipelineStage" AS ENUM ('REQUIREMENT_RECEIVED', 'JD_APPROVED', 'CANDIDATE_ADDED', 'INITIAL_SCREENING', 'PPT_ROUND', 'INTERVIEW_ROUND_1', 'ADDITIONAL_INTERVIEW_ROUNDS', 'FINAL_DECISION', 'OFFER_RELEASED', 'OFFER_ACCEPTED', 'DOCUMENTATION', 'JOINING', 'ONBOARDING', 'TRAINING', 'EMPLOYEE_ACTIVATED');

-- CreateEnum
CREATE TYPE "HrApplicationOutcome" AS ENUM ('ACTIVE', 'SELECTED', 'REJECTED', 'ON_HOLD', 'RESCHEDULED', 'WITHDRAWN');

-- CreateEnum
CREATE TYPE "HrDocumentType" AS ENUM ('RESUME', 'IDENTITY_DOC', 'ADDRESS_PROOF', 'EDUCATION_CERT', 'PREVIOUS_EMPLOYMENT', 'PHOTOGRAPH', 'SIGNED_OFFER', 'JD_DOCUMENT', 'PPT_PRESENTATION', 'TRAINING_MATERIAL', 'OTHER');

-- CreateEnum
CREATE TYPE "HrDocumentVerificationStatus" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED');

-- CreateEnum
CREATE TYPE "HrDecisionOutcome" AS ENUM ('SELECTED', 'REJECTED', 'ON_HOLD');

-- CreateEnum
CREATE TYPE "HrOfferStatus" AS ENUM ('DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'SENT', 'ACCEPTED', 'DECLINED', 'EXPIRED', 'SUPERSEDED');

-- CreateEnum
CREATE TYPE "HrInterviewStatus" AS ENUM ('SCHEDULED', 'RESCHEDULED', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "HrPptDecision" AS ENUM ('PENDING', 'PASS', 'FAIL', 'RESCHEDULE');

-- CreateEnum
CREATE TYPE "HrTaskStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'BLOCKED');

-- CreateEnum
CREATE TYPE "HrEmployeeStatus" AS ENUM ('ONBOARDING', 'ACTIVE', 'IN_TRAINING', 'ON_LEAVE', 'EXITED');

-- CreateEnum
CREATE TYPE "HrTrainingStatus" AS ENUM ('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED');

-- CreateEnum
CREATE TYPE "HrIdCardStatus" AS ENUM ('ACTIVE', 'REVOKED', 'SUPERSEDED');

-- CreateEnum
CREATE TYPE "HrEmailStatus" AS ENUM ('QUEUED', 'PROVIDER_ACCEPTED', 'SENT', 'FAILED');

-- CreateTable
CREATE TABLE "hr_company_settings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "company_name" TEXT NOT NULL,
    "company_address" TEXT NOT NULL,
    "contact_email" TEXT NOT NULL,
    "contact_phone" TEXT NOT NULL,
    "website" TEXT,
    "logo_storage_key" TEXT,
    "logo_mime_type" TEXT,
    "id_card_config_json" JSONB NOT NULL,
    "onboarding_checklist_json" JSONB NOT NULL,
    "updated_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "hr_company_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hr_ppt_criteria" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "description" TEXT,
    "weight_percent" INTEGER NOT NULL,
    "max_score" INTEGER NOT NULL DEFAULT 10,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "hr_ppt_criteria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_requirements" (
    "id" TEXT NOT NULL,
    "requirement_code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "designation" TEXT NOT NULL,
    "vacancies" INTEGER NOT NULL DEFAULT 1,
    "required_skills_json" JSONB NOT NULL,
    "qualifications" TEXT,
    "experience_min_years" DECIMAL(4,1),
    "experience_max_years" DECIMAL(4,1),
    "salary_min" INTEGER,
    "salary_max" INTEGER,
    "job_location" TEXT,
    "employment_type" "HrEmploymentType" NOT NULL DEFAULT 'FULL_TIME',
    "responsibilities" TEXT,
    "summary" TEXT,
    "status" "HrRequirementStatus" NOT NULL DEFAULT 'DRAFT',
    "assigned_hr_id" TEXT,
    "hiring_manager_id" TEXT,
    "approved_by_id" TEXT,
    "approved_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "job_requirements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_descriptions" (
    "id" TEXT NOT NULL,
    "requirement_id" TEXT NOT NULL,
    "version_number" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "responsibilities" TEXT,
    "document_storage_key" TEXT,
    "document_file_name" TEXT,
    "document_mime_type" TEXT,
    "status" "HrRequirementStatus" NOT NULL DEFAULT 'DRAFT',
    "created_by_id" TEXT NOT NULL,
    "approved_by_id" TEXT,
    "approved_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "job_descriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "candidates" (
    "id" TEXT NOT NULL,
    "candidate_code" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "photo_storage_key" TEXT,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "normalized_phone" TEXT NOT NULL,
    "address" TEXT,
    "education" TEXT,
    "experience_years" DECIMAL(4,1),
    "skills_json" JSONB,
    "previous_employer" TEXT,
    "resume_storage_key" TEXT,
    "resume_file_name" TEXT,
    "source" TEXT,
    "assigned_hr_id" TEXT,
    "applied_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "candidates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "candidate_applications" (
    "id" TEXT NOT NULL,
    "application_code" TEXT NOT NULL,
    "candidate_id" TEXT NOT NULL,
    "requirement_id" TEXT NOT NULL,
    "current_stage" "HrPipelineStage" NOT NULL DEFAULT 'CANDIDATE_ADDED',
    "outcome" "HrApplicationOutcome" NOT NULL DEFAULT 'ACTIVE',
    "assigned_hr_id" TEXT,
    "applied_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "candidate_applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "candidate_documents" (
    "id" TEXT NOT NULL,
    "candidate_id" TEXT NOT NULL,
    "application_id" TEXT,
    "doc_type" "HrDocumentType" NOT NULL,
    "file_name" TEXT NOT NULL,
    "storage_key" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "checksum_sha256" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "verification_status" "HrDocumentVerificationStatus" NOT NULL DEFAULT 'PENDING',
    "verified_by_id" TEXT,
    "verified_at" TIMESTAMP(3),
    "remarks" TEXT,
    "uploaded_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "candidate_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recruitment_stage_history" (
    "id" TEXT NOT NULL,
    "application_id" TEXT NOT NULL,
    "from_stage" "HrPipelineStage",
    "to_stage" "HrPipelineStage" NOT NULL,
    "from_outcome" "HrApplicationOutcome",
    "to_outcome" "HrApplicationOutcome",
    "actor_id" TEXT NOT NULL,
    "reason" TEXT,
    "notes" TEXT,
    "transitioned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "recruitment_stage_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "email_connections" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'GMAIL',
    "email_address" TEXT NOT NULL,
    "encrypted_access_token" TEXT NOT NULL,
    "encrypted_refresh_token" TEXT,
    "token_expires_at" TIMESTAMP(3),
    "scope" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "last_refreshed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "email_connections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hr_oauth_states" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'GMAIL',
    "state_hash" TEXT NOT NULL,
    "redirect_to" TEXT,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "consumed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hr_oauth_states_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "email_communications" (
    "id" TEXT NOT NULL,
    "connection_id" TEXT,
    "candidate_id" TEXT NOT NULL,
    "application_id" TEXT,
    "sender_id" TEXT NOT NULL,
    "recipient_email" TEXT NOT NULL,
    "template_key" TEXT,
    "subject" TEXT NOT NULL,
    "body_html" TEXT NOT NULL,
    "body_text" TEXT,
    "status" "HrEmailStatus" NOT NULL DEFAULT 'QUEUED',
    "provider_message_id" TEXT,
    "provider_response_json" JSONB,
    "error_message" TEXT,
    "retry_count" INTEGER NOT NULL DEFAULT 0,
    "last_attempt_at" TIMESTAMP(3),
    "sent_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "email_communications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ppt_rounds" (
    "id" TEXT NOT NULL,
    "application_id" TEXT NOT NULL,
    "requirement_id" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "scheduled_at" TIMESTAMP(3) NOT NULL,
    "duration_minutes" INTEGER NOT NULL DEFAULT 45,
    "venue_or_url" TEXT,
    "presentation_storage_key" TEXT,
    "presentation_file_name" TEXT,
    "decision" "HrPptDecision" NOT NULL DEFAULT 'PENDING',
    "decision_by_id" TEXT,
    "decision_at" TIMESTAMP(3),
    "decision_notes" TEXT,
    "overall_score" DECIMAL(5,2),
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ppt_rounds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ppt_evaluations" (
    "id" TEXT NOT NULL,
    "ppt_round_id" TEXT NOT NULL,
    "evaluator_id" TEXT NOT NULL,
    "criteria_scores_json" JSONB NOT NULL,
    "weighted_score" DECIMAL(5,2) NOT NULL,
    "feedback" TEXT,
    "recommendation" TEXT,
    "evaluated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ppt_evaluations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "interviews" (
    "id" TEXT NOT NULL,
    "application_id" TEXT NOT NULL,
    "round_number" INTEGER NOT NULL DEFAULT 1,
    "round_name" TEXT NOT NULL,
    "scheduled_at" TIMESTAMP(3) NOT NULL,
    "duration_minutes" INTEGER NOT NULL DEFAULT 45,
    "meeting_url" TEXT,
    "location" TEXT,
    "status" "HrInterviewStatus" NOT NULL DEFAULT 'SCHEDULED',
    "rescheduled_from_id" TEXT,
    "cancel_reason" TEXT,
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "interviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "interview_interviewers" (
    "interview_id" TEXT NOT NULL,
    "interviewer_id" TEXT NOT NULL,
    "is_lead" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "interview_interviewers_pkey" PRIMARY KEY ("interview_id","interviewer_id")
);

-- CreateTable
CREATE TABLE "interview_feedback" (
    "id" TEXT NOT NULL,
    "interview_id" TEXT NOT NULL,
    "interviewer_id" TEXT NOT NULL,
    "technical_score" DECIMAL(4,2),
    "communication_score" DECIMAL(4,2),
    "culture_fit_score" DECIMAL(4,2),
    "overall_score" DECIMAL(4,2) NOT NULL,
    "recommendation" TEXT NOT NULL,
    "comments" TEXT,
    "submitted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "interview_feedback_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "selection_decisions" (
    "id" TEXT NOT NULL,
    "application_id" TEXT NOT NULL,
    "decision" "HrDecisionOutcome" NOT NULL,
    "decided_by_id" TEXT NOT NULL,
    "remarks" TEXT,
    "decided_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "selection_decisions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "offer_letters" (
    "id" TEXT NOT NULL,
    "offer_code" TEXT NOT NULL,
    "application_id" TEXT NOT NULL,
    "current_revision_number" INTEGER NOT NULL DEFAULT 1,
    "status" "HrOfferStatus" NOT NULL DEFAULT 'DRAFT',
    "designation" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "ctc_amount" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "joining_date" DATE NOT NULL,
    "valid_until" DATE NOT NULL,
    "terms_summary" TEXT,
    "pdf_storage_key" TEXT,
    "approved_by_id" TEXT,
    "approved_at" TIMESTAMP(3),
    "sent_at" TIMESTAMP(3),
    "responded_at" TIMESTAMP(3),
    "candidate_response_notes" TEXT,
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "offer_letters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "offer_letter_revisions" (
    "id" TEXT NOT NULL,
    "offer_letter_id" TEXT NOT NULL,
    "revision_number" INTEGER NOT NULL,
    "designation" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "ctc_amount" INTEGER NOT NULL,
    "joining_date" DATE NOT NULL,
    "valid_until" DATE NOT NULL,
    "terms_summary" TEXT,
    "pdf_storage_key" TEXT,
    "revision_notes" TEXT,
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "offer_letter_revisions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "employees" (
    "id" TEXT NOT NULL,
    "employee_code" TEXT NOT NULL,
    "candidate_id" TEXT NOT NULL,
    "application_id" TEXT NOT NULL,
    "user_id" TEXT,
    "full_name" TEXT NOT NULL,
    "photo_storage_key" TEXT,
    "official_email" TEXT NOT NULL,
    "personal_email" TEXT,
    "phone" TEXT,
    "department" TEXT NOT NULL,
    "designation" TEXT NOT NULL,
    "location" TEXT,
    "employment_type" "HrEmploymentType" NOT NULL DEFAULT 'FULL_TIME',
    "reporting_manager_id" TEXT,
    "joining_date" DATE NOT NULL,
    "employment_status" "HrEmployeeStatus" NOT NULL DEFAULT 'ONBOARDING',
    "training_status" "HrTrainingStatus" NOT NULL DEFAULT 'NOT_STARTED',
    "activated_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "employees_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "employee_documents" (
    "id" TEXT NOT NULL,
    "employee_id" TEXT NOT NULL,
    "doc_type" "HrDocumentType" NOT NULL,
    "file_name" TEXT NOT NULL,
    "storage_key" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "checksum_sha256" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "verification_status" "HrDocumentVerificationStatus" NOT NULL DEFAULT 'PENDING',
    "verified_by_id" TEXT,
    "verified_at" TIMESTAMP(3),
    "remarks" TEXT,
    "uploaded_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "employee_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "onboarding_tasks" (
    "id" TEXT NOT NULL,
    "employee_id" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "owner_id" TEXT,
    "due_date" DATE,
    "status" "HrTaskStatus" NOT NULL DEFAULT 'PENDING',
    "completed_at" TIMESTAMP(3),
    "completed_by_id" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "onboarding_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "training_programs" (
    "id" TEXT NOT NULL,
    "program_code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "trainer_id" TEXT,
    "materials_storage_key" TEXT,
    "materials_file_name" TEXT,
    "duration_hours" DECIMAL(5,1),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "training_programs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "training_sessions" (
    "id" TEXT NOT NULL,
    "program_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "scheduled_at" TIMESTAMP(3) NOT NULL,
    "duration_minutes" INTEGER NOT NULL DEFAULT 60,
    "location_or_url" TEXT,
    "trainer_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "training_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "training_enrollments" (
    "id" TEXT NOT NULL,
    "program_id" TEXT NOT NULL,
    "employee_id" TEXT NOT NULL,
    "status" "HrTrainingStatus" NOT NULL DEFAULT 'NOT_STARTED',
    "attendance_status" TEXT NOT NULL DEFAULT 'PENDING',
    "feedback" TEXT,
    "enrolled_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "training_enrollments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "training_assessments" (
    "id" TEXT NOT NULL,
    "enrollment_id" TEXT NOT NULL,
    "program_id" TEXT NOT NULL,
    "employee_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "score" DECIMAL(5,2) NOT NULL,
    "max_score" DECIMAL(5,2) NOT NULL DEFAULT 100,
    "passed" BOOLEAN NOT NULL,
    "remarks" TEXT,
    "assessed_by_id" TEXT NOT NULL,
    "assessed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "training_assessments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "employee_id_cards" (
    "id" TEXT NOT NULL,
    "card_number" TEXT NOT NULL,
    "employee_id" TEXT NOT NULL,
    "qr_token" TEXT NOT NULL,
    "status" "HrIdCardStatus" NOT NULL DEFAULT 'ACTIVE',
    "front_config_snapshot_json" JSONB NOT NULL,
    "pdf_storage_key" TEXT,
    "image_storage_key" TEXT,
    "issued_by_id" TEXT NOT NULL,
    "issued_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMP(3),
    "revoked_by_id" TEXT,
    "revoke_reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "employee_id_cards_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hr_activity_logs" (
    "id" TEXT NOT NULL,
    "actor_id" TEXT,
    "active_role_id" TEXT,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "before_json" JSONB,
    "after_json" JSONB,
    "metadata_json" JSONB,
    "ip_address" TEXT,
    "request_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hr_activity_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "hr_ppt_criteria_code_key" ON "hr_ppt_criteria"("code");

-- CreateIndex
CREATE INDEX "hr_ppt_criteria_is_active_sort_order_idx" ON "hr_ppt_criteria"("is_active", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "job_requirements_requirement_code_key" ON "job_requirements"("requirement_code");

-- CreateIndex
CREATE INDEX "job_requirements_status_department_idx" ON "job_requirements"("status", "department");

-- CreateIndex
CREATE INDEX "job_requirements_assigned_hr_id_idx" ON "job_requirements"("assigned_hr_id");

-- CreateIndex
CREATE INDEX "job_descriptions_requirement_id_status_idx" ON "job_descriptions"("requirement_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "job_descriptions_requirement_id_version_number_key" ON "job_descriptions"("requirement_id", "version_number");

-- CreateIndex
CREATE UNIQUE INDEX "candidates_candidate_code_key" ON "candidates"("candidate_code");

-- CreateIndex
CREATE UNIQUE INDEX "candidates_email_key" ON "candidates"("email");

-- CreateIndex
CREATE UNIQUE INDEX "candidates_normalized_phone_key" ON "candidates"("normalized_phone");

-- CreateIndex
CREATE INDEX "candidates_full_name_idx" ON "candidates"("full_name");

-- CreateIndex
CREATE INDEX "candidates_assigned_hr_id_idx" ON "candidates"("assigned_hr_id");

-- CreateIndex
CREATE INDEX "candidates_source_idx" ON "candidates"("source");

-- CreateIndex
CREATE UNIQUE INDEX "candidate_applications_application_code_key" ON "candidate_applications"("application_code");

-- CreateIndex
CREATE INDEX "candidate_applications_current_stage_outcome_idx" ON "candidate_applications"("current_stage", "outcome");

-- CreateIndex
CREATE INDEX "candidate_applications_requirement_id_current_stage_idx" ON "candidate_applications"("requirement_id", "current_stage");

-- CreateIndex
CREATE INDEX "candidate_applications_assigned_hr_id_idx" ON "candidate_applications"("assigned_hr_id");

-- CreateIndex
CREATE UNIQUE INDEX "candidate_applications_candidate_id_requirement_id_key" ON "candidate_applications"("candidate_id", "requirement_id");

-- CreateIndex
CREATE INDEX "candidate_documents_candidate_id_doc_type_idx" ON "candidate_documents"("candidate_id", "doc_type");

-- CreateIndex
CREATE INDEX "candidate_documents_verification_status_idx" ON "candidate_documents"("verification_status");

-- CreateIndex
CREATE INDEX "recruitment_stage_history_application_id_transitioned_at_idx" ON "recruitment_stage_history"("application_id", "transitioned_at");

-- CreateIndex
CREATE INDEX "recruitment_stage_history_to_stage_transitioned_at_idx" ON "recruitment_stage_history"("to_stage", "transitioned_at");

-- CreateIndex
CREATE INDEX "email_connections_is_active_idx" ON "email_connections"("is_active");

-- CreateIndex
CREATE UNIQUE INDEX "email_connections_user_id_provider_email_address_key" ON "email_connections"("user_id", "provider", "email_address");

-- CreateIndex
CREATE UNIQUE INDEX "hr_oauth_states_state_hash_key" ON "hr_oauth_states"("state_hash");

-- CreateIndex
CREATE INDEX "hr_oauth_states_expires_at_idx" ON "hr_oauth_states"("expires_at");

-- CreateIndex
CREATE INDEX "email_communications_candidate_id_created_at_idx" ON "email_communications"("candidate_id", "created_at");

-- CreateIndex
CREATE INDEX "email_communications_status_created_at_idx" ON "email_communications"("status", "created_at");

-- CreateIndex
CREATE INDEX "ppt_rounds_application_id_scheduled_at_idx" ON "ppt_rounds"("application_id", "scheduled_at");

-- CreateIndex
CREATE INDEX "ppt_rounds_decision_scheduled_at_idx" ON "ppt_rounds"("decision", "scheduled_at");

-- CreateIndex
CREATE UNIQUE INDEX "ppt_evaluations_ppt_round_id_evaluator_id_key" ON "ppt_evaluations"("ppt_round_id", "evaluator_id");

-- CreateIndex
CREATE INDEX "interviews_application_id_round_number_idx" ON "interviews"("application_id", "round_number");

-- CreateIndex
CREATE INDEX "interviews_scheduled_at_status_idx" ON "interviews"("scheduled_at", "status");

-- CreateIndex
CREATE INDEX "interview_interviewers_interviewer_id_idx" ON "interview_interviewers"("interviewer_id");

-- CreateIndex
CREATE UNIQUE INDEX "interview_feedback_interview_id_interviewer_id_key" ON "interview_feedback"("interview_id", "interviewer_id");

-- CreateIndex
CREATE INDEX "selection_decisions_application_id_decided_at_idx" ON "selection_decisions"("application_id", "decided_at");

-- CreateIndex
CREATE UNIQUE INDEX "offer_letters_offer_code_key" ON "offer_letters"("offer_code");

-- CreateIndex
CREATE INDEX "offer_letters_application_id_status_idx" ON "offer_letters"("application_id", "status");

-- CreateIndex
CREATE INDEX "offer_letters_status_joining_date_idx" ON "offer_letters"("status", "joining_date");

-- CreateIndex
CREATE UNIQUE INDEX "offer_letter_revisions_offer_letter_id_revision_number_key" ON "offer_letter_revisions"("offer_letter_id", "revision_number");

-- CreateIndex
CREATE UNIQUE INDEX "employees_employee_code_key" ON "employees"("employee_code");

-- CreateIndex
CREATE UNIQUE INDEX "employees_candidate_id_key" ON "employees"("candidate_id");

-- CreateIndex
CREATE UNIQUE INDEX "employees_application_id_key" ON "employees"("application_id");

-- CreateIndex
CREATE UNIQUE INDEX "employees_user_id_key" ON "employees"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "employees_official_email_key" ON "employees"("official_email");

-- CreateIndex
CREATE INDEX "employees_department_employment_status_idx" ON "employees"("department", "employment_status");

-- CreateIndex
CREATE INDEX "employees_joining_date_idx" ON "employees"("joining_date");

-- CreateIndex
CREATE INDEX "employee_documents_employee_id_doc_type_idx" ON "employee_documents"("employee_id", "doc_type");

-- CreateIndex
CREATE INDEX "employee_documents_verification_status_idx" ON "employee_documents"("verification_status");

-- CreateIndex
CREATE INDEX "onboarding_tasks_employee_id_status_idx" ON "onboarding_tasks"("employee_id", "status");

-- CreateIndex
CREATE INDEX "onboarding_tasks_owner_id_due_date_idx" ON "onboarding_tasks"("owner_id", "due_date");

-- CreateIndex
CREATE UNIQUE INDEX "training_programs_program_code_key" ON "training_programs"("program_code");

-- CreateIndex
CREATE INDEX "training_programs_is_active_idx" ON "training_programs"("is_active");

-- CreateIndex
CREATE INDEX "training_sessions_program_id_scheduled_at_idx" ON "training_sessions"("program_id", "scheduled_at");

-- CreateIndex
CREATE INDEX "training_sessions_scheduled_at_idx" ON "training_sessions"("scheduled_at");

-- CreateIndex
CREATE INDEX "training_enrollments_employee_id_status_idx" ON "training_enrollments"("employee_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "training_enrollments_program_id_employee_id_key" ON "training_enrollments"("program_id", "employee_id");

-- CreateIndex
CREATE INDEX "training_assessments_employee_id_program_id_idx" ON "training_assessments"("employee_id", "program_id");

-- CreateIndex
CREATE UNIQUE INDEX "employee_id_cards_card_number_key" ON "employee_id_cards"("card_number");

-- CreateIndex
CREATE UNIQUE INDEX "employee_id_cards_qr_token_key" ON "employee_id_cards"("qr_token");

-- CreateIndex
CREATE INDEX "employee_id_cards_employee_id_status_idx" ON "employee_id_cards"("employee_id", "status");

-- CreateIndex
CREATE INDEX "hr_activity_logs_entity_type_entity_id_created_at_idx" ON "hr_activity_logs"("entity_type", "entity_id", "created_at");

-- CreateIndex
CREATE INDEX "hr_activity_logs_actor_id_created_at_idx" ON "hr_activity_logs"("actor_id", "created_at");

-- CreateIndex
CREATE INDEX "hr_activity_logs_action_created_at_idx" ON "hr_activity_logs"("action", "created_at");

-- AddForeignKey
ALTER TABLE "hr_company_settings" ADD CONSTRAINT "hr_company_settings_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_requirements" ADD CONSTRAINT "job_requirements_assigned_hr_id_fkey" FOREIGN KEY ("assigned_hr_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_requirements" ADD CONSTRAINT "job_requirements_hiring_manager_id_fkey" FOREIGN KEY ("hiring_manager_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_requirements" ADD CONSTRAINT "job_requirements_approved_by_id_fkey" FOREIGN KEY ("approved_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_descriptions" ADD CONSTRAINT "job_descriptions_requirement_id_fkey" FOREIGN KEY ("requirement_id") REFERENCES "job_requirements"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_descriptions" ADD CONSTRAINT "job_descriptions_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_descriptions" ADD CONSTRAINT "job_descriptions_approved_by_id_fkey" FOREIGN KEY ("approved_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "candidates" ADD CONSTRAINT "candidates_assigned_hr_id_fkey" FOREIGN KEY ("assigned_hr_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "candidate_applications" ADD CONSTRAINT "candidate_applications_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "candidates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "candidate_applications" ADD CONSTRAINT "candidate_applications_requirement_id_fkey" FOREIGN KEY ("requirement_id") REFERENCES "job_requirements"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "candidate_applications" ADD CONSTRAINT "candidate_applications_assigned_hr_id_fkey" FOREIGN KEY ("assigned_hr_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "candidate_documents" ADD CONSTRAINT "candidate_documents_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "candidates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "candidate_documents" ADD CONSTRAINT "candidate_documents_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "candidate_applications"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "candidate_documents" ADD CONSTRAINT "candidate_documents_uploaded_by_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "candidate_documents" ADD CONSTRAINT "candidate_documents_verified_by_id_fkey" FOREIGN KEY ("verified_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recruitment_stage_history" ADD CONSTRAINT "recruitment_stage_history_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "candidate_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recruitment_stage_history" ADD CONSTRAINT "recruitment_stage_history_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_connections" ADD CONSTRAINT "email_connections_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hr_oauth_states" ADD CONSTRAINT "hr_oauth_states_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_communications" ADD CONSTRAINT "email_communications_connection_id_fkey" FOREIGN KEY ("connection_id") REFERENCES "email_connections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_communications" ADD CONSTRAINT "email_communications_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "candidates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_communications" ADD CONSTRAINT "email_communications_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "candidate_applications"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_communications" ADD CONSTRAINT "email_communications_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ppt_rounds" ADD CONSTRAINT "ppt_rounds_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "candidate_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ppt_rounds" ADD CONSTRAINT "ppt_rounds_requirement_id_fkey" FOREIGN KEY ("requirement_id") REFERENCES "job_requirements"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ppt_rounds" ADD CONSTRAINT "ppt_rounds_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ppt_rounds" ADD CONSTRAINT "ppt_rounds_decision_by_id_fkey" FOREIGN KEY ("decision_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ppt_evaluations" ADD CONSTRAINT "ppt_evaluations_ppt_round_id_fkey" FOREIGN KEY ("ppt_round_id") REFERENCES "ppt_rounds"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ppt_evaluations" ADD CONSTRAINT "ppt_evaluations_evaluator_id_fkey" FOREIGN KEY ("evaluator_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "interviews" ADD CONSTRAINT "interviews_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "candidate_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "interviews" ADD CONSTRAINT "interviews_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "interview_interviewers" ADD CONSTRAINT "interview_interviewers_interview_id_fkey" FOREIGN KEY ("interview_id") REFERENCES "interviews"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "interview_interviewers" ADD CONSTRAINT "interview_interviewers_interviewer_id_fkey" FOREIGN KEY ("interviewer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "interview_feedback" ADD CONSTRAINT "interview_feedback_interview_id_fkey" FOREIGN KEY ("interview_id") REFERENCES "interviews"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "interview_feedback" ADD CONSTRAINT "interview_feedback_interviewer_id_fkey" FOREIGN KEY ("interviewer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "selection_decisions" ADD CONSTRAINT "selection_decisions_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "candidate_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "selection_decisions" ADD CONSTRAINT "selection_decisions_decided_by_id_fkey" FOREIGN KEY ("decided_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offer_letters" ADD CONSTRAINT "offer_letters_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "candidate_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offer_letters" ADD CONSTRAINT "offer_letters_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offer_letters" ADD CONSTRAINT "offer_letters_approved_by_id_fkey" FOREIGN KEY ("approved_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offer_letter_revisions" ADD CONSTRAINT "offer_letter_revisions_offer_letter_id_fkey" FOREIGN KEY ("offer_letter_id") REFERENCES "offer_letters"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offer_letter_revisions" ADD CONSTRAINT "offer_letter_revisions_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employees" ADD CONSTRAINT "employees_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "candidates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employees" ADD CONSTRAINT "employees_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "candidate_applications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employees" ADD CONSTRAINT "employees_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employees" ADD CONSTRAINT "employees_reporting_manager_id_fkey" FOREIGN KEY ("reporting_manager_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employee_documents" ADD CONSTRAINT "employee_documents_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employee_documents" ADD CONSTRAINT "employee_documents_uploaded_by_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employee_documents" ADD CONSTRAINT "employee_documents_verified_by_id_fkey" FOREIGN KEY ("verified_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "onboarding_tasks" ADD CONSTRAINT "onboarding_tasks_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "onboarding_tasks" ADD CONSTRAINT "onboarding_tasks_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "onboarding_tasks" ADD CONSTRAINT "onboarding_tasks_completed_by_id_fkey" FOREIGN KEY ("completed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_programs" ADD CONSTRAINT "training_programs_trainer_id_fkey" FOREIGN KEY ("trainer_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_programs" ADD CONSTRAINT "training_programs_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_sessions" ADD CONSTRAINT "training_sessions_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "training_programs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_sessions" ADD CONSTRAINT "training_sessions_trainer_id_fkey" FOREIGN KEY ("trainer_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_enrollments" ADD CONSTRAINT "training_enrollments_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "training_programs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_enrollments" ADD CONSTRAINT "training_enrollments_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_assessments" ADD CONSTRAINT "training_assessments_enrollment_id_fkey" FOREIGN KEY ("enrollment_id") REFERENCES "training_enrollments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_assessments" ADD CONSTRAINT "training_assessments_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "training_programs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_assessments" ADD CONSTRAINT "training_assessments_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_assessments" ADD CONSTRAINT "training_assessments_assessed_by_id_fkey" FOREIGN KEY ("assessed_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employee_id_cards" ADD CONSTRAINT "employee_id_cards_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employee_id_cards" ADD CONSTRAINT "employee_id_cards_issued_by_id_fkey" FOREIGN KEY ("issued_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employee_id_cards" ADD CONSTRAINT "employee_id_cards_revoked_by_id_fkey" FOREIGN KEY ("revoked_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hr_activity_logs" ADD CONSTRAINT "hr_activity_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hr_activity_logs" ADD CONSTRAINT "hr_activity_logs_active_role_id_fkey" FOREIGN KEY ("active_role_id") REFERENCES "roles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Additive constraints & partial unique index for AIM HRMS
CREATE UNIQUE INDEX "uq_employee_id_cards_one_active" ON "employee_id_cards"("employee_id") WHERE "status" = 'ACTIVE';
ALTER TABLE "hr_ppt_criteria" ADD CONSTRAINT "chk_ppt_criteria_weight_percent" CHECK ("weight_percent" >= 0 AND "weight_percent" <= 100);
ALTER TABLE "job_requirements" ADD CONSTRAINT "chk_job_requirements_vacancies" CHECK ("vacancies" >= 1);

