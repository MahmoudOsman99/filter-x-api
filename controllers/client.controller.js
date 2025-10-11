
const { Client, Governorate, Filter, Product } = require("../models");
const factory = require("./handlerFactory");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");
const ClientContractDetails = require("../models/clientContract.model");

exports.getAllClients = factory.getAll(Client, [{ model: Governorate }, { model: ClientContractDetails, include: [{ model: Filter, exclude: ['purchase_price'] }, { model: Product, exclude: ['purchase_price'] }] }]);
exports.getClient = factory.getOne(Client, [{ model: Governorate }, { model: ClientContractDetails, include: [{ model: Filter, exclude: ['purchase_price'] }, { model: Product, exclude: ['purchase_price'] }] }]);
exports.createClient = factory.createOne(Client);
exports.updateClient = factory.updateOne(Client);
exports.deleteClient = factory.deleteOne(Client);

// this for easy access to client area
exports.updateClientLocation = catchAsync(async (req, res, next) => {
    const { latitude, longitude } = req.body;
    if (!latitude || !longitude) {
        return next(new AppError("Please provide latitude and longitude", 400));
    }
    const client = await Client.findByPk(req.params.id);
    if (!client) {
        return next(new AppError("Client not found", 404));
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