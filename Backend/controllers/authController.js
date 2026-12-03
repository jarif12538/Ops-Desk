const User = require('../modles/user.js');
const generateToken = require('../utils/generateToken.js');

function userResponse(user, token) {
  return {
    token,
    user: {
      _id: user._id,
      first_name: user.first_name,
      last_name: user.last_name,
      username: user.user_name,
      user_name: user.user_name,
      email: user.email,
      role: user.role,
      department: user.department,
      position: user.position,
      phone: user.phone,
      group: user.group,
      isActive: user.isActive,
      isOnline: user.isOnline,
      lastActive: user.lastActive,
    },
  };
}

async function registerUser(req, res) {
  try {
    const { first_name, last_name, user_name, username, email, password } = req.body;
    const finalUsername = user_name || username;

    if (!first_name || !last_name || !finalUsername || !email || !password) {
      return res.status(400).json({ message: 'Please provide all required fields' });
    }

    const existingUser = await User.findOne({
      $or: [
        { email: email.toLowerCase() },
        { user_name: finalUsername.toLowerCase() },
      ],
    });
    if (existingUser) {
      return res.status(409).json({ message: 'Email or username already exists' });
    }

    const newUser = new User({
      first_name,
      last_name,
      user_name: finalUsername,
      email,
      password,
      isOnline: true,
      lastActive: new Date(),
    });
    await newUser.save();

    const token = generateToken(newUser._id, newUser.role);
    res.status(201).json(userResponse(newUser, token));
  } catch (error) {
    console.error('Error registering user:', error.message);
    res.status(500).json({ message: error.message || 'Server error' });
  }
}

async function loginUser(req, res) {
  try {
    const { email, password, username, user_name } = req.body;
    const identifier = email || username || user_name;

    if (!identifier || !password) {
      return res.status(400).json({ message: 'Please provide email/username and password' });
    }

    const existingUser = await User.findOne({
      $or: [
        { email: identifier.toLowerCase() },
        { user_name: identifier.toLowerCase() },
      ],
    });

    if (!existingUser) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    if (existingUser.isActive === false) {
      return res.status(403).json({ message: 'This account has been deactivated. Please contact an administrator.' });
    }

    const isPasswordMatch = await existingUser.matchPassword(password);
    if (!isPasswordMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Update lastActive timestamp and mark online
    existingUser.lastActive = new Date();
    existingUser.isOnline = true;
    await existingUser.save();

    const token = generateToken(existingUser._id, existingUser.role);
    res.status(200).json(userResponse(existingUser, token));
  } catch (error) {
    console.error('Error logging in user:', error.message);
    res.status(500).json({ message: error.message || 'Server error' });
  }
}

async function logoutUser(req, res) {
  try {
    if (req.user) {
      await User.findByIdAndUpdate(req.user._id, {
        isOnline: false,
        lastActive: new Date(),
      });
    }
    res.status(200).json({ message: 'Logged out successfully' });
  } catch (error) {
    console.error('Error logging out user:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
}

async function heartbeat(req, res) {
  try {
    if (req.user) {
      await User.findByIdAndUpdate(req.user._id, {
        isOnline: true,
        lastActive: new Date(),
      });
    }
    res.status(200).json({ status: 'ok', isOnline: true });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { registerUser, loginUser, logoutUser, heartbeat };