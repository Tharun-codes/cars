// server.js
const express = require("express");
const path = require("path");
const cors = require("cors");
require("dotenv").config();

const db = require("./db");
const authRoutes = require("./authRoutes");
const authRequired = require("./authMiddleware");

const app = express();
const PORT = process.env.PORT || 4000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Auth API
app.use("/api/auth", authRoutes);

// Get all cars (public)
app.get("/api/cars", async (req, res) => {
  try {
    const result = await db.query(
      `SELECT cars.*, users.name AS seller_name_db
       FROM cars
       LEFT JOIN users ON cars.user_id = users.id
       ORDER BY cars.created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error("Error fetching cars:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Create a new car listing (ONLY for logged-in users)
app.post("/api/cars", authRequired, async (req, res) => {
  try {
    const {
      make,
      model,
      year,
      price,
      mileage,
      description,
      seller_name,
      seller_contact,
      image_url,
    } = req.body;

    if (
      !make ||
      !model ||
      !year ||
      !price ||
      !mileage ||
      !seller_name ||
      !seller_contact
    ) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const query = `
      INSERT INTO cars 
      (make, model, year, price, mileage, description, seller_name, seller_contact, image_url, user_id) 
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
      RETURNING *;
    `;

    const values = [
      make,
      model,
      year,
      price,
      mileage,
      description || "",
      seller_name,
      seller_contact,
      image_url || "",
      req.user.userId, // from token
    ];

    const result = await db.query(query, values);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error("Error creating car:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Delete a car by id (ONLY owner can delete)
app.delete("/api/cars/:id", authRequired, async (req, res) => {
  try {
    const carId = req.params.id;

    // Ensure car belongs to the logged-in user
    const existing = await db.query(
      "SELECT id, user_id FROM cars WHERE id = $1",
      [carId]
    );

    if (existing.rows.length === 0) {
      return res.status(404).json({ error: "Car not found" });
    }

    const car = existing.rows[0];
    if (car.user_id !== req.user.userId) {
      return res.status(403).json({ error: "Not allowed to delete this car" });
    }

    await db.query("DELETE FROM cars WHERE id = $1", [carId]);

    res.json({ message: "Car deleted successfully" });
  } catch (err) {
    console.error("Error deleting car:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Fallback: serve frontend
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
