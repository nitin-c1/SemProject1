// backend/model/found.model.js
import mongoose from "mongoose";

const foundItemSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  title: { type: String, required: true },
  description: String,
  imageUrl: String,
  location: String,
  dateFound: Date
}, { timestamps: true });

export default mongoose.model("FoundItem", foundItemSchema);
