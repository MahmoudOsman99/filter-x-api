
const { Governorate } = require("../models");
const factory = require("./handlerFactory");
const catchAsync = require("../utils/catchAsync");

// Simple test function
exports.getAllGovernoratesSimple = catchAsync(async (req, res, next) => {
  const governorates = await Governorate.findAll();
  
  res.status(200).json({
    status: "success",
    results: governorates.length,
    data: {
      governorates,
    },
  });
});

exports.getAllGovernorates = factory.getAll(Governorate);
exports.getGovernorate = factory.getOne(Governorate);
exports.createGovernorate = factory.createOne(Governorate);
exports.updateGovernorate = factory.updateOne(Governorate);
exports.deleteGovernorate = factory.deleteOne(Governorate);


