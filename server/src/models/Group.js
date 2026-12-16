import mongoose from 'mongoose';

const memberSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 80,
  },
});

const groupSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 120,
  },
  members: {
    type: [memberSchema],
    required: true,
    validate: [
      {
        validator: (members) => members.length >= 2 && members.length <= 20,
        message: 'A group must have between 2 and 20 members',
      },
      {
        validator: (members) => {
          const names = members.map(({ name }) => name.toLocaleLowerCase());
          return new Set(names).size === names.length;
        },
        message: 'Member names must be unique within a group',
      },
    ],
  },
}, { timestamps: { createdAt: true, updatedAt: false } });

export default mongoose.model('Group', groupSchema);
