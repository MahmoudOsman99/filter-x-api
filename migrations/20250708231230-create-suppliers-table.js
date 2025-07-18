
'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.createTable('suppliers', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      name: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      company_name: {
        type: Sequelize.STRING(200),
      },
      contact_person: {
        type: Sequelize.STRING(150),
      },
      phone: {
        type: Sequelize.STRING(20),
      },
      phone2: {
        type: Sequelize.STRING(20),
      },
      email: {
        type: Sequelize.STRING(150),
      },
      address: {
        type: Sequelize.TEXT,
      },
      governorate_id: {
        type: Sequelize.INTEGER,
        references: {
          model: 'governorates',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      tax_number: {
        type: Sequelize.STRING(50),
      },
      commercial_register: {
        type: Sequelize.STRING(50),
      },
      payment_terms: {
        type: Sequelize.STRING(100),
      },
      credit_limit: {
        type: Sequelize.DECIMAL(15, 2),
        defaultValue: 0,
      },
      current_balance: {
        type: Sequelize.DECIMAL(15, 2),
        defaultValue: 0,
      },
      supplier_type: {
        type: Sequelize.ENUM('local', 'international'),
        defaultValue: 'local',
      },
      rating: {
        type: Sequelize.TINYINT,
        defaultValue: 5,
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      notes: {
        type: Sequelize.TEXT,
      },
      created_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'),
      },
    });
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.dropTable('suppliers');
  }
};


