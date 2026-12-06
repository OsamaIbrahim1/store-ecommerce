import mongoose from "mongoose";

const db_connection = async () => {
  try {
    await mongoose.connect(process.env.CONNECTION_URL_HOST);
    console.log("Database connected");
  } catch (err) {
    console.error("Database connection error:", err.message);
    process.exit(1); // a server without a database is useless: stop instead of serving errors
  }
};

export default db_connection;
