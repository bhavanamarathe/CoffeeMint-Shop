
const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const mysql = require("mysql2");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require('dotenv').config({ quiet: true });

const app = express();

// ======================================
// 🔧 Middleware Setup
// ======================================
app.use(cors());
app.use(bodyParser.json());

// ======================================
// 💾 MySQL Database Connection
// ======================================
const db = mysql.createConnection({
  host: "localhost",
  user: "root",          // ⚠️ change if needed
  password: "bhavna12345",          // ⚠️ add your MySQL password
  database: "coffeemint"
});

db.connect((err) => {
  if (err) {
    console.error("❌ Database connection failed:", err.message);
  } else {
    console.log("✅ Connected to MySQL Database");
  }
});

// ======================================
// 🔑 JWT Verification Middleware
// ======================================
function verifyToken(req, res, next) {
  const token = req.header("Authorization");

  if (!token) {
    return res.status(401).json({ msg: "Access denied. No token provided." });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secretkey");
    req.user = decoded;
    next();
  } catch (err) {
    res.status(400).json({ msg: "Invalid token." });
  }
}

// ======================================
// 🏁 Root Route
// ======================================
app.get("/", (req, res) => {
  res.send("☕ CoffeeMint Backend API is running...");
});

// ======================================
// 👤 USER AUTHENTICATION ROUTES
// ======================================

// --- Register ---
app.post("/api/auth/register", async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password)
    return res.status(400).json({ msg: "All fields are required." });

  db.query("SELECT * FROM users WHERE email = ?", [email], async (err, results) => {
    if (err) return res.status(500).json({ msg: "Database error." });
    if (results.length > 0)
      return res.status(400).json({ msg: "User already exists." });

    const hashedPassword = await bcrypt.hash(password, 10);

    db.query(
      "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
      [name, email, hashedPassword],
      (err) => {
        if (err) return res.status(500).json({ msg: "Error registering user." });
        res.json({ msg: "User registered successfully!" });
      }
    );
  });
});

// --- Login ---
app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ msg: "Email and password are required." });

  db.query("SELECT * FROM users WHERE email = ?", [email], async (err, results) => {
    if (err) return res.status(500).json({ msg: "Database error." });
    if (results.length === 0)
      return res.status(400).json({ msg: "Invalid email or password." });

    const user = results[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(400).json({ msg: "Invalid email or password." });

    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET || "secretkey", {
      expiresIn: "2h",
    });

    res.json({ msg: "Login successful!", token });
  });
});

// ======================================
// 🧾 ORDER ROUTES
// ======================================

// --- Place New Order ---
app.post("/api/orders/create", verifyToken, (req, res) => {
  const userId = req.user.id;
  const { order_details, total_amount } = req.body;

  if (!order_details || !total_amount)
    return res.status(400).json({ msg: "Order details and total amount required." });

  db.query(
    "INSERT INTO orders (user_id, order_details, total_amount) VALUES (?, ?, ?)",
    [userId, JSON.stringify(order_details), total_amount],
    (err) => {
      if (err) return res.status(500).json({ msg: "Error placing order." });
      res.json({ msg: "Order placed successfully!" });
    }
  );
});

// --- Get All Orders for Logged-in User ---
app.get("/api/orders/my-orders", verifyToken, (req, res) => {
  const userId = req.user.id;

  db.query("SELECT * FROM orders WHERE user_id = ?", [userId], (err, results) => {
    if (err) return res.status(500).json({ msg: "Error fetching orders." });
    res.json(results);
  });
});

// --- Cancel Order (Delete) ---
app.delete("/api/orders/:id", verifyToken, (req, res) => {
  const userId = req.user.id;
  const orderId = req.params.id;

  db.query(
    "DELETE FROM orders WHERE id = ? AND user_id = ?",
    [orderId, userId],
    (err, result) => {
      if (err) return res.status(500).json({ msg: "Error deleting order." });
      if (result.affectedRows === 0)
        return res.status(404).json({ msg: "Order not found or unauthorized." });
      res.json({ msg: "Order cancelled successfully!" });
    }
  );
});

// ======================================
// 🚀 Start the Server
// ======================================
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
