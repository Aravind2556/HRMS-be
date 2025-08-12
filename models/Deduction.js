const mongoose = require('mongoose');

const DeductionSchema = new mongoose.Schema({
    id: { type: Number, required: true },
    Deduction: { type: String, required: true }
}, {
    timestamps: true
});

module.exports = mongoose.model("DeductionModel", DeductionSchema);