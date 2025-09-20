const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");
// this to get all client data with associated models like filters that client has, products. from clientContractDetails table
const { ClientContractDetails, Client, Product, Filter } = require("../models");
const factory = require("./handlerFactory");

// this is for clientPotal feature to show client his technical visits
exports.getAllClientContracts = catchAsync(async (req, res, next) => {
    // Fetch all client contracts with associated client, product, and filter details
    const { client_id } = req.query;
    if (!client_id || isNaN(client_id)) {
        return next(new AppError("Invalid client ID", 400));
    }
    const client = await Client.findByPk(client_id);
    if (!client) {
        return next(new AppError("No client found with that ID", 404));
    }

    // Fetch contracts for the specified client
    const contracts = await ClientContractDetails.findAll({
        include: [
            { model: Client, attributes: ['name', 'phone', 'address',] },
            { model: Product, attributes: ['name', 'warranty_months',] },
            { model: Filter, attributes: ['name', 'maintenance_interval_days',] },
        ],
        order: [['registration_date', 'DESC']],
    });

    res.status(200).json({
        status: "success",
        results: contracts.length,
        data: contracts,
    });
});

// const { TechnicalVisit, Client, Filter, Technician, VisitDetail, User, Product } = require("../models");
// const factory = require("./handlerFactory");
// const technicalServices = require("../services/technicalVisitDetails.service");


// exports.getAllTechnicalVisitsForClientPortal = catchAsync(async (req, res, next) => {
//     const clientId = req.params.clientId;

//     // Validate clientId
//     if (!clientId || isNaN(clientId)) {
//         return next(new AppError("Invalid client ID", 400));
//     }

//     const visits = await TechnicalVisit.findAll({
//         where: { client_id: clientId },
//         include: [
//             { model: Client, attributes: ['name', 'cardNumber', 'phone', 'address',] },
//             { model: Filter, attributes: { exclude: ["purchase_price"] } },
//             { model: Product, attributes: ['name', 'warranty_months',] },
//             { model: Technician, attributes: ["id", "name", "phone",] },
//             { model: VisitDetail },
//             {
//                 model: User,
//                 as: "ResponsibleEmployee",
//                 attributes: ["id", "full_name", "phone"],
//             },
//             { model: User, as: "CreatedBy", attributes: ["id", "full_name", "phone"] },
//         ],
//         order: [['visit_date', 'DESC']],
//     });

//     res.status(200).json({
//         status: "success",
//         results: visits.length,
//         data: visits,
//     });
// });