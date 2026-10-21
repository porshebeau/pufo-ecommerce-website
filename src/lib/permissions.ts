import type { Role } from '../db/schema.ts';

export const ADMIN_MODULES = ['dashboard', 'products', 'inventory', 'orders', 'customers', 'affiliates', 'team'] as const;
export type AdminModule = (typeof ADMIN_MODULES)[number];

const access: Record<Role, readonly AdminModule[]> = {
  customer: [],
  root: ADMIN_MODULES,
  sales: ['dashboard', 'orders', 'customers', 'affiliates'],
  inventory: ['dashboard', 'products', 'inventory'],
  finance: ['dashboard', 'orders', 'affiliates'],
  ops: ['dashboard', 'orders', 'inventory'],
  marketing: ['dashboard', 'products', 'customers', 'affiliates']
};

export const ROLE_LABELS: Record<Role, string> = {
  customer: 'Customer',
  root: 'Root Admin',
  sales: 'Sales Manager',
  inventory: 'Inventory Manager',
  finance: 'Finance Lead',
  ops: 'Ops Lead',
  marketing: 'Affiliate & Marketing Lead'
};

export function isStaff(role: Role | undefined | null): boolean {
  return Boolean(role && role !== 'customer');
}

export function can(role: Role | undefined | null, module: AdminModule): boolean {
  return Boolean(role && access[role].includes(module));
}

export function modulesFor(role: Role): readonly AdminModule[] {
  return access[role];
}
