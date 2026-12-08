-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PipelineStage" ADD VALUE 'WON';
ALTER TYPE "PipelineStage" ADD VALUE 'LOST';
ALTER TYPE "PipelineStage" ADD VALUE 'ON_HOLD';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "LeadTemperature" ADD VALUE 'POTENTIAL';
ALTER TYPE "LeadTemperature" ADD VALUE 'NOT_QUALIFIED';
ALTER TYPE "LeadTemperature" ADD VALUE 'EXCELLENT';
ALTER TYPE "LeadTemperature" ADD VALUE 'GOOD';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "CallStatus" ADD VALUE 'WRONG_PERSON';
ALTER TYPE "CallStatus" ADD VALUE 'NOT_REACHABLE';
ALTER TYPE "CallStatus" ADD VALUE 'NEGOTIATION_COMPLETED';
ALTER TYPE "CallStatus" ADD VALUE 'MEETING_COMPLETED';
ALTER TYPE "CallStatus" ADD VALUE 'COMMERCIAL_DISCUSSED';
ALTER TYPE "CallStatus" ADD VALUE 'PAYMENT_RECEIVED';

-- AlterEnum
ALTER TYPE "MeetingStatus" ADD VALUE 'PROPOSED';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "CommunicationStatus" ADD VALUE 'SENT';
ALTER TYPE "CommunicationStatus" ADD VALUE 'CALLER_CONFIRMED_SENT';
ALTER TYPE "CommunicationStatus" ADD VALUE 'WHATSAPP_OPENED';

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "legacy_role" TEXT,
ADD COLUMN     "legacy_user_id" TEXT,
ALTER COLUMN "email" DROP NOT NULL,
ALTER COLUMN "password_hash" DROP NOT NULL,
ALTER COLUMN "designation" DROP NOT NULL;

-- AlterTable
ALTER TABLE "companies" ADD COLUMN     "city_normalized" TEXT,
ADD COLUMN     "turnover_range" TEXT;

-- AlterTable
ALTER TABLE "contacts" ADD COLUMN     "contact_role" TEXT,
ADD COLUMN     "validation_warnings" JSONB,
ALTER COLUMN "full_name" DROP NOT NULL;

-- AlterTable
ALTER TABLE "master_records" ADD COLUMN     "advance_amount" DECIMAL(16,2),
ADD COLUMN     "business_details" TEXT,
ADD COLUMN     "c2_at" TIMESTAMP(3),
ADD COLUMN     "c4_at" TIMESTAMP(3),
ADD COLUMN     "contract_status" TEXT,
ADD COLUMN     "currency" TEXT,
ADD COLUMN     "customer_since" TIMESTAMP(3),
ADD COLUMN     "customer_status" TEXT,
ADD COLUMN     "customer_type" TEXT,
ADD COLUMN     "deal_status" TEXT,
ADD COLUMN     "deal_value" DECIMAL(16,2),
ADD COLUMN     "duplicate_of" TEXT,
ADD COLUMN     "duplicate_status" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "lead_readiness" TEXT,
ADD COLUMN     "legacy_assigned_caller_name" TEXT,
ADD COLUMN     "legacy_stage" TEXT,
ADD COLUMN     "legacy_verification_status" TEXT,
ADD COLUMN     "notes" TEXT,
ADD COLUMN     "onboarding_status" TEXT,
ADD COLUMN     "payment_status" TEXT,
ADD COLUMN     "project_service" TEXT,
ADD COLUMN     "project_start_date" DATE,
ADD COLUMN     "source_details" TEXT,
ADD COLUMN     "source_updated_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "caller_assignments" ALTER COLUMN "assigned_by_id" DROP NOT NULL;

-- AlterTable
ALTER TABLE "stage_transitions" ADD COLUMN     "legacy_from_stage" TEXT,
ADD COLUMN     "legacy_to_stage" TEXT;

-- AlterTable
ALTER TABLE "activities" ADD COLUMN     "activity_label" TEXT,
ADD COLUMN     "actual_closing_date" DATE,
ADD COLUMN     "advance_amount" DECIMAL(16,2),
ADD COLUMN     "commercial_status" TEXT,
ADD COLUMN     "communication_channels" TEXT,
ADD COLUMN     "competitor_status" TEXT,
ADD COLUMN     "contract_status" TEXT,
ADD COLUMN     "currency" TEXT,
ADD COLUMN     "customer_status" TEXT,
ADD COLUMN     "customer_type" TEXT,
ADD COLUMN     "deal_status" TEXT,
ADD COLUMN     "deal_value" DECIMAL(16,2),
ADD COLUMN     "decision_status" TEXT,
ADD COLUMN     "demo_status" TEXT,
ADD COLUMN     "documents_shared_text" TEXT,
ADD COLUMN     "expected_closing_date" DATE,
ADD COLUMN     "lead_response" TEXT,
ADD COLUMN     "lead_temperature" "LeadTemperature",
ADD COLUMN     "legacy_call_status" TEXT,
ADD COLUMN     "legacy_lead_temperature" TEXT,
ADD COLUMN     "legacy_meeting_status" TEXT,
ADD COLUMN     "loss_reason" TEXT,
ADD COLUMN     "meeting_required" BOOLEAN,
ADD COLUMN     "next_action" TEXT,
ADD COLUMN     "next_follow_up_at" TIMESTAMP(3),
ADD COLUMN     "onboarding_status" TEXT,
ADD COLUMN     "payment_status" TEXT,
ADD COLUMN     "payment_terms" TEXT,
ADD COLUMN     "project_service" TEXT,
ADD COLUMN     "project_start_date" DATE,
ADD COLUMN     "proposal_status" TEXT,
ADD COLUMN     "purchase_order_status" TEXT,
ADD COLUMN     "scope_status" TEXT,
ADD COLUMN     "solution_fit" TEXT,
ADD COLUMN     "solution_type" TEXT,
ADD COLUMN     "source_updated_at" TIMESTAMP(3),
ADD COLUMN     "stage_decision" TEXT,
ADD COLUMN     "stage_outcome" TEXT;

-- AlterTable
ALTER TABLE "call_logs" ADD COLUMN     "legacy_call_status" TEXT;

-- AlterTable
ALTER TABLE "meetings" ADD COLUMN     "agenda" TEXT,
ADD COLUMN     "legacy_status" TEXT,
ADD COLUMN     "meeting_date" DATE,
ADD COLUMN     "meeting_link" TEXT,
ADD COLUMN     "meeting_time" TEXT,
ADD COLUMN     "meeting_type" TEXT,
ADD COLUMN     "outcome" TEXT,
ALTER COLUMN "scheduled_at" DROP NOT NULL;

-- AlterTable
ALTER TABLE "communication_templates" ADD COLUMN     "applicable_stages" TEXT,
ADD COLUMN     "attachment_urls" TEXT,
ADD COLUMN     "banner_asset_id" TEXT,
ADD COLUMN     "cta_label" TEXT,
ADD COLUMN     "cta_url" TEXT,
ADD COLUMN     "is_default" BOOLEAN,
ADD COLUMN     "legacy_crm_stage" TEXT,
ADD COLUMN     "purpose" TEXT,
ADD COLUMN     "step_order" INTEGER;

-- AlterTable
ALTER TABLE "daily_targets" ADD COLUMN     "legacy_source_column" TEXT,
ADD COLUMN     "legacy_status" TEXT,
ADD COLUMN     "legacy_target_id" TEXT,
ADD COLUMN     "notes" TEXT;

-- AlterTable
ALTER TABLE "communication_deliveries" ADD COLUMN     "completed_at" TIMESTAMP(3),
ADD COLUMN     "external_thread_id" TEXT,
ADD COLUMN     "legacy_caller_name" TEXT,
ADD COLUMN     "legacy_request_id" TEXT,
ADD COLUMN     "legacy_status" TEXT,
ADD COLUMN     "legacy_template_id" TEXT,
ADD COLUMN     "legacy_template_version" TEXT,
ADD COLUMN     "manual_outcome" TEXT,
ADD COLUMN     "next_follow_up_at" TIMESTAMP(3),
ADD COLUMN     "purpose" TEXT,
ADD COLUMN     "sender_email" TEXT;

-- CreateTable
CREATE TABLE "documents_shared" (
    "id" TEXT NOT NULL,
    "record_id" TEXT NOT NULL,
    "stage" "PipelineStage" NOT NULL,
    "legacy_stage" TEXT,
    "document_type" TEXT NOT NULL,
    "document_name" TEXT,
    "document_url" TEXT,
    "shared_via" TEXT,
    "shared_at" TIMESTAMP(3),
    "shared_by_id" TEXT,
    "legacy_caller_name" TEXT,
    "notes" TEXT,
    "legacy_share_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "documents_shared_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sender_profiles" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "designation" TEXT,
    "mobile" TEXT,
    "display_email" TEXT,
    "reply_to_email" TEXT,
    "signature_html" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "legacy_updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sender_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lookup_values" (
    "id" TEXT NOT NULL,
    "list_type" TEXT NOT NULL,
    "parent" TEXT,
    "value" TEXT NOT NULL,
    "sort_order" INTEGER,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lookup_values_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "system_settings" (
    "id" TEXT NOT NULL,
    "scope" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT,
    "description" TEXT,
    "is_active" BOOLEAN,
    "legacy_updated_by" TEXT,
    "source_updated_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "system_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "legacy_audit_logs" (
    "id" TEXT NOT NULL,
    "source_row" INTEGER NOT NULL,
    "occurred_at" TIMESTAMP(3),
    "legacy_user_id" TEXT,
    "user_name" TEXT,
    "action" TEXT NOT NULL,
    "entity" TEXT,
    "entity_id" TEXT,
    "payload" TEXT,
    "legacy_audit_id" TEXT,
    "entity_type" TEXT,
    "details" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "legacy_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "migration_runs" (
    "id" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "source_workbook" TEXT NOT NULL,
    "source_sha1" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "summary_json" JSONB,
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMP(3),
    "executed_by_id" TEXT,

    CONSTRAINT "migration_runs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "migration_quarantine" (
    "id" TEXT NOT NULL,
    "run_id" TEXT NOT NULL,
    "workbook" TEXT NOT NULL,
    "sheet" TEXT NOT NULL,
    "row_number" INTEGER NOT NULL,
    "original_id" TEXT,
    "reason_code" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "raw_json" JSONB NOT NULL,
    "review_status" TEXT NOT NULL DEFAULT 'PENDING_REVIEW',
    "reviewed_by_id" TEXT,
    "reviewed_at" TIMESTAMP(3),
    "review_notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "migration_quarantine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "legacy_id_map" (
    "id" TEXT NOT NULL,
    "run_id" TEXT NOT NULL,
    "workbook" TEXT NOT NULL,
    "sheet" TEXT NOT NULL,
    "row_number" INTEGER NOT NULL,
    "original_id" TEXT,
    "target_table" TEXT NOT NULL,
    "target_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "legacy_id_map_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "documents_shared_record_id_stage_idx" ON "documents_shared"("record_id", "stage");

-- CreateIndex
CREATE INDEX "documents_shared_shared_by_id_shared_at_idx" ON "documents_shared"("shared_by_id", "shared_at");

-- CreateIndex
CREATE INDEX "sender_profiles_user_id_idx" ON "sender_profiles"("user_id");

-- CreateIndex
CREATE INDEX "lookup_values_list_type_is_active_sort_order_idx" ON "lookup_values"("list_type", "is_active", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "lookup_values_list_type_parent_value_key" ON "lookup_values"("list_type", "parent", "value");

-- CreateIndex
CREATE UNIQUE INDEX "system_settings_scope_key_key" ON "system_settings"("scope", "key");

-- CreateIndex
CREATE INDEX "legacy_audit_logs_legacy_user_id_occurred_at_idx" ON "legacy_audit_logs"("legacy_user_id", "occurred_at");

-- CreateIndex
CREATE INDEX "legacy_audit_logs_entity_entity_id_idx" ON "legacy_audit_logs"("entity", "entity_id");

-- CreateIndex
CREATE INDEX "legacy_audit_logs_action_idx" ON "legacy_audit_logs"("action");

-- CreateIndex
CREATE INDEX "migration_quarantine_sheet_reason_code_idx" ON "migration_quarantine"("sheet", "reason_code");

-- CreateIndex
CREATE INDEX "migration_quarantine_review_status_idx" ON "migration_quarantine"("review_status");

-- CreateIndex
CREATE INDEX "legacy_id_map_sheet_original_id_idx" ON "legacy_id_map"("sheet", "original_id");

-- CreateIndex
CREATE UNIQUE INDEX "legacy_id_map_target_table_target_id_key" ON "legacy_id_map"("target_table", "target_id");

-- CreateIndex
CREATE UNIQUE INDEX "users_legacy_user_id_key" ON "users"("legacy_user_id");

-- CreateIndex
CREATE UNIQUE INDEX "communication_deliveries_legacy_request_id_key" ON "communication_deliveries"("legacy_request_id");

-- AddForeignKey
ALTER TABLE "documents_shared" ADD CONSTRAINT "documents_shared_record_id_fkey" FOREIGN KEY ("record_id") REFERENCES "master_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documents_shared" ADD CONSTRAINT "documents_shared_shared_by_id_fkey" FOREIGN KEY ("shared_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sender_profiles" ADD CONSTRAINT "sender_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "migration_quarantine" ADD CONSTRAINT "migration_quarantine_run_id_fkey" FOREIGN KEY ("run_id") REFERENCES "migration_runs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "legacy_id_map" ADD CONSTRAINT "legacy_id_map_run_id_fkey" FOREIGN KEY ("run_id") REFERENCES "migration_runs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

