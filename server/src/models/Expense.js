import mongoose from 'mongoose';

const shareSchema = new mongoose.Schema({
  member: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
  },
  amountPaise: {
    type: Number,
    required: true,
    validate: {
      validator: Number.isSafeInteger,
      message: 'Share amount must be a safe integer number of paise',
    },
    min: [0, 'Share amount cannot be negative'],
  },
}, { _id: false });

const expenseSchema = new mongoose.Schema({
  group: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Group',
    required: true,
    index: true,
  },
  description: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 240,
  },
  amountPaise: {
    type: Number,
    required: true,
    min: [1, 'Amount must be greater than zero'],
    validate: {
      validator: Number.isSafeInteger,
      message: 'Amount must be a safe integer number of paise',
    },
  },
  paidBy: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
  },
  splitType: {
    type: String,
    enum: ['equal', 'exact'],
    required: true,
  },
  shares: {
    type: [shareSchema],
    required: true,
    validate: {
      validator: (shares) => shares.length > 0,
      message: 'An expense must have at least one share',
    },
  },
  date: {
    type: Date,
    default: Date.now,
  },
});

expenseSchema.index({ group: 1, date: -1 });
expenseSchema.pre('validate', function validateShares() {
  if (this.shares.reduce((total, share) => total + share.amountPaise, 0) !== this.amountPaise) {
    this.invalidate('shares', 'Share amounts must sum to the expense amount');
  }
});

export default mongoose.model('Expense', expenseSchema);
