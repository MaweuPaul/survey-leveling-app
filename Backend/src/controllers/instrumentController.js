// Get all instruments (with filtering options)
getAllInstruments: async (req, res, next) => {
  try {
    const { type, status, company, search, page = 1, limit = 10 } = req.query;

    // Build filter object
    const filter = {};

    // Debug user info
    console.log('User making request:', {
      id: req.user.id,
      role: req.user.role,
      company: req.user.company
    });

    // Only show instruments created by the current user or users from the same company
    if (req.user.role !== 'admin') {
      if (req.user.role === 'surveyor') {
        filter.company = req.user.company;
        console.log('Applying surveyor filter by company:', req.user.company);
      } else {
        filter.createdBy = req.user.id;
        console.log('Applying filter by creator ID:', req.user.id);
      }
    } else {
      console.log('Admin user - no filters applied');
    }

    // Add filters if provided
    if (type) filter.type = type;
    if (status) filter.status = status;
    if (company) filter.company = company;

    // Search functionality
    if (search) {
      const searchRegex = new RegExp(search, 'i');
      filter.$or = [
        { serialNumber: searchRegex },
        { manufacturer: searchRegex },
        { model: searchRegex },
        { company: searchRegex },
      ];
    }

    console.log('Final filter:', JSON.stringify(filter, null, 2));

    // Check if there are any instruments in the collection at all
    const totalInDb = await InstrumentDetails.countDocuments({});
    console.log('Total instruments in DB (no filters):', totalInDb);

    // Calculate pagination
    const skip = (page - 1) * limit;

    // Execute query with pagination
    const instruments = await InstrumentDetails.find(filter)
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate('createdBy', 'firstName lastName email');

    console.log('Found instruments count:', instruments.length);
    
    // If no instruments found, let's check the first few instruments to see why they don't match
    if (instruments.length === 0 && totalInDb > 0) {
      const sampleInstruments = await InstrumentDetails.find({}).limit(3).lean();
      console.log('Sample instruments in DB:', JSON.stringify(sampleInstruments, null, 2));
    }

    // Get total count for pagination
    const total = await InstrumentDetails.countDocuments(filter);

    res.status(200).json({
      success: true,
      data: {
        instruments,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (err) {
    console.error('Error fetching instruments:', err);
    next(createError(500, 'Failed to fetch instruments'));
  }
}, 