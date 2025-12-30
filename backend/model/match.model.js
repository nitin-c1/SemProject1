import mongoose from "mongoose";

const matchSchema = new mongoose.Schema({
  lostItemId: { type: mongoose.Schema.Types.ObjectId, ref: "LostItem", required: true },
  foundItemId: { type: mongoose.Schema.Types.ObjectId, ref: "FoundItem", required: true },
  status: { type: String, enum: ["pending", "matched", "contacted"], default: "pending" },
  adminNote: String
}, { timestamps: true });

export default mongoose.model("Match", matchSchema);
