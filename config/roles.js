
const roles = {
  ADMIN: "admin",
  MANAGER: "manager",
  EMPLOYEE: "employee",
  TECHNICIAN: "technician",
  CUSTOMER: "customer",
};

const permissions = {
  admin: ["manage_users", "manage_roles", "manage_all_data", "view_all_reports"],
  manager: ["manage_employees", "manage_technicians", "view_reports", "manage_sales", "manage_installments"],
  employee: ["manage_customers", "manage_visits", "manage_invoices", "view_basic_reports"],
  technician: ["view_daily_assignments", "update_visit_status", "record_visit_details", "view_commissions"],
  customer: ["view_own_visits", "rate_visits", "view_own_installments", "request_service"],
};

module.exports = { roles, permissions };


