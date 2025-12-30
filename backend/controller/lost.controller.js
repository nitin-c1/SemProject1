import LostItem from "../model/lost.model.js";

export const createLost = async (req, res) => {
  try {
    const { title, description, location, dateLost } = req.body;

    const imageUrl = req.file ? `/uploads/${req.file.filename}` : "";

    const lost = await LostItem.create({
      userId: req.user.userId,
      title,
      description,
      location,
      dateLost,
      imageUrl
    });

    res.status(201).json(lost);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const getLostItems = async (req, res) => {
  const items = await LostItem
    .find()
    .populate("userId", "username email")
    .sort({ createdAt: -1 });

  res.json(items);
};

export const getLostById = async (req, res) => {
  const item = await LostItem.findById(req.params.id).populate("userId", "username email");
  if (!item) return res.status(404).json({ message: "Not found" });
  res.json(item);
};

export const deleteLost = async (req, res) => {
  const item = await LostItem.findById(req.params.id);
  if (!item) return res.status(404).json({ message: "Not found" });

  if (req.user.userId !== String(item.userId) && req.user.role !== "admin")
    return res.status(403).json({ message: "Not allowed" });

  await item.deleteOne();
  res.json({ message: "Deleted" });
};
