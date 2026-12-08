import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma.js";
import type { MasterDashboardFilter } from "./dashboard.validator.js";

export type PipelineStageKey = "MASTER" | "D1" | "C1" | "C2" | "C3" | "C4";

export interface MasterDashboardResponse {
  filters: {
    fromDate: string;
    toDate: string;
    callerId: string | null;
  };
  callers: Array<{
    id: string;
    fullName: string;
    designation: string;
  }>;
  kpis: {
    overallCompletion: {
      actual: number;
      target: number;
      percentage: number;
    };
    assignedRecords: {
      total: number;
      byStage: Record<PipelineStageKey, number>;
    };
    uniqueWorked: {
      count: number;
      totalActivities: number;
    };
    connectionRate: {
      connectedCalls: number;
      totalCalls: number;
      percentage: number;
    };
    meetings: {
      total: number;
      completed: number;
      scheduled: number;
    };
    leadToC4: {
      leadCount: number;
      c4Count: number;
      percentage: number;
    };
  };
  stageBreakdown: Array<{
    stage: PipelineStageKey;
    label: string;
    currentRecords: number;
    transitionsInPeriod: number;
    targetCount: number;
    actualCount: number;
    completionPercentage: number;
  }>;
  callerPerformance: Array<{
    callerId: string;
    fullName: string;
    designation: string;
    assignedRecords: number;
    uniqueWorked: number;
    totalCalls: number;
    connectedCalls: number;
    connectionRate: number;
    meetings: number;
    stageMoves: number;
    targetCount: number;
    actualCount: number;
    completionPercentage: number;
  }>;
  dailyTrend: Array<{
    date: string;
    uniqueWorked: number;
    calls: number;
    connectedCalls: number;
    meetings: number;
    stageMoves: number;
  }>;
  metricDefinitions: {
    overallCompletion: string;
    assignedRecords: string;
    uniqueWorked: string;
    connectionRate: string;
    meetings: string;
    leadToC4: string;
  };
}

const STAGE_LABELS: Record<PipelineStageKey, string> = {
  MASTER: "Master Data",
  D1: "Lead / D1",
  C1: "C1 — Connect",
  C2: "C2 — Clarity",
  C3: "C3 — Collaboration",
  C4: "C4 — Customer",
};

const ORDERED_STAGES: PipelineStageKey[] = ["MASTER", "D1", "C1", "C2", "C3", "C4"];

function roundPct(numerator: number, denominator: number): number {
  if (denominator <= 0) return 0;
  return Math.round((numerator / denominator) * 1000) / 10;
}

export function buildDateBounds(fromDate: string, toDate: string) {
  const fromStart = new Date(`${fromDate}T00:00:00.000Z`);
  const toEnd = new Date(`${toDate}T23:59:59.999Z`);
  const fromTargetDate = new Date(`${fromDate}T00:00:00.000Z`);
  const toTargetDate = new Date(`${toDate}T00:00:00.000Z`);
  return { fromStart, toEnd, fromTargetDate, toTargetDate };
}

export async function getMasterDashboardData(
  filter: MasterDashboardFilter,
): Promise<MasterDashboardResponse> {
  const { fromDate, toDate, callerId } = filter;
  const { fromStart, toEnd, fromTargetDate, toTargetDate } = buildDateBounds(
    fromDate,
    toDate,
  );

  const callerFilterActivities = callerId
    ? Prisma.sql`AND a.actor_id = ${callerId}`
    : Prisma.empty;
  const callerFilterCalls = callerId
    ? Prisma.sql`AND cl.caller_id = ${callerId}`
    : Prisma.empty;
  const callerFilterMeetings = callerId
    ? Prisma.sql`AND m.organizer_id = ${callerId}`
    : Prisma.empty;
  const callerFilterTransitions = callerId
    ? Prisma.sql`AND (st.moved_by_id = ${callerId} OR mr.current_caller_id = ${callerId})`
    : Prisma.empty;
  const callerFilterRecords = callerId
    ? Prisma.sql`AND mr.current_caller_id = ${callerId}`
    : Prisma.empty;
  const callerFilterTargets = callerId
    ? Prisma.sql`AND dt.caller_id = ${callerId}`
    : Prisma.empty;

  const [
    callers,
    assignedStageRows,
    uniqueWorkedRows,
    callSummaryRows,
    meetingSummaryRows,
    stageTransitionRows,
    leadCohortRows,
    c4ReachedRows,
    targetStageRows,
    d1ActualRows,
    callerRows,
    dailyTrendRows,
  ] = await Promise.all([
    prisma.user.findMany({
      where: { isActive: true },
      select: { id: true, fullName: true, designation: true },
      orderBy: { fullName: "asc" },
    }),

    prisma.$queryRaw<Array<{ stage: PipelineStageKey; count: number }>>(Prisma.sql`
      SELECT mr.current_stage::text AS stage, COUNT(*)::int AS count
      FROM master_records mr
      WHERE mr.deleted_at IS NULL
        AND mr.current_caller_id IS NOT NULL
        ${callerFilterRecords}
      GROUP BY mr.current_stage
    `),

    prisma.$queryRaw<Array<{ unique_worked: number; total_activities: number }>>(Prisma.sql`
      SELECT
        COUNT(DISTINCT a.record_id)::int AS unique_worked,
        COUNT(a.id)::int AS total_activities
      FROM activities a
      INNER JOIN master_records mr ON mr.id = a.record_id
      WHERE mr.deleted_at IS NULL
        AND a.occurred_at >= ${fromStart}
        AND a.occurred_at <= ${toEnd}
        ${callerFilterActivities}
    `),

    prisma.$queryRaw<Array<{ total_calls: number; connected_calls: number }>>(Prisma.sql`
      SELECT
        COUNT(cl.id)::int AS total_calls,
        COUNT(cl.id) FILTER (WHERE cl.call_status IN ('CONNECTED', 'ANSWERED'))::int AS connected_calls
      FROM call_logs cl
      INNER JOIN master_records mr ON mr.id = cl.record_id
      WHERE mr.deleted_at IS NULL
        AND cl.called_at >= ${fromStart}
        AND cl.called_at <= ${toEnd}
        ${callerFilterCalls}
    `),

    prisma.$queryRaw<Array<{ total: number; completed: number; scheduled: number }>>(Prisma.sql`
      SELECT
        COUNT(m.id) FILTER (WHERE m.status <> 'CANCELLED')::int AS total,
        COUNT(m.id) FILTER (WHERE m.status = 'COMPLETED')::int AS completed,
        COUNT(m.id) FILTER (WHERE m.status IN ('SCHEDULED', 'RESCHEDULED'))::int AS scheduled
      FROM meetings m
      INNER JOIN master_records mr ON mr.id = m.record_id
      WHERE mr.deleted_at IS NULL
        AND m.scheduled_at >= ${fromStart}
        AND m.scheduled_at <= ${toEnd}
        ${callerFilterMeetings}
    `),

    prisma.$queryRaw<Array<{ to_stage: PipelineStageKey; distinct_records: number }>>(Prisma.sql`
      SELECT
        st.to_stage::text AS to_stage,
        COUNT(DISTINCT st.record_id)::int AS distinct_records
      FROM stage_transitions st
      INNER JOIN master_records mr ON mr.id = st.record_id
      WHERE mr.deleted_at IS NULL
        AND st.transitioned_at >= ${fromStart}
        AND st.transitioned_at <= ${toEnd}
        ${callerFilterTransitions}
      GROUP BY st.to_stage
    `),

    prisma.$queryRaw<Array<{ lead_count: number }>>(Prisma.sql`
      SELECT COUNT(DISTINCT mr.id)::int AS lead_count
      FROM master_records mr
      LEFT JOIN stage_transitions st ON st.record_id = mr.id AND st.to_stage = 'D1'
      WHERE mr.deleted_at IS NULL
        ${callerFilterRecords}
        AND (
          mr.current_stage IN ('D1', 'C1', 'C2', 'C3', 'C4')
          OR (st.id IS NOT NULL AND st.transitioned_at <= ${toEnd})
        )
    `),

    prisma.$queryRaw<Array<{ c4_count: number }>>(Prisma.sql`
      SELECT COUNT(DISTINCT st.record_id)::int AS c4_count
      FROM stage_transitions st
      INNER JOIN master_records mr ON mr.id = st.record_id
      WHERE mr.deleted_at IS NULL
        AND st.to_stage = 'C4'
        AND st.transitioned_at >= ${fromStart}
        AND st.transitioned_at <= ${toEnd}
        ${callerFilterTransitions}
    `),

    prisma.$queryRaw<Array<{ stage: PipelineStageKey; target_count: number }>>(Prisma.sql`
      SELECT dt.stage::text AS stage, COALESCE(SUM(dt.target_count), 0)::int AS target_count
      FROM daily_targets dt
      WHERE dt.is_active = true
        AND dt.target_date >= ${fromTargetDate}::date
        AND dt.target_date <= ${toTargetDate}::date
        ${callerFilterTargets}
      GROUP BY dt.stage
    `),

    prisma.$queryRaw<Array<{ d1_worked: number }>>(Prisma.sql`
      SELECT COUNT(DISTINCT cl.record_id)::int AS d1_worked
      FROM call_logs cl
      INNER JOIN master_records mr ON mr.id = cl.record_id
      WHERE mr.deleted_at IS NULL
        AND cl.stage = 'D1'
        AND cl.called_at >= ${fromStart}
        AND cl.called_at <= ${toEnd}
        ${callerFilterCalls}
    `),

    prisma.$queryRaw<
      Array<{
        caller_id: string;
        full_name: string;
        designation: string;
        assigned_records: number;
        unique_worked: number;
        total_calls: number;
        connected_calls: number;
        meetings: number;
        stage_moves: number;
        target_count: number;
        actual_count: number;
      }>
    >(Prisma.sql`
      SELECT
        u.id AS caller_id,
        u.full_name,
        u.designation,
        COALESCE((
          SELECT COUNT(*)::int
          FROM master_records mr
          WHERE mr.deleted_at IS NULL AND mr.current_caller_id = u.id
        ), 0) AS assigned_records,
        COALESCE((
          SELECT COUNT(DISTINCT a.record_id)::int
          FROM activities a
          INNER JOIN master_records mr ON mr.id = a.record_id
          WHERE mr.deleted_at IS NULL
            AND a.actor_id = u.id
            AND a.occurred_at >= ${fromStart}
            AND a.occurred_at <= ${toEnd}
        ), 0) AS unique_worked,
        COALESCE((
          SELECT COUNT(cl.id)::int
          FROM call_logs cl
          INNER JOIN master_records mr ON mr.id = cl.record_id
          WHERE mr.deleted_at IS NULL
            AND cl.caller_id = u.id
            AND cl.called_at >= ${fromStart}
            AND cl.called_at <= ${toEnd}
        ), 0) AS total_calls,
        COALESCE((
          SELECT COUNT(cl.id)::int
          FROM call_logs cl
          INNER JOIN master_records mr ON mr.id = cl.record_id
          WHERE mr.deleted_at IS NULL
            AND cl.caller_id = u.id
            AND cl.call_status IN ('CONNECTED', 'ANSWERED')
            AND cl.called_at >= ${fromStart}
            AND cl.called_at <= ${toEnd}
        ), 0) AS connected_calls,
        COALESCE((
          SELECT COUNT(m.id)::int
          FROM meetings m
          INNER JOIN master_records mr ON mr.id = m.record_id
          WHERE mr.deleted_at IS NULL
            AND m.organizer_id = u.id
            AND m.status <> 'CANCELLED'
            AND m.scheduled_at >= ${fromStart}
            AND m.scheduled_at <= ${toEnd}
        ), 0) AS meetings,
        COALESCE((
          SELECT COUNT(DISTINCT st.record_id)::int
          FROM stage_transitions st
          INNER JOIN master_records mr ON mr.id = st.record_id
          WHERE mr.deleted_at IS NULL
            AND st.moved_by_id = u.id
            AND st.transitioned_at >= ${fromStart}
            AND st.transitioned_at <= ${toEnd}
        ), 0) AS stage_moves,
        COALESCE((
          SELECT SUM(dt.target_count)::int
          FROM daily_targets dt
          WHERE dt.caller_id = u.id
            AND dt.is_active = true
            AND dt.target_date >= ${fromTargetDate}::date
            AND dt.target_date <= ${toTargetDate}::date
        ), 0) AS target_count,
        (
          COALESCE((
            SELECT COUNT(DISTINCT cl.record_id)::int
            FROM call_logs cl
            INNER JOIN master_records mr ON mr.id = cl.record_id
            WHERE mr.deleted_at IS NULL
              AND cl.caller_id = u.id
              AND cl.stage = 'D1'
              AND cl.called_at >= ${fromStart}
              AND cl.called_at <= ${toEnd}
          ), 0) +
          COALESCE((
            SELECT COUNT(DISTINCT st.record_id)::int
            FROM stage_transitions st
            INNER JOIN master_records mr ON mr.id = st.record_id
            WHERE mr.deleted_at IS NULL
              AND st.moved_by_id = u.id
              AND st.to_stage IN ('C1', 'C2', 'C3', 'C4')
              AND st.transitioned_at >= ${fromStart}
              AND st.transitioned_at <= ${toEnd}
          ), 0)
        )::int AS actual_count
      FROM users u
      WHERE u.is_active = true
        ${callerId ? Prisma.sql`AND u.id = ${callerId}` : Prisma.empty}
      ORDER BY u.full_name ASC
    `),

    prisma.$queryRaw<
      Array<{
        day: string;
        unique_worked: number;
        calls: number;
        connected_calls: number;
        meetings: number;
        stage_moves: number;
      }>
    >(Prisma.sql`
      WITH days AS (
        SELECT generate_series(${fromTargetDate}::date, ${toTargetDate}::date, '1 day'::interval)::date AS d
      )
      SELECT
        to_char(days.d, 'YYYY-MM-DD') AS day,
        COALESCE((
          SELECT COUNT(DISTINCT a.record_id)::int
          FROM activities a
          INNER JOIN master_records mr ON mr.id = a.record_id
          WHERE mr.deleted_at IS NULL
            AND a.occurred_at::date = days.d
            ${callerFilterActivities}
        ), 0) AS unique_worked,
        COALESCE((
          SELECT COUNT(cl.id)::int
          FROM call_logs cl
          INNER JOIN master_records mr ON mr.id = cl.record_id
          WHERE mr.deleted_at IS NULL
            AND cl.called_at::date = days.d
            ${callerFilterCalls}
        ), 0) AS calls,
        COALESCE((
          SELECT COUNT(cl.id)::int
          FROM call_logs cl
          INNER JOIN master_records mr ON mr.id = cl.record_id
          WHERE mr.deleted_at IS NULL
            AND cl.call_status IN ('CONNECTED', 'ANSWERED')
            AND cl.called_at::date = days.d
            ${callerFilterCalls}
        ), 0) AS connected_calls,
        COALESCE((
          SELECT COUNT(m.id)::int
          FROM meetings m
          INNER JOIN master_records mr ON mr.id = m.record_id
          WHERE mr.deleted_at IS NULL
            AND m.status <> 'CANCELLED'
            AND m.scheduled_at::date = days.d
            ${callerFilterMeetings}
        ), 0) AS meetings,
        COALESCE((
          SELECT COUNT(DISTINCT st.record_id)::int
          FROM stage_transitions st
          INNER JOIN master_records mr ON mr.id = st.record_id
          WHERE mr.deleted_at IS NULL
            AND st.transitioned_at::date = days.d
            ${callerFilterTransitions}
        ), 0) AS stage_moves
      FROM days
      ORDER BY days.d ASC
    `),
  ]);

  const byStage: Record<PipelineStageKey, number> = {
    MASTER: 0,
    D1: 0,
    C1: 0,
    C2: 0,
    C3: 0,
    C4: 0,
  };
  for (const row of assignedStageRows) {
    if (row.stage in byStage) {
      byStage[row.stage] = row.count;
    }
  }
  const assignedTotal = Object.values(byStage).reduce((acc, v) => acc + v, 0);

  const transitionMap = new Map<PipelineStageKey, number>();
  for (const row of stageTransitionRows) {
    transitionMap.set(row.to_stage, row.distinct_records);
  }

  const targetMap = new Map<PipelineStageKey, number>();
  for (const row of targetStageRows) {
    targetMap.set(row.stage, row.target_count);
  }

  const d1Actual = d1ActualRows[0]?.d1_worked ?? 0;

  const stageBreakdown = ORDERED_STAGES.map((stage) => {
    const transitionsInPeriod = transitionMap.get(stage) ?? 0;
    const targetCount = targetMap.get(stage) ?? 0;
    const actualCount = stage === "D1" ? d1Actual : transitionsInPeriod;
    return {
      stage,
      label: STAGE_LABELS[stage],
      currentRecords: byStage[stage],
      transitionsInPeriod,
      targetCount,
      actualCount,
      completionPercentage: roundPct(actualCount, targetCount),
    };
  });

  const overallTarget = stageBreakdown
    .filter((s) => s.stage !== "MASTER")
    .reduce((acc, s) => acc + s.targetCount, 0);
  const overallActual = stageBreakdown
    .filter((s) => s.stage !== "MASTER")
    .reduce((acc, s) => acc + s.actualCount, 0);

  const uniqueWorked = uniqueWorkedRows[0]?.unique_worked ?? 0;
  const totalActivities = uniqueWorkedRows[0]?.total_activities ?? 0;

  const totalCalls = callSummaryRows[0]?.total_calls ?? 0;
  const connectedCalls = callSummaryRows[0]?.connected_calls ?? 0;

  const meetingsTotal = meetingSummaryRows[0]?.total ?? 0;
  const meetingsCompleted = meetingSummaryRows[0]?.completed ?? 0;
  const meetingsScheduled = meetingSummaryRows[0]?.scheduled ?? 0;

  const leadCount = leadCohortRows[0]?.lead_count ?? 0;
  const c4Count = c4ReachedRows[0]?.c4_count ?? 0;

  return {
    filters: {
      fromDate,
      toDate,
      callerId: callerId ?? null,
    },
    callers,
    kpis: {
      overallCompletion: {
        actual: overallActual,
        target: overallTarget,
        percentage: roundPct(overallActual, overallTarget),
      },
      assignedRecords: {
        total: assignedTotal,
        byStage,
      },
      uniqueWorked: {
        count: uniqueWorked,
        totalActivities,
      },
      connectionRate: {
        connectedCalls,
        totalCalls,
        percentage: roundPct(connectedCalls, totalCalls),
      },
      meetings: {
        total: meetingsTotal,
        completed: meetingsCompleted,
        scheduled: meetingsScheduled,
      },
      leadToC4: {
        leadCount,
        c4Count,
        percentage: roundPct(c4Count, leadCount),
      },
    },
    stageBreakdown,
    callerPerformance: callerRows.map((row) => ({
      callerId: row.caller_id,
      fullName: row.full_name,
      designation: row.designation,
      assignedRecords: row.assigned_records,
      uniqueWorked: row.unique_worked,
      totalCalls: row.total_calls,
      connectedCalls: row.connected_calls,
      connectionRate: roundPct(row.connected_calls, row.total_calls),
      meetings: row.meetings,
      stageMoves: row.stage_moves,
      targetCount: row.target_count,
      actualCount: row.actual_count,
      completionPercentage: roundPct(row.actual_count, row.target_count),
    })),
    dailyTrend: dailyTrendRows.map((row) => ({
      date: row.day,
      uniqueWorked: row.unique_worked,
      calls: row.calls,
      connectedCalls: row.connected_calls,
      meetings: row.meetings,
      stageMoves: row.stage_moves,
    })),
    metricDefinitions: {
      overallCompletion:
        "Sum of distinct D1 calls + C1–C4 stage advances in period divided by active DailyTarget counts in period.",
      assignedRecords:
        "Active non-deleted MasterRecord count currently assigned to a caller (filtered by caller when selected).",
      uniqueWorked:
        "Distinct non-deleted MasterRecord count with at least one Activity in the selected date range.",
      connectionRate:
        "CallLog records with status CONNECTED or ANSWERED divided by total CallLog records in period.",
      meetings:
        "Non-cancelled Meeting records scheduled within the selected date range.",
      leadToC4:
        "Distinct records transitioning to C4 in period divided by total records that reached D1 or later.",
    },
  };
}
