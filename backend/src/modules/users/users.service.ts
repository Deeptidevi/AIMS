import { prisma } from "../../config/prisma.js";

export async function listActiveUsers() {
  return prisma.user.findMany({
    where: { isActive: true },
    select: {
      id: true,
      email: true,
      fullName: true,
      designation: true,
      phone: true,
      isActive: true,
      lastLoginAt: true,
      userRoles: {
        where: { role: { isActive: true } },
        select: {
          isDefault: true,
          role: {
            select: {
              id: true,
              code: true,
              name: true,
            },
          },
        },
      },
    },
    orderBy: { fullName: "asc" },
  });
}

export async function listConfigurableRoles() {
  return prisma.role.findMany({
    where: { isActive: true },
    select: {
      id: true,
      code: true,
      name: true,
      description: true,
      isSystem: true,
      rolePermissions: {
        select: {
          permission: {
            select: {
              id: true,
              code: true,
              resource: true,
              action: true,
              description: true,
            },
          },
        },
      },
    },
    orderBy: { code: "asc" },
  });
}
