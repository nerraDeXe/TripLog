const express = require('express');
const router = express.Router();

// Packing list templates by season and trip type
const packingTemplates = {
  summer_beach: {
    name: 'Summer Beach',
    items: [
      { category: 'Clothing', items: ['Swimsuit (2-3)', 'Lightweight shirts', 'Shorts (3-4)', 'Sundress', 'Flip-flops', 'Light jacket'] },
      { category: 'Sun Protection', items: ['Sunscreen (SPF 50+)', 'Sunglasses', 'Hat/Cap', 'After-sun lotion'] },
      { category: 'Toiletries', items: ['Sunscreen lip balm', 'Waterproof phone case', 'Aloe vera gel', 'Body lotion'] },
      { category: 'Accessories', items: ['Beach towel', 'Beach bag', 'Snorkel gear (optional)', 'Waterproof watch'] }
    ]
  },
  winter_cold: {
    name: 'Winter Cold Weather',
    items: [
      { category: 'Clothing', items: ['Winter coat', 'Thermal underwear (2-3)', 'Sweaters (2-3)', 'Jeans/warm pants (2-3)', 'Winter boots', 'Wool socks (5-6)'] },
      { category: 'Warm Accessories', items: ['Winter hat', 'Scarf/balaclava', 'Gloves/mittens', 'Thermal glove liners'] },
      { category: 'Toiletries', items: ['Moisturizer (high SPF)', 'Lip balm', 'Hand cream', 'Vaseline for chapped lips'] },
      { category: 'Gear', items: ['Hand warmers', 'Wool blanket', 'Chapstick', 'Lotion for dry skin'] }
    ]
  },
  city_culture: {
    name: 'City Culture',
    items: [
      { category: 'Clothing', items: ['Comfortable walking shoes', 'Smart casual outfit (1-2)', 'Jeans (2)', 'T-shirts (4-5)', 'Light sweater', 'Rain jacket'] },
      { category: 'Day Bag Essentials', items: ['Small backpack/crossbody', 'Reusable water bottle', 'Phone charger', 'Compact umbrella'] },
      { category: 'Tech', items: ['Phone & charger', 'Portable power bank', 'Camera/GoPro (optional)', 'Headphones'] },
      { category: 'Documents', items: ['Passport/ID', 'Travel insurance', 'Hotel confirmations', 'Maps/guides'] }
    ]
  },
  hiking_adventure: {
    name: 'Hiking Adventure',
    items: [
      { category: 'Clothing', items: ['Hiking boots (broken in)', 'Moisture-wicking shirts (3)', 'Hiking pants (1-2)', 'Shorts', 'Thermal layers', 'Rain jacket', 'Hat/cap'] },
      { category: 'Gear', items: ['Hiking backpack (40-50L)', 'Hiking poles', 'Compass/GPS', 'Water bladder (2-3L)', 'Headlamp/flashlight', 'Map'] },
      { category: 'Safety', items: ['First aid kit', 'Blister treatment', 'Sunscreen', 'Insect repellent', 'Multi-tool', 'Emergency whistle'] },
      { category: 'Comfort', items: ['Hiking socks (5-6 pairs)', 'Gaiters', 'Camp pillow', 'Sleep pad', 'Sleeping bag (if camping)'] }
    ]
  },
  business_work: {
    name: 'Business Work Trip',
    items: [
      { category: 'Clothing', items: ['Business suits (1-2)', 'Dress shirts (3-4)', 'Tie/scarf', 'Dress pants', 'Dress shoes', 'Casual backup outfit'] },
      { category: 'Tech', items: ['Laptop & charger', 'Phone & charger', 'Power bank', 'Universal adapter', 'Portable mouse', 'Backup cables'] },
      { category: 'Documents', items: ['Business cards', 'Presentation materials', 'ID/Passport', 'Travel confirmations', 'Notepad/pen'] },
      { category: 'Toiletries', items: ['Professional grooming kit', 'Cologne/perfume', 'Iron/steamer', 'Business shoes polish'] }
    ]
  },
  tropical_exotic: {
    name: 'Tropical Exotic',
    items: [
      { category: 'Clothing', items: ['Lightweight, breathable shirts (5)', 'Shorts (3-4)', 'Sundresses', 'Lightweight pants', 'Sandals', 'Water shoes'] },
      { category: 'Protection', items: ['High SPF sunscreen', 'Hat/wide brim', 'Sunglasses', 'Lightweight long sleeves', 'Bug spray (strong formula)'] },
      { category: 'Health', items: ['Malaria medication (if needed)', 'Anti-diarrhea meds', 'Motion sickness tablets', 'Pain relievers', 'Thermometer'] },
      { category: 'Gear', items: ['Quick-dry towel', 'Lightweight rain jacket', 'Mosquito netting (optional)', 'Waterproof bag'] }
    ]
  },
  ski_snowsports: {
    name: 'Ski & Snowsports',
    items: [
      { category: 'Outerwear', items: ['Ski jacket (waterproof)', 'Thermal pants', 'Base layers (3-4)', 'Fleece jackets (2)', 'Winter gloves', 'Waterproof boots'] },
      { category: 'Accessories', items: ['Ski hat/beanie', 'Balaclava/neck warmer', 'Thermal socks (5-6)', 'Hand warmers', 'Goggles'] },
      { category: 'Gear', items: ['Skis/snowboard (or rent)', 'Helmet', 'Protectors (wrist, knee)', 'Thermal underwear'] },
      { category: 'Health', items: ['High SPF lip balm', 'Aloe vera', 'Pain relievers', 'Blister treatment', 'Muscle rub'] }
    ]
  },
  camping: {
    name: 'Camping',
    items: [
      { category: 'Shelter', items: ['Tent', 'Sleeping bag', 'Sleeping pad', 'Foam mat', 'Tarp'] },
      { category: 'Cooking', items: ['Camping stove', 'Fuel', 'Cookware', 'Utensils', 'Cooler'] },
      { category: 'Clothing', items: ['Warm layers', 'Waterproof jacket', 'Camping boots', 'Thermal socks', 'Hat'] },
      { category: 'Essentials', items: ['Flashlight/headlamp', 'First aid kit', 'Multi-tool', 'Rope/cord', 'Water filtration'] }
    ]
  }
};

// @route   GET /api/packing-templates
// @desc    Get all packing list templates
// @access  Public
router.get('/', (req, res) => {
  try {
    const templates = Object.keys(packingTemplates).map(key => ({
      id: key,
      name: packingTemplates[key].name,
      itemCount: packingTemplates[key].items.reduce((sum, cat) => sum + cat.items.length, 0)
    }));
    res.json(templates);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET /api/packing-templates/:templateId
// @desc    Get specific packing list template
// @access  Public
router.get('/:templateId', (req, res) => {
  try {
    const template = packingTemplates[req.params.templateId];
    if (!template) {
      return res.status(404).json({ message: 'Template not found' });
    }
    res.json({
      id: req.params.templateId,
      name: template.name,
      categories: template.items
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
