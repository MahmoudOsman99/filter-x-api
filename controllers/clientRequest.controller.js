
const { ClientRequest,  Client, Technician, TechnicalVisit } = require("../models");
const factory = require("./handlerFactory");

exports.getAllClientRequests = factory.getAll(ClientRequest, [
  { model: Client },
  { model: Technician, attributes: ['id', 'name', 'phone'] },
  { model: TechnicalVisit },
]);
exports.getClientRequest = factory.getOne(ClientRequest, [
  { model: Client },
  { model: Technician, attributes: ['id', 'name', 'phone']},
  { model: TechnicalVisit },
]);
exports.createClientRequest = factory.createOne(ClientRequest);
exports.updateClientRequest = factory.updateOne(ClientRequest);
exports.deleteClientRequest = factory.deleteOne(ClientRequest);


