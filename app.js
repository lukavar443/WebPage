const express = require('express');
const session = require('express-session');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const User = require('./models/User');
const { requireAuth } = require('./middleware/auth');

const app = express();
const port = 3030;

// MongoDB connection
mongoose.connect('mongodb://localhost:27017/complex-app', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});
const db = mongoose.connection;
db.on('error', console.error.bind(console, 'MongoDB connection error:'));
db.once('open', () => console.log('Connected to MongoDB'));

// Middleware
app.set('view engine', 'ejs');
app.set('views', './views');
app.use(bodyParser.urlencoded({ extended: true }));
app.use(
  session({
    secret: 'secret-key',
    resave: false,
    saveUninitialized: false,
  })
);

// Middleware to make user available in templates
app.use((req, res, next) => {
  res.locals.user = req.session.user;
  next();
});

// Routes
app.get('/', (req, res) => {
  res.render('layout', { body: '<h1>Welcome to the Complex App</h1>' });
});

app.get('/register', (req, res) => {
  res.render('register', { message: null });
});

app.post('/register', async (req, res) => {
  const { username, password } = req.body;
  
  // Validate credentials using User model method
  const validation = await User.validateCredentials(username, password);
  if (!validation.valid) {
    return res.render('register', { message: validation.error });
  }

  // Check if user already exists using User model method
  if (await User.userExists(username)) {
    return res.render('register', { message: 'Username already exists' });
  }

  // Hash password using User model method
  const hashedPassword = await User.hashPassword(password);
  const newUser = new User({ username, password: hashedPassword });
  await newUser.save();
  res.redirect('/login');
});

app.get('/login', (req, res) => {
  res.render('login', { message: null });
});

app.post('/login', async (req, res) => {
  const { username, password } = req.body;

  const user = await User.findOne({ username });
  if (!user || !(await user.comparePassword(password))) {
    return res.render('login', { message: 'Invalid username or password' });
  }

  req.session.user = user;
  res.redirect('/dashboard');
});

app.get('/dashboard', requireAuth, (req, res) => {
  res.render('dashboard', { username: req.session.user.username });
});

app.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/');
});

// Error handling
app.use((req, res) => {
  res.status(404).render('error', { message: 'Page not found' });
});

// Start the server
app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});