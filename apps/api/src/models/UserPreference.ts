import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database';

interface UserPreferenceAttributes {
  id: number;
  user_id: number;
  email_on_complete: boolean;
  weekly_summary: boolean;
  created_at?: Date;
  updated_at?: Date;
}

interface UserPreferenceCreationAttributes extends Optional<UserPreferenceAttributes, 'id' | 'email_on_complete' | 'weekly_summary' | 'created_at' | 'updated_at'> {}

class UserPreference extends Model<UserPreferenceAttributes, UserPreferenceCreationAttributes> implements UserPreferenceAttributes {
  public id!: number;
  public user_id!: number;
  public email_on_complete!: boolean;
  public weekly_summary!: boolean;
  public readonly created_at!: Date;
  public readonly updated_at!: Date;
}

UserPreference.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
      onDelete: 'CASCADE',
    },
    email_on_complete: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    weekly_summary: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    updated_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    tableName: 'user_preferences',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  }
);

export default UserPreference;
