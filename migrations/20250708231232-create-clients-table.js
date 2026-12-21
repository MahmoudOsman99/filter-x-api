'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.createTable('clients', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      user_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      name: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      card_number: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      client_grade: {
        type: Sequelize.STRING(200),
      },
      phone: {
        type: Sequelize.STRING(20),
        allowNull: false,
      },
      phone2: {
        type: Sequelize.STRING(20),
      },
      address: {
        type: Sequelize.TEXT,
      },
      longitude: {
        type: Sequelize.DECIMAL(10, 7),
        comment: 'Longitude coordinate',
      },
      latitude: {
        type: Sequelize.DECIMAL(10, 7),
        comment: 'Latitude coordinate',
      },
      location: {
        type: Sequelize.TEXT,
      },
      governorate_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'governorates',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      is_internal: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      notes: {
        type: Sequelize.TEXT,
      },
      client_secret_code: {
        type: Sequelize.STRING(10),
      },
      is_active_for_visits: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      registration_date: {
        type: Sequelize.DATEONLY,
      },
      last_visit_date: {
        type: Sequelize.DATEONLY,
      },
      next_maintenance_date: {
        type: Sequelize.DATEONLY,
      },
      total_purchases: {
        type: Sequelize.DECIMAL(15, 2),
        defaultValue: 0,
      },
      client_type: {
        type: Sequelize.ENUM('individual', 'company'),
        defaultValue: 'individual',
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
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.dropTable('clients');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_clients_client_type";');
  },
};