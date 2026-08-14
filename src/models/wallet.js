'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Wallet extends Model {
    static associate(models) {
      Wallet.belongsTo(models.User, {
        foreignKey: 'user_id',
        as: 'owner'
      });
      Wallet.hasMany(models.Transaction, {
        foreignKey: 'source_wallet_id',
        as: 'outgoingTransactions'
      });
      Wallet.hasMany(models.Transaction, {
        foreignKey: 'destination_wallet_id',
        as: 'incomingTransactions'
      });
    }
  }

  Wallet.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
      },
      user_id: {
        type: DataTypes.UUID,
        allowNull: false
      },
      // DECIMAL, never FLOAT - avoids floating point rounding errors on money
      balance: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0.0,
        validate: { min: 0 }
      },
      currency: {
        type: DataTypes.STRING(3),
        allowNull: false
      },
      status: {
        type: DataTypes.ENUM('ACTIVE', 'FROZEN', 'CLOSED'),
        allowNull: false,
        defaultValue: 'ACTIVE'
      }
    },
    {
      sequelize,
      modelName: 'Wallet',
      tableName: 'wallets',
      underscored: true,
      indexes: [
        {
          // Enforces: one active wallet per user per currency (Section 4)
          unique: true,
          fields: ['user_id', 'currency'],
          where: { status: 'ACTIVE' },
          name: 'unique_active_wallet_per_currency'
        }
      ]
    }
  );

  return Wallet;
};
