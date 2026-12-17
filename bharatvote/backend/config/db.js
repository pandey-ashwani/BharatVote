const mongoose = require('mongoose');
const env = require('./env');

let supportsTransactions = false;

/**
 * Connect to MongoDB Atlas (or local MongoDB in development) and detect
 * whether replica-set transactions are available on the connected topology.
 */
async function connectDB(uriOverride) {
  const uri = uriOverride || env.mongodbUri;
  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 8000,
  });

  try {
    const admin = conn.connection.db.admin();
    const hello = await admin.command({ hello: 1 });
    supportsTransactions = Boolean(hello.setName || hello.msg === 'isdbgrid');
  } catch (_err) {
    supportsTransactions = false;
  }

  console.log(
    `[DB] Connected to MongoDB (${conn.connection.host}) | Transactions supported: ${supportsTransactions}`
  );
  return conn;
}

function isTransactionSupported() {
  return supportsTransactions;
}

module.exports = {
  connectDB,
  isTransactionSupported,
};
