'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('wallets', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'CASCADE'
      },
      balance: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0.0
      },
      currency: { type: Sequelize.STRING(3), allowNull: false },
      status: {
        type: Sequelize.ENUM('ACTIVE', 'FROZEN', 'CLOSED'),
        allowNull: false,
        defaultValue: 'ACTIVE'
      },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
    });

    // Partial unique index: one ACTIVE wallet per user per currency
    await queryInterface.addIndex('wallets', ['user_id', 'currency'], {
      unique: true,
      where: { status: 'ACTIVE' },
      name: 'unique_active_wallet_per_currency'
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('wallets');
  }
};
