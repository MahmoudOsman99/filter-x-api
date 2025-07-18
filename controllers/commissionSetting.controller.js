
const { CommissionSetting } = require("../models");
const factory = require("./handlerFactory");

exports.getAllCommissionSettings = factory.getAll(CommissionSetting);
exports.getCommissionSetting = factory.getOne(CommissionSetting);
exports.createCommissionSetting = factory.createOne(CommissionSetting);
exports.updateCommissionSetting = factory.updateOne(CommissionSetting);
exports.deleteCommissionSetting = factory.deleteOne(CommissionSetting);


