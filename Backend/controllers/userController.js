const User = require('../modles/user.js');
const Group = require('../modles/Group/group.js');
const bcrypt = require('bcryptjs');

// ─── Create a new user (admin only) ──────────────────────────────────────────
async function createUser(req, res) {
  try {
    const { first_name, last_name, user_name, username, email, password, role, department, position, phone } =
      req.body;

    // Accept either user_name or username from the frontend
    const finalUsername = (user_name || username || '').trim();

    if (!first_name || !last_name || !finalUsername || !email || !password) {
      return res.status(400).json({ message: 'Please provide all required fields (first name, last name, username, email, password)' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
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

    const newUser = await User.create({
      first_name: first_name.trim(),
      last_name: last_name.trim(),
      user_name: finalUsername.toLowerCase(),
      email: email.toLowerCase().trim(),
      password,
      role: role || 'user',
      department: department?.trim() || null,
      position: position?.trim() || null,
      phone: phone?.trim() || null,
      group: req.body.group || null,
    });

    // If a group was specified, add the user to that group's members list
    if (req.body.group) {
      await Group.findByIdAndUpdate(req.body.group, { $addToSet: { members: newUser._id } });
    }

    const userResponse = newUser.toObject();
    delete userResponse.password;
    res.status(201).json(userResponse);
  } catch (error) {
    console.error('Error creating user:', error.message);
    if (error.code === 11000) {
      return res.status(409).json({ message: 'Email or username already exists' });
    }
    res.status(500).json({ message: error.message || 'Server error' });
  }
}

// ─── Get all users with filtering ────────────────────────────────────────────
async function getAllUsers(req, res) {
  try {
    const { department, role, isActive, search } = req.query;

    const filter = {};
    if (department) filter.department = department;
    if (role) filter.role = role;
    if (isActive !== undefined) filter.isActive = isActive === 'true';
    if (search) {
      const regex = new RegExp(search, 'i');
      filter.$or = [
        { first_name: regex },
        { last_name: regex },
        { user_name: regex },
        { email: regex },
      ];
    }

    const users = await User.find(filter)
      .select('-password')
      .populate('group', 'name department')
      .sort({ createdAt: -1 });

    res.status(200).json(users);
  } catch (error) {
    console.error('Error fetching users:', error.message);
    res.status(500).json({ message: error.message || 'Server error' });
  }
}

// ─── Get user by ID ───────────────────────────────────────────────────────────
async function getUserById(req, res) {
  try {
    const user = await User.findById(req.params.id)
      .select('-password')
      .populate('group', 'name department teamLeader');

    if (!user) return res.status(404).json({ message: 'User not found' });

    res.status(200).json(user);
  } catch (error) {
    console.error('Error fetching user:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
}

// ─── Get user by username ─────────────────────────────────────────────────────
async function getUserByUsername(req, res) {
  try {
    const user = await User.findOne({ user_name: req.params.username })
      .select('-password')
      .populate('group', 'name department');

    if (!user) return res.status(404).json({ message: 'User not found' });

    res.status(200).json(user);
  } catch (error) {
    console.error('Error fetching user:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
}

// ─── Update user by ID (including optional password change) ──────────────────
async function updateUserById(req, res) {
  try {
    const allowedFields = [
      'first_name', 'last_name', 'user_name', 'username',
      'email', 'role', 'department', 'position', 'phone', 'isActive', 'group',
    ];
    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        if (field === 'username') {
          updates.user_name = req.body.username;
        } else {
          updates[field] = req.body[field];
        }
      }
    });

    // Handle password change separately — must be hashed via the model pre-save hook
    const newPassword = req.body.password;
    if (newPassword) {
      if (newPassword.length < 6) {
        return res.status(400).json({ message: 'Password must be at least 6 characters' });
      }
      // Hash the password manually so findByIdAndUpdate triggers it
      const salt = await bcrypt.genSalt(10);
      updates.password = await bcrypt.hash(newPassword, salt);
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: 'No valid fields to update' });
    }

    // If group is being changed, sync Group.members on both sides
    if (updates.group !== undefined) {
      const existingUser = await User.findById(req.params.id).select('group');
      const oldGroupId = existingUser?.group?.toString();
      const newGroupId = updates.group ? updates.group.toString() : null;

      if (oldGroupId && oldGroupId !== newGroupId) {
        // Remove from old group
        await Group.findByIdAndUpdate(oldGroupId, { $pull: { members: req.params.id } });
      }
      if (newGroupId && newGroupId !== oldGroupId) {
        // Add to new group
        await Group.findByIdAndUpdate(newGroupId, { $addToSet: { members: req.params.id } });
      }
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('-password').populate('group', 'name department');

    if (!updatedUser) return res.status(404).json({ message: 'User not found' });

    res.status(200).json(updatedUser);
  } catch (error) {
    console.error('Error updating user:', error.message);
    if (error.code === 11000) {
      return res.status(409).json({ message: 'Email or username already exists' });
    }
    res.status(500).json({ message: error.message || 'Server error' });
  }
}

// ─── Toggle user active status ────────────────────────────────────────────────
async function toggleUserActive(req, res) {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.isActive = !user.isActive;
    if (!user.isActive) {
      user.isOnline = false;
    }
    await user.save({ validateBeforeSave: false });

    res.status(200).json({ _id: user._id, isActive: user.isActive, isOnline: user.isOnline });
  } catch (error) {
    console.error('Error toggling user active status:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
}

// ─── Delete user by ID ────────────────────────────────────────────────────────
async function deleteUserById(req, res) {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Remove from any groups they were part of
    await Group.updateMany({ members: req.params.id }, { $pull: { members: req.params.id } });

    res.status(200).json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Error deleting user:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
}

// ─── Get all distinct departments ─────────────────────────────────────────────
async function getAllDepartments(req, res) {
  try {
    const departments = await User.distinct('department', { department: { $ne: null } });
    res.status(200).json(departments.sort());
  } catch (error) {
    console.error('Error fetching departments:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
}

module.exports = {
  createUser,
  getAllUsers,
  getUserById,
  getUserByUsername,
  updateUserById,
  toggleUserActive,
  deleteUserById,
  getAllDepartments,
};
