const mongoose = require('mongoose')

const LeavingReasonSchema = new mongoose.Schema({
  id: { type: Number, required: true },
    leavingReason: { type: String, required: true }
}, {
  timestamps: true
});

module.exports = mongoose.model("leavingReason", LeavingReasonSchema)