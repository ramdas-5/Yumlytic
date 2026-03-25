const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middleware/auth');
const SavedRecipe = require('../models/SavedRecipe');

const MEALDB_BASE_URL = 'https://www.themealdb.com/api/json/v1/1';

// Proxy: Search by name or ingredient
router.get('/recipes/search', async (req, res) => {
    try {
        const query = req.query.q || '';
        const byIngredient = req.query.type === 'ingredient';
        
        let url = `${MEALDB_BASE_URL}/search.php?s=${query}`;
        if (byIngredient) {
            url = `${MEALDB_BASE_URL}/filter.php?i=${query}`;
        }
        
        // Node 18+ has built-in fetch
        const response = await fetch(url);
        const data = await response.json();
        
        res.json({ meals: data.meals || [] });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch recipes' });
    }
});

// Proxy: Lookup by ID
router.get('/recipes/lookup/:id', async (req, res) => {
    try {
        const id = req.params.id;
        const response = await fetch(`${MEALDB_BASE_URL}/lookup.php?i=${id}`);
        const data = await response.json();
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch recipe details' });
    }
});

// Proxy: Lookup random
router.get('/recipes/random', async (req, res) => {
    try {
        const response = await fetch(`${MEALDB_BASE_URL}/random.php`);
        const data = await response.json();
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch random recipe' });
    }
});

// Get saved recipes (Auth required)
router.get('/saved', isAuthenticated, async (req, res) => {
    try {
        const savedRecipes = await SavedRecipe.find({ user: req.session.userId }).sort({ createdAt: -1 });
        res.json(savedRecipes);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch saved recipes' });
    }
});

// Save a recipe (Auth required)
router.post('/saved', isAuthenticated, async (req, res) => {
    try {
        const { recipeId, name, image, category, instructions, ingredients } = req.body;
        
        // Prevent duplicate saves
        const existing = await SavedRecipe.findOne({ user: req.session.userId, recipeId });
        if (existing) {
            return res.status(400).json({ error: 'Recipe already saved' });
        }

        const newSavedRecipe = new SavedRecipe({
            user: req.session.userId,
            recipeId,
            name,
            image,
            category,
            instructions,
            ingredients
        });

        await newSavedRecipe.save();
        res.status(201).json(newSavedRecipe);
    } catch (error) {
        res.status(500).json({ error: 'Failed to save recipe' });
    }
});

// Remove a saved recipe (Auth required)
router.delete('/saved/:id', isAuthenticated, async (req, res) => {
    try {
        const recipeId = req.params.id;
        await SavedRecipe.findOneAndDelete({ user: req.session.userId, recipeId });
        res.json({ message: 'Recipe removed' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to remove saved recipe' });
    }
});

module.exports = router;
