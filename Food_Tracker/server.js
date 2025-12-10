const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Import Models
const User = require('./models/Users');
const FoodItem = require('./models/Food_Items');
const FoodLog = require('./models/Food_Logs');
const Meal = require('./models/Meals');
const Goal = require('./models/Goals');

// ==================== MIDDLEWARE ====================

app.use(cors());
app.use(express.json());

// Authentication Middleware
const authMiddleware = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');

  if (!token) {
    return res.status(401).json({ error: 'No token provided. Please login.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.userId;
    req.userEmail = decoded.email;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
};

// Input Validation Helper
const validateRequired = (fields, body) => {
  for (let field of fields) {
    if (!body[field]) {
      return `${field} is required`;
    }
  }
  return null;
};

// ==================== DATABASE CONNECTION ====================

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => console.error('❌ MongoDB connection error:', err));

// ==================== USERS ROUTES ====================

// Register user
app.post('/users/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;

    // Validate input
    const error = validateRequired(['username', 'email', 'password'], req.body);
    if (error) return res.status(400).json({ error });

    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already in use' });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    // Validate password length
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const user = await User.create({
      username,
      email,
      passwordHash: hashedPassword
    });

    res.status(201).json({ 
      message: 'User registered successfully', 
      userId: user._id,
      email: user.email 
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Login user
app.post('/users/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate input
    const error = validateRequired(['email', 'password'], req.body);
    if (error) return res.status(400).json({ error });

    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    // Compare password
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId: user._id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({ 
      message: 'Login successful', 
      token,
      userId: user._id, 
      username: user.username,
      email: user.email
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get current logged-in user
app.get('/users/profile', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('-passwordHash');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single user (only if logged in)
app.get('/users/:id', authMiddleware, async (req, res) => {
  try {
    // Only allow users to view their own profile or admins
    if (req.userId !== req.params.id) {
      return res.status(403).json({ error: 'Unauthorized: Cannot view other user profiles' });
    }

    const user = await User.findById(req.params.id).select('-passwordHash');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update user profile
app.put('/users/:id', authMiddleware, async (req, res) => {
  try {
    // Only allow users to update their own profile
    if (req.userId !== req.params.id) {
      return res.status(403).json({ error: 'Unauthorized: Cannot update other user profiles' });
    }

    // Don't allow password update through this endpoint
    if (req.body.passwordHash || req.body.password) {
      return res.status(400).json({ error: 'Use dedicated password update endpoint' });
    }

    const user = await User.findByIdAndUpdate(req.params.id, req.body, { new: true }).select('-passwordHash');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({ message: 'Profile updated successfully', user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete user
app.delete('/users/:id', authMiddleware, async (req, res) => {
  try {
    // Only allow users to delete their own account
    if (req.userId !== req.params.id) {
      return res.status(403).json({ error: 'Unauthorized: Cannot delete other user accounts' });
    }

    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({ message: 'User deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== FOOD ITEMS ROUTES ====================

// Create food item
app.post('/foods', authMiddleware, async (req, res) => {
  try {
    const { name, calories, proteinGrams, carbsGrams, fatGrams, servingSize, category } = req.body;

    // Validate required fields
    const error = validateRequired(['name', 'calories', 'proteinGrams', 'carbsGrams', 'fatGrams', 'servingSize', 'category'], req.body);
    if (error) return res.status(400).json({ error });

    // Validate numeric values
    if (isNaN(calories) || isNaN(proteinGrams) || isNaN(carbsGrams) || isNaN(fatGrams)) {
      return res.status(400).json({ error: 'Calories and macros must be numbers' });
    }

    const food = await FoodItem.create(req.body);
    res.status(201).json({ message: 'Food item created', food });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all foods
app.get('/foods', async (req, res) => {
  try {
    const { category, search } = req.query;

    let query = {};
    if (category) query.category = category;
    if (search) query.name = { $regex: search, $options: 'i' }; // Case-insensitive search

    const foods = await FoodItem.find(query).limit(100);
    res.json(foods);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single food
app.get('/foods/:id', async (req, res) => {
  try {
    const food = await FoodItem.findById(req.params.id);
    if (!food) {
      return res.status(404).json({ error: 'Food not found' });
    }
    res.json(food);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update food
app.put('/foods/:id', authMiddleware, async (req, res) => {
  try {
    // Validate numeric values if provided
    if (req.body.calories && isNaN(req.body.calories)) {
      return res.status(400).json({ error: 'Calories must be a number' });
    }

    const food = await FoodItem.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!food) {
      return res.status(404).json({ error: 'Food not found' });
    }
    res.json({ message: 'Food updated', food });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete food
app.delete('/foods/:id', authMiddleware, async (req, res) => {
  try {
    const food = await FoodItem.findByIdAndDelete(req.params.id);
    if (!food) {
      return res.status(404).json({ error: 'Food not found' });
    }
    res.json({ message: 'Food deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== FOOD LOGS ROUTES ====================

// Create food log
app.post('/logs', authMiddleware, async (req, res) => {
  try {
    const { foodId, quantity, notes } = req.body;

    // Validate required fields
    const error = validateRequired(['foodId', 'quantity'], req.body);
    if (error) return res.status(400).json({ error });

    // Verify food exists
    const food = await FoodItem.findById(foodId);
    if (!food) {
      return res.status(404).json({ error: 'Food item not found' });
    }

    // Validate quantity
    if (isNaN(quantity) || quantity <= 0) {
      return res.status(400).json({ error: 'Quantity must be a positive number' });
    }

    const log = await FoodLog.create({
      userId: req.userId,
      foodId,
      quantity,
      notes: notes || ''
    });

    const populatedLog = await log.populate('foodId');
    res.status(201).json({ message: 'Food log created', log: populatedLog });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all logs (admin only - be careful with this)
app.get('/logs', authMiddleware, async (req, res) => {
  try {
    const logs = await FoodLog.find()
      .populate('userId', 'username email')
      .populate('foodId')
      .sort({ date: -1 });
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get logs by user (current user)
app.get('/logs/user', authMiddleware, async (req, res) => {
  try {
    const logs = await FoodLog.find({ userId: req.userId })
      .populate('foodId')
      .sort({ date: -1 });
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get logs by user and date
app.get('/logs/user/date/:date', authMiddleware, async (req, res) => {
  try {
    const { date } = req.params;

    // Parse date (YYYY-MM-DD format)
    const day = new Date(date);
    if (isNaN(day)) {
      return res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD' });
    }

    // Calculate start and end of the day
    const startOfDay = new Date(day.setHours(0, 0, 0, 0));
    const endOfDay = new Date(new Date(date).setHours(23, 59, 59, 999));

    const logs = await FoodLog.find({
      userId: req.userId,
      date: { $gte: startOfDay, $lte: endOfDay }
    }).populate('foodId');

    // Calculate daily totals
    const totals = logs.reduce((acc, log) => {
      const food = log.foodId;
      return {
        totalCalories: acc.totalCalories + (food.calories * log.quantity),
        totalProtein: acc.totalProtein + (food.proteinGrams * log.quantity),
        totalCarbs: acc.totalCarbs + (food.carbsGrams * log.quantity),
        totalFats: acc.totalFats + (food.fatGrams * log.quantity)
      };
    }, { totalCalories: 0, totalProtein: 0, totalCarbs: 0, totalFats: 0 });

    res.json({ logs, totals, date });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update food log
app.put('/logs/:id', authMiddleware, async (req, res) => {
  try {
    const log = await FoodLog.findById(req.params.id);
    if (!log) {
      return res.status(404).json({ error: 'Log not found' });
    }

    // Ensure user can only update their own logs
    if (log.userId.toString() !== req.userId) {
      return res.status(403).json({ error: 'Unauthorized: Cannot update other user logs' });
    }

    const updatedLog = await FoodLog.findByIdAndUpdate(req.params.id, req.body, { new: true }).populate('foodId');
    res.json({ message: 'Log updated', log: updatedLog });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete food log
app.delete('/logs/:id', authMiddleware, async (req, res) => {
  try {
    const log = await FoodLog.findById(req.params.id);
    if (!log) {
      return res.status(404).json({ error: 'Log not found' });
    }

    // Ensure user can only delete their own logs
    if (log.userId.toString() !== req.userId) {
      return res.status(403).json({ error: 'Unauthorized: Cannot delete other user logs' });
    }

    await FoodLog.findByIdAndDelete(req.params.id);
    res.json({ message: 'Log deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== MEALS ROUTES ====================

// Create meal
app.post('/meals', authMiddleware, async (req, res) => {
  try {
    const { name, foods } = req.body;

    // Validate required fields
    const error = validateRequired(['name', 'foods'], req.body);
    if (error) return res.status(400).json({ error });

    // Validate foods array
    if (!Array.isArray(foods) || foods.length === 0) {
      return res.status(400).json({ error: 'Meals must contain at least one food item' });
    }

    // Validate all food items exist
    for (let f of foods) {
      const error = validateRequired(['foodItem', 'quantity'], f);
      if (error) return res.status(400).json({ error: `Each food: ${error}` });

      const food = await FoodItem.findById(f.foodItem);
      if (!food) {
        return res.status(404).json({ error: `Food item ${f.foodItem} not found` });
      }
    }

    const meal = await Meal.create({
      user: req.userId,
      name,
      foods
    });

    const populatedMeal = await meal.populate('foods.foodItem');
    res.status(201).json({ message: 'Meal created', meal: populatedMeal });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all meals for current user
app.get('/meals', authMiddleware, async (req, res) => {
  try {
    const meals = await Meal.find({ user: req.userId })
      .populate('foods.foodItem')
      .sort({ date: -1 });

    res.json(meals);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get meals for current user on specific date
app.get('/meals/date/:date', authMiddleware, async (req, res) => {
  try {
    const { date } = req.params;

    // Parse date (YYYY-MM-DD format)
    const day = new Date(date);
    if (isNaN(day)) {
      return res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD' });
    }

    // Calculate start and end of the day
    const startOfDay = new Date(day.setHours(0, 0, 0, 0));
    const endOfDay = new Date(new Date(date).setHours(23, 59, 59, 999));

    const meals = await Meal.find({
      user: req.userId,
      date: { $gte: startOfDay, $lte: endOfDay }
    }).populate('foods.foodItem');

    res.json(meals);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single meal with calorie total
app.get('/meals/:mealId', authMiddleware, async (req, res) => {
  try {
    const { mealId } = req.params;

    const meal = await Meal.findById(mealId).populate('foods.foodItem');
    if (!meal) {
      return res.status(404).json({ error: 'Meal not found' });
    }

    // Ensure user owns this meal
    if (meal.user.toString() !== req.userId) {
      return res.status(403).json({ error: 'Unauthorized: Cannot view other user meals' });
    }

    // Calculate nutrition totals
    const totals = meal.foods.reduce((acc, f) => {
      return {
        totalCalories: acc.totalCalories + (f.foodItem.calories * f.quantity),
        totalProtein: acc.totalProtein + (f.foodItem.proteinGrams * f.quantity),
        totalCarbs: acc.totalCarbs + (f.foodItem.carbsGrams * f.quantity),
        totalFats: acc.totalFats + (f.foodItem.fatGrams * f.quantity)
      };
    }, { totalCalories: 0, totalProtein: 0, totalCarbs: 0, totalFats: 0 });

    res.json({ ...meal.toObject(), totals });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update meal
app.put('/meals/:mealId', authMiddleware, async (req, res) => {
  try {
    const { mealId } = req.params;

    const meal = await Meal.findById(mealId);
    if (!meal) {
      return res.status(404).json({ error: 'Meal not found' });
    }

    // Ensure user owns this meal
    if (meal.user.toString() !== req.userId) {
      return res.status(403).json({ error: 'Unauthorized: Cannot update other user meals' });
    }

    const updatedMeal = await Meal.findByIdAndUpdate(mealId, req.body, { new: true }).populate('foods.foodItem');
    res.json({ message: 'Meal updated', meal: updatedMeal });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete meal
app.delete('/meals/:mealId', authMiddleware, async (req, res) => {
  try {
    const { mealId } = req.params;

    const meal = await Meal.findById(mealId);
    if (!meal) {
      return res.status(404).json({ error: 'Meal not found' });
    }

    // Ensure user owns this meal
    if (meal.user.toString() !== req.userId) {
      return res.status(403).json({ error: 'Unauthorized: Cannot delete other user meals' });
    }

    await Meal.findByIdAndDelete(mealId);
    res.json({ message: 'Meal deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== GOALS ROUTES ====================

// Create goal
app.post('/goals', authMiddleware, async (req, res) => {
  try {
    const { type, target, startDate, endDate, notes } = req.body;

    // Validate required fields
    const error = validateRequired(['type', 'target'], req.body);
    if (error) return res.status(400).json({ error });

    // Validate target is a number
    if (isNaN(target)) {
      return res.status(400).json({ error: 'Target must be a number' });
    }

    const goal = await Goal.create({
      userId: req.userId,
      type,
      target,
      startDate: startDate || new Date(),
      endDate,
      notes
    });

    res.status(201).json({ message: 'Goal created', goal });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all goals for current user
app.get('/goals', authMiddleware, async (req, res) => {
  try {
    const goals = await Goal.find({ userId: req.userId }).sort({ startDate: -1 });
    res.json(goals);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single goal
app.get('/goals/:goalId', authMiddleware, async (req, res) => {
  try {
    const goal = await Goal.findById(req.params.goalId);
    if (!goal) {
      return res.status(404).json({ error: 'Goal not found' });
    }

    // Ensure user owns this goal
    if (goal.userId.toString() !== req.userId) {
      return res.status(403).json({ error: 'Unauthorized: Cannot view other user goals' });
    }

    res.json(goal);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update goal
app.put('/goals/:goalId', authMiddleware, async (req, res) => {
  try {
    const goal = await Goal.findById(req.params.goalId);
    if (!goal) {
      return res.status(404).json({ error: 'Goal not found' });
    }

    // Ensure user owns this goal
    if (goal.userId.toString() !== req.userId) {
      return res.status(403).json({ error: 'Unauthorized: Cannot update other user goals' });
    }

    const updatedGoal = await Goal.findByIdAndUpdate(req.params.goalId, req.body, { new: true });
    res.json({ message: 'Goal updated', goal: updatedGoal });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete goal
app.delete('/goals/:goalId', authMiddleware, async (req, res) => {
  try {
    const goal = await Goal.findById(req.params.goalId);
    if (!goal) {
      return res.status(404).json({ error: 'Goal not found' });
    }

    // Ensure user owns this goal
    if (goal.userId.toString() !== req.userId) {
      return res.status(403).json({ error: 'Unauthorized: Cannot delete other user goals' });
    }

    await Goal.findByIdAndDelete(req.params.goalId);
    res.json({ message: 'Goal deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== HEALTH CHECK ====================

app.get('/health', (req, res) => {
  res.json({ status: 'Server is running' });
});

// ==================== SERVE REACT FRONTEND ====================

//Will remove comments later

/*
const path = require('path');

// Serve static files from React build folder
app.use(express.static(path.join(__dirname, 'client/build')));

// This will serve the React app for any route that doesn't match an API endpoint
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'client/build/index.html'));
});
*/

// ==================== ERROR HANDLING ====================

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});


// ==================== START SERVER ====================

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n🚀 Server running on http://localhost:${PORT}`);
  console.log(`📱 Frontend: http://localhost:${PORT}`);
  console.log(`🔌 API: http://localhost:${PORT}/api\n`);
});