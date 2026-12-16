import mongoose from 'mongoose';

const settlementSchema = new mongoose.Schema({
  group: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Group',
    required: true,
    index: true,
  },
  from: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
  },
  to: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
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
  date: {
    type: Date,
    default: Date.now,
  },
});

settlementSchema.index({ group: 1, date: -1 });
settlementSchema.pre('validate', function validateParties() {
  if (this.from?.equals(this.to)) {
    this.invalidate('to', 'Settlement sender and receiver must be different members');
  }
});

export default mongoose.model('Settlement', settlementSchema);
