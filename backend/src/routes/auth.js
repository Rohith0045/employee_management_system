const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getDbo } = require('../models/database');

const SECRET = process.env.SECRET;
const TOKEN_MAX_AGE = 12 * 60 * 60 * 1000;
const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  maxAge: TOKEN_MAX_AGE,
};

if (process.env.NODE_ENV === 'production') {
  cookieOptions.secure = true;
}

function createToken(payload) {
  return jwt.sign(payload, SECRET, { expiresIn: '12h' });
}

function authResponse(user) {
  return {
    id: user._id.toHexString(),
    email: user.email,
    name: user.name,
  };
}

router.post('/signup', async (req, res, next) => {
  try {
    const { email, password, name } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({ status: false, message: 'Email, password, and name are required' });
    }

    const dbo = await getDbo();
    const existing = await dbo.collection('admins').findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(400).json({ status: false, message: 'Admin user already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await dbo.collection('admins').insertOne({
      email: email.toLowerCase().trim(),
      name: name.trim(),
      passwordHash: hashedPassword,
      createdAt: new Date(),
    });

    const token = createToken({ userId: result.insertedId.toHexString() });
    res.cookie('token', token, cookieOptions);
    return res.status(201).json({ status: true, message: 'Admin registered successfully', data: authResponse({ _id: result.insertedId, email, name }) });
  } catch (error) {
    next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ status: false, message: 'Email and password are required' });
    }

    const dbo = await getDbo();
    const user = await dbo.collection('admins').findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ status: false, message: 'Invalid email or password' });
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatches) {
      return res.status(401).json({ status: false, message: 'Invalid email or password' });
    }

    const token = createToken({ userId: user._id.toHexString() });
    res.cookie('token', token, cookieOptions);
    return res.status(200).json({ status: true, message: 'Login successful', data: authResponse(user) });
  } catch (error) {
    next(error);
  }
});

router.post('/logout', async (req, res) => {
  res.clearCookie('token', cookieOptions);
  return res.status(200).json({ status: true, message: 'Logout successful' });
});

module.exports = router;
