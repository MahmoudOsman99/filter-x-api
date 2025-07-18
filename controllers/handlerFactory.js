const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");
const { Op } = require("sequelize");

exports.deleteOne = (Model) =>
  catchAsync(async (req, res, next) => {
    const doc = await Model.destroy({
      where: { id: req.params.id },
    });

    if (!doc) {
      return next(new AppError("No document found with that ID", 404));
    }

    res.status(204).json({
      status: "success",
      data: null,
    });
  });

exports.updateOne = (Model) =>
  catchAsync(async (req, res, next) => {
    const [updatedRows] = await Model.update(req.body, {
      where: { id: req.params.id },
      returning: true, // For PostgreSQL, not directly supported by MySQL update
    });

    if (updatedRows === 0) {
      return next(new AppError("No document found with that ID", 404));
    }

    const updatedDoc = await Model.findByPk(req.params.id);

    res.status(200).json({
      status: "success",
      data: {
        data: updatedDoc,
      },
    });
  });

exports.createOne = (Model) =>
  catchAsync(async (req, res, next) => {
    const newDoc = await Model.create(req.body);

    res.status(201).json({
      status: "success",
      data: {
        data: newDoc,
      },
    });
  });

exports.getOne = (Model, popOptions) =>
  catchAsync(async (req, res, next) => {
    let query = Model.findByPk(req.params.id);
    if (popOptions) query = query.include(popOptions);
    const doc = await query;

    if (!doc) {
      return next(new AppError("No document found with that ID", 404));
    }

    res.status(200).json({
      status: "success",
      data: {
        data: doc,
      },
    });
  });

exports.getAll = (Model, popOptions) =>
  catchAsync(async (req, res, next) => {
    // Filtering
    const queryObj = { ...req.query };
    const excludedFields = ["page", "sort", "limit", "fields"];
    excludedFields.forEach((el) => delete queryObj[el]);

    let filter = {};
    for (const key in queryObj) {
      if (queryObj.hasOwnProperty(key)) {
        // Handle basic filtering for exact matches
        filter[key] = queryObj[key];
      }
    }

    // Advanced filtering (e.g., gt, gte, lt, lte)
    let queryStr = JSON.stringify(queryObj);
    queryStr = queryStr.replace(/\b(gte|gt|lte|lt)\b/g, (match) => `$${match}`);
    const parsedQuery = JSON.parse(queryStr);

    for (const key in parsedQuery) {
      if (parsedQuery.hasOwnProperty(key) && typeof parsedQuery[key] === "object") {
        for (const operator in parsedQuery[key]) {
          if (parsedQuery[key].hasOwnProperty(operator)) {
            filter[key] = { [Op[operator.replace('$', '')]]: parsedQuery[key][operator] };
          }
        }
      }
    }

    let query = { where: filter };

    // Sorting
    if (req.query.sort) {
      const sortBy = req.query.sort.split(",").map(field => {
        if (field.startsWith("-")) {
          return [field.substring(1), "DESC"];
        } else {
          return [field, "ASC"];
        }
      });
      query.order = sortBy;
    } else {
      query.order = [["created_at", "DESC"]];
    }

    // Field limiting
    if (req.query.fields) {
      const fields = req.query.fields.split(",").map(field => field.trim());
      query.attributes = fields;
    }

    // Pagination
    const page = req.query.page * 1 || 1;
    const limit = req.query.limit * 1 || 100;
    const offset = (page - 1) * limit;
    query.limit = limit;
    query.offset = offset;

    if (popOptions) query.include = popOptions;

    const docs = await Model.findAndCountAll(query);

    res.status(200).json({
      status: "success",
      results: docs.count,
      data: {
        data: docs.rows,
      },
    });
  });


