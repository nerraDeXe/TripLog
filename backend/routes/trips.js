const express = require('express');
  const router = express.Router();
const auth = require('../middleware/auth');
const Trip = require('../models/Trip');
const { getRouteDistance, getMultiLocationRoute } = require('../services/routingService');

// @route   GET /api/trips
// @desc    Get all trips for logged in user
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const trips = await Trip.find({ userId: req.user.id }).sort({ startDate: 1 });
    res.json(trips);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET /api/user/favorites
// @desc    Get all favorites from all trips for the user
// @access  Private
router.get('/user/favorites', auth, async (req, res) => {
  try {
    const trips = await Trip.find({ userId: req.user.id });
    const allFavorites = [];
    
    trips.forEach(trip => {
      if (trip.favorites && trip.favorites.length > 0) {
        trip.favorites.forEach(favorite => {
          allFavorites.push({
            ...favorite.toObject ? favorite.toObject() : favorite,
            tripId: trip._id,
            tripName: trip.name
          });
        });
      }
    });
    
    res.json(allFavorites);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});


// @route   GET /api/trips/:id
// @desc    Get single trip by ID
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id);
    if (!trip) return res.status(404).json({ message: 'Trip not found' });
    if (trip.userId.toString() !== req.user.id) return res.status(401).json({ message: 'Not authorized' });
    res.json(trip);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   POST /api/trips
// @desc    Create a trip
// @access  Private
router.post('/', auth, async (req, res) => {
  try {
    const newTrip = new Trip({
      ...req.body,
      userId: req.user.id
    });

    const trip = await newTrip.save();
    res.json(trip);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   PUT /api/trips/:id
// @desc    Update a trip
// @access  Private
router.put('/:id', auth, async (req, res) => {
  try {
    let trip = await Trip.findById(req.params.id);

    if (!trip) return res.status(404).json({ message: 'Trip not found' });

    // Make sure user owns the trip
    if (trip.userId.toString() !== req.user.id) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    trip = await Trip.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true }
    );

    res.json(trip);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   DELETE /api/trips/:id
// @desc    Delete a trip
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  try {
    let trip = await Trip.findById(req.params.id);

    if (!trip) return res.status(404).json({ message: 'Trip not found' });

    // Make sure user owns the trip
    if (trip.userId.toString() !== req.user.id) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    await Trip.findByIdAndDelete(req.params.id);

    res.json({ message: 'Trip removed' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   POST /api/trips/:id/favorites
// @desc    Add a favorite location to trip
// @access  Private
router.post('/:id/favorites', auth, async (req, res) => {
  try {
    const { placeId, name, lat, lon, category } = req.body;
    let trip = await Trip.findById(req.params.id);

    if (!trip) return res.status(404).json({ message: 'Trip not found' });
    if (trip.userId.toString() !== req.user.id) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    // Check if already favorited
    const exists = trip.favorites.some(fav => fav.placeId === placeId);
    if (exists) {
      return res.status(400).json({ message: 'Already in favorites' });
    }

    trip.favorites.push({ placeId, name, lat, lon, category });
    trip = await trip.save();
    res.json(trip);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET /api/trips/:id/favorites
// @desc    Get all favorites for a trip
// @access  Private
router.get('/:id/favorites', auth, async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id);

    if (!trip) return res.status(404).json({ message: 'Trip not found' });
    if (trip.userId.toString() !== req.user.id) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    res.json(trip.favorites || []);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   DELETE /api/trips/:id/favorites/:placeId
// @desc    Remove favorite location from trip
// @access  Private
router.delete('/:id/favorites/:placeId', auth, async (req, res) => {
  try {
    let trip = await Trip.findById(req.params.id);

    if (!trip) return res.status(404).json({ message: 'Trip not found' });
    if (trip.userId.toString() !== req.user.id) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    trip.favorites = trip.favorites.filter(fav => fav.placeId !== req.params.placeId);
    trip = await trip.save();
    res.json(trip);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET /api/trips/distance/calculate
// @desc    Calculate actual route distance between two coordinates using OSRM
// @access  Public
// Query: ?fromLat=X&fromLon=Y&toLat=X&toLon=Y
router.get('/distance/calculate', async (req, res) => {
  try {
    const { fromLat, fromLon, toLat, toLon } = req.query;
    if (!fromLat || !fromLon || !toLat || !toLon) {
      return res.status(400).json({ message: 'Missing coordinates' });
    }

    const fLat = parseFloat(fromLat);
    const fLon = parseFloat(fromLon);
    const tLat = parseFloat(toLat);
    const tLon = parseFloat(toLon);

    const routeData = await getRouteDistance(fLat, fLon, tLat, tLon);
    
    if (!routeData) {
      return res.status(500).json({ message: 'Unable to calculate route' });
    }

    res.json({
      distance: {
        km: routeData.distanceKm,
        miles: routeData.distanceMiles,
        meters: routeData.distanceMeters,
        estimatedDrivingTime: routeData.durationHuman || `${routeData.durationMinutes}m`,
        geometry: routeData.geometry
      }
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET /api/trips/:id/route
// @desc    Get full routed path for a trip (multi-leg) and totals
// @access  Private
router.get('/:id/route', auth, async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id);
    if (!trip) return res.status(404).json({ message: 'Trip not found' });
    if (trip.userId.toString() !== req.user.id) return res.status(401).json({ message: 'Not authorized' });

    const locations = trip.locations || [];
    const segments = await getMultiLocationRoute(locations);

    // Totals
    const totalMeters = segments.reduce((sum, s) => sum + (s.distanceMeters || 0), 0);
    const totalSeconds = segments.reduce((sum, s) => sum + (s.durationSeconds || 0), 0);
    const totalKm = (totalMeters / 1000).toFixed(2);
    const totalMiles = ((totalMeters / 1000) * 0.621371).toFixed(2);
    const totalHours = Math.floor(totalSeconds / 3600);
    const totalMinutes = Math.round((totalSeconds % 3600) / 60);

    res.json({
      segments,
      totals: {
        meters: totalMeters,
        km: totalKm,
        miles: totalMiles,
        durationSeconds: totalSeconds,
        human: `${totalHours}h ${totalMinutes}m`
      }
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
