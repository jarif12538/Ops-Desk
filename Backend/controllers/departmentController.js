const Department = require('../modles/Department/department.js');
const User = require('../modles/user.js');

// ─── Get all departments ───────────────────────────────────────────────────────
async function getAllDepartments(req, res) {
  try {
    const departments = await Department.find({})
      .populate('createdBy', 'first_name last_name email')
      .sort({ name: 1 });
    res.status(200).json(departments);
  } catch (error) {
    console.error('Error fetching departments:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
}

// ─── Get a single department by ID ────────────────────────────────────────────
async function getDepartmentById(req, res) {
  try {
    const department = await Department.findById(req.params.id)
      .populate('createdBy', 'first_name last_name email');
    if (!department) return res.status(404).json({ message: 'Department not found' });
    res.status(200).json(department);
  } catch (error) {
    console.error('Error fetching department:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
}

// ─── Create a new department ──────────────────────────────────────────────────
async function createDepartment(req, res) {
  try {
    const { name, description } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Department name is required' });
    }

    const existing = await Department.findOne({ name: { $regex: `^${name.trim()}$`, $options: 'i' } });
    if (existing) {
      return res.status(409).json({ message: 'A department with this name already exists' });
    }

    const department = await Department.create({
      name: name.trim(),
      description: description?.trim() || '',
      createdBy: req.user?._id || null,
    });

    res.status(201).json(department);
  } catch (error) {
    console.error('Error creating department:', error.message);
    if (error.code === 11000) {
      return res.status(409).json({ message: 'A department with this name already exists' });
    }
    res.status(500).json({ message: 'Server error' });
  }
}

// ─── Update a department ──────────────────────────────────────────────────────
async function updateDepartment(req, res) {
  try {
    const { name, description } = req.body;
    const updates = {};
    if (name !== undefined) updates.name = name.trim();
    if (description !== undefined) updates.description = description.trim();

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: 'No valid fields to update' });
    }

    // If renaming, update all users in the old department
    if (updates.name) {
      const oldDept = await Department.findById(req.params.id);
      if (oldDept && oldDept.name !== updates.name) {
        await User.updateMany({ department: oldDept.name }, { $set: { department: updates.name } });
      }
    }

    const department = await Department.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!department) return res.status(404).json({ message: 'Department not found' });
    res.status(200).json(department);
  } catch (error) {
    console.error('Error updating department:', error.message);
    if (error.code === 11000) {
      return res.status(409).json({ message: 'A department with this name already exists' });
    }
    res.status(500).json({ message: 'Server error' });
  }
}

// ─── Delete a department ──────────────────────────────────────────────────────
async function deleteDepartment(req, res) {
  try {
    const department = await Department.findByIdAndDelete(req.params.id);
    if (!department) return res.status(404).json({ message: 'Department not found' });

    // Clear department field from all users in this department
    await User.updateMany({ department: department.name }, { $set: { department: null } });

    res.status(200).json({ message: 'Department deleted successfully' });
  } catch (error) {
    console.error('Error deleting department:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
}

module.exports = {
  getAllDepartments,
  getDepartmentById,
  createDepartment,
  updateDepartment,
  deleteDepartment,
};
