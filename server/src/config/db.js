import dns from "node:dns";
import mongoose from "mongoose";

export async function connectDB() {
  const uri = process.env.DATABASE_URL;
  if (!uri) {
    throw new Error("DATABASE_URL is not set in environment variables.");
  }
  try {
    await mongoose.connect(uri);
  } catch (err) {
    // Node c-ares on Windows can fail SRV lookups against local stub resolvers; fall back to public DNS.
    if (err?.syscall === "querySrv" && uri.startsWith("mongodb+srv://")) {
      dns.setServers(["8.8.8.8", "1.1.1.1"]);
      await mongoose.connect(uri);
    } else {
      throw err;
    }
  }
  return mongoose.connection;
}
