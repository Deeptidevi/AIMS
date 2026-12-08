export interface AuthProfileRole {
  id: string;
  code: string;
  name: string;
  description: string | null;
  isDefault: boolean;
}

export interface AuthPermission {
  code: string;
  resource: string;
  action: string;
}

export interface AuthenticatedContext {
  sessionId: string;
  expiresAt: Date;
  user: {
    id: string;
    email: string;
    fullName: string;
    designation: string;
    phone: string | null;
    isActive: boolean;
    mustChangePassword: boolean;
  };
  activeRole: {
    id: string;
    code: string;
    name: string;
    description: string | null;
  };
  availableRoles: AuthProfileRole[];
  permissions: AuthPermission[];
}
