'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('refresh_tokens', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.literal('gen_random_uuid()'),
        primaryKey: true,
      },
      user_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      token: {
        type: Sequelize.STRING(512),
        allowNull: false,
        unique: true,
      },
      expires_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      is_revoked: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      device_info: {
        type: Sequelize.JSONB,
        allowNull: true,
        comment: 'Device information for tracking (user agent, IP, etc.)',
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

    await queryInterface.addIndex('refresh_tokens', ['user_id'], {
      name: 'refresh_tokens_user_id_idx',
    });
    await queryInterface.addIndex('refresh_tokens', ['token'], {
      name: 'refresh_tokens_token_idx',
    });
    await queryInterface.addIndex('refresh_tokens', ['expires_at'], {
      name: 'refresh_tokens_expires_at_idx',
    });
    await queryInterface.addIndex('refresh_tokens', ['is_revoked'], {
      name: 'refresh_tokens_is_revoked_idx',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('refresh_tokens', 'refresh_tokens_is_revoked_idx').catch(() => {});
    await queryInterface.removeIndex('refresh_tokens', 'refresh_tokens_expires_at_idx').catch(() => {});
    await queryInterface.removeIndex('refresh_tokens', 'refresh_tokens_token_idx').catch(() => {});
    await queryInterface.removeIndex('refresh_tokens', 'refresh_tokens_user_id_idx').catch(() => {});
    await queryInterface.dropTable('refresh_tokens');
  },
};