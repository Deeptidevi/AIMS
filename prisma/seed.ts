import path from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";
import dotenv from "dotenv";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, "../.env") });

const prisma = new PrismaClient();

const PERMISSIONS = [
  { code: "dashboard:read", resource: "dashboard", action: "read", description: "View Master Dashboard" },
  { code: "master_data:read", resource: "master_data", action: "read", description: "View Master Data records" },
  { code: "master_data:write", resource: "master_data", action: "write", description: "Create and edit Master Data" },
  { code: "master_data:assign", resource: "master_data", action: "assign", description: "Assign records to callers" },
  { code: "master_data:delete", resource: "master_data", action: "delete", description: "Soft-delete Master Data" },
  { code: "content:read", resource: "content", action: "read", description: "View Communication Content Table" },
  { code: "content:write", resource: "content", action: "write", description: "Create and edit templates" },
  { code: "content:approve", resource: "content", action: "approve", description: "Approve communication templates" },
  { code: "targets:read", resource: "targets", action: "read", description: "View Targets" },
  { code: "targets:write", resource: "targets", action: "write", description: "Create and revise daily targets" },
  { code: "pipeline:d1", resource: "pipeline_d1", action: "write", description: "Work Lead / D1 stage" },
  { code: "pipeline:c1", resource: "pipeline_c1", action: "write", description: "Work C1 Connect stage" },
  { code: "pipeline:c2", resource: "pipeline_c2", action: "write", description: "Work C2 Clarity stage" },
  { code: "pipeline:c3", resource: "pipeline_c3", action: "write", description: "Work C3 Collaboration stage" },
  { code: "pipeline:c4", resource: "pipeline_c4", action: "write", description: "Work C4 Customer stage" },
  { code: "users:read", resource: "users", action: "read", description: "List active users and callers" },
  { code: "roles:read", resource: "roles", action: "read", description: "Inspect role and permission matrix" },
  { code: "system:manage", resource: "*", action: "manage", description: "Full system administration" },

  // AIM HRMS Module Permissions
  { code: "hr:dashboard:read", resource: "hr:dashboard", action: "read", description: "View HR Management dashboard metrics and activity" },
  { code: "hr:requirements:read", resource: "hr:requirements", action: "read", description: "View job requirements and job descriptions" },
  { code: "hr:requirements:create", resource: "hr:requirements", action: "create", description: "Create job requirements and draft job descriptions" },
  { code: "hr:requirements:update", resource: "hr:requirements", action: "update", description: "Update and approve job requirements and job descriptions" },
  { code: "hr:candidates:read", resource: "hr:candidates", action: "read", description: "View candidate profiles and applications" },
  { code: "hr:candidates:create", resource: "hr:candidates", action: "create", description: "Create candidate profiles and intake applications" },
  { code: "hr:candidates:update", resource: "hr:candidates", action: "update", description: "Advance pipeline stages and update candidate details" },
  { code: "hr:interviews:manage", resource: "hr:interviews", action: "manage", description: "Manage PPT rounds, interviews, panels, and feedback" },
  { code: "hr:offers:approve", resource: "hr:offers", action: "approve", description: "Approve selection decisions and issue offer letters" },
  { code: "hr:documents:manage", resource: "hr:documents", action: "manage", description: "Upload, preview, and verify candidate and employee documents" },
  { code: "hr:employees:manage", resource: "hr:employees", action: "manage", description: "Convert candidates to employees and manage onboarding" },
  { code: "hr:training:manage", resource: "hr:training", action: "manage", description: "Manage training programs, sessions, attendance, and assessments" },
  { code: "hr:idcards:manage", resource: "hr:idcards", action: "manage", description: "Issue, regenerate, and revoke employee virtual ID cards" },
  { code: "hr:settings:manage", resource: "hr:settings", action: "manage", description: "Configure HR company branding, PPT criteria, and HR Executive permissions" },
] as const;

const HR_ALL_PERMISSION_CODES = [
  "hr:dashboard:read",
  "hr:requirements:read",
  "hr:requirements:create",
  "hr:requirements:update",
  "hr:candidates:read",
  "hr:candidates:create",
  "hr:candidates:update",
  "hr:interviews:manage",
  "hr:offers:approve",
  "hr:documents:manage",
  "hr:employees:manage",
  "hr:training:manage",
  "hr:idcards:manage",
  "hr:settings:manage",
] as const;

const HR_EXECUTIVE_DEFAULT_PERMISSION_CODES = [
  "hr:dashboard:read",
  "hr:requirements:read",
  "hr:candidates:read",
  "hr:candidates:create",
  "hr:candidates:update",
  "hr:interviews:manage",
  "hr:documents:manage",
  "hr:training:manage",
] as const;

const ROLES = [
  {
    code: "OPERATIONS_ADMIN",
    name: "Operations Admin",
    description: "Configurable full-access operations profile for initial platform setup",
    isSystem: true,
    permissionCodes: PERMISSIONS.map((p) => p.code),
  },
  {
    code: "ADMIN",
    name: "Admin",
    description: "Platform & HRMS administrator with complete access across Sales Journey and HR Management",
    isSystem: true,
    permissionCodes: PERMISSIONS.map((p) => p.code),
  },
  {
    code: "HR_MANAGER",
    name: "HR Manager",
    description: "Complete HR operational access across recruitment, offers, onboarding, training, ID cards, and HR settings",
    isSystem: true,
    permissionCodes: [...HR_ALL_PERMISSION_CODES],
  },
  {
    code: "HR_EXECUTIVE",
    name: "HR Executive",
    description: "Permission-controlled HR operations profile configured via HR Settings",
    isSystem: true,
    permissionCodes: [...HR_EXECUTIVE_DEFAULT_PERMISSION_CODES],
  },
  {
    code: "SALES_MANAGER",
    name: "Sales Manager",
    description: "Configurable manager profile overseeing assignments, targets, and pipeline stages",
    isSystem: true,
    permissionCodes: [
      "dashboard:read",
      "master_data:read",
      "master_data:write",
      "master_data:assign",
      "content:read",
      "content:write",
      "content:approve",
      "targets:read",
      "targets:write",
      "pipeline:d1",
      "pipeline:c1",
      "pipeline:c2",
      "pipeline:c3",
      "pipeline:c4",
      "users:read",
      "roles:read",
    ],
  },
  {
    code: "CALLER_EXECUTIVE",
    name: "Caller Executive",
    description: "Configurable caller profile for assigned D1/C1/C2 calling workflows",
    isSystem: true,
    permissionCodes: [
      "dashboard:read",
      "master_data:read",
      "content:read",
      "targets:read",
      "pipeline:d1",
      "pipeline:c1",
      "pipeline:c2",
      "users:read",
    ],
  },
] as const;

async function main() {
  console.log("Seeding configurable RBAC roles, permissions, and initial users...");

  for (const perm of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { code: perm.code },
      update: {
        resource: perm.resource,
        action: perm.action,
        description: perm.description,
      },
      create: {
        code: perm.code,
        resource: perm.resource,
        action: perm.action,
        description: perm.description,
      },
    });
  }

  const allPerms = await prisma.permission.findMany();
  const permByCode = new Map(allPerms.map((p) => [p.code, p.id]));

  for (const roleDef of ROLES) {
    const role = await prisma.role.upsert({
      where: { code: roleDef.code },
      update: {
        name: roleDef.name,
        description: roleDef.description,
        isSystem: roleDef.isSystem,
        isActive: true,
      },
      create: {
        code: roleDef.code,
        name: roleDef.name,
        description: roleDef.description,
        isSystem: roleDef.isSystem,
        isActive: true,
      },
    });

    const existingRolePermCount =
      roleDef.code === "HR_EXECUTIVE"
        ? await prisma.rolePermission.count({ where: { roleId: role.id } })
        : 0;

    if (roleDef.code !== "HR_EXECUTIVE" || existingRolePermCount === 0) {
      for (const permCode of roleDef.permissionCodes) {
        const permissionId = permByCode.get(permCode);
        if (!permissionId) continue;

        await prisma.rolePermission.upsert({
          where: {
            roleId_permissionId: {
              roleId: role.id,
              permissionId,
            },
          },
          update: {},
          create: {
            roleId: role.id,
            permissionId,
          },
        });
      }
    }
  }

  const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS ?? 12);
  const seedEmail = (process.env.SEED_ADMIN_EMAIL ?? "admin@fundsroom.in").trim().toLowerCase();
  const seedPassword = process.env.SEED_ADMIN_PASSWORD ?? "ChangeMe!2026";
  const isDefaultPassword = seedPassword === "ChangeMe!2026";

  if (process.env.NODE_ENV === "production" && isDefaultPassword) {
    throw new Error("SEED_ADMIN_PASSWORD must be changed from the default before seeding production");
  }

  const adminPasswordHash = await bcrypt.hash(seedPassword, saltRounds);

  const adminUser = await prisma.user.upsert({
    where: { email: seedEmail },
    update: {
      fullName: "FundsRoom Operations Admin",
      designation: "Operations Lead",
      isActive: true,
    },
    create: {
      email: seedEmail,
      passwordHash: adminPasswordHash,
      fullName: "FundsRoom Operations Admin",
      designation: "Operations Lead",
      isActive: true,
      mustChangePassword: isDefaultPassword,
    },
  });

  const adminRole = await prisma.role.findUniqueOrThrow({ where: { code: "OPERATIONS_ADMIN" } });
  const hrmsAdminRole = await prisma.role.findUniqueOrThrow({ where: { code: "ADMIN" } });
  const hrManagerRole = await prisma.role.findUniqueOrThrow({ where: { code: "HR_MANAGER" } });
  const hrExecutiveRole = await prisma.role.findUniqueOrThrow({ where: { code: "HR_EXECUTIVE" } });
  const managerRole = await prisma.role.findUniqueOrThrow({ where: { code: "SALES_MANAGER" } });
  const callerRole = await prisma.role.findUniqueOrThrow({ where: { code: "CALLER_EXECUTIVE" } });

  const initialAdminRoles = [
    { roleId: adminRole.id, isDefault: true },
    { roleId: hrmsAdminRole.id, isDefault: false },
    { roleId: hrManagerRole.id, isDefault: false },
    { roleId: hrExecutiveRole.id, isDefault: false },
    { roleId: managerRole.id, isDefault: false },
    { roleId: callerRole.id, isDefault: false },
  ];

  for (const r of initialAdminRoles) {
    await prisma.userRole.upsert({
      where: {
        userId_roleId: {
          userId: adminUser.id,
          roleId: r.roleId,
        },
      },
      update: { isDefault: r.isDefault },
      create: {
        userId: adminUser.id,
        roleId: r.roleId,
        isDefault: r.isDefault,
      },
    });
  }

  // Default AIM HRMS Company Settings & PPT Evaluation Criteria
  await prisma.hrCompanySetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      companyName: "FundsRoom / AIM Operations",
      companyAddress: "Mumbai, Maharashtra, India",
      contactEmail: "hr@fundsroom.in",
      contactPhone: "+91-22-4000-0000",
      website: "https://fundsroom.in",
      idCardConfigJson: {
        idPrefix: "AIM-EMP",
        primaryColor: "#0B1F3A",
        accentColor: "#0D9488",
        autoGenerateOnActivation: true,
        requireOfferApproval: true,
        defaultNoticePeriodDays: 30,
        defaultProbationMonths: 3,
        emergencyContactPhone: "+91-22-4000-0000",
        footerNote: "Authorized FundsRoom / AIM Employee ID — Valid while active.",
      },
      onboardingChecklistJson: [
        { code: "DOC_PAN", title: "Verify PAN Card", category: "DOCUMENTS", isRequired: true, dueOffsetDays: 1 },
        { code: "DOC_AADHAAR", title: "Verify Aadhaar / Govt ID", category: "DOCUMENTS", isRequired: true, dueOffsetDays: 1 },
        { code: "DOC_BANK", title: "Verify Bank & Cancelled Cheque", category: "PAYROLL", isRequired: true, dueOffsetDays: 2 },
        { code: "IT_EMAIL", title: "Provision Corporate Email & Workspace", category: "IT", isRequired: true, dueOffsetDays: 1 },
        { code: "HR_INDUCTION", title: "Complete HR Induction & Policy Sign-off", category: "TRAINING", isRequired: true, dueOffsetDays: 3 },
      ],
    },
  });

  const existingCriteriaCount = await prisma.pptCriterion.count();
  if (existingCriteriaCount === 0) {
    const defaultCriteria = [
      {
        code: "COMMUNICATION",
        label: "Communication & Clarity",
        description: "Structured articulation, active listening, and executive presence during presentation.",
        weightPercent: 25,
        maxScore: 10,
        isActive: true,
        sortOrder: 1,
      },
      {
        code: "DOMAIN_KNOWLEDGE",
        label: "Domain & Role Knowledge",
        description: "Practical grasp of investment services, financial workflows, or role fundamentals.",
        weightPercent: 25,
        maxScore: 10,
        isActive: true,
        sortOrder: 2,
      },
      {
        code: "PROBLEM_SOLVING",
        label: "Analytical & Problem Solving",
        description: "Data-driven reasoning, objection handling, and scenario breakdown.",
        weightPercent: 20,
        maxScore: 10,
        isActive: true,
        sortOrder: 3,
      },
      {
        code: "OWNERSHIP",
        label: "Ownership & Initiative",
        description: "Accountability mindset, preparation depth, and proactive follow-through.",
        weightPercent: 15,
        maxScore: 10,
        isActive: true,
        sortOrder: 4,
      },
      {
        code: "CULTURE_FIT",
        label: "Professionalism & Culture Fit",
        description: "Alignment with FundsRoom ethics, teamwork, and client-first conduct.",
        weightPercent: 15,
        maxScore: 10,
        isActive: true,
        sortOrder: 5,
      },
    ];

    for (const c of defaultCriteria) {
      await prisma.pptCriterion.upsert({
        where: { code: c.code },
        update: {},
        create: c,
      });
    }
  }

  console.log("Seed completed successfully.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
