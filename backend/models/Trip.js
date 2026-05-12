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
    lon: Number,
    photo: String,
    fsq_id: String,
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
  checklist: [{
    text: String,
    completed: Boolean
  }],
  itinerary: [{
    day: Number,
    date: Date,
    description: String,
    places: [{
      name: String,
      lat: Number,
      lon: Number,
      fsq_id: String
    }]
  }],
  status: {
    type: String,
    enum: ['Upcoming', 'Completed', 'Draft'],
    default: 'Upcoming'
  },
  favorites: [{
    placeId: String,
    name: String,
    lat: Number,
    lon: Number,
    category: String,
    addedAt: {
      type: Date,
      default: Date.now
    }
  }],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Trip', TripSchema);
