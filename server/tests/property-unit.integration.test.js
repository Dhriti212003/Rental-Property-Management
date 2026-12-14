const os = require("os");
const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

const app = require("../src/app");
const { createFixtures } = require("./helpers/fixtures");

let mongod;
let fx;
let agents;

const id = (value) => value.toString();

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
  // Same Node 26 / Jest interop workaround as the Module 3 suite.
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
  };
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) {
    await mongod.stop();
  }
});

const wsA = () => id(fx.workspaces.A._id);
const wsB = () => id(fx.workspaces.B._id);

const propertiesUrl = (workspaceId, suffix = "") =>
  `/api/workspaces/${workspaceId}/properties${suffix}`;

const unitsUrl = (workspaceId, propertyId, suffix = "") =>
  `/api/workspaces/${workspaceId}/properties/${propertyId}/units${suffix}`;

let sequence = 0;

const propertyPayload = (overrides = {}) => {
  sequence += 1;

  return {
    name: `M4 Property ${sequence}`,
    propertyType: "APARTMENT",
    address: {
      street: `${sequence} Test Street`,
      city: "Testville",
      state: "Test State",
      country: "India",
      postalCode: "560001",
    },
    ...overrides,
  };
};

const createPropertyAs = (agent, overrides = {}, workspaceId = wsA()) =>
  agent.post(propertiesUrl(workspaceId)).send(propertyPayload(overrides));

let ownerProperty;
let adminProperty;
let draftProperty;
let archivableProperty;
let mapleUnit;
let pineUnit;

describe("property creation and validation", () => {
  test("manager cannot create a property", async () => {
    const response = await createPropertyAs(agents.alex);

    expect(response.status).toBe(403);
  });

  test("staff cannot create a property", async () => {
    const response = await createPropertyAs(agents.sam);

    expect(response.status).toBe(403);
  });

  test("owner creates a property and tenancy fields are derived", async () => {
    const response = await createPropertyAs(agents.ownerA, {
      name: "M4 Owner Property",
      workspaceId: wsB(),
      createdBy: id(fx.users.ownerB._id),
    });

    expect(response.status).toBe(201);
    expect(response.body.property.workspaceId).toBe(wsA());
    expect(response.body.property.createdBy).toBe(id(fx.users.ownerA._id));
    expect(response.body.property.status).toBe("ACTIVE");
    expect(response.body.property.listingStatus).toBe("UNLISTED");
    expect(response.body.property.address.city).toBe("Testville");

    ownerProperty = response.body.property;
  });

  test("admin can create a property", async () => {
    const response = await createPropertyAs(agents.adminA, {
      name: "M4 House Search",
      propertyType: "HOUSE",
    });

    expect(response.status).toBe(201);
    expect(response.body.property.propertyType).toBe("HOUSE");

    adminProperty = response.body.property;
  });

  test("property can be created as a draft listing", async () => {
    const response = await createPropertyAs(agents.ownerA, {
      name: "M4 Draft Listing",
      listingStatus: "DRAFT",
    });

    expect(response.status).toBe(201);
    expect(response.body.property.listingStatus).toBe("DRAFT");

    draftProperty = response.body.property;
  });

  test("creation rejects an incomplete address", async () => {
    const response = await createPropertyAs(agents.ownerA, {
      address: { street: "No City", state: "TS", country: "India" },
    });

    expect(response.status).toBe(400);
  });

  test("creation rejects an invalid property type", async () => {
    const response = await createPropertyAs(agents.ownerA, {
      propertyType: "CASTLE",
    });

    expect(response.status).toBe(400);
  });

  test("creation cannot publish a property directly", async () => {
    const response = await createPropertyAs(agents.ownerA, {
      listingStatus: "PUBLISHED",
    });

    expect(response.status).toBe(400);
  });

  test("creation rejects an unknown owner user", async () => {
    const response = await createPropertyAs(agents.ownerA, {
      ownerUserId: new mongoose.Types.ObjectId().toString(),
    });

    expect(response.status).toBe(400);
  });

  test("creation rejects a suspended owner user", async () => {
    const response = await createPropertyAs(agents.ownerA, {
      ownerUserId: id(fx.users.suspended._id),
    });

    expect(response.status).toBe(400);
  });

  test("a property is not visible from another workspace", async () => {
    const response = await agents.ownerB.get(
      propertiesUrl(wsB(), "?search=M4%20Owner%20Property"),
    );

    expect(response.status).toBe(200);
    expect(response.body.properties).toHaveLength(0);
  });

  test("a non-member cannot create a property in another workspace", async () => {
    const response = await createPropertyAs(agents.ownerA, {}, wsB());

    expect(response.status).toBe(404);
  });
});

describe("property listing, search, filters, pagination", () => {
  test("list is paginated and includes metadata", async () => {
    const response = await agents.ownerA.get(
      propertiesUrl(wsA(), "?search=M4&page=1&limit=2&sort=name&order=asc"),
    );

    expect(response.status).toBe(200);
    expect(response.body.properties).toHaveLength(2);
    expect(response.body.pagination.page).toBe(1);
    expect(response.body.pagination.limit).toBe(2);
    expect(response.body.pagination.total).toBeGreaterThanOrEqual(3);
    expect(response.body.pagination.totalPages).toBeGreaterThanOrEqual(2);
  });

  test("filters by property type", async () => {
    const response = await agents.ownerA.get(
      propertiesUrl(wsA(), "?propertyType=HOUSE&search=M4%20House%20Search"),
    );

    expect(response.status).toBe(200);
    expect(response.body.properties).toHaveLength(1);
    expect(response.body.properties[0].id).toBe(adminProperty.id);
  });

  test("filters by listing status", async () => {
    const response = await agents.ownerA.get(
      propertiesUrl(wsA(), "?listingStatus=DRAFT&search=M4%20Draft%20Listing"),
    );

    expect(response.status).toBe(200);
    expect(response.body.properties).toHaveLength(1);
    expect(response.body.properties[0].id).toBe(draftProperty.id);
  });

  test("manager listing is assignment scoped", async () => {
    const response = await agents.alex.get(propertiesUrl(wsA()));

    expect(response.status).toBe(200);
    expect(response.body.properties.map((property) => property.id).sort()).toEqual(
      [id(fx.properties.maple._id), id(fx.properties.oak._id)].sort(),
    );
  });

  test("staff listing is assignment scoped", async () => {
    const response = await agents.sam.get(propertiesUrl(wsA()));

    expect(response.status).toBe(200);
    expect(response.body.properties.map((property) => property.id)).toEqual([
      id(fx.properties.maple._id),
    ]);
  });

  test("property owner viewer listing is assignment scoped", async () => {
    const response = await agents.priya.get(propertiesUrl(wsA()));

    expect(response.status).toBe(200);
    expect(response.body.properties.map((property) => property.id)).toEqual([
      id(fx.properties.maple._id),
    ]);
  });

  test("detail includes a unit summary", async () => {
    const response = await agents.ownerA.get(
      propertiesUrl(wsA(), `/${id(fx.properties.maple._id)}`),
    );

    expect(response.status).toBe(200);
    expect(response.body.summary.totalUnits).toBe(2);
    expect(response.body.summary.byStatus.AVAILABLE).toBe(1);
    expect(response.body.summary.byStatus.OCCUPIED).toBe(1);
    expect(response.body.summary.occupancyRate).toBe(50);
  });

  test("tenant cannot list workspace properties", async () => {
    const response = await agents.tenantA.get(propertiesUrl(wsA()));

    expect(response.status).toBe(404);
  });
});

describe("property update", () => {
  test("manager can update an assigned property and tenancy fields are ignored", async () => {
    const response = await agents.alex
      .patch(propertiesUrl(wsA(), `/${id(fx.properties.maple._id)}`))
      .send({
        name: "A - Maple Building (M4)",
        workspaceId: wsB(),
        createdBy: id(fx.users.ownerB._id),
      });

    expect(response.status).toBe(200);
    expect(response.body.property.name).toBe("A - Maple Building (M4)");
    expect(response.body.property.workspaceId).toBe(wsA());
    expect(response.body.property.createdBy).toBe(id(fx.users.ownerA._id));
  });

  test("manager cannot update an unassigned property", async () => {
    const response = await agents.alex
      .patch(propertiesUrl(wsA(), `/${id(fx.properties.pine._id)}`))
      .send({ name: "Should Not Apply" });

    expect(response.status).toBe(404);
  });

  test("staff cannot update a property", async () => {
    const response = await agents.sam
      .patch(propertiesUrl(wsA(), `/${id(fx.properties.maple._id)}`))
      .send({ name: "Staff Edit" });

    expect(response.status).toBe(403);
  });

  test("cross-workspace update is denied", async () => {
    const response = await agents.ownerA
      .patch(propertiesUrl(wsB(), `/${id(fx.properties.cedar._id)}`))
      .send({ name: "Cross Workspace" });

    expect(response.status).toBe(404);
  });

  test("update rejects an unknown owner user", async () => {
    const response = await agents.ownerA
      .patch(propertiesUrl(wsA(), `/${id(fx.properties.maple._id)}`))
      .send({ ownerUserId: new mongoose.Types.ObjectId().toString() });

    expect(response.status).toBe(400);
  });

  test("update rejects an invalid name", async () => {
    const response = await agents.ownerA
      .patch(propertiesUrl(wsA(), `/${id(fx.properties.maple._id)}`))
      .send({ name: "x" });

    expect(response.status).toBe(400);
  });
});

describe("property status and listing lifecycle", () => {
  test("manager can deactivate and reactivate an assigned property", async () => {
    const deactivate = await agents.alex
      .patch(propertiesUrl(wsA(), `/${id(fx.properties.maple._id)}/status`))
      .send({ status: "INACTIVE" });

    expect(deactivate.status).toBe(200);
    expect(deactivate.body.property.status).toBe("INACTIVE");

    const reactivate = await agents.alex
      .patch(propertiesUrl(wsA(), `/${id(fx.properties.maple._id)}/status`))
      .send({ status: "ACTIVE" });

    expect(reactivate.status).toBe(200);
    expect(reactivate.body.property.status).toBe("ACTIVE");
  });

  test("manager cannot archive a property", async () => {
    const response = await agents.alex
      .patch(propertiesUrl(wsA(), `/${id(fx.properties.maple._id)}/status`))
      .send({ status: "ARCHIVED" });

    expect(response.status).toBe(403);
  });

  test("archiving is blocked when units are occupied or reserved", async () => {
    const response = await agents.ownerA
      .patch(propertiesUrl(wsA(), `/${id(fx.properties.maple._id)}/status`))
      .send({ status: "ARCHIVED" });

    expect(response.status).toBe(409);
  });

  test("owner can archive a property with no blocking units", async () => {
    const created = await createPropertyAs(agents.ownerA, {
      name: "M4 Archivable Property",
    });
    archivableProperty = created.body.property;

    const response = await agents.ownerA
      .patch(propertiesUrl(wsA(), `/${archivableProperty.id}/status`))
      .send({ status: "ARCHIVED" });

    expect(response.status).toBe(200);
    expect(response.body.property.status).toBe("ARCHIVED");
  });

  test("archived properties are excluded by default and returned on request", async () => {
    const defaultList = await agents.ownerA.get(
      propertiesUrl(wsA(), "?search=M4%20Archivable%20Property"),
    );
    expect(defaultList.status).toBe(200);
    expect(defaultList.body.properties).toHaveLength(0);

    const archivedList = await agents.ownerA.get(
      propertiesUrl(
        wsA(),
        "?search=M4%20Archivable%20Property&status=ARCHIVED",
      ),
    );
    expect(archivedList.status).toBe(200);
    expect(archivedList.body.properties).toHaveLength(1);
  });

  test("archived status is terminal", async () => {
    const response = await agents.ownerA
      .patch(propertiesUrl(wsA(), `/${archivableProperty.id}/status`))
      .send({ status: "ACTIVE" });

    expect(response.status).toBe(409);
  });

  test("manager cannot change the listing status", async () => {
    const response = await agents.alex
      .patch(
        propertiesUrl(wsA(), `/${id(fx.properties.maple._id)}/listing-status`),
      )
      .send({ listingStatus: "PUBLISHED" });

    expect(response.status).toBe(403);
  });

  test("owner can publish and unlist a property", async () => {
    const publish = await agents.ownerA
      .patch(propertiesUrl(wsA(), `/${ownerProperty.id}/listing-status`))
      .send({ listingStatus: "PUBLISHED" });

    expect(publish.status).toBe(200);
    expect(publish.body.property.listingStatus).toBe("PUBLISHED");

    const unlist = await agents.ownerA
      .patch(propertiesUrl(wsA(), `/${ownerProperty.id}/listing-status`))
      .send({ listingStatus: "UNLISTED" });

    expect(unlist.status).toBe(200);
    expect(unlist.body.property.listingStatus).toBe("UNLISTED");
  });

  test("an archived listing is terminal", async () => {
    const archivedListing = await agents.ownerA
      .patch(propertiesUrl(wsA(), `/${ownerProperty.id}/listing-status`))
      .send({ listingStatus: "ARCHIVED" });

    expect(archivedListing.status).toBe(200);

    const response = await agents.ownerA
      .patch(propertiesUrl(wsA(), `/${ownerProperty.id}/listing-status`))
      .send({ listingStatus: "UNLISTED" });

    expect(response.status).toBe(409);
  });

  test("an archived property cannot be published", async () => {
    const response = await agents.ownerA
      .patch(propertiesUrl(wsA(), `/${archivableProperty.id}/listing-status`))
      .send({ listingStatus: "PUBLISHED" });

    expect(response.status).toBe(409);
  });
});

describe("unit creation and validation", () => {
  test("manager creates a unit in an assigned property with derived tenancy", async () => {
    const response = await agents.alex
      .post(unitsUrl(wsA(), id(fx.properties.maple._id)))
      .send({
        unitNumber: "M4-101",
        unitType: "2BHK",
        monthlyRent: 20000,
        workspaceId: wsB(),
        propertyId: id(fx.properties.oak._id),
      });

    expect(response.status).toBe(201);
    expect(response.body.unit.workspaceId).toBe(wsA());
    expect(response.body.unit.propertyId).toBe(id(fx.properties.maple._id));
    expect(response.body.unit.status).toBe("AVAILABLE");
    expect(response.body.unit.currency).toBe("INR");

    mapleUnit = response.body.unit;
  });

  test("duplicate active unit numbers are rejected", async () => {
    const response = await agents.alex
      .post(unitsUrl(wsA(), id(fx.properties.maple._id)))
      .send({ unitNumber: "M4-101", unitType: "2BHK", monthlyRent: 20000 });

    expect(response.status).toBe(409);
  });

  test("unit creation validation rejects bad input", async () => {
    const missingRent = await agents.alex
      .post(unitsUrl(wsA(), id(fx.properties.maple._id)))
      .send({ unitNumber: "M4-102", unitType: "2BHK" });
    expect(missingRent.status).toBe(400);

    const occupiedAtCreate = await agents.alex
      .post(unitsUrl(wsA(), id(fx.properties.maple._id)))
      .send({
        unitNumber: "M4-103",
        unitType: "2BHK",
        monthlyRent: 20000,
        status: "OCCUPIED",
      });
    expect(occupiedAtCreate.status).toBe(400);

    const badType = await agents.alex
      .post(unitsUrl(wsA(), id(fx.properties.maple._id)))
      .send({ unitNumber: "M4-104", unitType: "MANSION", monthlyRent: 20000 });
    expect(badType.status).toBe(400);
  });

  test("staff and viewer cannot create units", async () => {
    const staff = await agents.sam
      .post(unitsUrl(wsA(), id(fx.properties.maple._id)))
      .send({ unitNumber: "M4-105", unitType: "1BHK", monthlyRent: 10000 });
    expect(staff.status).toBe(403);

    const viewer = await agents.priya
      .post(unitsUrl(wsA(), id(fx.properties.maple._id)))
      .send({ unitNumber: "M4-106", unitType: "1BHK", monthlyRent: 10000 });
    expect(viewer.status).toBe(403);
  });

  test("manager cannot create a unit in an unassigned property", async () => {
    const response = await agents.alex
      .post(unitsUrl(wsA(), id(fx.properties.pine._id)))
      .send({ unitNumber: "M4-107", unitType: "1BHK", monthlyRent: 10000 });

    expect(response.status).toBe(404);
  });

  test("owner creates a unit in another property", async () => {
    const response = await agents.ownerA
      .post(unitsUrl(wsA(), id(fx.properties.pine._id)))
      .send({ unitNumber: "PINE-1", unitType: "1BHK", monthlyRent: 12000 });

    expect(response.status).toBe(201);
    pineUnit = response.body.unit;
  });

  test("manager cannot read a unit in an unassigned property", async () => {
    const response = await agents.alex.get(
      unitsUrl(wsA(), id(fx.properties.pine._id), `/${pineUnit.id}`),
    );

    expect(response.status).toBe(404);
  });

  test("unit list supports search, filter, and pagination", async () => {
    const response = await agents.alex.get(
      unitsUrl(
        wsA(),
        id(fx.properties.maple._id),
        "?search=M4-101&status=AVAILABLE&limit=1",
      ),
    );

    expect(response.status).toBe(200);
    expect(response.body.units).toHaveLength(1);
    expect(response.body.pagination.total).toBe(1);
    expect(response.body.units[0].unitType).toBe("2BHK");
  });

  test("cross-workspace unit access is denied", async () => {
    const response = await agents.ownerA.get(
      unitsUrl(wsB(), id(fx.properties.cedar._id)),
    );

    expect(response.status).toBe(404);
  });
});

describe("unit update and status lifecycle", () => {
  test("manager updates a unit and tenancy fields are ignored", async () => {
    const response = await agents.alex
      .patch(unitsUrl(wsA(), id(fx.properties.maple._id), `/${mapleUnit.id}`))
      .send({
        monthlyRent: 22000,
        bedrooms: 2,
        workspaceId: wsB(),
        propertyId: id(fx.properties.oak._id),
      });

    expect(response.status).toBe(200);
    expect(response.body.unit.monthlyRent).toBe(22000);
    expect(response.body.unit.workspaceId).toBe(wsA());
    expect(response.body.unit.propertyId).toBe(id(fx.properties.maple._id));
  });

  test("staff and viewer cannot update a unit", async () => {
    const staff = await agents.sam
      .patch(unitsUrl(wsA(), id(fx.properties.maple._id), `/${mapleUnit.id}`))
      .send({ monthlyRent: 1000 });
    expect(staff.status).toBe(403);

    const viewer = await agents.priya
      .patch(unitsUrl(wsA(), id(fx.properties.maple._id), `/${mapleUnit.id}`))
      .send({ monthlyRent: 1000 });
    expect(viewer.status).toBe(403);
  });

  test("unit status follows the allowed transition graph", async () => {
    const reserved = await agents.alex
      .patch(
        unitsUrl(wsA(), id(fx.properties.maple._id), `/${mapleUnit.id}/status`),
      )
      .send({ status: "RESERVED" });
    expect(reserved.status).toBe(200);

    const occupied = await agents.alex
      .patch(
        unitsUrl(wsA(), id(fx.properties.maple._id), `/${mapleUnit.id}/status`),
      )
      .send({ status: "OCCUPIED" });
    expect(occupied.status).toBe(200);

    const available = await agents.alex
      .patch(
        unitsUrl(wsA(), id(fx.properties.maple._id), `/${mapleUnit.id}/status`),
      )
      .send({ status: "AVAILABLE" });
    expect(available.status).toBe(200);

    const maintenance = await agents.alex
      .patch(
        unitsUrl(wsA(), id(fx.properties.maple._id), `/${mapleUnit.id}/status`),
      )
      .send({ status: "MAINTENANCE" });
    expect(maintenance.status).toBe(200);

    const inactive = await agents.alex
      .patch(
        unitsUrl(wsA(), id(fx.properties.maple._id), `/${mapleUnit.id}/status`),
      )
      .send({ status: "INACTIVE" });
    expect(inactive.status).toBe(200);
  });

  test("invalid unit transitions are rejected", async () => {
    const response = await agents.alex
      .patch(
        unitsUrl(wsA(), id(fx.properties.maple._id), `/${mapleUnit.id}/status`),
      )
      .send({ status: "RESERVED" });

    expect(response.status).toBe(409);

    const restore = await agents.alex
      .patch(
        unitsUrl(wsA(), id(fx.properties.maple._id), `/${mapleUnit.id}/status`),
      )
      .send({ status: "AVAILABLE" });
    expect(restore.status).toBe(200);
  });

  test("occupied units cannot be archived", async () => {
    const response = await agents.alex.delete(
      unitsUrl(wsA(), id(fx.properties.maple._id), `/${id(fx.units.maple102._id)}`),
    );

    expect(response.status).toBe(409);
  });

  test("available units can be archived and their number reused", async () => {
    const archived = await agents.alex.delete(
      unitsUrl(wsA(), id(fx.properties.maple._id), `/${mapleUnit.id}`),
    );

    expect(archived.status).toBe(200);
    expect(archived.body.unit.isArchived).toBe(true);

    const hidden = await agents.alex.get(
      unitsUrl(wsA(), id(fx.properties.maple._id), `/${mapleUnit.id}`),
    );
    expect(hidden.status).toBe(404);

    const reused = await agents.alex
      .post(unitsUrl(wsA(), id(fx.properties.maple._id)))
      .send({ unitNumber: "M4-101", unitType: "2BHK", monthlyRent: 21000 });

    expect(reused.status).toBe(201);
  });

  test("units cannot be created in an archived property", async () => {
    const response = await agents.ownerA
      .post(unitsUrl(wsA(), archivableProperty.id))
      .send({ unitNumber: "ARCH-1", unitType: "1BHK", monthlyRent: 10000 });

    expect(response.status).toBe(409);
  });
});
