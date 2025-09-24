
const catchAsync = (fn) => {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
};

module.exports = catchAsync;


module.exports = fn => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};