require("dotenv").config();

const express = require("express");
const app = express();
const path = require("path");
const mongoose = require("mongoose");   
const Expense = require("./models/expense"); 

// MongoDB connection
mongoose.connect(process.env.MONGO_URL)
  .then(() => console.log("MongoDB connected"))
  .catch(err => console.log(err));

// middleware
app.use(express.urlencoded({ extended: true }));

// EJS setup
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// static files
app.use(express.static(path.join(__dirname, "public")));

// GET all expenses
// app.get("/", async (req, res) => {
//   const expenses = await Expense.find();
//   res.render("index", { expenses });
// });

app.get("/", async (req, res) => {
  const filter = req.query.category || "";
  const month = req.query.month || "";

  let query = {};
  if(filter) query.category = filter;

  if(month) {
    const start = new Date(month + "-01");
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
    query.date = { $gte: start, $lt: end };
  }

  // Fetch expenses sorted newest first
  const expenses = await Expense.find(query).sort({ date: -1 });

  // Total calculation
  let total = 0;
  expenses.forEach(exp => total += Number(exp.amount));

  // Category wise total
  const categories = ["Food", "Travel", "Bills", "Others"];
  let categoryTotals = {};
  categories.forEach(cat => {
    categoryTotals[cat] = expenses
      .filter(exp => exp.category === cat)
      .reduce((sum, e) => sum + Number(e.amount), 0);
  });

  res.render("index", {
    expenses,
    total,
    categoryTotals,
    selectedCategory: filter,
    selectedMonth: month
  });
});



// Add expense
app.post("/add", async (req, res) => {
  // fallback for category if empty
  if (!req.body.category) req.body.category = "Others";
  await Expense.create(req.body);
  res.redirect("/");
});


// DELETE expense
app.post("/delete/:id", async (req, res) => {
  await Expense.findByIdAndDelete(req.params.id);
  res.redirect("/");
});

// EDIT expense
app.get("/edit/:id", async (req, res) => {
  const expense = await Expense.findById(req.params.id);
  res.render("edit", { expense });
});

// EDIT expense 
app.post("/edit/:id", async (req, res) => {
  await Expense.findByIdAndUpdate(req.params.id, req.body);
  res.redirect("/");
});




// server
app.listen(8080, () => {
  console.log("Server running on port 8080");
});
