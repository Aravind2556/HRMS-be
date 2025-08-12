const mongoose = require('mongoose')

const ReJoinReasonSchema = new mongoose.Schema({
  id: { type: Number, required: true },
    reJoinReason: { type: String, required: true }
}, {
  timestamps: true
});

module.exports = mongoose.model("rejoinReason", ReJoinReasonSchema)