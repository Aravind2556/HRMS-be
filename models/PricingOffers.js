const mongoose = require('mongoose');

const pricingOfferSchema = new mongoose.Schema({
    category: { type: String, required: true, trim: true},
    description: {  type: String,  required: true,  trim: true },
    price: { type: Number, required: true },
    duration: { type: String, enum: ['monthly', 'yearly'], default: 'monthly'},
    offerTypes: { type: [String], default: []}
}, {
    timestamps: true
});

module.exports = mongoose.model("PricingOffer", pricingOfferSchema);
