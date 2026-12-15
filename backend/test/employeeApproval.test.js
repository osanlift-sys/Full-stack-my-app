import assert from "node:assert/strict";
import { test } from "node:test";

process.env.NODE_ENV = "test";
process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test";
process.env.JWT_ACCESS_SECRET = "test-only-jwt-secret-with-at-least-32-characters";
process.env.FRONTEND_BASE_URL = "https://frontend.example";
process.env.COOKIE_SECURE = "true";

const [{ reviewEmployeeRequest, updateAccountStatus }, { login }, { default: prisma }, { default: bcrypt }] =
  await Promise.all([
    import("../src/services/adminService.js"),
    import("../src/services/authService.js"),
    import("../src/config/database.js"),
    import("bcrypt"),
  ]);

function approvedEmployeeUser(overrides = {}) {
  return {
    id: "employee-user",
    email: "employee@example.com",
    name: "Example Employee",
    role: "EMPLOYEE",
    status: "PENDING",
    photoUrl: null,
    emailVerifiedAt: null,
    passwordHash: "hashed-password",
    employee: { id: "employee-profile", approvalStatus: "APPROVED" },
    permissions: [],
    ...overrides,
  };
}

function stub(t, target, key, replacement) {
  const original = target[key];
  target[key] = replacement;
  t.after(() => {
    target[key] = original;
  });
}

test("admin approval activates an employee and marks email verified", async (t) => {
  const employee = {
    id: "employee-profile",
    userId: "employee-user",
    approvalStatus: "PENDING",
    user: approvedEmployeeUser({ employee: { id: "employee-profile", approvalStatus: "PENDING" } }),
  };
  let userUpdate;
  const tx = {
    employeeProfile: {
      findUnique: async () => employee,
      update: async ({ data }) => {
        Object.assign(employee, data);
        return employee;
      },
    },
    user: {
      update: async ({ data }) => {
        userUpdate = data;
        return {
          ...employee.user,
          ...data,
          createdAt: new Date(),
          employee: { id: employee.id, approvalStatus: employee.approvalStatus },
          seller: null,
          clientMemberships: [],
        };
      },
    },
    auditLog: { create: async () => ({}) },
  };

  stub(t, prisma, "$transaction", (callback) => callback(tx));

  const result = await reviewEmployeeRequest(
    { id: "admin-id", email: "admin@example.com" },
    employee.id,
    "APPROVED"
  );

  assert.equal(userUpdate.status, "ACTIVE");
  assert.ok(userUpdate.emailVerifiedAt instanceof Date);
  assert.equal(result.status, "ACTIVE");
  assert.equal(result.emailVerifiedAt.getTime(), userUpdate.emailVerifiedAt.getTime());
});

test("admin approval activates an unverified client and verifies their email", async (t) => {
  const client = {
    id: "client-user",
    email: "client@example.com",
    name: "Example Client",
    role: "CLIENT",
    status: "PENDING",
    emailVerifiedAt: null,
    employee: null,
    seller: null,
    clientMemberships: [],
    permissions: [],
  };
  let userUpdate;
  const tx = {
    user: {
      findUnique: async () => client,
      update: async ({ data }) => {
        userUpdate = data;
        Object.assign(client, data);
        return client;
      },
    },
    company: {
      findUnique: async () => ({ id: "company-id", status: "ACTIVE" }),
    },
    clientMembership: {
      upsert: async () => ({}),
    },
    auditLog: { create: async () => ({}) },
  };

  stub(t, prisma, "$transaction", (callback) => callback(tx));

  const result = await updateAccountStatus(
    { id: "admin-id", email: "admin@example.com" },
    client.id,
    "ACTIVE",
    "company-id"
  );

  assert.equal(userUpdate.status, "ACTIVE");
  assert.ok(userUpdate.emailVerifiedAt instanceof Date);
  assert.equal(result.status, "ACTIVE");
  assert.equal(result.emailVerifiedAt.getTime(), userUpdate.emailVerifiedAt.getTime());
});

test("login activates employees approved before email delivery was available", async (t) => {
  let user = approvedEmployeeUser();
  const auditActions = [];
  const tx = {
    user: {
      update: async ({ data }) => {
        user = { ...user, ...data };
        return {
          ...user,
          employee: { id: "employee-profile", approvalStatus: "APPROVED" },
          permissions: [],
        };
      },
    },
    refreshToken: { create: async () => ({ id: "session-id" }) },
    auditLog: {
      create: async ({ data }) => {
        auditActions.push(data.action);
        return {};
      },
    },
  };

  stub(t, prisma.user, "findUnique", async () => ({
    ...user,
    employee: { id: "employee-profile", approvalStatus: "APPROVED" },
    permissions: [],
  }));
  stub(t, prisma, "$transaction", (callback) => callback(tx));
  stub(t, bcrypt, "compare", async () => true);

  const result = await login(
    { email: user.email, password: "password" },
    { cookie() {} }
  );

  assert.equal(user.status, "ACTIVE");
  assert.ok(user.emailVerifiedAt instanceof Date);
  assert.equal(result.user.status, "ACTIVE");
  assert.ok(auditActions.includes("APPROVED_EMPLOYEE_ACTIVATED_ON_LOGIN"));
});
