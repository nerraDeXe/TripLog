const mongoose = require('mongoose');

const TripSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  name: {
    type: String,
    required: true,
  },
  locations: [{
    name: String,
    lat: Number,
    lon: Number
  }],
  startDate: {
    type: Date,
  },
  endDate: {
    type: Date,
  },
  accommodations: [{
    name: String,
    address: String,
    fsq_id: String
  }],
  notes: {
    type: String,
  },
  itinerary: [{
    day: Number,
    date: Date,
    description: String
  }],
  status: {
    type: String,
    enum: ['Upcoming', 'Completed', 'Draft'],
    default: 'Upcoming'
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Trip', TripSchema);
