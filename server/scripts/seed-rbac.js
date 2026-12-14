/* eslint-disable no-console */
// Development seed for Module 3 RBAC manual testing.
//
// Run from the `server` directory:
//   node scripts/seed-rbac.js
//
// It creates two workspaces and the realistic cast used across the docs:
//   Workspace A - Management Co (COMPANY): owner.a, alex (MANAGER),
//     sam (STAFF), priya (VIEWER, property owner being monitored)
//   Workspace B - Independent Owner (INDIVIDUAL): owner.b
// All accounts share the password below.

require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

const User = require("../src/modules/users/user.model");
const Workspace = require("../src/modules/workspaces/workspace.model");
const WorkspaceMember = require("../src/modules/workspace-members/workspace-member.model");
const WorkspaceInvitation = require("../src/modules/workspace-invitations/workspace-invitation.model");
const Property = require("../src/modules/properties/property.model");
const PropertyAssignment = require("../src/modules/properties/property-assignment.model");
const Tenant = require("../src/modules/tenants/tenant.model");

const PASSWORD = "Password12345!";

const WORKSPACE_A = "Workspace A - Management Co";
const WORKSPACE_B = "Workspace B - Independent Owner";

const ACCOUNTS = [
  { key: "ownerA", name: "Alicia Owner", email: "owner.a@example.com" },
  { key: "alex", name: "Alex Manager", email: "alex@example.com" },
  { key: "sam", name: "Sam Staff", email: "sam@example.com" },
  { key: "priya", name: "Priya Property Owner", email: "priya@example.com" },
  { key: "ownerB", name: "Ben Independent", email: "owner.b@example.com" },
  { key: "tenantA", name: "Tina Tenant A", email: "tenant.a@example.com" },
  { key: "tenantB", name: "Tom Tenant B", email: "tenant.b@example.com" },
];

const upsertUser = async ({ name, email }, passwordHash) => {
  const existing = await User.findOne({ email });

  if (existing) {
    existing.name = name;
    existing.passwordHash = passwordHash;
    existing.status = "ACTIVE";
    await existing.save();
    return existing;
  }

  return User.create({ name, email, passwordHash, status: "ACTIVE" });
};

const run = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log("MongoDB connected");

  const passwordHash = await bcrypt.hash(PASSWORD, 12);
  const users = {};

  for (const account of ACCOUNTS) {
    users[account.key] = await upsertUser(account, passwordHash);
  }

  // Reset the two demo workspaces and everything scoped to them.
  const existingWorkspaces = await Workspace.find({
    name: { $in: [WORKSPACE_A, WORKSPACE_B] },
  }).select("_id");
  const existingIds = existingWorkspaces.map((workspace) => workspace._id);

  if (existingIds.length > 0) {
    await Promise.all([
      WorkspaceInvitation.deleteMany({ workspaceId: { $in: existingIds } }),
      PropertyAssignment.deleteMany({ workspaceId: { $in: existingIds } }),
      Tenant.deleteMany({ workspaceId: { $in: existingIds } }),
      Property.deleteMany({ workspaceId: { $in: existingIds } }),
      WorkspaceMember.deleteMany({ workspaceId: { $in: existingIds } }),
      Workspace.deleteMany({ _id: { $in: existingIds } }),
    ]);
  }

  const workspaceA = await Workspace.create({
    name: WORKSPACE_A,
    type: "COMPANY",
    createdBy: users.ownerA._id,
    status: "ACTIVE",
  });

  const workspaceB = await Workspace.create({
    name: WORKSPACE_B,
    type: "INDIVIDUAL",
    createdBy: users.ownerB._id,
    status: "ACTIVE",
  });

  const now = new Date();

  await WorkspaceMember.create([
    { workspaceId: workspaceA._id, userId: users.ownerA._id, role: "OWNER", status: "ACTIVE", joinedAt: now },
    { workspaceId: workspaceA._id, userId: users.alex._id, role: "MANAGER", status: "ACTIVE", joinedAt: now },
    { workspaceId: workspaceA._id, userId: users.sam._id, role: "STAFF", status: "ACTIVE", joinedAt: now },
    { workspaceId: workspaceA._id, userId: users.priya._id, role: "VIEWER", status: "ACTIVE", joinedAt: now },
    { workspaceId: workspaceB._id, userId: users.ownerB._id, role: "OWNER", status: "ACTIVE", joinedAt: now },
  ]);

  const maple = await Property.create({
    workspaceId: workspaceA._id,
    name: "A - Maple Building",
    ownerUserId: users.priya._id,
    createdBy: users.ownerA._id,
    status: "ACTIVE",
  });

  const oak = await Property.create({
    workspaceId: workspaceA._id,
    name: "A - Oak Building",
    createdBy: users.ownerA._id,
    status: "ACTIVE",
  });

  const pine = await Property.create({
    workspaceId: workspaceA._id,
    name: "A - Pine Building",
    createdBy: users.ownerA._id,
    status: "ACTIVE",
  });

  const cedar = await Property.create({
    workspaceId: workspaceB._id,
    name: "B - Cedar House",
    ownerUserId: users.ownerB._id,
    createdBy: users.ownerB._id,
    status: "ACTIVE",
  });

  await PropertyAssignment.create([
    { workspaceId: workspaceA._id, propertyId: maple._id, userId: users.alex._id, assignedRole: "MANAGER", assignedBy: users.ownerA._id, status: "ACTIVE" },
    { workspaceId: workspaceA._id, propertyId: oak._id, userId: users.alex._id, assignedRole: "MANAGER", assignedBy: users.ownerA._id, status: "ACTIVE" },
    { workspaceId: workspaceA._id, propertyId: maple._id, userId: users.sam._id, assignedRole: "STAFF", assignedBy: users.ownerA._id, status: "ACTIVE" },
    { workspaceId: workspaceA._id, propertyId: maple._id, userId: users.priya._id, assignedRole: "VIEWER", assignedBy: users.ownerA._id, status: "ACTIVE" },
  ]);

  await Tenant.create([
    { workspaceId: workspaceA._id, userId: users.tenantA._id, propertyId: maple._id, createdBy: users.ownerA._id, status: "ACTIVE" },
    { workspaceId: workspaceA._id, userId: users.tenantB._id, propertyId: oak._id, createdBy: users.ownerA._id, status: "ACTIVE" },
  ]);

  console.log("\nSeed complete. All accounts use password:", PASSWORD);
  console.log("\nWorkspace A:", workspaceA._id.toString(), "(COMPANY)");
  console.log("  owner.a:", users.ownerA._id.toString(), "OWNER");
  console.log("  alex   :", users.alex._id.toString(), "MANAGER -> Maple, Oak");
  console.log("  sam    :", users.sam._id.toString(), "STAFF   -> Maple");
  console.log("  priya  :", users.priya._id.toString(), "VIEWER  -> Maple (owner-monitoring)");
  console.log("  Maple  :", maple._id.toString());
  console.log("  Oak    :", oak._id.toString());
  console.log("  Pine   :", pine._id.toString(), "(assigned to nobody)");
  console.log("  tenantA:", users.tenantA._id.toString(), "-> Maple");
  console.log("  tenantB:", users.tenantB._id.toString(), "-> Oak");
  console.log("\nWorkspace B:", workspaceB._id.toString(), "(INDIVIDUAL)");
  console.log("  owner.b:", users.ownerB._id.toString(), "OWNER");
  console.log("  Cedar  :", cedar._id.toString());
  console.log("\nEmails: owner.a@example.com, alex@example.com, sam@example.com,");
  console.log("        priya@example.com, owner.b@example.com,");
  console.log("        tenant.a@example.com, tenant.b@example.com");
};

run()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
