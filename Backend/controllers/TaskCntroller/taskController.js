const Task = require('../../modles/Task/task.js');
const User = require('../../modles/user.js');
const Group = require('../../modles/Group/group.js');

// ─── Create task (Admin: any member | Team Leader: own group members only) ────
async function createTask(req, res) {
  try {
    const { title, description, assignedTo, assignee, dueDate, due_date, priority, group } = req.body;
    const finalAssignee = assignedTo || assignee;
    const finalDueDate = dueDate || due_date || null;

    if (!title || !description) {
      return res.status(400).json({ message: 'Title and description are required' });
    }

    // Team leader scope check — can only assign to their own group members
    if (req.user.role === 'team_leader' && finalAssignee) {
      const targetUser = await User.findById(finalAssignee).select('group');
      if (!targetUser) return res.status(404).json({ message: 'Assignee not found' });

      const leaderGroupId = req.user.group?.toString();
      const assigneeGroupId = targetUser.group?.toString();

      if (!leaderGroupId || leaderGroupId !== assigneeGroupId) {
        return res
          .status(403)
          .json({ message: 'You can only assign tasks to members of your own group' });
      }
    }

    const task = await Task.create({
      title,
      description,
      assignedTo: finalAssignee || null,
      assignedBy: req.user._id,
      dueDate: finalDueDate,
      priority: priority || 'medium',
      group: group || req.user.group || null,
    });

    await task.populate([
      { path: 'assignedTo', select: 'first_name last_name email department' },
      { path: 'assignedBy', select: 'first_name last_name email' },
      { path: 'group', select: 'name department' },
    ]);

    res.status(201).json(task);
  } catch (error) {
    console.error('Error creating task:', error.message);
    res.status(500).json({ message: error.message || 'Server error' });
  }
}

// ─── Get all tasks (Admin: all | Team Leader: group | User: own) ──────────────
async function getAllTasks(req, res) {
  try {
    const { status, priority } = req.query;
    let filter = {};

    if (req.user.role === 'admin') {
      // Admin sees everything
    } else if (req.user.role === 'team_leader') {
      // Team leader sees tasks for their group members or their group
      if (req.user.group) {
        const groupMembers = await User.find({ group: req.user.group }).select('_id');
        const memberIds = groupMembers.map((m) => m._id);
        filter.$or = [
          { assignedTo: { $in: memberIds } },
          { group: req.user.group },
          { assignedBy: req.user._id },
        ];
      } else {
        filter.$or = [{ assignedTo: req.user._id }, { assignedBy: req.user._id }];
      }
    } else {
      // Regular user sees their tasks
      filter.assignedTo = req.user._id;
    }

    if (status) filter.status = status;
    if (priority) filter.priority = priority;

    const tasks = await Task.find(filter)
      .populate('assignedTo', 'first_name last_name email department')
      .populate('assignedBy', 'first_name last_name email')
      .populate('group', 'name department')
      .sort({ createdAt: -1 });

    res.status(200).json(tasks);
  } catch (error) {
    console.error('Error fetching tasks:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
}

// ─── Get task by ID ───────────────────────────────────────────────────────────
async function getTaskById(req, res) {
  try {
    const task = await Task.findById(req.params.id)
      .populate('assignedTo', 'first_name last_name email department')
      .populate('assignedBy', 'first_name last_name email')
      .populate('group', 'name department');

    if (!task) return res.status(404).json({ message: 'Task not found' });

    const isOwner = task.assignedTo && task.assignedTo._id.toString() === req.user._id.toString();
    if (req.user.role === 'user' && !isOwner) {
      return res.status(403).json({ message: 'You cannot view this task' });
    }

    res.status(200).json(task);
  } catch (error) {
    console.error('Error fetching task:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
}

// ─── Update task (Admin: any field | Others: status only on own tasks) ────────
async function updateTaskById(req, res) {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const isOwner = task.assignedTo && task.assignedTo.toString() === req.user._id.toString();

    if (req.user.role === 'admin') {
      // Admin can update any field
      const fields = ['title', 'description', 'priority', 'status', 'group'];
      fields.forEach((f) => {
        if (req.body[f] !== undefined) task[f] = req.body[f];
      });
      if (req.body.assignedTo !== undefined || req.body.assignee !== undefined) {
        task.assignedTo = req.body.assignedTo || req.body.assignee || null;
      }
      if (req.body.dueDate !== undefined || req.body.due_date !== undefined) {
        task.dueDate = req.body.dueDate || req.body.due_date || null;
      }
    } else if (req.user.role === 'team_leader') {
      if (req.body.status) {
        task.status = req.body.status;
      }
      if (req.body.assignedTo || req.body.assignee) {
        task.assignedTo = req.body.assignedTo || req.body.assignee;
      }
    } else {
      // Regular user can update status on their own task
      if (!isOwner) return res.status(403).json({ message: 'You cannot update this task' });
      if (req.body.status) {
        task.status = req.body.status;
      }
    }

    await task.save();
    await task.populate([
      { path: 'assignedTo', select: 'first_name last_name email department' },
      { path: 'assignedBy', select: 'first_name last_name email' },
      { path: 'group', select: 'name department' },
    ]);

    res.status(200).json(task);
  } catch (error) {
    console.error('Error updating task:', error.message);
    res.status(500).json({ message: error.message || 'Server error' });
  }
}

// ─── Delete task (Admin only) ─────────────────────────────────────────────────
async function deleteTaskById(req, res) {
  try {
    const deletedTask = await Task.findByIdAndDelete(req.params.id);
    if (!deletedTask) return res.status(404).json({ message: 'Task not found' });

    res.status(200).json({ message: 'Task deleted successfully' });
  } catch (error) {
    console.error('Error deleting task:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { createTask, getAllTasks, getTaskById, updateTaskById, deleteTaskById };