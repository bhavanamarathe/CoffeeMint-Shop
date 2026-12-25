
const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const mysql = require("mysql2");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const path = require("path");

// Load environment variables from backend/.env
require("dotenv").config({
    path: path.join(__dirname, ".env"),
    quiet: true
});

const app = express();

// Middleware Setup
app.use(cors());
app.use(bodyParser.json());

// MySQL Database Connection
const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: process.env.DB_PASSWORD,
    database: "coffeemint"
});

db.connect((err) => {
    if (err) {
        console.error("Database connection failed:", err.message);
    } else {
        console.log("Connected to MySQL Database");
    }
});

// JWT Verification Middleware
function verifyToken(req, res, next) {
    const token = req.header("Authorization");

    if (!token) {
        return res.status(401).json({
            msg: "Access denied. No token provided."
        });
    }

    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET || "secretkey"
        );

        req.user = decoded;
        next();
    } catch (err) {
        return res.status(400).json({
            msg: "Invalid token."
        });
    }
}

// Root Route
app.get("/", (req, res) => {
    res.send("CoffeeMint Backend API is running...");
});

// USER REGISTRATION
app.post("/api/auth/register", async (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({
            msg: "All fields are required."
        });
    }

    db.query(
        "SELECT * FROM users WHERE email = ?",
        [email],
        async (err, results) => {
            if (err) {
                return res.status(500).json({
                    msg: "Database error."
                });
            }

            if (results.length > 0) {
                return res.status(400).json({
                    msg: "User already exists."
                });
            }

            try {
                const hashedPassword = await bcrypt.hash(password, 10);

                db.query(
                    "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
                    [name, email, hashedPassword],
                    (err) => {
                        if (err) {
                            return res.status(500).json({
                                msg: "Error registering user."
                            });
                        }

                        return res.json({
                            msg: "User registered successfully!"
                        });
                    }
                );
            } catch (error) {
                return res.status(500).json({
                    msg: "Server error."
                });
            }
        }
    );
});

// USER LOGIN
app.post("/api/auth/login", (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({
            msg: "Email and password are required."
        });
    }

    db.query(
        "SELECT * FROM users WHERE email = ?",
        [email],
        async (err, results) => {
            if (err) {
                return res.status(500).json({
                    msg: "Database error."
                });
            }

            if (results.length === 0) {
                return res.status(400).json({
                    msg: "Invalid email or password."
                });
            }

            try {
                const user = results[0];

                const isMatch = await bcrypt.compare(
                    password,
                    user.password
                );

                if (!isMatch) {
                    return res.status(400).json({
                        msg: "Invalid email or password."
                    });
                }

                const token = jwt.sign(
                    { id: user.id },
                    process.env.JWT_SECRET || "secretkey",
                    { expiresIn: "2h" }
                );

                return res.json({
                    msg: "Login successful!",
                    token
                });

            } catch (error) {
                return res.status(500).json({
                    msg: "Login error."
                });
            }
        }
    );
});

// PLACE NEW ORDER
app.post("/api/orders/create", verifyToken, (req, res) => {
    const userId = req.user.id;
    const { order_details, total_amount } = req.body;

    if (!order_details || total_amount == null) {
        return res.status(400).json({
            msg: "Order details and total amount required."
        });
    }

    db.query(
        "INSERT INTO orders (user_id, order_details, total_amount) VALUES (?, ?, ?)",
        [userId, JSON.stringify(order_details), total_amount],
        (err) => {
            if (err) {
                return res.status(500).json({
                    msg: "Error placing order."
                });
            }

            return res.json({
                msg: "Order placed successfully!"
            });
        }
    );
});

// GET USER ORDERS
app.get("/api/orders/my-orders", verifyToken, (req, res) => {
    const userId = req.user.id;

    db.query(
        "SELECT * FROM orders WHERE user_id = ?",
        [userId],
        (err, results) => {
            if (err) {
                return res.status(500).json({
                    msg: "Error fetching orders."
                });
            }

            return res.json(results);
        }
    );
});

// CANCEL ORDER
app.delete("/api/orders/:id", verifyToken, (req, res) => {
    const userId = req.user.id;
    const orderId = req.params.id;

    db.query(
        "DELETE FROM orders WHERE id = ? AND user_id = ?",
        [orderId, userId],
        (err, result) => {
            if (err) {
                return res.status(500).json({
                    msg: "Error deleting order."
                });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    msg: "Order not found or unauthorized."
                });
            }

            return res.json({
                msg: "Order cancelled successfully!"
            });
        }
    );
});

// START SERVER
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});