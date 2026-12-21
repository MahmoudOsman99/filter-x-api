
const roles = {
  ADMIN: "admin",
  MANAGER: "manager",
  EMPLOYEE: "employee",
  TECHNICIAN: "technician",
  CLIENT: "client",
};

const permissions = {
  admin: ["manage_users", "manage_roles", "manage_all_data", "view_all_reports", "configure_system", "manage_client_contracts", "manage_products", "manage_filters"],
  manager: ["manage_employees", "manage_technicians", "view_reports", "manage_sales", "manage_installments", "manage_clients", "manage_visits", "manage_client_contracts", "view_daily_assignments"],
  employee: ["manage_clients", "manage_visits", "manage_invoices", "view_basic_reports", "view_daily_assignments"],
  technician: ["view_daily_assignments", "update_visit_status", "record_visit_details", "view_commissions"],
  client: ["view_own_visits", "rate_visits", "view_own_installments", "request_service"],
};

module.exports = { roles, permissions };


