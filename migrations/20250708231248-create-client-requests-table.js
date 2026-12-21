'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.createTable('client_requests', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      client_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'clients',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      request_type: {
        type: Sequelize.ENUM(
          'technical_visit',
          'maintenance',
          'complaint',
          'periodic_visit'
        ),
        allowNull: false,
      },
      priority: {
        type: Sequelize.ENUM('urgent', 'high', 'medium', 'low'),
        defaultValue: 'medium',
      },
      status: {
        type: Sequelize.ENUM(
          'pending',
          'approved',
          'rejected',
          'in_progress',
          'completed',
          'cancelled'
        ),
        defaultValue: 'pending',
      },
      subject: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      preferred_date: {
        type: Sequelize.DATEONLY,
      },
      preferred_time_from: {
        type: Sequelize.TIME,
      },
      preferred_time_to: {
        type: Sequelize.TIME,
      },
      assigned_technician_id: {
        type: Sequelize.INTEGER,
        references: {
          model: 'technicians',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      assigned_date: {
        type: Sequelize.DATEONLY,
      },
      visit_id: {
        type: Sequelize.INTEGER,
        references: {
          model: 'technical_visits',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      admin_notes: {
        type: Sequelize.TEXT,
      },
      client_phone: {
        type: Sequelize.STRING(20),
      },
      is_emergency: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      estimated_cost: {
        type: Sequelize.DECIMAL(12, 2),
      },
      actual_cost: {
        type: Sequelize.DECIMAL(12, 2),
      },
      completion_date: {
        type: Sequelize.DATE,
      },
      client_satisfaction: {
        type: Sequelize.SMALLINT,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('client_requests', ['client_id'], {
      name: 'client_requests_client_id_idx',
    });
    await queryInterface.addIndex('client_requests', ['status', 'priority'], {
      name: 'client_requests_status_priority_idx',
    });
    await queryInterface.addIndex('client_requests', ['assigned_technician_id'], {
      name: 'client_requests_technician_id_idx',
    });
    await queryInterface.addIndex('client_requests', ['preferred_date'], {
      name: 'client_requests_preferred_date_idx',
    });

    await queryInterface.addConstraint('client_requests', {
      fields: ['client_satisfaction'],
      type: 'check',
      name: 'client_requests_satisfaction_check',
      where: Sequelize.or(
        { client_satisfaction: null },
        { client_satisfaction: { [Sequelize.Op.between]: [1, 5] } }
      ),
    });

    await queryInterface.addConstraint('client_requests', {
      fields: ['estimated_cost'],
      type: 'check',
      name: 'client_requests_estimated_cost_check',
      where: Sequelize.or(
        { estimated_cost: null },
        { estimated_cost: { [Sequelize.Op.gte]: 0 } }
      ),
    });

    await queryInterface.addConstraint('client_requests', {
      fields: ['actual_cost'],
      type: 'check',
      name: 'client_requests_actual_cost_check',
      where: Sequelize.or(
        { actual_cost: null },
        { actual_cost: { [Sequelize.Op.gte]: 0 } }
      ),
    });
  },

  async down (queryInterface) {
    await queryInterface.removeConstraint('client_requests', 'client_requests_actual_cost_check').catch(() => {});
    await queryInterface.removeConstraint('client_requests', 'client_requests_estimated_cost_check').catch(() => {});
    await queryInterface.removeConstraint('client_requests', 'client_requests_satisfaction_check').catch(() => {});
    await queryInterface.removeIndex('client_requests', 'client_requests_preferred_date_idx').catch(() => {});
    await queryInterface.removeIndex('client_requests', 'client_requests_technician_id_idx').catch(() => {});
    await queryInterface.removeIndex('client_requests', 'client_requests_status_priority_idx').catch(() => {});
    await queryInterface.removeIndex('client_requests', 'client_requests_client_id_idx').catch(() => {});
    await queryInterface.dropTable('client_requests');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_client_requests_request_type";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_client_requests_priority";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_client_requests_status";');
  },
};