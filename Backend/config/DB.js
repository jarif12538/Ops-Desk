const mongoose = require("mongoose");

let cached = global._mongoose;
if (!cached) cached = global._mongoose = { conn: null, promise: null };

const connectDB = async () => {
  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(process.env.Mongo_URI)
      .then((m) => {
        console.log("MongoDB connected");
        return m;
      })
      .catch((error) => {
        cached.promise = null; // allow retry on the next request
        console.error("Error connecting to MongoDB:", error.message);
        throw error;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
};

module.exports = connectDB;