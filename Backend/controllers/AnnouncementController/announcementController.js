const Announcement = require('../../modles/Announcement/announcement.js');
const User = require('../../modles/user.js');

// ─── Create announcement (Admin only) ────────────────────────────────────────
async function createAnnouncement(req, res) {
  try {
    const { title, message, content, priority, targetDepartment, department, isPinned } = req.body;
    const finalMessage = message || content;
    const finalDepartment = targetDepartment || (department === 'all' ? null : department) || null;

    if (!title || !finalMessage) {
      return res.status(400).json({ message: 'Title and message are required' });
    }

    const announcement = await Announcement.create({
      title: title.trim(),
      message: finalMessage.trim(),
      priority: priority || 'normal',
      targetDepartment: finalDepartment,
      isPinned: Boolean(isPinned),
      createdBy: req.user._id,
    });

    await announcement.populate('createdBy', 'first_name last_name email user_name');

    res.status(201).json(announcement);
  } catch (error) {
    console.error('Error creating announcement:', error.message);
    res.status(500).json({ message: error.message || 'Server error' });
  }
}

// ─── Get all announcements (all logged-in users) ─────────────────────────────
async function getAllAnnouncements(req, res) {
  try {
    const { department } = req.query;

    // Users see global announcements + announcements for their department
    const filter = {};
    if (req.user.role !== 'admin') {
      filter.$or = [
        { targetDepartment: null },
        { targetDepartment: req.user.department },
      ];
    } else if (department && department !== 'all') {
      filter.$or = [{ targetDepartment: null }, { targetDepartment: department }];
    }

    const announcements = await Announcement.find(filter)
      .populate('createdBy', 'first_name last_name email user_name')
      .sort({ isPinned: -1, createdAt: -1 });

    res.status(200).json(announcements);
  } catch (error) {
    console.error('Error fetching announcements:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
}

// ─── Get announcement by ID ───────────────────────────────────────────────────
async function getAnnouncementById(req, res) {
  try {
    const announcement = await Announcement.findById(req.params.id).populate(
      'createdBy',
      'first_name last_name email user_name'
    );

    if (!announcement) return res.status(404).json({ message: 'Announcement not found' });

    res.status(200).json(announcement);
  } catch (error) {
    console.error('Error fetching announcement:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
}

// ─── Toggle pin announcement (Admin only) ────────────────────────────────────
async function togglePin(req, res) {
  try {
    const announcement = await Announcement.findById(req.params.id);
    if (!announcement) return res.status(404).json({ message: 'Announcement not found' });

    announcement.isPinned = !announcement.isPinned;
    await announcement.save();

    res.status(200).json({ _id: announcement._id, isPinned: announcement.isPinned });
  } catch (error) {
    console.error('Error toggling pin:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
}

// ─── Delete announcement (Admin only) ────────────────────────────────────────
async function deleteAnnouncement(req, res) {
  try {
    const announcement = await Announcement.findByIdAndDelete(req.params.id);
    if (!announcement) return res.status(404).json({ message: 'Announcement not found' });

    res.status(200).json({ message: 'Announcement deleted successfully' });
  } catch (error) {
    console.error('Error deleting announcement:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
}

module.exports = {
  createAnnouncement,
  getAllAnnouncements,
  getAnnouncementById,
  togglePin,
  deleteAnnouncement,
};
