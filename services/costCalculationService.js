exports.calculateTotalVisitCostForChangedItems = function(visitDetails) {
  if (!visitDetails || !Array.isArray(visitDetails)) return 0;

  // Debugging: Log the visitDetails to see its structure

  // Total cost calculation must be unit price * quantity for each item

  console.log("Total Cost for changed items:", visitDetails.reduce((sum, item) => {
    let price = Number(item.unit_price) || 0;
    let quantity = Number(item.quantity) || 0;
    return sum + (price * quantity);
  }, 0));
  

  // Return the total cost
    return visitDetails.reduce((sum, item) => {
    let price = Number(item.unit_price) || 0;
    let quantity = Number(item.quantity) || 0;
    return sum + (price * quantity);
  }, 0);

//   return visitDetails.reduce((sum, item) => {
//     let price = Number(item.total_price) || 0;
//     return sum + price;
//   }, 0);
};