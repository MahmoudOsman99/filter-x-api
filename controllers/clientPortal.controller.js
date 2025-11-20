const { Client, Filter, Product, Installment, TechnicalVisit, ClientRequest, VisitRating, User, InstallmentPayment, Technician, VisitDetail } = require("../models");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");
const ClientContractDetails = require("../models/clientContract.model");
const notificationService = require("../services/notificationService");

exports.getClientProfile = catchAsync(async (req, res, next) => {
  const user_id = req.user.id;
  try {
    const client = await Client.findOne({
      where: { user_id: user_id },
    });

    if (!client) {
      return next(new AppError("Client profile not found.", 404));
    }

    // Validate user_id
    if (!user_id || isNaN(user_id)) {
      return next(new AppError("Invalid client ID", 400));
    }
    const clientContractDetails = await ClientContractDetails.findAll({
      where: { client_id: client.id },
      include: [
        { model: Client, attributes: ['name', 'cardNumber', 'phone', 'phone2', 'governorate_id', 'client_grade', 'address',] },
        { model: Product, attributes: ['name', "category", 'warranty_months',] },
        { model: Filter, attributes: ['name', 'is_ro', 'stages_count', "warranty_in_months", "installation_date", "notes", "country_of_origin"] },
      ],
      order: [['registration_date', 'DESC']],
    });
    // if (!clientContractDetails) {
    //   return next(new AppError("No client contract details found with that ID CP", 404));
    // }



    res.status(200).json({
      status: "success",
      data: {
        client: clientContractDetails,
      },
    });

  } catch (error) {
    return next(new AppError("An error occurred while fetching client profile.", 500));
  }
});

exports.getClientFilters = catchAsync(async (req, res, next) => {
  const user_id = req.user.id;
  // Validate user_id
  if (!user_id || isNaN(user_id)) {
    return next(new AppError("Invalid client ID", 400));
  }
  const client = await Client.findOne({
    where: {
      user_id: user_id
    }
  });
  if (!client) {
    return next(new AppError("Client profile not found.", 404));
  }

  const clientContractDetails = await ClientContractDetails.findAll({
    where: { client_id: client.id },
    include: [
      { model: Filter, attributes: ['name', 'is_ro', 'stages_count', "warranty_in_months", "installation_date", "notes", "country_of_origin"] },
    ],
    order: [['registration_date', 'ASC']],
  });

  if (!clientContractDetails || clientContractDetails.length === 0) {
    return next(new AppError("No client contract details found for this client.", 404));
  }

  // Extract filters from clientContractDetails
  const filters = clientContractDetails.map(detail => detail.Filter).filter(filter => filter !== null);

  res.status(200).json({
    status: "success",
    results: filters.length,
    data: {
      filters: filters,
    },
  });



  // const { client_id } = req.params;
  // if (!client_id || isNaN(client_id)) {
  //   return next(new AppError("Invalid client ID", 400));
  // }
  // const clientContractDetails = ClientContractDetails.findAll({
  //   where: { client_id: client_id },
  // });
  // if (!clientContractDetails) {
  //   return next(new AppError("No client contract details found with that ID CP", 404));
  // }

  // const client = await Client.findOne({
  //   where: { user_id: client_id },
  // });

  // if (!client) {
  //   return next(new AppError("Client profile not found.", 404));
  // }

  // const filters = await Filter.findAll({
  //   where: { client_id: clientContractDetails.filter_id },
  // });

  // res.status(200).json({
  //   status: "success",
  //   results: filters.length,
  //   data: filters,
  // });

});

exports.getClientInstallments = catchAsync(async (req, res, next) => {
  // Validate user_id
  if (!req.user || !req.user.id) {
    return next(new AppError("Invalid user ID", 400));
  }

  // Find the client based on the authenticated user
  const client = await Client.findOne({
    where: { user_id: req.user.id },
  });

  if (!client) {
    return next(new AppError("Client profile not found.", 404));
  }

  const installments = await Installment.findAll({
    where: { client_id: client.id },
    include: [{
      model: InstallmentPayment,
      include: [{ model: Technician, attributes: ["id", "name",] }],
      attributes: ['payment_amount', 'payment_date', 'payment_method', "reference_number", 'notes',],
    },
    ],
    order: [['id', 'ASC']],
  });

  res.status(200).json({
    status: "success",
    results: installments.length,
    data: {
      installments,
    },
  });
});

exports.getClientTechnicalVisits = catchAsync(async (req, res, next) => {
  // check user is authenticated
  if (!req.user || !req.user.id) {
    return next(new AppError("Invalid user ID", 400));
  }

  // Find the client based on the authenticated user
  const client = await Client.findOne({
    where: { user_id: req.user.id },
  });

  if (!client) {
    return next(new AppError("Client profile not found.", 404));
  }
  // create pagination
  let page = parseInt(req.query.page) || 1;
  let limit = parseInt(req.query.limit) || 10;
  let offset = (page - 1) * limit;

  const visits = await TechnicalVisit.findAll({
    where: { client_id: client.id },
    include: [
      { model: User, as: "ResponsibleEmployee", attributes: ['full_name'] },
      { model: Technician, attributes: ['name'] },
      { model: VisitRating, attributes: ['overall_rating', 'client_comments'] },
    ],
    order: [['id', 'DESC']],
    limit: limit,
    offset: offset,
  });

  const totalVisits = await TechnicalVisit.count({
    where: { client_id: client.id },
  });

  res.status(200).json({
    status: "success",
    page,
    limit,
    totalVisits,
    totalPages: Math.ceil(totalVisits / limit),
    results: visits.length,
    data: {
      visits,
    },
  });
});

exports.getClientTechnicalVisitById = catchAsync(async (req, res, next) => {
  const { visitId } = req.params;
  if (!visitId || isNaN(visitId)) {
    return next(new AppError("Invalid visit ID", 400));
  }

  // Find the client based on the authenticated user
  const client = await Client.findOne({
    where: { user_id: req.user.id },
  });


  // Find technical visits for the client
  const visits = await TechnicalVisit.findAll({
    where: { client_id: client.id },
    include: [
      { model: User, as: "ResponsibleEmployee", attributes: ['full_name'] },
      { model: Technician, attributes: ['name'] },
      { model: VisitRating, attributes: ['overall_rating', 'client_comments'] },
      { model: VisitDetail, }
    ],
  });

  res.status(200).json({
    status: "success",
    results: visits.length,
    data: {
      visits,
    },
  });
});

exports.createClientRequest = catchAsync(async (req, res, next) => {
  const client = await Client.findOne({
    where: { user_id: req.user.id },
  });

  if (!client) {
    return next(new AppError("client profile not found.", 404));
  }

  const { request_type, subject, description, preferred_date, preferred_time_from, preferred_time_to, is_emergency } = req.body;

  if (!request_type || !subject || !description) {
    return next(new AppError("Please provide all required fields for the request.", 400));
  }

  const newRequest = await ClientRequest.create({
    client_id: client.id,
    request_type,
    subject,
    description,
    preferred_date,
    preferred_time_from,
    preferred_time_to,
    is_emergency,
    client_phone: client.phone, // Auto-fill client phone
  });

  res.status(201).json({
    status: "success",
    data: {
      request: newRequest,
    },
  });
});

exports.getClientRequests = catchAsync(async (req, res, next) => {
  const client = await Client.findOne({
    where: { user_id: req.user.id },
  });

  if (!client) {
    return next(new AppError("client profile not found.", 404));
  }

  const requests = await ClientRequest.findAndCountAll({
    where: { client_id: client.id },
  });

  res.status(200).json({
    status: "success",
    results: requests.count,
    data: {
      requests: requests.rows,
    },
  });
});

exports.rateTechnicalVisit = catchAsync(async (req, res, next) => {
  const { visitId } = req.params;
  const { overall_rating, punctuality_rating, professionalism_rating, work_quality_rating, communication_rating, client_comments, would_recommend, is_anonymous } = req.body;
  if (!overall_rating || overall_rating < 1 || overall_rating > 5) {
    return next(new AppError("Overall rating is required and must be between 1 and 5.", 400));
  }
  if (punctuality_rating && (punctuality_rating < 1 || punctuality_rating > 5)) {
    return next(new AppError("Punctuality rating must be between 1 and 5.", 400));
  }
  if (professionalism_rating && (professionalism_rating < 1 || professionalism_rating > 5)) {
    return next(new AppError("Professionalism rating must be between 1 and 5.", 400));
  }
  if (work_quality_rating && (work_quality_rating < 1 || work_quality_rating > 5)) {
    return next(new AppError("Work quality rating must be between 1 and 5.", 400));
  }
  if (communication_rating && (communication_rating < 1 || communication_rating > 5)) {
    return next(new AppError("Communication rating must be between 1 and 5.", 400));
  }

  // Find the client based on the authenticated user

  const client = await Client.findOne({
    where: { user_id: req.user.id },
  });

  if (!client) {
    return next(new AppError("client profile not found.", 404));
  }

  const visit = await TechnicalVisit.findByPk(visitId);

  if (!visit || visit.client_id !== client.id) {
    return next(new AppError("Technical visit not found or does not belong to this client.", 404));
  }

  const existingRating = await VisitRating.findOne({ where: { visit_id: visitId } });
  if (existingRating) {
    return next(new AppError("This visit has already been rated.", 400));
  }
  // create notification for technician about new rating
  notificationService.sendNewRatingNotificationToTechnician(visit.technician_id, visit.id);
  // create a notification for an admin user about new rating
  notificationService.sendNewRatingNotificationToAdmin(visit.id);

  const newRating = await VisitRating.create({
    visit_id: visit.id,
    client_id: client.id,
    technician_id: visit.technician_id,
    overall_rating,
    punctuality_rating,
    professionalism_rating,
    work_quality_rating,
    communication_rating,
    client_comments,
    would_recommend,
    is_anonymous,
  });

  res.status(201).json({
    status: "success",
    data: {
      rating: newRating,
    },
  });
});



// Update client location
exports.updateClientLocation = catchAsync(async (req, res, next) => {
  // check user is authenticated
  if (!req.user || !req.user.id) {
    return next(new AppError("Invalid user ID", 400));
  }

  const { latitude, longitude } = req.body;

  if (latitude === undefined || longitude === undefined) {
    return next(new AppError("Please provide both latitude and longitude.", 400));
  }
  if (isNaN(latitude) || isNaN(longitude)) {
    return next(new AppError("Latitude and longitude must be valid numbers.", 400));
  }

  // Find the client based on the authenticated user
  const client = await Client.findOne({
    where: { user_id: req.user.id },
  });

  if (!client) {
    return next(new AppError("Client profile not found.", 404));
  }

  client.latitude = latitude;
  client.longitude = longitude;
  await client.save();

  res.status(200).json({
    status: "success",
    data: {
      client,
    },
  });
});
