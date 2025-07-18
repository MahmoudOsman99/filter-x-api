
const { DailyAssignment, TechnicalVisit, Installment, Customer, Technician, TechnicianDailySummary } = require("../models");
const AppError = require("../utils/appError");
const catchAsync = require("../utils/catchAsync");
const { Op } = require("sequelize");

// Function to create daily assignments for technicians
exports.createDailyAssignments = catchAsync(async (date = new Date()) => {
  // This is a placeholder. Real logic would involve:
  // 1. Identifying pending customer requests that need technical visits.
  // 2. Identifying overdue installments that need collection.
  // 3. Assigning these tasks to available technicians.
  // 4. Creating DailyAssignment records.

  console.log(`Creating daily assignments for ${date.toDateString()}`);

  // Example: Find pending customer requests and create assignments
  const pendingRequests = await Customer.findAll({
    where: { next_maintenance_date: { [Op.lte]: date } },
  });

  for (const customer of pendingRequests) {
    // Assign to a technician (simplified for example)
    const technician = await Technician.findOne(); // Get any technician
    if (technician) {
      await DailyAssignment.create({
        technician_id: technician.id,
        assignment_date: date,
        assignment_type: "technical_visit",
        customer_id: customer.id,
        priority: "high",
        notes: `Periodic maintenance for customer ${customer.full_name}`,
        created_by: 1, // Assuming an admin user creates these
      });
      console.log(`Created assignment for customer ${customer.full_name}`);
    }
  }

  // You would also handle overdue installments here
});

// Function to generate daily summaries for technicians
exports.generateTechnicianDailySummary = catchAsync(async (date = new Date()) => {
  const technicians = await Technician.findAll();

  for (const technician of technicians) {
    const assignments = await DailyAssignment.findAll({
      where: {
        technician_id: technician.id,
        assignment_date: date,
      },
    });

    let completedAssignments = 0;
    let postponedAssignments = 0;
    let cancelledAssignments = 0;
    let totalCollected = 0;
    let totalCommission = 0;
    let installmentCollections = 0;
    let technicalVisits = 0;

    for (const assignment of assignments) {
      if (assignment.status === "completed") {
        completedAssignments++;
        totalCollected += assignment.collected_amount;
        totalCommission += assignment.commission_amount;
        if (assignment.assignment_type === "installment_collection") {
          installmentCollections++;
        } else if (assignment.assignment_type === "technical_visit" || assignment.assignment_type === "maintenance") {
          technicalVisits++;
        }
      } else if (assignment.status === "postponed") {
        postponedAssignments++;
      } else if (assignment.status === "cancelled") {
        cancelledAssignments++;
      }
    }

    // Calculate average rating for visits completed by this technician on this day
    const visitRatings = await TechnicalVisit.findAll({
      where: {
        technician_id: technician.id,
        visit_date: date,
        status: "completed",
      },
      include: [{ model: Customer, attributes: [] }],
      attributes: [
        [sequelize.fn("AVG", sequelize.col("customer_rating")), "averageRating"],
      ],
      raw: true,
    });

    const averageRating = visitRatings[0] ? parseFloat(visitRatings[0].averageRating) : null;

    await TechnicianDailySummary.upsert({
      technician_id: technician.id,
      summary_date: date,
      total_assignments: assignments.length,
      completed_assignments: completedAssignments,
      postponed_assignments: postponedAssignments,
      cancelled_assignments: cancelledAssignments,
      total_collected: totalCollected,
      total_commission: totalCommission,
      installment_collections: installmentCollections,
      technical_visits: technicalVisits,
      average_rating: averageRating,
    });

    console.log(`Generated daily summary for technician ${technician.id} on ${date.toDateString()}`);
  }
});

// Function to check for upcoming maintenance and create requests
exports.checkUpcomingMaintenance = catchAsync(async () => {
  const today = new Date();
  const upcomingDate = new Date();
  upcomingDate.setDate(today.getDate() + 7); // Check for maintenance in next 7 days

  const customersDueForMaintenance = await Customer.findAll({
    where: {
      next_maintenance_date: { [Op.between]: [today, upcomingDate] },
    },
  });

  for (const customer of customersDueForMaintenance) {
    // Check if a request already exists for this customer and date range
    const existingRequest = await CustomerRequest.findOne({
      where: {
        customer_id: customer.id,
        request_type: "periodic_visit",
        status: { [Op.in]: ["pending", "approved", "in_progress"] },
        preferred_date: { [Op.between]: [today, upcomingDate] },
      },
    });

    if (!existingRequest) {
      await CustomerRequest.create({
        customer_id: customer.id,
        request_type: "periodic_visit",
        priority: "medium",
        subject: "صيانة دورية قادمة",
        description: `يرجى جدولة زيارة صيانة دورية لفلتر العميل ${customer.full_name}. تاريخ الصيانة القادم المتوقع: ${customer.next_maintenance_date.toDateString()}`,
        preferred_date: customer.next_maintenance_date,
        customer_phone: customer.phone,
      });
      console.log(`Created periodic maintenance request for customer ${customer.full_name}`);
    }
  }
});


