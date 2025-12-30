import FoundItem from "../model/found.model.js";

export const createFound = async (req, res) => {
  try {
    const { title, description, location, dateFound } = req.body;

    // ✅ FIX: properly assign imageUrl
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : "";

    const found = await FoundItem.create({
      userId: req.user.userId,
      title,
      description,
      location,
      dateFound,
      imageUrl
    });

    res.status(201).json(found);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const getFoundItems = async (req, res) => {
  const items = await FoundItem
    .find()
    .populate("userId", "username email")
    .sort({ createdAt: -1 });

  res.json(items);
};

export const getFoundById = async (req, res) => {
  const item = await FoundItem
    .findById(req.params.id)
    .populate("userId", "username email");

  if (!item) return res.status(404).json({ message: "Not found" });
  res.json(item);
};

export const deleteFound = async (req, res) => {
  const item = await FoundItem.findById(req.params.id);
  if (!item) return res.status(404).json({ message: "Not found" });

  if (
    req.user.userId !== String(item.userId) &&
    req.user.role !== "admin"
  ) {
    return res.status(403).json({ message: "Not allowed" });
  }

  await item.deleteOne();
  res.json({ message: "Deleted" });
};
