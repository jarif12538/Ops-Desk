const Group = require('../../modles/Group/group.js');
const User = require('../../modles/user.js');

// ─── Create group (Admin only) ────────────────────────────────────────────────
async function createGroup(req, res) {
  try {
    const { name, department, description } = req.body;

    if (!name || !department) {
      return res.status(400).json({ message: 'Group name and department are required' });
    }

    const exists = await Group.findOne({ name: name.trim() });
    if (exists) return res.status(409).json({ message: 'A group with this name already exists' });

    const group = await Group.create({ name: name.trim(), department, description });
    res.status(201).json(group);
  } catch (error) {
    console.error('Error creating group:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
}

// ─── Get all groups ───────────────────────────────────────────────────────────
async function getAllGroups(req, res) {
  try {
    const { department } = req.query;
    const filter = {};
    if (department) filter.department = department;

    const groups = await Group.find(filter)
      .populate('teamLeader', 'first_name last_name email isOnline lastActive position')
      .populate('members', 'first_name last_name email role department isActive isOnline lastActive')
      .sort({ createdAt: -1 });

    res.status(200).json(groups);
  } catch (error) {
    console.error('Error fetching groups:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
}

// ─── Get group by ID ──────────────────────────────────────────────────────────
async function getGroupById(req, res) {
  try {
    const group = await Group.findById(req.params.id)
      .populate('teamLeader', 'first_name last_name email position')
      .populate('members', 'first_name last_name email role department isActive lastActive');

    if (!group) return res.status(404).json({ message: 'Group not found' });

    res.status(200).json(group);
  } catch (error) {
    console.error('Error fetching group:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
}

// ─── Update group (Admin only) ────────────────────────────────────────────────
async function updateGroup(req, res) {
  try {
    const allowedFields = ['name', 'department', 'description', 'isActive'];
    const updates = Object.fromEntries(
      allowedFields
        .filter((f) => req.body[f] !== undefined)
        .map((f) => [f, req.body[f]])
    );

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: 'No valid fields to update' });
    }

    const group = await Group.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    )
      .populate('teamLeader', 'first_name last_name email')
      .populate('members', 'first_name last_name email');

    if (!group) return res.status(404).json({ message: 'Group not found' });

    res.status(200).json(group);
  } catch (error) {
    console.error('Error updating group:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
}

// ─── Assign team leader (Admin only) ─────────────────────────────────────────
async function assignTeamLeader(req, res) {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ message: 'userId is required' });

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ message: 'Group not found' });

    // Remove team_leader role from previous leader if any
    if (group.teamLeader && group.teamLeader.toString() !== userId) {
      await User.findByIdAndUpdate(group.teamLeader, { role: 'user' });
    }

    // Promote new leader
    user.role = 'team_leader';
    user.group = group._id;
    await user.save({ validateBeforeSave: false });

    // Ensure the leader is also in the group's member list
    if (!group.members.map((m) => m.toString()).includes(userId)) {
      group.members.push(userId);
    }
    group.teamLeader = userId;
    await group.save();

    const updatedGroup = await Group.findById(group._id)
      .populate('teamLeader', 'first_name last_name email role')
      .populate('members', 'first_name last_name email role');

    res.status(200).json(updatedGroup);
  } catch (error) {
    console.error('Error assigning team leader:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
}

// ─── Add member to group (Admin only) ────────────────────────────────────────
async function addMember(req, res) {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ message: 'userId is required' });

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ message: 'Group not found' });

    if (group.members.map((m) => m.toString()).includes(userId)) {
      return res.status(409).json({ message: 'User is already a member of this group' });
    }

    // Remove from old group if applicable
    if (user.group) {
      await Group.findByIdAndUpdate(user.group, { $pull: { members: userId } });
    }

    group.members.push(userId);
    await group.save();

    user.group = group._id;
    await user.save({ validateBeforeSave: false });

    const updatedGroup = await Group.findById(group._id)
      .populate('teamLeader', 'first_name last_name email')
      .populate('members', 'first_name last_name email role isActive');

    res.status(200).json(updatedGroup);
  } catch (error) {
    console.error('Error adding member:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
}

// ─── Remove member from group (Admin only) ───────────────────────────────────
async function removeMember(req, res) {
  try {
    const { userId } = req.params;

    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ message: 'Group not found' });

    if (!group.members.map((m) => m.toString()).includes(userId)) {
      return res.status(404).json({ message: 'User is not a member of this group' });
    }

    group.members = group.members.filter((m) => m.toString() !== userId);

    // Unset team leader if they're being removed
    if (group.teamLeader && group.teamLeader.toString() === userId) {
      group.teamLeader = null;
      await User.findByIdAndUpdate(userId, { role: 'user' });
    }

    await group.save();
    await User.findByIdAndUpdate(userId, { group: null });

    res.status(200).json({ message: 'Member removed from group', groupId: group._id });
  } catch (error) {
    console.error('Error removing member:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
}

// ─── Delete group (Admin only) ────────────────────────────────────────────────
async function deleteGroup(req, res) {
  try {
    const group = await Group.findByIdAndDelete(req.params.id);
    if (!group) return res.status(404).json({ message: 'Group not found' });

    // Unlink all members from the group
    await User.updateMany({ group: req.params.id }, { $set: { group: null } });
    // Demote team leader
    if (group.teamLeader) {
      await User.findByIdAndUpdate(group.teamLeader, { role: 'user' });
    }

    res.status(200).json({ message: 'Group deleted successfully' });
  } catch (error) {
    console.error('Error deleting group:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
}

module.exports = {
  createGroup,
  getAllGroups,
  getGroupById,
  updateGroup,
  assignTeamLeader,
  addMember,
  removeMember,
  deleteGroup,
};
