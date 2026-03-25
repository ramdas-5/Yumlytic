const mongoose = require('mongoose');

const savedRecipeSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    recipeId: {
        type: String,
        required: true
    },
    name: {
        type: String,
        required: true
    },
    image: {
        type: String
    },
    category: {
        type: String
    },
    instructions: {
        type: String
    },
    ingredients: [{
        name: String,
        measure: String
    }]
}, { timestamps: true });

module.exports = mongoose.model('SavedRecipe', savedRecipeSchema);
