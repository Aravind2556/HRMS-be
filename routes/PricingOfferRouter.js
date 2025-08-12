const Express = require('express')
const pricingOfferModel = require('../models/PricingOffers')
const isAuth = require('../middleware/isAuth')

const PricingRouter = Express.Router()

// POST: Create new pricing offer
PricingRouter.post('/pricing-offer', isAuth, async (req, res) => {
    try {
        const { category, description, price, duration, offerTypes } = req.body;

        // Validation
        if (!category || !description || !price || !duration) {
            return res.status(400).json({ message: "All required fields must be filled." });
        }

        // Create new document
        const newOffer = new PricingOffer({
            category,
            description,
            price,
            duration,
            offerTypes: offerTypes || []  // default empty if not sent
        });

        // Save to DB
        await newOffer.save();

        return res.status(201).json({
            message: "Pricing offer created successfully.",
            data: newOffer
        });

    } catch (err) {
        console.error("Error saving pricing offer:", err);
        return res.status(500).json({ message: "Server error while saving pricing offer." });
    }
});

module.exports = PricingRouter 
