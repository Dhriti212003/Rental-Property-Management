const mongoose = require("mongoose");

let transactionSupport;

const supportsTransactions = async () => {
  if (transactionSupport !== undefined) {
    return transactionSupport;
  }

  try {
    const info = await mongoose.connection.db.admin().command({ hello: 1 });
    transactionSupport = Boolean(info.setName);
  } catch {
    transactionSupport = false;
  }

  return transactionSupport;
};

const runAtomic = async (work) => {
  if (!(await supportsTransactions())) {
    return work(null);
  }

  const session = await mongoose.startSession();

  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
};

module.exports = runAtomic;
