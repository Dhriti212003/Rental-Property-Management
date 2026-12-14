const bcrypt = require("bcrypt");

const User = require("../../src/modules/users/user.model");
const Workspace = require("../../src/modules/workspaces/workspace.model");
const WorkspaceMember = require("../../src/modules/workspace-members/workspace-member.model");
const Property = require("../../src/modules/properties/property.model");
const PropertyAssignment = require("../../src/modules/properties/property-assignment.model");
const Unit = require("../../src/modules/units/unit.model");
const Tenant = require("../../src/modules/tenants/tenant.model");

const PASSWORD = "Password12345!";

const createUser = (name, email, passwordHash, status = "ACTIVE") =>
  User.create({ name, email, passwordHash, status });

const createFixtures = async () => {
  // Cost 4 keeps the suite fast; production uses cost 12.
  const passwordHash = await bcrypt.hash(PASSWORD, 4);

  const [ownerA, adminA, alex, sam, priya, ownerB, tenantA, tenantB, suspended] =
    await Promise.all([
      createUser("Alicia Owner", "owner.a@example.com", passwordHash),
      createUser("Ada Admin", "admin.a@example.com", passwordHash),
      createUser("Alex Manager", "alex@example.com", passwordHash),
      createUser("Sam Staff", "sam@example.com", passwordHash),
      createUser("Priya Owner", "priya@example.com", passwordHash),
      createUser("Ben Independent", "owner.b@example.com", passwordHash),
      createUser("Tina Tenant", "tenant.a@example.com", passwordHash),
      createUser("Tom Tenant", "tenant.b@example.com", passwordHash),
      createUser("Suspended User", "suspended@example.com", passwordHash, "SUSPENDED"),
    ]);

  const workspaceA = await Workspace.create({
    name: "Workspace A - Management Co",
    type: "COMPANY",
    createdBy: ownerA._id,
  });

  const workspaceB = await Workspace.create({
    name: "Workspace B - Independent Owner",
    type: "INDIVIDUAL",
    createdBy: ownerB._id,
  });

  const now = new Date();

  const memberships = await WorkspaceMember.create([
    { workspaceId: workspaceA._id, userId: ownerA._id, role: "OWNER", status: "ACTIVE", joinedAt: now },
    { workspaceId: workspaceA._id, userId: adminA._id, role: "ADMIN", status: "ACTIVE", joinedAt: now },
    { workspaceId: workspaceA._id, userId: alex._id, role: "MANAGER", status: "ACTIVE", joinedAt: now },
    { workspaceId: workspaceA._id, userId: sam._id, role: "STAFF", status: "ACTIVE", joinedAt: now },
    { workspaceId: workspaceA._id, userId: priya._id, role: "VIEWER", status: "ACTIVE", joinedAt: now },
    { workspaceId: workspaceB._id, userId: ownerB._id, role: "OWNER", status: "ACTIVE", joinedAt: now },
  ]);

  const membershipByUser = new Map(
    memberships.map((membership) => [membership.userId.toString(), membership]),
  );

  const maple = await Property.create({
    workspaceId: workspaceA._id,
    name: "A - Maple Building",
    ownerUserId: priya._id,
    createdBy: ownerA._id,
  });

  const oak = await Property.create({
    workspaceId: workspaceA._id,
    name: "A - Oak Building",
    createdBy: ownerA._id,
  });

  const pine = await Property.create({
    workspaceId: workspaceA._id,
    name: "A - Pine Building",
    createdBy: ownerA._id,
  });

  const cedar = await Property.create({
    workspaceId: workspaceB._id,
    name: "B - Cedar House",
    ownerUserId: ownerB._id,
    createdBy: ownerB._id,
  });

  const [mapleUnit101, mapleUnit102, oakUnit201] = await Unit.create([
    {
      workspaceId: workspaceA._id,
      propertyId: maple._id,
      unitNumber: "A-101",
      unitType: "2BHK",
      bedrooms: 2,
      bathrooms: 2,
      monthlyRent: 25000,
      status: "AVAILABLE",
      createdBy: ownerA._id,
    },
    {
      workspaceId: workspaceA._id,
      propertyId: maple._id,
      unitNumber: "A-102",
      unitType: "3BHK",
      bedrooms: 3,
      bathrooms: 3,
      monthlyRent: 35000,
      status: "OCCUPIED",
      createdBy: ownerA._id,
    },
    {
      workspaceId: workspaceA._id,
      propertyId: oak._id,
      unitNumber: "B-201",
      unitType: "1BHK",
      bedrooms: 1,
      bathrooms: 1,
      monthlyRent: 18000,
      status: "AVAILABLE",
      createdBy: ownerA._id,
    },
  ]);

  await PropertyAssignment.create([
    { workspaceId: workspaceA._id, propertyId: maple._id, userId: alex._id, assignedRole: "MANAGER", assignedBy: ownerA._id, status: "ACTIVE" },
    { workspaceId: workspaceA._id, propertyId: oak._id, userId: alex._id, assignedRole: "MANAGER", assignedBy: ownerA._id, status: "ACTIVE" },
    { workspaceId: workspaceA._id, propertyId: maple._id, userId: sam._id, assignedRole: "STAFF", assignedBy: ownerA._id, status: "ACTIVE" },
    { workspaceId: workspaceA._id, propertyId: maple._id, userId: priya._id, assignedRole: "VIEWER", assignedBy: ownerA._id, status: "ACTIVE" },
  ]);

  const tenantRecordA = await Tenant.create({
    workspaceId: workspaceA._id,
    userId: tenantA._id,
    propertyId: maple._id,
    createdBy: ownerA._id,
  });

  const tenantRecordB = await Tenant.create({
    workspaceId: workspaceA._id,
    userId: tenantB._id,
    propertyId: oak._id,
    createdBy: ownerA._id,
  });

  return {
    password: PASSWORD,
    users: { ownerA, adminA, alex, sam, priya, ownerB, tenantA, tenantB, suspended },
    workspaces: { A: workspaceA, B: workspaceB },
    memberships: {
      ownerA: membershipByUser.get(ownerA._id.toString()),
      adminA: membershipByUser.get(adminA._id.toString()),
      alex: membershipByUser.get(alex._id.toString()),
      sam: membershipByUser.get(sam._id.toString()),
      priya: membershipByUser.get(priya._id.toString()),
      ownerB: membershipByUser.get(ownerB._id.toString()),
    },
    properties: { maple, oak, pine, cedar },
    units: {
      maple101: mapleUnit101,
      maple102: mapleUnit102,
      oak201: oakUnit201,
    },
    tenants: { a: tenantRecordA, b: tenantRecordB },
  };
};

module.exports = { createFixtures, PASSWORD };
