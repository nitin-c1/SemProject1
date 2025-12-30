import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import Admin from "./model/admin.js";

dotenv.config();

const admins = [
  { email: "pushakr@city.com", password: "admin123" },
  { email: "mayur@city.com", password: "admin123" },
  { email: "umesh@city.com", password: "admin123" },
  { email: "nitin@city.com", password: "admin123" },

  // other admins (my choice)
  { email: "admin5@city.com", password: "admin123" },
  { email: "admin6@city.com", password: "admin123" },
  { email: "admin7@city.com", password: "admin123" }
];

const seedAdmins = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    for (const admin of admins) {
      const exists = await Admin.findOne({ email: admin.email });
      if (exists) {
        console.log(`⚠️ ${admin.email} already exists`);
        continue;
      }

      const hashedPassword = await bcrypt.hash(admin.password, 10);

      await Admin.create({
        email: admin.email,
        password: hashedPassword
      });

      console.log(`✅ Seeded: ${admin.email}`);
    }

    console.log("🎉 All admins seeded successfully");
    process.exit();
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
};

seedAdmins();
