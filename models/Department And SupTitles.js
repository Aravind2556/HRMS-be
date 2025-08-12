const mongoose = require('mongoose');

const DepartmentSubTitleSchema = new mongoose.Schema({
    id: { type: Number, required: true },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'DepartmentModel' },
    title: {
        type: [String],
        default: [],
        validate: {
            validator: function (arr) {
                return arr.every(t => typeof t === 'string' && t.trim() !== '');
            },
            message: 'All titles must be non-empty strings.',
        },
    }
}, {
    timestamps: true
});

module.exports = mongoose.model("DepartmentSubTitle", DepartmentSubTitleSchema);
