-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "PipelineStage" AS ENUM ('MASTER', 'D1', 'C1', 'C2', 'C3', 'C4');

-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('PENDING', 'VERIFIED', 'INCOMPLETE', 'INVALID');

-- CreateEnum
CREATE TYPE "LeadTemperature" AS ENUM ('HOT', 'WARM', 'COLD');

-- CreateEnum
CREATE TYPE "CallStatus" AS ENUM ('NOT_CALLED', 'CONNECTED', 'ANSWERED', 'NOT_ANSWERED', 'BUSY', 'SWITCHED_OFF', 'INVALID_NUMBER', 'CALLBACK_REQUESTED');

-- CreateEnum
CREATE TYPE "FollowUpStatus" AS ENUM ('PENDING', 'COMPLETED', 'MISSED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "MeetingStatus" AS ENUM ('SCHEDULED', 'COMPLETED', 'RESCHEDULED', 'CANCELLED', 'NO_SHOW');

-- CreateEnum
CREATE TYPE "TemplateStatus" AS ENUM ('DRAFT', 'APPROVED', 'INACTIVE');

-- CreateEnum
CREATE TYPE "CommChannel" AS ENUM ('EMAIL', 'WHATSAPP', 'CALL_SCRIPT', 'SMS', 'LINKEDIN');

-- CreateEnum
CREATE TYPE "ImportSourceType" AS ENUM ('EXCEL', 'CSV', 'PASTE');

-- CreateEnum
CREATE TYPE "ImportBatchStatus" AS ENUM ('STAGED', 'VALIDATED', 'COMMITTED', 'PARTIALLY_COMMITTED', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ImportRowStatus" AS ENUM ('PENDING', 'VALID', 'INVALID', 'DUPLICATE', 'COMMITTED', 'SKIPPED');

-- CreateEnum
CREATE TYPE "ActivityType" AS ENUM ('CALL', 'FOLLOW_UP', 'MEETING', 'COMMUNICATION', 'NOTE', 'STAGE_CHANGE', 'ASSIGNMENT', 'VERIFICATION');

-- CreateEnum
CREATE TYPE "CommunicationStatus" AS ENUM ('ACTION_INITIATED', 'SUBMITTED', 'PROVIDER_ACCEPTED', 'DELIVERED', 'FAILED');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "designation" TEXT NOT NULL,
    "phone" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "must_change_password" BOOLEAN NOT NULL DEFAULT false,
    "last_login_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "roles" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "is_system" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "permissions" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "resource" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "role_permissions" (
    "role_id" TEXT NOT NULL,
    "permission_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("role_id","permission_id")
);

-- CreateTable
CREATE TABLE "user_roles" (
    "user_id" TEXT NOT NULL,
    "role_id" TEXT NOT NULL,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "assigned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_roles_pkey" PRIMARY KEY ("user_id","role_id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "active_role_id" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "revoked_at" TIMESTAMP(3),
    "last_seen_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "companies" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sector" TEXT,
    "sub_sector" TEXT,
    "state" TEXT,
    "city" TEXT,
    "address" TEXT,
    "website" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "companies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contacts" (
    "id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "designation" TEXT,
    "phone" TEXT,
    "normalized_phone" TEXT,
    "email" TEXT,
    "is_primary" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "contacts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "master_records" (
    "id" TEXT NOT NULL,
    "record_code" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "primary_contact_id" TEXT,
    "data_source" TEXT,
    "verification_status" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
    "verified_by_id" TEXT,
    "verified_at" TIMESTAMP(3),
    "current_stage" "PipelineStage" NOT NULL DEFAULT 'MASTER',
    "pushed_to_lead_at" TIMESTAMP(3),
    "active_assignment_id" TEXT,
    "current_caller_id" TEXT,
    "lead_temperature" "LeadTemperature",
    "import_batch_id" TEXT,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "master_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "caller_assignments" (
    "id" TEXT NOT NULL,
    "record_id" TEXT NOT NULL,
    "caller_id" TEXT NOT NULL,
    "assigned_by_id" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "assigned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "unassigned_at" TIMESTAMP(3),
    "reason" TEXT,

    CONSTRAINT "caller_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stage_transitions" (
    "id" TEXT NOT NULL,
    "record_id" TEXT NOT NULL,
    "from_stage" "PipelineStage" NOT NULL,
    "to_stage" "PipelineStage" NOT NULL,
    "moved_by_id" TEXT NOT NULL,
    "reason" TEXT,
    "eligibility_snapshot_json" JSONB,
    "transitioned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stage_transitions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_d1_details" (
    "id" TEXT NOT NULL,
    "record_id" TEXT NOT NULL,
    "call_status" "CallStatus" NOT NULL DEFAULT 'NOT_CALLED',
    "lead_temperature" "LeadTemperature",
    "lead_response" TEXT,
    "next_follow_up_at" TIMESTAMP(3),
    "is_qualified" BOOLEAN NOT NULL DEFAULT false,
    "qualified_at" TIMESTAMP(3),
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lead_d1_details_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "c1_connect_details" (
    "id" TEXT NOT NULL,
    "record_id" TEXT NOT NULL,
    "call_status" "CallStatus" NOT NULL DEFAULT 'NOT_CALLED',
    "connection_outcome" TEXT,
    "decision_maker_confirmed" BOOLEAN NOT NULL DEFAULT false,
    "decision_maker_name" TEXT,
    "decision_maker_role" TEXT,
    "meeting_status" "MeetingStatus",
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "c1_connect_details_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "c2_clarity_details" (
    "id" TEXT NOT NULL,
    "record_id" TEXT NOT NULL,
    "requirements_clear" BOOLEAN NOT NULL DEFAULT false,
    "requirements_summary" TEXT,
    "budget_range" TEXT,
    "timeline" TEXT,
    "decision_authority" TEXT,
    "meeting_validated" BOOLEAN NOT NULL DEFAULT false,
    "validated_at" TIMESTAMP(3),
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "c2_clarity_details_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "c3_collaboration_details" (
    "id" TEXT NOT NULL,
    "record_id" TEXT NOT NULL,
    "metadata_json" JSONB,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "c3_collaboration_details_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "c4_customer_details" (
    "id" TEXT NOT NULL,
    "record_id" TEXT NOT NULL,
    "metadata_json" JSONB,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "c4_customer_details_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activities" (
    "id" TEXT NOT NULL,
    "record_id" TEXT NOT NULL,
    "actor_id" TEXT NOT NULL,
    "active_role_id" TEXT,
    "stage" "PipelineStage" NOT NULL,
    "activity_type" "ActivityType" NOT NULL,
    "outcome" TEXT,
    "notes" TEXT,
    "idempotency_key" TEXT,
    "metadata_json" JSONB,
    "occurred_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "activities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "call_logs" (
    "id" TEXT NOT NULL,
    "activity_id" TEXT NOT NULL,
    "record_id" TEXT NOT NULL,
    "caller_id" TEXT NOT NULL,
    "stage" "PipelineStage" NOT NULL,
    "call_status" "CallStatus" NOT NULL,
    "lead_response" TEXT,
    "temperature" "LeadTemperature",
    "duration_seconds" INTEGER,
    "called_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "call_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "follow_ups" (
    "id" TEXT NOT NULL,
    "record_id" TEXT NOT NULL,
    "caller_id" TEXT NOT NULL,
    "stage" "PipelineStage" NOT NULL,
    "scheduled_for" TIMESTAMP(3) NOT NULL,
    "status" "FollowUpStatus" NOT NULL DEFAULT 'PENDING',
    "completed_at" TIMESTAMP(3),
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "follow_ups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meetings" (
    "id" TEXT NOT NULL,
    "record_id" TEXT NOT NULL,
    "organizer_id" TEXT NOT NULL,
    "stage" "PipelineStage" NOT NULL,
    "scheduled_at" TIMESTAMP(3) NOT NULL,
    "status" "MeetingStatus" NOT NULL DEFAULT 'SCHEDULED',
    "location_or_link" TEXT,
    "decision_maker_attended" BOOLEAN,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "meetings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "communication_templates" (
    "id" TEXT NOT NULL,
    "template_code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "channel" "CommChannel" NOT NULL,
    "crm_stage" "PipelineStage" NOT NULL,
    "comm_step" TEXT,
    "comm_type" TEXT,
    "sector" TEXT,
    "sub_sector" TEXT,
    "coverage" TEXT,
    "status" "TemplateStatus" NOT NULL DEFAULT 'DRAFT',
    "current_version_id" TEXT,
    "created_by_id" TEXT NOT NULL,
    "updated_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "communication_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "template_versions" (
    "id" TEXT NOT NULL,
    "template_id" TEXT NOT NULL,
    "version_number" INTEGER NOT NULL,
    "subject" TEXT,
    "body" TEXT NOT NULL,
    "status" "TemplateStatus" NOT NULL DEFAULT 'DRAFT',
    "created_by_id" TEXT NOT NULL,
    "approved_by_id" TEXT,
    "approved_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "template_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "daily_targets" (
    "id" TEXT NOT NULL,
    "caller_id" TEXT NOT NULL,
    "stage" "PipelineStage" NOT NULL,
    "target_date" DATE NOT NULL,
    "target_count" INTEGER NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "superseded_by_id" TEXT,
    "revision_reason" TEXT,
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "daily_targets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "import_batches" (
    "id" TEXT NOT NULL,
    "uploaded_by_id" TEXT NOT NULL,
    "source_type" "ImportSourceType" NOT NULL,
    "file_name" TEXT,
    "file_hash" TEXT,
    "status" "ImportBatchStatus" NOT NULL DEFAULT 'STAGED',
    "total_rows" INTEGER NOT NULL DEFAULT 0,
    "valid_rows" INTEGER NOT NULL DEFAULT 0,
    "invalid_rows" INTEGER NOT NULL DEFAULT 0,
    "duplicate_rows" INTEGER NOT NULL DEFAULT 0,
    "committed_rows" INTEGER NOT NULL DEFAULT 0,
    "summary_json" JSONB,
    "committed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "import_batches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "import_staging_rows" (
    "id" TEXT NOT NULL,
    "batch_id" TEXT NOT NULL,
    "row_number" INTEGER NOT NULL,
    "raw_data_json" JSONB NOT NULL,
    "normalized_data_json" JSONB,
    "validation_status" "ImportRowStatus" NOT NULL DEFAULT 'PENDING',
    "errors_json" JSONB,
    "duplicate_of_record_id" TEXT,
    "committed_record_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "import_staging_rows_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "export_logs" (
    "id" TEXT NOT NULL,
    "exported_by_id" TEXT NOT NULL,
    "module" TEXT NOT NULL,
    "scope" TEXT NOT NULL,
    "format" TEXT NOT NULL,
    "record_count" INTEGER NOT NULL,
    "filters_json" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "export_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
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
    "user_agent" TEXT,
    "request_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "entity_type" TEXT,
    "entity_id" TEXT,
    "read_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "communication_deliveries" (
    "id" TEXT NOT NULL,
    "record_id" TEXT NOT NULL,
    "activity_id" TEXT,
    "actor_id" TEXT NOT NULL,
    "stage" "PipelineStage" NOT NULL,
    "channel" "CommChannel" NOT NULL,
    "provider" TEXT NOT NULL,
    "recipient" TEXT NOT NULL,
    "template_id" TEXT,
    "template_version_id" TEXT,
    "subject" TEXT,
    "body" TEXT,
    "status" "CommunicationStatus" NOT NULL DEFAULT 'ACTION_INITIATED',
    "external_message_id" TEXT,
    "idempotency_key" TEXT,
    "payload_json" JSONB,
    "provider_response_json" JSONB,
    "error_message" TEXT,
    "retry_count" INTEGER NOT NULL DEFAULT 0,
    "last_attempt_at" TIMESTAMP(3),
    "confirmed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "communication_deliveries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "communication_webhook_events" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "external_event_id" TEXT NOT NULL,
    "external_message_id" TEXT,
    "delivery_id" TEXT,
    "signature_valid" BOOLEAN NOT NULL DEFAULT false,
    "raw_payload_json" JSONB NOT NULL,
    "processed_at" TIMESTAMP(3),
    "processing_error" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "communication_webhook_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_email_idx" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_is_active_idx" ON "users"("is_active");

-- CreateIndex
CREATE UNIQUE INDEX "roles_code_key" ON "roles"("code");

-- CreateIndex
CREATE UNIQUE INDEX "permissions_code_key" ON "permissions"("code");

-- CreateIndex
CREATE UNIQUE INDEX "permissions_resource_action_key" ON "permissions"("resource", "action");

-- CreateIndex
CREATE INDEX "user_roles_user_id_is_default_idx" ON "user_roles"("user_id", "is_default");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_token_hash_key" ON "sessions"("token_hash");

-- CreateIndex
CREATE INDEX "sessions_user_id_revoked_at_idx" ON "sessions"("user_id", "revoked_at");

-- CreateIndex
CREATE INDEX "sessions_expires_at_idx" ON "sessions"("expires_at");

-- CreateIndex
CREATE INDEX "companies_name_idx" ON "companies"("name");

-- CreateIndex
CREATE INDEX "companies_sector_sub_sector_state_idx" ON "companies"("sector", "sub_sector", "state");

-- CreateIndex
CREATE INDEX "contacts_company_id_idx" ON "contacts"("company_id");

-- CreateIndex
CREATE INDEX "contacts_normalized_phone_idx" ON "contacts"("normalized_phone");

-- CreateIndex
CREATE INDEX "contacts_email_idx" ON "contacts"("email");

-- CreateIndex
CREATE UNIQUE INDEX "master_records_record_code_key" ON "master_records"("record_code");

-- CreateIndex
CREATE UNIQUE INDEX "master_records_active_assignment_id_key" ON "master_records"("active_assignment_id");

-- CreateIndex
CREATE INDEX "master_records_record_code_idx" ON "master_records"("record_code");

-- CreateIndex
CREATE INDEX "master_records_current_stage_verification_status_deleted_at_idx" ON "master_records"("current_stage", "verification_status", "deleted_at");

-- CreateIndex
CREATE INDEX "master_records_current_caller_id_current_stage_deleted_at_idx" ON "master_records"("current_caller_id", "current_stage", "deleted_at");

-- CreateIndex
CREATE INDEX "master_records_company_id_idx" ON "master_records"("company_id");

-- CreateIndex
CREATE INDEX "master_records_deleted_at_idx" ON "master_records"("deleted_at");

-- CreateIndex
CREATE INDEX "caller_assignments_record_id_is_active_idx" ON "caller_assignments"("record_id", "is_active");

-- CreateIndex
CREATE INDEX "caller_assignments_caller_id_is_active_idx" ON "caller_assignments"("caller_id", "is_active");

-- CreateIndex
CREATE INDEX "caller_assignments_assigned_at_idx" ON "caller_assignments"("assigned_at");

-- CreateIndex
CREATE UNIQUE INDEX "caller_assignments_id_caller_id_key" ON "caller_assignments"("id", "caller_id");

-- CreateIndex
CREATE INDEX "stage_transitions_record_id_transitioned_at_idx" ON "stage_transitions"("record_id", "transitioned_at");

-- CreateIndex
CREATE INDEX "stage_transitions_to_stage_transitioned_at_idx" ON "stage_transitions"("to_stage", "transitioned_at");

-- CreateIndex
CREATE UNIQUE INDEX "lead_d1_details_record_id_key" ON "lead_d1_details"("record_id");

-- CreateIndex
CREATE INDEX "lead_d1_details_call_status_lead_temperature_idx" ON "lead_d1_details"("call_status", "lead_temperature");

-- CreateIndex
CREATE INDEX "lead_d1_details_next_follow_up_at_idx" ON "lead_d1_details"("next_follow_up_at");

-- CreateIndex
CREATE UNIQUE INDEX "c1_connect_details_record_id_key" ON "c1_connect_details"("record_id");

-- CreateIndex
CREATE INDEX "c1_connect_details_connection_outcome_meeting_status_idx" ON "c1_connect_details"("connection_outcome", "meeting_status");

-- CreateIndex
CREATE UNIQUE INDEX "c2_clarity_details_record_id_key" ON "c2_clarity_details"("record_id");

-- CreateIndex
CREATE INDEX "c2_clarity_details_requirements_clear_meeting_validated_idx" ON "c2_clarity_details"("requirements_clear", "meeting_validated");

-- CreateIndex
CREATE UNIQUE INDEX "c3_collaboration_details_record_id_key" ON "c3_collaboration_details"("record_id");

-- CreateIndex
CREATE UNIQUE INDEX "c4_customer_details_record_id_key" ON "c4_customer_details"("record_id");

-- CreateIndex
CREATE UNIQUE INDEX "activities_idempotency_key_key" ON "activities"("idempotency_key");

-- CreateIndex
CREATE INDEX "activities_record_id_stage_occurred_at_idx" ON "activities"("record_id", "stage", "occurred_at");

-- CreateIndex
CREATE INDEX "activities_actor_id_occurred_at_idx" ON "activities"("actor_id", "occurred_at");

-- CreateIndex
CREATE INDEX "activities_occurred_at_idx" ON "activities"("occurred_at");

-- CreateIndex
CREATE UNIQUE INDEX "call_logs_activity_id_key" ON "call_logs"("activity_id");

-- CreateIndex
CREATE INDEX "call_logs_caller_id_stage_called_at_idx" ON "call_logs"("caller_id", "stage", "called_at");

-- CreateIndex
CREATE INDEX "call_logs_record_id_called_at_idx" ON "call_logs"("record_id", "called_at");

-- CreateIndex
CREATE INDEX "call_logs_call_status_called_at_idx" ON "call_logs"("call_status", "called_at");

-- CreateIndex
CREATE INDEX "follow_ups_scheduled_for_status_idx" ON "follow_ups"("scheduled_for", "status");

-- CreateIndex
CREATE INDEX "follow_ups_caller_id_scheduled_for_status_idx" ON "follow_ups"("caller_id", "scheduled_for", "status");

-- CreateIndex
CREATE INDEX "follow_ups_record_id_stage_idx" ON "follow_ups"("record_id", "stage");

-- CreateIndex
CREATE INDEX "meetings_scheduled_at_status_idx" ON "meetings"("scheduled_at", "status");

-- CreateIndex
CREATE INDEX "meetings_organizer_id_scheduled_at_idx" ON "meetings"("organizer_id", "scheduled_at");

-- CreateIndex
CREATE INDEX "meetings_record_id_stage_idx" ON "meetings"("record_id", "stage");

-- CreateIndex
CREATE UNIQUE INDEX "communication_templates_template_code_key" ON "communication_templates"("template_code");

-- CreateIndex
CREATE UNIQUE INDEX "communication_templates_current_version_id_key" ON "communication_templates"("current_version_id");

-- CreateIndex
CREATE INDEX "communication_templates_channel_crm_stage_status_idx" ON "communication_templates"("channel", "crm_stage", "status");

-- CreateIndex
CREATE INDEX "communication_templates_sector_sub_sector_idx" ON "communication_templates"("sector", "sub_sector");

-- CreateIndex
CREATE INDEX "template_versions_template_id_status_idx" ON "template_versions"("template_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "template_versions_template_id_version_number_key" ON "template_versions"("template_id", "version_number");

-- CreateIndex
CREATE INDEX "daily_targets_caller_id_target_date_stage_is_active_idx" ON "daily_targets"("caller_id", "target_date", "stage", "is_active");

-- CreateIndex
CREATE INDEX "daily_targets_target_date_stage_is_active_idx" ON "daily_targets"("target_date", "stage", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "daily_targets_caller_id_stage_target_date_revision_key" ON "daily_targets"("caller_id", "stage", "target_date", "revision");

-- CreateIndex
CREATE INDEX "import_batches_uploaded_by_id_created_at_idx" ON "import_batches"("uploaded_by_id", "created_at");

-- CreateIndex
CREATE INDEX "import_batches_file_hash_idx" ON "import_batches"("file_hash");

-- CreateIndex
CREATE INDEX "import_batches_status_idx" ON "import_batches"("status");

-- CreateIndex
CREATE INDEX "import_staging_rows_batch_id_validation_status_idx" ON "import_staging_rows"("batch_id", "validation_status");

-- CreateIndex
CREATE UNIQUE INDEX "import_staging_rows_batch_id_row_number_key" ON "import_staging_rows"("batch_id", "row_number");

-- CreateIndex
CREATE INDEX "export_logs_exported_by_id_created_at_idx" ON "export_logs"("exported_by_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_entity_type_entity_id_created_at_idx" ON "audit_logs"("entity_type", "entity_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_actor_id_created_at_idx" ON "audit_logs"("actor_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_action_created_at_idx" ON "audit_logs"("action", "created_at");

-- CreateIndex
CREATE INDEX "notifications_user_id_read_at_created_at_idx" ON "notifications"("user_id", "read_at", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "communication_deliveries_activity_id_key" ON "communication_deliveries"("activity_id");

-- CreateIndex
CREATE UNIQUE INDEX "communication_deliveries_idempotency_key_key" ON "communication_deliveries"("idempotency_key");

-- CreateIndex
CREATE INDEX "communication_deliveries_record_id_channel_created_at_idx" ON "communication_deliveries"("record_id", "channel", "created_at");

-- CreateIndex
CREATE INDEX "communication_deliveries_external_message_id_idx" ON "communication_deliveries"("external_message_id");

-- CreateIndex
CREATE INDEX "communication_deliveries_status_created_at_idx" ON "communication_deliveries"("status", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "communication_webhook_events_external_event_id_key" ON "communication_webhook_events"("external_event_id");

-- CreateIndex
CREATE INDEX "communication_webhook_events_provider_external_message_id_idx" ON "communication_webhook_events"("provider", "external_message_id");

-- CreateIndex
CREATE INDEX "communication_webhook_events_delivery_id_idx" ON "communication_webhook_events"("delivery_id");

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_active_role_id_fkey" FOREIGN KEY ("active_role_id") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contacts" ADD CONSTRAINT "contacts_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "master_records" ADD CONSTRAINT "master_records_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "master_records" ADD CONSTRAINT "master_records_primary_contact_id_fkey" FOREIGN KEY ("primary_contact_id") REFERENCES "contacts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "master_records" ADD CONSTRAINT "master_records_verified_by_id_fkey" FOREIGN KEY ("verified_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "master_records" ADD CONSTRAINT "master_records_current_caller_id_fkey" FOREIGN KEY ("current_caller_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "master_records" ADD CONSTRAINT "master_records_active_assignment_id_fkey" FOREIGN KEY ("active_assignment_id") REFERENCES "caller_assignments"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "master_records" ADD CONSTRAINT "master_records_import_batch_id_fkey" FOREIGN KEY ("import_batch_id") REFERENCES "import_batches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "caller_assignments" ADD CONSTRAINT "caller_assignments_record_id_fkey" FOREIGN KEY ("record_id") REFERENCES "master_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "caller_assignments" ADD CONSTRAINT "caller_assignments_caller_id_fkey" FOREIGN KEY ("caller_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "caller_assignments" ADD CONSTRAINT "caller_assignments_assigned_by_id_fkey" FOREIGN KEY ("assigned_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage_transitions" ADD CONSTRAINT "stage_transitions_record_id_fkey" FOREIGN KEY ("record_id") REFERENCES "master_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage_transitions" ADD CONSTRAINT "stage_transitions_moved_by_id_fkey" FOREIGN KEY ("moved_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_d1_details" ADD CONSTRAINT "lead_d1_details_record_id_fkey" FOREIGN KEY ("record_id") REFERENCES "master_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "c1_connect_details" ADD CONSTRAINT "c1_connect_details_record_id_fkey" FOREIGN KEY ("record_id") REFERENCES "master_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "c2_clarity_details" ADD CONSTRAINT "c2_clarity_details_record_id_fkey" FOREIGN KEY ("record_id") REFERENCES "master_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "c3_collaboration_details" ADD CONSTRAINT "c3_collaboration_details_record_id_fkey" FOREIGN KEY ("record_id") REFERENCES "master_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "c4_customer_details" ADD CONSTRAINT "c4_customer_details_record_id_fkey" FOREIGN KEY ("record_id") REFERENCES "master_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activities" ADD CONSTRAINT "activities_record_id_fkey" FOREIGN KEY ("record_id") REFERENCES "master_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activities" ADD CONSTRAINT "activities_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activities" ADD CONSTRAINT "activities_active_role_id_fkey" FOREIGN KEY ("active_role_id") REFERENCES "roles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "call_logs" ADD CONSTRAINT "call_logs_activity_id_fkey" FOREIGN KEY ("activity_id") REFERENCES "activities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "call_logs" ADD CONSTRAINT "call_logs_record_id_fkey" FOREIGN KEY ("record_id") REFERENCES "master_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "call_logs" ADD CONSTRAINT "call_logs_caller_id_fkey" FOREIGN KEY ("caller_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "follow_ups" ADD CONSTRAINT "follow_ups_record_id_fkey" FOREIGN KEY ("record_id") REFERENCES "master_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "follow_ups" ADD CONSTRAINT "follow_ups_caller_id_fkey" FOREIGN KEY ("caller_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meetings" ADD CONSTRAINT "meetings_record_id_fkey" FOREIGN KEY ("record_id") REFERENCES "master_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meetings" ADD CONSTRAINT "meetings_organizer_id_fkey" FOREIGN KEY ("organizer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "communication_templates" ADD CONSTRAINT "communication_templates_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "communication_templates" ADD CONSTRAINT "communication_templates_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "communication_templates" ADD CONSTRAINT "communication_templates_current_version_id_fkey" FOREIGN KEY ("current_version_id") REFERENCES "template_versions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "template_versions" ADD CONSTRAINT "template_versions_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "communication_templates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "template_versions" ADD CONSTRAINT "template_versions_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "template_versions" ADD CONSTRAINT "template_versions_approved_by_id_fkey" FOREIGN KEY ("approved_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_targets" ADD CONSTRAINT "daily_targets_caller_id_fkey" FOREIGN KEY ("caller_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_targets" ADD CONSTRAINT "daily_targets_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_targets" ADD CONSTRAINT "daily_targets_superseded_by_id_fkey" FOREIGN KEY ("superseded_by_id") REFERENCES "daily_targets"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "import_batches" ADD CONSTRAINT "import_batches_uploaded_by_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "import_staging_rows" ADD CONSTRAINT "import_staging_rows_batch_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "import_batches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "import_staging_rows" ADD CONSTRAINT "import_staging_rows_duplicate_of_record_id_fkey" FOREIGN KEY ("duplicate_of_record_id") REFERENCES "master_records"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "import_staging_rows" ADD CONSTRAINT "import_staging_rows_committed_record_id_fkey" FOREIGN KEY ("committed_record_id") REFERENCES "master_records"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "export_logs" ADD CONSTRAINT "export_logs_exported_by_id_fkey" FOREIGN KEY ("exported_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_active_role_id_fkey" FOREIGN KEY ("active_role_id") REFERENCES "roles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "communication_deliveries" ADD CONSTRAINT "communication_deliveries_record_id_fkey" FOREIGN KEY ("record_id") REFERENCES "master_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "communication_deliveries" ADD CONSTRAINT "communication_deliveries_activity_id_fkey" FOREIGN KEY ("activity_id") REFERENCES "activities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "communication_deliveries" ADD CONSTRAINT "communication_deliveries_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "communication_deliveries" ADD CONSTRAINT "communication_deliveries_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "communication_templates"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "communication_deliveries" ADD CONSTRAINT "communication_deliveries_template_version_id_fkey" FOREIGN KEY ("template_version_id") REFERENCES "template_versions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "communication_webhook_events" ADD CONSTRAINT "communication_webhook_events_delivery_id_fkey" FOREIGN KEY ("delivery_id") REFERENCES "communication_deliveries"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- ============================================================================
-- POSTGRESQL INTEGRITY CONSTRAINTS, PARTIAL UNIQUE INDEXES & CONSISTENCY TRIGGERS
-- ============================================================================

-- 1. Ensure at most one active CallerAssignment per MasterRecord
CREATE UNIQUE INDEX "uq_caller_assignments_one_active_per_record"
  ON "caller_assignments"("record_id")
  WHERE "is_active" = true;

-- 2. Ensure MasterRecord.active_assignment_id and current_caller_id are paired
ALTER TABLE "master_records"
  ADD CONSTRAINT "chk_master_records_assignment_pair"
  CHECK (
    ("active_assignment_id" IS NULL AND "current_caller_id" IS NULL)
    OR
    ("active_assignment_id" IS NOT NULL AND "current_caller_id" IS NOT NULL)
  );

-- 3. Deferred constraint triggers guaranteeing MasterRecord <-> CallerAssignment consistency at COMMIT
CREATE OR REPLACE FUNCTION "fn_check_master_record_assignment_consistency"()
RETURNS TRIGGER AS $$
DECLARE
  v_record_id TEXT;
  v_active_assignment_id TEXT;
  v_current_caller_id TEXT;
  v_match_count INTEGER;
BEGIN
  IF TG_TABLE_NAME = 'master_records' THEN
    v_record_id := NEW.id;
    v_active_assignment_id := NEW.active_assignment_id;
    v_current_caller_id := NEW.current_caller_id;
  ELSIF TG_TABLE_NAME = 'caller_assignments' THEN
    v_record_id := COALESCE(NEW.record_id, OLD.record_id);
    SELECT "active_assignment_id", "current_caller_id"
      INTO v_active_assignment_id, v_current_caller_id
      FROM "master_records"
      WHERE "id" = v_record_id;
    IF NOT FOUND THEN
      RETURN NULL;
    END IF;
  END IF;

  IF v_active_assignment_id IS NULL THEN
    IF v_current_caller_id IS NOT NULL THEN
      RAISE EXCEPTION 'MasterRecord % cannot have current_caller_id without active_assignment_id', v_record_id;
    END IF;
    SELECT COUNT(*) INTO v_match_count
      FROM "caller_assignments"
      WHERE "record_id" = v_record_id AND "is_active" = true;
    IF v_match_count > 0 THEN
      RAISE EXCEPTION 'MasterRecord % has active CallerAssignment rows while active_assignment_id is NULL', v_record_id;
    END IF;
  ELSE
    SELECT COUNT(*) INTO v_match_count
      FROM "caller_assignments"
      WHERE "id" = v_active_assignment_id
        AND "record_id" = v_record_id
        AND "caller_id" = v_current_caller_id
        AND "is_active" = true;
    IF v_match_count <> 1 THEN
      RAISE EXCEPTION 'MasterRecord % assignment state (assignment=%, caller=%) is inconsistent with caller_assignments',
        v_record_id, v_active_assignment_id, v_current_caller_id;
    END IF;
  END IF;

  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER "trg_master_records_assignment_consistency"
  AFTER INSERT OR UPDATE OF "active_assignment_id", "current_caller_id"
  ON "master_records"
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW
  EXECUTE FUNCTION "fn_check_master_record_assignment_consistency"();

CREATE CONSTRAINT TRIGGER "trg_caller_assignments_consistency"
  AFTER INSERT OR UPDATE OR DELETE
  ON "caller_assignments"
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW
  EXECUTE FUNCTION "fn_check_master_record_assignment_consistency"();

-- 4. Ensure at most one active DailyTarget per (caller, stage, target_date)
CREATE UNIQUE INDEX "uq_daily_targets_one_active"
  ON "daily_targets"("caller_id", "stage", "target_date")
  WHERE "is_active" = true;

ALTER TABLE "daily_targets"
  ADD CONSTRAINT "chk_daily_targets_counts"
  CHECK ("target_count" >= 0 AND "revision" >= 1);

-- 5. Prevent no-op stage transitions
ALTER TABLE "stage_transitions"
  ADD CONSTRAINT "chk_stage_transitions_distinct"
  CHECK ("from_stage" <> "to_stage");
