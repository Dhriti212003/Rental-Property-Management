const os = require("os");
const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

const app = require("../src/app");
const { createFixtures } = require("./helpers/fixtures");
const { generateToken } = require("../src/utils/token");

let mongod;
let fx;
let agents;

const login = async (email) => {
  const agent = request.agent(app);
  const response = await agent
    .post("/api/auth/login")
    .send({ email, password: fx.password });

  if (response.status !== 200) {
    throw new Error(`Login failed for ${email}: ${response.status}`);
  }

  return agent;
};

beforeAll(async () => {
  mongod = await MongoMemoryServer.create({
    instance: { launchTimeout: 120000 },
  });
  // Jest's ESM interop breaks the MongoDB driver's dynamic `import('os')` on
  // Node 26, producing empty client metadata that the server rejects. Passing
  // the real `os` module explicitly is a test-only workaround; production uses
  // the driver default and is unaffected.
  await mongoose.connect(mongod.getUri(), { runtimeAdapters: { os } });
  fx = await createFixtures();

  agents = {
    ownerA: await login("owner.a@example.com"),
    adminA: await login("admin.a@example.com"),
    alex: await login("alex@example.com"),
    sam: await login("sam@example.com"),
    priya: await login("priya@example.com"),
    ownerB: await login("owner.b@example.com"),
    tenantA: await login("tenant.a@example.com"),
    tenantB: await login("tenant.b@example.com"),
  };
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) {
    await mongod.stop();
  }
});

const id = (value) => value.toString();

describe("authentication", () => {
  test("rejects requests without an auth cookie", async () => {
    const response = await request(app).get(
      `/api/permissions/me?workspaceId=${id(fx.workspaces.A._id)}`,
    );
    expect(response.status).toBe(401);
  });

  test("rejects an invalid JWT", async () => {
    const response = await request(app)
      .get(`/api/permissions/me?workspaceId=${id(fx.workspaces.A._id)}`)
      .set("Cookie", ["rental_token=not-a-real-token"]);
    expect(response.status).toBe(401);
  });

  test("rejects a suspended user", async () => {
    const token = generateToken(fx.users.suspended._id);
    const response = await request(app)
      .get(`/api/permissions/me?workspaceId=${id(fx.workspaces.A._id)}`)
      .set("Cookie", [`rental_token=${token}`]);
    expect(response.status).toBe(403);
  });
});

describe("workspace authorization", () => {
  test("owner gets full permissions for their workspace", async () => {
    const response = await agents.ownerA.get(
      `/api/permissions/me?workspaceId=${id(fx.workspaces.A._id)}`,
    );

    expect(response.status).toBe(200);
    expect(response.body.membership.roleLabel).toBe("OWNER");
    expect(response.body.membership.isAssignmentScoped).toBe(false);
    expect(response.body.permissions).toContain("workspace:delete");
    expect(response.body.assignedPropertyIds).toBeNull();
  });

  test("non-member cannot resolve another workspace", async () => {
    const response = await agents.ownerA.get(
      `/api/permissions/me?workspaceId=${id(fx.workspaces.B._id)}`,
    );
    expect(response.status).toBe(404);
  });

  test("invalid workspace id is a validation error", async () => {
    const response = await agents.ownerA.get(
      "/api/permissions/me?workspaceId=not-an-object-id",
    );
    expect(response.status).toBe(400);
  });

  test("manager permissions are assignment-scoped", async () => {
    const response = await agents.alex.get(
      `/api/permissions/me?workspaceId=${id(fx.workspaces.A._id)}`,
    );

    expect(response.status).toBe(200);
    expect(response.body.membership.roleLabel).toBe("PROPERTY_MANAGER");
    expect(response.body.membership.isAssignmentScoped).toBe(true);
    expect(response.body.assignedPropertyIds.sort()).toEqual(
      [id(fx.properties.maple._id), id(fx.properties.oak._id)].sort(),
    );
  });

  test("suspended membership is denied (403)", async () => {
    await agents.ownerA
      .patch(`/api/workspaces/${id(fx.workspaces.A._id)}/members/${id(fx.memberships.sam._id)}`)
      .send({ status: "SUSPENDED" })
      .expect(200);

    const denied = await agents.sam.get(
      `/api/workspaces/${id(fx.workspaces.A._id)}/properties/${id(fx.properties.maple._id)}`,
    );
    expect(denied.status).toBe(403);

    await agents.ownerA
      .patch(`/api/workspaces/${id(fx.workspaces.A._id)}/members/${id(fx.memberships.sam._id)}`)
      .send({ status: "ACTIVE" })
      .expect(200);
  });
});

describe("permission gates on routes", () => {
  test("manager cannot manage members/invitations", async () => {
    const response = await agents.alex
      .post(`/api/workspaces/${id(fx.workspaces.A._id)}/invitations`)
      .send({ email: "new@example.com", role: "STAFF" });
    expect(response.status).toBe(403);
  });

  test("staff cannot manage property assignments", async () => {
    const response = await agents.sam
      .post(`/api/workspaces/${id(fx.workspaces.A._id)}/properties/${id(fx.properties.maple._id)}/assignments`)
      .send({ userId: id(fx.users.sam._id) });
    expect(response.status).toBe(403);
  });

  test("viewer cannot change member status", async () => {
    const response = await agents.priya
      .patch(`/api/workspaces/${id(fx.workspaces.A._id)}/members/${id(fx.memberships.sam._id)}`)
      .send({ status: "SUSPENDED" });
    expect(response.status).toBe(403);
  });

  test("staff cannot delete/assign (no property:manage_assignments)", async () => {
    const response = await agents.sam.delete(
      `/api/workspaces/${id(fx.workspaces.A._id)}/properties/${id(fx.properties.maple._id)}/assignments/${id(fx.users.alex._id)}`,
    );
    expect(response.status).toBe(403);
  });
});

describe("property resource authorization", () => {
  test("owner sees every property", async () => {
    const response = await agents.ownerA.get(
      `/api/workspaces/${id(fx.workspaces.A._id)}/properties`,
    );
    expect(response.status).toBe(200);
    expect(response.body.properties).toHaveLength(3);
  });

  test("manager sees only assigned properties", async () => {
    const list = await agents.alex.get(
      `/api/workspaces/${id(fx.workspaces.A._id)}/properties`,
    );
    expect(list.status).toBe(200);
    expect(list.body.properties.map((p) => p.name).sort()).toEqual([
      "A - Maple Building",
      "A - Oak Building",
    ]);

    await agents.alex
      .get(`/api/workspaces/${id(fx.workspaces.A._id)}/properties/${id(fx.properties.maple._id)}`)
      .expect(200);
    await agents.alex
      .get(`/api/workspaces/${id(fx.workspaces.A._id)}/properties/${id(fx.properties.oak._id)}`)
      .expect(200);

    const pine = await agents.alex.get(
      `/api/workspaces/${id(fx.workspaces.A._id)}/properties/${id(fx.properties.pine._id)}`,
    );
    expect(pine.status).toBe(404);
  });

  test("staff sees only assigned property", async () => {
    await agents.sam
      .get(`/api/workspaces/${id(fx.workspaces.A._id)}/properties/${id(fx.properties.maple._id)}`)
      .expect(200);

    const response = await agents.sam.get(
      `/api/workspaces/${id(fx.workspaces.A._id)}/properties/${id(fx.properties.oak._id)}`,
    );
    expect(response.status).toBe(404);
  });

  test("property owner viewer is read-only and scoped", async () => {
    await agents.priya
      .get(`/api/workspaces/${id(fx.workspaces.A._id)}/properties/${id(fx.properties.maple._id)}`)
      .expect(200);

    const unassigned = await agents.priya.get(
      `/api/workspaces/${id(fx.workspaces.A._id)}/properties/${id(fx.properties.oak._id)}`,
    );
    expect(unassigned.status).toBe(404);
  });

  test("cross-workspace property access is denied", async () => {
    const crossWorkspace = await agents.alex.get(
      `/api/workspaces/${id(fx.workspaces.B._id)}/properties/${id(fx.properties.cedar._id)}`,
    );
    expect(crossWorkspace.status).toBe(404);
  });

  test("manipulating property id in the same workspace is denied when unassigned", async () => {
    const response = await agents.alex.get(
      `/api/workspaces/${id(fx.workspaces.A._id)}/properties/${id(fx.properties.cedar._id)}`,
    );
    expect(response.status).toBe(404);
  });
});

describe("property assignment lifecycle", () => {
  test("owner assigns a manager to an unassigned property", async () => {
    const response = await agents.ownerA
      .post(`/api/workspaces/${id(fx.workspaces.A._id)}/properties/${id(fx.properties.pine._id)}/assignments`)
      .send({ userId: id(fx.users.alex._id) });

    expect(response.status).toBe(201);
    expect(response.body.assignment.assignedRole).toBe("MANAGER");

    await agents.alex
      .get(`/api/workspaces/${id(fx.workspaces.A._id)}/properties/${id(fx.properties.pine._id)}`)
      .expect(200);
  });

  test("duplicate active assignment is rejected", async () => {
    const response = await agents.ownerA
      .post(`/api/workspaces/${id(fx.workspaces.A._id)}/properties/${id(fx.properties.pine._id)}/assignments`)
      .send({ userId: id(fx.users.alex._id) });
    expect(response.status).toBe(409);
  });

  test("revoked assignment stops granting access", async () => {
    await agents.ownerA
      .delete(`/api/workspaces/${id(fx.workspaces.A._id)}/properties/${id(fx.properties.pine._id)}/assignments/${id(fx.users.alex._id)}`)
      .expect(200);

    const response = await agents.alex.get(
      `/api/workspaces/${id(fx.workspaces.A._id)}/properties/${id(fx.properties.pine._id)}`,
    );
    expect(response.status).toBe(404);
  });

  test("cannot assign a non-member", async () => {
    const response = await agents.ownerA
      .post(`/api/workspaces/${id(fx.workspaces.A._id)}/properties/${id(fx.properties.pine._id)}/assignments`)
      .send({ userId: id(fx.users.tenantA._id) });
    expect(response.status).toBe(400);
  });

  test("cannot assign a workspace-wide role (ADMIN)", async () => {
    const response = await agents.ownerA
      .post(`/api/workspaces/${id(fx.workspaces.A._id)}/properties/${id(fx.properties.pine._id)}/assignments`)
      .send({ userId: id(fx.users.adminA._id) });
    expect(response.status).toBe(400);
  });

  test("cannot assign a property from another workspace", async () => {
    const response = await agents.ownerA
      .post(`/api/workspaces/${id(fx.workspaces.A._id)}/properties/${id(fx.properties.cedar._id)}/assignments`)
      .send({ userId: id(fx.users.alex._id) });
    expect(response.status).toBe(404);
  });

  test("lists assignments for a member", async () => {
    const response = await agents.ownerA.get(
      `/api/workspaces/${id(fx.workspaces.A._id)}/members/${id(fx.users.alex._id)}/assignments`,
    );
    expect(response.status).toBe(200);
    expect(response.body.assignments).toHaveLength(2);
  });
});

describe("role change and privilege escalation", () => {
  test("owner can change a member role", async () => {
    const response = await agents.ownerA
      .patch(`/api/workspaces/${id(fx.workspaces.A._id)}/members/${id(fx.memberships.alex._id)}/role`)
      .send({ role: "STAFF" });

    expect(response.status).toBe(200);
    expect(response.body.member.roleLabel).toBe("STAFF");

    await agents.ownerA
      .patch(`/api/workspaces/${id(fx.workspaces.A._id)}/members/${id(fx.memberships.alex._id)}/role`)
      .send({ role: "MANAGER" })
      .expect(200);
  });

  test("cannot change your own role", async () => {
    const response = await agents.adminA
      .patch(`/api/workspaces/${id(fx.workspaces.A._id)}/members/${id(fx.memberships.adminA._id)}/role`)
      .send({ role: "MANAGER" });
    expect(response.status).toBe(400);
  });

  test("owner role cannot be changed", async () => {
    const response = await agents.adminA
      .patch(`/api/workspaces/${id(fx.workspaces.A._id)}/members/${id(fx.memberships.ownerA._id)}/role`)
      .send({ role: "ADMIN" });
    expect(response.status).toBe(403);
  });

  test("role cannot be set to OWNER", async () => {
    const response = await agents.ownerA
      .patch(`/api/workspaces/${id(fx.workspaces.A._id)}/members/${id(fx.memberships.priya._id)}/role`)
      .send({ role: "OWNER" });
    expect(response.status).toBe(400);
  });
});

describe("role permission matrix", () => {
  const fetchPermissions = (agent) =>
    agent
      .get(`/api/permissions/me?workspaceId=${id(fx.workspaces.A._id)}`)
      .expect(200);

  test("admin can create properties but cannot delete/transfer the workspace", async () => {
    const { body } = await fetchPermissions(agents.adminA);

    expect(body.membership.roleLabel).toBe("ADMIN");
    expect(body.permissions).toContain("property:create");
    expect(body.permissions).toContain("workspace:manage_roles");
    expect(body.permissions).not.toContain("workspace:delete");
    expect(body.permissions).not.toContain("workspace:transfer_ownership");
  });

  test("property manager can update but not create/delete properties or manage assignments", async () => {
    const { body } = await fetchPermissions(agents.alex);

    expect(body.permissions).not.toContain("property:create");
    expect(body.permissions).not.toContain("property:delete");
    expect(body.permissions).toContain("property:update");
    expect(body.permissions).not.toContain("property:manage_assignments");
  });

  test("staff has operational read/update but no property mutation or administration", async () => {
    const { body } = await fetchPermissions(agents.sam);

    expect(body.permissions).not.toContain("property:update");
    expect(body.permissions).not.toContain("property:delete");
    expect(body.permissions).not.toContain("workspace:manage_members");
    expect(body.permissions).toContain("maintenance:update");
  });

  test("property owner viewer is read-only and cannot administer", async () => {
    const { body } = await fetchPermissions(agents.priya);

    expect(body.permissions).toContain("property:read");
    expect(body.permissions).toContain("payment:read");
    expect(body.permissions).not.toContain("property:update");
    expect(body.permissions).not.toContain("tenant:create");
    expect(body.permissions).not.toContain("workspace:manage_members");
    expect(body.permissions).not.toContain("workspace:manage_roles");
  });
});

describe("tenant resource authorization", () => {
  test("tenant sees only their own records", async () => {
    const response = await agents.tenantA.get("/api/tenant/me");
    expect(response.status).toBe(200);
    expect(response.body.tenants).toHaveLength(1);
    expect(response.body.tenants[0].propertyName).toBe("A - Maple Building");
  });

  test("tenant can read their own record", async () => {
    await agents.tenantA
      .get(`/api/tenant/${id(fx.tenants.a._id)}`)
      .expect(200);
  });

  test("tenant cannot read another tenant's record (IDOR)", async () => {
    const response = await agents.tenantA.get(
      `/api/tenant/${id(fx.tenants.b._id)}`,
    );
    expect(response.status).toBe(404);
  });

  test("tenant B cannot read tenant A record", async () => {
    const response = await agents.tenantB.get(
      `/api/tenant/${id(fx.tenants.a._id)}`,
    );
    expect(response.status).toBe(404);
  });

  test("tenant cannot access workspace management endpoints", async () => {
    await agents.tenantA
      .get(`/api/workspaces/${id(fx.workspaces.A._id)}/properties`)
      .expect(404);
    await agents.tenantA
      .get(`/api/workspaces/${id(fx.workspaces.A._id)}/members`)
      .expect(404);
  });
});
