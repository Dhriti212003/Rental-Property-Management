process.env.NODE_ENV = "test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "1d";

// Pin a stable MongoDB server for mongodb-memory-server. The newest bleeding
// edge build (8.3.x) rejects the Node driver's client metadata on some drivers.
process.env.MONGOMS_VERSION = process.env.MONGOMS_VERSION || "8.0.4";
