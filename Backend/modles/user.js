const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    first_name: {
      type: String,
      required: true,
      trim: true,
    },
    last_name: {
      type: String,
      required: true,
      trim: true,
    },
    user_name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ['user', 'team_leader', 'admin'],
      default: 'user',
    },
    department: {
      type: String,
      trim: true,
      default: null,
    },
    position: {
      type: String,
      trim: true,
      default: null,
    },
    phone: {
      type: String,
      trim: true,
      default: null,
    },
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isOnline: {
      type: Boolean,
      default: false,
    },
    lastActive: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        const TEN_MINUTES = 10 * 60 * 1000;
        const isRecent = ret.lastActive && (Date.now() - new Date(ret.lastActive).getTime() < TEN_MINUTES);
        ret.isOnline = Boolean(ret.isOnline && isRecent && ret.isActive !== false);
        return ret;
      },
    },
    toObject: {
      virtuals: true,
      transform: (doc, ret) => {
        const TEN_MINUTES = 10 * 60 * 1000;
        const isRecent = ret.lastActive && (Date.now() - new Date(ret.lastActive).getTime() < TEN_MINUTES);
        ret.isOnline = Boolean(ret.isOnline && isRecent && ret.isActive !== false);
        return ret;
      },
    },
  }
);

// Virtual: username
userSchema.virtual('username').get(function () {
  return this.user_name;
});

// Hash password before saving
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Update lastActive on findByIdAndUpdate
userSchema.pre('findOneAndUpdate', function () {
  this.set({ lastActive: new Date() });
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

// Virtual: full name
userSchema.virtual('full_name').get(function () {
  return `${this.first_name} ${this.last_name}`;
});

const User = mongoose.model('User', userSchema);
module.exports = User;