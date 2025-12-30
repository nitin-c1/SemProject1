import sendMatchEmail from "../utils/sendMatchEmail.js";
import LostItem from "../model/lost.model.js";
import FoundItem from "../model/found.model.js";

export const createMatch = async (req, res) => {
  try {
    const { lostItemId, foundItemId } = req.body;

    const lostItem = await LostItem.findById(lostItemId).populate("userId");
    const foundItem = await FoundItem.findById(foundItemId).populate("userId");

    if (!lostItem || !foundItem) {
      return res.status(404).json({ message: "Items not found" });
    }

    // 🔥 SEND EMAIL TO BOTH USERS
    await sendMatchEmail(
      lostItem.userId,
      foundItem.userId,
      lostItem,
      foundItem
    );

    await sendMatchEmail(
      foundItem.userId,
      lostItem.userId,
      foundItem,
      lostItem
    );

    res.json({ success: true });

  } catch (err) {
    console.error("❌ Match email error:", err);
    res.status(500).json({ message: err.message });
  }
};
